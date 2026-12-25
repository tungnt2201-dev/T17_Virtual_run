# Người trong công viên: dựng lại theo số đo thật (chiều cao dữ liệu vẫn 1,75; game tự nhân về chiều cao thật)
src=open('build2.py').read();b4=open('body4.py').read()
exec(b4.split("if __name__")[0])
i=src.index("def make(name");j=src.index("mu=lambda m")
s=src[i:j].replace("bi=bodyv;y0=","v=fix_body(v,name)\n    bi=bodyv;y0=").replace("'../v6/ch_'+name","R+'assets/ch_'+name")
assert 'fix_body' in s and "R+'assets/ch_'" in s
s=s.replace("R=a['refs']","R_=a['refs']") if 0 else s
# trong make có biến R cục bộ ở hàm con, nên giữ đường dẫn riêng
OUT=R+'assets/ch_';s=s.replace("R+'assets/ch_'+name","OUT+name");exec(s)
OLD=dict(cm=[41.5,92,79,92,28,49,36.5],cf=[35.8,84,69,92,25.5,49,34],om=[40,92,85,92,26.5,46,34],of=[35.3,88,79,92,26,48,33])
def fix_body(v,name):
    g={'cyc':('m',1.70,'cyc'),'rm':('m',1.70,'run'),'rf':('f',1.58,'run'),'cm':('m',1.68,0),'cf':('f',1.57,0),'om':('m',1.64,0),'of':('f',1.53,0)}.get(name)
    if not g: return v
    sx,H,t=g;c=BD[sx]['types'][t]['cm'] if t else OLD[name];return solve(v,want(sx,c,H),H,verb=name)
A1=('averagemuscle-minweight',.6);A2=('averagemuscle-averageweight',.4);run=[A1,A2];avg=[('averagemuscle-averageweight',1)]
make('cyc','male','young',run,'young_asian_male',1.75,'full',kit=1,prop=None)
make('rm','male','young',run,'young_asian_male',1.75,'male1591',hair='short04',kit=1,prop=None)
make('rf','female','young',[('averagemuscle-minweight',.5),('averagemuscle-averageweight',.5)],'young_asian_female',1.75,'female1605','female_casualsuit01','ponytail01',leg=True,brow='eyebrow003',prop=None)
make('cm','male','young',avg,'middleage_asian_male',1.75,'male1591','male_casualsuit04','short03',prop=None)
make('cf','female','young',avg,'middleage_asian_female',1.75,'female1605','female_casualsuit01','bob02',brow='eyebrow003',prop=None)
make('om','male','old',avg,'old_asian_male',1.75,'male1591','male_casualsuit02','short04',haircol=[150,148,145],desat=.3,prop=None)
make('of','female','old',avg,'old_asian_female',1.75,'female1605','female_casualsuit01','rehmanpolanski_hair_bun_brown',haircol=[128,124,122],desat=.15,prop=None)
make('km','male','child',avg,'young_asian_male',1.75,'male1591','male_casualsuit04','short02',prop=None)
make('kf','female','child',avg,'young_asian_female',1.75,'female1605','male_casualsuit04','bob02',brow='eyebrow003',prop=None)
