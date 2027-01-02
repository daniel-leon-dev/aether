// Modo Guerra: dos ejércitos de 20 en la isla. Cada bando tiene una base en un pueblo de un extremo y entre las dos hay
// cinco zonas (A-E) en otros pueblos. Se conquistan quedándose dentro con más gente que el rival. Cada bando empieza
// con unos refuerzos: cada baja gasta uno, y el bando con menos zonas va perdiendo más poco a poco. Pierde quien se
// quede sin refuerzos. Al morir se reaparece a los pocos segundos en la base o en una zona propia (se elige con 1-6).
// Va encima de la Batalla real (br.js): misma isla, vehículos, bots, inventario y juego en red.
// En red manda el anfitrión: él cuenta las zonas y los refuerzos y se los manda al otro cada segundo ('bgue').
import {THREE,clamp,rand} from './util.js';
import {WEAPONS} from './weapons.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {AGUA} from './isla.js';
import {invNuevo,mete,armaNueva,CALIBRE} from './botin.js';
import {Bots} from './brbots.js';

export const GUERRA={tam:20,refuerzos:300,espera:8,esperaBot:10,radio:26,captura:12,goteo:6,
  // Francotiradores: la misma guerra sin zonas, solo rifles de precision, con niebla y lluvia todo el rato. Gana el primer bando en llegar a 'bajas'
  fr:{tam:12,bajas:30,tiempo:600,puestos:3}};
const RIFLES=['kar98','m24','halcon','awp','interv'];
const LETRAS='ABCDE',AZUL='#3d8bff',ROJO='#ff4b3a',GRIS='#e8e8e8';
const FUSILES=['ak47','m4a1','scar','niebla','halcon'],SEGUNDAS=['vibora','trueno','kar98','susurro','mandibula','px90'],PISTOLAS=['p19','cobra'];
const D2=(a,x,z)=>Math.hypot(a.x-x,a.z-z);
// sitio libre en el suelo (no en un tejado ni dentro de una casa) cerca de x,z
function hueco(w,x,z,r0,r1,rnd=Math.random){
  for(let i=0;i<40;i++){const a=rnd()*6.283,d=r0+rnd()*(r1-r0),X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d,y=w.h(X,Z);
    if(y<AGUA+.6)continue;if(Math.abs(w.suelo(X,y+14,Z)-y)>.15)continue;if(!w.free(X,y+.1,Z,.6,1.8))continue;return{x:X,y,z:Z};}
  return{x,y:Math.max(w.h(x,z),AGUA),z};}
// letrero que se ve de lejos y a través de las paredes
const TEX={};
function letrero(l,col){const k=l+col;if(TEX[k])return TEX[k];const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.beginPath();x.arc(32,32,27,0,6.283);x.fillStyle='rgba(10,14,20,.72)';x.fill();x.lineWidth=5;x.strokeStyle=col;x.stroke();
  x.fillStyle=col;x.font='bold 34px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(l,32,34);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return TEX[k]=t;}
function mastil(z){const G=new THREE.Group();
  const palo=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,9,8),new THREE.MeshStandardMaterial({color:0xb8bcc2,metalness:.7,roughness:.35}));palo.position.y=4.5;G.add(palo);
  const tela=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.3,8,1),new THREE.MeshStandardMaterial({color:0xe8e8e8,side:THREE.DoubleSide,roughness:.9}));tela.position.set(1.15,8.2,0);G.add(tela);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.6,.75,.35,12),new THREE.MeshStandardMaterial({color:0x55595e,roughness:.8}));base.position.y=.17;G.add(base);
  const aro=new THREE.Mesh(new THREE.RingGeometry(z.r-.5,z.r,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4}));
  aro.rotation.x=-Math.PI/2;aro.position.y=.25;G.add(aro);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:letrero(z.n,GRIS),depthTest:false,depthWrite:false,sizeAttenuation:false}));s.scale.set(.045,.045,1);s.position.y=11;s.renderOrder=20;G.add(s);
  G.position.set(z.x,z.y,z.z);z.m=G;z.tela=tela;z.aro=aro;z.s=s;return G;}

