import re
src=open('build2.py').read();exec(src[:src.index("def make(name")])   # dùng lại phần đọc dữ liệu
TG=D+'targets/'
def tg(v,n,w):
    for l in gzip.open(TG+n+'.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0].isdigit(): v[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def webp(i,q=80,**k):
    b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6,**k);return base64.b64encode(b.getvalue()).decode()
O={};nv=len(V0);PS=3000
BODY=dict(m=dict(slim=[('averagemuscle-minweight',1)],fit=[('maxmuscle-minweight',.45),('averagemuscle-minweight',.55)],muscle=[('maxmuscle-averageweight',.9),('maxmuscle-minweight',.1)],plump=[('averagemuscle-maxweight',.55),('averagemuscle-averageweight',.45)]),
          f=dict(slim=[('averagemuscle-minweight',1)],fit=[('averagemuscle-minweight',.55),('averagemuscle-averageweight',.45)],muscle=[('maxmuscle-minweight',.6),('averagemuscle-averageweight',.4)],plump=[('averagemuscle-maxweight',.5),('averagemuscle-averageweight',.5)]))
O['body']={}
for g,sx in(('m','male'),('f','female')):
    for k,b in BODY[g].items():
        v=V0.copy();target(v,f'asian-{sx}-young',.8);target(v,f'caucasian-{sx}-young',.2)
        for n,w in b: target(v,f'universal-{sx}-young-{n}',w);target(v,f'proportions/{sx}-young-{n}-idealproportions',w)
        tg(v,'mouth/mouth-angles-up',.35);assert abs(v).max()*PS<32700,abs(v).max();O['body'][g+'_'+k]=b64(np.round(v*PS).astype('<i2'))
F_={'oval':[('head/head-oval',.8)],'round':[('head/head-round',.9),('cheek/l-cheek-volume-incr',.5),('cheek/r-cheek-volume-incr',.5)],'square':[('head/head-square',.75),('chin/chin-width-incr',.45),('chin/chin-bones-incr',.4)],
 'long':[('head/head-rectangular',.4),('head/head-fat-decr',.7),('cheek/l-cheek-bones-incr',.5),('cheek/r-cheek-bones-incr',.5),('nose/nose-scale-vert-incr',.3)],
 'vline':[('head/head-invertedtriangular',.8),('chin/chin-triangle',.55),('eyes/l-eye-scale-incr',.45),('eyes/r-eye-scale-incr',.45),('nose/nose-scale-horiz-decr',.4),('mouth/mouth-scale-horiz-decr',.25)],
 'sharp':[('head/head-diamond',.5),('nose/nose-scale-depth-incr',.5),('nose/nose-width2-decr',.4),('chin/chin-prominent-incr',.5),('eyes/l-eye-height2-decr',.3),('eyes/r-eye-height2-decr',.3),('mouth/mouth-upperlip-volume-incr',.3)]}
O['face']={}
for k,l in F_.items():
    v=np.zeros_like(V0)
    for n,w in l: tg(v,n,w)
    i=np.where(abs(v).max(1)>.0004)[0];O['face'][k]=[b64(i.astype('<u2')),b64(np.round(v[i]*20000).astype('<i2'))]
ix=np.argsort(-W,axis=1)[:,:4];w4=np.take_along_axis(W,ix,1);w4/=w4.sum(1,keepdims=True);O['si']=b64(ix.astype(np.uint8));O['sw']=b64(np.round(w4*255).astype(np.uint8))
O['bones']=[[n,order.index(rig[n]['parent']) if rig[n]['parent'] in order else -1]+[sorted({c[0] for f in faces[rig[n][e]['cube_name']] for c in f}) for e in('head','tail')] for n in order]
def tris(F):
    o=[]
    for f in F:
        for k in range(1,len(f)-1): o.append([f[0],f[k],f[k+1]])
    return np.array(o) # n,3,2
