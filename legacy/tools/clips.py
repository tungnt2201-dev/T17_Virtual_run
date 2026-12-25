from mocap import *
K=128;H=8
def steps(f):
    P,R,dt=bvh(D+f+'.bvh');n=len(P['Hips']);hip=P['Hips'];v=np.gradient(gf(hip[:,[0,2]],20,axis=0),dt,axis=0);sp=np.hypot(*v.T);h=gf(np.unwrap(np.arctan2(v[:,0],v[:,1])),30)
    Hh=Ro.from_euler('y',-h[:,None]);L=np.median(np.linalg.norm(P['LeftUpLeg']-P['LeftLeg'],axis=1))+np.median(np.linalg.norm(P['LeftLeg']-P['LeftFoot'],axis=1))
    loc=lambda a:Hh.apply(a-np.c_[hip[:,0],np.zeros(n),hip[:,2]]);g=min(np.percentile(P[k][:,1],3) for k in('LeftToeBase','RightToeBase'))
    q={k:loc(P[k]) for k in P};rv={k:(Hh*R[k]) for k in R}
    ch={}
    B=np.c_[(q['LeftUpLeg']+q['RightUpLeg'])/2/L];B[:,1]-=g/L
    ch['B']=np.c_[B[:,0],B[:,1],B[:,2],rv['Hips'].as_rotvec(),rv['Spine1'].as_rotvec(),rv['Head'].as_rotvec()]
    for s in('Left','Right'):
        a=q[s+'Foot']/L;a[:,1]-=g/L;hipj=q[s+'UpLeg']/L;kn=q[s+'Leg']/L;mid=(hipj+a)/2;pol=kn-mid;pol/=np.linalg.norm(pol,axis=1,keepdims=True)
        ua=q[s+'ForeArm']-q[s+'Arm'];ua/=np.linalg.norm(ua,axis=1,keepdims=True);fa=q[s+'Hand']-q[s+'ForeArm'];fa/=np.linalg.norm(fa,axis=1,keepdims=True)
        toe=P[s+'ToeBase']-P[s+'Foot'];tl=np.linalg.norm(toe,axis=1);pit=-np.arcsin(np.clip(toe[:,1]/tl,-1,1))
        w=np.c_[a[:,0]-B[:,0]*0,a[:,1],a[:,2],pit,pol,ua,fa]
        if s=='Right': w[:,[0,4,7,10]]*=-1
        ch[s]=w
    pk=[]
    for s in('Left','Right'):
        z=gf(q[s+'Foot'][:,2],2)
        pk+=[(i,s) for i in range(2,n-2) if z[i]==z[max(0,i-22):i+23].max() and z[i]>.12]
    pk.sort();out=[]
    for (a,s),(b,s2) in zip(pk,pk[1:]):
        T=2*(b-a)*dt
        if s==s2 or not .5<T<1.8: continue
        t=a+(b-a)*np.arange(K//2)/(K//2);ti=t.astype(int);u=(t-ti)[:,None];S=lambda x:x[ti]*(1-u)+x[np.minimum(ti+1,n-1)]*u
        o='Right' if s=='Left' else 'Left';Bm=S(ch['B']).copy();M=np.array([-1,1,1]+[1,-1,-1]*3)
        if s=='Right': Bm=Bm*M
        side=np.r_[S(ch[s]),S(ch[o])];body=np.r_[Bm,Bm*M]
        e=np.linalg.norm(side[0,:3]-side[-1,:3])+np.linalg.norm(side[63,:3]-side[64,:3])+.4*np.linalg.norm(side[63,7:]-side[64,7:])+.4*np.linalg.norm(side[0,7:]-side[-1,7:])+abs(body[63]-body[64]).sum()*.3
        vv=sp[a:b].mean()/L;out.append((e,np.c_[body,side],vv,T))
    return out
def smooth_cyc(X):
    F=np.fft.rfft(X,axis=0);F[H+1:]=0;return np.fft.irfft(F,K,axis=0),F
CL={}
def clip(name,files,vr=(0,99),top=8):
    S=[x for f in files for x in steps(f) if vr[0]<x[2]*.86<vr[1]];S.sort(key=lambda x:x[0]);S=S[:top]
    v=np.mean([s[2] for s in S]);T=np.mean([s[3] for s in S]);X=np.mean([s[1] for s in S],0);X,F=smooth_cyc(X)
    # lúc chạm và rời đất: bàn chân thấp và lùi đúng tốc độ
    sd=X[:,12:];y=sd[:,1];z=sd[:,2];pit=sd[:,3];zt=z+.16*np.cos(pit);yt=y-.16*np.sin(pit);vz=(np.roll(zt,-1)-np.roll(zt,1))*K/2/T;yh=y+.03*0
    low=np.minimum(yt-np.min(yt),(y-np.min(y)))<.035;ok=low&(vz<-.45*v)
    i0=0
    while not ok[i0%K] and i0<40: i0+=1
    i1=i0
    while ok[i1%K] and i1<K: i1+=1
    D_=(i1-i0)/K;X=np.roll(X,-i0,axis=0);B=X[:,:12];
    # thân tính theo pha của chân trái nên quay cùng
    ms=int((i1-i0)*.45);X[:,12+3]-=np.median(X[max(0,ms-4):ms+5,12+3]);a0=X[:i1-i0,12+1].min();X[:,12+1]-=a0;hy=X[:,1].mean()
    _,F=smooth_cyc(X);C=[]
    for c in range(X.shape[1]):
        C.append([F[0,c].real/K]+[x for k in range(1,H+1) for x in(2*F[k,c].real/K,-2*F[k,c].imag/K)])
    CL[name]=dict(v=round(v,3),T=round(T,3),D=round(D_,3),a0=round(float(a0),4),C=[[round(float(q),4) for q in c] for c in C])
    ua=X[:,12+7:12+10];an=np.degrees(np.arctan2(ua[:,2],-ua[:,1]));print(f"{name:8s} n{len(S)} v={v*.86:.2f} T={T:.2f} S={v*T*.86:.2f} D={D_:.2f} khuỷu {an.min():.0f}..{an.max():.0f} gót {X[:,13].max()*.86:.2f} pitch {np.degrees(X[:,15].min()):.0f}..{np.degrees(X[:,15].max()):.0f} hông {hy:.3f} err {S[0][0]:.2f}..{S[-1][0]:.2f}")
clip('w_slow',['37_01','07_04','07_05'],(0,1.15))
clip('w_norm',['07_01','07_02','08_02','08_03','39_01'],(1.1,1.8))
clip('w_brisk',['07_12','08_01'],(1.55,2.4))
clip('w_easy',['82_12','82_09','82_11','81_04'],(.7,1.7))
clip('w_long',['08_05','08_11'],(.9,2.2))
clip('r_jog',['16_36','16_35','16_46','02_03'],(2,3.1))
clip('r_end',['35_%d'%i for i in range(17,27)],(2.6,3.9),14)
clip('r_fast',['09_%02d'%i for i in range(1,12)],(3.0,6),12)
clip('r_light',['16_55','16_56','16_45','78_06'],(2,5))
json.dump(CL,open('../v7/gaits.json','w'),separators=(',',':'));print(os.path.getsize('../v7/gaits.json')//1024,'KB')