export const Guerra={
  // ---------- antes de crear a la gente: bases, zonas y vehiculos (igual en los dos ordenadores: misma semilla) ----------
  // chico: campo de batalla de unos 2 × 2 km (bases a ~1,5 km); si no, las dos puntas de la isla
  prepara(g,Vehiculo,chico=true){const br=g.br,G=br.G,w=g.w,r=dado(br.sem+4441),fr=br.fr;
    let P=G.pueblos.filter(p=>!p.mil);if(P.length<4)P=[...G.pueblos];
    let A=P[0],B=P[1]||P[0],dm=0,mejor=1e9;for(const a of P)for(const b of P){const d=Math.hypot(a.x-b.x,a.z-b.z);if(a===b)continue;
      if(chico){const s=Math.abs(d-1500)+(Math.hypot(a.x+b.x,a.z+b.z)/2)*.15;if(s<mejor){mejor=s;dm=d;A=a;B=b;}}else if(d>dm){dm=d;A=a;B=b;}}
    const ux=(B.x-A.x)/(dm||1),uz=(B.z-A.z)/(dm||1);
    // zonas: los pueblos que quedan entre las dos bases, los mas cercanos a la linea que las une, de una base a la otra
    let L=P.filter(p=>p!==A&&p!==B).map(p=>{const dx=p.x-A.x,dz=p.z-A.z;return{x:p.x,z:p.z,t:dx*ux+dz*uz,l:Math.abs(dx*uz-dz*ux)};})
      .filter(q=>q.t>dm*.12&&q.t<dm*.88&&q.l<(chico?dm*.3:1e9)).sort((a,b)=>a.l-b.l).slice(0,5);
    // si faltan pueblos, puntos en tierra a lo largo de la linea
    for(let k=1;L.length<5&&k<300;k++){const t=dm*(.2+.6*r()),o=(r()-.5)*dm*.35,x=A.x+ux*t-uz*o,z=A.z+uz*t+ux*o;
      if(w.h(x,z)>AGUA+2&&L.every(q=>Math.hypot(q.x-x,q.z-z)>dm*.14)&&Math.hypot(x-A.x,z-A.z)>dm*.18&&Math.hypot(x-B.x,z-B.z)>dm*.18)L.push({x,z,t,l:Math.abs(o)});}
    L.sort((a,b)=>a.t-b.t);
    const n0=fr?GUERRA.fr.bajas:GUERRA.refuerzos,gue=br.gue={z:[],base:[],p:[n0,n0],t:0,envT:0,gotT:0,elige:-1,aviso:{},fr,puestos:[[],[]],nidos:[]};
    if(fr)L.length=0;
    L.forEach((q,i)=>{const h=hueco(w,q.x,q.z,0,30,r),z={n:LETRAS[i],x:h.x,y:h.y,z:h.z,r:GUERRA.radio,prog:0,dueno:-1};gue.z.push(z);g.w.scene.add(mastil(z));});
    for(const[i,q]of[[0,A],[1,B]]){const h=hueco(w,q.x,q.z,0,40,r);gue.base.push({x:h.x,y:h.y,z:h.z,n:'Base'});}
    // vehiculos de cada base: dos todoterrenos, un buggy, un tanque y un helicoptero
    // francotiradores: colinas altas para reaparecer (tres por bando, en su mitad) y nidos donde se apostan los bots
    if(fr){const C=[];for(let k=0;k<900;k++){const t=.12+r()*.76,o=(r()-.5)*dm*.9,x=A.x+ux*dm*t-uz*o,z=A.z+uz*dm*t+ux*o,y=w.h(x,z);if(y>AGUA+3)C.push({x,z,y,t});}
      C.sort((a,b)=>b.y-a.y);const lejos=(L,q,m)=>L.every(o=>D2(o,q.x,q.z)>m);
      for(const q of C){const i=q.t<.45?0:q.t>.55?1:-1;if(i>=0&&gue.puestos[i].length<GUERRA.fr.puestos&&lejos(gue.puestos[i],q,220)){const h=hueco(w,q.x,q.z,0,25,r);gue.puestos[i].push({x:h.x,y:h.y,z:h.z,n:'Colina '+(gue.puestos[i].length+1),colina:1});}
        if(gue.nidos.length<14&&lejos(gue.nidos,q,120))gue.nidos.push({x:q.x,z:q.z});}}
    for(const b of gue.base)for(const t of fr?['todo','buggy']:['todo','todo','buggy','tanque','heli']){const grande=t==='tanque'||t==='heli';
      for(let k=0;k<80;k++){const a=r()*6.283,d=14+r()*45,x=b.x+Math.cos(a)*d,z=b.z+Math.sin(a)*d,y=w.h(x,z);
        if(y<AGUA+1||Math.abs(w.suelo(x,y+14,z)-y)>.1||!w.free(x,y+.1,z,grande?6:3,grande?4:2.5))continue;
        if([[4,4],[-4,4],[4,-4],[-4,-4]].some(([u,v])=>Math.abs(w.h(x+u,z+v)-y)>.6)||br.veh.some(v=>Math.hypot(v.pos.x-x,v.pos.z-z)<(grande?14:8)))continue;
        const v=new Vehiculo(g,t,x,z,r()*6.283,br.veh.length+1);v.gas=100;br.veh.push(v);break;}}
  },
  // ---------- al empezar: todos en su base ----------
  empieza(g){const br=g.br;if(br.avion?.m){br.avion.m.removeFromParent();br.avion.son?.stop();br.avion.m=null;}
    if(br.zona?.m)br.zona.m.visible=false;
    for(const e of g.ents){if(e.rem||e.aj)continue;this.reaparece(g,e,br.gue.base[e.team]||br.gue.base[0]);}
    // francotiradores: tormenta de niebla y lluvia que no se acaba (los dos ordenadores la ponen a la vez)
    if(br.gue.fr&&br.ev&&g.BR.Eventos){g.BR.Eventos.aplica(g,{k:'tormenta'});const T=br.ev.tormenta;if(T){T.dur=Infinity;T.niebla=.0032;}}
  },
  // equipo de guerra: fusil, otra arma, pistola, balas, curas, granadas y protecciones de nivel 2
  kit(fr){const inv=invNuevo();inv.mochila=2;const pon=(i,id)=>{const m=WEAPONS[id]?.mag||30,a=armaNueva(id,m);if(i===6)inv.pistola=a;else inv.armas[i]=a;const c=CALIBRE[id];if(c)mete(inv,c,m*(i===6?2:fr?8:4));return a;};
    if(fr){const id=RIFLES[Math.random()*RIFLES.length|0];pon(0,id).cfg.optic=id==='awp'||id==='interv'?'x8':'x4';pon(6,PISTOLAS[Math.random()*PISTOLAS.length|0]);
      mete(inv,'venda',5);mete(inv,'botiquin',1);mete(inv,'humo',1);inv.casco={lv:2,dur:150};inv.chaleco={lv:2,dur:220};return inv;}
    pon(0,FUSILES[Math.random()*FUSILES.length|0]);pon(1,SEGUNDAS[Math.random()*SEGUNDAS.length|0]);pon(6,PISTOLAS[Math.random()*PISTOLAS.length|0]);
    mete(inv,'venda',5);mete(inv,'botiquin',1);mete(inv,'granada',2);inv.casco={lv:2,dur:150};inv.chaleco={lv:2,dur:220};return inv;},
  // sitios donde puede aparecer un bando: su base y sus zonas
  puntos(g,team){const G=g.br.gue;return[G.base[team],...(G.fr?G.puestos[team]||[]:G.z.filter(z=>z.dueno===team))];},
  // el mejor sitio: la zona propia mas cercana a la pelea (la primera que no es suya)
  frente(g,team){const G=g.br.gue,L=this.puntos(g,team),obj=G.z.filter(z=>z.dueno!==team);if(!obj.length||L.length<2)return L[L.length-1];
    let best=L[0],bd=1e9;for(const q of L)for(const o of obj){const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<bd){bd=d;best=q;}}return best;},
  reaparece(g,e,donde){const br=g.br,p=g.p,BR=g.BR;
    if(!donde){const L=this.puntos(g,e.team);donde=e.player&&br.gue.elige>=0&&L[br.gue.elige]?L[br.gue.elige]:e.brb&&Math.random()<.35?L[Math.random()*L.length|0]:this.frente(g,e.team);}
    const h=hueco(g.w,donde.x,donde.z,donde.n==='Base'?3:5,donde.n==='Base'?22:16),inv=this.kit(br.gue.fr);
    if(e.player){p.inv=inv;g.spawn(p,true);Object.assign(p,{slot:0,caido:0,brVel:1,principal:0,secundaria:1,especial:null,especial2:null,nades:0,tac:{humo:0,ciega:0},cohetes:0,rol:'libre',paraca:null,killer:null,dt:0});
      br.fuera=false;br.puesto=0;br.tVivo=null;br.mira=null;g.BRH?.vuelve(g);g.ui.toast(donde.n==='Base'?'Apareces en tu base':donde.colina?'Apareces en la '+donde.n.toLowerCase():'Apareces en la zona '+donde.n);}
    Object.assign(e,{inv,alive:true,fuera:false,vuelve:0,cae:0,caido:0,hp:100,max:100,cura:null,derriba:null,salva:null,prot:2,veh:null,asi:-1,dmgBy:new Map(),fase:null,paraca:null,quieto2:0});
    e.pos.set(h.x,h.y+.1,h.z);e.vel.set(0,0,0);if(e.ch){e.ch.root.visible=true;e.ch.root.rotation.order='YXZ';}
    if(e.brb){Object.assign(e,{dest:null,sigue:null,meta:null,acude:null,target:null,see:false,manoI:null,lejos:true,ruta:null,item:null,sueloT:g.t,gzT:0,gzp:null});Bots.arma(g,e);Bots.empuja(g,e);}
    if(e.player){const mira=br.gue.z[2]||br.gue.base[1-e.team]||{x:0,z:0};e.yaw=Math.atan2(-(mira.x-e.pos.x||0),-(mira.z-e.pos.z||1));g.ammo();g.equip(true);BR?.sincroniza(g);}},
  // ---------- una baja: gasta un refuerzo y se reaparece en unos segundos ----------
  baja(g,e){const G=g.br.gue;if(!(g.net&&!net.host)&&e.team>=0&&e.team<2)G.p[e.team]=Math.max(0,G.p[e.team]-1);
    e.vuelve=g.br.t+(e.player||e.rem?GUERRA.espera:GUERRA.esperaBot);if(e.player)G.elige=-1;},
  // ---------- los bots: a que zona van ----------
  meta(g,e){const G=g.br.gue;
    // francotiradores: cada bot elige un nido alto y se aposta alli un rato
    if(G.fr){if(!G.nidos.length)return null;if(e.gzi==null||g.t>(e.gzT||0)){e.gzi=Math.random()*G.nidos.length|0;e.gzT=g.t+rand(40,80);}const n=G.nidos[e.gzi],k=e.bi|0;
      const q={x:n.x+((k*37)%13-6)*2.5,z:n.z+((k*53)%13-6)*2.5};return D2(e.pos,q.x,q.z)<4?null:q;}
    if(!G.z.length)return null;
    if(e.gzi==null||g.t>(e.gzT||0)){const enemigos=z=>z.cerca?.[1-e.team]||0;let best=0,bs=-1e9;
      G.z.forEach((z,i)=>{const d=D2(e.pos,z.x,z.z);let s=-d*.02+Math.random()*12;
        if(z.dueno!==e.team)s+=z.dueno<0?14:9;else s+=enemigos(z)>0?16:-8;
        if(i===e.gzi)s+=3;if(s>bs){bs=s;best=i;}});
      e.gzi=best;e.gzT=g.t+rand(25,50);e.gzp=null;}
    const z=G.z[e.gzi],d=D2(e.pos,z.x,z.z);
    if(z.dueno===e.team&&Math.abs(z.prog)>=1&&!(z.cerca?.[1-e.team]>0)&&g.t+8<e.gzT)e.gzT=g.t+8;
    if(d>z.r*.75){const k=e.bi|0;return{x:z.x+((k*37)%17-8)*1.2,z:z.z+((k*53)%17-8)*1.2};}
    if(!e.gzp||D2(e.pos,e.gzp.x,e.gzp.z)<3){const a=Math.random()*6.283,rr=Math.random()*z.r*.8;e.gzp={x:z.x+Math.cos(a)*rr,z:z.z+Math.sin(a)*rr};}
    return e.gzp;},
  // ---------- cada fotograma ----------
  paso(g,dt,live){const br=g.br,G=br.gue,p=g.p;if(!G)return;
    // los mastiles: color segun quien la tiene y la tela subiendo con la conquista
    for(const z of G.z){const col=z.dueno<0?GRIS:z.dueno===p.team?AZUL:ROJO;if(z.col!==col){z.col=col;z.tela.material.color.set(col);z.aro.material.color.set(col);z.s.material.map=letrero(z.n,col);z.s.material.needsUpdate=true;}
      z.tela.position.y=1.2+6.9*Math.abs(z.prog);z.tela.rotation.y=Math.sin(g.t*1.3+z.x)*.25;}
    if(!live)return;G.t+=dt;
    const manda=!g.net||net.host;
    if((G.cT=(G.cT||0)-dt)<=0){G.cT=.5;
      for(const z of G.z){const n=[0,0];for(const e of g.ents){if(!e.alive||e.fase||e.cae||(e.team!==0&&e.team!==1))continue;if(D2(e.pos,z.x,z.z)<z.r&&Math.abs(e.pos.y-z.y)<14)n[e.team]++;}z.cerca=n;
        if(!manda)continue;const d=n[1]-n[0];if(!d)continue;const antes=z.dueno;
        z.prog=clamp(z.prog+Math.sign(d)*Math.min(3,Math.abs(d))*.5/GUERRA.captura,-1,1);
        if(z.prog>=1)z.dueno=1;else if(z.prog<=-1)z.dueno=0;else if(z.dueno===1&&z.prog<=0||z.dueno===0&&z.prog>=0)z.dueno=-1;
        if(z.dueno!==antes)this.avisa(g,z,antes);}}
    if(manda){
      // el bando con menos zonas pierde refuerzos poco a poco
      if(!G.fr&&(G.gotT+=dt)>=GUERRA.goteo){G.gotT=0;const c=[0,1].map(t=>G.z.filter(z=>z.dueno===t).length);if(c[0]!==c[1]){const t=c[0]<c[1]?0:1;G.p[t]=Math.max(0,G.p[t]-Math.min(3,Math.ceil(Math.abs(c[0]-c[1])/2)));}}
      for(const t of[0,1])if(G.p[t]<=0&&!br.fin){g.BR.fin(g,1-t);break;}
      // francotiradores: a los 10 minutos gana quien lleve mas bajas (si van empatados, la siguiente baja decide)
      if(G.fr&&!br.fin&&G.t>=GUERRA.fr.tiempo&&G.p[0]!==G.p[1])g.BR.fin(g,G.p[0]<G.p[1]?1:0);
      if(g.net&&(G.envT-=dt)<=0){G.envT=1;net.manda({t:'bgue',z:G.z.map(z=>Math.round(z.prog*100)),p:G.p});}}
    // avisos de quien va perdiendo
    if(G.fr)for(const t of[0,1]){const k='f'+t+(G.p[t]<=5?5:G.p[t]<=10?10:0);if(G.p[t]<=10&&!G.aviso[k]){G.aviso[k]=1;g.ui.toast(t===p.team?`¡Al enemigo le faltan ${G.p[t]} bajas para ganar!`:`¡A tu bando le faltan ${G.p[t]} bajas para ganar!`);sfx.beep(t===p.team);}}
    else for(const t of[0,1]){const k='r'+t+(G.p[t]<=50?50:G.p[t]<=100?100:0);if(G.p[t]<=100&&!G.aviso[k]){G.aviso[k]=1;g.ui.toast(t===p.team?`¡Quedan ${G.p[t]} refuerzos a tu bando!`:`Al enemigo le quedan ${G.p[t]} refuerzos`);sfx.beep(t!==p.team);}}
    // muerto: elegir donde reaparecer con 1-6
    if(!p.alive&&p.vuelve){const L=this.puntos(g,p.team);for(let i=0;i<Math.min(6,L.length);i++)if(g.keys['Digit'+(i+1)]){G.elige=i;g.keys['Digit'+(i+1)]=false;}
      if((G.pT=(G.pT||0)-dt)<=0){G.pT=.25;const e=document.getElementById('brfin');if(e){const q=Math.max(0,Math.ceil(p.vuelve-br.t)),auto=this.frente(g,p.team);
        e.hidden=false;e.className='mini';e.innerHTML=`<p>Reapareces en ${q} s</p><p class="note">${L.slice(0,6).map((o,i)=>`<kbd>${i+1}</kbd> ${o.n==='Base'?'Base':o.colina?o.n:'Zona '+o.n}${(G.elige===i||G.elige<0&&o===auto)?' ◀':''}`).join(' · ')}</p>`;}}}},
  avisa(g,z,antes){const p=g.p,mio=z.dueno===p.team,era=antes===p.team;
    if(z.dueno>=0){g.ui.toast(mio?`¡Zona ${z.n} conquistada!`:`El enemigo ha conquistado la zona ${z.n}`);sfx.beep(!mio);if(mio&&D2(p.pos,z.x,z.z)<z.r&&p.alive){p.gold=(p.gold||0)+50;g.ui.punto?.('Zona '+z.n,0,1,0);}}
    else if(era)g.ui.toast(`¡Os están quitando la zona ${z.n}!`);},
  recibe(g,m){const G=g.br?.gue;if(!G||!Array.isArray(m.z)||!Array.isArray(m.p))return;
    m.z.forEach((v,i)=>{const z=G.z[i];if(!z||!Number.isFinite(v))return;const antes=z.dueno;z.prog=clamp(v/100,-1,1);if(z.prog>=1)z.dueno=1;else if(z.prog<=-1)z.dueno=0;else if(z.dueno===1&&z.prog<=0||z.dueno===0&&z.prog>=0)z.dueno=-1;if(z.dueno!==antes)this.avisa(g,z,antes);});
    for(const t of[0,1])if(Number.isFinite(m.p[t]))G.p[t]=clamp(m.p[t]|0,0,9999);},
  // ---------- marcador: refuerzos de los dos bandos y las cinco zonas ----------
  hud(g){const G=g.br.gue,p=g.p,yo=p.team===1?1:0,el=1-yo;
    if(G.fr){const B=GUERRA.fr.bajas;return`<div class="guerra"><b class="az">${B-G.p[el]}</b><span class="fr">a ${B} · ${G.t>=GUERRA.fr.tiempo?'muerte súbita':Math.floor((GUERRA.fr.tiempo-G.t)/60)+':'+String(Math.floor(GUERRA.fr.tiempo-G.t)%60).padStart(2,'0')}</span><b class="ro">${B-G.p[yo]}</b></div>`;}
    const z=G.z.find(z=>D2(p.pos,z.x,z.z)<z.r&&p.alive);
    const letras=G.z.map(z=>`<i class="${z.dueno<0?'':z.dueno===yo?'az':'ro'}">${z.n}</i>`).join('');
    const en=z?`<span class="gz">Zona ${z.n} · ${z.cerca?`${z.cerca[yo]} contra ${z.cerca[el]}`:''}<em><u style="width:${Math.round(Math.abs(z.prog)*100)}%;background:${z.prog===0?GRIS:(z.prog>0?1:0)===yo?AZUL:ROJO}"></u></em></span>`:'';
    return`<div class="guerra"><b class="az">${G.p[yo]}</b><span class="zs">${letras}</span><b class="ro">${G.p[el]}</b></div>${en}`;},
  quita(g){for(const z of g.br?.gue?.z||[])z.m?.removeFromParent();}
};