T=tris([[tuple(c) for c in f] for f in faces['body']]);O['bv']=b64(T[...,0].astype('<u2'));uvs=T[...,1];uq,iv=np.unique(uvs,return_inverse=True);O['bu']=b64(iv.reshape(-1).astype('<u2'));O['buv']=b64(np.round(np.clip(VT[uq],0,1)*65535).astype('<u2'))
O['eyeL']=sorted({c[0] for f in faces['helper-l-eye'] for c in f});O['eyeR']=sorted({c[0] for f in faces['helper-r-eye'] for c in f})
O['HC']=HC
Vm=V0.copy();target(Vm,'asian-male-young',1);target(Vm,'universal-male-young-averagemuscle-averageweight',1);WY=lambda P:P[:,1]
def pack_(f,split=False):
    me,a=load('proxies/'+f+'.pack');R=a['refs'].reshape(-1,3);w=a['weights'].reshape(-1,3);o=a['offsets'].reshape(-1,3);F=[];k=0
    for n in a['faceSizes'].tolist(): F.append(list(zip(a['faceVerts'][k:k+n].tolist(),a['faceUVs'][k:k+n].tolist())));k+=n
    return me,R,w,o,F,a['uvs'].reshape(-1,2),a['deleteVerts']
def enc(me,R,w,o,F,U,dl=None):
    T=tris(F);uv=np.unique(T[...,0]);uu=np.unique(T[...,1]);mv={x:i for i,x in enumerate(uv)};mu={x:i for i,x in enumerate(uu)}
    return dict(s=[[p,q,round(d,4)] for p,q,d in me['scale']],r=b64(R[uv].astype('<u2')),w=b64(np.round(np.clip(w[uv],-8,8)*4000).astype('<i2')),o=b64(np.round(np.clip(o[uv],-3.2,3.2)*10000).astype('<i2')),
      v=b64(np.vectorize(mv.get)(T[...,0]).astype('<u2').reshape(-1)),t=b64(np.vectorize(mu.get)(T[...,1]).astype('<u2').reshape(-1)),u=b64(np.round((U[uu]%1.0000001)*65535).astype('<u2')),**({'d':b64(np.array(dl).astype('<u2'))} if dl is not None else {})),len(T)
