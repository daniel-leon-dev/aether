// Evento de la Batalla real: el OVNI.
// - Un platillo cruza la zona parándose encima de varios sitios (casi siempre donde hay gente).
// - Cuando se para, enciende un rayo verde: a quien pille debajo y al raso se lo lleva para arriba.
// - Al rato lo suelta en paracaídas en otra parte de la zona, con una Ballesta Nébula y virotes.
//   Si no tienes hueco para el arma, cae una cápsula a tu lado con ella.
// - El recorrido lo decide el anfitrión y viaja con el evento ('bev'); el platillo se mueve con el reloj de la partida.
//   Cada ordenador abduce a los suyos (su jugador y sus bots); las posiciones viajan como siempre.
import {THREE,clamp,lerp,rand} from './util.js';
import {sfx} from './audio.js';
import {AGUA} from './isla.js';
import {armaNueva,mete,caben,CALIBRE} from './botin.js';
import {WEAPONS} from './weapons.js';

export const OVNI={alto:34,vel:26,para:7,rayo:[1.2,6.4],radio:6.5,sube:3.2,suelta:120,tope:8,entra:520,sitios:6};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V(),CERO=V();
const suave=k=>k*k*(3-2*k);

// ---------- el platillo ----------
function ovniModelo(){const g=new THREE.Group(),me=new THREE.MeshStandardMaterial({color:'#aeb6c2',metalness:.85,roughness:.28}),os=new THREE.MeshStandardMaterial({color:'#4c5560',metalness:.8,roughness:.4});
  const disco=new THREE.Mesh(new THREE.SphereGeometry(6,40,14),me);disco.scale.y=.2;disco.castShadow=true;g.add(disco);
  const borde=new THREE.Mesh(new THREE.TorusGeometry(6,.32,10,48),os);borde.rotation.x=Math.PI/2;g.add(borde);
  const panza=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.4,.7,28),os);panza.position.y=-.9;g.add(panza);
  const brillo=new THREE.Mesh(new THREE.CircleGeometry(2.4,28),new THREE.MeshBasicMaterial({color:'#7dff9a',toneMapped:false}));brillo.rotation.x=Math.PI/2;brillo.position.y=-1.26;g.add(brillo);
  const cupula=new THREE.Mesh(new THREE.SphereGeometry(2.5,28,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#7ee8ff',emissive:'#1a8fa8',emissiveIntensity:.8,metalness:.2,roughness:.1,transparent:true,opacity:.78}));cupula.position.y=.95;g.add(cupula);
  // un pasajero mirando desde dentro
  const verde=new THREE.MeshStandardMaterial({color:'#6fd36a',roughness:.6}),cab=new THREE.Mesh(new THREE.SphereGeometry(.62,16,12),verde);cab.scale.set(1,1.25,1);cab.position.y=1.9;g.add(cab);
  for(const s of[-1,1]){const o=new THREE.Mesh(new THREE.SphereGeometry(.2,10,8),new THREE.MeshBasicMaterial({color:'#0b0b0b'}));o.scale.set(1,1.5,.6);o.position.set(s*.25,2,-.52);g.add(o);}
  const luces=[],cols=['#ff4a4a','#ffe14a','#4affd2','#4a8bff'];
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,l=new THREE.Mesh(new THREE.SphereGeometry(.26,10,8),new THREE.MeshBasicMaterial({color:cols[i%4],toneMapped:false}));l.position.set(Math.cos(a)*5.5,.32,Math.sin(a)*5.5);g.add(l);luces.push(l);}
  g.userData={luces,brillo};g.traverse(o=>{o.userData.keep=1;});return g;}
// el rayo: cono abierto de 1 m de alto que se estira hasta el suelo
function rayoModelo(){const geo=new THREE.CylinderGeometry(1.6,OVNI.radio,1,32,1,true);geo.translate(0,-.5,0);
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:'#7dff9a',transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}));
  const aro=new THREE.Mesh(new THREE.RingGeometry(OVNI.radio-.6,OVNI.radio,40),new THREE.MeshBasicMaterial({color:'#9dffb0',transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));aro.rotation.x=-Math.PI/2;
  const g=new THREE.Group();g.add(m,aro);g.userData={cono:m,aro};g.visible=false;g.traverse(o=>{o.userData.keep=1;});return g;}

