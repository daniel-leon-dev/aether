// Cañón humano de la Batalla real: en algunos pueblos hay un cañón de feria.
// - F al lado para meterte dentro. Apuntas con el ratón (el cañón gira contigo) y disparas con clic o F; Espacio para salir.
// - Sales volando unos 250 m y, al bajar, se abre el paracaídas solo. No hay daño por caída.
// - El que dispara avisa al otro ordenador ('bcn') para que vea y oiga el cañonazo; su vuelo llega como el resto de posiciones.
import {THREE,clamp,rand} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {Co,dado} from './coop.js';
import {sitios} from './brlocuras.js';

export const CANON={vel:74,ang:.8,paraca:38,cerca:2.6};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V();
const MAT={};const mat=(c,o={})=>MAT[c+JSON.stringify(o)]||(MAT[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.25,...o}));

function cartelTextura(){const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');
  x.fillStyle='#1b1328';x.fillRect(0,0,256,96);x.strokeStyle='#e9b949';x.lineWidth=6;x.strokeRect(5,5,246,86);
  x.fillStyle='#ffe066';x.font='bold 30px sans-serif';x.textAlign='center';x.fillText('CAÑÓN',128,42);x.fillStyle='#ff5a4a';x.fillText('HUMANO',128,78);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
let CARTEL=null;
// el tubo mira a +z dentro de 'tubo'; 'giro' gira en y y 'alza' levanta el tubo
function canonModelo(c){const g=new THREE.Group(),rojo=mat('#c8322a'),bl=mat('#f2efe6'),oro=mat('#e9b949',{metalness:.75,roughness:.3}),mad=mat('#6b4a2e',{metalness:0,roughness:.9}),osc=mat('#2a2622',{metalness:.5});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.3,.35,20),mad);base.position.y=.17;g.add(base);
  const aro=new THREE.Mesh(new THREE.TorusGeometry(2.15,.07,6,32),oro);aro.rotation.x=Math.PI/2;aro.position.y=.36;g.add(aro);
  const giro=new THREE.Group();giro.position.y=.35;g.add(giro);
  const cureña=new THREE.Mesh(new THREE.BoxGeometry(1.5,.7,2.2),rojo);cureña.position.y=.55;giro.add(cureña);
  for(const s of[-1,1]){const r=new THREE.Mesh(new THREE.TorusGeometry(.75,.1,8,20),oro);r.rotation.y=Math.PI/2;r.position.set(s*.95,.85,0);giro.add(r);
    for(let i=0;i<6;i++){const ra=new THREE.Mesh(new THREE.BoxGeometry(.06,1.45,.08),mad);ra.position.copy(r.position);ra.rotation.x=i*Math.PI/6;giro.add(ra);}
    const cubo=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.2,10),oro);cubo.rotation.z=Math.PI/2;cubo.position.copy(r.position);giro.add(cubo);}
  const alza=new THREE.Group();alza.position.set(0,1.25,-.2);alza.rotation.x=-CANON.ang;giro.add(alza);
  // tubo a rayas: anillos rojos y blancos, con la boca abocinada y estrellas doradas
  const tubo=new THREE.Group();alza.add(tubo);
  for(let i=0;i<7;i++){const s=new THREE.Mesh(new THREE.CylinderGeometry(.62-i*.015,.64-i*.015,.62,20),i%2?bl:rojo);s.rotation.x=Math.PI/2;s.position.z=-.9+i*.6;tubo.add(s);}
  const boca=new THREE.Mesh(new THREE.CylinderGeometry(.82,.6,.5,20,1,true),oro);boca.rotation.x=Math.PI/2;boca.position.z=3.4;tubo.add(boca);
  const hueco=new THREE.Mesh(new THREE.CircleGeometry(.56,20),osc);hueco.position.z=3.3;tubo.add(hueco);
  const culata=new THREE.Mesh(new THREE.SphereGeometry(.66,16,10,0,Math.PI*2,0,Math.PI/2),oro);culata.rotation.x=-Math.PI/2;culata.position.z=-1.2;tubo.add(culata);
  for(let i=0;i<3;i++){const e=new THREE.Mesh(new THREE.OctahedronGeometry(.16),oro);e.position.set(0,.66,-.3+i*1.2);e.scale.set(1,.4,1);tubo.add(e);}
  const mecha=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.4,6),osc);mecha.position.set(0,.55,-1.4);mecha.rotation.x=.6;tubo.add(mecha);
  const salida=new THREE.Object3D();salida.position.z=3.8;tubo.add(salida);
  // cartel en un poste
  const poste=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,2.6,8),mad);poste.position.set(2.0,1.3,-1.5);g.add(poste);
  const cartel=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.56),new THREE.MeshBasicMaterial({map:CARTEL||(CARTEL=cartelTextura()),side:THREE.DoubleSide}));cartel.position.set(2.0,2.55,-1.48);g.add(cartel);
  g.position.set(c.x,c.y,c.z);g.traverse(o=>{o.userData.keep=1;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});g.userData={giro,salida};return g;}
