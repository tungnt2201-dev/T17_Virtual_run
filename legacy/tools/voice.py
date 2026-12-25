import numpy as np,glob,subprocess,wave,json,base64,os
d=glob.glob('/home/claude/dl/asr/tts/*/')[0];m=glob.glob(d+'*.onnx')[0]
from piper import PiperVoice,SynthesisConfig
V=PiperVoice.load(m,config_path=m+'.json')
S='/home/claude/park/snd/'
def wav(n,x,sr):
    x=x/max(1e-6,np.abs(x).max())*.9;w=wave.open(S+n+'.wav','wb');w.setparams((1,2,sr,0,'NONE',''));w.writeframes((x*32767).astype(np.int16).tobytes());w.close()
def trim(x,sr,th=.006):
    k=np.where(np.abs(x)>th*np.abs(x).max())[0];a=max(0,k[0]-int(.02*sr));b=min(len(x),k[-1]+int(.06*sr));y=x[a:b].copy();f=int(.012*sr);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);return y
for n,s,sp in [('c1','Hôm nay trời đẹp nhỉ?',.62),('c2','Chạy thêm một vòng nữa nhé!',.62),('c3','Hai, ba, cười lên nào!',.6),('n1','Một.',.42),('n2','Hai.',.42),('n3','Ba.',.42),('n4','Bốn.',.42),('n5','Năm.',.42),('n6','Sáu.',.42),('n7','Bảy.',.42),('n8','Tám.',.42),('f_can','Cẩn thận nhé!',.8),('f_tu','Đi từ từ thôi!',.62),('f_co','Cố lên nào!',.68),('k1','Đuổi theo tớ đi!',.65),('k2','Nhanh lên, nhanh lên!',.62),('k3','Tớ thắng rồi!',.8),('k4','Đợi tớ với!',.65)]:
    x=np.concatenate([c.audio_float_array for c in V.synthesize(s,SynthesisConfig(length_scale=1/sp))]);wav(n,trim(x,22050),22050)
subprocess.run(f'ffmpeg -v error -y -i {S}in.wav -af "highpass=f=120,afftdn=nr=14:nf=-42" -ar 24000 {S}cl.wav',shell=True)
w=wave.open(S+'cl.wav');x=np.frombuffer(w.readframes(10**9),np.int16)/32768
for n,a,b in [('m_can',.82,1.42),('m_dung',2.18,2.92),('m_co',3.95,4.58),('m_nho',5.75,6.62),('m_nhanh',8.5,9.42)]: wav(n,trim(x[int(a*24000):int(b*24000)],24000,.03),24000)
o={}
for f in sorted(glob.glob(S+'[nfkmc][_0-9]*.wav')):
    n=os.path.basename(f)[:-4];subprocess.run(f'ffmpeg -v error -y -i {f} -ac 1 -ar 24000 -b:a 56k {S}{n}.mp3',shell=True);o[n]=base64.b64encode(open(S+n+'.mp3','rb').read()).decode()
json.dump(o,open('voices.json','w'));print(sorted(o),sum(map(len,o.values()))//1024,'KB')
