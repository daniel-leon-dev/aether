// Sombras de los personajes sobre el mapa. La sombra del sol es estatica (se calcula al cargar),
// asi que los soldados, los zombis y sus armas se dibujan aparte, vistos desde el sol, en un mapa
// de profundidad pequeño que sigue a la camara. Los materiales del mapa lo leen y quitan luz directa.
import {THREE} from './util.js';
import {S} from './save.js';
const CAPA=3,LADO=18,TAM=1024;
export const CS={tex:{value:null},mat:{value:new THREE.Matrix4()},on:{value:0}};
let rt=null,cam=null,mat=null,cuenta=0;
const V=new THREE.Vector3(),F=new THREE.Vector3(),M=new THREE.Matrix4();
// se llama desde onBeforeCompile de los materiales del mapa
export function sombraPersonajes(s){
  s.uniforms.uCsT=CS.tex;s.uniforms.uCsM=CS.mat;s.uniforms.uCsOn=CS.on;
  s.vertexShader='varying vec3 vCsW;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvCsW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=`uniform sampler2DShadow uCsT;uniform mat4 uCsM;uniform float uCsOn;varying vec3 vCsW;
float sombraCs(){if(uCsOn<.5)return 0.;vec4 p=uCsM*vec4(vCsW,1.);vec3 q=p.xyz*.5+.5;vec2 b=min(q.xy,1.-q.xy);if(b.x<0.||b.y<0.||q.z>1.)return 0.;
  // filtrado por hardware (cada muestra ya mezcla cuatro texeles) en un aspa de cinco: borde suave sin dientes
  float t=1.2/${TAM}.,z=q.z-.0005,l=texture(uCsT,vec3(q.xy,z))*2.+texture(uCsT,vec3(q.xy+vec2(t,t),z))+texture(uCsT,vec3(q.xy+vec2(-t,t),z))+texture(uCsT,vec3(q.xy+vec2(t,-t),z))+texture(uCsT,vec3(q.xy-vec2(t,t),z));
  return (1.-l/6.)*smoothstep(0.,.08,min(b.x,b.y));}
`+s.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float cs=sombraCs();reflectedLight.directDiffuse*=1.-cs*.88;reflectedLight.directSpecular*=1.-cs;}');
}
function prepara(){
  rt=new THREE.WebGLRenderTarget(TAM,TAM,{depthBuffer:true});
  rt.depthTexture=new THREE.DepthTexture(TAM,TAM);rt.depthTexture.type=THREE.UnsignedIntType;
  rt.depthTexture.minFilter=rt.depthTexture.magFilter=THREE.LinearFilter;rt.depthTexture.compareFunction=THREE.LessEqualCompare;
  cam=new THREE.OrthographicCamera(-LADO,LADO,LADO,-LADO,.5,160);cam.layers.set(CAPA);cam.matrixAutoUpdate=false;cam.matrixWorldAutoUpdate=false;
  mat=new THREE.MeshBasicMaterial({colorWrite:false});
  CS.tex.value=rt.depthTexture;
}
// marca para la pasada todas las mallas de los personajes (y lo que llevan en las manos)
function marca(scene){
  for(const o of scene.children){if(!o.userData.personaje)continue;
    o.traverse(m=>{if(!(m.isMesh||m.isSkinnedMesh)||m.isInstancedMesh)return;const x=m.material;if(!x||x.isShaderMaterial||x.transparent||x.isMeshBasicMaterial)return;m.layers.enable(CAPA);});}
}
// en la pantalla de carga: una pasada con el material de la sombra para que su shader (con huesos) ya exista
// cuando el primer bot salte del avion; si no, se compilaba entonces y la imagen se paraba un momento
export function calientaSombras(R,scene,vista){if(!(S.set.q>0))return;if(!rt)prepara();const ov=scene.overrideMaterial,prev=R.getRenderTarget(),fondo=scene.background;
  scene.background=null;scene.overrideMaterial=mat;R.setRenderTarget(rt);try{R.render(scene,vista);}finally{scene.overrideMaterial=ov;scene.background=fondo;R.setRenderTarget(prev);}}
// R: renderer, scene, camara del jugador, direccion hacia el sol
export function sombrasPersonajes(R,scene,vista,sol){
  if(!(S.set.q>0)||!sol){CS.on.value=0;return;}
  if(!rt)prepara();
  if(cuenta++%15===0)marca(scene);
  // centro un poco por delante de la camara, encajado en la rejilla del mapa para que no tiemble
  vista.getWorldDirection(F);F.y=0;F.normalize();V.copy(vista.position).addScaledVector(F,LADO*.45);
  const paso=LADO*2/TAM;cam.position.copy(sol).multiplyScalar(80).add(V);cam.lookAt(V);cam.updateMatrix();
  M.copy(cam.matrix).invert();const e=M.elements;e[12]=Math.round(e[12]/paso)*paso;e[13]=Math.round(e[13]/paso)*paso;
  cam.matrixWorldInverse.copy(M);cam.matrixWorld.copy(M).invert();
  const fondo=scene.background,ov=scene.overrideMaterial,au=R.autoClear,prev=R.getRenderTarget();
  scene.background=null;scene.overrideMaterial=mat;R.setRenderTarget(rt);R.clear(true,true,false);
  R.render(scene,cam);
  scene.background=fondo;scene.overrideMaterial=ov;R.setRenderTarget(prev);R.autoClear=au;
  CS.mat.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);CS.on.value=1;
}
