// Tres lotes de manchas por partida, con memoria constante incluso en rondas infinitas.
import {THREE,rand,clamp} from './util.js';
import {canvasTex} from './textures.js';
const arriba=new THREE.Vector3(0,0,1),normal=new THREE.Vector3(),molde=new THREE.Object3D();
const materiales=[];
function material(tipo){
  if(materiales[tipo])return materiales[tipo];
  const map=canvasTex(256,256,c=>{
    c.translate(128,128);
    const gota=(x,y,r,k,color)=>{
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,r*k,rand(6.28),0,6.29);c.fill();
    };
    const charco=tipo===1;
    for(let i=0;i<130;i++){
      const a=rand(6.28),d=rand()**1.6*115;
      gota(Math.sin(a)*d,Math.cos(a)*d,rand(1,7)*(1-d/180),rand(.4,1),'#75110f');
    }
    for(let i=0;i<45;i++){
      const a=rand(6.28),d=rand(charco?56:35);
      gota(Math.sin(a)*d,Math.cos(a)*d,rand(9,charco?45:23),rand(.5,1),i<25?'#801110':'#490608');
    }
    if(charco)gota(0,0,63,.9,'#420509');
  });
  return materiales[tipo]=new THREE.MeshBasicMaterial({map,alphaTest:.42,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
}
function marca(g,t,p,d,max,size){
  const w=g.w,l=w.ray(p.x,p.y,p.z,d.x,d.y,d.z,max);
  if(!Number.isFinite(l))return;
  normal.fromArray(w.hn);
  const lotes=g.z.manchas??=[];
  let m=lotes[t];
  if(!m){
    const limite=[100,65,125][t];
    m=lotes[t]=new THREE.InstancedMesh(new THREE.PlaneGeometry(),material(t),limite);
    m.count=0;m.frustumCulled=false;m.cursor=0;
    m.geometry.addEventListener('dispose',()=>m.dispose());
    w.scene.add(m);
  }
  molde.position.copy(p).addScaledVector(d,l).addScaledVector(normal,normal.y>.9&&Math.abs(molde.position.y)<.01?.056:.012);
  molde.quaternion.setFromUnitVectors(arriba,normal);
  molde.rotateZ(rand(6.28));molde.scale.set(size,size*rand(.6,1),1);molde.updateMatrix();
  m.setMatrixAt(m.cursor,molde.matrix);
  m.count=Math.max(m.count,m.cursor+1);m.cursor=(m.cursor+1)%m.instanceMatrix.count;
  m.instanceMatrix.needsUpdate=true;
}
const suelo=new THREE.Vector3(0,-1,0);
export const Sangre={
  impacto(g,e,p,d,q,parte){
    if(e.sube>.2||g.t<(e.sangroHasta||0))return;
    e.sangroHasta=g.t+.065;
    const k=clamp(q/65,.42,1.8);
    marca(g,0,p,d,4.5,.75*k);
    const pos=p.clone().addScaledVector(d,rand(.15,.55));
    marca(g,0,pos,suelo,3,.6*k);
    for(let i=0;i<4+k*3;i++)g.fx.smoke.add(p.x,p.y,p.z,d.x*3+rand(-1,1),rand(.1,2),d.z*3+rand(-1,1),.42,.009,.006,.9,rand(.035,.1),.34,6,.2);
    if(!e.aj&&!e.jefe){
      e.vel.addScaledVector(d,k*1.6);if(parte==='leg')e.tropiezo=g.t+.38;
    }
    // Herida ligada al hueso, reutilizada cuando se recicla el personaje.
    const h=e.ch.bones[parte==='head'?'head':parte==='leg'?'shR':'chest'];
    if(!h)return;
    const m=e.ch.herida??=new THREE.Mesh(new THREE.SphereGeometry(1,7,5),material(2));
    h.add(m);m.visible=true;m.position.copy(h.worldToLocal(p.clone()));m.scale.setScalar(.055*k);
  },
  paso(g,e){
    if(!e.alive&&!e.charco&&e.hielo>g.t){
      e.charco=true;
      for(let i=0;i<18;i++)g.fx.trozo(1,[e.pos.x,e.pos.y+rand(.4,1.7),e.pos.z],[rand(-3,3),rand(1,4),rand(-3,3)],rand(.06,.17),1.8,'#94ecff',e.pos.y);
      e.ch.root.visible=false;return;
    }
    if(!e.alive&&!e.charco){
      e.charco=true;
      marca(g,1,e.pos.clone().addScaledVector(suelo,-.55),suelo,2.4,rand(1,1.7)*e.tam);
    }else if(e.alive&&e.rastra&&(!e.rastro||e.rastro.distanceToSquared(e.pos)>.24)){
      e.rastro=e.pos.clone();marca(g,2,e.pos.clone().addScaledVector(suelo,-.35),suelo,1,.48);
    }
  }
};