O['wear']={}
ws=(Vm[sorted({c[0] for f in faces[rig['thigh_l']['head']['cube_name']] for c in f})].mean(0))[1]; chest=(Vm[sorted({c[0] for f in faces[rig['upperarm_l']['head']['cube_name']] for c in f})].mean(0))[1]
def wear(n,parts,tint,shirt=None,q=78):
    me,R,w,o,F,U,dl=pack_('outfit_'+n);P=(Vm[R]*w[...,None]).sum(1)+o
    par=list(range(len(U)))
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]];a=par[a]
        return a
    uk={}
    for f in F:
        for c in f: k=(round(float(U[c[1]][0]),4),round(float(U[c[1]][1]),4));par[fd(c[1])]=fd(uk.setdefault(k,c[1]));par[fd(c[1])]=fd(f[0][1])
    mx={}
    for f in F:
        for c in f: r0=fd(c[1]);mx[r0]=max(mx.get(r0,-99),P[c[0]][1])
    top=[mx[fd(f[0][1])]>chest-1.2 for f in F]
    import glob
    fn=TX+me['material']['diffuse'];im=cv2.imread(fn);im=cv2.resize(im,(640,640),interpolation=cv2.INTER_AREA)
    if shirt: s2=cv2.resize(cv2.imread(TX+'outfit_'+shirt+'.jpg'),(640,640),interpolation=cv2.INTER_AREA);im[:272]=s2[:272]
    mask=np.zeros((640,640),np.uint8);bot=mask.copy()
    for f,tp in zip(F,top): cv2.fillPoly(mask if tp else bot,[np.array([[U[c[1]][0]*640,(1-U[c[1]][1])*640] for c in f],np.int32)],255)
    mask=cv2.dilate(mask,np.ones((9,9)));t=(mask>0)&(bot==0)
    if 't' in tint:
        med=np.median(im[t],axis=0);df=np.abs(im.astype(np.float32)-med).sum(2);logo=((df>90)&t).astype(np.uint8)*255;nl,lb,st,_=cv2.connectedComponentsWithStats(cv2.morphologyEx(logo,cv2.MORPH_CLOSE,np.ones((13,13))));rm=np.zeros_like(logo)
        for k in range(1,nl):
            x,y,ww,h,ar=st[k]
            if .5<ww/max(h,1)<2 and 26<ww<210 and h>26 and ar>ww*h*.2: rm[y-3:y+h+3,x-3:x+ww+3]=255
        im=cv2.inpaint(im,rm,7,cv2.INPAINT_TELEA);gy=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32);im[t]=np.clip(gy/np.median(gy[t])*188,0,255)[t][:,None]
    cv2.imwrite('/tmp/w_%s.jpg'%n,im)
    for p in parts:
        sel=[f for f,tp in zip(F,top) if p=='a' or tp==(p=='t')]
        if not sel: print('!!',n,p);continue
        e,nt=enc(me,R,w,o,sel,U,dl);e['tex']=n;e['tint']=1 if p in tint else 0;O['wear'][n+'_'+p]=e;print(n,p,nt,'tris',len(json.dumps(e))//1024,'KB')
    O.setdefault('tex',{})[n]=webp(Image.fromarray(im[...,::-1]),q)
wear('male_casualsuit04','tb','t');wear('male_casualsuit02','t','t');wear('male_casualsuit03','t','');wear('male_casualsuit05','t','')
wear('female_casualsuit01','tb','t','female_sportsuit01');wear('female_casualsuit02','b','');wear('female_sportsuit01','t','t')
wear('toigo_halter_dress_midi','a','');wear('male_elegantsuit01','tb','')
O['hair']={}
for k,n in dict(short1='short01',short2='short02',short3='short03',short4='short04',bob1='bob01',bob2='bob02',pony='ponytail01',bun='rehmanpolanski_hair_bun_brown',long='long01',braid='braid01',bangs='toigo_blunt_bob_with_bangs',afro='afro01').items():
    me,R,w,o,F,U,_=pack_('hair_'+n);e,nt=enc(me,R,w,o,F,U);h=np.array(Image.open(TX+me['material']['diffuse']).convert('RGBA').resize((512,512),Image.LANCZOS)).astype(np.float32);al=h[...,3];mc=h[al>128][:,:3].mean();l=h[...,:3].mean(2)
    l=np.where(al>40,l,mc);l=np.clip(np.clip(l/mc,.02,9)**.62*140,78,230);e['img']=webp(Image.fromarray(np.dstack([l,l,l,al]).astype(np.uint8),'RGBA'),72,alpha_quality=70);O['hair'][k]=e;print(k,nt,len(json.dumps(e))//1024,'KB')
O['brow']={}
for k,n in dict(b1='001',b2='003',b3='006',b4='010').items():
    me,R,w,o,F,U,_=pack_('eyebrows_eyebrow'+n);e,nt=enc(me,R,w,o,F,U);h=np.array(Image.open(TX+me['material']['diffuse']).convert('RGBA').resize((180,90),Image.LANCZOS));h[...,:3]=150;h[...,3]=np.clip(h[...,3].astype(float)*1.35,0,255);e['img']=webp(Image.fromarray(h,'RGBA'),80);O['brow'][k]=e
me,R,w,o,F,U,_=pack_('eyes_low-poly');O['eye']=enc(me,R,w,o,F,U)[0]
e=img('eyes_brown.png',128,True);bg=Image.new('RGBA',e.size,(225,220,214,255));bg.alpha_composite(e);O['eye']['img']=webp(bg.convert('RGB'),85)
O['skin']={}
for k,n in dict(m1='young_asian_male',m2='middleage_asian_male',m3='old_asian_male',m4='young_caucasian_male',m5='young_african_male',f1='young_asian_female',f2='middleage_asian_female',f3='old_asian_female',f4='young_caucasian_female',f5='young_african_female').items():
    i=Image.open(TX+'skin_%s.jpg'%n).convert('RGB').resize((1024,1024),Image.LANCZOS)
    if k[1]=='3': i=ImageEnhance.Color(i).enhance(.75)
    O['skin'][k]=webp(i,76)
j=json.dumps(O,separators=(',',':'));open('../v7/ward.json','w').write(j);print('TỔNG',len(j)//1024,'KB',{k:len(json.dumps(v))//1024 for k,v in O.items()})
