import numpy as np,sys,glob,os,json
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d as gf
D='/home/claude/dl/mocap/'
def bvh(f):
    L=open(f).read().split('\n');N=[];st=[];i=0;ch=0
    while 'MOTION' not in L[i]:
        w=L[i].split()
        if not w: i+=1;continue
        if w[0] in('ROOT','JOINT'): N.append(dict(n=w[1],p=st[-1] if st else -1));cur=len(N)-1
        elif w[0]=='End': N.append(dict(n=N[st[-1]]['n']+'_end',p=st[-1]));cur=len(N)-1
        elif w[0]=='{': st.append(cur)
        elif w[0]=='}': st.pop()
        elif w[0]=='OFFSET': N[cur]['o']=np.array([float(x) for x in w[1:4]])
        elif w[0]=='CHANNELS': N[cur]['c']=(ch,w[2:]);ch+=int(w[1])
        i+=1
    fr=float(L[i+2].split()[-1]);M=np.array([[float(x) for x in l.split()] for l in L[i+3:] if l.strip()])
    P={};R={};sc=2.54/.45/100
    for k,b in enumerate(N):
        o=np.tile(b['o'],(len(M),1)).astype(float);r=Ro.identity(len(M))
        if 'c' in b:
            c0,cs=b['c'];rot=[(q[0],c0+j) for j,q in enumerate(cs) if 'rotation' in q]
            for j,q in enumerate(cs):
                if 'position' in q: o[:,'XYZ'.index(q[0])]=M[:,c0+j]
            r=Ro.from_euler(''.join(a for a,_ in rot),M[:,[j for _,j in rot]],degrees=True)
        if b['p']<0: P[k]=o;R[k]=r
        else: P[k]=P[b['p']]+R[b['p']].apply(o);R[k]=R[b['p']]*r
    nm={b['n']:k for k,b in enumerate(N)}
    return {n:P[k][1:]*sc for n,k in nm.items()},{n:R[k][1:] for n,k in nm.items()},fr
def cyc(f,K=128):
    P,R,dt=bvh(D+f+'.bvh');n=len(P['Hips']);hip=P['Hips']
    v=np.gradient(gf(hip[:,[0,2]],25,axis=0),dt,axis=0);sp=np.hypot(*v.T);h=np.arctan2(v[:,0],v[:,1])
    leg=np.median(np.linalg.norm(P['LeftUpLeg']-P['LeftLeg'],axis=1))+np.median(np.linalg.norm(P['LeftLeg']-P['LeftFoot'],axis=1))
    H=Ro.from_euler('y',-gf(np.unwrap(h),30)[:,None]);loc=lambda a:H.apply(a-np.c_[hip[:,0],np.zeros(n),hip[:,2]])
    q={k:loc(P[k]) for k in P}
    z=q['LeftFoot'][:,2];zs=gf(z,3);pk=[i for i in range(8,n-8) if zs[i]==zs[i-8:i+9].max() and zs[i]>.1]
    # tiếp đất: đỉnh trước rồi chân bắt đầu lùi
    best=[]
    for a,b in zip(pk,pk[1:]):
        T=(b-a)*dt
        if not .45<T<1.7: continue
        e=sum(np.linalg.norm(q[k][a]-q[k][b]) for k in('LeftFoot','RightFoot','LeftHand','RightHand','LeftForeArm','RightForeArm','Head'));s=sp[a:b].mean();best.append((e+2*sp[a:b].std(),a,b,T,s))
    if not best: return None
    best.sort();best=[x for x in best if x[0]<best[0][0]*1.6+.05][:4];out=None
    g0=min(np.percentile(P[k][:,1],2) for k in('LeftToeBase','RightToeBase'))
    for e,a,b,T,s in best:
        t=a+(b-a)*np.arange(K)/K;ti=t.astype(int);u=(t-ti)[:,None]
        S=lambda x:x[ti]*(1-u)+x[np.minimum(ti+1,n-1)]*u
        RR=lambda nme:(H*R[nme])[ti]
        d=dict(T=T,v=s,stride=T*s)
        for k in q: d['p_'+k]=S(q[k])-[0,g0,0]
        for k in('Hips','Spine1','Head','LeftFoot','RightFoot','LeftHand','RightHand'): d['r_'+k]=RR(k).as_rotvec()
        if out is None: out={k:[v] for k,v in d.items()}
        else:
            for k in d: out[k].append(d[k])
    r={k:np.mean(v,axis=0) for k,v in out.items()};r['leg']=leg;r['n']=len(best);r['err']=best[0][0];return r
if __name__=='__main__':
    for f in sorted(os.path.basename(x)[:-4] for x in glob.glob(D+'*.bvh')):
        try: c=cyc(f)
        except Exception as e: print(f,'ERR',e);continue
        if not c: print(f,'-');continue
        sh,el,wr=c['p_LeftArm'],c['p_LeftForeArm'],c['p_LeftHand'];a=el-sh;ang=np.degrees(np.arctan2(a[:,2],-a[:,1]));fa=wr-el;fl=np.degrees(np.arccos(np.clip((a*fa).sum(1)/np.linalg.norm(a,axis=1)/np.linalg.norm(fa,axis=1),-1,1)))
        kn=c['p_LeftLeg']-c['p_LeftUpLeg'];th=np.degrees(np.arctan2(kn[:,2],-kn[:,1]));tr=c['p_Neck']-c['p_Hips'];ln=np.degrees(np.arctan2(tr[:,2],tr[:,1])).mean();yaw=np.degrees(c['r_Spine1'][:,1]-c['r_Hips'][:,1])
        print(f"{f} v={c['v']:.2f} T={c['T']:.2f} str={c['stride']:.2f} leg={c['leg']:.2f} arm {ang.min():.0f}..{ang.max():.0f} elbow {fl.min():.0f}..{fl.max():.0f} thigh {th.min():.0f}..{th.max():.0f} lean {ln:.0f} twist {np.ptp(yaw):.0f} heel {c['p_LeftFoot'][:,1].max():.2f} bob {np.ptp(c['p_Hips'][:,1]):.3f} n{c['n']} err {c['err']:.2f}")
