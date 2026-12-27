// Batalla real: cristales en todas las ventanas de la isla y puertas que se abren y se cierran.
// La isla apunta ventanas y puertas al generarse (isla.js); aquí se dibujan por zonas, se rompen y se mueven.
// Las dos cosas salen igual en los dos ordenadores: los cristales se rompen con los disparos de cada uno
// y las puertas se avisan por la red (brred.js).
import {THREE,clamp,rand} from './util.js';
import {sfx} from './audio.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- rejilla de 16 m: cada cosa se apunta en todas las celdas que pisa ----------
const K=16,celda=v=>Math.floor(v/K),clave=(i,j)=>(i+2048)*4096+j+2048;
function rejilla(L,ancho){const m=new Map();for(const o of L){const a=ancho(o);
  for(let i=celda(o.x-a);i<=celda(o.x+a);i++)for(let j=celda(o.z-a);j<=celda(o.z+a);j++){const k=clave(i,j);let l=m.get(k);if(!l)m.set(k,l=[]);l.push(o);}}return m;}
const enCelda=(m,x,z)=>m?.get(clave(celda(x),celda(z)))||VACIA,VACIA=[];
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),E=new THREE.Euler(),Y=new THREE.Vector3(0,1,0),V=new THREE.Vector3();

// ---------- cristales ----------
// Verde azulado, casi transparente de frente y con reflejo del cielo al mirarlo de lado.
const vidrio=new THREE.MeshStandardMaterial({color:'#a9d6e2',roughness:.05,metalness:.2,transparent:true,opacity:.26,side:THREE.DoubleSide,depthWrite:false});
vidrio.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  float rasante=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.5);
  outgoingLight=mix(outgoingLight,vec3(.72,.84,.9),.24+.5*rasante);
  diffuseColor.a=clamp(diffuseColor.a+rasante*.5,0.,.82);
  #include <opaque_fragment>`);};
vidrio.customProgramCacheKey=()=>'vidrioIsla';
const PLANO=new THREE.PlaneGeometry(1,1);

export function preparaVidrios(w){const L=w.ventanas||[];w.vidriosG=rejilla(L,v=>v.w/2+.1);w.vidrioStamp=0;}
function matrizVidrio(v){if(v.rota)return M4.makeScale(0,0,0);E.set(0,v.giro?Math.PI/2:0,0);return M4.compose(P.set(v.x,v.y,v.z),Q.setFromEuler(E),S.set(v.w,v.h,1));}
// al montar el detalle de una zona: un solo lote con sus cristales (los rotos, a escala cero)
export function montaVidrios(w,t){const L=(w.ventanas||[]).filter(v=>v.t===t);t.vidrio=null;if(!L.length)return;
  const m=new THREE.InstancedMesh(PLANO.clone(),vidrio,L.length);L.forEach((v,i)=>{v.i=i;m.setMatrixAt(i,matrizVidrio(v));});
  m.computeBoundingSphere();m.renderOrder=3;m.matrixAutoUpdate=false;t.det.add(m);t.vidrio=m;}
function rompeUna(g,v,golpe){if(v.rota)return;v.rota=true;const m=v.t?.vidrio;if(m){m.setMatrixAt(v.i,matrizVidrio(v));m.instanceMatrix.needsUpdate=true;}
  const c=V.set(v.x,v.y,v.z);sfx.vidrio(c);if(c.distanceToSquared(g.cam.position)>90*90)return;
  // los trozos caen hacia donde iba el golpe
  const gx=golpe?.x||0,gz=golpe?.z||0;
  for(let j=0;j<16;j++){const a=rand(-.5,.5);g.fx.trozo(1,[v.x+(v.giro?0:a*v.w),v.y+rand(-.45,.45)*v.h,v.z+(v.giro?a*v.w:0)],[gx*rand(1,3)+rand(-1,1),rand(-.5,2),gz*rand(1,3)+rand(-1,1)],rand(.02,.07),1.6,'#bfe9f5',v.y-v.h/2-1.1);}}
