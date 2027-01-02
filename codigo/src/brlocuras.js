// Más locuras de la Batalla real:
// - Globos: cestas atadas en los pueblos. Con F subes a 160 m y saltas en paracaídas para volver a planear.
// - La ruleta del Loco: una máquina en algunos pueblos. Con F gira y toca algo al azar (un arma de caja fuerte,
//   un bidón que explota, un pollo, una lluvia de granadas...). Después tarda en volver a girar.
// - Disfraz de arbusto (objeto raro): durante 60 s eres un arbusto; quieto, los bots no te ven salvo muy de cerca.
// Globos y ruletas salen igual en los dos ordenadores; quien usa uno se lo cuenta al otro (mensajes propios en Co.rx).
import {THREE,clamp,lerp,rand,pick} from './util.js';
import {sfx,bucle} from './audio.js';
import {net} from './duelo.js';
import {Co,de,dado} from './coop.js';
import {AGUA} from './isla.js';
import {fragModel,WEAPONS} from './weapons.js';
import {cajaFuerte,RAROS,OBJ} from './botin.js';
import {estallaMuelle} from './brraros.js';
import {glowTex} from './textures.js';
import {blindado} from './brcaos.js';

export const LOCO={globo:{alto:160,sube:14,vuelve:25,cuerda:9},ruleta:{gira:4.2,espera:15},arbusto:{dura:60,quieto:1.2,cerca:4}};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V();
const M={};const mat=(c,o={})=>M[c+JSON.stringify(o)]||(M[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.7,...o}));

// ---------- sitios: suelo llano y libre junto a las casas ----------
export function sitios(w,G,r,n,radio,lejos,usados){const out=[];
  for(const p of G.pueblos){if(out.length>=n)break;if(p.mil)continue;
    for(let k=0;k<40;k++){const a=r()*6.283,d=p.R*(.25+r()*.6),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=w.h(x,z);
      if(y<AGUA+1||Math.abs(w.suelo(x,y+20,z)-y)>.08||!w.free(x,y+.05,z,radio,4))continue;
      if([[radio,0],[-radio,0],[0,radio],[0,-radio]].some(([u,v])=>Math.abs(w.h(x+u,z+v)-y)>.4))continue;
      if([...out,...usados].some(s=>Math.hypot(s.x-x,s.z-z)<lejos))continue;
      out.push({i:out.length,x,y,z,giro:r()*6.283});break;}}
  return out;}

// ---------- globo: cesta, quemador y una vela a rayas ----------
function globoModelo(b){const g=new THREE.Group(),sube=new THREE.Group();g.add(sube);
  const cols=['#d8412d','#f2c230','#e8e6e0','#2a8cff'],n=12,H=LOCO.globo.cuerda;
  for(let i=0;i<n;i++){const s=new THREE.Mesh(new THREE.SphereGeometry(4.6,4,14,i*Math.PI*2/n,Math.PI*2/n),mat(cols[i%4],{roughness:.8,side:THREE.DoubleSide}));s.scale.set(1,1.18,1);s.position.y=H+4.2;sube.add(s);}
  const boca=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.5,1.4,12,1,true),mat('#d8412d',{side:THREE.DoubleSide}));boca.position.y=H-.5;sube.add(boca);
  const cesta=new THREE.Mesh(new THREE.BoxGeometry(1.7,1,1.7),mat('#8a6136',{roughness:.95}));cesta.position.y=.5;sube.add(cesta);
  const borde=new THREE.Mesh(new THREE.BoxGeometry(1.8,.12,1.8),mat('#5a3d22'));borde.position.y=1.02;sube.add(borde);
  const llama=new THREE.Mesh(new THREE.ConeGeometry(.28,.9,8),new THREE.MeshBasicMaterial({color:'#ffb347',toneMapped:false,transparent:true,opacity:.85}));llama.position.y=2.4;sube.add(llama);
  const P=[];for(const[a,c]of[[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]])P.push(a,1,c,a*1.3,H-.4,c*1.3);
  sube.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(P,3)),new THREE.LineBasicMaterial({color:'#2b2b2b'})));
  // estaca y cuerda de amarre que se queda en el suelo
  const est=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.7,6),mat('#3a3f42'));est.position.set(1.6,.35,0);g.add(est);
  g.position.set(b.x,b.y,b.z);g.rotation.y=b.giro;g.userData={sube,llama};g.traverse(o=>{o.userData.keep=1;if(o.isMesh)o.castShadow=true;});return g;}
const cajaGlobo=b=>({x0:b.x-.85,x1:b.x+.85,z0:b.z-.85,z1:b.z+.85,y0:b.y-.3,y1:b.y+.25,m:'madera'});

