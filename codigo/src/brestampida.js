// Evento de la Batalla real: la estampida.
// - Una manada de toros baja a la carrera por una carretera de la zona.
// - A quien pillen delante lo revuelcan (daño y un buen empujón); a los coches los apartan a cornadas.
// - Con F junto a un toro te subes encima: vas con la manada y puedes disparar. Espacio para saltar.
// - El tramo de carretera, el sentido y la semilla los elige el anfitrión ('bev'); los toros van con el reloj de la partida,
//   así que corren igual en los dos ordenadores. Cada uno se hace el daño a sí mismo y a sus bots; los coches, el anfitrión.
import {THREE,clamp,lerp,rand} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {AGUA} from './isla.js';
import {Red} from './brred.js';

export const ESTAMPIDA={n:14,vel:13,largo:440,antes:190,ancho:3.6,cola:30,dano:35,coche:260,monta:2.6,lomo:1.55};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V();

// ---------- la carretera, cada 2 m ----------
function camino(G,ci){const c=G.carreteras?.[ci];if(!c?.P||c.P.length<2)return null;const X=[],Z=[];let resto=0;
  for(let k=1;k<c.P.length;k++){const[a,b]=c.P[k-1],[d,e]=c.P[k],l=Math.hypot(d-a,e-b);let t=resto;for(;t<l;t+=2){X.push(lerp(a,d,t/l));Z.push(lerp(b,e,t/l));}resto=t-l;}
  return X.length>10?{X,Z,L:(X.length-1)*2}:null;}
function punto(R,s,o){const f=clamp(s/2,0,R.X.length-1.001),i=f|0,t=f-i;o.x=lerp(R.X[i],R.X[i+1],t);o.z=lerp(R.Z[i],R.Z[i+1],t);return o;}
function rumbo(R,s){const a=punto(R,s-2,{}),b=punto(R,s+2,{});return Math.atan2(b.x-a.x,b.z-a.z);}

// ---------- el toro ----------
const MT={};
const mat=(k,c,o)=>MT[k]||(MT[k]=new THREE.MeshStandardMaterial({color:c,roughness:.8,metalness:0,...o}));
const GEO={};
const geo=(k,f)=>GEO[k]||(GEO[k]=f());
function toroModelo(r){const g=new THREE.Group(),piel=r()<.75?mat('n','#1d1714'):mat('m','#4a2c1c'),cuerno=mat('c','#e8dcc0',{roughness:.5}),hocico=mat('h','#5b4a42');
  const cuerpo=new THREE.Mesh(geo('cu',()=>new THREE.CapsuleGeometry(.52,1.35,6,12)),piel);cuerpo.rotation.x=Math.PI/2;cuerpo.position.y=1.15;cuerpo.castShadow=true;g.add(cuerpo);
  const morrillo=new THREE.Mesh(geo('mo',()=>new THREE.SphereGeometry(.62,14,10)),piel);morrillo.scale.set(.95,1,1.1);morrillo.position.set(0,1.42,.55);g.add(morrillo);
  const cab=new THREE.Group();cab.position.set(0,1.25,1.15);g.add(cab);
  const cr=new THREE.Mesh(geo('ca',()=>new THREE.BoxGeometry(.48,.5,.62)),piel);cr.position.set(0,0,.22);cr.rotation.x=.5;cab.add(cr);
  const ho=new THREE.Mesh(geo('ho',()=>new THREE.BoxGeometry(.4,.3,.28)),hocico);ho.position.set(0,-.24,.5);ho.rotation.x=.5;cab.add(ho);
  for(const s of[-1,1]){const c=new THREE.Mesh(geo('cn',()=>{const q=new THREE.ConeGeometry(.08,.62,8);q.translate(0,.31,0);return q;}),cuerno);c.position.set(s*.22,.2,.12);c.rotation.set(-.35,0,-s*1.05);cab.add(c);
    const p=new THREE.Mesh(geo('pu',()=>{const q=new THREE.ConeGeometry(.05,.3,6);q.translate(0,.15,0);return q;}),cuerno);p.position.set(s*.68,.42,.02);p.rotation.set(-.3,0,s*.35);cab.add(p);
    const o=new THREE.Mesh(geo('oj',()=>new THREE.SphereGeometry(.05,8,6)),mat('o','#b01e12',{emissive:'#801008',emissiveIntensity:1.2}));o.position.set(s*.2,.05,.48);cab.add(o);}
  const patas=[];for(const[x,z]of[[-.28,.72],[.28,.72],[-.28,-.72],[.28,-.72]]){const q=new THREE.Group();q.position.set(x,1.02,z);const m=new THREE.Mesh(geo('pa',()=>{const b=new THREE.BoxGeometry(.18,.98,.2);b.translate(0,-.49,0);return b;}),piel);q.add(m);
    const pe=new THREE.Mesh(geo('pe',()=>new THREE.BoxGeometry(.2,.12,.24)),mat('pz','#2a2420'));pe.position.y=-.96;q.add(pe);g.add(q);patas.push(q);}
  const rabo=new THREE.Mesh(geo('ra',()=>{const q=new THREE.CylinderGeometry(.03,.04,.8,6);q.translate(0,-.4,0);return q;}),piel);rabo.position.set(0,1.45,-1.15);rabo.rotation.x=-.5;g.add(rabo);
  g.userData={patas,cab,rabo,cuerpo};g.traverse(o=>{o.userData.keep=1;});return g;}

