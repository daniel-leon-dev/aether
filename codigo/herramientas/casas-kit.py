# Monta en Blender las casas del kit "Retro Modular House Pack" (ElegantCrow, CC0) segun la tabla de src/casas-kit.js
# y las guarda todas en un solo GLB (una malla por casa, una sola textura).
# Uso: node -e "import('./src/casas-kit.js').then(m=>console.log(JSON.stringify(m)))" > tabla.json
#      blender -b --python herramientas/casas-kit.py -- <carpeta retro_modular_house del zip> tabla.json recursos/casas-kit.glb [foto.png]
# El zip original esta en extras/referencias/modelos/retro_modular_house.zip (fuera del repo).
import bpy,sys,os,re,json,math
from mathutils import Matrix,Vector
a=sys.argv[sys.argv.index('--')+1:];base,tabla,out=a[0],a[1],a[2];foto=a[3] if len(a)>3 else None
T=json.load(open(tabla,encoding='utf-8'));K=T['KIT'];M=os.path.join(base,'models')
bpy.ops.wm.read_factory_settings(use_empty=True)
img=bpy.data.images.load(os.path.join(base,'textures','textures_high.png'))
mat=bpy.data.materials.new('kit');mat.use_nodes=True;nt=mat.node_tree
tx=nt.nodes.new('ShaderNodeTexImage');tx.image=img
bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0];nt.links.new(tx.outputs[0],bs.inputs['Base Color']);bs.inputs['Roughness'].default_value=.9
CACHE={}
SOBRA=re.compile(r'^(window|door)_(small_|attic_)?\d\d')  # cristales y hojas de puerta: los pone el juego
def pieza(rel):
  if rel in CACHE:return CACHE[rel]
  f=os.path.join(M,rel)
  b=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=f)
  nuevos=[o for o in bpy.data.objects if o not in b];ms=[]
  for o in nuevos:
    if o.type=='MESH' and not SOBRA.match(o.name):
      d=o.data.copy();d.transform(o.matrix_world);ms.append(d)
  for o in nuevos:bpy.data.objects.remove(o,do_unlink=True)
  CACHE[rel]=ms;return ms
# juego (x, y arriba, z hacia delante) -> Blender (x, -z, y). giro: hacia donde mira la cara de fuera (0 = +z del juego)
def pon(lista,rel,gx,gy,gz,giro=0,esc=(1,1,1)):
  R={0:0,1:90,2:180,3:-90}[giro]
  m=Matrix.Translation((gx,-gz,gy))@Matrix.Rotation(math.radians(R),4,'Z')@Matrix.Diagonal((*esc,1))
  for d in pieza(rel):
    o=bpy.data.objects.new('p',d.copy());o.data.transform(m);bpy.context.scene.collection.objects.link(o);lista.append(o)
def modulo(L,t,c,gx,gy,gz,g):
  vn,pu=c['vn'],c['pu']
  if t=='p':pon(L,'walls/wall_2x2.fbx',gx,gy,gz,g);pon(L,'walls/wall_2x1.fbx',gx,gy+2,gz,g)
  elif t=='v':pon(L,f'windows/single_windows/window_single_{vn}.fbx',gx,gy,gz,g)
  elif t=='d':pon(L,f'windows/double_windows/window_double_{vn}.fbx',gx,gy,gz,g)
  elif t=='c':pon(L,f'windows/small_single_windows/window_small_single_{vn}.fbx',gx,gy,gz,g)
  elif t=='u':pon(L,f'doors/single_doors/door_single_{pu}.fbx',gx,gy,gz,g)
  if c['cont'] and t in 'vd':
    k='double' if t=='d' else 'single'
    pon(L,f"misc/window_shutters/shutters_{k}_{c['cont']}_01.fbx",gx,gy,gz,g)