// ---------- ruleta: máquina de feria con rueda de premios de distinto tamaño, bombillas y cartel ----------
// p: lo que pesa cada casilla (los premios gordos ocupan menos rueda); e: el texto corto que se ve en la rueda
export const PREMIOS_R=[{k:'arma',n:'¡Arma de caja fuerte!',e:'ARMA',c:'#e9b949',p:1.1},{k:'bidon',n:'¡Bidón explosivo! Corre',e:'BOOM',c:'#d8412d',p:.9},{k:'cura',n:'Botiquín y adrenalina',e:'CURA',c:'#3cc95a',p:1.1},
  {k:'pollo',n:'Un pollo. Síguelo',e:'POLLO',c:'#f4f1e8',p:.9},{k:'jackpot',n:'¡¡JACKPOT!! Caja fuerte y protección de nivel 3',e:'JACKPOT',c:'#ff3fb4',p:.45},{k:'granadas',n:'¡Lluvia de granadas!',e:'GRANADAS',c:'#ff8a2a',p:.9},
  {k:'raros',n:'Objetos raros',e:'RAROS',c:'#58d6ff',p:1.1},{k:'nada',n:'Nada · la casa gana',e:'NADA',c:'#5a6068',p:.8},{k:'tanque',n:'¡Un tanque para ti!',e:'TANQUE',c:'#7d8a52',p:.45},
  {k:'vuela',n:'¡Por los aires!',e:'¡VUELA!',c:'#9b6bff',p:.9},{k:'arbusto',n:'Disfraz de arbusto gratis',e:'ARBUSTO',c:'#2f7a3a',p:.9}];
const TOT_R=PREMIOS_R.reduce((s,q)=>s+q.p,0),CUM_R=PREMIOS_R.reduce((a,q)=>(a.push(a[a.length-1]+q.p/TOT_R),a),[0]);
// casilla que queda bajo la flecha con la rueda girada 'ang'
const casilla=ang=>{const u=((ang/(Math.PI*2))%1+1)%1;for(let i=0;i<PREMIOS_R.length;i++)if(u<CUM_R[i+1])return i;return PREMIOS_R.length-1;};
const sorteo=()=>{let x=Math.random();for(let i=0;i<PREMIOS_R.length;i++)if((x-=PREMIOS_R[i].p/TOT_R)<0)return i;return 0;};
function ruedaTextura(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),R=250;
  PREMIOS_R.forEach((q,i)=>{const a0=CUM_R[i]*Math.PI*2-Math.PI/2,a1=CUM_R[i+1]*Math.PI*2-Math.PI/2;x.beginPath();x.moveTo(256,256);x.arc(256,256,R,a0,a1);x.closePath();
    const gr=x.createRadialGradient(256,256,40,256,256,R);gr.addColorStop(0,q.c);gr.addColorStop(1,'#1b1328');x.fillStyle=q.c;x.fill();x.globalAlpha=.35;x.fillStyle=gr;x.fill();x.globalAlpha=1;
    x.strokeStyle='#e9b949';x.lineWidth=5;x.stroke();
    // en la mitad izquierda el texto se da la vuelta para que no salga cabeza abajo
    const m=(a0+a1)/2,iz=Math.cos(m)<0;x.save();x.translate(256,256);x.rotate(iz?m+Math.PI:m);x.font=`bold ${q.e.length>6?26:32}px sans-serif`;x.textAlign=iz?'left':'right';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='#1b1328';const tx=iz?-(R-18):R-18;x.strokeText(q.e,tx,0);x.fillStyle='#fff';x.fillText(q.e,tx,0);x.restore();});
  x.beginPath();x.arc(256,256,R,0,7);x.lineWidth=10;x.strokeStyle='#e9b949';x.stroke();
  x.fillStyle='#1b1328';x.beginPath();x.arc(256,256,46,0,7);x.fill();x.fillStyle='#e9b949';x.beginPath();x.arc(256,256,30,0,7);x.fill();x.fillStyle='#d8412d';x.beginPath();x.arc(256,256,12,0,7);x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
let TEX=null;
// cartel de arriba: se repinta solo cuando cambia el texto
function pintaCartel(r,arriba,abajo,col){const k=arriba+'|'+abajo+'|'+col;if(r.cartelK===k)return;r.cartelK=k;const c=r.cartel,x=c.getContext('2d');
  x.fillStyle='#1b1328';x.fillRect(0,0,512,160);x.strokeStyle='#e9b949';x.lineWidth=8;x.strokeRect(6,6,500,148);
  x.textAlign='center';x.textBaseline='middle';x.font='bold 54px sans-serif';x.lineWidth=8;x.strokeStyle='#000';x.strokeText(arriba,256,62);x.fillStyle=col;x.fillText(arriba,256,62);
  x.font='bold 34px sans-serif';x.fillStyle='#f4f1e8';x.fillText(abajo,256,122);r.m.userData.cartel.material.map.needsUpdate=true;}