export const Estampida={
  // quien manda: el trozo de carretera más metido en la zona (sin puentes), y un sentido al azar
  elige(g,m){const G=g.br.G,w=g.w;let mejor=null,bd=Infinity;
    (G.carreteras||[]).forEach((c,ci)=>{if(!c.P||c.P.length<2||(G.puentes||[]).some(b=>b.c===c))return;const R=camino(G,ci);if(!R||R.L<ESTAMPIDA.largo*.6)return;
      for(let i=0;i<R.X.length;i+=5){const d=Math.hypot(R.X[i]-m.x,R.Z[i]-m.z);if(d<bd&&d<m.r*.85&&w.h(R.X[i],R.Z[i])>AGUA+.5){bd=d;mejor={c:ci,s:i*2,L:R.L};}}});
    if(!mejor)return null;const dir=Math.random()<.5?1:-1;
    let s0=mejor.s-dir*ESTAMPIDA.antes;s0=clamp(s0,0,mejor.L);const largo=Math.min(ESTAMPIDA.largo,dir>0?mejor.L-s0:s0);if(largo<120)return null;
    return{c:mejor.c,s0:Math.round(s0),dir,l:Math.round(largo)};},
  empieza(g,d){const br=g.br;this.limpia(g);const R=camino(br.G,d.c|0);if(!R||![d.s0,d.l].every(Number.isFinite))return;
    const r=dado(d.s|0),dir=d.dir<0?-1:1,T=[];
    for(let i=0;i<ESTAMPIDA.n;i++){const m=toroModelo(r);m.visible=false;g.w.scene.add(m);T.push({i,m,lat:(r()-.5)*ESTAMPIDA.ancho*2,atras:r()*ESTAMPIDA.cola,v:ESTAMPIDA.vel*(.94+r()*.12),fase:r()*6.283,ola:r()*6.283,pos:V(),yaw:0,vivo:false});}
    br.toros={R,s0:d.s0,dir,l:d.l,t0:Number.isFinite(d.t0)?d.t0:br.t,T,bramaT:1,cascoT:0,polvoT:0,acabado:false};
    this.coloca(g,br.toros,0);
    const p=g.p,q=br.toros.T[0].pos,cerca=Math.hypot(p.pos.x-q.x,p.pos.z-q.z)<350;
    g.ui.toast(cerca?'¡Estampida! Una manada de toros viene por la carretera · F para montarte en uno':'Estampida de toros en la zona · F junto a uno para montarte (mira el mapa)');sfx.toro(null,0);},
  // cada toro: por la carretera según el reloj, algo separado a un lado y con un leve zigzag
  coloca(g,M,dt){const tt=g.br.t-M.t0,w=g.w,R=M.R;let vivos=0;
    for(const b of M.T){const rec=b.v*tt-b.atras;b.vivo=rec>=0&&rec<=M.l;if(!b.vivo){b.m.visible=false;continue;}vivos++;
      const s=M.s0+M.dir*rec,o=punto(R,s,v0),y=rumbo(R,s)+(M.dir<0?Math.PI:0),lat=b.lat+Math.sin(tt*.9+b.ola)*.6,nx=Math.cos(y),nz=-Math.sin(y);
      const x=o.x+nx*lat,z=o.z+nz*lat;b.pos.set(x,Math.max(w.h(x,z),AGUA-.6),z);b.yaw=y;
      const m=b.m,u=m.userData,f=tt*b.v*.85+b.fase;m.visible=true;m.position.copy(b.pos);m.position.y+=Math.abs(Math.sin(f))*.14;m.rotation.y=y;
      u.patas.forEach((q,k)=>{q.rotation.x=Math.sin(f+(k<2?0:Math.PI)+(k%2)*.5)*.75;});u.cab.rotation.x=Math.sin(f*2)*.1;u.rabo.rotation.z=Math.sin(f*1.3)*.4;}
    M.vivos=vivos;M.acabado=tt>0&&!vivos&&M.T.every(b=>b.v*tt-b.atras>M.l);},
  paso(g,dt,live){const br=g.br,M=br.toros;if(!M)return;this.coloca(g,M,dt);const p=g.p;
    if(p.toro!=null)this.lleva(g,p);
    if(M.acabado){if(p.toro!=null)this.baja(g,p,false);this.limpia(g);if(g.state==='play')g.ui.toast('La estampida ha pasado');return;}
    let cx=0,cz=0,n=0;for(const b of M.T)if(b.vivo){cx+=b.pos.x;cz+=b.pos.z;n++;}
    if(n){cx/=n;cz/=n;const c=v0.set(cx,g.w.h(cx,cz)+1,cz),dc=g.cam.position.distanceTo(c);
      if(dc<320&&(M.cascoT-=dt)<=0){M.cascoT=.42;sfx.toro(c,1);if(dc<40&&p.alive)p.shake=Math.min(.8,(p.shake||0)+.12);}
      if((M.bramaT-=dt)<=0){M.bramaT=rand(1.2,3);const b=M.T.filter(q=>q.vivo)[Math.random()*n|0];if(b)sfx.toro(b.pos,0);}
      if(dc<300&&(M.polvoT-=dt)<=0){M.polvoT=.1;for(const b of M.T)if(b.vivo&&Math.random()<.5)g.fx.smoke.add(b.pos.x+rand(-.5,.5),b.pos.y+.2,b.pos.z+rand(-.5,.5),rand(-.6,.6),rand(.4,1.2),rand(-.6,.6),.55,.47,.36,.55,rand(.8,1.4),rand(1.4,2.4),0,.3);}}
    if(live)this.cornadas(g,M);},
  // quien está delante se lleva la cornada (cada ordenador a los suyos); los coches, el anfitrión
  cornadas(g,M){
    for(const e of g.ents){if(!e.alive||e.rem||e.aj||e.fase||e.veh||e.toro!=null||e.abd||(e.toroGolpe||0)>g.t)continue;
      for(const b of M.T){if(!b.vivo)continue;const dx=e.pos.x-b.pos.x,dz=e.pos.z-b.pos.z;if(Math.hypot(dx,dz)>1.5||Math.abs(e.pos.y-b.pos.y)>2)continue;
        e.toroGolpe=g.t+1.2;const s=Math.sin(b.yaw),c=Math.cos(b.yaw),lado=dx*c-dz*s>=0?1:-1;
        e.vel?.set(s*9+c*lado*5,6.5,c*9-s*lado*5);e.ground=false;g.damage(e,e.zbr?ESTAMPIDA.dano*3:ESTAMPIDA.dano,null,false,b.pos.clone(),{name:'Toro'});
        sfx.toro(b.pos,0);sfx.impact?.(e.pos,'carne');if(e.player)e.shake=Math.min(2.4,(e.shake||0)+1.6);break;}}
    if(g.net&&!net.host)return;
    for(const v of g.br.veh){if(v.roto||v.T.aire||(v.toroGolpe||0)>g.t)continue;
      for(const b of M.T){if(!b.vivo)continue;const an=(v.T.ancho||2)/2+.6;if(Math.hypot(v.pos.x-b.pos.x,v.pos.z-b.pos.z)>an+.6||Math.abs(v.pos.y-b.pos.y)>3)continue;
        v.toroGolpe=g.t+1;const s=Math.sin(b.yaw),c=Math.cos(b.yaw),dx=v.pos.x-b.pos.x,dz=v.pos.z-b.pos.z,lado=dx*c-dz*s>=0?1:-1;v.pos.x+=c*lado*1.2;v.pos.z-=s*lado*1.2;v.v*=.3;
        v.dano(g,ESTAMPIDA.coche,null);if(g.net)Red.danoCoche(g,v,ESTAMPIDA.coche);sfx.impact?.(v.pos,'metal');break;}}},
  // el jugador montado va pegado al lomo (antes de moverse él, para que la cámara no tiemble)
  lleva(g,p,dt=0){const M=g.br.toros,b=M?.T[p.toro];if(!b||!b.vivo){if(M)this.baja(g,p,false);else p.toro=null;return;}
    const avance=dt*b.v,s=Math.sin(b.yaw),c=Math.cos(b.yaw);p.pos.set(b.pos.x+s*avance,b.pos.y+ESTAMPIDA.lomo+Math.abs(Math.sin((g.br.t-M.t0)*b.v*.85+b.fase))*.14,b.pos.z+c*avance);p.vel.set(0,0,0);p.ground=true;},
  cerca(g,p){const M=g.br.toros;if(!M||p.toro!=null||!p.alive||p.veh||p.fase||p.cae||p.abd||p.canon||p.globo||p.tiro)return null;let mejor=null,bd=ESTAMPIDA.monta;
    for(const b of M.T){if(!b.vivo)continue;const d=Math.hypot(p.pos.x-b.pos.x,p.pos.z-b.pos.z);if(d<bd&&Math.abs(p.pos.y-b.pos.y)<2.5){bd=d;mejor=b;}}return mejor;},
  monta(g,p,b){p.toro=b.i;p.toroGolpe=g.t+2;this.lleva(g,p);sfx.toro(b.pos,0);g.ui.toast('¡Montado en el toro! Puedes disparar · Espacio para saltar');},
  baja(g,p,salta){const M=g.br.toros,b=M?.T[p.toro];p.toro=null;p.toroGolpe=g.t+1.5;if(!b)return;
    const s=Math.sin(b.yaw),c=Math.cos(b.yaw),l=b.lat>=0?1:-1;p.pos.x+=c*l*1.6;p.pos.z-=s*l*1.6;p.vel.set(s*b.v*.5+c*l*3,salta?6:3,c*b.v*.5-s*l*3);p.ground=false;p.amortigua=g.t+3;if(!salta)g.ui.toast('El toro se ha ido · fin del viaje');},
  tecla(g,p,code){if(p.toro!=null){if(code==='Space'){this.baja(g,p,true);return true;}return code==='KeyF';}
    if(code!=='KeyF')return false;const b=this.cerca(g,p);if(!b)return false;this.monta(g,p,b);return true;},
  aviso(g,p){if(p.toro!=null)return'Montado en el toro · <kbd>Espacio</kbd> para saltar';return this.cerca(g,p)?'<kbd>F</kbd>Montar en el toro':null;},
  mapa(g,x,P,lw){const M=g.br.toros;if(!M)return;const R=M.R;x.save();x.strokeStyle='#d9a05b';x.lineWidth=lw*1.6;x.setLineDash([5,4]);x.beginPath();
    for(let r=0;r<=M.l;r+=10){const o=punto(R,M.s0+M.dir*r,v0),[a,b]=P(o.x,o.z);r?x.lineTo(a,b):x.moveTo(a,b);}x.stroke();x.setLineDash([]);
    x.fillStyle='#7a4a24';x.strokeStyle='#ffd9a0';x.lineWidth=1;for(const b of M.T){if(!b.vivo)continue;const[a,c]=P(b.pos.x,b.pos.z);x.beginPath();x.arc(a,c,lw>1.5?3.2:2.4,0,7);x.fill();x.stroke();}x.restore();},
  limpia(g){const M=g.br?.toros;if(!M)return;for(const b of M.T)b.m.removeFromParent();g.br.toros=null;if(g.p?.toro!=null)g.p.toro=null;}
};
