// Eventos de la Batalla real: en cada fase de la zona pasa algo (en orden sorteado).
// - Avión de carga: un avión grande cruza la zona y suelta cinco cajas seguidas, con objetos raros (brraros.js).
// - El Loco del RPG: un bot con 300 de vida, protección de nivel 3 y un lanzacohetes que dispara a todo lo que ve.
// - Búnker: una construcción de hormigón fuera de los pueblos que se abre con F o al comenzar el evento; dentro, botín de primera.
// - Tormenta: niebla, lluvia y rayos durante dos minutos y medio; se ve (y los bots ven) mucho menos.
// - Lluvia de meteoritos: caen piedras ardiendo en un trozo de la zona; donde caen queda un cristal que cura.
// - La noche de los muertos: salen zombis de la tierra junto a un pueblo de la zona (brzombis.js).
// - El OVNI: abduce a quien pille al raso y lo suelta en otra parte con un arma alienígena (brovni.js).
// - Estampida: una manada de toros baja por una carretera; puedes montarte en uno (brestampida.js).
// - El volcán: la cima de la zona escupe bolas de lava y baja un río de lava; al enfriarse deja botín (brvolcan.js).
// El anfitrión decide cuándo y qué y se lo cuenta al otro (mensaje 'bev' en brred.js); el búnker sale igual en los dos.
import {THREE,clamp,lerp,rand} from './util.js';
import {sfx,bucle} from './audio.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {AGUA} from './isla.js';
import {avionModelo} from './avion-br.js';
import {cargaAerea,cajaFuerte,armaNueva,mete} from './botin.js';
import {Zombis} from './brzombis.js';
import {Ovni} from './brovni.js';
import {Estampida} from './brestampida.js';
import {Volcan} from './brvolcan.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const EVENTO={meteoritos:{n:16,radio:170,cada:2.6,dano:9,cura:6,dura:90},dura:{tormenta:150},carga:5,loco:{hp:300,cohetes:14},bunker:{ancho:20,fondo:16,alto:4,puerta:2.6}};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),GRIS=new THREE.Color(.34,.37,.41);
const NOMBRE={meteoritos:'Lluvia de meteoritos',taxi:'El Taxista Psicópata',carga:'Avión de carga',loco:'El Loco del RPG',bunker:'Búnker abierto',tormenta:'Tormenta',arena:'Tormenta de arena',nieve:'Ventisca',zombis:'La noche de los muertos',ovni:'El OVNI',volcan:'El volcán',estampida:'Estampida'};

// ---------- el búnker: sitio llano fuera de los pueblos y lejos de las carreteras ----------
export function sitioBunker(w,G,r){const S=G.S,B=EVENTO.bunker,W=B.ancho/2,D=B.fondo/2,Z1=bajada().Z1;
  for(let k=0;k<400;k++){const x=(r()-.5)*S*.7,z=(r()-.5)*S*.7,y=w.h(x,z);if(y<AGUA+10)continue;
    if(G.pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R+70))continue;
    if((G.carreteras||[]).some(c=>c.P.some(([a,b])=>Math.abs(a-x)<18&&Math.abs(b-z)<18)))continue;
    const giro=r()*4|0,s0={x,z,giro};
    // el búnker va bajo tierra: el terreno de encima tiene que ser casi llano y la caseta de la entrada, llana del todo
    let lo=1e9,hi=-1e9;for(let a=-W-1;a<=W+1;a+=2)for(let c=-D-1;c<=Z1+1;c+=2){const[u,v]=aMundo(s0,a,c),h=w.h(u,v);lo=Math.min(lo,h);hi=Math.max(hi,h);}
    if(hi-lo>1.8)continue;
    const Hc=[[-2.4,Z1-6],[2.4,Z1-6],[-2.4,Z1],[2.4,Z1],[0,Z1-3]].map(([a,c])=>{const[u,v]=aMundo(s0,a,c);return w.h(u,v);});if(Math.max(...Hc)-Math.min(...Hc)>.8)continue;
    const[hx,hz]=aMundo(s0,0,Z1-3);const[sx,sz]=aMundo(s0,0,D+4);if(!w.free(x,lo-B.alto-3,z,W+2.5,hi-lo+B.alto+8)||!w.free(sx,lo-B.alto-3,sz,3,hi-lo+B.alto+8)||!w.free(hx,lo-B.alto-3,hz,4,hi-lo+B.alto+8))continue;
    const sitio={x,z,y:Math.max(...Hc)+.05,lo,giro,abierto:false,abre:0};sitio.f=lo-2-B.alto;
    if(sitio.f<AGUA+.5)continue;
    // Comprobar el escalón en la orientación real de la fachada.
    const acceso=[-1,0,1].every(lado=>[0,1.2,1.6,2].map(q=>q+Z1).every(d=>{
      const [a,b]=aMundo(sitio,lado,d),h=w.h(a,b);
      return h>=sitio.y-.55&&h<=sitio.y+.25;
    }));
    if(acceso)return sitio;}
  return null;}
// la bajada: 28 peldaños desde la puerta de la caseta hasta el suelo del búnker
const PELDANOS=28,HUELLA=.3;
function bajada(){const D=EVENTO.bunker.fondo/2,L=PELDANOS*HUELLA;return{D,L,Z1:D+L+2.2};}
// alturas del búnker respecto a la puerta: F es el suelo de abajo y T lo más bajo del terreno de encima
function niveles(b){const y=b.y||0,F=(b.f??y-7)-y+.15,T=(b.lo??y)-y,r=(.15-F)/PELDANOS;
  // los peldaños que quedan enterrados llevan techo propio; el resto va dentro de la caseta
  let k=0;while(k<PELDANOS&&F+(k+1)*r+3.3<=T-.4)k++;return{F,T,r,k,Zh:EVENTO.bunker.fondo/2+k*HUELLA};}
