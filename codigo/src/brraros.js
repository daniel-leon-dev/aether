// Objetos raros de la Batalla real (salen en el avión de carga y en el búnker) y trampolines.
// - Granada de impulso: al caer lanza por los aires todo lo que pille cerca, sin hacer daño (y sin daño al caer).
// - Escudo desplegable: un muro de energía de 3 m que para las balas hasta que se rompe o pasan 25 s.
// - Mina de proximidad: se deja a los pies; a los 1,5 s se arma y estalla cuando se acerca un enemigo.
// - Trampolines: en pueblos y lomas; al pisarlos te lanzan hacia arriba.
// Quien lanza, planta o pisa lo cuenta al otro ordenador (brred.js); cada uno mueve a los suyos.
import {THREE,clamp,rand} from './util.js';
import {sfx} from './audio.js';
import {AGUA} from './isla.js';
import {modeloObjeto} from './botin.js';

export const RARO={muelle:{radio:7,sube:17,empuja:11},escudo:{dura:25,hp:600,ancho:3.2,alto:2.1},mina:{arma:1.5,radio:2.6,dmg:150,rad:5.5},salto:{sube:21,radio:1.25}};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V();

// ---------- granada de impulso ----------
export function lanzaMuelle(g,e,dir){const o=V(e.pos.x,e.pos.y+(e.player?e.eye:1.5),e.pos.z),m=modeloObjeto('muelle');m.position.copy(o);g.w.scene.add(m);
  return{m,p:o,v:dir.clone().multiplyScalar(17).add(v0.set(e.vel.x*.5,2.5,e.vel.z*.5)),by:e,t:0};}
// devuelve el punto donde ha caído, o null si sigue en el aire
export function vuelaMuelle(g,n,dt){n.t+=dt;n.v.y-=16*dt;const sp=n.v.length(),d=v0.copy(n.v).divideScalar(sp),h=g.w.ray(n.p.x,n.p.y,n.p.z,d.x,d.y,d.z,sp*dt+.1);
  if(h<sp*dt+.1||n.t>4){n.p.addScaledVector(d,Math.min(h,sp*dt));n.m.removeFromParent();return n.p;}
  n.p.addScaledVector(n.v,dt);n.m.position.copy(n.p);n.m.rotation.x+=dt*9;return null;}
// el estallido: empuja a los de este ordenador (jugador y bots propios)
export function estallaMuelle(g,p){const R=RARO.muelle;
  for(let k=0;k<26;k++)g.fx.spark.add(p.x,p.y+.3,p.z,rand(-6,6),rand(2,9),rand(-6,6),.35,.85,1,1,rand(.15,.3),rand(.3,.6),0,-.8);
  for(let k=0;k<8;k++)g.fx.smoke.add(p.x+rand(-1,1),p.y+.4,p.z+rand(-1,1),rand(-2,2),rand(1,3),rand(-2,2),.7,.85,1,.45,1.6,1,0,.9);
  sfx.boom(p);sfx.whiz(p);
  for(const e of g.ents){if(!e.alive||e.fase||e.veh||e.rem||e.aj)continue;const dx=e.pos.x-p.x,dz=e.pos.z-p.z,dy=e.pos.y-p.y,d=Math.hypot(dx,dz);if(d>R.radio||Math.abs(dy)>4)continue;
    const k=1-d/R.radio*.5,l=d||1;e.vel.set(dx/l*R.empuja*k,R.sube*k,dz/l*R.empuja*k);e.ground=false;e.amortigua=g.t+6;if(e.player){e.inercia=g.t+1.6;e.slide=0;}
    if(e.brb){e.saltoT=g.t;}}}

// ---------- escudo desplegable: una cobertura más (brcoberturas.js) que caduca ----------
export function escudoModelo(c){const R=RARO.escudo,g=new THREE.Group();
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(R.ancho,R.alto,1,1),new THREE.MeshBasicMaterial({color:0x6fb4ff,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));panel.position.y=R.alto/2+.1;g.add(panel);
  const marco=new THREE.MeshStandardMaterial({color:0x2d3440,metalness:.6,roughness:.4,emissive:0x1d5aa8,emissiveIntensity:.6});
  for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.12,R.alto+.2,.12),marco);b.position.set(s*R.ancho/2,R.alto/2+.1,0);g.add(b);}
  const pie=new THREE.Mesh(new THREE.BoxGeometry(R.ancho,.12,.3),marco);pie.position.y=.06;g.add(pie);
  g.position.set(c.x,c.y,c.z);g.rotation.y=c.giro?Math.PI/2:0;g.userData.panel=panel;g.traverse(o=>{o.userData.keep=1;});return g;}
