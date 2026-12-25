"""Công viên Thanh Xuân: hình ảnh bản đồ OpenStreetMap (poly.json, toạ độ điểm ảnh) -> data/maps/thanh-xuan.json (mét, bắc ở trên)."""
import json,math,sys
import numpy as np,cv2
from shapely.geometry import Polygon,LineString,Point,MultiPolygon
from shapely.ops import unary_union,nearest_points
S,OX,OY=.70097,665,604
D=json.load(open('poly.json'))
m=lambda p:((p[0]-OX)*S,(p[1]-OY)*S)
c1=lambda p:m((230+p[0]/2,170+p[1]/2)); c2=lambda p:m((330+p[0]/2.3,640+p[1]/2.3))
big=lambda g:max(g.geoms,key=lambda a:a.area) if hasattr(g,'geoms') else g
r1=lambda L,n=2:[[round(float(a),n),round(float(b),n)] for a,b in L]
def dense(L,step=3,closed=False):
    l=LineString(L);n=max(2,round(l.length/step));return [l.interpolate(i/n,True).coords[0] for i in range(n+(0 if closed else 1))]
def chaikin(L,k=2,closed=False):
    for _ in range(k):
        q=[];n=len(L)
        for i in range(n if closed else n-1):
            a,b=L[i],L[(i+1)%n];q+=[(.75*a[0]+.25*b[0],.75*a[1]+.25*b[1]),(.25*a[0]+.75*b[0],.25*a[1]+.75*b[1])]
        L=q if closed else [L[0]]+q+[L[-1]]
    return L
lake=Polygon([m(p) for p in D['lake'][0][1]])
lake=lake.union(Polygon([c1(p) for p in((740,970),(800,935),(880,922),(940,930),(1000,960),(1000,800),(740,800))]))
# bản đồ có cầu cong che một phần mặt hồ phía đông: lấp lại
lake=big(lake.buffer(7,quad_segs=16).buffer(-14,quad_segs=16).buffer(7,quad_segs=16))
rnd=lambda g,r:big(g.buffer(r,quad_segs=24).buffer(-2*r,quad_segs=24).buffer(r,quad_segs=24))
RIM,LOOP=7.6,11.3
loop=rnd(lake.buffer(LOOP,quad_segs=24),16);rim=big(loop.buffer(RIM-LOOP,quad_segs=24))
print('hồ',round(lake.area),'m2, đường trên',round(loop.exterior.length),'m, bờ',round(rim.exterior.length))
st=lambda L:[m(p) for p in L]
roads=[('Phố Hoàng Minh Giám',st([(585,-60),(640,55),(730,180),(795,262),(895,390),(990,512),(1095,650),(1180,760),(1290,930),(1400,1080)]),16),
 ('Phố Hoàng Ngân',st([(60,655),(150,590),(238,527),(365,432),(465,360),(580,276),(712,180),(780,130),(860,75),(975,-10)]),9),
 ('Đường Khuất Duy Tiến',st([(20,275),(130,415),(230,552),(275,612),(330,688),(456,853),(556,983),(640,1095),(740,1230)]),12),
 ('Đường Lê Văn Lương',st([(480,1195),(600,1108),(670,1058),(721,1025),(800,970),(865,922),(920,872),(978,812),(1040,752),(1100,697),(1160,652),(1260,578),(1360,508),(1527,390)]),24),
 ('Phố Nguyễn Thị Thập',st([(905,398),(1000,325),(1100,255),(1240,150),(1330,80)]),9),
 ('Ngõ 1 Hoàng Minh Giám',st([(965,470),(1050,402),(1110,360),(1200,295),(1300,220)]),7),
 ('Đường nội khu',st([(362,432),(330,385),(287,325),(292,250),(320,165),(352,95),(430,40)]),8),
 ('Ngõ 187 Nguyễn Tuân',st([(910,900),(985,1005),(1075,945),(1160,880),(1215,840)]),7),
 ('Đường Khuất Duy Tiến',st([(60,430),(200,615),(300,745),(356,822),(470,975),(580,1120),(640,1200)]),10)]
viaduct=st([(-60,235),(50,390),(170,550),(262,672),(378,818),(473,930),(534,1003),(591,1075),(700,1215),(800,1345)])
R={i:LineString(chaikin(r[1],2)) for i,r in enumerate(roads)}
def block(d,rr):
    big_=Polygon(st([(0,0),(1500,0),(1500,1230),(0,1230)]))
    g=big_.difference(unary_union([R[i].buffer(roads[i][2]/2+d,quad_segs=8) for i in (0,1,2,3)]))
    g=[a for a in g.geoms if a.contains(Point(0,0))][0];return big(g.buffer(-rr,quad_segs=16).buffer(rr,quad_segs=16))
