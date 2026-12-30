// Arboles y rocas de Quaternius (Stylized Nature MegaKit, CC0) y rocas y arbustos de Kenney (Nature Kit, CC0) para la isla.
// recursos/naturaleza.bin lo hace herramientas/empaqueta_naturaleza.py: una cabecera JSON con las piezas y los datos
// (posicion y uv en float16, normales en int8, color por vertice en los de Kenney). Las texturas van a 512 px en webp.
import {THREE} from './util.js';
// (el binario y las texturas los importa importados.js, para que las pruebas en node puedan cargar isla.js)
// NAT.m[modelo] = [{g,mat}] ; NAT.bb[modelo] = caja del modelo ; listo cuando se ha leido
export const NAT={m:{},bb:{},listo:false};
export const ARBOLES=['CommonTree_1','CommonTree_2','CommonTree_3','CommonTree_4','CommonTree_5'],PINOS=['Pine_1','Pine_2','Pine_3','Pine_4','Pine_5'];
export const ROCAS_Q=['Rock_Medium_1','Rock_Medium_2','Rock_Medium_3'],ROCAS_K=['rock_largeA','rock_largeB','rock_largeC','rock_largeD','rock_largeE','rock_largeF'];
export const ARBUSTOS=['plant_bushLarge','plant_bushDetailed','plant_bush'];
const tex=u=>{const t=new THREE.TextureLoader().load(u);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
let MATS=null;
function mats({tCorteza,tHojas,tPino,tRoca}){if(MATS)return MATS;
  const hoja=t=>new THREE.MeshStandardMaterial({map:tex(t),alphaTest:.45,side:THREE.DoubleSide,roughness:.9});
  return MATS={Bark_NormalTree:new THREE.MeshStandardMaterial({map:tex(tCorteza),roughness:.95}),Leaves_NormalTree:hoja(tHojas),Leaves_Pine:hoja(tPino),
    Rocks:new THREE.MeshStandardMaterial({map:tex(tRoca),roughness:.92}),color:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,flatShading:true})};}
export function leeNaturaleza(bin,T){if(NAT.listo)return;const b=bin.buffer,o=bin.byteOffset,l=new DataView(b,o).getUint32(0,true);
  const cab=JSON.parse(new TextDecoder().decode(new Uint8Array(b,o+4,l))),D=o+4+l,M=mats(T),f16=THREE.DataUtils.fromHalfFloat;
  const h16=(off,n)=>{const u=new Uint16Array(b.slice(D+off,D+off+n*2)),r=new Float32Array(n);for(let i=0;i<n;i++)r[i]=f16(u[i]);return r;};
  for(const e of cab){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(h16(e.p,e.n*3),3));
    const nr=new Int8Array(b.slice(D+e.nr,D+e.nr+e.n*3)),N=new Float32Array(e.n*3);for(let i=0;i<N.length;i++)N[i]=nr[i]/127;g.setAttribute('normal',new THREE.BufferAttribute(N,3));
    if(e.uv!=null)g.setAttribute('uv',new THREE.BufferAttribute(h16(e.uv,e.n*2),2));
    if(e.c!=null)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(new Uint8Array(b.slice(D+e.c,D+e.c+e.n*3))).map(v=>(v/255)**2.2),3));// los colores van en sRGB y el material trabaja en lineal
    g.setIndex(new THREE.BufferAttribute(e.i32?new Uint32Array(b.slice(D+e.ix,D+e.ix+e.i*4)):new Uint16Array(b.slice(D+e.ix,D+e.ix+e.i*2)),1));
    g.computeBoundingBox();g.userData.keep=1;(NAT.m[e.m]||(NAT.m[e.m]=[])).push({g,mat:M[e.mat]||M.color});
    const bb=NAT.bb[e.m]||(NAT.bb[e.m]=new THREE.Box3());bb.union(g.boundingBox);}
  NAT.listo=true;}
// el mismo numero al azar para la misma posicion (lo usan el dibujo y el choque)
export const azar=(x,z,k=0)=>{const s=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return s-Math.floor(s);};
// roca i: modelo, giro (en cuartos de vuelta, asi su caja de choque es exacta), escala y caja en el mundo
export function rocaForma(x,y,z,s){if(!NAT.listo)return null;const kq=azar(x,z,1)<.7,L=kq?ROCAS_Q:ROCAS_K,n=L[Math.floor(azar(x,z,2)*L.length)],bb=NAT.bb[n],
  q=Math.floor(azar(x,z,3)*4),bw=bb.max.x-bb.min.x,bd=bb.max.z-bb.min.z,k=2.1*s/Math.max(bw,bd),cx=(bb.min.x+bb.max.x)/2*k,cz=(bb.min.z+bb.max.z)/2*k,
  c=Math.cos(q*Math.PI/2),sn=Math.sin(q*Math.PI/2),w=(q%2?bd:bw)*k,d=(q%2?bw:bd)*k,y0=y-.3*s-bb.min.y*k;
  return{n,k,yaw:q*Math.PI/2,x,y:y0,z,cx:x+cx*c+cz*sn,cz:z-cx*sn+cz*c,w,d,h:(bb.max.y-bb.min.y)*k,suelo:y-.3*s};}
