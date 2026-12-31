import {THREE as T,rng} from './util.js';

// Cada casa comparte los lotes de materiales del pueblo. Guardamos solamente
// los intervalos que le pertenecen, nunca una copia de la geometría del pueblo.
export function inicioCasa(w,e){
  if(w.modo==='cajas')return w.boxes.length;
  if(!e.estructura)return;
  return new Map(Object.values(w.trozo.g).map(l=>[l,[l.p.length/3,l.i.length]]));
}
export function finCasa(w,e,inicio){
  if(inicio==null)return;
  if(w.modo==='cajas'){
    const piezas=w.boxes.slice(inicio),apoyos=piezas.filter(b=>b.apoyo);
    const casa={x:e.x,y:e.y,z:e.z,id:e.id,t:w.trozo,piezas,apoyos,tramos:[]};
    Object.defineProperty(e,'estructura',{value:casa,configurable:true});
    for(const b of apoyos)Object.defineProperty(b,'casa',{value:casa});
    return;
  }
  const casa=e.estructura;
  casa.tramos=[];
  for(const l of Object.values(w.trozo.g)){
    const [v,i]=inicio.get(l)||[0,0];
    if(l.i.length===i)continue;
    if(casa.caida){l.i.length=i;continue;}
    (l.casas??=[]).push({casa,v,i,fin:l.p.length/3,hasta:l.i.length});
  }
}

export function sinApoyo(casa){
  let total=0,perdido=0;
  for(const b of casa.apoyos){
    total+=b.apoyo;
    if(b.destruido)perdido+=b.apoyo;
  }
  return total>0&&perdido>=total*.62;
}

// La zona cede antes por el lado del último impacto. Se parte de las alturas
// originales en cada fotograma para que la caída no dependa de los FPS.
export function hundimiento(casa,b){
  const dx=(b.x0+b.x1)/2-casa.x,dz=(b.z0+b.z1)/2-casa.z;
  const tramos=casa.tramos;
  for(const q of tramos){
    const p=q.geo.attributes.position;
    q.alturas=new Float32Array(q.fin-q.v);
    for(let i=q.v;i<q.fin;i++)q.alturas[i-q.v]=p.getY(i)-casa.y;
  }
  return t=>{
    for(const q of tramos){
      const p=q.geo.attributes.position;
      for(let i=q.v;i<q.fin;i++){
        const x=p.getX(i)-casa.x,z=p.getZ(i)-casa.z;
        const tiempo=Math.max(0,t-.16+Math.min(.16,Math.max(-.16,(x*dx+z*dz)*.004)));
        p.setY(i,casa.y+Math.max(-.18,q.alturas[i-q.v]-5.8*tiempo*tiempo));
      }
      p.addUpdateRange(q.v*3,(q.fin-q.v)*3);p.needsUpdate=true;
    }
  };
}
export function ocultaCasa(casa){
  for(const {geo,i,hasta} of casa.tramos){
    geo.index.array.fill(0,i,hasta);geo.index.needsUpdate=true;
  }
  casa.tramos=[];
}

// Ruina baja y transitable. Misma distribución al volver a cargar la zona.
const material=new T.MeshStandardMaterial({roughness:.98});
export function escombros(casa){
  if(!casa.t.det||!casa.apoyos.length)return;
  const r=rng(casa.id*137+59),m=new T.InstancedMesh(new T.BoxGeometry(),material,156+casa.apoyos.length);
  const pieza=new T.Object3D(),color=new T.Color();
  for(let i=0;i<m.count;i++){
    const b=casa.apoyos[i%casa.apoyos.length],viga=i%8===0;
    const x=b.x0+r()*(b.x1-b.x0),z=b.z0+r()*(b.z1-b.z0);
    if(i<casa.apoyos.length){
      // Restos de la hilada inferior, interrumpidos en puertas y brechas.
      const ancho=b.x1-b.x0,fondo=b.z1-b.z0;
      pieza.position.set((b.x0+b.x1)/2-casa.x,.035,(b.z0+b.z1)/2-casa.z);
      pieza.rotation.set(0,0,0);
      pieza.scale.set(ancho*(.55+r()*.4),.09+r()*.17,fondo*(.55+r()*.4));
    }else{
      const k=i%3?.7+r()*.38:r()*.72;
      pieza.position.set((x-casa.x)*k,.035+r()*.07,(z-casa.z)*k);
      pieza.rotation.set((r()-.5)*.49,r()*Math.PI,(r()-.5)*.15);
      pieza.scale.set(viga?1.95:.28+r()*.68,.08+r()*.17,viga?.15:.19+r()*.46);
    }
    pieza.updateMatrix();m.setMatrixAt(i,pieza.matrix);
    m.setColorAt(i,color.set(i<casa.apoyos.length?'#83776a':viga?'#645141':i%3?'#928678':'#a65d42').multiplyScalar(.55+r()*.55));
  }
  m.position.set(casa.x,casa.y,casa.z);m.receiveShadow=m.castShadow=true;
  casa.t.det.add(m);
}
