import numpy as np, wave, json, sys
SR=44100; D=float(sys.argv[1]); N=int(SR*D); a=np.zeros(N); mus=np.zeros(N)
rng=np.random.default_rng(3)
def add(buf,t,sig):
    i=int(t*SR); n=min(len(sig),len(buf)-i)
    if n>0 and i>=0: buf[i:i+n]+=sig[:n]
def tone(f0,f1,dur,vol=0.3,shape='sine',dec=8,att=200):
    n=int(SR*dur); tt=np.arange(n)/SR; f=np.geomspace(f0,f1,n); ph=2*np.pi*np.cumsum(f)/SR
    w={'sine':np.sin(ph),'sq':np.sign(np.sin(ph))*0.35+np.sin(ph)*0.65,'tri':2/np.pi*np.arcsin(np.sin(ph))}[shape]
    return w*np.exp(-dec*tt)*np.minimum(1,tt*att)*vol
def noise(dur,vol,dec,k=20):
    n=int(SR*dur); x=rng.standard_normal(n); y=np.convolve(x,np.ones(k)/k,'same'); tt=np.arange(n)/SR
    return y*np.exp(-dec*tt)*vol*np.sqrt(k)
def whoosh(dur,vol=0.12):
    n=int(SR*dur); x=rng.standard_normal(n); tt=np.arange(n)/SR
    return np.convolve(x,np.ones(25)/25,'same')*np.sin(np.pi*tt/dur)**2*vol*4
for e in json.load(open(sys.argv[4] if len(sys.argv)>4 else 'sfx.json')):
    t=e['t'];ty=e['type']
    if ty=='whoosh': add(a,t,whoosh(e['d'],0.06))
    elif ty=='popX': add(a,t,tone(520,300,0.18,0.35,dec=18)); add(a,t,noise(0.06,0.12,50))
    elif ty=='popO': add(a,t,tone(720,430,0.18,0.35,dec=18)); add(a,t,noise(0.06,0.12,50))
    elif ty=='land': add(a,t,tone(180,60,0.3,0.5,dec=12))
    elif ty in('boing','boing2'): f=300 if ty=='boing' else 380; add(a,t,tone(f,f*2.2,0.25,0.15,'sine',dec=8))
    elif ty=='ding': add(a,t,tone(1320,1320,0.5,0.11,'sine',6)); add(a,t,tone(1980,1980,0.4,0.05,'sine',8))
    elif ty=='setwin':
        for i,f in enumerate([784,1047]): add(a,t+i*0.1,tone(f,f,0.35,0.14,'sq',6))
    elif ty=='fanfare':
        for i,f in enumerate([523,659,784,1047]): add(a,t+i*0.12,tone(f,f,0.5 if i<3 else 1.2,0.17,'sq',3 if i<3 else 1.5))
    elif ty=='fanfare2':
        for i,f in enumerate([523,659,784,1047,1319,1568]): add(a,t+i*0.1,tone(f,f,0.6 if i<5 else 1.8,0.14,'sq',3 if i<5 else 1.1))
    elif ty=='confetti': add(a,t,noise(0.5,0.25,6,3))
    elif ty=='swoosh': add(a,t,tone(300,1200,0.4,0.1,dec=4))
    elif ty=='rise': add(a,t,tone(200,700,0.45,0.1,'tri',dec=2)); add(a,t+0.45,noise(0.1,0.12,30))
    elif ty=='medal':
        for i in range(3): add(a,t+i*0.07,tone(2400+300*i,2400+300*i,0.6,0.08,'sine',5))
    elif ty=='score': add(a,t,tone(1047,1047,0.12,0.1,'sq',12)); add(a,t+0.1,tone(1568,1568,0.3,0.1,'sq',8))
    elif ty=='flex': add(a,t,tone(200,400,0.3,0.15,'sq',6))
    elif ty=='prop': add(a,t,tone(600,1800,0.6,0.08,'tri',3))
    elif ty=='vs': add(a,t,tone(110,55,0.8,0.6,dec=4)); add(a,t,noise(0.4,0.3,8,4))
    elif ty=='drum':
        for i in range(10): add(a,t+i*0.09,noise(0.08,0.18+0.02*i,30,8)); 
        add(a,t+0.95,tone(90,40,0.4,0.5,dec=8))
    elif ty=='clack': f=880 if e.get('p')=='X' else 1040; add(a,t,tone(f,f*0.9,0.12,0.28,'tri',dec=30)); add(a,t,noise(0.05,0.16,60,6))
    elif ty=='rattle':
        for i in range(10): add(a,t+i*0.05+rng.random()*0.03,tone(900+rng.random()*300,700,0.08,0.1,'tri',dec=35))
    elif ty=='creak': add(a,t,tone(95+rng.random()*20,80,0.2,0.1,'tri',dec=12))
    elif ty=='yank': add(a,t,whoosh(0.45,0.18)); add(a,t,tone(150,600,0.45,0.1,'sq',1))
    elif ty=='thud': add(a,t,tone(110,40,0.4,0.6,dec=9)); add(a,t,noise(0.15,0.25,25,10))
    elif ty=='go': add(a,t,tone(990,990,0.45,0.22,'sq',5))
    elif ty=='beat': add(a,t,tone(140,60,0.18,0.45,dec=16)); add(a,t,noise(0.05,0.12,50,4))
    elif ty=='reveal': add(a,t,tone(700,1400,0.15,0.12,'sq',12))
    elif ty=='boop':
        for i,f in enumerate([440,415]): add(a,t+i*0.16,tone(f,f,0.2,0.12,'sq',8))
    elif ty=='smash': add(a,t,noise(0.3,0.4,12,3)); add(a,t,tone(200,60,0.3,0.4,dec=10))
    elif ty=='wrap': add(a,t,noise(0.35,0.18,8,40))
    elif ty=='snip':
        for i in range(2): add(a,t+i*0.1,tone(3000,2000,0.06,0.15,'tri',dec=40)); add(a,t+i*0.1,noise(0.04,0.12,60,2))
    elif ty=='whistle':
        n=int(SR*0.35); add(a,t,tone(2400,2500,0.35,0.07,'sine',3)*(1+0.3*np.sin(np.arange(n)/SR*2*np.pi*30)))
    elif ty=='kick': add(a,t,tone(160,70,0.12,0.5,dec=25)); add(a,t,noise(0.04,0.2,70,4))
    elif ty=='net': add(a,t,noise(0.3,0.2,10,30))
    elif ty=='crowd':
        n=int(SR*1.6); x=rng.standard_normal(n); y=np.convolve(x,np.ones(60)/60,'same'); tt=np.arange(n)/SR
        add(a,t,y*np.minimum(1,tt*6)*np.exp(-1.5*tt)*1.2)
    elif ty=='save': add(a,t,tone(120,60,0.25,0.5,dec=12)); add(a,t,noise(0.08,0.2,40,6))
    elif ty=='post': add(a,t,tone(1250,1240,0.6,0.25,'tri',dec=5)); add(a,t,tone(1870,1860,0.5,0.1,'sine',7))
    elif ty=='aww':
        n=int(SR*1.0); x=rng.standard_normal(n); y=np.convolve(x,np.ones(80)/80,'same'); tt=np.arange(n)/SR
        add(a,t,y*np.minimum(1,tt*4)*np.exp(-2*tt)*0.8)
    elif ty=='roll':
        n=int(SR*e['d']); x=rng.standard_normal(n); y=np.convolve(x,np.ones(120)/120,'same'); tt=np.arange(n)/SR
        add(a,t,y*np.minimum(1,tt*5)*1.6)
    elif ty in ('pins','strike'):
        k=max(1,e.get('n',10))
        for i in range(k+3): add(a,t+rng.random()*0.35,tone(1200+rng.random()*900,800,0.12,0.12,'tri',dec=25))
        add(a,t,noise(0.25,0.3,10,3))
    elif ty=='mystery':
        for i,f in enumerate([220,207,196]): add(a,t+i*0.35,tone(f,f*0.98,0.6,0.16,'sq',3))
