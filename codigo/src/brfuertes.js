// Cajas fuertes de la Batalla real: dentro de algunos edificios grandes hay una caja fuerte con un arma
// de las locas (RPG-7, Ballesta Nébula, Ciclón M134 o Eclipse) y protección de nivel 3 (botin.js, cajaFuerte).
// Se abre manteniendo F junto a la puerta: tarda y la alarma se oye desde lejos, así que atrae a otras escuadras.
// Cada caja se abre una vez. Salen en el mismo sitio en los dos ordenadores (mismo mapa y misma semilla).
import {THREE} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {AGUA} from './isla.js';

// abrir: segundos con F; alarma: hasta dónde llega el ruido; radio: lo cerca que hay que estar de la puerta
export const FUERTE={abrir:5,alarma:650,radio:1.35};
const AN=.95,AL=1.2,FO=.8;
// medidas de cada edificio (ancho y fondo, antes de girarlo)
const DIM={terminal:[23,17],casagrande:[12,10],bloque:[14,10],escuela:[24,14],central:[26,18],nave:[18,12],hangar:[24,16],barracon:[16,8]};
// dónde mira cada caja: 0 +z, 1 +x, 2 -z, 3 -x
const FR=[[0,1],[1,0],[0,-1],[-1,0]];

// busca sitio dentro de edificios grandes: suelo de la planta baja, sitio libre, techo encima y hueco delante
export function sitiosFuertes(w,G,r,n,sep){
  const out=[],lista=G.edificios.filter(e=>DIM[e.tipo]);
  // barajar con la semilla de la partida
  for(let i=lista.length;i-->1;){const j=r()*(i+1)|0;[lista[i],lista[j]]=[lista[j],lista[i]];}
  for(const e of lista){
    if(out.length>=n)break;
    if(out.some(f=>Math.hypot(f.x-e.x,f.z-e.z)<sep))continue;
    let[a,b]=DIM[e.tipo];if(e.r&1)[a,b]=[b,a];
    for(let k=0;k<24;k++){
      const x=e.x+(r()-.5)*(a-3.4),z=e.z+(r()-.5)*(b-3.4),y=w.suelo(x,e.y+1.2,z);
      if(Math.abs(y-e.y)>.45||y<AGUA+.5)continue;
      if(!w.free(x,y+.05,z,.8,1.5))continue;
      if(w.ray(x,y+1.6,z,0,1,0,16)>=16)continue;// a cielo abierto: no
      // de cara al lado con más hueco (por ahí se abre y se entra)
      let fr=-1,mx=0;for(let i=0;i<4;i++){const[dx,dz]=FR[i],d=w.ray(x,y+.8,z,dx,0,dz,7);if(d>mx){mx=d;fr=i;}}
      if(mx<2.2)continue;
      const[dx,dz]=FR[fr];if(!w.free(x+dx*1.3,y+.05,z+dz*1.3,.45,1.7))continue;
      out.push({x,y,z,fr,i:out.length,abierta:false});break;
    }
  }
  return out;
}

// dónde hay que ponerse para abrirla
export const delante=f=>({x:f.x+FR[f.fr][0]*1.15,z:f.z+FR[f.fr][1]*1.15});
export function junto(f,pos){const d=delante(f);return Math.hypot(pos.x-d.x,pos.z-d.z)<FUERTE.radio&&Math.abs(pos.y-f.y)<1.3;}

// ---------- modelo: acero verde oscuro, bisagras, rueda y piloto ----------
function caja(L,x,y,z,w,h,d,col){const g=new THREE.BoxGeometry(w,h,d);g.deleteAttribute('uv');g.translate(x,y,z);(L.get(col)||L.set(col,[]).get(col)).push(g);}
const malla=(L,metal)=>{const g=new THREE.Group();for(const[col,geos]of L){const m=new THREE.Mesh(mergeGeometries(geos),new THREE.MeshStandardMaterial({color:col,roughness:.42,metalness:metal}));m.castShadow=true;m.receiveShadow=true;g.add(m);}return g;};
export function fuerteModelo(f){
  const grupo=new THREE.Group(),L=new Map(),VERDE=0x34413a,OSCURO=0x1b1f1d,LATON=0xb08a3e;
  // cuerpo hueco por delante: fondo, laterales, techo y suelo
  caja(L,0,AL/2,-FO/2+.04,AN,AL,.08,VERDE);
  for(const s of[-1,1])caja(L,s*(AN/2-.04),AL/2,0,.08,AL,FO,VERDE);
  caja(L,0,AL-.04,0,AN,.08,FO,VERDE);caja(L,0,.04,0,AN,.08,FO,VERDE);
  caja(L,0,.5,0,AN-.16,.04,FO-.12,OSCURO);// balda
  for(const s of[-1,1])caja(L,s*(AN/2-.12),-.02,FO/2-.12,.12,.05,.12,OSCURO);// patas
  grupo.add(malla(L,.55));
  // la puerta gira por la bisagra de la izquierda
  const LP=new Map();
  caja(LP,AN/2-.02,AL/2,0,AN-.04,AL-.06,.09,VERDE);
  caja(LP,AN/2-.02,AL/2,.05,AN-.2,AL-.22,.02,0x2c3832);
  for(const y of[.25,AL-.25])caja(LP,.02,y,.02,.06,.16,.1,OSCURO);
  const puerta=malla(LP,.55);puerta.position.set(-AN/2,0,FO/2);grupo.add(puerta);
  // rueda de la combinación y tirador de tres radios
  const rueda=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.04,24),new THREE.MeshStandardMaterial({color:LATON,roughness:.3,metalness:.8}));
  rueda.rotation.x=Math.PI/2;rueda.position.set(AN/2-.02,AL*.62,.1);puerta.add(rueda);
  const tirador=new THREE.Group();tirador.position.set(AN/2+.18,AL*.42,.1);puerta.add(tirador);
  for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.025,.2,.025),rueda.material);b.rotation.z=i*Math.PI*2/3;b.position.set(Math.sin(i*Math.PI*2/3)*-.1,Math.cos(i*Math.PI*2/3)*.1,.03);tirador.add(b);}
  // piloto: rojo cerrada, ámbar abriéndose, verde abierta
  const piloto=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),new THREE.MeshBasicMaterial({color:0xff3b2a,toneMapped:false}));
  piloto.position.set(AN/2-.02,AL*.84,.1);puerta.add(piloto);
  grupo.position.set(f.x,f.y,f.z);grupo.rotation.y=[0,Math.PI/2,Math.PI,-Math.PI/2][f.fr];
  grupo.traverse(o=>{o.userData.keep=1;});
  grupo.userData={puerta,rueda,piloto};
  return grupo;
}
// caja de choque: el cuerpo (girado de cuarto en cuarto)
export function cajaChoque(f){const[a,b]=f.fr&1?[FO,AN]:[AN,FO];return{x0:f.x-a/2,x1:f.x+a/2,z0:f.z-b/2,z1:f.z+b/2,y0:f.y,y1:f.y+AL,m:'metal'};}
// cada fotograma: la puerta se abre poco a poco, la rueda gira mientras se fuerza y el piloto cambia de color
export function pintaFuerte(f,dt){
  const{puerta,rueda,piloto}=f.m.userData;
  if(f.cargando)rueda.rotation.y+=dt*7;
  const meta=f.abierta?-1.9:0;puerta.rotation.y+=(meta-puerta.rotation.y)*Math.min(1,dt*3);
  piloto.material.color.setHex(f.abierta?0x4dff7a:f.cargando?0xffb21f:0xff3b2a);
}
