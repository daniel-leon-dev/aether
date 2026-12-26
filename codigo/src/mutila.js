// Desmembrar zombis: que se puede perder, el trozo que salta y el muñon que queda.
// e.falta lleva un bit por miembro. Lo decide el ordenador que lleva la vida del zombi; el otro lo recibe ya decidido.
import {THREE,rand} from './util.js';
import {sfx} from './audio.js';
export const BRAZOS=3,PIERNAS=12,CABEZA=16;
export const CORTES={1:'faR',2:'faL',4:'shR',8:'shL',16:'head'};
const BITS=[1,2,4,8,16],MAX=26,ARRIBA=new THREE.Vector3(0,1,0),v=new THREE.Vector3(),q=new THREE.Quaternion();
const EXPLOTA=['Granada','Explosión','Mortero'];
// parte: miembro tocado (bit) o 0. Devuelve lo que pierde con este golpe
export function pierde(e,dano,parte,cabeza,s){
  if(e.jefe)return 0;
  const muere=e.hp<=0;
  let m=0;
  if(s.rocket||EXPLOTA.includes(s.name)){
    if(dano<e.max*.3&&!muere)return 0;
    for(const b of BITS)if(Math.random()<(b===CABEZA?muere?.35:0:muere?.55:.3))m|=b;
  }else if(cabeza){
    if(muere&&!s.llama&&Math.random()<.85)m=CABEZA;
  }else if(parte&&!s.llama){
    const h=e.herida||(e.herida={});
    h[parte]=(h[parte]||0)+dano;
    if(h[parte]>=e.max*.3)m=parte;
  }
  return m&~(e.falta|0);
}
const sangre=(g,p,n,k=1)=>{
  if(g.fx.gore)return g.fx.gore.chorro(p,ARRIBA,n*2,3.4*k+.3,.5,1.3,k<.5?.4:.25);
  for(let i=0;i<n;i++)g.fx.smoke.add(p.x,p.y,p.z,rand(-1.6,1.6)*k,rand(.2,2.6)*k,rand(-1.6,1.6)*k,.3,.015,.012,.75,rand(.06,.16),rand(.3,.6),7,.25);
};
export const Mu={
  // quita los miembros nuevos: muñon, trozo que salta y sangre
  corta(g,e,mask){
    const antes=e.falta|0,nuevo=mask&31&~antes;
    if(!nuevo)return;
    for(const b of BITS)if(nuevo&b){
      const h=e.ch.bones[CORTES[b]];
      h.getWorldPosition(v);h.getWorldQuaternion(q);
      this.salta(g,e,b,v,q);
      sangre(g,v,b===CABEZA?14:8);
      for(let i=0;i<(b===CABEZA?7:3);i++)g.fx.trozo(1,[v.x,v.y,v.z],[rand(-2.4,2.4),rand(1,4),rand(-2.4,2.4)],rand(.02,.05),rand(1.4,2.6),i%3?'#5a0f0c':'#8f2a20',e.pos.y);
    }
    sfx.carne(v,!!(nuevo&CABEZA));
    e.falta=antes|nuevo;e.ch.corta(e.falta);
    // sin una pierna ya no se tiene en pie
    if(e.falta&PIERNAS&&!e.rastra){e.rastra=1;e.h=e.hh=.7;e.v=e.z==='corredor'?1.9:rand(1,1.4);e.at=0;e.vuela=0;}
    if((e.falta&BRAZOS)===BRAZOS&&!e.manco){e.manco=1;e.dm*=.6;}
  },
  salta(g,e,b,p,giro){
    const L=g.trozos||(g.trozos=[]),m=e.ch.pieza(CORTES[b]);
    m.position.copy(p);m.quaternion.copy(giro);m.scale.setScalar(e.tam||1);g.w.scene.add(m);
    L.push({m,v:new THREE.Vector3(rand(-2,2)+e.vel.x*.5,rand(2,4.4),rand(-2,2)+e.vel.z*.5),w:new THREE.Vector3(rand(-9,9),rand(-5,5),rand(-9,9)),t:7});
    if(L.length>MAX)L.shift().m.removeFromParent();
  },
  // los trozos caen, botan un poco y al rato se hunden
  paso(g,dt){
    const L=g.trozos||[];
    for(let i=L.length;i--;){
      const o=L[i],p=o.m.position;
      o.t-=dt;
      if(o.t<=0){o.m.removeFromParent();L.splice(i,1);continue;}
      if(o.quieto){if(o.t<1)p.y-=dt*.25;continue;}
      o.v.y-=13*dt;
      const h=g.w.ray(p.x,p.y+.1,p.z,0,-1,0,3)-.1;
      if(o.v.y<0&&h<=.05-o.v.y*dt){
        p.y-=h-.05;if(!o.mancha){o.mancha=1;g.fx.gore?.marca(1,p,{x:0,y:-1,z:0},1.5,rand(.6,1));}o.v.y*=-.3;o.v.x*=.5;o.v.z*=.5;o.w.multiplyScalar(.45);
        if(o.v.y<.5)o.quieto=1;
      }else p.y+=o.v.y*dt;
      const l=Math.hypot(o.v.x,o.v.z);
      if(l>.05&&g.w.ray(p.x,p.y+.05,p.z,o.v.x/l,0,o.v.z/l,l*dt+.1)<l*dt+.1){o.v.x*=-.3;o.v.z*=-.3;}
      p.x+=o.v.x*dt;p.z+=o.v.z*dt;
      o.m.rotation.x+=o.w.x*dt;o.m.rotation.y+=o.w.y*dt;o.m.rotation.z+=o.w.z*dt;
      if(Math.random()<dt*18)sangre(g,p,1,.25);
    }
  },
  // chorro del cuello al caer sin cabeza, y goteo de los muñones mientras anda
  gotea(g,e,dt){
    if(!e.falta||g.cam.position.distanceTo(e.pos)>26)return;
    const cae=!e.alive;
    if(cae&&!(e.falta&CABEZA&&e.mt<1.1))return;
    if(Math.random()>dt*(cae?55:5))return;
    const L=cae?[CABEZA]:BITS.filter(b=>e.falta&b);
    e.ch.bones[CORTES[L[Math.random()*L.length|0]]].getWorldPosition(v);
    sangre(g,v,1,cae?.8:.2);
  }
};
