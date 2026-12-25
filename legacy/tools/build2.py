import gzip,json,base64,io,numpy as np,cv2
from PIL import Image,ImageEnhance
from pack import load,A
D='/home/claude/dl/mh/mpfb2/src/mpfb/data/';TX=A+'textures/'
m,B=load('base.pack');V0=B['positions'].reshape(-1,3).astype(float)
faces={};g=None
for l in open(D+'3dobjs/base.obj'):
    if l[:2]=='g ': g=l.split()[1];faces.setdefault(g,[])
    elif l[:2]=='f ': faces[g].append([[int(q)-1 for q in x.split('/')[:2]] for x in l.split()[1:]])
VT=np.array([[float(q) for q in l.split()[1:3]] for l in open(D+'3dobjs/base.obj') if l[:3]=='vt '])
rig=json.load(open(D+'rigs/standard/rig.game_engine.json'));wts=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
names=[n for n in rig if n!='Root'];order=[]
while len(order)<len(names):
    for n in names:
        if n not in order and (rig[n]['parent']=='Root' or rig[n]['parent'] in order): order.append(n)
W=np.zeros((len(V0),len(order)))
for n,l in wts.items():
    if n in order:
        for i,w in l: W[i,order.index(n)]=w
bodyv=np.array(sorted({c[0] for f in faces['body'] for c in f}))
un=np.where(W.sum(1)<.01)[0];from scipy.spatial import cKDTree
W[un]=W[bodyv[cKDTree(V0[bodyv]).query(V0[un])[1]]];print('verts không có trọng số:',len(un))
def target(v,n,w):
    for l in gzip.open(D+'targets/macrodetails/'+n+'.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0].isdigit(): v[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
HC=(.615,.14,1.0,.885) # vùng đầu trên ảnh da (x0,y0,x1,y1)
def img(f,s,alpha=False):
    i=Image.open(TX+f).convert('RGBA' if alpha else 'RGB');return i.resize(s if isinstance(s,tuple) else (s,s),Image.LANCZOS)
def make(name,sex,age,build,skin,height,body,outfit=None,hair=None,kit=0,eth=.8,haircol=None,prop='ideal',brow='eyebrow001',leg=False,desat=0):
    v=V0.copy();s2=f'{sex}-{age}'
    target(v,f'asian-{s2}',eth);target(v,f'caucasian-{s2}',1-eth)
    for b,w in build: target(v,f'universal-{s2}-{b}',w)
    if prop:
        for b,w in build: target(v,f'proportions/{s2}-{b}-{prop}proportions',w)
    bi=bodyv;y0=v[bi,1].min();sc=height/(v[bi,1].max()-y0);raw=v;v=(v-[0,y0,0])*sc
    joint=lambda n:v[sorted({c[0] for f in faces[n] for c in f})].mean(0)
    r=lambda a:[round(float(x),4) for x in a]
    bones=[[n,order.index(rig[n]['parent']) if rig[n]['parent'] in order else -1,r(joint(rig[n]['head']['cube_name'])),r(joint(rig[n]['tail']['cube_name']))] for n in order]
    J={b[0]:np.array(b[2]) for b in bones}
    def fit(f):
        me,a=load('proxies/'+f+'.pack');R=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3).astype(float)
        S=np.array([abs(raw[p,k]-raw[q,k])/d for k,(p,q,d) in enumerate(me['scale'])])
        P=((raw[R]*w[...,None]).sum(1)+o*S-[0,y0,0])*sc;ww=np.clip((W[R]*w[...,None]).sum(1),0,None)
        F=[];U=a['uvs'].reshape(-1,2);k=0
        for n in a['faceSizes'].tolist(): F.append(list(zip(a['faceVerts'][k:k+n].tolist(),a['faceUVs'][k:k+n].tolist())));k+=n
        return P,ww,F,U,set(a['deleteVerts'].tolist()),R
    N=1024;S=1024;atl=Image.new('RGBA',(N,N),(128,128,128,255))
    if kit: head=(0,0,560,764);full=(560,0,464,464);hr=(560,464,464,464);ey=(560,928,96,96);br=(660,930,180,90)
    else: head=(0,0,440,600);full=(0,600,424,424);of=(440,0,584,584);hr=(440,584,440,440);ey=(884,584,128,128);br=(882,716,140,70)
    sk=Image.open(TX+f'skin_{skin}.jpg').convert('RGB');sz=sk.size[0]
    if desat: sk=ImageEnhance.Color(sk).enhance(1-desat)
    atl.paste(sk.crop([int(q*sz) for q in HC]).resize(head[2:],Image.LANCZOS),head[:2]);atl.paste(sk.resize(full[2:],Image.LANCZOS),full[:2])
    e=img('eyes_brown.png',ey[2],True);bg=Image.new('RGBA',e.size,(225,220,214,255));bg.alpha_composite(e);atl.paste(bg,ey[:2])
    pos=[];wt=[];tri=[];uv=[];part=[];nrm=[]
    def add(P,ww,F,U,rect,pt,skip=None,isSkin=False):
        fp0=pt if isinstance(pt,list) else [pt]*len(F)
        # pháp tuyến mượt trước khi tách theo đường may UV
        nn=np.zeros_like(P)
        for f in F:
            q=[P[c[0]] for c in f];c=np.cross(q[1]-q[0],q[2]-q[0]) if len(f)==3 else np.cross(q[2]-q[0],q[3]-q[1])
            for x in f: nn[x[0]]+=c
        nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);mp={}
        for f,pf in zip(F,fp0):
            if skip is not None and all(skip[c[0]] for c in f): continue
            u=np.array([U[c[1]] for c in f]);reg=0
            if isSkin:
                iy=1-u[:,1];reg=1 if (u[:,0]>HC[0]).all() and (iy>HC[1]).all() and (iy<HC[3]).all() else 0
            ids=[]
            for c,q in zip(f,u):
                k=(c[0],c[1],reg,pf)
                if k not in mp:
                    mp[k]=len(pos);pos.append(P[c[0]]);wt.append(ww[c[0]]);nrm.append(nn[c[0]])
                    x,y=q[0],1-q[1]
                    if reg: x=(x-HC[0])/(HC[2]-HC[0]);y=(y-HC[1])/(HC[3]-HC[1]);R=head
                    else: R=rect
                    uv.append([(R[0]+x*R[2])/N,1-(R[1]+y*R[3])/N]);part.append(pf)
                ids.append(mp[k])
            for k in range(1,len(ids)-1): tri.append([ids[0],ids[k],ids[k+1]])
    hide=set();waist=J['thigh_l'][1]+.10
    if outfit:
        P,ww,F,U,dl,R=fit('outfit_'+outfit);hide|=dl
        par=list(range(len(U)))
        def fd(a):
            while par[a]!=a: par[a]=par[par[a]];a=par[a]
            return a
        uk={};
        for f in F:
            for c in f: k=(round(U[c[1]][0],4),round(U[c[1]][1],4));par[fd(c[1])]=fd(uk.setdefault(k,c[1]));par[fd(c[1])]=fd(f[0][1])
        mxy={}
        for f in F:
            for c in f: r0=fd(c[1]);mxy[r0]=max(mxy.get(r0,-9),P[c[0]][1])
        istop=[mxy[fd(f[0][1])]>J['upperarm_l'][1]-.12 for f in F];sports=leg;FP=[1 if q else (2 if sports else 0) for q in istop]
        o=cv2.imread(TX+'outfit_'+outfit+'.jpg')
        if outfit=='female_casualsuit01': q=cv2.imread(TX+'outfit_female_sportsuit01.jpg');h=int(o.shape[0]*.425);o[:h]=q[:h]
        o=cv2.resize(o,(584,584),interpolation=cv2.INTER_AREA)
        # áo: bỏ logo, đưa về xám để đổi màu từng người
        mask=np.zeros((584,584),np.uint8);bot=np.zeros((584,584),np.uint8)
        for f,tp in zip(F,istop):
            p=np.array([[U[c[1]][0]*584,(1-U[c[1]][1])*584] for c in f],np.int32)
            cv2.fillPoly(mask if tp else bot,[p],255)
        mask=cv2.dilate(mask,np.ones((9,9)));bot=cv2.dilate(bot,np.ones((3,3)))
        lab=o.astype(np.float32);med=np.median(o[mask>0],axis=0);df=np.abs(lab-med).sum(2);logo=((df>95)&(mask>0)&(bot==0)).astype(np.uint8)*255
        # chỉ xoá mảng nằm giữa thân áo, giữ viền
        nlab,lb,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(logo,cv2.MORPH_CLOSE,np.ones((11,11))))
        rm=np.zeros_like(logo)
        for k in range(1,nlab):
            x,y,w,h,ar=st[k]
            if .55<w/max(h,1)<1.8 and 30<w<190 and h>30 and ar>w*h*.3: rm[lb==k]=255
        o=cv2.inpaint(o,cv2.dilate(rm,np.ones((9,9))),7,cv2.INPAINT_TELEA)
        gy=cv2.cvtColor(o,cv2.COLOR_BGR2GRAY).astype(np.float32);t=(mask>0)&(bot==0);gm=np.median(gy[t]);gy=np.clip(gy/gm*188,0,255)
        o=o.copy();o[t]=gy[t][:,None]
        if sports: 
            gb=cv2.cvtColor(o,cv2.COLOR_BGR2GRAY).astype(np.float32);q=(bot>0);gb=cv2.GaussianBlur(gb,(0,0),9);md=np.median(gb[q]);o[q]=np.clip(150+(gb[q]-md)*.35,0,255)[:,None]
        atl.paste(Image.fromarray(o[...,::-1]),of[:2])
        add(P,ww,F,U,of,FP)
    if body=='full':
        F=[[tuple(c) for c in f] for f in faces['body']];P,ww,U=v.copy(),W,VT
        # làm phẳng phần áo quần che
        nb=[set() for _ in range(len(P))]
        for f in F:
            i=[c[0] for c in f]
            for a,b in zip(i,i[1:]+i[:1]): nb[a].add(b);nb[b].add(a)
        hip=J['thigh_l'][1];ch=J['upperarm_l'][1];zone=[i for i in bodyv if (abs(P[i,0])<.11 and hip-.12<P[i,1]<hip+.02 and P[i,2]>-.02) or (.05<abs(P[i,0])<.13 and ch-.17<P[i,1]<ch-.08 and P[i,2]>.05)]
        for _ in range(14):
            Q=P.copy()
            for i in zone: Q[i]=P[list(nb[i])].mean(0)
            P=Q
        low=P[:,1]<.078;add(P,ww,F,U,full,0,skip=low,isSkin=True)
    else:
        P,ww,F,U,_,R=fit('body_'+body);hd=np.array([P[i,1]<.07 or (len(hide)>0 and all(int(x) in hide for x in R[i])) for i in range(len(P))]);add(P,ww,F,U,full,0,skip=hd,isSkin=True)
    P,ww,F,U,_,_=fit('eyes_low-poly');hb=order.index('head');ww=np.zeros((len(P),len(order)));ww[:,hb]=1;add(P,ww,F,U,ey,3)
    P,ww,F,U,_,_=fit('eyebrows_'+brow);ww=np.zeros((len(P),len(order)));ww[:,hb]=1;add(P,ww,F,U,br,4)
    e=np.array(Image.open(TX+'eyebrows_'+brow+'.png').convert('RGBA').resize(br[2:],Image.LANCZOS)).astype(np.float32);e[...,:3]=np.array(haircol or [30,22,18])*.8;e[...,3]=np.clip(e[...,3]*1.35,0,255);atl.paste(Image.fromarray(e.astype(np.uint8),'RGBA'),br[:2])
    if hair:
        P,ww,F,U,_,_=fit('hair_'+hair);ww=np.zeros((len(P),len(order)));ww[:,hb]=1;add(P,ww,F,U,hr,4)
        h=np.array(img('hair_'+hair+'.png',hr[2],True)).astype(np.float32);al=h[...,3];mc=h[al>128][:,:3].mean(0);rgb=h[...,:3];rgb=np.where(al[...,None]>40,rgb,mc)
        l=rgb.mean(2,keepdims=True)/mc.mean();col=np.array(haircol or [30,22,18],np.float32);rgb=np.clip(col*(l**1.25)*1.25,0,255)
        atl.paste(Image.fromarray(np.dstack([rgb,al]).astype(np.uint8),'RGBA'),hr[:2])
    pos,wt,uv,part,nrm=map(np.array,(pos,wt,uv,part,nrm));tri=np.array(tri)
    ix=np.argsort(-wt,axis=1)[:,:4];w4=np.take_along_axis(wt,ix,1);w4/=np.maximum(w4.sum(1,keepdims=True),1e-9)
    armn=[k for k,n in enumerate(order) if any(a in n for a in('upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))];hn=[k for k in armn if 'arm' not in order[k]]
    aR=np.zeros((len(pos),4))
    for i,p in enumerate(pos):
        a,b=J['upperarm_'+('l' if p[0]>0 else 'r')],J['hand_'+('l' if p[0]>0 else 'r')];d=b-a;aR[i]=[wt[i,armn].sum(),np.clip((p-a)@d/(d@d),-.3,1.3),wt[i,hn].sum(),part[i]]
    b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
    buf=io.BytesIO();atl.save(buf,'WEBP',quality=84 if kit else 80,alpha_quality=80,method=6)
    fp=v[bi];fp=fp[(fp[:,1]<.105)|(fp[:,1]>J['head'][1]-.03)]
    eyes=[r(v[sorted({c[0] for f in faces[k] for c in f})].mean(0)) for k in('helper-l-eye','helper-r-eye')]
    out=dict(bones=bones,eyes=eyes,top=height,kit=kit,p=b64(np.round(pos*16000).astype('<i2')),nn=b64(np.round(nrm*127).astype('i1')),uv=b64(np.round(np.clip(uv,0,1)*65535).astype('<u2')),
      i=b64(tri.astype('<u2')),si=b64(ix.astype(np.uint8)),sw=b64(np.round(w4*255).astype(np.uint8)),a=b64(np.round(aR*8000).astype('<i2')),fp=b64(np.round(fp*16000).astype('<i2')),tex=base64.b64encode(buf.getvalue()).decode())
    json.dump(out,open('../v6/ch_'+name+'.json','w'),separators=(',',':'));atl.convert('RGB').resize((400,400)).save(f'/tmp/a_{name}.jpg')
    print(name,len(pos),'v',len(tri),'t',len(json.dumps(out))//1024,'KB tex',len(buf.getvalue())//1024,'hip %.2f'%J['thigh_l'][1])
mu=lambda m:[('maxmuscle-minweight',m),('averagemuscle-minweight',1-m)]
avg=[('averagemuscle-averageweight',1)]
make('run','male','young',mu(.45),'young_asian_male',1.75,'full',hair='short02',kit=1)
make('cyc','male','young',mu(.6),'young_asian_male',1.77,'full',kit=1)
make('rm','male','young',mu(.35),'young_caucasian_male',1.75,'male1591',hair='short04',kit=1)
make('rf','female','young',[('averagemuscle-minweight',.75),('averagemuscle-averageweight',.25)],'young_asian_female',1.74,'female1605','female_casualsuit01','ponytail01',leg=True,brow='eyebrow003')
make('cm','male','young',avg,'middleage_asian_male',1.75,'male1591','male_casualsuit04','short03')
make('cf','female','young',avg,'middleage_asian_female',1.74,'female1605','female_casualsuit01','bob02',brow='eyebrow003')
make('om','male','old',avg,'old_asian_male',1.74,'male1591','male_casualsuit02','short04',haircol=[150,148,145],desat=.3)
make('of','female','old',avg,'old_asian_female',1.73,'female1605','female_casualsuit01','rehmanpolanski_hair_bun_brown',haircol=[128,124,122],desat=.15)
make('km','male','child',avg,'young_asian_male',1.74,'male1591','male_casualsuit04','short02')
make('kf','female','child',avg,'young_asian_female',1.74,'female1605','male_casualsuit04','bob02',brow='eyebrow003')
