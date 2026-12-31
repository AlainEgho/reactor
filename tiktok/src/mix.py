# The game's own sounds, cut with the picture, under and over the music.
import json, numpy as np, wave, re
SR=48000; W='D:/supa/tiktok/work/'; ed=json.load(open('edit.json')); src=open('shots.mjs',encoding='utf8').read()
m=wave.open(W+'music.wav'); mus=np.frombuffer(m.readframes(m.getnframes()),'<i2').reshape(-1,2).astype(float)/32768; N=len(mus); fx=np.zeros((N,2))
GAIN={'hook':1.25,'title':.8,'above':.5,'eiffel':.55,'missile':1.15,'plant':1.5,'w2150':1.2}
for e in ed:
    f=re.search(r'^  '+e['shot']+r':.*?from: ([\d.]+)',src,re.M); start=float(f.group(1)) if f else .1
    x=np.frombuffer(open(W+e['shot']+'.pcm','rb').read(),'<i2').reshape(-1,2).astype(float)/32768
    a=int((e['in']-start)*SR); n=int((e['to']-e['at']+.35)*SR); y=x[a:a+n].copy(); k=int(.35*SR); 
    if len(y)<n: y=np.vstack([y,np.zeros((n-len(y),2))])
    y[-k:]*=np.linspace(1,0,k)[:,None]; y[:240]*=np.linspace(0,1,240)[:,None]; i=int(e['at']*SR); j=min(N,i+n); fx[i:j]+=y[:j-i]*GAIN.get(e['shot'],1.0)
env=np.abs(fx).max(1); w=2400; e2=np.convolve(env,np.ones(w)/w,'same'); duck=1/(1+2.2*np.clip(e2-.05,0,1)); out=mus*.72*duck[:,None]+fx*.95; out=np.tanh(out*1.05)*.92; k=int(.3*SR); out[-k:]*=np.linspace(1,0,k)[:,None]
with wave.open(W+'mix.wav','wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((out*32767).astype('<i2').tobytes())
print('mix peak',np.abs(out).max().round(3),'fx rms by shot',{e['shot']:round(float(np.sqrt((fx[int(e['at']*SR):int(e['to']*SR)]**2).mean())),3) for e in ed})