// todas las piezas de hormigón, en coordenadas del búnker: [x0,x1,y0,y1,z0,z1,material del modelo]
function piezas(b){const{ancho,fondo,alto:H}=EVENTO.bunker,W=ancho/2,D=fondo/2,t=.5,{L,Z1}=bajada(),{F,T,r,k,Zh}=niveles(b),A=1.5,L2=[];
  const P=(x0,x1,y0,y1,z0,z1,m='h')=>L2.push([x0,x1,y0,y1,z0,z1,m]);
  // la sala de abajo: suelo, paredes, la abertura de la escalera y una losa gruesa de techo
  P(-W,W,F-1,F,-D,D,'d');P(-W,W,F,F+H,-D,-D+t);P(-W,-W+t,F,F+H,-D,D);P(W-t,W,F,F+H,-D,D);P(-W,-A,F,F+H,D-t,D);P(A,W,F,F+H,D-t,D);P(-A,A,F+2.6,F+H,D-t,D);P(-W-.4,W+.4,F+H,F+H+.5,-D-.4,D+.4);
  for(const s of[-1,1]){P(s>0?2:-2.4,s>0?2.4:-2,F,F+H,-D+4.6,-.6);P(s>0?2:-2.4,s>0?2.4:-2,F,F+H,1.8,D-t-1.6);P(s>0?2.4:-W+t,s>0?W-t:-2.4,F,F+H,-D+4.2,-D+4.6);}
  // la escalera: peldaños macizos, techo escalonado mientras va enterrada y paredes a los lados
  for(let i=0;i<PELDANOS;i++){const z0=D+i*HUELLA,top=F+(i+1)*r;P(-A,A,F-.5,top,z0,z0+HUELLA,'e');if(i<k)P(-2,2,top+2.9,top+3.3,z0,z0+HUELLA);}
  P(-A,A,-.6,.15,D+L,Z1-.3,'e');
  for(const s of[-1,1]){P(s>0?A:-2,s>0?2:-A,F,T-.4,D,Zh);P(s>0?A:-2,s>0?2:-A,F+k*r,3,Zh-.5,Z1);}
  // la caseta de arriba: pared de atrás, fachada con la puerta y tejado con alero
  P(-2,2,F+k*r+2.9,3,Zh-.5,Zh);P(-2,-1.3,-.6,3,Z1-.5,Z1);P(1.3,2,-.6,3,Z1-.5,Z1);P(-1.3,1.3,2.75,3,Z1-.5,Z1);P(-2.4,2.4,3,3.45,Zh-.9,Z1+.4);
  return L2;}
// rectángulos del mundo donde el terreno no cuenta: la sala y la escalera enterrada (solo por debajo de la tierra) y el hueco de la caseta (siempre)
export function hoyosBunker(b){const{ancho,fondo}=EVENTO.bunker,W=ancho/2,D=fondo/2,{Z1}=bajada(),{T,Zh}=niveles(b);
  const q=(x0,x1,z0,z1,y)=>{const c=caja(b,x0,x1,0,0,z0,z1);return{x0:c.x0,x1:c.x1,z0:c.z0,z1:c.z1,y};};
  return[q(-W-.4,W+.4,-D-.4,Zh,b.y+T-1),q(-1.5,1.5,Zh-.5,Z1-.5,Infinity)];}
export function sinHierbaBunker(b){const{Z1}=bajada(),{Zh}=niveles(b),c=caja(b,-4.2,4.2,0,0,Zh-2.6,Z1+4.8);return[c.x0,c.z0,c.x1,c.z1];}
export function huecoBunker(b){const{Z1}=bajada(),{Zh}=niveles(b),c=caja(b,-2,2,0,0,Zh-.5,Z1);return[c.x0,c.z0,c.x1,c.z1];}
// pasa de coordenadas del búnker (puerta hacia +z) al mundo
function aMundo(b,lx,lz){const c=[[1,0,0,1],[0,1,-1,0],[-1,0,0,-1],[0,-1,1,0]][b.giro];return[b.x+lx*c[0]+lz*c[1],b.z+lx*c[2]+lz*c[3]];}
function caja(b,x0,x1,y0,y1,z0,z1,m='piedra'){const[a,c]=aMundo(b,x0,z0),[d,e]=aMundo(b,x1,z1);return{x0:Math.min(a,d),x1:Math.max(a,d),z0:Math.min(c,e),z1:Math.max(c,e),y0:b.y+y0,y1:b.y+y1,m};}
// paredes, techo y suelo; la puerta va aparte porque se quita al abrir
export function juntoPuerta(b,p){
  if(!b||b.abierto||!p.alive||p.cae||p.fase||p.veh||p.tiro||p.globo)return false;
  const [x,z]=aMundo(b,0,bajada().Z1+1.1);
  return Math.abs(p.pos.y-b.y)<1.4&&Math.hypot(p.pos.x-x,p.pos.z-z)<=2.1;
}
export function choquesBunker(b){const{Z1}=bajada(),{F}=niveles(b),W=EVENTO.bunker.ancho/2,D=EVENTO.bunker.fondo/2,t=.5;
  return[...piezas(b).map(([x0,x1,y0,y1,z0,z1])=>caja(b,x0,x1,y0,y1,z0,z1)),caja(b,-W+t,-W+t+.5,F,F+2,-D+t+.3,D-t-1.4,'metal'),caja(b,W-t-.5,W-t,F,F+2,-D+t+.3,D-t-1.4,'metal'),caja(b,-1.8,1.8,-2,-.15,Z1,Z1+1.2),
    ...[-1,1].map(s=>caja(b,s*5-.3,s*5+.3,b.lo-b.y-1,b.lo-b.y+1.1,-2.3,-1.7,'metal'))];}
