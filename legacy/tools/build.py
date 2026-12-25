import gzip,json,base64,numpy as np
D='/home/claude/dl/mh/mpfb2/src/mpfb/data/'
V=[];faces={};g=None
for l in open(D+'3dobjs/base.obj'):
    if l[0]=='v' and l[1]==' ': V.append([float(x) for x in l.split()[1:]])
    elif l[0]=='g': g=l.split()[1]; faces.setdefault(g,[])
    elif l[0]=='f': faces[g].append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V=np.array(V)
def target(v,name,w):
    for l in gzip.open(D+'targets/'+name+'.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0].isdigit(): v[int(p[0])]+=w*np.array([float(p[1]),float(p[2]),float(p[3])])
rig=json.load(open(D+'rigs/standard/rig.game_engine.json'))
wts=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
def make(spec,height,out):
    v=V.copy()
    for n,w in spec: target(v,n,w)
    bi=sorted({i for f in faces['body'] for i in f})
    y0=v[bi,1].min(); s=height/(v[bi,1].max()-y0)
    v=(v-[0,y0,0])*s
    joint=lambda n: v[sorted({i for f in faces[n] for i in f})].mean(0)
    names=[n for n in rig if n!='Root']
    order=[]
    while len(order)<len(names):
        for n in names:
            if n not in order and (rig[n]['parent']=='Root' or rig[n]['parent'] in order): order.append(n)
    bones=[[n,order.index(rig[n]['parent']) if rig[n]['parent'] in order else -1,
            [round(float(x),4) for x in joint(rig[n]['head']['cube_name'])],
            [round(float(x),4) for x in joint(rig[n]['tail']['cube_name'])]] for n in order]
    W=np.zeros((len(v),len(order)))
    for n,l in wts.items():
        if n in order:
            for i,w in l: W[i,order.index(n)]=w
    eyes=[faces['helper-l-eye'],faces['helper-r-eye']]
    tri=[]
    for f in faces['body']+eyes[0]+eyes[1]:
        for k in range(1,len(f)-1): tri.append([f[0],f[k],f[k+1]])
    used=sorted({i for t in tri for i in t}); remap={o:n for n,o in enumerate(used)}
    T=np.array([[remap[i] for i in t] for t in tri])
    P=v[used].copy(); Wm=W[used]
    eyeset={i for f in eyes[0]+eyes[1] for i in f}
    isEye=np.array([o in eyeset for o in used])
    hb=order.index('head'); Wm[isEye]=0; Wm[isEye,hb]=1
    # smooth anatomy that sportswear covers (chest, crotch)
    nb=[set() for _ in used]
    for f in faces['body']:
        for a,b in zip(f,f[1:]+f[:1]): nb[remap[a]].add(remap[b]); nb[remap[b]].add(remap[a])
    B={b[0]:np.array(b[2]) for b in bones}
    hip=B['thigh_l'][1]; chest=B['upperarm_l'][1]
    zone=[i for i,p in enumerate(P) if not isEye[i] and ((abs(p[0])<.11 and hip-.12<p[1]<hip+.02 and p[2]>-.02) or (.05<abs(p[0])<.13 and chest-.17<p[1]<chest-.08 and p[2]>.05))]
    for it in range(14):
        Q=P.copy()
        for i in zone: Q[i]=P[list(nb[i])].mean(0)
        P=Q
    idx=np.argsort(-Wm,axis=1)[:,:4]; w4=np.take_along_axis(Wm,idx,1); w4/=np.maximum(w4.sum(1,keepdims=True),1e-9)
    # arm parameter 0 shoulder .. 1 wrist
    armn=[k for k,n in enumerate(order) if any(a in n for a in ('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]
    handn=[k for k,n in enumerate(order) if any(a in n for a in ('hand','index','middle','ring','pinky','thumb'))]
    clav=[k for k,n in enumerate(order) if 'clavicle' in n]
    A=np.zeros((len(P),4))
    for i,p in enumerate(P):
        side='l' if p[0]>0 else 'r'
        a,b=B['upperarm_'+side],B['hand_'+side]; d=b-a
        A[i]=[Wm[i,armn].sum(), np.clip((p-a)@d/(d@d),-.3,1.3), Wm[i,handn].sum(), 1 if isEye[i] else 0]
    b64=lambda a: base64.b64encode(a.tobytes()).decode()
    json.dump(dict(bones=bones,n=len(P),p=b64(P.astype('<f4')),i=b64(T.astype('<u2')),si=b64(idx.astype(np.uint8)),
        sw=b64(np.round(w4*255).astype(np.uint8)),a=b64(A.astype('<f4')),
        eyes=[[round(float(x),4) for x in v[sorted({i for f in e for i in f})].mean(0)] for e in eyes],
        top=height),open(out,'w'),separators=(',',':'))
    print(out,len(P),len(T),{n:np.round(B[n],3).tolist() for n in ['thigh_l','calf_l','foot_l','upperarm_l','lowerarm_l','hand_l','head','pelvis']})
def body(muscle_max,ideal=1.0):
    m=muscle_max
    return [('macrodetails/asian-male-young',.5),('macrodetails/caucasian-male-young',.5),
      ('macrodetails/universal-male-young-maxmuscle-minweight',m),('macrodetails/universal-male-young-averagemuscle-minweight',1-m),
      ('macrodetails/proportions/male-young-maxmuscle-minweight-idealproportions',m*ideal),
      ('macrodetails/proportions/male-young-averagemuscle-minweight-idealproportions',(1-m)*ideal)]
make(body(.45),1.75,'runner.json')
make(body(.6),1.77,'cyclist.json')
