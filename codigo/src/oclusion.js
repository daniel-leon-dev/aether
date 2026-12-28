// Oclusion ambiental en pantalla: oscurece un poco las esquinas, el pie de las paredes, los huecos y el
// contacto de cada cosa con el suelo, que es lo que hace que un mapa deje de parecer hecho de cajas sueltas.
// Se dibuja la profundidad del mapa a media resolucion, se mira cuanto tapa lo de alrededor de cada punto,
// se difumina respetando los bordes y se multiplica sobre la imagen antes de pintar el arma.
// Solo con los graficos en medio o alto; en bajo no se hace nada. Por ahora se usa en la isla del battle royale.
import {THREE} from './util.js';
import {S} from './save.js';
const CAPA=5;
let P=null,cuenta=0;
const V=()=>({value:null});
function prepara(){
  const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();q.frustumCulled=false;sc.add(q);
  const M=(u,f,o={})=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,...o,
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f});
  // de profundidad a posicion en la camara
  const POS=`uniform sampler2D d;uniform mat4 ip;vec3 pos(vec2 q){float z=texture2D(d,q).r;vec4 v=ip*vec4(q*2.-1.,z*2.-1.,1.);return v.xyz/v.w;}`;
  return{cam,q,sc,w:0,h:0,rt:null,a:null,b:null,
    prof:new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}),
    ao:M({d:V(),ip:{value:new THREE.Matrix4()},py:{value:1},px:{value:new THREE.Vector2()},R:{value:.9},F:{value:60},N:{value:12}},POS+`
uniform float py,R,F;uniform vec2 px;uniform int N;
void main(){float z=texture2D(d,u).r;if(z>.99999){gl_FragColor=vec4(1.);return;}
  vec3 p=pos(u);float dist=-p.z;if(dist>F){gl_FragColor=vec4(1.);return;}
  // normal con el vecino mas cercano en profundidad de cada lado (asi no se inventa bordes)
  vec3 a=pos(u+vec2(px.x,0.))-p,b=p-pos(u-vec2(px.x,0.)),c=pos(u+vec2(0.,px.y))-p,e=p-pos(u-vec2(0.,px.y));
  vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
  float r=R*(.75+.25*smoothstep(8.,30.,dist)),rp=min(r*py/dist,.12),g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,o=0.;
  for(int i=0;i<16;i++){if(i>=N)break;float t=(float(i)+.5)/float(N),an=g+float(i)*2.39996;
    vec2 s=u+vec2(cos(an),sin(an))*rp*sqrt(t)*vec2(px.x/px.y,1.);
    vec3 v=pos(s)-p;float vv=dot(v,v),vn=dot(v,n)/sqrt(vv+1e-4);
    o+=max(vn-.15,0.)*max(1.-vv/(r*r),0.);}
  o=o/float(N);float k=1.-smoothstep(F*.6,F,dist);
  gl_FragColor=vec4(vec3(pow(clamp(1.-o*4.2*k,0.,1.),1.25)),1.);}`),
    // difuminado de dos pasadas que no mezcla lo de delante con lo de detras
    borra:M({t:V(),d:V(),ip:{value:new THREE.Matrix4()},p:{value:new THREE.Vector2()}},POS+`
uniform sampler2D t;uniform vec2 p;
void main(){float z0=-pos(u).z,s=0.,w=0.;
  for(int i=-3;i<=3;i++){vec2 q=u+p*float(i)*1.5;float z=-pos(q).z,k=exp(-float(i*i)*.12)*max(0.,1.-abs(z-z0)/(z0*.05+.05));s+=texture2D(t,q).r*k;w+=k;}
  gl_FragColor=vec4(vec3(s/max(w,1e-4)),1.);}`),
    // multiplica sobre lo que ya hay en pantalla: el destino queda por la oclusion
    pon:M({t:V(),f:{value:1}},`uniform sampler2D t;uniform float f;void main(){gl_FragColor=vec4(vec3(mix(1.,texture2D(t,u).r,f)),1.);}`,
      {transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor})};
}
// marca lo que es solido y opaco: ni cristales, ni humo, ni particulas, ni hojas recortadas, ni el agua
function marca(scene){
  scene.traverse(o=>{if(!o.isMesh||o.userData.aoVisto===o.material)return;o.userData.aoVisto=o.material;
    const L=Array.isArray(o.material)?o.material:[o.material];
    const ok=L.every(m=>m&&!m.transparent&&!m.alphaTest&&!m.alphaMap&&!m.isShaderMaterial&&!m.isMeshDepthMaterial&&m.depthWrite!==false&&m.visible!==false&&m.colorWrite!==false&&!m.userData?.sinAO);
    if(ok)o.layers.enable(CAPA);else o.layers.disable(CAPA);});
}
// R: renderer; scene y camara del jugador. Va justo despues de dibujar el mapa y antes del arma
export function oclusion(R,scene,cam,o={}){
  const q=S.set.q;if(!(q>0))return;
  P||(P=prepara());const cv=R.domElement,w=Math.max(1,cv.width>>1),h=Math.max(1,cv.height>>1);
  if(P.w!==w||P.h!==h){P.rt?.dispose();P.a?.dispose();P.b?.dispose();
    P.rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:true});P.rt.depthTexture=new THREE.DepthTexture(w,h);P.rt.depthTexture.type=THREE.FloatType;
    const op={depthBuffer:false,type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};P.a=new THREE.WebGLRenderTarget(w,h,op);P.b=new THREE.WebGLRenderTarget(w,h,op);P.w=w;P.h=h;}
  if(cuenta++%30===0)marca(scene);
  // profundidad del mapa a media resolucion, solo con lo marcado
  const fondo=scene.background,ov=scene.overrideMaterial,mask=cam.layers.mask,prev=R.getRenderTarget(),tm=R.toneMapping;
  scene.background=null;scene.overrideMaterial=P.prof;cam.layers.set(CAPA);
  // la sombra de rincones se apaga a o.lejos metros: la profundidad solo se dibuja hasta ahi (antes salia la isla entera)
  const f0=cam.far,lej=(o.lejos||60)*1.3;if(f0>lej){cam.far=lej;cam.updateProjectionMatrix();}
  R.setRenderTarget(P.rt);R.clear(true,true,false);R.render(scene,cam);
  scene.background=fondo;scene.overrideMaterial=ov;cam.layers.mask=mask;R.toneMapping=THREE.NoToneMapping;
  const D=P.rt.depthTexture,ip=cam.projectionMatrixInverse,pasa=(m,rt)=>{P.q.material=m;R.setRenderTarget(rt);R.render(P.sc,P.cam);};
  const A=P.ao.uniforms;A.d.value=D;A.ip.value.copy(ip);A.py.value=cam.projectionMatrix.elements[5]*.5;A.px.value.set(1/w,1/h);A.R.value=o.radio||.9;A.F.value=o.lejos||60;A.N.value=q>1?12:8;
  pasa(P.ao,P.a);
  const B=P.borra.uniforms;B.d.value=D;B.ip.value.copy(ip);
  if(cam.far!==f0){cam.far=f0;cam.updateProjectionMatrix();}
  B.t.value=P.a.texture;B.p.value.set(1/w,0);pasa(P.borra,P.b);
  B.t.value=P.b.texture;B.p.value.set(0,1/h);pasa(P.borra,P.a);
  P.pon.uniforms.t.value=P.a.texture;P.pon.uniforms.f.value=o.fuerza??1;pasa(P.pon,prev);
  R.toneMapping=tm;
}