export const choquePuerta=b=>{const P=EVENTO.bunker.puerta/2,Z=bajada().Z1;return caja(b,-P,P,.15,2.75,Z-.4,Z-.1,'metal');};
// sitios del botín dentro
export const sitiosBotin=b=>[[-6,-1],[6,-1],[-5,-D0()+2],[5,-D0()+2]].map(([u,v])=>{const[x,z]=aMundo(b,u,v);return{x,y:b.y+niveles(b).F+.05,z};});
const D0=()=>EVENTO.bunker.fondo/2;
export function bunkerModelo(b){const g=new THREE.Group(),W=EVENTO.bunker.ancho/2,D=EVENTO.bunker.fondo/2,H=EVENTO.bunker.alto,P=EVENTO.bunker.puerta/2,t=.5,L={},{Z1}=bajada(),{F,T,Zh}=niveles(b);
  const B=(k,x0,x1,y0,y1,z0,z1)=>{const q=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);q.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);(L[k]||(L[k]=[])).push(q);};
  for(const[x0,x1,y0,y1,z0,z1,k]of piezas(b))B(k,x0,x1,y0,y1,z0,z1);
  // arriba: losa delante de la puerta, marco de la puerta, franjas de peligro y cartel
  B('h',-2.6,2.6,-.4,.1,Z1,Z1+3.2);for(const s of[-1,1])B('h',s*(P+.35)-.2,s*(P+.35)+.2,0,2.95,Z1,Z1+.35);B('h',-P-.55,P+.55,2.75,3.05,Z1,Z1+.35);
  for(let i=0;i<6;i++)B(i%2?'n':'a',-P-.55+i*(P*2+1.1)/6,-P-.55+(i+1)*(P*2+1.1)/6,3.05,3.25,Z1+.05,Z1+.3);
  B('a',P+.75,P+1.95,1.5,2.4,Z1+.02,Z1+.08);B('n',P+.85,P+1.85,1.6,1.68,Z1+.08,Z1+.1);B('n',P+.85,P+1.85,2.22,2.3,Z1+.08,Z1+.1);
  // sacos terreros a los lados de la entrada y tierra amontonada contra la caseta
  for(const s of[-1,1])for(let f=0;f<3;f++)for(let i=0;i<4;i++){const z=Z1+1.2+i*.82+(f%2)*.41,x=s*(P+1.9);if(z>Z1+4.2)continue;B('s',x-.3,x+.3,f*.34,f*.34+.32,z-.38,z+.38);}
  for(const s of[-1,1])B('t',s*2.9-.9,s*2.9+.9,-.6,1.1,Zh-.6,Z1-.4);B('t',-2.6,2.6,-.6,1.2,Zh-2,Zh-.6);
  // red de camuflaje sobre la caseta, antena y los respiraderos de la sala que asoman del suelo
  for(let i=0;i<4;i++){const z=Zh-.9+i*(Z1-Zh+1.3)/4;B(i%2?'v':'w',-2.6,2.6,3.45+(i%2)*.05,3.53+(i%2)*.05,z,z+(Z1-Zh+1.3)/4+.1);}
  B('m',1.7,1.8,3.45,8.5,Zh-.4,Zh-.3);B('m',1.3,2.2,7.2,7.25,Zh-.8,Zh+.1);
  for(const s of[-1,1]){B('m',s*5-.3,s*5+.3,T-1,T+1.1,-2.3,-1.7);B('m',s*5-.45,s*5+.45,T+1.1,T+1.2,-2.45,-1.55);}
  // alambrada alrededor de todo lo que hay bajo tierra (postes y tres hilos)
  const A=[[-W-3,Z1+4],[-W-3,-D-3.5],[W+3,-D-3.5],[W+3,Z1+4]];for(let k=0;k<3;k++){const[a0,b0]=A[k],[a1,b1]=A[k+1],n=Math.ceil(Math.hypot(a1-a0,b1-b0)/2.5);
    for(let i=0;i<=n;i++){const x=a0+(a1-a0)*i/n,z=b0+(b1-b0)*i/n;B('m',x-.05,x+.05,T-.6,T+1.5,z-.05,z+.05);}
    for(const y of[.5,.9,1.3])B('m',Math.min(a0,a1)-.02,Math.max(a0,a1)+.02,T+y,T+y+.03,Math.min(b0,b1)-.02,Math.max(b0,b1)+.02);}
  // abajo: estanterías, cajas de munición, mesa con el mapa, marcos amarillos y franjas en el primer y el último peldaño
  B('m',-W+t,-W+t+.5,F,F+2,-D+t+.3,D-t-1.4);B('m',W-t-.5,W-t,F,F+2,-D+t+.3,D-t-1.4);
  for(let i=0;i<3;i++)B('c',-1.8+i*1.25,-.75+i*1.25,F,F+.7,-D+t+.1,-D+t+.8);B('c',-1.2,.1,F+.7,F+1.25,-D+t+.1,-D+t+.8);
  B('m',-.9,.9,F+.75,F+.83,-.3,.5);for(const a of[-.8,.8])for(const c of[-.2,.4])B('m',a-.04,a+.04,F,F+.75,c-.04,c+.04);B('v',-.7,.7,F+.83,F+.85,-.15,.35);
  B('a',-2.45,-2.4,F,F+H,-.6,1.8);B('a',2.4,2.45,F,F+H,-.6,1.8);B('a',-1.55,-1.5,F,F+2.6,D-t,D);B('a',1.5,1.55,F,F+2.6,D-t,D);
  for(const y of[1.1,2.2])for(const s of[-1,1])B('d',s*(W-t)-(s>0?.02:0),s*(W-t)+(s>0?0:.02),F+y,F+y+.05,-D+t,D-t);
  const MAT={h:{color:'#8c8e88',roughness:.95},t:{color:'#5e5a40',roughness:1},m:{color:'#3a3e40',roughness:.5,metalness:.6},a:{color:'#e0b321',roughness:.6},n:{color:'#1b1c1e',roughness:.6},
    d:{color:'#5d5f5a',roughness:1},e:{color:'#74766f',roughness:.9},s:{color:'#8b7d5a',roughness:1},v:{color:'#4b5a3a',roughness:1},w:{color:'#5d6a45',roughness:1},c:{color:'#4f5a3c',roughness:.8}};
  for(const k in L){const me=new THREE.Mesh(mergeGeometries(L[k]),new THREE.MeshStandardMaterial(MAT[k]));me.castShadow=true;me.receiveShadow=true;g.add(me);}
  // luces de techo: en la sala, en la escalera y en la caseta
  const luces=[[0,F+H-.05,-.5],[0,F+H-.05,-D+2.2],[-6,F+H-.05,-1],[6,F+H-.05,-1],[-6,F+H-.05,-D+2.2],[6,F+H-.05,-D+2.2],[0,F+H-.05,D-3],[0,2.95,Z1-2]];
  for(const[i,q]of[[5,0],[14,0]])if(i<PELDANOS)luces.push([0,F+(i+1)*(.15-F)/PELDANOS+2.85,D+i*HUELLA+.15]);
  for(const [a,y,c] of luces){const luz=new THREE.Mesh(new THREE.BoxGeometry(1.6,.08,.2),new THREE.MeshBasicMaterial({color:'#ffe8b0',toneMapped:false}));luz.position.set(a,y,c);g.add(luz);}
  // la puerta blindada: se desliza dentro de la pared al abrir
  const pu=new THREE.Group(),pm=new THREE.MeshStandardMaterial({color:'#4a5358',roughness:.4,metalness:.7});const hoja=new THREE.Mesh(new THREE.BoxGeometry(P*2,2.6,.28),pm);hoja.position.y=1.45;pu.add(hoja);
  for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.BoxGeometry(P*2-.2,.12,.06),new THREE.MeshStandardMaterial({color:i===1?'#e0b321':'#2c3236',roughness:.5}));r.position.set(0,.6+i*.85,.16);pu.add(r);}
  pu.position.set(0,0,Z1-.25);g.add(pu);
  // piloto sobre la puerta: rojo cerrado, verde abierto
  const piloto=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshBasicMaterial({color:'#ff2a1a',toneMapped:false}));piloto.position.set(0,3.45,Z1+.25);g.add(piloto);
  g.position.set(b.x,b.y,b.z);g.rotation.y=b.giro*Math.PI/2;g.userData={puerta:pu,piloto};g.traverse(o=>{o.userData.keep=1;});return g;}
