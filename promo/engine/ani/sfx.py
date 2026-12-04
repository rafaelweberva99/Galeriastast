import json,sys,numpy as np,wave
ev=json.load(open(sys.argv[1])); dur=ev['dur']; sr=44100; N=int((dur+0.5)*sr); out=np.zeros(N)
rng=np.random.default_rng(1)
def put(sig,t,g=1.0):
    i=int(t*sr); e=min(N,i+len(sig)); 
    if i<N and i>=0: out[i:e]+=sig[:e-i]*g
def whoosh():
    n=int(.32*sr); x=rng.standard_normal(n); env=np.sin(np.linspace(0,np.pi,n))**1.5
    from scipy.signal import lfilter
    y=np.zeros(n)
    for k in range(n//64+1):
        a=k*64; b=min(n,a+64); fc=300+4200*(a/n); r=np.exp(-2*np.pi*fc/sr); y[a:b]=lfilter([1-r],[1,-r],x[a:b])
    return y*env*2.2
def pop():
    n=int(.1*sr); x=np.arange(n)/sr; f=900-5000*x; return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-x*38)*.7
def hit():
    n=int(.28*sr); x=np.arange(n)/sr; f=140*np.exp(-x*16)+45; return (np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-x*9)+rng.standard_normal(n)*np.exp(-x*80)*.25)*.9
def crowd():
    n=int(2.2*sr); x=rng.standard_normal(n); from scipy.signal import lfilter
    y=lfilter([0.08],[1,-0.92],x); y=y-lfilter([0.02],[1,-0.98],y); t=np.arange(n)/sr
    env=np.minimum(1,t/0.25)*np.exp(-np.maximum(0,t-0.8)*1.6)*(1+0.25*np.sin(t*9)); return y*env*1.6
for e in ev['events']:
    put({'whoosh':whoosh,'pop':pop,'hit':hit,'crowd':crowd}[e['type']](),e['t'],.55)
m=wave.open('/tmp/claude-0/-home-user/25e3e7ba-9e5d-5860-8b37-7e1cb0ddbfb0/scratchpad/vid/work/music.wav'); mu=np.frombuffer(m.readframes(m.getnframes()),dtype=np.int16).reshape(-1,2).astype(np.float32)/32768; mu=mu.mean(axis=1)
if len(mu)<N: mu=np.tile(mu,N//len(mu)+1)
mu=mu[:N]*.42; fade=np.minimum(1,np.arange(N)/(.6*sr))*np.minimum(1,(N-np.arange(N))/(1.0*sr)); mu*=fade
mix=np.clip(out+mu,-1,1); st=np.stack([mix,mix],1)
w=wave.open(sys.argv[2],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st*32767).astype(np.int16).tobytes())
