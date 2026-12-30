// El faro de la Batalla real: una torre a rayas en la costa con un francotirador arriba y un arma única.
// - Arriba vive «El Farero»: un bot con un M24, casco y chaleco de nivel 2 y muy buena puntería, que no se mueve de la galería.
// - En la galería hay una caja con el Eclipse (cañón de riel), su munición y casco y chaleco de nivel 3.
// - Mantén F en la puerta para subir por la escalera de dentro (3 s); arriba, mantén F junto a la trampilla para bajar.
// - El sitio sale de la semilla (igual en los dos ordenadores) y la caja también; el farero lo elige y lo mueve el anfitrión.
import {THREE,clamp} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {AGUA} from './isla.js';
import {armaNueva,mete,CALIBRE} from './botin.js';

export const FARO={alto:22,subir:3,radio:3.75,caja:8.6e6};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V();
const MAT={};const mat=(c,o={})=>MAT[c+JSON.stringify(o)]||(MAT[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.15,...o}));

// en la costa: tierra firme y bastante llana, lejos de pueblos y carreteras
function sitio(g){const br=g.br,G=br.G,w=g.w,r=dado(br.sem+103),H=G.half||G.S/2;
  for(let k=0;k<400;k++){const a=r()*6.283;let d=H*.97,x=0,z=0,y=0;
    for(;d>H*.3;d-=6){x=Math.cos(a)*d;z=Math.sin(a)*d;y=w.h(x,z);if(y>AGUA+3)break;}
    d-=14;x=Math.cos(a)*d;z=Math.sin(a)*d;y=w.h(x,z);if(y<AGUA+3)continue;
    const hs=[[0,0],[5,0],[-5,0],[0,5],[0,-5],[4,4],[-4,4],[4,-4],[-4,-4]].map(([u,v])=>w.h(x+u,z+v));if(Math.max(...hs)-Math.min(...hs)>2.2||Math.min(...hs)<AGUA+1.5)continue;
    if(G.pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<(p.R||60)+120))continue;
    if((G.carreteras||[]).some(c=>c.P.some(([u,v])=>Math.hypot(u-x,v-z)<30)))continue;
    if(!w.free(x,Math.max(...hs)+.1,z,5,6))continue;
    return {x,z,y:Math.max(...hs),a:Math.atan2(-x,-z)};}// la puerta mira hacia el centro de la isla
  return null;}

function faroModelo(f){const g=new THREE.Group(),bl=mat('#f2efe6'),ro=mat('#c8322a'),gr=mat('#3a3d40',{metalness:.6,roughness:.4}),pi=mat('#8d867a',{roughness:.95,metalness:0});
  const base=new THREE.Mesh(new THREE.CylinderGeometry(4.4,4.8,1.2,8),pi);base.position.y=-.4;g.add(base);
  const A=FARO.alto,n=6;for(let i=0;i<n;i++){const r0=3.1-i/n*.75,r1=3.1-(i+1)/n*.75,s=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,A/n,20),i%2?ro:bl);s.position.y=.2+(i+.5)*A/n;g.add(s);}
  // puerta y ventanucos
  const puerta=new THREE.Mesh(new THREE.BoxGeometry(1.3,2.2,.2),mat('#4a3420',{metalness:0,roughness:.9}));puerta.position.set(0,1.3,3.0);g.add(puerta);
  for(const y of[7,12,17]){const v=new THREE.Mesh(new THREE.BoxGeometry(.5,.8,.12),mat('#1c2a33',{metalness:.8,roughness:.2}));v.position.set(0,y,2.95-(y/A)*.7);g.add(v);}
  // galería con barandilla
  const gal=new THREE.Mesh(new THREE.CylinderGeometry(FARO.radio+.15,FARO.radio-.2,.35,24),gr);gal.position.y=A+.05;g.add(gal);
  const bar=new THREE.Mesh(new THREE.TorusGeometry(FARO.radio,.05,6,32),gr);bar.rotation.x=Math.PI/2;bar.position.y=A+1.2;g.add(bar);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2,p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1,6),gr);p.position.set(Math.cos(a)*FARO.radio,A+.7,Math.sin(a)*FARO.radio);g.add(p);}
  // linterna: cristal, cúpula, la luz y el haz que gira
  const cri=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,2.3,16,1,true),new THREE.MeshStandardMaterial({color:'#bfe8ff',transparent:true,opacity:.35,metalness:.9,roughness:.05,side:THREE.DoubleSide}));cri.position.y=A+1.4;g.add(cri);
  for(let i=0;i<8;i++){const a=i/8*Math.PI*2,m=new THREE.Mesh(new THREE.BoxGeometry(.08,2.3,.08),gr);m.position.set(Math.cos(a)*1.5,A+1.4,Math.sin(a)*1.5);g.add(m);}
  const cup=new THREE.Mesh(new THREE.ConeGeometry(1.75,1.3,16),ro);cup.position.y=A+3.2;g.add(cup);const bola=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),gr);bola.position.y=A+3.95;g.add(bola);
  const luz=new THREE.Mesh(new THREE.SphereGeometry(.5,14,10),new THREE.MeshBasicMaterial({color:'#fff2b0',toneMapped:false}));luz.position.y=A+1.4;g.add(luz);
  const haz=new THREE.Group();haz.position.y=A+1.4;g.add(haz);const hm=new THREE.MeshBasicMaterial({color:'#fff2b0',transparent:true,opacity:.06,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.ConeGeometry(2.6,44,16,1,true),hm);c.rotation.z=s*Math.PI/2;c.position.x=s*22;haz.add(c);}
  // trampilla en el suelo de la galería, del lado de la puerta
  const tra=new THREE.Mesh(new THREE.BoxGeometry(.9,.06,.9),mat('#5a4a38',{metalness:0}));tra.position.set(0,A+.25,2.9);g.add(tra);
  g.position.set(f.x,f.y,f.z);g.rotation.y=f.a;g.traverse(o=>{o.userData.keep=1;if(o.isMesh&&o.material!==hm&&o!==cri){o.castShadow=true;o.receiveShadow=true;}});g.userData={haz};return g;}