export function pintaBunker(b,dt){const u=b.m.userData;b.abre=clamp(b.abre+(b.abierto?dt/1.2:-dt/1.5),0,1);u.puerta.position.x=b.abre*(EVENTO.bunker.puerta+.1);u.piloto.material.color.set(b.abre>=.98?'#3cff6a':b.abierto?'#ffbf35':'#ff2a1a');}

// ---------- tormenta: niebla, lluvia y rayos; o tormenta de arena o ventisca de nieve ----------
const GOTAS=1800;
// como es cada tipo: niebla (densidad y color), particulas (color, opacidad, largo), luz y cuanto ven los bots
const TIPO_T={
  tormenta:{niebla:.0042,color:[.34,.37,.41],mezcla:.85,part:'#b8c6d6',op:.35,sol:.25,cielo:.42,vista:.4,rayos:1,son:.32,
    aviso:'Se acerca una tormenta · apenas se ve y los rivales tampoco te ven de lejos',fin:'La tormenta ha pasado'},
  arena:{niebla:.05,velo:1,color:[.78,.56,.33],mezcla:.97,part:'#e0b27a',op:.5,sol:.45,cielo:.2,vista:.22,son:.6,
    aviso:'¡Tormenta de arena! Casi no se ve nada · los rivales tampoco te ven',fin:'La tormenta de arena ha pasado'},
  nieve:{niebla:.04,velo:1,color:[.86,.9,.95],mezcla:.95,part:'#ffffff',op:.8,sol:.5,cielo:.35,vista:.28,son:.45,
    aviso:'¡Ventisca! La nieve apenas deja ver · los rivales tampoco te ven',fin:'La ventisca ha pasado'}};
function lluviaModelo(){const p=new Float32Array(GOTAS*6),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));
  for(let i=0;i<GOTAS;i++){const x=rand(-40,40),y=rand(-5,30),z=rand(-40,40);p.set([x,y,z,x+.05,y-.9,z],i*6);}
  const m=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:'#b8c6d6',transparent:true,opacity:.35,depthWrite:false}));m.frustumCulled=false;m.userData.keep=1;return m;}

