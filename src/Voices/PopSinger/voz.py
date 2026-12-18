"""SoulX SVS local backend. Load only local, checksum-verified weights. Never upload a prompt."""
import os,sys,hashlib,time,json,copy,random
from pathlib import Path
here=Path(__file__).resolve().parent
work=Path(os.environ['SCORED_POP_DATA']);lab=Path(os.environ['SCORED_D26_ROOT']).parent
sources=lab/'Rock D - 26 - Voz rock'/'fuentes'
repo=sources/'SoulX-Singer'
models=sources/'modelos/SoulX-Singer'
sys.path[:0]=[str(sources/'python311'),str(repo)]
os.environ.update(HF_HUB_OFFLINE='1',TRANSFORMERS_OFFLINE='1',TORCH_FORCE_WEIGHTS_ONLY_LOAD='1',PYTHONDONTWRITEBYTECODE='1',HF_HUB_DISABLE_TELEMETRY='1',NUMBA_CACHE_DIR=str(work/'trabajo/numba'))
import numpy as np, soundfile as sf
from scipy import signal as sg
from omegaconf import OmegaConf
import torch
torch.set_num_threads(3)
from soulxsinger.models.soulxsinger import SoulXSinger
from soulxsinger.utils.data_processor import DataProcessor
SR=24000
class Cantante:
 def __init__(self,half=True):
  if not torch.cuda.is_available():raise RuntimeError('D26 requiere CUDA en este equipo.')
  h='447eaf41f91a6b6659d55e9ec3c9b809221724fb8592aebaec35a23751a5b500'
  pt=models/'model.pt'
  before=time.time()
  with pt.open('rb') as f:
   if hashlib.file_digest(f,'sha256').hexdigest()!=h:raise RuntimeError('Revisar los pesos del modelo.')
  cfg=OmegaConf.load(str(models/'config.yaml'))
  self.half=half
  self.phones=DataProcessor(hop_size=480,sample_rate=SR,phoneset_path=str(repo/'soulxsinger/utils/phoneme/phone_set.json'),device='cuda')
  state=torch.load(pt,map_location='cpu',weights_only=True,mmap=True)
  net=SoulXSinger(cfg)
  net.load_state_dict(state['state_dict'],strict=True)
  if half:net.half();net.mel.float()
  self.net=net.eval().to('cuda')
  print('LISTO',round(time.time()-before,2),'s',sum(p.numel() for p in net.parameters()),'parameters',flush=True)
 def prompt(self,meta,y):
  item=self.phones.process(copy.deepcopy(meta))
  n=item['mel2note'].shape[1]*480
  if abs(len(y)-n)>SR*.05:raise ValueError(f'Audio y partitura de referencia desalineados: {len(y)}/{n}')
  item['waveform']=torch.from_numpy(np.pad(y,(0,max(0,n-len(y))))[:n].copy()).float().unsqueeze(0).cuda()
  return item
 @torch.inference_mode()
 def sing(self,prompt,meta,seed=404,steps=32,cfg=3,control='score'):
  torch.manual_seed(seed);np.random.seed(seed);random.seed(seed)
  target=self.phones.process(copy.deepcopy(meta))
  if control=='melody' and (prompt['f0'] is None or target['f0'] is None):raise ValueError('Missing F0')
  out=self.net.infer(dict(prompt=prompt,target=target),auto_shift=False,pitch_shift=0,n_steps=steps,cfg=cfg,control=control,use_fp16=self.half)
  y=out.squeeze().float().cpu().numpy()
  if not np.isfinite(y).all() or max(abs(y))<1e-4:raise ValueError('Invalid signal')
  return y
