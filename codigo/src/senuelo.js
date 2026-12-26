// Radio trampa: una radio de juguete que toca una melodia. Los zombis la siguen unos segundos y luego estalla.
// Cada ordenador la hace rodar por su cuenta; el anfitrion decide a donde van los zombis y quien la tiro decide las bajas.
import {THREE,rand} from './util.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),DURA=8,RADIO=6.5,NOTAS=[784,988,1175,988,1319,1175,988,784,880,1047,1319,1047];
export const MAX=3;
let geo;
function radio(){geo||(geo={c:new THREE.BoxGeometry(.3,.2,.13),a:new THREE.CylinderGeometry(.055,.055,.02,14).rotateX(Math.PI/2),p:new THREE.CylinderGeometry(.007,.007,.26,6),l:new THREE.SphereGeometry(.028,10,8),cm:new THREE.MeshStandardMaterial({color:'#e8553a',roughness:.45}),am:new THREE.MeshStandardMaterial({color:'#2a2522',roughness:.6}),pm:new THREE.MeshStandardMaterial({color:'#d8c9a0',metalness:.8,roughness:.3})});
  const o=new THREE.Group(),m=(g,t,x,y,z)=>{const q=new THREE.Mesh(g,t);q.position.set(x,y,z);q.userData.keep=1;o.add(q);return q;};m(geo.c,geo.cm,0,.1,0);for(const k of[-1,1])for(const f of[-1,1])m(geo.a,geo.am,k*.08,.1,f*.068);m(geo.p,geo.pm,.12,.32,0).rotation.z=-.3;o.userData.l=m(geo.l,new THREE.MeshBasicMaterial({color:'#7fe0ff',toneMapped:false}),0,.215,0);return o;}
export const Se={
  empieza(g){g.senuelos=[];g.p.sen=0;},
  modelo:radio,
  tira(g){const p=g.p;if(!g.z||g.killcam.clip||!p.alive||p.caido||g.state!=='play'||p.thr>g.t)return;if(!(p.sen>0)){sfx.dry();g.ui.toast('Sin radios · se compran en su puesto');return;}
    p.sen--;p.thr=g.t+.7;p.toss=1;const d=g.dirFrom(p.yaw,p.pitch+.14,0,V()),o=V(p.pos.x,p.pos.y+p.eye,p.pos.z).addScaledVector(d,.4),v=d.multiplyScalar(13);v.y+=1.5;this.pon(g,o,v,p);if(g.net)net.manda({t:'zk',p:o.toArray(),v:v.toArray()});g.ui.ammo(p);},
  pon(g,p,v,by){const m=radio();m.position.copy(p);g.w.scene.add(m);sfx.click(3000,.5,p);
    // cebo: hace de presa para los zombis. Con proteccion y como si fuera de otro ordenador, los zarpazos no le hacen nada
    g.senuelos.push({m,p,v,by,t:DURA+1.2,n:0,no:0,cebo:{pos:p,alive:true,prot:1,rem:true,cebo:true,vel:V()}});},
  // el que esta atrayendo ahora mismo, si lo hay
  cebo(g){const s=g.senuelos?.find(s=>s.quieto);return s?s.cebo:null;},
  paso(g,dt){const L=g.senuelos||[];for(let i=L.length;i--;){const s=L[i];s.t-=dt;
      if(!s.quieto){const l=s.v.length(),st=l*dt;if(l>.01){const d=s.v.clone().divideScalar(l),h=g.w.ray(s.p.x,s.p.y,s.p.z,d.x,d.y,d.z,st+.08);if(h<st+.08){s.p.addScaledVector(d,Math.max(0,h-.08));const q=g.w.hn,k=s.v.x*q[0]+s.v.y*q[1]+s.v.z*q[2];for(const[a,j]of[['x',0],['y',1],['z',2]])s.v[a]-=q[j]*k*1.35;s.v.multiplyScalar(q[1]?.55:.7);if(q[1]>.5&&s.v.length()<1.6){s.quieto=true;s.v.set(0,0,0);s.t=DURA;}}else s.p.addScaledVector(d,st);}
        s.v.y-=15*dt;s.m.rotation.y+=dt*6;if(s.t<0||s.p.y<-12){s.quieto=true;s.t=Math.min(s.t,DURA);}s.m.position.copy(s.p).setY(s.p.y-.07);continue;}
      s.no-=dt;if(s.no<=0){s.no=s.t<2?.09:.2;sfx.click(NOTAS[s.n++%NOTAS.length],.75,s.p);s.m.userData.l.material.color.set(s.t<2?(s.n%2?'#ff3a2a':'#ffffff'):['#7fe0ff','#ffd24a','#ff6ad0','#7aff8a'][s.n%4]);g.fx.spark.add(s.p.x,s.p.y+.35,s.p.z,rand(-.5,.5),rand(.8,1.5),rand(-.5,.5),.5,1,1.6,.9,.09,.7,0,0);}
      s.m.position.set(s.p.x,s.p.y-.07+Math.abs(Math.sin(g.t*11))*.07,s.p.z);s.m.rotation.set(0,s.m.rotation.y,Math.sin(g.t*11)*.16);
      if(s.t<=0){L.splice(i,1);s.m.removeFromParent();s.m.userData.l.material.dispose();const c=s.p.clone().setY(s.p.y+.25);g.fx.boom(c,false,g.mancha(c));sfx.boom(c);g.p.shake=Math.min(2.2,g.p.shake+Math.max(0,(16-g.cam.position.distanceTo(c))*.12));
        if(s.by===g.p)for(const e of[...g.ents])if(e.z&&e.alive){const d=e.pos.distanceTo(c);if(d<RADIO)g.damage(e,(320+g.z.ronda*95)*(1.15-d/RADIO*.6),g.p,false,c,{name:'Radio trampa',trampa:1,sil:1});}}}}
};
