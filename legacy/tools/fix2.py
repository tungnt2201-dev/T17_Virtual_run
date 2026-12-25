def sub(f,a,b):
    s=open(f).read();assert a in s,(f,a);open(f,'w').write(s.replace(a,b,1))
# pedal direction: top of the stroke moves forward
sub('athlete.js','G.bbY-G.crank*Math.cos(q),G.crank*Math.sin(q));','G.bbY-G.crank*Math.cos(q),-G.crank*Math.sin(q));')
sub('athlete.js','const pitch=.28+.2*Math.sin(q-.6);','const pitch=.28+.18*Math.sin(q-.2);')
sub('bike.js','ring.rotation.x=-a;','ring.rotation.x=a;')
sub('bike.js','c.rotation.x=-(a+off);','c.rotation.x=a+off;')
sub('bike.js','G.crank*Math.sin(q));pd.rotation.x=.28+.2*Math.sin(q-.6);','-G.crank*Math.sin(q));pd.rotation.x=.28+.18*Math.sin(q-.2);')
# runner: lower knees, quieter arms, more forward lean
sub('athlete.js','[[ -.45,.2,.75],[-.55,.4,1.25],[-.27,.52,1.5],[.14,.38,.75],[.36,.19,.05],[.25,0,-.12]]',
    '[[-.45,.2,.75],[-.48,.27,1.0],[-.29,.29,1.1],[.04,.19,.6],[.29,.09,.05],[.25,0,-.12]]')
sub('athlete.js','R.pelvis.y-.015-.033*bounce,0),.09,','R.pelvis.y-.02-.022*bounce,.025),.15,')
sub('athlete.js',"this.turn('spine_02',.05,","this.turn('spine_02',.07,")
sub('athlete.js',"this.turn('spine_03',.04,","this.turn('spine_03',.05,")
sub('athlete.js',"this.turn('neck_01',-.06,0);this.turn('head',-.02,0);","this.turn('neck_01',-.11,0);this.turn('head',-.09,0);")
sub('athlete.js','const ua=-.12+.62*k;','const ua=-.2+.3*k;')
sub('athlete.js','const fa=ua+1.55+.3*k;','const fa=ua+1.45+.15*k;')
sub('athlete.js','Math.sin(u*Math.PI*2)*.09);','Math.sin(u*Math.PI*2)*.06);')
sub('athlete.js','-Math.sin(u*Math.PI*2)*.12);','-Math.sin(u*Math.PI*2)*.08);')
sub('athlete.js','-Math.sin(u*Math.PI*2)*.07);','-Math.sin(u*Math.PI*2)*.04);')