// choques: torre, galería pisable y linterna (cajas alineadas a los ejes)
function cajasFaro(f){const A=f.y+FARO.alto,R=FARO.radio,B=[];
  B.push({x0:f.x-4.4,x1:f.x+4.4,z0:f.z-4.4,z1:f.z+4.4,y0:f.y-1,y1:f.y+.2,m:'piedra'});
  B.push({x0:f.x-2.6,x1:f.x+2.6,z0:f.z-2.6,z1:f.z+2.6,y0:f.y,y1:A,m:'piedra'});
  B.push({x0:f.x-R,x1:f.x+R,z0:f.z-R,z1:f.z+R,y0:A-.3,y1:A+.22,m:'metal'});
  B.push({x0:f.x-1.5,x1:f.x+1.5,z0:f.z-1.5,z1:f.z+1.5,y0:A+.22,y1:A+3.8,m:'metal'});
  // la barandilla es solo de adorno: con choque tapaba los tiros del farero hacia abajo
  return B;}
// puntos en coordenadas del faro (d hacia la puerta)
const punto=(f,d,lado=0,y=0)=>{const s=Math.sin(f.a),c=Math.cos(f.a);return{x:f.x+s*d+c*lado,y:f.y+y,z:f.z+c*d-s*lado};};

export const Faro={
  start(g){const br=g.br,f=sitio(g);br.faro=f;if(!f)return;f.m=faroModelo(f);g.w.scene.add(f.m);f.cajas=cajasFaro(f);for(const b of f.cajas)g.w.pon(b);f.q=null;f.qT=0;
    // el arma única, al otro lado de la galería (la misma caja en los dos ordenadores)
    const a=armaNueva('eclipse',4);a.cfg={optic:'x4'};const p=punto(f,-2.6,0,FARO.alto+.22);
    g.brCajaFija?.(p,[{k:'arma',a},{k:'mun',m:CALIBRE.eclipse,n:16},{k:'casco',lv:3,dur:230},{k:'chaleco',lv:3,dur:250}],'Faro',FARO.caja,true);},
  // el anfitrión elige al farero en cuanto empieza la partida y lo sube a la galería
  paso(g,dt,live,BR){const br=g.br,f=br.faro;if(!f)return;f.m.userData.haz.rotation.y+=dt*.7;
    const manda=!g.net||net.host;
    if(manda&&!f.bot&&br.t>1){const p=g.p,e=g.ents.find(e=>e.brb&&!e.aj&&e.fase==='avion'&&!br.equipos[e.team]?.m.some(x=>x.player||x.rem));
      if(e){f.bot=e;e.farero=true;e.name='El Farero';e.alive=true;const q=this.puesto(f);e.pos.set(q.x,q.y,q.z);e.vel.set(0,0,0);BR.aterriza(g,e);
        const inv=e.inv;inv.armas[0]=armaNueva('m24',5);mete(inv,CALIBRE.m24,40);inv.casco={lv:2,dur:150};inv.chaleco={lv:2,dur:220};e.manoI=0;e.skill=Math.min(e.skill??1,.35);g.brVisteBot?.(e);}}
    // el farero no baja de la galería
    const e=f.bot;if(manda&&e?.alive&&!e.fase&&!e.veh){const q=this.puesto(f);if(Math.hypot(e.pos.x-f.x,e.pos.z-f.z)>FARO.radio-.4||Math.abs(e.pos.y-q.y)>1.2){e.pos.set(q.x,q.y,q.z);e.vel.set(0,0,0);}e.meta=null;e.ruta=null;e.espera=g.t+1;}// lejos de todos, así no lo bajan al suelo (brbots.js, lejos)
    this.escalera(g,f,dt,live);},
  puesto(f){return punto(f,0,3.1,FARO.alto+.25);},
  // subir o bajar: mantener F en la puerta o en la trampilla
  sitioF(g,p){const f=g.br.faro;if(!f||!p.alive||p.veh||p.fase||p.cae||p.canon)return null;const pu=punto(f,3.9,0,0),tr=punto(f,2.9,0,FARO.alto+.22);
    if(Math.hypot(p.pos.x-pu.x,p.pos.z-pu.z)<1.6&&Math.abs(p.pos.y-f.y)<2)return 'sube';if(Math.hypot(p.pos.x-tr.x,p.pos.z-tr.z)<1.3&&Math.abs(p.pos.y-tr.y)<1.2)return 'baja';return null;},
  escalera(g,f,dt,live){const p=g.p,br=g.br,k=live&&!br.libre&&g.keys.KeyF?this.sitioF(g,p):null;
    if(!k){f.q=null;f.qT=0;return;}if(f.q!==k){f.q=k;f.qT=0;}f.qT+=dt;p.cura=null;
    if(((f.qT*3)|0)!==(((f.qT-dt)*3)|0))sfx.step(null,.3);
    if(f.qT>=FARO.subir){const q=k==='sube'?punto(f,2.5,-1.6,FARO.alto+.25):punto(f,4.6,0,.15);p.pos.set(q.x,k==='sube'?q.y:g.w.suelo(q.x,f.y+3,q.z),q.z);p.vel.set(0,0,0);f.q=null;f.qT=0;g.ui.toast(k==='sube'?'Arriba del faro · cuidado con el farero':'Abajo');}},
  aviso(g,p){const k=this.sitioF(g,p);if(!k)return null;return g.br.faro.q?'':k==='sube'?'Mantén <kbd>F</kbd> para subir al faro':'Mantén <kbd>F</kbd> para bajar del faro';},
  progreso(g){const f=g.br.faro;return f?.q?[f.q==='sube'?'Subiendo al faro':'Bajando del faro',clamp(f.qT/FARO.subir,0,1)]:null;},
  mapa(g,x,P,lw){const f=g.br.faro;if(!f)return;const[a,b]=P(f.x,f.z),q=lw>1.5?9:6.5;x.save();x.fillStyle='#fff2b0';x.globalAlpha=.35;x.beginPath();x.moveTo(a,b);x.arc(a,b,q*2.4,-.5,.5);x.closePath();x.fill();x.globalAlpha=1;
    x.fillStyle='#f2efe6';x.strokeStyle='#c8322a';x.lineWidth=1.6;x.beginPath();x.moveTo(a-q*.4,b+q);x.lineTo(a-q*.25,b-q*.7);x.lineTo(a+q*.25,b-q*.7);x.lineTo(a+q*.4,b+q);x.closePath();x.fill();x.stroke();
    x.fillStyle='#c8322a';x.fillRect(a-q*.33,b,q*.66,q*.3);x.fillStyle='#ffe066';x.beginPath();x.arc(a,b-q*.85,q*.25,0,7);x.fill();x.restore();},
  limpia(g){const f=g.br?.faro;if(!f)return;f.m.removeFromParent();for(const b of f.cajas||[])g.w.quita(b);}
};