ring=block(5.6,14)
park=Polygon([m(p) for p in D['park'][0][1]]).buffer(4).buffer(-4)
fence=block(8.6,6).intersection(park.buffer(2)); 
# công trình
LB={(975,373):17,(973,413):17,(1015,472):24,(1062,491):24,(1069,531):24,(1114,583):34,(1182,524):18,(1226,521):18,(1284,461):18,(1368,401):18,(820,172):26,(875,110):28,(960,130):28,(1030,238):28,(1010,190):28,(906,300):29,(1225,720):32,(1356,680):30,(1311,592):26,(1446,490):21,(1248,975):30,(1452,335):25,(1290,1115):30,(1190,1120):22,(1085,980):20,(1100,1060):20,(1257,1040):16,(580,130):5,(640,160):5,(1070,130):4,(1140,90):4,(1240,295):4,(1100,420):3,(1140,420):3}
TY={(1311,592):'glass',(1446,490):'office',(1225,720):'glass',(1190,1120):'office'}
bl=[]
road_all=unary_union([R[i].buffer(roads[i][2]/2+4.2) for i in R]+[LineString(chaikin(viaduct,2)).buffer(16)])
keep=unary_union([ring.exterior.buffer(3.2),road_all])
hall=None;inner=[]
for A,q in D['bld']:
    if len(q)<4:continue
    g=Polygon(q).buffer(0)
    if g.is_empty:continue
    g=big(g);c=(g.centroid.x,g.centroid.y)
    if c[0]<290 and c[1]<395 or c[1]>1185 or c[0]>1495:continue
    w=big(Polygon([m(p) for p in g.exterior.coords]).buffer(0))
    if w.area<70:continue
    h=big(w.difference(keep))
    if h.is_empty or h.area<max(70,.5*w.area):continue
    h=h.simplify(1.3)
    if abs(c[0]-678)<25 and abs(c[1]-757)<25:hall=h;continue
    if len(h.exterior.coords)>17:h=h.simplify(2.6)
    k=min(LB,key=lambda a:math.dist(a,c));near=math.dist(k,c)<40
    f=LB[k] if near else (3 if h.area<260 else 5 if h.area<700 else 7 if h.area<1500 else 9)
    t=TY.get(k) if near else None
    if not t:t='school' if near and f<=5 else 'apt' if f>=12 else 'office' if h.area>500 else 'apt'
    ins=park.contains(h.centroid)
    if ins:f,t=2,'office'
    # sát hàng rào phía Lê Văn Lương: nhà thấp
    elif park.distance(h)<12 and c[1]>650:f=min(f,3)
    bl.append(dict(p=r1(list(h.exterior.coords)[:-1],1),f=f,t=t))
for c,w,d,f,t in [((233,408),26,40,37,'glass'),((206,318),24,40,39,'apt'),((198,222),24,40,40,'apt'),((262,120),40,26,30,'apt'),((70,300),30,44,34,'glass'),((95,150),26,40,28,'apt'),((190,765),30,24,18,'office'),((110,690),24,40,24,'glass'),((235,870),40,14,5,'school'),((330,940),36,14,5,'school')]:
    a=.92;x,y=m(c);P=[(x+u*math.cos(a)-v*math.sin(a),y+u*math.sin(a)+v*math.cos(a)) for u,v in((-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2))]
    if Polygon(P).intersection(keep).area<5:bl.append(dict(p=r1(P,1),f=f,t=t))
    else:print('bỏ nhà',c)
print('nhà',len(bl))
hall=Polygon([c2(p) for p in((775,140),(862,152),(842,302),(907,310),(895,402),(680,373),(692,275),(757,283))])
fence=big(fence.difference(unary_union([Polygon(b['p']).buffer(1.2) for b in bl if not park.buffer(-6).contains(Polygon(b['p']))])));fence=big(fence.buffer(-3).buffer(3))
# sân thể thao
courts=[]
q_=[[(598,168),(655,176),(640,293),(580,284)],[(663,127),(720,135),(700,252),(648,244)],[(890,164),(949,172),(932,288),(875,279)],[(944,216),(997,222),(982,342),(927,333)],[(1078,293),(1142,362),(1007,458),(951,387)],[(1142,360),(1192,425),(1068,518),(1015,455)]]
D['pit']=[a for a in D['pit'] if not(560<np.mean(a[1],0)[0]<900 and 690<np.mean(a[1],0)[1]<870)]+[(1,[(330+x/2.3,640+y/2.3) for x,y in q]) for q in q_]
for A,q in D['pit']:
    c=np.mean(q,0)
    if c[0]>1000 or c[1]>1000 or c[0]<290 and c[1]<200:continue
    b=cv2.minAreaRect(np.array([m(p) for p in q],np.float32)*100);(x,y),(w,h),a=b;x/=100;y/=100;w/=100;h/=100
    ins=park.contains(Point(x,y))
    courts.append([x,y,w,h,a,ins])