function ruletaModelo(r){const g=new THREE.Group(),mo=mat('#4a2a6a',{roughness:.5,metalness:.2}),oro=mat('#e9b949',{metalness:.75,roughness:.28}),osc=mat('#1b1328',{roughness:.6});
  const pie=new THREE.Mesh(new THREE.BoxGeometry(2.2,.35,1.1),osc);pie.position.y=.17;g.add(pie);const fr=new THREE.Mesh(new THREE.BoxGeometry(2.24,.08,1.14),oro);fr.position.y=.36;g.add(fr);
  const mueble=new THREE.Mesh(new THREE.BoxGeometry(2,2.55,.9),mo);mueble.position.y=1.65;g.add(mueble);
  for(const s of[-1,1]){const c=new THREE.Mesh(new THREE.BoxGeometry(.1,2.6,.96),oro);c.position.set(s*1.02,1.65,0);g.add(c);}
  // cartel con bombillas alrededor
  r.cartel=document.createElement('canvas');r.cartel.width=512;r.cartel.height=160;const ct=new THREE.CanvasTexture(r.cartel);ct.colorSpace=THREE.SRGBColorSpace;
  const marco=new THREE.Mesh(new THREE.BoxGeometry(2.5,.95,.3),osc);marco.position.set(0,3.4,.05);g.add(marco);
  const cartel=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.72),new THREE.MeshBasicMaterial({map:ct,toneMapped:false}));cartel.position.set(0,3.4,.21);g.add(cartel);
  const luces=[];const bombilla=(x,y,z)=>{const l=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:'#ffe066',toneMapped:false}));l.position.set(x,y,z);g.add(l);luces.push(l);return l;};
  for(let i=0;i<10;i++){bombilla(-1.15+i*.255,3.9,.21);bombilla(-1.15+i*.255,2.9,.21);}
  // la rueda, su aro, los pivotes y el brillo de detrás
  const rueda=new THREE.Mesh(new THREE.CircleGeometry(.85,64),new THREE.MeshBasicMaterial({map:TEX||(TEX=ruedaTextura())}));rueda.position.set(0,1.75,.47);g.add(rueda);
  const aro=new THREE.Mesh(new THREE.TorusGeometry(.88,.07,10,48),oro);aro.position.copy(rueda.position);g.add(aro);
  const pivotes=new THREE.Group();pivotes.position.copy(rueda.position);pivotes.position.z+=.03;g.add(pivotes);
  for(let i=0;i<PREMIOS_R.length;i++){const a=Math.PI/2-CUM_R[i]*Math.PI*2,pv=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.08,6),oro);pv.rotation.x=Math.PI/2;pv.position.set(Math.cos(a)*.8,Math.sin(a)*.8,0);pivotes.add(pv);}
  const anillo=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2,l=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),new THREE.MeshBasicMaterial({color:'#ffe066',toneMapped:false}));l.position.set(Math.cos(a)*1.0,1.75+Math.sin(a)*1.0,.46);g.add(l);anillo.push(l);}
  const brillo=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#ffe066',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));brillo.scale.set(3.6,3.6,1);brillo.position.set(0,1.75,.5);g.add(brillo);
  // flecha que da golpecitos al pasar por los pivotes
  const flecha=new THREE.Group();flecha.position.set(0,2.72,.5);g.add(flecha);const fp=new THREE.Mesh(new THREE.ConeGeometry(.12,.3,3),mat('#d8412d',{emissive:'#d8412d',emissiveIntensity:.5}));fp.rotation.z=Math.PI;fp.position.y=-.1;flecha.add(fp);
  const fb=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),oro);flecha.add(fb);
  // palanca de un lado
  const palanca=new THREE.Group();palanca.position.set(1.12,1.6,0);g.add(palanca);const pal=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.9,8),oro);pal.position.y=.45;palanca.add(pal);
  const bola=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),mat('#d8412d',{metalness:.3,roughness:.3}));bola.position.y=.92;palanca.add(bola);const eje=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,.16,10),oro);eje.rotation.z=Math.PI/2;palanca.add(eje);
  g.position.set(r.x,r.y,r.z);g.rotation.y=r.giro;g.userData={rueda,pivotes,luces,anillo,brillo,flecha,palanca,cartel};g.traverse(o=>{o.userData.keep=1;if(o.isMesh)o.castShadow=true;});
  r.m=g;pintaCartel(r,'RULETA DEL LOCO','¡Gira gratis!','#ffe066');return g;}
