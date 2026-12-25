import gzip,json,struct,numpy as np
DT=dict(Float32Array='<f4',Uint32Array='<u4',Uint16Array='<u2',Int16Array='<i2',Uint8Array='u1')
A='/home/claude/dl/tex/ara/package/assets/'
def load(f):
    b=gzip.open(A+f).read();n=struct.unpack('<II',b[:8])[1];j=json.loads(b[8:8+n]);o=b[8+n:]
    return j['meta'],{a['name']:np.frombuffer(o,DT[a['type']],a['length'],a['offset']) for a in j['arrays']}