export function pintaEscudo(c,t){const p=c.m.userData.panel;if(!p)return;const k=c.hp/RARO.escudo.hp;p.material.opacity=.18+.18*k+Math.sin(t*6+c.x)*.04;p.material.color.setHex(k>.4?0x6fb4ff:0xff8a6a);}

// ---------- mina ----------
export function minaModelo(m){const g=modeloObjeto('mina');g.position.set(m.x,m.y,m.z);const luz=new THREE.Mesh(new THREE.SphereGeometry(.03,8,6),new THREE.MeshBasicMaterial({color:0xff2a1a,toneMapped:false}));luz.position.y=.07;g.add(luz);g.userData.luz=luz;return g;}
export function pintaMina(m,t){const l=m.m.userData.luz;if(l)l.visible=t<m.arma||Math.sin(t*9+m.x)>.2;}
// ¿hay un enemigo encima? (lo mira quien la puso)
export function pisaMina(g,m){for(const e of g.ents){if(!e.alive||e.fase||e.team===m.team)continue;if(Math.abs(e.pos.y-m.y)<1.6&&Math.hypot(e.pos.x-m.x,e.pos.z-m.z)<RARO.mina.radio)return true;}return false;}

// ---------- trampolines: lona redonda con muelles ----------
export function generaSaltos(w,G,r){const out=[];
  const libre=(x,z,y)=>y>AGUA+.6&&Math.abs(w.suelo(x,y+8,z)-y)<.08&&w.free(x,y+.05,z,2.6,3)&&[[1.6,0],[-1.6,0],[0,1.6],[0,-1.6]].every(([a,b])=>Math.abs(w.h(x+a,z+b)-y)<.35);
  // dos o tres por pueblo, junto a las casas (para subir a los tejados de un bote)
  for(const p of G.pueblos){let n=0;for(let k=0;k<60&&n<(p.mil?2:3);k++){const a=r()*Math.PI*2,d=p.R*(.3+r()*.6),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=w.h(x,z);
      if(!libre(x,z,y)||out.some(s=>Math.hypot(s.x-x,s.z-z)<25))continue;
      // mejor si hay un edificio a pocos metros
      if(!G.edificios.some(e=>Math.hypot(e.x-x,e.z-z)<13)&&r()<.7)continue;
      out.push({i:out.length,x,y,z});n++;}}
  return out;}
export function saltoModelo(s){const g=new THREE.Group(),R=1.3;
  const lona=new THREE.Mesh(new THREE.CylinderGeometry(R,R,.06,24),new THREE.MeshStandardMaterial({color:0x1d2a44,roughness:.8}));lona.position.y=.48;g.add(lona);
  const aro=new THREE.Mesh(new THREE.TorusGeometry(R+.08,.09,8,28),new THREE.MeshStandardMaterial({color:0x2a8cff,roughness:.5,emissive:0x0a3a80,emissiveIntensity:.5}));aro.rotation.x=Math.PI/2;aro.position.y=.5;g.add(aro);
  const m=new THREE.MeshStandardMaterial({color:0x9aa2aa,metalness:.7,roughness:.35});
  for(let i=0;i<6;i++){const a=i/6*Math.PI*2,p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.5,6),m);p.position.set(Math.cos(a)*R,.25,Math.sin(a)*R);g.add(p);}
  // flecha amarilla pintada en la lona
  const f=new THREE.Mesh(new THREE.CircleGeometry(.45,3),new THREE.MeshBasicMaterial({color:0xf2b21b}));f.rotation.x=-Math.PI/2;f.rotation.z=Math.PI/2;f.position.y=.515;g.add(f);
  g.position.set(s.x,s.y,s.z);g.userData.lona=lona;g.traverse(o=>{o.userData.keep=1;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return g;}
export const cajaSalto=s=>({x0:s.x-1.25,x1:s.x+1.25,z0:s.z-1.25,z1:s.z+1.25,y0:s.y-.2,y1:s.y+.5,m:'metal'});
// ¿está de pie sobre la lona?
export function encima(s,e){return Math.hypot(e.pos.x-s.x,e.pos.z-s.z)<RARO.salto.radio&&Math.abs(e.pos.y-(s.y+.5))<.25;}
export function bota(s,e,t){e.vel.y=RARO.salto.sube;e.ground=false;e.amortigua=t+6;s.bote=t;sfx.click(180,1,e.pos);sfx.whiz(e.pos);}
export function pintaSalto(s,t){const l=s.m.userData.lona,k=clamp(t-(s.bote??-9),0,.4);l.position.y=.48-Math.sin(k/.4*Math.PI)*.18;}