const cajaRuleta=r=>({x0:r.x-1.15,x1:r.x+1.15,z0:r.z-1.15,z1:r.z+1.15,y0:r.y,y1:r.y+3.9,m:'metal'});
// delante de la rueda
const frente=(r,d)=>({x:r.x+Math.sin(r.giro)*d,z:r.z+Math.cos(r.giro)*d});

// ---------- arbusto que lleva puesto alguien ----------
function arbustoModelo(){const g=new THREE.Group();const m=[mat('#4f8f35',{roughness:.95}),mat('#3f7a2b',{roughness:.95}),mat('#6aa845',{roughness:.95})];
  for(const[x,y,z,r]of[[0,.7,0,.75],[.45,.5,.2,.5],[-.45,.55,-.15,.55],[.1,1.2,.1,.5],[-.2,.35,.45,.45],[.3,.4,-.45,.45]]){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),m[(x*10|0)&1?1:x>0?2:0]);b.position.set(x,y,z);b.scale.y=.85;g.add(b);}
  g.traverse(o=>{o.userData.keep=1;if(o.isMesh)o.castShadow=true;});return g;}

export const Locuras={
  start(g){const br=g.br,w=g.w,G=br.G;
    br.globos=sitios(w,G,dado(br.sem+83),(br.km===2?2:br.km===4?4:8),2.4,300,[]).map(b=>{b.m=globoModelo(b);w.scene.add(b.m);b.caja=cajaGlobo(b);w.pon(b.caja);b.alt=0;b.libre=0;return b;});
    br.ruletas=sitios(w,G,dado(br.sem+89),(br.km===2?1:br.km===4?2:4),1.8,500,br.globos).map(r=>{r.m=ruletaModelo(r);w.scene.add(r.m);r.caja=cajaRuleta(r);w.pon(r.caja);r.listo=0;r.gira=0;r.ang=0;return r;});
    br.pollos=[];br.arbustos=new Map();
    if(g.net)Object.assign(Co.rx,this.rx);},
  manda:g=>!g.net||net.host,
  // ---------- cada fotograma ----------
  paso(g,dt,live){const br=g.br,p=g.p;if(!br.globos)return;
    for(const b of br.globos){const u=b.m.userData;if(b.quien){b.alt=b.quien.pos.y-b.y-.25;}else if(b.alt>0)b.alt=Math.max(0,b.alt-dt*LOCO.globo.alto/LOCO.globo.vuelve);
      u.sube.position.y=b.alt;u.llama.visible=!!b.quien||b.alt>0;u.llama.scale.setScalar(.8+Math.random()*.4);}
    for(const r of br.ruletas)this.pintaRuleta(g,r,dt);
    for(let i=br.pollos.length;i--;)if(!this.pollo(g,br.pollos[i],dt))br.pollos.splice(i,1);
    // arbustos: quien lo lleva se ve como un arbusto (y no como una persona)
    for(const[e,a]of br.arbustos){if(!e.alive||br.t>a.fin||e.veh||e.fase){this.quitaArbusto(g,e);continue;}a.m.position.set(e.pos.x,e.pos.y,e.pos.z);a.m.rotation.y=e.yaw;
      const anda=Math.hypot(e.vel.x,e.vel.z);a.m.rotation.z=anda>1?Math.sin(g.t*14)*.08:0;if(e.ch)e.ch.root.scale.setScalar(.001);a.m.visible=!(e.player&&!g.third);
      e.arbusto=anda<LOCO.arbusto.quieto?br.t:0;}
    if(p.globo)this.enGlobo(g,dt,live);},
  // ---------- globos ----------
  globoCerca(g,p){for(const b of g.br.globos||[])if(!b.quien&&b.alt<.2&&br2(b,p)<1.6&&Math.abs(p.pos.y-b.y)<1.4)return b;return null;},
  subeGlobo(g,b,e,remoto){if(b.quien)return;b.quien=e;if(e.player){e.globo={b,t:0,v:0};e.vel.set(0,0,0);e.cura=null;e.pos.set(b.x,b.y+.3,b.z);g.ui.toast('¡Arriba! Espacio o F para saltar en paracaídas');}
    v0.set(b.x,b.y+2,b.z);sfx.whiz(v0);if(g.net&&!remoto)net.manda({t:'bgl',i:b.i,u:e.ni});},
  enGlobo(g,dt,live){const p=g.p,c=p.globo,b=c.b;c.t+=dt;c.v=Math.min(LOCO.globo.sube,c.v+dt*4);
    if(live)p.pos.y+=c.v*dt;p.pos.x=b.x;p.pos.z=b.z;p.vel.set(0,0,0);p.ground=false;
    if(!c.son)c.son=bucle('viento');c.son.set(.25,.6,null);
    if(p.pos.y-b.y>=LOCO.globo.alto||!p.alive)this.saltaGlobo(g);},
  saltaGlobo(g){const p=g.p,c=p.globo;if(!c)return;c.son?.stop();p.globo=null;c.b.quien=null;if(!p.alive)return;
    const f=v0.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw));p.pos.addScaledVector(f,2);p.fase='caida';p.caidaT=2;p.vel.set(f.x*8,-2,f.z*8);p.dir=p.dir||{x:0,z:0};
    if(p.ch){p.ch.root.visible=true;p.ch.root.rotation.order='YXZ';}sfx.whiz(null);g.ui.toast('Pulsa F para abrir el paracaídas');if(g.net)net.manda({t:'bgl',i:c.b.i,u:-1});},
  // ---------- ruleta ----------
  // rueda, flecha, palanca, bombillas, brillo y cartel
  pintaRuleta(g,r,dt){const br=g.br,u=r.m.userData,t=g.t,E=LOCO.ruleta;
    if(r.gira>0){r.gira-=dt;const k=clamp(r.gira/E.gira,0,1);r.ang=r.fin+k*k*k*Math.PI*10;if(r.gira<=0){r.gira=0;r.ang=r.fin;r.brilloT=2.5;r.verT=br.t+4;this.premio(g,r);}}
    const ci=casilla(r.ang);if(ci!==r.ci){if(r.ci!=null&&r.gira>0){r.golpe=1;v0.set(r.x,r.y+2.7,r.z);sfx.click(1100+(ci%3)*160,.3,v0);}r.ci=ci;}
    r.golpe=Math.max(0,(r.golpe||0)-dt*7);u.flecha.rotation.z=r.golpe*.45;u.rueda.rotation.z=u.pivotes.rotation.z=r.ang;
    if(r.palT>0)r.palT-=dt;u.palanca.rotation.x=r.palT>0?Math.sin(clamp(1-r.palT/.6,0,1)*Math.PI)*1.1:0;
    const listo=br.t>=r.listo,falta=Math.max(0,r.listo-br.t),N=u.anillo.length;
    if(r.gira>0){u.anillo.forEach((l,i)=>l.visible=((t*22|0)+i)%3!==0);u.luces.forEach((l,i)=>l.visible=((t*14|0)+i)%2===0);}
    else if(!listo){const k=1-falta/E.espera;u.anillo.forEach((l,i)=>l.visible=i/N<k);u.luces.forEach((l,i)=>l.visible=i%4===((t*3|0)%4));}
    else{u.anillo.forEach((l,i)=>l.visible=((t*6|0)+i)%6<3);u.luces.forEach((l,i)=>l.visible=((t*4|0)+i)%2===0);}
    const P=PREMIOS_R[r.res|0];if(r.brilloT>0){r.brilloT-=dt;u.brillo.material.color.set(P.c);u.brillo.material.opacity=.9*Math.min(1,r.brilloT)*(.65+.35*Math.sin(t*18));}else{u.brillo.material.color.set('#ffe066');u.brillo.material.opacity=listo?.12+.08*Math.sin(t*3):0;}
    // el cartel solo se mira si estás cerca
    if(Math.hypot(g.cam.position.x-r.x,g.cam.position.z-r.z)>90)return;
    if(r.gira>0)pintaCartel(r,'¡GIRANDO!','suerte...','#ffe066');
    else if(r.verT>br.t)pintaCartel(r,P.e,P.k==='nada'?'la casa gana':'¡premio!',P.c);
    else if(!listo)pintaCartel(r,'RECARGANDO',Math.ceil(falta)+' s','#ff8a2a');
    else pintaCartel(r,'RULETA DEL LOCO','¡Gira gratis!','#ffe066');},
  // confeti de colores que sale de arriba de la máquina (más en el jackpot)
  confeti(g,r,n){const o=V(r.x,r.y+3.9,r.z),C=[[1,.3,.3],[1,.85,.2],[.3,.8,1],[.5,1,.4],[1,.4,.9]];for(let k=0;k<40*n;k++){const q=C[k%5];g.fx.spark.add(o.x+rand(-.8,.8),o.y,o.z+rand(-.8,.8),rand(-4,4),rand(5,11)*(n>1?1.4:1),rand(-4,4),q[0]*3,q[1]*3,q[2]*3,1,.09,rand(1,2));}
    if(n>1){v0.copy(o);sfx.boom(v0);for(let i=0;i<4;i++)setTimeout(()=>{const a=V(r.x+rand(-12,12),r.y+rand(18,28),r.z+rand(-12,12));sfx.click(2000,.6,a);for(let k=0;k<50;k++){const q=C[(k+i)%5],d=V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize().multiplyScalar(rand(6,10));g.fx.spark.add(a.x,a.y,a.z,d.x,d.y,d.z,q[0]*4,q[1]*4,q[2]*4,1,.14,rand(.8,1.4));}},350+i*380);}},
  ruletaCerca(g,p){for(const r of g.br.ruletas||[]){const f=frente(r,1.3);if(Math.hypot(f.x-p.pos.x,f.z-p.pos.z)<1.5&&Math.abs(p.pos.y-r.y)<1.4)return r;}return null;},
  gira(g,r,res,quien,remoto){const br=g.br;if(r.gira>0||br.t<r.listo&&!remoto)return false;
    if(res==null)res=sorteo();r.res=res;r.quien=quien;r.gira=LOCO.ruleta.gira;r.listo=br.t+LOCO.ruleta.gira+LOCO.ruleta.espera;r.palT=.6;
    // acaba con el premio bajo la flecha (arriba), en un punto al azar de su casilla
    const a=CUM_R[res],b=CUM_R[res+1];r.fin=((a+b)/2+rand(-.35,.35)*(b-a))*Math.PI*2;r.ang=r.fin+Math.PI*10;
    v0.set(r.x,r.y+1.5,r.z);sfx.click(300,1,v0);if(quien===g.p)sfx.charge();
    if(g.net&&!remoto)net.manda({t:'brl',i:r.i,r:res,u:quien?.ni});return true;},
  // el premio lo da quien giró; al otro le llegan las cosas por sus avisos de siempre (cajas, granadas)
  premio(g,r){const br=g.br,p=g.p,P=PREMIOS_R[r.res],mio=r.quien===p,f=frente(r,2.2),y=g.w.suelo(f.x,r.y+2,f.z);v0.set(r.x,r.y+1.5,r.z);
    if(mio||Math.hypot(p.pos.x-r.x,p.pos.z-r.z)<60)g.ui.toast((mio?'Ruleta del Loco · ':'')+P.n);sfx.beep(P.k!=='nada'&&P.k!=='bidon');
    if(P.k==='pollo')br.pollos.push(this.nuevoPollo(g,f.x,y,f.z,mio));
    if(!['nada','bidon','granadas'].includes(P.k))this.confeti(g,r,P.k==='jackpot'?3:1);
    if(P.k==='jackpot'&&!mio&&Math.hypot(p.pos.x-r.x,p.pos.z-r.z)<300)g.ui.toast('¡Alguien ha sacado el JACKPOT en la ruleta del Loco!');
    // el tanque lo pone quien manda (y se lo cuenta al otro)
    if(P.k==='tanque'&&this.manda(g))for(const d of[7,9,11,5]){const q=frente(r,d);if(g.w.free(q.x,g.w.h(q.x,q.z)+.3,q.z,2.2,2.4)){blindado(g,q.x,q.z);break;}}
    if(!mio)return;
    if(P.k==='arma')g.brCajaFija?.({x:f.x,y,z:f.z},cajaFuerte(Math.random),'Caja fuerte',null,true);
    else if(P.k==='raros')g.brCajaFija?.({x:f.x,y,z:f.z},[0,1,2].map(()=>({k:pick(RAROS),n:1})),'Ruleta',null);
    else if(P.k==='cura')g.brCajaFija?.({x:f.x,y,z:f.z},[{k:'kit',n:1},{k:'adrenalina',n:1}],'Ruleta',null);
    else if(P.k==='jackpot')g.brCajaFija?.({x:f.x,y,z:f.z},[...cajaFuerte(Math.random),{k:'casco',lv:3,dur:230},{k:'chaleco',lv:3,dur:250},{k:'kit',n:1},{k:'adrenalina',n:1}],'¡Jackpot!',null,true);
    else if(P.k==='arbusto')this.ponArbusto(g,p,LOCO.arbusto.dura);
    else if(P.k==='bidon'){const m=new THREE.Group(),b=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.9,14),mat('#c0392b',{metalness:.4,roughness:.5}));b.position.y=.45;m.add(b);const t=new THREE.Mesh(new THREE.BoxGeometry(.5,.08,.66),mat('#f2c230'));t.position.y=.6;m.add(t);
      g.w.scene.add(m);g.lanza({m,p:V(f.x,y+.5,f.z),v:V(0,0,0),by:p,t:3,s:{dmg:190,rad:7.5,name:'Ruleta del Loco'}});}
    else if(P.k==='granadas')for(let i=0;i<6;i++){const a=i/6*6.283+rand(-.3,.3),m=fragModel(),o=V(r.x+Math.sin(r.giro)*.6,r.y+2.7,r.z+Math.cos(r.giro)*.6);m.position.copy(o);g.w.scene.add(m);
      g.lanza({m,p:o,v:V(Math.cos(a)*rand(4,8),rand(6,9),Math.sin(a)*rand(4,8)),by:p,t:rand(2.2,3.2),s:{dmg:150,name:'Ruleta del Loco'}});}
    else if(P.k==='vuela'){estallaMuelle(g,V(p.pos.x,p.pos.y,p.pos.z));p.vel.y=Math.max(p.vel.y,26);p.ground=false;p.amortigua=g.t+9;if(g.net)net.manda({t:'bmu',x:p.pos.x,y:p.pos.y,z:p.pos.z});}},
  // un pollo que corretea, cacarea y al rato pone un huevo (adrenalina) para quien giró
  nuevoPollo(g,x,y,z,mio){const m=new THREE.Group(),bl=mat('#f4f1e8'),ro=mat('#d8412d'),am=mat('#f2b21b');const c=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),bl);c.scale.set(1,.9,1.25);c.position.y=.32;m.add(c);
    const h=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),bl);h.position.set(0,.55,.2);m.add(h);const cr=new THREE.Mesh(new THREE.BoxGeometry(.04,.08,.1),ro);cr.position.set(0,.68,.2);m.add(cr);const pi=new THREE.Mesh(new THREE.ConeGeometry(.04,.1,6),am);pi.rotation.x=Math.PI/2;pi.position.set(0,.55,.34);m.add(pi);
    for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,.18,4),am);l.position.set(s*.08,.09,0);m.add(l);}
    m.position.set(x,y,z);g.w.scene.add(m);return{m,x,y,z,a:rand(6.283),t:0,cambia:0,mio,huevo:rand(12,18)};},
  pollo(g,o,dt){o.t+=dt;if((o.cambia-=dt)<=0){o.cambia=rand(.4,1.4);o.a+=rand(-2,2);if(Math.random()<.35){v0.set(o.x,o.y+.4,o.z);sfx.click(rand(1400,2200),.6,v0);}}
    const nx=o.x+Math.sin(o.a)*3.2*dt,nz=o.z+Math.cos(o.a)*3.2*dt,ny=g.w.suelo(nx,o.y+1,nz);if(Math.abs(ny-o.y)<.6&&g.w.free(nx,ny+.1,nz,.2,.5)){o.x=nx;o.z=nz;o.y=ny;}else o.a+=Math.PI*.7;
    o.m.position.set(o.x,o.y+Math.abs(Math.sin(o.t*14))*.05,o.z);o.m.rotation.y=o.a;
    if(o.t>=o.huevo){if(o.mio)g.brCajaFija?.({x:o.x,y:o.y,z:o.z},[{k:'adrenalina',n:1},{k:'bebida',n:2}],'Huevo',null);for(let k=0;k<8;k++)g.fx.smoke.add(o.x,o.y+.3,o.z,rand(-1,1),rand(.5,1.5),rand(-1,1),1,1,1,.6,.5,.8,0,.5);o.m.removeFromParent();return false;}
    return true;},
  // ---------- disfraz de arbusto ----------
  ponArbusto(g,e,dura,remoto){const br=g.br;let a=br.arbustos.get(e);if(!a){a={m:arbustoModelo()};g.w.scene.add(a.m);br.arbustos.set(e,a);}a.fin=br.t+dura;
    v0.set(e.pos.x,e.pos.y+1,e.pos.z);sfx.click(500,.8,v0);for(let k=0;k<10;k++)g.fx.trozo(1,[e.pos.x,e.pos.y+.8,e.pos.z],[rand(-2,2),rand(1,3),rand(-2,2)],rand(.04,.08),.8,'#4f8f35',e.pos.y);
    if(e.player)g.ui.toast('Eres un arbusto durante 60 s · quieto no te ven; si te mueves, se nota');if(g.net&&!remoto)net.manda({t:'bab',u:e.ni,d:dura});},
  quitaArbusto(g,e){const a=g.br.arbustos.get(e);if(!a)return;a.m.removeFromParent();g.br.arbustos.delete(e);e.arbusto=0;if(e.ch)e.ch.root.scale.setScalar(1);if(e.player&&e.alive)g.ui.toast('Ya no eres un arbusto');},
  // ¿los bots lo ven? (brbots.js) quieto y con el disfraz, solo muy de cerca
  oculto(g,o,d){return o.arbusto&&g.br.t-o.arbusto<.3&&d>LOCO.arbusto.cerca;},
  // ---------- F: subir al globo o girar la ruleta ----------
  tecla(g,p){const b=this.globoCerca(g,p);if(b){this.subeGlobo(g,b,p);return true;}
    const r=this.ruletaCerca(g,p);if(r){if(r.gira>0)return true;if(g.br.t<r.listo){g.ui.toast('La ruleta se está recargando · '+Math.ceil(r.listo-g.br.t)+' s');return true;}this.gira(g,r,null,p);return true;}
    return false;},
  aviso(g,p){if(p.globo)return'<kbd>Espacio</kbd>Saltar en paracaídas';const b=this.globoCerca(g,p);if(b)return'<kbd>F</kbd>Subir en globo · te deja a 160 m';
    const r=this.ruletaCerca(g,p);if(r)return r.gira>0?'':g.br.t<r.listo?`Ruleta del Loco · lista en ${Math.ceil(r.listo-g.br.t)} s`:'<kbd>F</kbd>Girar la ruleta del Loco';return null;},
  // ---------- mapa ----------
  mapa(g,x,P,lw){const br=g.br,ev=br.ev;
    if(ev?.lluvia){const[a,c]=P(ev.lluvia.x,ev.lluvia.z),s=Math.abs(P(ev.lluvia.x+100,ev.lluvia.z)[0]-a)/100;x.save();x.fillStyle='#ff7a2a33';x.strokeStyle='#ff7a2a';x.lineWidth=lw;x.setLineDash([4,4]);x.beginPath();x.arc(a,c,170*s,0,7);x.fill();x.stroke();x.restore();}
    for(const q of ev?.cristales||[]){const[a,c]=P(q.x,q.z);x.save();x.fillStyle='#b48bff';x.strokeStyle='#2a1a4a';x.lineWidth=1;x.beginPath();x.moveTo(a,c-5);x.lineTo(a+3.5,c);x.lineTo(a,c+5);x.lineTo(a-3.5,c);x.closePath();x.fill();x.stroke();x.restore();}
    for(const v of br.veh){if(!v.T.tanque||v.roto)continue;const[a,c]=P(v.pos.x,v.pos.z),q=lw>1.5?8:5.5;x.save();x.translate(a,c);x.rotate(-v.yaw+Math.PI);x.fillStyle='#5a6142';x.strokeStyle='#e8e6c0';x.lineWidth=1.4;x.fillRect(-q*.7,-q,q*1.4,q*2);x.strokeRect(-q*.7,-q,q*1.4,q*2);x.beginPath();x.arc(0,q*.1,q*.45,0,7);x.stroke();x.beginPath();x.moveTo(0,q*.1);x.lineTo(0,-q*1.6);x.stroke();x.restore();}
    for(const b of br.globos||[]){const[a,c]=P(b.x,b.z),r=lw>1.5?7:5;x.save();x.fillStyle='#d8412d';x.strokeStyle='#fff';x.lineWidth=1.3;x.beginPath();x.arc(a,c-r*.3,r,0,7);x.fill();x.stroke();x.fillStyle='#8a6136';x.fillRect(a-r*.35,c+r*.75,r*.7,r*.5);x.restore();}
    for(const r of br.ruletas||[]){const[a,c]=P(r.x,r.z),q=lw>1.5?7:5;x.save();x.fillStyle='#4a2a6a';x.strokeStyle='#e9b949';x.lineWidth=1.6;x.beginPath();x.arc(a,c,q,0,7);x.fill();x.stroke();x.beginPath();for(let i=0;i<4;i++){const t=i*Math.PI/4;x.moveTo(a+Math.cos(t)*q,c+Math.sin(t)*q);x.lineTo(a-Math.cos(t)*q,c-Math.sin(t)*q);}x.stroke();x.restore();}},
  // ---------- red: mensajes propios ----------
  rx:{
    bgl(g,R,m){const b=g.br?.globos?.[m.i|0];if(!b)return;if(m.u<0){b.quien=null;return;}const e=de(g,m.u)||R;if(!b.quien&&!e.player)Locuras.subeGlobo(g,b,e,true);},
    brl(g,R,m){const r=g.br?.ruletas?.[m.i|0];if(r&&Number.isInteger(m.r)&&m.r>=0&&m.r<PREMIOS_R.length)Locuras.gira(g,r,m.r,de(g,m.u)||R,true);},
    bab(g,R,m){const e=de(g,m.u)||R;if(g.br&&e&&Number.isFinite(m.d))Locuras.ponArbusto(g,e,clamp(m.d,1,90),true);}
  },
  limpia(g){const br=g.br;if(!br)return;const p=g.p;if(p.globo){p.globo.son?.stop();p.globo=null;}
    for(const b of br.globos||[]){b.m.removeFromParent();g.w.quita(b.caja);}for(const r of br.ruletas||[]){r.m.removeFromParent();g.w.quita(r.caja);}
    for(const o of br.pollos||[])o.m.removeFromParent();for(const e of[...(br.arbustos?.keys()||[])])this.quitaArbusto(g,e);}
};
const br2=(b,p)=>Math.hypot(b.x-p.pos.x,b.z-p.pos.z);