def casa(c):
  L=[];w2,d2,H=K['w']/2,K['d']/2,K['h'];E=K['esc']
  for f,p in enumerate(c['pisos']):
    y=f*H
    for i,t in enumerate(p['f']):modulo(L,t,c,-w2+1+2*i,y,d2,0)
    for i,t in enumerate(p['b']):modulo(L,t,c,-w2+1+2*i,y,-d2,2)
    for i,t in enumerate(p['e']):modulo(L,t,c,w2,y,-d2+1+2*i,1)
    for i,t in enumerate(p['w']):modulo(L,t,c,-w2,y,-d2+1+2*i,3)
    for sx in(-1,1):
      for sz in(-1,1):pon(L,'pillars/pillar_03.fbx',sx*w2,y,sz*d2)
  # suelos de 1 x 1 m: planta baja, primer piso (con el hueco de la escalera) y techo
  for y in(0,H,2*H):
    for i in range(int(K['w'])):
      for j in range(int(K['d'])):
        x,z=-w2+.5+i,-d2+.5+j
        if y==H and E['x0']-.2<x<E['x1'] and E['z0']-.2<z<E['z1']:continue
        pon(L,'floors/floor_1x1.fbx',x,y,z)
  # escalera (sube hacia +x) y barandilla del hueco
  pon(L,'misc/stairs/stair_big_01.fbx',(E['x0']+E['x1'])/2,0,(E['z0']+E['z1'])/2,c.get('gesc',0))
  for x in(-3.5,-2.5,-1.5):pon(L,'railings/railing_balcony_02.fbx',x,H,E['z1']+.05,0)
  techo(L,c)
  bpy.ops.object.select_all(action='DESELECT')
  for o in L:o.select_set(True)
  bpy.context.view_layer.objects.active=L[0];bpy.ops.object.join();o=L[0];o.name=c['n'];o.data.name=c['n']
  o.data.materials.clear();o.data.materials.append(mat)
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.001);bpy.ops.object.mode_set(mode='OBJECT')
  return o
def ponM(lista,rel,m):
  for d in pieza(rel):
    o=bpy.data.objects.new('p',d.copy());o.data.transform(m);bpy.context.scene.collection.objects.link(o);lista.append(o)
def techo(L,c):
  # tejado a dos aguas con la cumbrera a lo largo (x). Medio hastial del kit: alero en u=-1.5, muro en u=-1, cumbrera en u=1;
  # el faldon sale media unidad hacia dentro (v). Se estira a lo ancho para cubrir medio fondo; la matriz nunca refleja
  w2,d2,H=K['w']/2,K['d']/2,K['h'];y=2*H;s=d2/2.0;h=K.get('rz',1.15)
  R1='roofs/roof_01/roof_01_L.fbx';R2='roofs/roof_01/roof_01_R.fbx';MID='roofs/roof_01/roof_01_middle.fbx'
  def m(bx,by,ox,oy):  # bx/by: filas para Bx y By en funcion de (u,v)
    return Matrix(((bx[0],bx[1],0,ox),(by[0],by[1],0,oy),(0,0,h,y),(0,0,0,1)))
  ponM(L,R2,m((0,-1),(s,0),-w2,-s))   # oeste, mitad delantera
  ponM(L,R1,m((0,1),(-s,0),-w2,s))      # oeste, mitad trasera
  ponM(L,R1,m((0,-1),(s,0),w2,-s))      # este, mitad delantera
  ponM(L,R2,m((0,1),(-s,0),w2,s))       # este, mitad trasera
  n=int(K['w'])-1
  for k in range(n):
    gx=-w2+1+k
    ponM(L,MID,m((0,-1),(s,0),gx,-s));ponM(L,MID,m((0,1),(-s,0),gx,s))
casas=[casa(c) for c in T['CASAS_KIT']]
for i,o in enumerate(casas):o.location.x=i*12
if foto:
  sc=bpy.context.scene;sc.render.engine='BLENDER_EEVEE_NEXT';sc.render.resolution_x=1800;sc.render.resolution_y=800
  w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
  for n in w.node_tree.nodes:
    if n.type=='BACKGROUND':n.inputs[0].default_value=(.55,.7,.9,1)
  sun=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));sc.collection.objects.link(sun);sun.rotation_euler=(.8,.3,-.6);sun.data.energy=4
  cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
  cam.location=(30,-30,16);cam.rotation_euler=(math.radians(70),0,math.radians(30))
  sc.render.filepath=foto;bpy.ops.render.render(write_still=True)
  cam.location=(12,26,10);cam.rotation_euler=(math.radians(72),0,math.radians(180));sc.render.filepath=foto.replace('.png','_detras.png');bpy.ops.render.render(write_still=True)
for o in casas:o.location.x=0  # en el GLB cada casa va en su origen
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_image_format='JPEG',export_animations=False)
print('HECHO',[(o.name,len(o.data.polygons)) for o in casas])
