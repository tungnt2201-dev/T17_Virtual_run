import cv2,numpy as np,json
o=np.load('st.npy').astype(int)
print({k:tuple(o[y,x][::-1]) for k,(x,y) in dict(lake=(600,600),park=(700,250),pit=(480,270),bld=(910,290),pool=(560,850),motor=(150,520),trunk=(1000,800)).items()})
def m(rgb,t=8):
    return (np.abs(o-np.array(rgb[::-1])).max(2)<=t).astype(np.uint8)
def polys(rgb,amin,eps,close=5,t=8):
    k=m(rgb,t);k=cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((close,close)));k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((3,3)))
    c,_=cv2.findContours(k,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);r=[]
    for q in c:
        A=cv2.contourArea(q)
        if A>=amin:r.append((A,cv2.approxPolyDP(q,eps,True)[:,0].tolist()))
    return sorted(r,key=lambda x:-x[0])
D={}
D['lake']=polys(tuple(o[600,600][::-1]),100,1.2,25);D['park']=polys(tuple(o[250,700][::-1]),2000,2,15)
D['pit']=polys(tuple(o[270,480][::-1]),60,2,3);D['bld']=polys(tuple(o[290,910][::-1]),50,2.2,5)
for k,v in D.items():print(k,len(v),[int(a[0]) for a in v][:12])
json.dump(D,open('poly.json','w'))
v=np.load('st.npy').copy()
for k,c in dict(lake=(255,0,0),park=(0,160,0),pit=(0,0,255),bld=(255,0,255)).items():
    for A,q in D[k]:cv2.polylines(v,[np.array(q)],True,c,1)
for x in range(0,1527,100):cv2.line(v,(x,0),(x,1233),(0,0,0),1);cv2.putText(v,str(x),(x+2,60),0,.4,(0,0,200),1)
for y in range(0,1233,100):cv2.line(v,(0,y),(1527,y),(0,0,0),1);cv2.putText(v,str(y),(282,y+11),0,.4,(0,0,200),1)
cv2.imwrite('v1.png',v[:,280:])
cv2.imwrite('c2.png',cv2.resize(np.load('st.npy')[640:1080,330:1070],None,fx=2.3,fy=2.3,interpolation=cv2.INTER_CUBIC))
