// Personajes hechos fuera (Blender) que se cuelgan del esqueleto del juego, asi usan las mismas animaciones.
// "Polish soldier" (https://skfb.ly/oHxtJ) de buh, licencia CC BY 4.0 (hay que citarlo: ver CREDITOS.md).
// Preparado en Blender: brazos colgando como los del juego, sin su fusil, 31.000 triangulos y texturas de 1K.
import {THREE} from './util.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import bin from '../recursos/soldado.glb';
import {HUESOS,registraImportado} from './character.js';
// hueso del modelo (por su numero) -> hueso del juego. Su lado +x es el izquierdo; al girarlo 180 grados queda en -x como el nuestro
function hueso(n){const m=String(n).match(/Bone\.?(\d{3})/),k=m?+m[1]:-1;
  if(k<=1)return'hips';if(k===2)return'spine';if(k===3||k===6||k===35)return'chest';if(k===4)return'neck';if(k===5)return'head';
  if(k===7)return'thL';if(k===8)return'shL';if(k===9)return'ftL';if(k===10)return'thR';if(k===11)return'shR';if(k===12)return'ftR';
  if(k===13)return'uaL';if(k===14)return'faL';if(k<35)return'haL';if(k===36)return'uaR';if(k===37)return'faR';return'haR';}
let P=null;export let SOLDADO=null;
// piezas listas para Character: {m, g (posicion, normal, uv, skinIndex/skinWeight con nuestros huesos), mat}
export function precargaImportados(){const BI=HUESOS;return P||(P=new Promise(ok=>{const b=bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength);
  new GLTFLoader().parse(b,'',gl=>{try{SOLDADO=prepara(gl,BI);registraImportado('polaco',SOLDADO);}catch(e){console.warn('soldado',e);}ok(SOLDADO);},e=>{console.warn('soldado',e);ok(null);});}));}
function prepara(gl,BI){const L=[],R=new THREE.Matrix4().makeRotationY(Math.PI);gl.scene.updateMatrixWorld(true);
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
  return L;}