bpm=112; beat=60/bpm
chords=[[48,52,55],[45,48,52],[41,45,48],[43,47,50]]
mf=lambda m:440*2**((m-69)/12)
t=0.0; bar=0
while t<D-0.5:
    ch=chords[bar%4]; arp=[ch[0]+24,ch[1]+24,ch[2]+24,ch[1]+24]
    for b in range(4):
        tb=t+b*beat
        add(mus,tb,tone(mf(ch[0]-12),mf(ch[0]-12),beat*0.9,0.22,'tri',dec=4))
        add(mus,tb,tone(mf(arp[b%4]),mf(arp[b%4]),beat*0.45,0.06,'sq',dec=9))
        add(mus,tb+beat/2,tone(mf(arp[(b+2)%4]),mf(arp[(b+2)%4]),beat*0.4,0.045,'sq',dec=10))
        if b in (1,3): add(mus,tb,noise(0.05,0.05,60,2))
        if b in (0,2): add(mus,tb,tone(120,50,0.12,0.12,dec=25))
    t+=4*beat; bar+=1
tt=np.arange(N)/SR; env=np.clip(tt/1.0,0,1)*np.clip((D-tt)/2.0,0,1)
if len(sys.argv)>2:  # duck window for tension: start end
    s0,s1=float(sys.argv[2]),float(sys.argv[3]); env*=1-0.6*np.clip((tt-s0)/0.4,0,1)*np.clip((s1-tt)/0.3,0,1)
mix=a+mus*env*0.8; mix=mix/np.max(np.abs(mix))*0.88
with wave.open(sys.argv[5] if len(sys.argv)>5 else 'sfx.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