// un disparo (o, d, hasta max) o una explosion en o (sin d): recorre solo las celdas que cruza
export function rompeRejilla(g,o,d,max){const w=g.w,G=w.vidriosG,s=++w.vidrioStamp;
  if(!d){for(let i=celda(o.x-4);i<=celda(o.x+4);i++)for(let j=celda(o.z-4);j<=celda(o.z+4);j++)for(const v of G.get(clave(i,j))||VACIA){if(v.q===s)continue;v.q=s;if(!v.rota&&(v.x-o.x)**2+(v.y-o.y)**2+(v.z-o.z)**2<16)rompeUna(g,v,null);}return;}
  let roto=false,i=celda(o.x),j=celda(o.z);const si=d.x>0?1:-1,sj=d.z>0?1:-1,ix=Math.abs(1/(d.x||1e-9)),iz=Math.abs(1/(d.z||1e-9));
  let tx=d.x?((d.x>0?i+1:i)*K-o.x)/d.x:Infinity,tz=d.z?((d.z>0?j+1:j)*K-o.z)/d.z:Infinity;
  for(let n=0;n<200;n++){
    for(const v of G.get(clave(i,j))||VACIA){if(v.q===s||v.rota)continue;v.q=s;
      const t=v.giro?(v.x-o.x)/d.x:(v.z-o.z)/d.z;
      if(!(t>0&&t<max)||Math.abs(o.y+t*d.y-v.y)>v.h/2||Math.abs(v.giro?o.z+t*d.z-v.z:o.x+t*d.x-v.x)>v.w/2)continue;
      rompeUna(g,v,d);roto=true;}
    const t=Math.min(tx,tz);if(t>max)break;if(tx<tz){tx+=K*ix;i+=si;}else{tz+=K*iz;j+=sj;}}return roto;}
// quien salta o pasa por una ventana se lleva el cristal por delante
export function atraviesa(g,e){const G=g.w.vidriosG;if(!G)return;const p=e.pos;
  for(const v of enCelda(G,p.x,p.z)){if(v.rota)continue;const n=v.giro?p.x-v.x:p.z-v.z,l=v.giro?p.z-v.z:p.x-v.x;
    if(Math.abs(n)<(e.r||.35)+.08&&Math.abs(l)<v.w/2&&p.y<v.y+v.h/2&&p.y+(e.h||1.8)>v.y-v.h/2)rompeUna(g,v,V.set(v.giro?-Math.sign(n):0,0,v.giro?0:-Math.sign(n)).clone());}}

// ---------- puertas ----------
// hoja de 1,3 x 2,3 m con su bisagra en el origen: largueros, dos cuarterones a cada lado y pomo
let HOJA=null;
function hoja(){if(HOJA)return HOJA;const L=[],pieza=(x0,x1,y0,y1,z,gr,c)=>{const b=new THREE.BoxGeometry(x1-x0,y1-y0,gr);b.translate((x0+x1)/2,(y0+y1)/2,z);
    const n=b.attributes.position.count,C=new Float32Array(n*3);for(let i=0;i<n;i++)C.set(c,i*3);b.setAttribute('color',new THREE.BufferAttribute(C,3));L.push(b);};
  const MAD=[.82,.6,.42],OSC=[.58,.4,.28],POMO=[.35,.3,.22],W=1.3,H=2.3;
  pieza(.01,W-.01,0,H,0,.045,MAD);
  for(const z of[-1,1]){const q=z*.024;
    // marco en relieve y dos cuarterones
    pieza(.02,.12,0,H,q,.012,OSC);pieza(W-.12,W-.02,0,H,q,.012,OSC);pieza(.12,W-.12,H-.12,H-.02,q,.012,OSC);pieza(.12,W-.12,.02,.2,q,.012,OSC);pieza(.12,W-.12,1.02,1.12,q,.012,OSC);
    pieza(.22,W-.22,1.24,H-.24,q,.008,MAD);pieza(.22,W-.22,.32,.9,q,.008,MAD);
    pieza(W-.2,W-.12,.95,1.03,z*.05,.05,POMO);pieza(W-.215,W-.105,.96,1.02,z*.08,.02,POMO);}
  // bisagras
  for(const y of[.25,1.15,2.05])pieza(-.02,.03,y,y+.14,0,.06,POMO);
  HOJA=mergeGeometries(L.map(g=>g.index?g.toNonIndexed():g));return HOJA;}
