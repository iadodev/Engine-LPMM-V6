# Converte uma fala (voz base) para a voz personalizada com o Applio, ajustando a ENTONAÇÃO:
#  - tom "auto": põe a fala na altura média da voz original (medida no perfil da voz);
#  - animacao (0 a 1,5): aproxima o sobe-e-desce da entonação ao da voz original.
#    0 = igual à voz base; 1 = mesma variação da voz original; acima de 1, mais que o original.
#    Usa o mapeamento de quantis: a curva de tom da fala é preservada (mesma ordem de subidas e
#    descidas), só a distribuição passa a ser a da voz original, então nunca passa dos limites dela.
# Tudo local, na CPU.
#   python rvc_converter.py --applio <dir> --entrada base.wav --saida out.wav --pth voz.pth [--index voz.index]
#                           [--perfil perfil.json] [--tom auto|N] [--ajuste N] [--animacao 1] [--indice 0.6] [--protecao 0.4]
import argparse, json, os, sys
p = argparse.ArgumentParser()
p.add_argument('--applio', required=True); p.add_argument('--entrada', required=True); p.add_argument('--saida', required=True)
p.add_argument('--pth', required=True); p.add_argument('--index', default='')
p.add_argument('--perfil', default=''); p.add_argument('--tom', default='auto'); p.add_argument('--ajuste', type=float, default=0.0); p.add_argument('--animacao', type=float, default=1.0)
p.add_argument('--indice', type=float, default=0.6); p.add_argument('--protecao', type=float, default=0.4)
a = p.parse_args()
entrada, saida = os.path.abspath(a.entrada), os.path.abspath(a.saida)
pth, idx = os.path.abspath(a.pth), (os.path.abspath(a.index) if a.index else '')
perfil = json.load(open(a.perfil, encoding='utf-8')) if a.perfil and os.path.exists(a.perfil) else None
os.chdir(a.applio); sys.path.insert(0, a.applio)
import numpy as np, librosa
import rvc.infer.pipeline as pl

QUANTIS = np.linspace(0.5, 99.5, 100)
# 1. tom da fala de entrada (mesmo detector que o Applio usa)
y, _ = librosa.load(entrada, sr=16000, mono=True)
x = y.astype(np.float32); x = x / max(1e-6, float(np.quantile(np.abs(x), 0.999)))
det = pl.RMVPE(device='cpu', sample_rate=16000, hop_size=160)
f0_in = det.get_f0(x); vz = f0_in[f0_in > 0]
base_med = float(np.median(vz)) if len(vz) else 0.0

# a entonação é separada em CURVA (subidas e descidas da frase, média de 150 ms) + TREMOR fino;
# só a curva é ampliada: o tremor da voz base continua igual (não fica "tremido")
def separar(f0):
    v = f0 > 0
    i = np.arange(len(f0)); s = np.interp(i, i[v], 12 * np.log2(f0[v] / base_med))
    lenta = np.convolve(s, np.ones(15) / 15, mode='same')
    return v, lenta, s - lenta
st_in = separar(f0_in)[1][f0_in > 0] if len(vz) >= 2 else np.array([])

if a.tom == 'auto':
    tom = 12 * np.log2(perfil['f0Mediana'] / base_med) if (perfil and base_med > 0) else 0.0
    tom = float(np.clip(tom, -12, 12))
else:
    tom = float(a.tom)
tom += a.ajuste  # ajuste fino pedido pelo criador (semitons), somado ao automático
anim = float(np.clip(a.animacao, 0, 1.5))

rq = np.array(perfil['quantis']) if perfil else None
if perfil and anim > 0 and len(st_in) >= 300:
    modo = 'quantis'
    bq = np.maximum.accumulate(np.percentile(st_in, QUANTIS)) + np.arange(100) * 1e-6
    mapear = lambda s: np.interp(s, bq, rq)
elif perfil and anim > 0 and len(st_in) >= 2:
    modo = 'escala'  # fala curta: poucos dados para quantis → só amplia a variação (até o limite da voz original)
    k = float(np.clip(perfil.get('faixa', 10) / 10.0, 1.0, 1.8)); c0 = float(np.median(st_in))
    mapear = lambda s: c0 + (s - c0) * k
else:
    modo = 'nenhum'; mapear = lambda s: s
# nunca passa dos extremos da voz original (corta os 1,5% mais graves e mais agudos)
limitar = (lambda s: np.clip(s, rq[1], rq[98])) if rq is not None else (lambda s: s)

def transformar(f0):
    f0 = np.array(f0, dtype=np.float64, copy=True)
    v = f0 > 0
    if base_med <= 0 or v.sum() < 2: return f0
    v, lenta, tremor = separar(f0)
    if modo != 'nenhum': lenta = limitar(lenta + anim * (mapear(lenta) - lenta))
    f0[v] = base_med * np.power(2.0, (lenta[v] + tremor[v] + tom) / 12)
    return f0

orig = pl.RMVPE.get_f0
pl.RMVPE.get_f0 = lambda self, xx, *ar, **kw: transformar(orig(self, xx, *ar, **kw))

# 2. conversão (o tom já vai dentro da curva: pitch 0 no Applio)
import core
core.run_infer_script(pitch=0, index_rate=a.indice, volume_envelope=1.0, protect=a.protecao, f0_method='rmvpe',
    input_path=entrada, output_path=saida, pth_path=pth, index_path=idx, f0_autotune=False, f0_autotune_strength=1.0,
    proposed_pitch=False, proposed_pitch_threshold=155.0, export_format='WAV', embedder_model='contentvec')
fx = limitar(st_in + anim * (mapear(st_in) - st_in)) if (len(st_in) and modo != 'nenhum') else st_in
faixa = lambda s: round(float(np.percentile(s, 95) - np.percentile(s, 5)), 2) if len(s) else 0
print(json.dumps({'ok': os.path.exists(saida), 'saida': saida, 'tom': round(tom, 2), 'animacao': anim, 'modo': modo,
    'tomBaseHz': round(base_med, 1), 'tomFinalHz': round(base_med * 2 ** (tom / 12), 1),
    'faixaBase': faixa(st_in), 'faixaFinal': faixa(fx), 'faixaOriginal': perfil.get('faixa') if perfil else None}))
