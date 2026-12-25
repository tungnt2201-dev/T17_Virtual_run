import re,sys
sys.path.insert(0,'/home/claude/park/human')
src=open('build2.py').read();exec(src[:src.index("def make(name")])
from scipy.spatial import ConvexHull
def tg(v,n,w):
    for l in gzip.open(D+'targets/'+n+'.target.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0].isdigit(): v[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
T=np.array([[f[0][0],f[k][0],f[k+1][0]] for f in faces['body'] for k in range(1,len(f)-1)])
bi=order.index
arm=[i for i,n in enumerate(order) if re.search('arm|hand|index|middle|ring|pinky|thumb',n)]
AW_=W[:,arm].sum(1)
torso=T[(AW_[T]<.5).all(1)]
def part(n): i=bi(n);return T[(W[T][:,:,i]>.0).any(1)&(W[T].argmax(2)==i).any(1)]
def joint(v,n,e='head'): return v[sorted({c[0] for f in faces[rig[n][e]['cube_name']] for c in f})].mean(0)
def slc(v,tri,p,n):
    n=n/np.linalg.norm(n);d=(v[tri]-p)@n;pts=[]
    for a,b in((0,1),(1,2),(2,0)):
        m=d[:,a]*d[:,b]<0;t=d[m,a]/(d[m,a]-d[m,b]);pts.append(v[tri[m,a]]+(v[tri[m,b]]-v[tri[m,a]])*t[:,None])
    P=np.concatenate(pts)
    if len(P)<5:return 0
    u=np.cross(n,[.3,.1,.9]);u/=np.linalg.norm(u);w=np.cross(n,u);q=np.c_[P@u,P@w];return ConvexHull(q).area
def norm(v,H):
    y=v[bodyv,1];return (v-[0,y.min(),0])*H/(y.max()-y.min())
TH,LA,CA=part('thigh_l'),part('upperarm_l'),part('calf_l')
def meas(v):
    J={n:joint(v,n) for n in('upperarm_l','lowerarm_l','thigh_l','calf_l','foot_l','pelvis','neck_01')};up=np.array([0,1.,0])
    s,h=J['upperarm_l'][1],J['thigh_l'][1];g=lambda k:slc(v,torso,np.array([0,h+(s-h)*k,0]),up)
    bust=max(g(k) for k in np.linspace(.6,.78,7));waist=min(g(k) for k in np.linspace(.2,.55,12));hip=max(g(k) for k in np.linspace(-.1,.16,9))
    lim=lambda tri,a,b,k:slc(v,tri,J[a]+(J[b]-J[a])*k,J[b]-J[a])
    vol=abs(np.einsum('ij,ij->i',v[T[:,0]],np.cross(v[T[:,1]],v[T[:,2]])).sum()/6)
    return dict(vai=2*J['upperarm_l'][0],nguc=bust,eo=waist,mong=hip,tay=lim(LA,'upperarm_l','lowerarm_l',.55),dui=max(lim(TH,'thigh_l','calf_l',k) for k in(.36,.42)),bapchan=max(lim(CA,'calf_l','foot_l',k) for k in(.2,.28,.36)),kg=vol*1000*1.0)
def base(sx,b,prop=True,eth=.8,age='young'):
    v=V0.copy();s=f'{sx}-{age}';target(v,f'asian-{s}',eth);target(v,f'caucasian-{s}',1-eth)
    for n,w in b: 
        target(v,f'universal-{s}-{n}',w)
        if prop: target(v,f'proportions/{s}-{n}-idealproportions',w*prop)
    return v
def show(t,m): print(f'{t:28s}',' '.join(f'{k} {x*(100 if k!="kg" else 1):5.1f}' for k,x in m.items()))

R='/home/claude/t17_virtual_run/'
BD=json.load(open(R+'data/body.json'));KS=list(BD['keys'])
def d(n):
    a=np.zeros_like(V0);tg(a,n,1);return a
pair=lambda p:(d(p+'-incr')-d(p+'-decr'))/2
MO=dict(vai=pair('torso/measure-shoulder-dist'),nguc=pair('torso/measure-bust-circ'),eo=pair('torso/measure-waist-circ'),mong=pair('torso/measure-hips-circ'),tay=pair('arms/measure-upperarm-circ'),dui=pair('legs/measure-thigh-circ')+.4*(pair('legs/l-upperleg-fat')+pair('legs/r-upperleg-fat')),bapchan=pair('legs/measure-calf-circ'),lung=pair('torso/torso-muscle-dorsi'),nguc2=pair('torso/torso-muscle-pectoral'))
# độ đổi (cm) của từng số đo khi biến dạng tăng 1, ở người cao 170
JA=np.array([[3.9,0,0,0,0,0,0],[5.2,16.2,0,0,0,0,0],[0,0,10.2,0,0,0,0],[0,0,0,14.1,0,1.9,0],[0,0,0,0,9.8,0,0],[0,0,0,2.5,0,11,0],[0,0,0,0,0,0,10.3]])
VAI=5. # từ khoảng cách hai khớp vai ra bề rộng vai đo ngoài, cm ở người cao 170
def cm(v,H): m=meas(norm(v,H));a=np.array([m[k] for k in KS])*100;a[0]+=VAI*H/1.7;return a,m['kg']
def solve(v,want,H,it=8,verb=''):
    x=np.zeros(7)
    for _ in range(it):
        c,kg=cm(v+sum(x[i]*MO[k] for i,k in enumerate(KS)),H);x+=np.linalg.solve(JA*H/1.7,want-c)*.85;x=np.clip(x,-2.2,3)
    v=v+sum(x[i]*MO[k] for i,k in enumerate(KS));c,kg=cm(v,H)
    if verb: print(f'{verb:14s} cao {H*100:.0f} {kg:.0f} kg','đo',np.round(c,1),'muốn',np.round(want,1),'hệ số',np.round(x,2))
    return v
def want(sx,cmv,H): r=BD[sx]['ref']/100;q=(H/r);return np.array([cmv[0]*q]+[c*q**.6 for c in cmv[1:]])
BODY=dict(m=dict(slim=[('averagemuscle-minweight',1)],fit=[('averagemuscle-minweight',.5),('averagemuscle-averageweight',.35),('maxmuscle-minweight',.15)],muscle=[('maxmuscle-averageweight',.75),('averagemuscle-averageweight',.25)],plump=[('averagemuscle-maxweight',.55),('averagemuscle-averageweight',.45)]),
          f=dict(slim=[('averagemuscle-minweight',1)],fit=[('averagemuscle-minweight',.45),('averagemuscle-averageweight',.55)],muscle=[('maxmuscle-minweight',.6),('averagemuscle-averageweight',.4)],plump=[('averagemuscle-maxweight',.5),('averagemuscle-averageweight',.5)]))
SX=dict(m='male',f='female')
def raw(sx,k):
    v=base(SX[sx],BODY[sx][k],.25 if k=='muscle' else 0);tg(v,'mouth/mouth-angles-up',.35);return v
if __name__=='__main__':
    P=R+'assets/ward.json';O=json.load(open(P));PS=3000;b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
    B={g:{k:raw(g,k) for k in BODY[g]} for g in 'mf'};O['body']={g+'_'+k:b64(np.round(v*PS).astype('<i2')) for g in B for k,v in B[g].items()}
    O['mo']={}
    for k,a in MO.items():
        i=np.where(abs(a).max(1)>.0004)[0];O['mo'][k]=[b64(i.astype('<u2')),b64(np.round(a[i]*20000).astype('<i2'))]
    e=np.zeros_like(V0)
    for s in('left','right'): tg(e,f'expression/units/asian/eye-{s}-closure',1)
    i=np.where(abs(e).max(1)>.0004)[0];O['blink']=[b64(i.astype('<u2')),b64(np.round(e[i]*20000).astype('<i2'))];print('chớp mắt',len(i),abs(e).max())
    O['ptri']={k:b64(t.astype('<u2').reshape(-1)) for k,t in dict(torso=torso,dui=TH,tay=LA,bapchan=CA).items()}
    json.dump(O,open(P,'w'),separators=(',',':'));print('ward.json',len(open(P).read())//1024,'KB')
    for g in 'mf':
        for t,q in BD[g]['types'].items():
            v=sum(w*B[g][k] for k,w in q['from'].items())+sum(w*MO[k] for k,w in q.get('add',{}).items());H=BD[g]['ref']/100
            solve(v,want(g,q['cm'],H),H,verb=g+' '+q['name'])
