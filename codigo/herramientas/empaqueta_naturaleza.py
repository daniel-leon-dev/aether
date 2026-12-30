# Junta arboles y rocas de Quaternius (Stylized Nature MegaKit, CC0) y rocas y arbustos de Kenney (Nature Kit, CC0)
# en un solo archivo binario para el juego, y saca las texturas a 512 px en webp.
import json,struct,sys,os
import numpy as np
from PIL import Image
Q,K,OUT=sys.argv[1],sys.argv[2],sys.argv[3]
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def lee(j,bins,i):
  a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];b=bins[bv.get('buffer',0)];n=NC[a['type']];dt=np.dtype(CT[a['componentType']])
  off=bv.get('byteOffset',0)+a.get('byteOffset',0);st=bv.get('byteStride',0) or n*dt.itemsize
  raw=np.frombuffer(b,dtype=np.uint8,count=st*(a['count']-1)+n*dt.itemsize,offset=off)
  out=np.lib.stride_tricks.as_strided(raw,shape=(a['count'],n*dt.itemsize),strides=(st,1)).copy().view(dt).reshape(a['count'],n)
  if a.get('normalized') and dt!=np.float32:out=out.astype(np.float32)/np.iinfo(dt).max
  return out.astype(np.float32) if dt==np.float32 or a['type']!='SCALAR' else out
def gltf(f):
  j=json.load(open(f));d=os.path.dirname(f);return j,[open(os.path.join(d,b['uri']),'rb').read() for b in j['buffers']]
def glb(f):
  b=open(f,'rb').read();l=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+l]);o=20+l;bl=struct.unpack('<I',b[o:o+4])[0];return j,[b[o+8:o+8+bl]]
def matriz(n):
  M=np.eye(4)
  if 'matrix' in n:return np.array(n['matrix']).reshape(4,4).T
  t=n.get('translation',[0,0,0]);r=n.get('rotation',[0,0,0,1]);s=n.get('scale',[1,1,1]);x,y,z,w=r
  R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
  M[:3,:3]=R*np.array(s);M[:3,3]=t;return M
def prims(j,bins):
  out=[]
  def baja(ni,P):
    n=j['nodes'][ni];M=P@matriz(n)
    if 'mesh' in n:
      for p in j['meshes'][n['mesh']]['primitives']:
        A=p['attributes'];pos=lee(j,bins,A['POSITION']);pos=(np.c_[pos,np.ones(len(pos))]@M.T)[:,:3]
        nr=lee(j,bins,A['NORMAL'])@M[:3,:3].T;nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-9
        uv=lee(j,bins,A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None
        ix=lee(j,bins,p['indices']).reshape(-1) if 'indices' in p else np.arange(len(pos))
        out.append((j['materials'][p['material']]['name'],pos.astype(np.float32),nr.astype(np.float32),uv,ix.astype(np.uint32)))
    for c in n.get('children',[]):baja(c,M)
  for ni in j['scenes'][j.get('scene',0)]['nodes']:baja(ni,np.eye(4))
  return out
# colores para los modelos de Kenney (sin textura): a la paleta del juego
COLK={'dirt':(.47,.44,.4),'stone':(.56,.55,.52),'grass':(.36,.48,.22),'_defaultMat':(.5,.48,.44)}
MOD=[('q','CommonTree_1'),('q','CommonTree_2'),('q','CommonTree_3'),('q','CommonTree_4'),('q','CommonTree_5'),('q','Pine_1'),('q','Pine_2'),('q','Pine_3'),('q','Pine_4'),('q','Pine_5'),
     ('q','Rock_Medium_1'),('q','Rock_Medium_2'),('q','Rock_Medium_3'),
     ('k','rock_largeA'),('k','rock_largeB'),('k','rock_largeC'),('k','rock_largeD'),('k','rock_largeE'),('k','rock_largeF'),('k','plant_bushLarge'),('k','plant_bushDetailed'),('k','plant_bush')]
cab=[];datos=bytearray()
def pon(a):
  global datos
  while len(datos)%4:datos+=b'\0'
  o=len(datos);datos+=a.tobytes();return o
for src,n in MOD:
  j,b=gltf(f'{Q}/glTF/{n}.gltf') if src=='q' else glb(f'{K}/Models/GLTF format/{n}.glb')
  P=prims(j,b)
  if src=='k':# todo en una pieza con color por vertice
    pos=[];nr=[];col=[];ix=[];base=0
    for m,p,q,uv,i in P:pos.append(p);nr.append(q);col.append(np.tile(np.array(COLK.get(m,(.5,.5,.5))),(len(p),1)));ix.append(i+base);base+=len(p)
    P=[('color',np.concatenate(pos),np.concatenate(nr),None,np.concatenate(ix),np.concatenate(col))]
  else:P=[(m,p,q,uv,i,None) for m,p,q,uv,i in P]
  for m,p,q,uv,i,c in P:
    # posiciones y uv en float16, normales en int8: un tercio del tamaño
    e={'m':n,'mat':m,'n':len(p),'i':len(i),'p':pon(p.astype(np.float16)),'nr':pon(np.clip(np.round(q*127),-127,127).astype(np.int8))}
    if uv is not None:e['uv']=pon(uv.astype(np.float16))
    if c is not None:e['c']=pon((np.clip(c,0,1)*255).astype(np.uint8))
    e['ix']=pon(i.astype(np.uint16 if len(p)<65536 else np.uint32));e['i32']=len(p)>=65536
    cab.append(e)
J=json.dumps(cab,separators=(',',':')).encode();J+=b' '*((4-len(J)%4)%4)
open(f'{OUT}/naturaleza.bin','wb').write(struct.pack('<I',len(J))+J+bytes(datos))
for f,k in [('Bark_NormalTree.png','corteza'),('Leaves_NormalTree_C.png','hojas'),('Leaf_Pine_C.png','pino'),('Rocks_Diffuse.png','roca')]:
  im=Image.open(f'{Q}/glTF/{f}');im=im.resize((512,512),Image.LANCZOS);im.save(f'{OUT}/nat-{k}.webp',quality=82,method=6)
print(len(cab),'piezas',len(datos)//1024,'KB')