// ---------- meteorito (roca con brasas) y el cristal morado que deja ----------
function meteoroModelo(){const g=new THREE.Group(),r=new THREE.Mesh(new THREE.IcosahedronGeometry(1.6,0),new THREE.MeshStandardMaterial({color:'#3a2a22',emissive:'#ff5a1a',emissiveIntensity:1.6,roughness:.9,flatShading:true}));g.add(r);
  const h=new THREE.Mesh(new THREE.SphereGeometry(2.6,12,10),new THREE.MeshBasicMaterial({color:'#ffae37',transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));g.add(h);g.traverse(o=>{o.userData.keep=1;});return g;}
function cristalModelo(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#b48bff',emissive:'#7a3dff',emissiveIntensity:1.3,roughness:.25,metalness:.1,flatShading:true});
  for(const[x,z,h,a]of[[0,0,1.6,0],[.45,.2,1,.5],[-.4,.25,1.1,-.45],[.1,-.45,.9,.3]]){const c=new THREE.Mesh(new THREE.OctahedronGeometry(.32,0),m);c.scale.set(1,h*2.2,1);c.position.set(x,h*.6,z);c.rotation.z=a;g.add(c);}
  const roca=new THREE.Mesh(new THREE.DodecahedronGeometry(.8,0),new THREE.MeshStandardMaterial({color:'#2e2724',roughness:1,flatShading:true}));roca.scale.y=.45;g.add(roca);
  const luz=new THREE.Mesh(new THREE.RingGeometry(1.2,3.5,32),new THREE.MeshBasicMaterial({color:'#7a3dff',transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide}));luz.rotation.x=-Math.PI/2;luz.position.y=.06;g.add(luz);
  g.userData.luz=luz;g.traverse(o=>{o.userData.keep=1;});return g;}

export const Eventos={
  start(g){const br=g.br,w=g.w;
    // sorteo de lo que pasa en cada fase (y otro avión de carga en la última): solo lo usa quien manda
    // la tormenta sale de uno de sus tres tipos: lluvia, arena o nieve
    const L=['carga','loco','bunker',['tormenta','arena','nieve'][Math.random()*3|0],'meteoritos','zombis','ovni','estampida','volcan'];for(let i=L.length;i--;){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]];}
    br.ev={fase:-1,plan:{1:L[0],2:L[1],3:L[2],4:L[3],5:L[4],6:L[5],7:L[6],8:'carga'},meteoros:[],cristales:[],lluvia:null,aviones:[],tormenta:null,loco:null,vistaK:1,activo:null};
    const ev=br.ev,sitio=br.redTunel.find(e=>e.local==='Prisión');
    if(sitio){
      const b={...sitio,giro:sitio.r},m=new THREE.Group(),cajas=[];
      m.position.set(b.x,b.y,b.z);m.rotation.y=b.giro*Math.PI/2;
      const barrotes=new THREE.BoxGeometry(.09,3,.09),acero=new THREE.MeshStandardMaterial({color:0xb34d20});
      for(const lado of [-1,1])for(const z of [-3.4,0,3.3]){
        const x=lado*2.2;
        for(let i=0;i<5;i++){
          const barra=new THREE.Mesh(barrotes,acero);barra.position.set(x,1.5,z+.42+i*.25);m.add(barra);
        }
        const c=caja(b,x-.06,x+.06,0,3,z+.3,z+1.6,'metal');cajas.push(c);w.pon(c);
      }
      w.scene.add(m);ev.prision={b,m,cajas};
      if(this.manda(g)){
        const presos=g.ents.filter(e=>e.brb&&!br.equipos[e.team]?.m.some(q=>q.player||q.rem)).slice(-2);
        presos.forEach((e,i)=>{
          const [x,z]=aMundo(b,i?3.6:-3.6,0);
          e.pos.set(x,b.y+.05,z);e.fase=null;e.preso=true;e.ground=true;e.vel.set(0,0,0);
        });
      }
    }
    w.bajoTierra=null;w.hoyoU?.value.set(0,0,0,0);br.G.sinHierba=null;const b=br.bunker=sitioBunker(w,br.G,dado(br.sem+73));
    if(b){b.m=bunkerModelo(b);w.scene.add(b.m);w.bajoTierra=hoyosBunker(b);br.G.sinHierba=[sinHierbaBunker(b)];w.hoyoU?.value.set(...huecoBunker(b));b.cajas=choquesBunker(b);for(const c of b.cajas)w.pon(c);b.puerta=choquePuerta(b);w.pon(b.puerta);}},
  abreBunker(g,p){
    if(!juntoPuerta(g.br.bunker,p))return;
    if(this.manda(g))this.lanza(g,'bunker');
    else net.manda({t:'babrir'});
  },
  mandoCerca(g,p){
    const c=g.br.ev?.prision;
    return c&&!c.abierta&&p.alive&&!p.fase&&!p.cae&&!p.veh&&Math.hypot(p.pos.x-c.b.x,p.pos.y-c.b.y,p.pos.z-c.b.z)<1.9;
  },
  libera(g,p){
    if(!this.mandoCerca(g,p))return;
    if(!this.manda(g)){net.manda({t:'bpresos'});return;}
    this.abreCeldas(g);
    if(g.net)net.manda({t:'bev',k:'presos'});
  },
  abreCeldas(g){
    const c=g.br.ev.prision;if(!c||c.abierta)return;
    c.abierta=true;c.m.removeFromParent();for(const q of c.cajas)g.w.quita(q);
    for(const e of g.ents)if(e.preso){e.preso=false;e.sueloT=g.t;e.ruta=e.meta=null;}
    g.ui.toast('Prisión · Han abierto las celdas');sfx.beep(true);
  },
  manda:g=>!g.net||net.host,
  paso(g,dt,live){const br=g.br,ev=br.ev,z=br.zona;if(!ev)return;Zombis.paso(g,dt,live);
    if(live&&z&&z.fase!==ev.fase){const antes=ev.fase;ev.fase=z.fase;
      // el anfitrión elige el próximo evento
      if(this.manda(g)&&z.fase>antes)ev.pendiente=ev.plan[z.fase];}
    if(live&&this.manda(g)){
      const p=g.p;
      const pelea=br.ruidos.some(r=>g.t-r.t<2&&Math.hypot(r.x-p.pos.x,r.z-p.pos.z)<180)||g.t-p.lastHit<2;
      if(pelea)ev.respiro=br.t+14;
      const libre=br.t>=(ev.respiro||0)&&br.t-(ev.activo?.t??-90)>45;
      if(libre&&ev.pendiente){
        this.lanza(g,ev.pendiente);ev.pendiente=null;
      }else if(libre&&!ev.taxi&&p.alive&&!p.fase&&!p.cae&&br.t>65&&z.fase<5&&br.t>(ev.intento||0)){
        ev.intento=br.t+10;
        this.lanza(g,'taxi');
      }
    }
    for(let i=ev.aviones.length;i--;){const A=ev.aviones[i];A.d+=dt*120;A.m.position.set(A.x+A.dx*A.d,A.y,A.z+A.dz*A.d);for(const h of A.m.userData.helices||[])h.rotation.z+=dt*40;A.son?.set(.8,.7,A.m.position);
      if(A.d>1700){A.m.removeFromParent();A.son?.stop();ev.aviones.splice(i,1);}}
    const b=br.bunker;
    if(b?.m){
      pintaBunker(b,dt);
      if(b.abierto&&b.abre>=.98&&b.puerta){g.w.quita(b.puerta);b.puerta=null;}
    }
    if(ev.tormenta)this.llueve(g,dt,live);
    if(ev.loco)this.loco(g,dt);
    if(ev.lluvia||ev.meteoros.length||ev.cristales.length)this.meteoritos(g,dt,live);},
  // quien manda prepara el evento (con lo que lleva dentro) y lo cuenta
  lanza(g,k){const br=g.br,z=br.zona,m=z.meta();let d={k};
    if(k==='taxi'){
      const distancia=v=>v.pos.distanceTo(g.p.pos);
      const v=br.veh.filter(v=>['sedan','todo'].includes(v.t)&&!v.roto&&!v.ard&&v.gas>10&&!v.asientos.some(Boolean)&&distancia(v)>90&&distancia(v)<850)
        .sort((a,b)=>distancia(a)-distancia(b))[0];
      if(!v)return;
      const e=g.ents.filter(e=>e.brb&&!e.especialBR&&!e.preso&&!e.aj&&e.alive&&!e.veh&&!e.cae&&!e.fase&&!e.loco&&e.team!==g.p.team&&e.pos.distanceTo(g.p.pos)>100&&!br.equipos[e.team]?.m.some(x=>x.rem))
        .sort((a,b)=>a.pos.distanceTo(v.pos)-b.pos.distanceTo(v.pos))[0];
      if(!e)return;
      d={k,i:e.ni,v:v.id};
    }
    else if(k==='carga'){const a=Math.random()*6.283,n=EVENTO.carga,P=[],paso=clamp(m.r*.4,40,110);
      for(let i=0;i<n;i++){const s=(i-(n-1)/2)*paso,o=rand(-18,18);let x=m.x+Math.sin(a)*s+Math.cos(a)*o,zz=m.z+Math.cos(a)*s-Math.sin(a)*o;if(g.w.suelo(x,900,zz)<AGUA+.4)continue;P.push([Math.round(x),Math.round(zz),s]);}
      if(!P.length)P.push([Math.round(m.x),Math.round(m.z),0]);d={k,a:Math.round(a*1000)/1000,x:Math.round(m.x),z:Math.round(m.z),P,L:P.map(()=>cargaAerea(Math.random)),id:(Math.random()*9e4|0)*8};}
    else if(k==='loco'){const p=g.p,c=g.ents.filter(e=>e.brb&&!e.especialBR&&!e.preso&&e.alive&&!e.fase&&!e.cae&&!e.aj&&!e.veh&&e.team!==p.team&&!g.br.equipos[e.team]?.m.some(x=>x.player||x.rem));if(!c.length)return;
      c.sort((a,b)=>Math.abs(Math.hypot(a.pos.x-p.pos.x,a.pos.z-p.pos.z)-500)-Math.abs(Math.hypot(b.pos.x-p.pos.x,b.pos.z-p.pos.z)-500));d={k,i:c[0].ni};}
    else if(k==='meteoritos'){const t=z.tierra(m.x,m.z,m.r*.6);d={k,x:Math.round(t.x),z:Math.round(t.z),s:Math.random()*1e9|0};}
    else if(k==='zombis'){const t=z.tierra(m.x,m.z,m.r*.6),P=br.G.pueblos.filter(q=>Math.hypot(q.x-m.x,q.z-m.z)<m.r*.9).sort((a,b)=>Math.hypot(a.x-t.x,a.z-t.z)-Math.hypot(b.x-t.x,b.z-t.z))[0],c=P?{x:P.x+Math.min((P.R||30)*.5,35),z:P.z}:t;d={k,x:Math.round(c.x),z:Math.round(c.z),s:Math.random()*1e9|0,n:P?.n||''};}
    else if(k==='volcan'){const q=Volcan.sitio(g,m);if(!q)return;d={k,...q,s:Math.random()*1e9|0,t0:Math.round(br.t*10)/10};}
    else if(k==='ovni'){const q=Ovni.sitios(g,m);d={k,...q,t0:Math.round(br.t*10)/10};}
    else if(k==='estampida'){const q=Estampida.elige(g,m);if(!q)return;d={k,...q,s:Math.random()*1e9|0,t0:Math.round(br.t*10)/10};}
    else if(k==='bunker'){if(!br.bunker||br.bunker.abierto)return;d={k,f:z.fase,L:[cajaFuerte(Math.random),cargaAerea(Math.random),cargaAerea(Math.random),cajaFuerte(Math.random)],id:(Math.random()*9e4|0)*8};}
    this.aplica(g,d);if(g.net&&net.host)net.manda({t:'bev',...d});},
  // lo hacen los dos igual
  aplica(g,d){const br=g.br,ev=br.ev,p=g.p;if(!ev)return;ev.activo={k:d.k,t:br.t};
    if(d.k==='taxi'){
      const e=g.ents.find(x=>x.brb&&x.ni===d.i),v=br.veh.find(x=>x.id===d.v);
      if(!e||!v||!e.alive)return;
      if(!e.aj&&!v.sube(e,0))return;
      ev.taxi=e;e.taxista=true;e.name=NOMBRE.taxi;v.taxi();
      g.ui.toast('¡El Taxista Psicópata anda suelto! Escucha el claxon');
    }
    else if(d.k==='carga'){const z=br.zona,a=+d.a||0,dx=Math.sin(a),dz=Math.cos(a),y=g.w.suelo(d.x,900,d.z)+240,av=avionModelo();av.scale.setScalar(1.7);av.rotation.y=a;g.w.scene.add(av);
      const A={m:av,x:d.x,z:d.z,y,dx,dz,d:-1500,son:bucle('avion')};ev.aviones.push(A);av.position.set(d.x-dx*1500,y,d.z-dz*1500);ev.ruta={x:d.x,z:d.z,dx,dz,t:br.t};
      (d.P||[]).slice(0,8).forEach(([x,zz,s],i)=>{if(![x,zz,s].every(Number.isFinite))return;const L=Array.isArray(d.L?.[i])?d.L[i].slice(0,14):cargaAerea(Math.random);z.suministro(x,zz,L,(d.id|0)+i,{retraso:(s+1500)/120,sinAvion:true,noEnvia:true,callado:true});});
      g.ui.toast(Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<900?'¡Avión de carga encima! Suelta cinco cajas con objetos raros':'Avión de carga en camino · cinco cajas con objetos raros (mira el mapa)');sfx.beep(true);sfx.beep(false);}
    else if(d.k==='zombis'){if(![d.x,d.z,d.s].every(Number.isFinite))return;Zombis.empieza(g,{x:d.x,z:d.z,s:d.s,n:String(d.n||'').slice(0,40)});}
    else if(d.k==='volcan')Volcan.empieza(g,d);
    else if(d.k==='ovni')Ovni.empieza(g,d);
    else if(d.k==='estampida')Estampida.empieza(g,d);
    else if(d.k==='loco'){const e=g.ents.find(x=>x.ni===d.i);if(!e||!e.alive)return;ev.loco=e;e.loco=true;e.name=NOMBRE.loco;e.hp=e.max=EVENTO.loco.hp;
      if(!e.aj){const inv=e.inv;inv.armas[0]=armaNueva('rpg',1);mete(inv,'cohete',EVENTO.loco.cohetes);inv.casco={lv:3,dur:300};inv.chaleco={lv:3,dur:300};e.manoI=0;e.agr=1;e.skill=Math.min(e.skill,.9);g.brVisteBot?.(e);}
      g.ui.toast('¡El Loco del RPG anda suelto! Dispara cohetes a todo lo que ve · sale en el mapa');sfx.horn(false);}
    else if(d.k==='bunker'){const b=br.bunker;if(!b)return;b.abierto=true;b.fase=Number.isFinite(d.f)?d.f:br.zona.fase;v0.set(b.x,b.y+1.5,b.z);sfx.click(120,1,v0);sfx.charge();
      if(Array.isArray(d.L)&&!b.lleno){b.lleno=1;sitiosBotin(b).forEach((s,i)=>{const L=d.L[i];if(Array.isArray(L))g.brCajaFija?.(s,L.slice(0,14),'Búnker',9e6+((d.id|0)%9e4)*8+i*16,i===0);});}
      g.ui.toast('Búnker desbloqueado · Entra con la luz verde · '+Math.round(Math.hypot(p.pos.x-b.x,p.pos.z-b.z))+' m');}
    else if(d.k==='meteoritos'){if(![d.x,d.z,d.s].every(Number.isFinite))return;ev.lluvia={x:d.x,z:d.z,r:dado(d.s|0),n:0,sig:4};
      g.ui.toast(Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<EVENTO.meteoritos.radio+150?'¡Lluvia de meteoritos encima! Busca techo':'Lluvia de meteoritos en el mapa · donde caen queda un cristal que cura');sfx.trueno?.(.5);}
    else if(d.k==='tormenta'||d.k==='arena'||d.k==='nieve'){if(ev.tormenta)return;const X=TIPO_T[d.k];const s=g.w.scene;let hemi=null;s.traverse(o=>{if(o.isHemisphereLight)hemi=o;});
      const T=ev.tormenta={t:0,dur:EVENTO.dura.tormenta,k:0,fog:s.fog?{d:s.fog.density,c:s.fog.color.clone()}:null,sol:br.sol?.intensity??0,hemi,hi:hemi?.intensity??0,env:s.environmentIntensity??1,bg:s.backgroundIntensity??1,rayo:rand(4,8),flash:0,lluvia:lluviaModelo(),son:bucle('viento'),X,tipo:d.k,ang:Math.random()*6.283};s.add(T.lluvia);
      T.lluvia.material.color.set(X.part);
      // arena y nieve: una cúpula del color de la tormenta tapa el cielo y lo lejano (solo se pinta detras de lo que esta a menos de 280 m)
      if(X.velo){T.velo=new THREE.Mesh(new THREE.SphereGeometry(280,24,12),new THREE.MeshBasicMaterial({color:new THREE.Color(...X.color),side:THREE.BackSide,transparent:true,opacity:0,depthWrite:false,fog:false}));T.velo.userData.keep=1;T.velo.frustumCulled=false;T.velo.renderOrder=-1;s.add(T.velo);}
      g.ui.toast(X.aviso);if(X.rayos)sfx.trueno?.(.6);else sfx.beep(false);}},

  // ---------- el loco: cohetes y un aviso cuando cae ----------
  loco(g,dt){const e=g.br.ev.loco;if(!e.alive){g.br.ev.loco=null;g.ui.toast('¡Han eliminado al Loco del RPG! Su caja tiene el lanzacohetes');sfx.charge();return;}},
  // ---------- tormenta ----------
  llueve(g,dt,live){const T=g.br.ev.tormenta,s=g.w.scene,br=g.br;if(live)T.t+=dt;
    const k=T.k=clamp(Math.min(T.t/10,(T.dur-T.t)/10),0,1);
    const X=T.X||TIPO_T.tormenta;
    if(s.fog&&T.fog){s.fog.density=lerp(T.fog.d,T.niebla||Math.max(T.fog.d*6,X.niebla),k);s.fog.color.copy(T.fog.c).lerp(X.gris||(X.gris=new THREE.Color(...X.color)),k*X.mezcla);}
    T.flash=Math.max(0,T.flash-dt*3.5);const f=T.flash>.5?1:T.flash*2;
    if(br.sol)br.sol.intensity=lerp(T.sol,T.sol*X.sol,k)+f*T.sol*1.5;if(T.hemi)T.hemi.intensity=lerp(T.hi,T.hi*.55,k)+f*T.hi*2.2;s.environmentIntensity=lerp(T.env,T.env*.5,k)+f*.6;s.backgroundIntensity=lerp(T.bg,T.bg*X.cielo,k)+f*.5;
    br.ev.vistaK=lerp(1,X.vista,k);
    // la lluvia va con la camara
    const c=g.cam.position,P=T.lluvia.geometry.attributes.position,a=P.array;
    if(T.tipo==='arena'||T.tipo==='nieve'){
      // arena: rafagas casi horizontales y rapidas; nieve: copos que caen despacio y se mecen con el viento
      const ar=T.tipo==='arena',wx=Math.sin(T.ang),wz=Math.cos(T.ang),vh=(ar?34:6)*dt,vy=(ar?1.5:3.2)*dt,L=ar?1.4:.22,t=g.t;
      for(let i=0;i<GOTAS;i++){const j=i*6,m=ar?1:Math.sin(t*1.3+i)*.6+1;a[j]+=wx*vh*m;a[j+2]+=wz*vh*m;a[j+1]-=vy;
        if(Math.abs(a[j])>40||Math.abs(a[j+2])>40||a[j+1]<-6){const x=a[j]>40?-40:a[j]<-40?40:rand(-40,40),z=a[j+2]>40?-40:a[j+2]<-40?40:rand(-40,40);a[j]=Math.abs(a[j])>40?x:rand(-40,40);a[j+2]=Math.abs(a[j+2])>40?z:rand(-40,40);if(a[j+1]<-6||ar)a[j+1]=rand(-5,ar?12:30);}
        a[j+3]=a[j]+wx*L;a[j+4]=a[j+1]-(ar?.05:.28);a[j+5]=a[j+2]+wz*L;}}
    else{const cae=dt*38;for(let i=0;i<GOTAS;i++){const j=i*6;a[j+1]-=cae;a[j+4]-=cae;if(a[j+1]<-6){const x=rand(-40,40),y=rand(20,30),z=rand(-40,40);a[j]=x;a[j+1]=y;a[j+2]=z;a[j+3]=x+.05;a[j+4]=y-.9;a[j+5]=z;}}}
    P.needsUpdate=true;T.lluvia.position.set(c.x,c.y-8,c.z);T.lluvia.material.opacity=X.op*k;if(T.velo){T.velo.position.copy(c);T.velo.material.opacity=.97*k;T.velo.visible=k>.01&&!g.p.fase;}T.lluvia.visible=k>.01&&!g.p.fase;
    T.son?.set(X.son*k,T.tipo==='arena'?.7:.5,null);
    if(live&&X.rayos&&k>.5&&(T.rayo-=dt)<=0){T.rayo=rand(5,13);T.flash=1;const lejos=rand(.3,1);setTimeout(()=>sfx.trueno?.(lejos),rand(200,1800));}
    if(T.t>=T.dur)this.acaba(g);},
  acaba(g){const T=g.br.ev.tormenta,s=g.w.scene,br=g.br;if(!T)return;if(s.fog&&T.fog){s.fog.density=T.fog.d;s.fog.color.copy(T.fog.c);}if(br.sol)br.sol.intensity=T.sol;if(T.hemi)T.hemi.intensity=T.hi;s.environmentIntensity=T.env;s.backgroundIntensity=T.bg;
    T.lluvia.removeFromParent();T.lluvia.geometry.dispose();if(T.velo){T.velo.removeFromParent();T.velo.geometry.dispose();}T.son?.stop();br.ev.tormenta=null;br.ev.vistaK=1;if(g.state==='play')g.ui.toast((T.X||TIPO_T.tormenta).fin);},
  // ---------- meteoritos: la misma serie en los dos ordenadores (sale de la semilla); cada uno hace daño y cura a los suyos ----------
  meteoritos(g,dt,live){const ev=g.br.ev,L=ev.lluvia,E=EVENTO.meteoritos,p=g.p;
    if(L&&live&&(L.sig-=dt)<=0){L.sig=E.cada*(.5+L.r());const a=L.r()*6.283,d=Math.sqrt(L.r())*E.radio,x=L.x+Math.cos(a)*d,z=L.z+Math.sin(a)*d,y=g.w.suelo(x,900,z),b=L.r()*6.283;
      const m=meteoroModelo(),o=V(x+Math.cos(b)*260,y+420,z+Math.sin(b)*260);m.position.copy(o);g.w.scene.add(m);ev.meteoros.push({m,o,f:V(x,y,z),t:0,dur:3.2});
      if(++L.n>=E.n)ev.lluvia=null;}
    for(let i=ev.meteoros.length;i--;){const M=ev.meteoros[i];M.t+=dt;const k=Math.min(1,M.t/M.dur);M.m.position.lerpVectors(M.o,M.f,k*k);M.m.rotation.x+=dt*3;
      const q=M.m.position;if(g.cam.position.distanceTo(q)<900)for(let j=0;j<3;j++){g.fx.smoke.add(q.x,q.y,q.z,0,0,0,.35,.3,.3,.8,rand(2,3.5),1.6,0,.8);g.fx.spark.add(q.x+rand(-1,1),q.y+rand(-1,1),q.z+rand(-1,1),rand(-2,2),rand(-2,2),rand(-2,2),3,1.4,.4,1,rand(.4,.8),rand(.2,.5),0,0);}
      if(k>=1){ev.meteoros.splice(i,1);M.m.removeFromParent();this.impacto(g,M.f);}}
    // los cristales curan a quien se queda al lado (cada ordenador a los suyos)
    for(let i=ev.cristales.length;i--;){const c=ev.cristales[i];c.t-=dt;c.m.scale.setScalar(clamp(c.t/5,0,1));c.m.rotation.y+=dt*.6;c.luz.material.opacity=.22+Math.sin(g.t*4+c.x)*.08;
      if(c.t<=0){c.m.removeFromParent();ev.cristales.splice(i,1);continue;}
      if(Math.random()<.3)g.fx.spark.add(c.x+rand(-.6,.6),c.y+rand(.3,1.2),c.z+rand(-.6,.6),0,rand(.5,1.2),0,1.3,.5,2.4,1,rand(.1,.2),rand(.4,.8),0,-.2);
      if(live)for(const e of g.ents){if(!e.alive||e.fase||e.cae||e.rem||e.aj||e.hp>=e.max)continue;if(Math.hypot(e.pos.x-c.x,e.pos.z-c.z)<3.5&&Math.abs(e.pos.y-c.y)<2){e.hp=Math.min(e.max,e.hp+E.cura*dt);if(e===p&&!c.avisado){c.avisado=1;g.ui.toast('El cristal del meteorito te cura');}}}}},
  impacto(g,f){const ev=g.br.ev,E=EVENTO.meteoritos,d0=g.cam.position.distanceTo(f);
    if(d0<900){g.fx.boom(f.clone(),false,null);if(d0<500)sfx.boom(f);g.p.shake=Math.min(2.4,g.p.shake+Math.max(0,(40-d0)*.06));}
    for(let k=0;k<14;k++)g.fx.trozo(1,[f.x,f.y+.5,f.z],[rand(-6,6),rand(4,10),rand(-6,6)],rand(.12,.3),rand(1.5,2.5),k%2?'#3a332e':'#ff7a2a',f.y);
    for(const e of g.ents){if(!e.alive||e.fase||e.rem||e.aj)continue;const q=Math.hypot(e.pos.x-f.x,e.pos.z-f.z),dy=Math.abs(e.pos.y-f.y);if(q>E.dano||dy>6)continue;
      if(g.w.ray(e.pos.x,e.pos.y+1.6,e.pos.z,0,1,0,40)<40)continue;// bajo techo no llega
      g.damage(e,clamp(240*(1-q/E.dano),20,200),null,false,f.clone(),{name:'Meteorito'});}
    const m=cristalModelo();m.position.copy(f);g.w.scene.add(m);ev.cristales.push({m,x:f.x,y:f.y,z:f.z,t:E.dura,luz:m.userData.luz});},
  // lo que llega del anfitrion
  recibe(g,m){if(!g.br?.ev||net.host)return;if(m.k==='presos')return this.abreCeldas(g);if(!['taxi','carga','loco','bunker','tormenta','arena','nieve','meteoritos','zombis','ovni','estampida','volcan'].includes(m.k))return;this.aplica(g,m);},
  // lo que se ve en el mapa
  nombre:k=>NOMBRE[k]||'',
  limpia(g){const ev=g.br?.ev;if(!ev)return;Zombis.limpia(g);Ovni.limpia(g);Estampida.limpia(g);Volcan.limpia(g);if(ev.prision&&!ev.prision.abierta){ev.prision.m.removeFromParent();for(const c of ev.prision.cajas)g.w.quita(c);}if(ev.tormenta)this.acaba(g);for(const A of ev.aviones){A.m.removeFromParent();A.son?.stop();}for(const M of ev.meteoros||[])M.m.removeFromParent();for(const c of ev.cristales||[])c.m.removeFromParent();const b=g.br.bunker;if(b?.m){b.m.removeFromParent();for(const c of b.cajas)g.w.quita(c);if(b.puerta)g.w.quita(b.puerta);}}
};