print('sân',[[round(v,1) if not isinstance(v,bool) else v for v in k] for k in courts])
circ=dict(E=(1013.5,649.5),W=(327.5,561),SE=(819,752),S=(516,739),N=(652,392),w=(397,453),ne=(746.5,337.5))
C={k:m(v) for k,v in circ.items()}
near=lambda p,L:nearest_points(LineString(L) if not hasattr(L,'interpolate') else L,Point(p))[0].coords[0]
lp=LineString(list(loop.exterior.coords));rg=LineString(list(ring.exterior.coords))
def snap(L,a=None,b=None):
    L=list(L)
    if a is not None:L=[near(L[0],a)]+L
    if b is not None:L=L+[near(L[-1],b)]
    return L
P=[]
def path(L,w,kind='paver',**k):P.append(dict(pts=r1(L),w=w,kind=kind,**k))
gate_s=near(m((648,1000)),rg)
path(snap(map(c1,[(285,676),(215,682),(165,705),(130,750),(119,790),(135,840),(170,868),(205,875),(232,868)]),lp,lp),3)                      #1 vòng tây
yard=c2((775,425))
path([c2((775,425)),c2((750,590)),c2((727,742)),c2((728,800)),gate_s],6,'asphalt')                                                             #2 trục nhà văn hóa
path(snap(map(c1,[(392,592),(440,550),(520,500),(565,475),(640,425)]),lp,None)+[near(c1((640,425)),rg)],3)                                     #3 lối bắc
path(snap([m((905,494)),c1((1396,690)),c1((1415,715)),c1((1385,742))],None,lp),2.6)                                                         #4 lối đông
path([c2((318,362)),c2((370,388)),c2((520,575)),c2((640,722)),c2((727,742))],5,'asphalt')                                                       #5 sân tây nhà văn hóa
path([c2((600,372)),c2((632,380)),yard,c2((930,423))],5,'asphalt')
path([c2((727,742)),c2((872,672)),c2((1036,560))],5,'asphalt')
path(snap(map(c2,[(250,243),(250,290),(300,318),(345,290),(366,240)]),lp,lp),2.4)
path([c2((300,318)),c2((305,350)),c2((318,362))],2.4)
path([c2((600,372)),c2((560,330)),near(c2((560,200)),lp)],2.4)
path(snap(map(c1,[(525,500),(537,580)]),None,lp),2.2)
path(snap(map(c1,[(600,455),(602,545),(602,585)]),None,lp),2.2)
path(snap(map(c1,[(345,585),(388,600)]),None,lp),2.4)
path(snap(map(c1,[(1055,345),(1115,365),(1130,402)]),None,lp),2.4)
path([c1((1070,205)),c1((1108,268)),c1((1115,365))],2.4)
path([c1((1115,365)),c1((1170,366)),near(c1((1250,366)),rg)],2.4)
path([near(c1((160,935)),rg),c1((160,935)),near(c1((232,885)),lp)],3)
path([(m(circ['W'])[0]+4,m(circ['W'])[1]+.5),near(m((400,570)),lp)],3)
for i in range(1): path([near(m(circ['E']),rg),m(circ['E'])],4)
for b in bl:
    g=big(Polygon(b['p']).difference(unary_union([LineString(p['pts']).buffer(p['w']/2+1.2) for p in P])))
    if g.area<Polygon(b['p']).area-.5:b['p']=r1(list(g.simplify(.5).exterior.coords)[:-1],1)
