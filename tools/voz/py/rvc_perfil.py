# Mede o "perfil de tom" de uma voz a partir dos áudios de demonstração (tudo local, na CPU).
# O perfil guarda o tom médio e como a entonação sobe e desce (quantis em semitons), para a conversão
# deixar a fala na altura certa e com a mesma "animação" da voz original — nem mais, nem menos.
#   python rvc_perfil.py --applio <pasta do Applio> --saida perfil.json audio1.wav [audio2.wav ...]
import argparse, json, os, sys
p = argparse.ArgumentParser()
p.add_argument('--applio', required=True); p.add_argument('--saida', required=True); p.add_argument('audios', nargs='+')
a = p.parse_args()
audios = [os.path.abspath(f) for f in a.audios]
os.chdir(a.applio); sys.path.insert(0, a.applio)
import numpy as np, librosa
from rvc.lib.predictors.f0 import RMVPE

QUANTIS = np.linspace(0.5, 99.5, 100)
m = RMVPE(device='cpu', sample_rate=16000, hop_size=160)
brutos = []
for f in audios:
    y, _ = librosa.load(f, sr=16000, mono=True)
    for i in range(0, len(y), 16000 * 30):  # blocos de 30 s (memória baixa)
        x = y[i:i + 16000 * 30].astype(np.float32)
        if len(x) < 16000: continue
        x = x / max(1e-6, float(np.quantile(np.abs(x), 0.999)))
        f0 = m.get_f0(x)
        brutos.append(f0)
vz = np.concatenate([f[f > 0] for f in brutos])
if len(vz) < 300: raise SystemExit('pouca fala com tom detectado')
med = float(np.median(vz))
# curva de entonação (subidas e descidas da frase), sem o tremor fino: média móvel de 150 ms
def curva(f0):
    v = f0 > 0
    if v.sum() < 2: return np.array([])
    i = np.arange(len(f0)); s = np.interp(i, i[v], 12 * np.log2(f0[v] / med))
    return np.convolve(s, np.ones(15) / 15, mode='same')[v]
st = np.concatenate([curva(f) for f in brutos])
q = np.percentile(st, QUANTIS)
print(json.dumps({'ok': True}))
json.dump({
    'f0Mediana': round(med, 2),
    'faixa': round(float(np.percentile(st, 95) - np.percentile(st, 5)), 2),
    'quantis': [round(float(v), 3) for v in q],
    'segundosComTom': round(len(vz) / 100, 1),
    'audios': [os.path.basename(f) for f in audios],
}, open(a.saida, 'w', encoding='utf-8'), indent=1)