export const DIM_HOJA=[1.3,2.3];
// a qué lado se abre: siempre hacia dentro del edificio
function angulo(d){const k=d.k*Math.PI*.48;return d.nx?-Math.PI/2+(d.dentro>0?k:-k):(d.dentro>0?-k:k);}
function matrizPuerta(d){E.set(0,angulo(d),0);return M4.compose(P.set(d.nx?d.x:d.x-d.w/2,d.y,d.nx?d.z-d.w/2:d.z),Q.setFromEuler(E),S.set(d.w/DIM_HOJA[0],d.h/DIM_HOJA[1],1));}
// caja de choque de la puerta cerrada (la madera se atraviesa a tiros, como en el resto del mapa)
function cajaPuerta(d){const a=d.w/2,e=.06;return d.nx?{x0:d.x-e,x1:d.x+e,z0:d.z-a,z1:d.z+a,y0:d.y,y1:d.y+d.h,m:'madera'}:{x0:d.x-a,x1:d.x+a,z0:d.z-e,z1:d.z+e,y0:d.y,y1:d.y+d.h,m:'madera'};}
// estado inicial: una de cada cuatro, abierta. Sale igual en los dos ordenadores.
export function preparaPuertas(w){const L=w.puertas||[];for(const d of L){d.ab=((d.id*2654435761)>>>0)%100<25;d.k=d.ab?1:0;d.caja=cajaPuerta(d);if(!d.ab)w.boxes.push(d.caja);}
  w.puertasG=rejilla(L,d=>d.w/2+.2);}
export function montaPuertas(w,t){const L=(w.puertas||[]).filter(d=>d.t===t);t.puertasM=null;if(!L.length)return;
  const m=new THREE.InstancedMesh(hoja().clone(),w.mat('madera'),L.length);L.forEach((d,i)=>{d.i=i;m.setMatrixAt(i,matrizPuerta(d));});
  m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();m.boundingSphere.radius+=2;m.matrixAutoUpdate=false;t.det.add(m);t.puertasM=m;}
const moviendo=new Set();
export const Puertas={
  avisa:null,
  // la puerta a la que mira el jugador, a menos de 2,4 m
  mirada(g){const G=g.w.puertasG;if(!G)return null;const c=g.cam.position,p=g.p.pos,f=V.set(0,0,-1).applyQuaternion(g.cam.quaternion);let b=null,bs=1e9;
    for(const d of enCelda(G,p.x,p.z)){const dm=Math.hypot(d.x-p.x,d.z-p.z);if(dm>2.4||Math.abs(d.y-p.y)>1.6)continue;
      const dx=d.x-c.x,dy=d.y+1.05-c.y,dz=d.z-c.z,l=Math.hypot(dx,dy,dz),a=Math.acos(clamp((dx*f.x+dy*f.y+dz*f.z)/l,-1,1)),s=a*2.5+dm*.4;
      if((a<.75||dm<.9)&&s<bs){bs=s;b=d;d.dm=dm;}}return b;},
  // abre o cierra. No se cierra sobre nadie que esté en el hueco (salvo si lo manda el otro ordenador).
  alterna(g,d,quien,remoto){const w=g.w;
    if(d.ab&&!remoto){const c=d.caja;for(const e of g.ents)if(e.alive&&!e.fase&&e.pos.x+(e.r||.35)>c.x0&&e.pos.x-(e.r||.35)<c.x1&&e.pos.z+(e.r||.35)>c.z0&&e.pos.z-(e.r||.35)<c.z1&&e.pos.y<c.y1&&e.pos.y+1.8>c.y0){if(quien?.player)g.ui.toast('Hay alguien en la puerta');return false;}}
    d.ab=!d.ab;if(d.ab)w.quita(d.caja);else w.pon(d.caja);moviendo.add(d);
    const pos=V.set(d.x,d.y+1,d.z);d.ab?sfx.click(380,.75,pos):sfx.click(240,.95,pos);
    if(!remoto)this.avisa?.(d);return true;},
  // los bots abren las puertas cerradas que tienen delante
  empuja(g,e){const G=g.w.puertasG;if(!G)return;for(const d of enCelda(G,e.pos.x,e.pos.z))if(!d.ab&&Math.hypot(d.x-e.pos.x,d.z-e.pos.z)<1.25&&Math.abs(d.y-e.pos.y)<1.2)this.alterna(g,d,e,false);},
  // una explosión cerca las abre de golpe
  explota(g,o){const G=g.w.puertasG;if(!G)return;for(const d of enCelda(G,o.x,o.z))if(!d.ab&&Math.hypot(d.x-o.x,d.z-o.z)<3.5&&Math.abs(d.y-o.y)<2.5)this.alterna(g,d,null,false);},
  update(dt){for(const d of moviendo){const meta=d.ab?1:0;d.k+=clamp(meta-d.k,-dt*2.8,dt*2.8);const m=d.t?.puertasM;if(m){m.setMatrixAt(d.i,matrizPuerta(d));m.instanceMatrix.needsUpdate=true;}if(d.k===meta)moviendo.delete(d);}},
  limpia(){moviendo.clear();this.avisa=null;}
};
