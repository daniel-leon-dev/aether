// Personajes hechos fuera (Blender) que se cuelgan del esqueleto del juego, asi usan las mismas animaciones.
// "Polish soldier" (https://skfb.ly/oHxtJ) de buh, licencia CC BY 4.0 (hay que citarlo: ver CREDITOS.md).
// "Forest soldier (outdated)" (https://skfb.ly/oRSxq) de buh, licencia CC BY 4.0.
// Preparados en Blender: brazos colgando como los del juego, sin fusil, ~30.000 triangulos y texturas de 1K.
// Cada modelo trae sus articulaciones (hombros, codos, rodillas...) para doblar por donde toca aunque sea mas alto o mas bajo.
import {THREE} from './util.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import binPol from '../recursos/soldado.glb';
import binBos from '../recursos/bosque.glb';
import binRob from '../recursos/robot.glb';
import binCal from '../recursos/caldera.glb';
import binLla from '../recursos/llanero-estelar.glb';
import binCasas from '../recursos/casas-kit.glb';
import binEdif from '../recursos/edificios-q.bin';
import {leeEdificios} from './edificios-q.js';
import {leeNaturaleza} from './naturaleza-modelos.js';
import binNat from '../recursos/naturaleza.bin';
import tCorteza from '../recursos/nat-corteza.webp';
import tHojas from '../recursos/nat-hojas.webp';
import tPino from '../recursos/nat-pino.webp';
import tRoca from '../recursos/nat-roca.webp';
import {GEO as GEO_CASAS} from './casas-kit.js';
import {ARMAS_IMP} from './armas-importadas.js';
import {HUESOS,HUESO_Y,registraImportado} from './character.js';
// hueso del modelo (por su numero) -> hueso del juego. Su lado +x es el izquierdo; al girarlo 180 grados queda en -x como el nuestro
function hueso(n){const m=String(n).match(/Bone\.?(\d{3})/),k=m?+m[1]:-1;
  if(k<=1)return'hips';if(k===2)return'spine';if(k===3||k===6||k===35)return'chest';if(k===4)return'neck';if(k===5)return'head';
  if(k===7)return'thL';if(k===8)return'shL';if(k===9)return'ftL';if(k===10)return'thR';if(k===11)return'shR';if(k===12)return'ftR';
  if(k===13)return'uaL';if(k===14)return'faL';if(k<35)return'haL';if(k===36)return'uaR';if(k===37)return'faR';return'haR';}
let P=null;
// hueso del juego -> numero del hueso del modelo que marca esa articulacion
const ART={spine:2,chest:3,neck:4,head:5,uaL:13,faL:14,haL:15,uaR:36,faR:37,haR:38,thL:7,shL:8,ftL:9,thR:10,shR:11,ftR:12};
// piezas listas para Character: {m, g (posicion, normal, uv, skinIndex/skinWeight con nuestros huesos), mat}
const carga=(k,bin)=>new Promise(ok=>{const b=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);
  new GLTFLoader().parse(b,'',gl=>{try{registraImportado(k,prepara(gl,HUESOS));}catch(e){console.warn(k,e);}ok();},e=>{console.warn(k,e);ok();});});
// armas: el GLB viene con el cañon hacia +x; se gira a -z, se escala a su largo y la empuñadura cae donde la de la Cobra
// ajusta: el modelo se escala para que de la mano a la boca mida lo mismo que el arma del juego (en unidades del modelo de Blender: adelante y arriba)
const ARMAS={'llanero|estelar':{bin:binLla,eje:'y',ajusta:{mano:[-1.1,-.15],boca:[3.77,.4],fore:[2.35,.1],mira:.93},mats:{Steel:{c:.3,r:.42,m:.7},SteelDark:{c:.09,r:.4},Material:{e:.3}},a:{muzzle:[.702,.0725],rail:[.03,.102],sight:.13,under:[.3,.032],fore:[.26,.032],grip:[-.135,.004],mag:[.05,.02],charm:[-.1,.03],eject:[.035,.07]}},
  vaporera:{bin:binCal,largo:.34,mano:[-160,-40],a:{muzzle:[.241,.04],rail:[.06,.085],sight:.085,under:[.1,.0],fore:[-.03,-.035],grip:[-.05,-.02],mag:[0,-.02],charm:[-.09,-.01],eject:[.03,.07]}}};
// casas del kit de ElegantCrow: una malla por casa y la textura comun (las monta isla.js)
const cargaCasas=()=>new Promise(ok=>{const b=binCasas.buffer.slice(binCasas.byteOffset,binCasas.byteOffset+binCasas.byteLength);
  new GLTFLoader().parse(b,'',g=>{g.scene.updateMatrixWorld(true);g.scene.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);for(const k of Object.keys(geo.attributes))if(!['position','normal','uv'].includes(k))geo.deleteAttribute(k);GEO_CASAS[o.name]=geo;GEO_CASAS.tex=o.material.map;});ok();},e=>{console.warn('casas-kit',e);ok();});});
