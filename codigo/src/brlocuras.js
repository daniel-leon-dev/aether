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

export const LOCO={globo:{alto:160,sube:14,vuelve:25,cuerda:9},ruleta:{gira:3.2,espera:45},arbusto:{dura:60,quieto:1.2,cerca:4}};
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

// ---------- ruleta: mueble morado con rueda de ocho premios y bombillas ----------
export const PREMIOS_R=[{k:'arma',n:'¡Arma de caja fuerte!',c:'#e9b949'},{k:'bidon',n:'¡Bidón explosivo! Corre',c:'#d8412d'},{k:'pollo',n:'Un pollo. Síguelo',c:'#f4f1e8'},{k:'granadas',n:'¡Lluvia de granadas!',c:'#ff8a2a'},
  {k:'raros',n:'Objetos raros',c:'#58d6ff'},{k:'nada',n:'Nada · la casa gana',c:'#5a6068'},{k:'vuela',n:'¡Por los aires!',c:'#9b6bff'},{k:'cura',n:'Botiquín y adrenalina',c:'#3cff6a'}];
function ruedaTextura(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),n=PREMIOS_R.length;
  for(let i=0;i<n;i++){x.beginPath();x.moveTo(128,128);x.arc(128,128,124,i/n*Math.PI*2-Math.PI/2,(i+1)/n*Math.PI*2-Math.PI/2);x.closePath();x.fillStyle=PREMIOS_R[i].c;x.fill();x.strokeStyle='#1b1328';x.lineWidth=4;x.stroke();}
  x.fillStyle='#1b1328';x.beginPath();x.arc(128,128,20,0,7);x.fill();x.fillStyle='#e9b949';x.beginPath();x.arc(128,128,12,0,7);x.fill();
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
let TEX=null;
function ruletaModelo(r){const g=new THREE.Group(),mo=mat('#4a2a6a',{roughness:.5,metalness:.2}),oro=mat('#e9b949',{metalness:.7,roughness:.3});
  const mueble=new THREE.Mesh(new THREE.BoxGeometry(1.6,2.4,.8),mo);mueble.position.y=1.2;g.add(mueble);
  const tapa=new THREE.Mesh(new THREE.BoxGeometry(1.7,.18,.9),oro);tapa.position.y=2.49;g.add(tapa);
  const rueda=new THREE.Mesh(new THREE.CircleGeometry(.68,40),new THREE.MeshBasicMaterial({map:TEX||(TEX=ruedaTextura())}));rueda.position.set(0,1.55,.41);g.add(rueda);
  const aro=new THREE.Mesh(new THREE.TorusGeometry(.7,.05,8,40),oro);aro.position.copy(rueda.position);g.add(aro);
  const flecha=new THREE.Mesh(new THREE.ConeGeometry(.09,.22,3),mat('#ffffff',{emissive:'#ffffff',emissiveIntensity:.6}));flecha.rotation.z=Math.PI;flecha.position.set(0,2.3,.43);g.add(flecha);
  // palanca de un lado y bombillas arriba
  const pal=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.8,8),oro);pal.position.set(.95,1.5,0);g.add(pal);const bola=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),mat('#d8412d'));bola.position.set(.95,1.95,0);g.add(bola);
  const luces=[];for(let i=0;i<7;i++){const l=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:'#ffe066',toneMapped:false}));l.position.set(-.72+i*.24,2.66,.3);g.add(l);luces.push(l);}
  const cartel=new THREE.Mesh(new THREE.BoxGeometry(1.2,.24,.06),mat('#d8412d',{emissive:'#d8412d',emissiveIntensity:.5}));cartel.position.set(0,.55,.42);g.add(cartel);
  g.position.set(r.x,r.y,r.z);g.rotation.y=r.giro;g.userData={rueda,luces};g.traverse(o=>{o.userData.keep=1;if(o.isMesh)o.castShadow=true;});return g;}
const cajaRuleta=r=>({x0:r.x-.85,x1:r.x+.85,z0:r.z-.85,z1:r.z+.85,y0:r.y,y1:r.y+2.6,m:'metal'});
// delante de la rueda
const frente=(r,d)=>({x:r.x+Math.sin(r.giro)*d,z:r.z+Math.cos(r.giro)*d});

// ---------- arbusto que lleva puesto alguien ----------
function arbustoModelo(){const g=new THREE.Group();const m=[mat('#4f8f35',{roughness:.95}),mat('#3f7a2b',{roughness:.95}),mat('#6aa845',{roughness:.95})];
  for(const[x,y,z,r]of[[0,.7,0,.75],[.45,.5,.2,.5],[-.45,.55,-.15,.55],[.1,1.2,.1,.5],[-.2,.35,.45,.45],[.3,.4,-.45,.45]]){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),m[(x*10|0)&1?1:x>0?2:0]);b.position.set(x,y,z);b.scale.y=.85;g.add(b);}
  g.traverse(o=>{o.userData.keep=1;if(o.isMesh)o.castShadow=true;});return g;}

