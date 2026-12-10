# Extrai o modelo de voz (arquivo .pth pequeno, só para conversão) do último checkpoint do treino do Applio.
# Útil quando o treino é interrompido antes do fim: aproveita o que já foi aprendido.
#   python rvc_extrair.py --applio <pasta do Applio> --nome <modelo> --saida <arquivo.pth>
import argparse, json, os, sys
p = argparse.ArgumentParser()
p.add_argument('--applio', required=True); p.add_argument('--nome', required=True); p.add_argument('--saida', required=True)
a = p.parse_args()
os.chdir(a.applio); sys.path.insert(0, a.applio)
import torch
from rvc.train.utils import HParams
from rvc.train.process.extract_model import extract_model
pasta = os.path.join('logs', a.nome)
cfg = json.load(open(os.path.join(pasta, 'config.json'), encoding='utf-8'))
info = json.load(open(os.path.join(pasta, 'model_info.json'), encoding='utf-8')) if os.path.exists(os.path.join(pasta, 'model_info.json')) else {}
hps = HParams(**cfg)
g = sorted([f for f in os.listdir(pasta) if f.startswith('G_') and f.endswith('.pth')], key=lambda f: os.path.getmtime(os.path.join(pasta, f)))[-1]
ck = torch.load(os.path.join(pasta, g), map_location='cpu', weights_only=False)
estado = ck['model'] if 'model' in ck else ck
epoca = ck.get('iteration', 0)
import shutil
destino = os.path.dirname(os.path.abspath(a.saida)); os.makedirs(destino, exist_ok=True)
if os.path.exists(os.path.join(pasta, 'model_info.json')) and not os.path.exists(os.path.join(destino, 'model_info.json')): shutil.copy(os.path.join(pasta, 'model_info.json'), destino)
extract_model(ckpt=estado, sr=hps.data.sample_rate, name=a.nome, model_path=os.path.abspath(a.saida), epoch=epoca, step=0, hps=hps, vocoder=info.get('vocoder', 'HiFi-GAN'))
print(json.dumps({'ok': os.path.exists(a.saida), 'epoca': epoca, 'arquivo': os.path.abspath(a.saida)}))