const cargaArma=(id,q)=>new Promise(ok=>{const b=q.bin.buffer.slice(q.bin.byteOffset,q.bin.byteOffset+q.bin.byteLength);
  new GLTFLoader().parse(b,'',gl=>{try{const s=gl.scene;s.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(s),L=[];let k,df,dy;
    const j=q.ajusta;
    if(j){const a={...q.a};k=(a.muzzle[0]-a.grip[0])/(j.boca[0]-j.mano[0]);df=a.grip[0]-j.mano[0]*k;dy=a.grip[1]-j.mano[1]*k;
      const P=([f,u])=>[f*k+df,u*k+dy];a.muzzle=P(j.boca);a.fore=P(j.fore);a.sight=j.mira*k+dy;a.rail=[a.rail[0],a.sight-.02];q.a=a;}
    else{k=q.largo/(bb.max.x-bb.min.x);df=q.a.grip[0]-q.mano[0]*k;dy=q.a.grip[1]-q.mano[1]*k;}
    // la mano del modelo va al punto de agarre del arma del juego. eje x: el cañon mira a +x y se gira; eje y (de Blender): ya mira a -z
    const M=q.eje==='y'?new THREE.Matrix4().makeTranslation(0,dy,-df).multiply(new THREE.Matrix4().makeScale(k,k,k)):new THREE.Matrix4().makeRotationY(Math.PI/2).multiply(new THREE.Matrix4().makeTranslation(df,dy,0)).multiply(new THREE.Matrix4().makeScale(k,k,k));
    s.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.applyMatrix4(M);g.userData.keep=1;const m=o.material.clone();m.userData.keep=1;const t=q.mats?.[m.name];if(t){if(t.c!=null)m.color.setScalar(t.c);if(t.r!=null)m.roughness=t.r;if(t.m!=null)m.metalness=t.m;if(t.e!=null)m.emissiveIntensity=t.e;}L.push([g,m]);});
    const v=([f,y])=>new THREE.Vector3(0,y,-f);
    ARMAS_IMP[id]=()=>{const o=new THREE.Group();for(const[g,m]of L){const me=new THREE.Mesh(g,m);me.userData.keep=1;me.castShadow=true;o.add(me);}o.userData={a:q.a,muzzle:v(q.a.muzzle),grip:v(q.a.grip),fore:v(q.a.fore),sightY:q.a.sight,id};return o;};
  }catch(e){console.warn(id,e);}ok();},e=>{console.warn(id,e);ok();});});
export function precargaImportados(){if(!P){try{leeEdificios(binEdif,THREE);}catch(e){console.warn('edificios',e);}try{leeNaturaleza(binNat,{tCorteza,tHojas,tPino,tRoca});}catch(e){console.warn('naturaleza',e);}}return P||(P=Promise.all([carga('polaco',binPol),carga('bosque',binBos),carga('robot',binRob),cargaCasas(),...Object.entries(ARMAS).map(([id,q])=>cargaArma(id,q))]));}
function prepara(gl,BI){const L=[];gl.scene.updateMatrixWorld(true);
  // articulaciones del modelo: la cabeza a la altura de la nuestra y girado para mirar a -z como los del juego
  const pos={};gl.scene.traverse(o=>{if(!o.isBone)return;const m=String(o.name).match(/Bone\.?(\d{3})/);if(m&&!pos[+m[1]])pos[+m[1]]=o.getWorldPosition(new THREE.Vector3());});
  const k=HUESO_Y/pos[5].y,R=new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeScale(k,k,k)),J={};
  for(const[n,i]of Object.entries(ART)){const v=pos[i].clone().applyMatrix4(R);J[n]=[v.x,v.y,v.z];}
  J.hips=[0,.97,(J.thL[2]+J.thR[2])/2];
  // las piezas rigidas (casco, mascara, cargadores, granadas) cuelgan de un hueso: van enteras con el hueso del juego que le toca
  gl.scene.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh)return;let b=o.parent;while(b&&!b.isBone)b=b.parent;const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.applyMatrix4(R);
    const n=g.attributes.position.count,j=BI[b?hueso(b.name):'chest'],I=new Uint16Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){I[i*4]=j;W[i*4]=1;}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.userData.keep=1;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.7);
    const mat=o.material.clone();mat.userData.keep=1;L.push({m:'importado',g,mat});});
  gl.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const g=o.geometry.clone();g.applyMatrix4(o.bindMatrix);g.applyMatrix4(R);
    const SI=g.attributes.skinIndex,SW=g.attributes.skinWeight,n=SI.count,I=new Uint16Array(n*4),W=new Float32Array(n*4),mapa=o.skeleton.bones.map(b=>BI[hueso(b.name)]);
    for(let i=0;i<n;i++){const acc={};for(let k=0;k<4;k++){const w=SW.getComponent(i,k);if(w>0){const j=mapa[SI.getComponent(i,k)];acc[j]=(acc[j]||0)+w;}}
      const q=Object.entries(acc).sort((a,b)=>b[1]-a[1]).slice(0,4),s=q.reduce((a,b)=>a+b[1],0)||1;q.forEach(([j,w],k)=>{I[i*4+k]=+j;W[i*4+k]=w/s;});if(!q.length){I[i*4]=BI.hips;W[i*4]=1;}}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.userData.keep=1;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.7);
    const mat=o.material.clone();mat.userData.keep=1;if(mat.map)mat.map.anisotropy=4;L.push({m:'importado',g,mat});});
  return{parts:L,J};}