# cổng chính: Hoàng Minh Giám
u=np.array([.595,.803]);n=np.array([-.803,.595]);G=np.array(m((930.6,474)))
gA=near(G,LineString(list(fence.exterior.coords)));gR=near(gA,rg);gB=near(np.array(gA)+n*40,lp)
fan=np.array(m((909,491)))
A_=np.array(gR);B_=np.array(gB);n2=(B_-A_)/np.linalg.norm(B_-A_);u2=np.array([-n2[1],n2[0]])
fc=[A_-u2*13,A_+u2*13]+[tuple(A_+n2*(11+0)+u2*13)]+[tuple(A_+n2*17+np.array([math.cos(t)*u2[0]+math.sin(t)*n2[0],math.cos(t)*u2[1]+math.sin(t)*n2[1]])*17) for t in np.linspace(.25,math.pi-.25,14)]+[tuple(A_+n2*11-u2*13)]
fore=Polygon([tuple(map(float,p)) for p in fc]).buffer(0).difference(loop.buffer(2.0));fore=big(fore)
print('trục cổng',np.linalg.norm(B_-A_))
stairs=[near(c1(p),LineString(list(rim.exterior.coords))) for p in((388,612),(1217,497),(1478,808),(267,966),(904,940),(1398,1150))]
# bến thuyền từ quảng trường nam
s=lambda a,b:(1.2175*a+0,0)
pier=[m((519,722)),m((515,700)),m((497,683))]
o=dict(id='thanhxuan',lake=r1(dense(list(lake.exterior.coords),2,True)),rim=r1(dense(list(rim.exterior.coords),1.6,True)),loop=r1(dense(list(loop.exterior.coords),4,True)),
 ring=r1(dense(list(ring.exterior.coords),4,True)),fence=r1(dense(list(fence.exterior.coords),1.03,True)),paths=P,
 roads=[dict(name=a,pts=r1(chaikin(b,2)),w=w) for a,b,w in roads],viaduct=r1(chaikin(viaduct,2)),buildings=bl,hall=r1(list(hall.exterior.coords)[:-1]),
 pool=r1(cv2.boxPoints(cv2.minAreaRect(np.array([m(p) for p in D['lake'][3 if False else [i for i,(A,q) in enumerate(D['lake']) if 540<np.mean(q,0)[0]<590 and 800<np.mean(q,0)[1]<900][0]][1]],np.float32)))),
 courts=[dict(c=[round(k[0],1),round(k[1],1)],w=round(k[2],1),h=round(k[3],1),a=round(math.radians(k[4]),4),k='tennis' if k[5] and k[2]*k[3]<900 else 'foot') for k in courts if True],
 plaza=dict(c=r1([C['E']])[0],r=24),east=dict(c=r1([C['W']])[0],r=16),
 discs=[dict(c=r1([C['SE']])[0],r=14),dict(c=r1([C['S']])[0],r=12.5),dict(c=r1([C['N']])[0],r=17),dict(c=r1([C['w']])[0],r=6),dict(c=r1([C['ne']])[0],r=7.4)],
 stage=r1([m((456,417))])[0],spray=r1([m((716,474))])[0],stairs=r1(stairs),pier=r1(pier),forecourt=r1(dense(list(fore.exterior.coords),1.5,True)),
 gate=r1([gA])[0],axisA=r1([A_+n2*3])[0],axisB=r1([B_])[0],kids=r1([m((735,285))])[0])
json.dump(o,open(sys.argv[1] if len(sys.argv)>1 else 'tx.json','w'),ensure_ascii=False,separators=(',',':'))
# ảnh kiểm tra
f=2.2;W=1500;I=np.full((W,W,3),240,np.uint8);px=lambda L:np.array([[(a*f+W/2),(b*f+W/2)] for a,b in L],np.int32)
bg=np.load('st.npy');M=np.float32([[S*f,0,-OX*S*f+W/2],[0,S*f,-OY*S*f+W/2]]);I=cv2.addWeighted(cv2.warpAffine(bg,M,(W,W)),.45,I,.55,0)
cv2.polylines(I,[px(o['fence'])],True,(0,120,0),2);cv2.polylines(I,[px(o['ring'])],True,(40,60,200),5)
for r in o['roads']:cv2.polylines(I,[px(r['pts'])],False,(120,120,120),int(r['w']*f))
cv2.polylines(I,[px(o['viaduct'])],False,(150,110,190),int(25*f))
cv2.fillPoly(I,[px(o['forecourt'])],(180,220,250))
for k,c in(('rim',(90,170,90)),('lake',(200,160,90))):cv2.fillPoly(I,[px(o[k])],c)
cv2.polylines(I,[px(o['loop'])],True,(90,90,90),int(5*f))
for p in P:cv2.polylines(I,[px(p['pts'])],False,(60,90,140),int(p['w']*f))
for d in[o['plaza'],o['east']]+o['discs']:cv2.circle(I,tuple(px([d['c']])[0]),int(d['r']*f),(150,120,230),-1)
for b in bl:cv2.fillPoly(I,[px(b['p'])],(170,130,170));cv2.putText(I,str(b['f']),tuple(px([np.mean(b['p'],0)])[0]),0,.5,(0,0,0),1)
cv2.fillPoly(I,[px(o['hall'])],(90,90,220));cv2.fillPoly(I,[px(o['pool'])],(240,200,0))
for k in o['courts']:cv2.fillPoly(I,[np.int32(cv2.boxPoints(((k['c'][0]*f+W/2,k['c'][1]*f+W/2),(k['w']*f,k['h']*f),math.degrees(k['a']))))],(120,200,60))
cv2.polylines(I,[px(o['pier'])],False,(0,60,120),5)
for q in stairs+[gA,o['stage'],o['kids'],o['spray']]:cv2.circle(I,tuple(px([q])[0]),7,(0,0,255),-1)
cv2.line(I,tuple(px([o['axisA']])[0]),tuple(px([o['axisB']])[0]),(0,0,0),3);cv2.imwrite('ck.png',I)