const cajaCanon=c=>({x0:c.x-1.1,x1:c.x+1.1,z0:c.z-1.1,z1:c.z+1.1,y0:c.y,y1:c.y+1.4,m:'metal'});

export const Canones={
  start(g){const br=g.br,w=g.w,G=br.G;
    br.canones=sitios(w,G,dado(br.sem+101),(br.km===2?1:br.km===4?2:3),2.6,450,[...(br.globos||[]),...(br.ruletas||[])]).map(c=>{c.m=canonModelo(c);w.scene.add(c.m);c.caja=cajaCanon(c);w.pon(c.caja);c.giro=c.giro||0;c.m.userData.giro.rotation.y=c.giro;return c;});
    if(g.net)Object.assign(Co.rx,this.rx);},
  cerca(g,p){if(p.veh||p.fase||p.canon||!p.alive||p.cae)return null;for(const c of g.br.canones||[])if(Math.hypot(c.x-p.pos.x,c.z-p.pos.z)<CANON.cerca&&Math.abs(p.pos.y-c.y)<1.8)return c;return null;},
  entra(g,p,c){p.canon={c,t:0};p.vel.set(0,0,0);p.cura=null;p.yaw=Math.PI+c.giro;p.pitch=-.15;sfx.click(500,.8);g.ui.toast('Cañón humano · apunta con el ratón, clic o F para disparar, Espacio para salir');},
  sal(g,p){const c=p.canon?.c;p.canon=null;if(c){p.pos.set(c.x+Math.sin(c.giro+Math.PI)*2.6,c.y+.1,c.z+Math.cos(c.giro+Math.PI)*2.6);p.vel.set(0,0,0);}p.ch.root.visible=true;g.equip?.();},
  // dentro: la cámara va detrás del cañón y el tubo sigue al ratón; en el aire, vuelo libre hasta abrir el paracaídas
  controla(g,dt,BR){const p=g.p,K=g.keys,q=p.canon;if(!q)return false;if(!p.alive){p.canon=null;return false;}
    if(!q.vuela){const c=q.c,u=c.m.userData;c.giro=p.yaw+Math.PI;u.giro.rotation.y=c.giro;q.t+=dt;
      p.pos.set(c.x,c.y+.5,c.z);p.ch.root.visible=false;
      BR.orbita(g,v0.set(c.x,c.y+2.4,c.z),9,dt,1.2);
      if(q.t>.4&&K.M1)this.dispara(g,p);return true;}
    // en vuelo
    p.vel.y-=20*dt;const n=v1.copy(p.pos).addScaledVector(p.vel,dt),W=g.w;
    if(!W.free(n.x,n.y,n.z,.35,1.7)){p.vel.x=p.vel.z=0;if(p.vel.y>0)p.vel.y=0;n.copy(p.pos);n.y+=p.vel.y*dt;}
    const s=W.suelo(n.x,n.y+.6,n.z);
    if(n.y<=s){p.pos.set(n.x,s,n.z);this.aterriza(g,p);return true;}
    p.pos.copy(n);q.t+=dt;
    if(p.vel.y<0&&n.y-s<CANON.paraca){p.canon=null;p.fase='caida';p.caidaT=2;p.dir=p.dir||{x:0,z:0};BR.abre(g,p);return true;}
    p.ch.root.visible=true;p.ch.update(dt,{pos:p.pos,yaw:Math.atan2(-p.vel.x,-p.vel.z),pitch:0,vel:p.vel,ground:false});
    if((q.humo=(q.humo||0)-dt)<=0){q.humo=.05;g.fx.smoke.add(p.pos.x,p.pos.y+.8,p.pos.z,0,.3,0,.85,.85,.85,.5,rand(.3,.5),rand(.5,.9),0,0);}
    BR.orbita(g,v0.copy(p.pos).setY(p.pos.y+1),7,dt,1.2);return true;},
  dispara(g,p){const q=p.canon,c=q.c,u=c.m.userData;c.m.updateMatrixWorld(true);const o=u.salida.getWorldPosition(V()),d=V(-Math.sin(p.yaw)*Math.cos(CANON.ang),Math.sin(CANON.ang),-Math.cos(p.yaw)*Math.cos(CANON.ang));
    q.vuela=true;q.t=0;p.pos.copy(o).addScaledVector(d,.6);p.pos.y-=.9;p.vel.copy(d).multiplyScalar(CANON.vel);p.ground=false;p.amortigua=g.t+30;p.shake=Math.min(2.5,(p.shake||0)+1.4);
    this.fuegos(g,c,o,d);if(g.net)net.manda({t:'bcn',i:c.i,y:Math.round(c.giro*100)/100});},
  // cañonazo: fogonazo, humo y confeti
  fuegos(g,c,o,d){sfx.boom(o);g.fx.flash?.(o,false,2);
    for(let k=0;k<18;k++)g.fx.smoke.add(o.x+rand(-.5,.5),o.y+rand(-.3,.3),o.z+rand(-.5,.5),d.x*rand(2,7)+rand(-1,1),d.y*rand(2,6)+rand(0,1),d.z*rand(2,7)+rand(-1,1),.9,.88,.84,.75,rand(.6,1.2),rand(1,2),0,.5);
    const C=[[1,.3,.3],[1,.85,.2],[.3,.8,1],[.5,1,.4],[1,.5,1]];for(let k=0;k<40;k++){const q=C[k%5];g.fx.spark.add(o.x,o.y,o.z,d.x*rand(4,12)+rand(-3,3),d.y*rand(4,10)+rand(-1,3),d.z*rand(4,12)+rand(-3,3),q[0]*3,q[1]*3,q[2]*3,1,.1,rand(.8,1.6));}},
  aterriza(g,p){p.canon=null;p.vel.set(0,0,0);p.ground=true;sfx.step(null,.8);g.equip?.();},
  aviso(g,p){if(p.canon)return p.canon.vuela?'':'<kbd>Clic</kbd>Disparar · <kbd>Espacio</kbd>Salir';return this.cerca(g,p)?'<kbd>F</kbd>Meterte en el cañón humano':null;},
  tecla(g,p,code){if(p.canon){if(p.canon.vuela)return true;if(code==='Space'){this.sal(g,p);return true;}if(code==='KeyF'&&p.canon.t>.4){this.dispara(g,p);return true;}return true;}
    if(code!=='KeyF')return false;const c=this.cerca(g,p);if(c){this.entra(g,p,c);return true;}return false;},
  mapa(g,x,P,lw){for(const c of g.br.canones||[]){const[a,b]=P(c.x,c.z),q=lw>1.5?7:5;x.save();x.fillStyle='#c8322a';x.strokeStyle='#ffe066';x.lineWidth=1.5;x.beginPath();x.arc(a,b,q,0,7);x.fill();x.stroke();x.translate(a,b);x.rotate(-c.giro+Math.PI);x.fillStyle='#ffe066';x.fillRect(-q*.22,-q*1.5,q*.44,q*1.2);x.restore();}},
  rx:{bcn(g,R,m){const c=g.br?.canones?.[m.i|0];if(!c||!Number.isFinite(m.y))return;c.giro=m.y;const u=c.m.userData;u.giro.rotation.y=c.giro;c.m.updateMatrixWorld(true);const o=u.salida.getWorldPosition(V());Canones.fuegos(g,c,o,V(-Math.sin(c.giro+Math.PI)*.7,.7,-Math.cos(c.giro+Math.PI)*.7));}},
  limpia(g){const p=g.p;if(p?.canon)p.canon=null;for(const c of g.br?.canones||[]){c.m.removeFromParent();g.w.quita(c.caja);}}
};