export const Locuras={
  start(g){const br=g.br,w=g.w,G=br.G;
    br.globos=sitios(w,G,dado(br.sem+83),br.km===4?4:8,2.4,300,[]).map(b=>{b.m=globoModelo(b);w.scene.add(b.m);b.caja=cajaGlobo(b);w.pon(b.caja);b.alt=0;b.libre=0;return b;});
    br.ruletas=sitios(w,G,dado(br.sem+89),br.km===4?2:4,1.8,500,br.globos).map(r=>{r.m=ruletaModelo(r);w.scene.add(r.m);r.caja=cajaRuleta(r);w.pon(r.caja);r.listo=0;r.gira=0;r.ang=0;return r;});
    br.pollos=[];br.arbustos=new Map();
    if(g.net)Object.assign(Co.rx,this.rx);},
  manda:g=>!g.net||net.host,
  // ---------- cada fotograma ----------
  paso(g,dt,live){const br=g.br,p=g.p;if(!br.globos)return;
    for(const b of br.globos){const u=b.m.userData;if(b.quien){b.alt=b.quien.pos.y-b.y-.25;}else if(b.alt>0)b.alt=Math.max(0,b.alt-dt*LOCO.globo.alto/LOCO.globo.vuelve);
      u.sube.position.y=b.alt;u.llama.visible=!!b.quien||b.alt>0;u.llama.scale.setScalar(.8+Math.random()*.4);}
    for(const r of br.ruletas){const u=r.m.userData;if(r.gira>0){r.gira-=dt;const k=clamp(r.gira/LOCO.ruleta.gira,0,1);r.ang=r.fin+k*k*Math.PI*8;if(r.gira<=0){r.ang=r.fin;this.premio(g,r);}}
      u.rueda.rotation.z=r.ang;const t=g.t;u.luces.forEach((l,i)=>l.visible=r.gira>0?((t*12|0)+i)%2===0:(br.t<r.listo?i%3===0:((t*2|0)+i)%2===0));}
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
  ruletaCerca(g,p){for(const r of g.br.ruletas||[]){const f=frente(r,1.3);if(Math.hypot(f.x-p.pos.x,f.z-p.pos.z)<1.5&&Math.abs(p.pos.y-r.y)<1.4)return r;}return null;},
  gira(g,r,res,quien,remoto){const br=g.br;if(r.gira>0||br.t<r.listo&&!remoto)return false;
    if(res==null)res=Math.random()*PREMIOS_R.length|0;r.res=res;r.quien=quien;r.gira=LOCO.ruleta.gira;r.listo=br.t+LOCO.ruleta.espera;
    // acaba con el premio bajo la flecha (arriba)
    const n=PREMIOS_R.length;r.fin=((res+.5)/n)*Math.PI*2+rand(-.3,.3)*Math.PI*2/n;r.ang=r.fin+Math.PI*8;
    v0.set(r.x,r.y+1.5,r.z);sfx.click(300,1,v0);if(quien===g.p)sfx.charge();
    if(g.net&&!remoto)net.manda({t:'brl',i:r.i,r:res,u:quien?.ni});return true;},
  // el premio lo da quien giró; al otro le llegan las cosas por sus avisos de siempre (cajas, granadas)
  premio(g,r){const br=g.br,p=g.p,P=PREMIOS_R[r.res],mio=r.quien===p,f=frente(r,2.2),y=g.w.suelo(f.x,r.y+2,f.z);v0.set(r.x,r.y+1.5,r.z);
    if(mio||Math.hypot(p.pos.x-r.x,p.pos.z-r.z)<60)g.ui.toast((mio?'Ruleta del Loco · ':'')+P.n);sfx.beep(P.k!=='nada'&&P.k!=='bidon');
    if(P.k==='pollo')br.pollos.push(this.nuevoPollo(g,f.x,y,f.z,mio));
    if(!mio)return;
    if(P.k==='arma')g.brCajaFija?.({x:f.x,y,z:f.z},cajaFuerte(Math.random),'Caja fuerte',null,true);
    else if(P.k==='raros')g.brCajaFija?.({x:f.x,y,z:f.z},[0,1,2].map(()=>({k:pick(RAROS),n:1})),'Ruleta',null);
    else if(P.k==='cura')g.brCajaFija?.({x:f.x,y,z:f.z},[{k:'kit',n:1},{k:'adrenalina',n:1}],'Ruleta',null);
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