// ---------- recorrido: entra de lejos, se para en cada sitio y se va ----------
function horario(P,a){const T=[],v=OVNI.vel;let t=0,x=P[0][0]-Math.sin(a)*OVNI.entra,z=P[0][1]-Math.cos(a)*OVNI.entra;
  const va=(X,Z)=>{const d=Math.hypot(X-x,Z-z),dur=Math.max(2,d/v);T.push({t0:t,t1:t+dur,x0:x,z0:z,x1:X,z1:Z});t+=dur;x=X;z=Z;};
  for(const[X,Z]of P){va(X,Z);T.push({t0:t,t1:t+OVNI.para,x0:X,z0:Z,x1:X,z1:Z,para:1});t+=OVNI.para;}
  va(x+Math.sin(a)*OVNI.entra,z+Math.cos(a)*OVNI.entra);return{T,dur:t};}

export const Ovni={
  // quien manda elige los sitios: gente en la zona (con un poco de margen) y, si falta, tierra al azar
  sitios(g,m){const z=g.br.zona,L=[];
    const gente=g.ents.filter(e=>e.alive&&!e.zbr&&!e.fase&&!e.preso&&Math.hypot(e.pos.x-m.x,e.pos.z-m.z)<m.r*.95).sort(()=>Math.random()-.5);
    for(const e of gente){if(L.length>=OVNI.sitios-1)break;const x=e.pos.x+rand(-8,8),zz=e.pos.z+rand(-8,8);if(L.some(([a,b])=>Math.hypot(a-x,b-zz)<60))continue;L.push([Math.round(x),Math.round(zz)]);}
    for(let k=0;k<60&&L.length<OVNI.sitios;k++){const t=z.tierra(m.x,m.z,m.r*.8);if(L.some(([a,b])=>Math.hypot(a-t.x,b-t.z)<50))continue;L.push([Math.round(t.x),Math.round(t.z)]);}
    if(!L.length)L.push([Math.round(m.x),Math.round(m.z)]);
    // en orden: siempre al más cercano
    const a=Math.random()*6.283,O=[];let x=m.x-Math.sin(a)*m.r,zz=m.z-Math.cos(a)*m.r;
    while(L.length){let j=0,bd=Infinity;L.forEach(([u,w],i)=>{const d=Math.hypot(u-x,w-zz);if(d<bd){bd=d;j=i;}});const q=L.splice(j,1)[0];O.push(q);[x,zz]=q;}
    return{P:O,a:Math.round(a*1000)/1000};},
  empieza(g,d){const br=g.br,w=g.w;this.quitaOvni(g);
    const P=(Array.isArray(d.P)?d.P:[]).filter(q=>Array.isArray(q)&&Number.isFinite(q[0])&&Number.isFinite(q[1])).slice(0,10);if(!P.length)return;
    const{T,dur}=horario(P,+d.a||0),m=ovniModelo(),rayo=rayoModelo();w.scene.add(m,rayo);
    br.ovni={P,T,dur,t0:Number.isFinite(d.t0)?d.t0:br.t,m,rayo,pos:V(),rayoK:0,zumbaT:0,lleva:0,i:-1,y:null};
    this.coloca(g,br.ovni);
    const p=g.p,c=P.some(([x,z])=>Math.hypot(p.pos.x-x,p.pos.z-z)<300);
    g.ui.toast(c?'¡Un OVNI viene hacia aquí! Ponte a cubierto: abduce a quien pille al raso':'Un OVNI cruza la zona · abduce a la gente y la suelta en otra parte con un arma alienígena');sfx.ovni(null,1);},
  // dónde está el platillo ahora (sale del reloj de la partida, igual en los dos)
  coloca(g,O){const tt=g.br.t-O.t0,w=g.w;let s=O.T[O.T.length-1],i=O.T.length-1;
    for(let k=0;k<O.T.length;k++)if(tt<O.T[k].t1){s=O.T[k];i=k;break;}
    const k=clamp((tt-s.t0)/(s.t1-s.t0),0,1),e=suave(k),x=lerp(s.x0,s.x1,e),z=lerp(s.z0,s.z1,e);
    const suelo=Math.max(w.h(x,z),AGUA),yq=suelo+OVNI.alto;O.y=O.y==null?yq:O.y+(yq-O.y)*.04;O.y=Math.max(O.y,suelo+OVNI.alto*.7);
    O.pos.set(x,O.y+Math.sin(tt*1.3)*.5,z);O.seg=s;O.segK=k;O.i=i;O.tt=tt;
    // el rayo: solo parado, un rato después de llegar
    const on=!!s.para&&tt-s.t0>OVNI.rayo[0]&&tt-s.t0<OVNI.rayo[1];O.on=on;return O;},
  paso(g,dt,live,BR){const br=g.br,O=br.ovni;
    if(O){this.coloca(g,O);const m=O.m,u=m.userData;m.position.copy(O.pos);m.rotation.y+=dt*1.6;
      const sx=O.seg.x1-O.seg.x0,sz=O.seg.z1-O.seg.z0;m.rotation.z=lerp(m.rotation.z,O.seg.para?0:clamp(Math.hypot(sx,sz)/300,0,.12),Math.min(1,dt*2));
      u.luces.forEach((l,i)=>{l.visible=((g.t*8|0)+i)%4!==0;});
      O.rayoK=clamp(O.rayoK+(O.on?dt*3:-dt*4),0,1);
      const R=O.rayo,suelo=g.w.suelo(O.pos.x,O.pos.y-2,O.pos.z),alto=Math.max(1,O.pos.y-1.3-suelo);R.visible=O.rayoK>.01;
      if(R.visible){R.position.set(O.pos.x,O.pos.y-1.3,O.pos.z);R.userData.cono.scale.set(1,alto,1);R.userData.cono.material.opacity=.22*O.rayoK*(.85+Math.sin(g.t*14)*.15);R.userData.aro.position.y=-alto+.08;R.userData.aro.material.opacity=.55*O.rayoK;R.userData.aro.rotation.z+=dt;}
      u.brillo.material.color.setHSL(.37,1,.5+O.rayoK*.25);
      if((O.zumbaT-=dt)<=0){O.zumbaT=1.35;sfx.ovni(O.pos,0);}
      if(O.on&&!O.sono){O.sono=1;sfx.ovni(O.pos,1);}if(!O.on)O.sono=0;
      if(live&&O.on&&O.rayoK>.6)this.abduce(g,O,suelo);
      if(O.tt>O.dur){this.quitaOvni(g);if(g.state==='play')g.ui.toast('El OVNI se ha ido');}}
    // los que van subiendo (aunque el platillo ya se haya ido)
    for(const e of g.ents){const A=e.abd;if(!A)continue;
      if(!e.alive){this.suelta(g,e,false);continue;}
      A.t+=dt;const k=clamp(A.t/OVNI.sube,0,1),f=suave(k);if(O)A.a.copy(O.pos).setY(O.pos.y-2);
      e.pos.set(lerp(A.x,A.a.x,f),lerp(A.y,A.a.y,f*f),lerp(A.z,A.a.z,f));e.vel.set(0,0,0);e.ground=false;e.yaw+=dt*(2+k*6);
      if(Math.random()<.5)g.fx.spark.add(e.pos.x+rand(-.6,.6),e.pos.y+rand(0,1.8),e.pos.z+rand(-.6,.6),0,rand(1,3),0,.5,2.4,.8,1,rand(.1,.2),rand(.4,.8),0,0);
      if(k>=1)this.lanza(g,e,BR);}},
  // cada uno se lleva a los suyos: su jugador y sus bots
  abduce(g,O,suelo){const br=g.br;
    for(const e of g.ents){if(e.abd||!e.alive||e.rem||e.aj||e.zbr||e.fase||e.veh||e.preso||e.canon||e.globo||e.tiro||e.toro!=null||e.cae||(e.player&&br.montado))continue;
      if((O.lleva||0)>=OVNI.tope)return;
      const d=Math.hypot(e.pos.x-O.pos.x,e.pos.z-O.pos.z);if(d>OVNI.radio-.3||e.pos.y>O.pos.y-3||e.pos.y<suelo-6)continue;
      const h=O.pos.y-2-(e.pos.y+1.8);if(h>0&&g.w.ray(e.pos.x,e.pos.y+1.8,e.pos.z,0,1,0,h)<h-.2)continue;// bajo techo no le llega
      O.lleva++;e.abd={t:0,x:e.pos.x,y:e.pos.y,z:e.pos.z,a:V().copy(O.pos).setY(O.pos.y-2)};
      if(e.brb&&!e.preso){e.preso=true;e.abd.preso=1;}
      if(e.player){g.ui.toast('¡Te está abduciendo el OVNI!');sfx.ovni(null,1);}}},
  // lo suelta en paracaídas en otra parte de la zona, con el arma alienígena
  lanza(g,e,BR){const br=g.br,z=br.zona,m=z.meta(),w=g.w;let t=null;
    for(let i=0;i<12;i++){const q=z.tierra(m.x,m.z,m.r*.85);if(Math.hypot(q.x-e.pos.x,q.z-e.pos.z)>120||i===11){t=q;break;}}
    this.suelta(g,e,true);
    e.pos.set(t.x,Math.max(w.h(t.x,t.z),AGUA)+OVNI.suelta,t.z);e.vel.set(0,-4,0);e.fase='caida';e.caidaT=2;e.dir={x:0,z:0};
    if(e.brb){e.dest={x:t.x,z:t.z};e.sigue=null;e.meta=null;e.ruta=null;}
    BR.abre(g,e);this.regalo(g,e,t);
    if(e.player){e.amortigua=g.t+30;g.ui.toast('El OVNI te suelta aquí con una Ballesta Nébula · ¡baja en paracaídas!');sfx.charge();}},
  suelta(g,e,bien){const A=e.abd;if(!A)return;e.abd=null;if(A.preso)e.preso=false;if(!bien&&e.alive){e.vel.set(0,0,0);}},
  regalo(g,e,t){const inv=e.inv;if(!inv)return;const a=armaNueva('ballesta',WEAPONS.ballesta.mag),mun=CALIBRE.ballesta;
    if(e.brb){inv.armas[0]=a;mete(inv,mun,10);e.manoI=0;g.brVisteBot?.(e);return;}
    const j=inv.armas.findIndex(x=>!x);
    if(j>=0){inv.armas[j]=a;mete(inv,mun,caben(inv,mun,10));g.equip?.();return;}
    // sin hueco: una cápsula en el sitio donde aterriza
    g.brCajaFija?.({x:t.x+2,y:g.w.h(t.x+2,t.z)+2,z:t.z},[{k:'arma',a},{k:'mun',m:mun,n:10}],'Cápsula alienígena',null);},
  // el jugador mientras sube: cámara desde fuera
  controla(g,dt,BR){const p=g.p;if(!p.abd)return false;p.ch.root.visible=true;p.ch.update(dt,{pos:p.pos,yaw:p.yaw,pitch:0,vel:CERO,ground:false});BR.orbita(g,v0.copy(p.pos).setY(p.pos.y+1),8,dt,1.2);return true;},
  aviso(g,p){if(p.abd)return'Abducido por el OVNI…';const O=g.br.ovni;if(!O||!O.on||p.veh||p.fase)return null;return Math.hypot(p.pos.x-O.pos.x,p.pos.z-O.pos.z)<OVNI.radio+10?'¡Sal del rayo del OVNI o métete bajo techo!':null;},
  mapa(g,x,P,lw){const O=g.br.ovni;if(!O)return;x.save();x.strokeStyle='#7dff9a';x.lineWidth=lw;x.setLineDash([2,5]);x.beginPath();
    for(let k=Math.max(0,O.i);k<O.T.length;k++){const s=O.T[k],[a,b]=P(s.x1,s.z1);if(k===Math.max(0,O.i)){const[c,d]=P(O.pos.x,O.pos.z);x.moveTo(c,d);}x.lineTo(a,b);}x.stroke();x.setLineDash([]);
    const[a,b]=P(O.pos.x,O.pos.z),r=lw>1.5?7:5;x.fillStyle='#aeb6c2';x.strokeStyle='#7dff9a';x.lineWidth=1.5;x.beginPath();x.ellipse(a,b,r*1.4,r*.55,0,0,7);x.fill();x.stroke();
    x.fillStyle='#7ee8ff';x.beginPath();x.ellipse(a,b-r*.4,r*.55,r*.45,0,Math.PI,0);x.fill();x.restore();},
  quitaOvni(g){const O=g.br?.ovni;if(!O)return;O.m.removeFromParent();O.rayo.removeFromParent();g.br.ovni=null;},
  limpia(g){this.quitaOvni(g);for(const e of g.ents||[])if(e.abd)this.suelta(g,e,false);}
};
