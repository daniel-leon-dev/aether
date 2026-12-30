// El tanque de la Batalla real: lento, casi inmune a las balas y con un cañón que apunta donde miras.
// - Sale en las bases militares (dos en el mapa grande, uno en el pequeño). Los bots no lo conducen.
// - Conductor: W/S/A/D para moverlo, la torreta sigue a la cámara, clic dispara el cañón (recarga en 3,5 s).
// - Las balas le hacen muy poco (br.js, tiroCoche); los explosivos sí.
// El que conduce cuenta al otro hacia dónde mira la torreta (mensaje 'btq'); los proyectiles van por la red como los cohetes.
import {THREE,clamp,rand,angDiff} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {Co,de,dado} from './coop.js';
import {AGUA} from './isla.js';
import {rocketModel,stats} from './weapons.js';
export {tanqueModelo} from './tanquemodelo.js';

export const TANQUE={recarga:3.5,vel:95,dmg:420,rad:8.5,blindaje:.12,giraTorre:1.6};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V(),v2=V(),FW=V();

export const Tanques={
  // en las bases militares, en un claro llano (igual en los dos ordenadores: va justo después de los helicópteros)
  pon(g,Vehiculo){const br=g.br,w=g.w,G=br.G,r=dado(br.sem+97),n=br.km===4?1:2,L=G.pueblos.filter(p=>p.mil);let hechos=0;
    for(let k=0;k<200&&hechos<n&&L.length;k++){const p=L[k%L.length],a=r()*6.283,d=p.R*(.15+r()*.75),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=w.h(x,z);
      if(y<AGUA+1||Math.abs(w.suelo(x,y+14,z)-y)>.1||!w.free(x,y+.1,z,5,3.5))continue;
      if([[4,4],[-4,4],[4,-4],[-4,-4],[0,5],[0,-5]].some(([u,v])=>Math.abs(w.h(x+u,z+v)-y)>.5)||br.veh.some(v=>Math.hypot(v.pos.x-x,v.pos.z-z)<14))continue;
      const v=new Vehiculo(g,'tanque',x,z,r()*6.283,br.veh.length+1);v.gas=100;br.veh.push(v);hechos++;}
    if(g.net)Object.assign(Co.rx,this.rx);},
  // conductor: la torreta sigue a la cámara y el clic dispara
  apunta(g,v,p,dt,live){const u=v.m.userData,K=g.keys;
    const quiere=angDiff(p.yaw+Math.PI-v.yaw,0),pit=clamp(p.pitch+.13,-.12,.38);
    v.ty=v.ty??0;const d=angDiff(quiere,v.ty);v.ty+=clamp(d,-TANQUE.giraTorre*dt,TANQUE.giraTorre*dt);v.tp=pit;
    this.pinta(v);v.carga=Math.max(0,(v.carga||0)-dt);
    if(live&&K.M1&&v.carga<=0&&!v.roto&&Math.abs(d)<.08)this.dispara(g,v,p);
    if(g.net&&(v.envT=(v.envT||0)-dt)<=0){v.envT=.12;net.manda({t:'btq',i:v.id,y:Math.round(v.ty*100)/100,p:Math.round(v.tp*100)/100});}},
  pinta(v){const u=v.m.userData;u.torreta.rotation.y=v.ty||0;u.canon.rotation.x=-(v.tp||0);},
  // el proyectil va desde la boca hacia lo que hay en el centro de la pantalla
  dispara(g,v,p){v.carga=TANQUE.recarga;const u=v.m.userData;v.m.updateMatrixWorld(true);const o=u.boca.getWorldPosition(V());
    const c=g.cam,f=FW.set(0,0,-1).applyQuaternion(c.quaternion),h=g.w.ray(c.position.x,c.position.y,c.position.z,f.x,f.y,f.z,600),T=v1.copy(c.position).addScaledVector(f,Math.min(h,600));
    const d=v2.subVectors(T,o).normalize();
    const m=rocketModel();m.scale.setScalar(1.6);m.position.copy(o);m.lookAt(v0.copy(o).sub(d));g.w.scene.add(m);
    g.lanza({m,p:o.clone(),v:d.clone().multiplyScalar(TANQUE.vel),by:p,t:6,r:1,s:{...stats('rpg',{},false),dmg:TANQUE.dmg,rad:TANQUE.rad,name:'Tanque',rocket:1}});
    // fogonazo, humo, retroceso y temblor
    sfx.boom(o);sfx.boom(o);g.fx.flash?.(o,false,2.5);for(let k=0;k<14;k++)g.fx.smoke.add(o.x+rand(-.4,.4),o.y+rand(-.3,.3),o.z+rand(-.4,.4),d.x*rand(2,6)+rand(-1,1),rand(.5,2),d.z*rand(2,6)+rand(-1,1),.62,.6,.56,.7,rand(1.2,2.2),rand(1,1.8),0,.8);
    v.v-=1.8;p.shake=Math.min(2.4,(p.shake||0)+1.2);p.loud=g.t;},
  // los tanques que no llevo yo: la torreta como la tenga el otro
  paso(g,dt){for(const v of g.br.veh){if(!v.T.tanque||!v.m)continue;if(g.p.veh===v&&g.p.asi===0)continue;if(v.tyR!=null){v.ty=(v.ty||0)+angDiff(v.tyR,v.ty||0)*Math.min(1,dt*8);v.tp=v.tpR??0;}this.pinta(v);v.carga=Math.max(0,(v.carga||0)-dt);}},
  aviso(g,p){const v=p.veh;if(!v?.T.tanque||p.asi!==0)return null;return v.carga>0?`Cargando el cañón · ${v.carga.toFixed(1).replace('.',',')} s · <kbd>F</kbd> Bajar`:'<kbd>Clic</kbd>Disparar el cañón · <kbd>F</kbd> Bajar';},
  rx:{btq(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v?.T.tanque&&Number.isFinite(m.y)&&Number.isFinite(m.p)){v.tyR=m.y;v.tpR=clamp(m.p,-.2,.4);}}}
};
