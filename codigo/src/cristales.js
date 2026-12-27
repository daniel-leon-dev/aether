// Ventanas de un solo lote. La bala continúa al otro lado del cristal.
import {THREE,rand} from './util.js';
import {sfx} from './audio.js';
import {rompeRejilla} from './aberturas.js';
const molde=new THREE.Object3D();
const material=new THREE.MeshBasicMaterial({color:0x9adffd,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false});
export function cristales(w){
  const lista=w.ventanas||[];
  if(!lista.length)return;
  const m=w.vidrio=new THREE.InstancedMesh(new THREE.PlaneGeometry(),material,lista.length);
  m.geometry.addEventListener('dispose',()=>m.dispose());
  lista.forEach(({x,y,z,w,h,giro},i)=>{
    molde.position.set(x,y,z);molde.scale.set(w,h,1);molde.rotation.y=giro?Math.PI/2:0;
    molde.updateMatrix();m.setMatrixAt(i,molde.matrix);
  });
  w.scene.add(m);
}
export function rompe(g,o,d,max){
  const w=g.w;if(w.vidriosG)return rompeRejilla(g,o,d,max);if(!w.vidrio||o.y>20)return;
  let roto=false;
  for(const [i,v] of w.ventanas.entries()){
    if(v.rota)continue;
    const {x,y,z,giro}=v;
    if(d){
      const t=giro?(x-o.x)/d.x:(z-o.z)/d.z;
      if(!(t>0&&t<max)||Math.abs(o.y+t*d.y-y)>v.h/2||
        Math.abs(giro?o.z+t*d.z-z:o.x+t*d.x-x)>v.w/2)continue;
    }else if((x-o.x)**2+(y-o.y)**2+(z-o.z)**2>16)continue;
    roto=v.rota=true;w.vidrio.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));w.vidrio.instanceMatrix.needsUpdate=true;
    sfx.impact(new THREE.Vector3(x,y,z));
    for(let j=0;j<14;j++)g.fx.trozo(1,[x,y,z],[rand(-2,2),rand(.2,3),rand(-2,2)],rand(.025,.085),1.6,'#a5eaff',y-1.6);
  }
  return roto;
}
export function tajoVidrio(g,o,d,alcance=2.4){
  const max=g.w.ray(o.x,o.y,o.z,d.x,d.y,d.z,alcance);
  return rompe(g,o,d,Math.min(max,alcance));
}
