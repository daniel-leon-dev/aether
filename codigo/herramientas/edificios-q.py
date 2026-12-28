# Prepara los edificios terminados del "Ultimate Buildings Pack" de Quaternius (CC0) para el juego:
# una malla por edificio, a escala de metros (un piso ~3,3 m), con la base en el suelo y centrada.
# Formato propio y pequeno (recursos/edificios-q.bin): por edificio, vertices en centimetros (int16), normal de la cara (int8),
# la casilla de la paleta de 32 x 32 que le toca (uint16) y triangulos (uint16). El color sale de
# las paletas (src/edificios-q.js), asi el mismo edificio sale en nueve colores sin pesar mas.
# Uso: blender -b --python herramientas/edificios-q.py -- "<carpeta Textured Models del zip>" recursos/edificios-q.bin
# El zip original esta en extras/referencias/modelos/quaternius_ultimate_buildings.zip (fuera del repo).
import bpy,sys,os,struct
from mathutils import Matrix,Vector
a=sys.argv[sys.argv.index('--')+1:];base,out=a[0],a[1]
ESC=2.6
USA=['2Story','2Story_Balcony','2Story_Columns','2Story_Double','2Story_Sidehouse','2Story_Wide','2Story_Wide_2Doors','3Story_Balcony','3Story_Small','4Story','4Story_Center','4Story_Wide_2Doors','4Story_Wide_2Doors_Roof','6Story_Stack']
# piezas sueltas para pegar en las paredes de los edificios donde se juega (aire acondicionado, tuberias, letreros, ladrillos vistos)
PIEZAS=['AC_Unit','AC_Unitx4','Balcony','Pipe_L','Pipe_Straight','Bricks_Half','Bricks_Large','Bricks_Single','Bricks_Small','Sign_Bakery','Sign_Barbershop','Sign_Bookshop','Sign_Hardware','Sign_Pharmacy']
bpy.ops.wm.read_factory_settings(use_empty=True)
d=os.path.join(base,'Finished Textured Buildings','FBX');dp=os.path.join(base,'Base Modular Parts','FBX')
def celda(u,v):
  x=min(31,max(0,int((u%1.0001)*32)));y=min(31,max(0,int((1-(v%1.0001))*32)));return y*32+x
blob=bytearray(struct.pack('<I',len(USA)+len(PIEZAS)))
for n in USA+PIEZAS:
  f=os.path.join(d if n in USA else dp,n+'.fbx')
  b=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=f)
  nu=[o for o in bpy.data.objects if o not in b]
  P=[];Cc=[];I=[];N=[];vid={};pts=[]
  datas=[]
  for o in nu:
    if o.type=='MESH':dd=o.data.copy();dd.transform(o.matrix_world);datas.append(dd);pts+=[v.co.copy() for v in dd.vertices]
  for o in nu:bpy.data.objects.remove(o,do_unlink=True)
  mn=Vector([min(v[i] for v in pts) for i in range(3)]);mx=Vector([max(v[i] for v in pts) for i in range(3)]);c=Vector(((mn.x+mx.x)/2,(mn.y+mx.y)/2,mn.z))
  for me in datas:
    me.transform(Matrix.Diagonal((ESC,ESC,ESC,1))@Matrix.Translation(-c));me.calc_loop_triangles();uv=me.uv_layers.active.data
    for t in me.loop_triangles:
      us=[uv[l].uv for l in t.loops];cc=celda(sum(q.x for q in us)/3,sum(q.y for q in us)/3)
      nn=t.normal;q=(round(nn.x*127),round(nn.y*127),round(nn.z*127))
      for vi in t.vertices:
        co=me.vertices[vi].co;k=(round(co.x*100),round(co.y*100),round(co.z*100),cc,q)
        if k not in vid:vid[k]=len(P);P.append(k[:3]);Cc.append(cc);N.append(q)
        I.append(vid[k])
  dims=[(mx[i]-mn[i])*ESC for i in range(3)]
  nb=n.encode();blob+=struct.pack('<B',len(nb))+nb
  if len(blob)%4:blob+=bytes(4-len(blob)%4)
  # medidas en el juego: ancho (x), alto (y), fondo (z)
  blob+=struct.pack('<II3f',len(P),len(I),dims[0],dims[2],dims[1])
  for (x,y,z) in P:blob+=struct.pack('<3h',x,z,-y)   # juego: y arriba, z = -y de Blender
  for (x,y,z) in N:blob+=struct.pack('<3b',x,z,-y)
  if len(blob)%2:blob+=bytes(1)
  blob+=struct.pack('<%dH'%len(Cc),*Cc)+struct.pack('<%dH'%len(I),*I)
  if len(blob)%4:blob+=bytes(4-len(blob)%4)
  print('Q',n,[round(v,1) for v in dims],len(P),len(I)//3)
open(out,'wb').write(blob)
