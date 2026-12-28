// La noche del modo zombis: cielo con luna y nubes, niebla baja, suelo mojado, fuego, conos de farola,
// ciudad ardiendo al fondo y el acabado de la imagen (resplandor, color y viñeta).
import {THREE,rand} from './util.js';
import {glowTex,canvasTex} from './textures.js';
import {glowMat} from './world.js';
import {S} from './save.js';
const PI=Math.PI,LUNA=new THREE.Vector3(.5,.55,-.45).normalize(),L3=`vec3(${LUNA.toArray().map(v=>v.toFixed(4)).join(',')})`;
const RUIDO=`float hz(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=0.,k=.5;for(int i=0;i<4;i++){a+=nz(p)*k;p=p*2.03+17.1;k*=.5;}return a;}`;
// ---------- NIEBLA BAJA Y SUELO MOJADO ----------
// Va dentro de la niebla de three. Una densidad negativa (que da la misma niebla) avisa de que es de noche,
// asi los demas mapas no cambian aunque compartan materiales.
{const C=THREE.ShaderChunk;
  C.fog_pars_vertex=C.fog_pars_vertex.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogW;');
  C.fog_vertex=C.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogDepth = - mvPosition.z;vFogW=cameraPosition+transpose(mat3(viewMatrix))*mvPosition.xyz;');
  C.fog_pars_fragment=C.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vFogW;\n'+RUIDO);
  C.fog_fragment=C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',`vec3 fc=fogColor;
  #ifdef FOG_EXP2
  if(fogDensity<0.){vec3 rd=normalize(vFogW-cameraPosition);fc+=vec3(.15,.18,.25)*pow(max(dot(rd,${L3}),0.),6.);
    float al=exp(-max(vFogW.y,0.)*1.3)*smoothstep(-1.2,-.2,vFogW.y);if(al>.02){float n=nz(vFogW.xz*.15)*.65+nz(vFogW.xz*.47)*.35,b=al*(1.-exp(-max(vFogDepth-3.,0.)*.05))*smoothstep(.22,.74,n)*.72;fogFactor=1.-(1.-fogFactor)*(1.-b);fc+=vec3(.2,.22,.3)*b;}}
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fc, fogFactor );`);
  C.normal_fragment_maps+=`
  #if defined(SUELO) && defined(FOG_EXP2)
  normal=normalize(mix(normal,nonPerturbedNormal,charco));
  #endif`;
  C.roughnessmap_fragment+=`
  #if defined(SUELO) && defined(FOG_EXP2)
  float charco=0.;
  if(fogDensity<0.&&vFogW.y>-.4&&vFogW.y<.4){vec3 gn=normalize(cross(dFdx(vFogW),dFdy(vFogW)));if(abs(gn.y)>.9){float ch=nz(vFogW.xz*.21+4.)*.7+nz(vFogW.xz*.83)*.3,mo=smoothstep(.5,.6,ch);charco=mo*.94;roughnessFactor=mix(roughnessFactor*.7,.13,mo);diffuseColor.rgb*=mix(.82,.42,mo);}}
  #endif`;}
// ---------- CIELO ----------
function cielo(){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{T:{value:0},R:{value:0},P:{value:new THREE.Vector3()}},
  vertexShader:'varying vec3 d;uniform vec3 P;void main(){d=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*20.+P,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform float T,R;varying vec3 d;${RUIDO}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.),mo=dot(v,${L3});
    vec3 c=mix(vec3(.225,.235,.36),vec3(.03,.042,.115),pow(y,.45));
    // incendios lejanos en el horizonte
    float az=atan(v.z,v.x),fu=smoothstep(.45,.8,nz(vec2(az*1.9+3.,.5)))*exp(-abs(v.y)*7.)*(.85+.15*sin(T*1.7+az*5.));c+=vec3(.52,.2,.06)*fu;
    // estrellas
    vec2 q=vec2(az*60.,v.y*95.),ce=floor(q);float h=hz(ce);if(h>.965){float e=smoothstep(.34,.0,length(fract(q)-.5-.3*(vec2(hz(ce+3.),hz(ce+7.))-.5)));c+=vec3(.8,.88,1.)*e*(h-.965)*24.*smoothstep(.06,.4,v.y)*(.7+.3*sin(T*2.+h*900.));}
    // luna con manchas y halo
    float a=acos(clamp(mo,-1.,1.));vec3 ux=normalize(cross(${L3},vec3(0,1,0))),uy=cross(ux,${L3});vec2 lp=vec2(dot(v,ux),dot(v,uy))/.062;float disco=smoothstep(1.,.93,length(lp));
    c+=vec3(.42,.5,.72)*(exp(-a*9.)*.55+exp(-a*30.)*.5);float ma=smoothstep(.38,.7,fbm(lp*1.6+5.));c=mix(c,vec3(.98,.97,.9)*(1.-ma*.32)*(1.-.18*dot(lp,lp)),disco*step(0.,mo));
    // nubes que pasan, con el borde claro cerca de la luna
    if(v.y>.01){vec2 p=v.xz/(v.y+.16)*1.15+vec2(T*.012,T*.006);float n=fbm(p),k=smoothstep(.44,.74,n)*smoothstep(.0,.2,v.y);float bo=smoothstep(.44,.56,n)*(1.-smoothstep(.56,.74,n));
      vec3 nu=mix(vec3(.13,.14,.22),vec3(.06,.065,.12),smoothstep(.5,.8,n))+vec3(.5,.56,.72)*(exp(-a*4.)*.34+bo*exp(-a*5.)*.55)+vec3(.4,.15,.05)*exp(-v.y*8.)*.4;nu+=vec3(.75,.8,1.)*R*(.35+bo);c=mix(c,nu,k*.86);}
    c+=vec3(.25,.28,.4)*R*.35;gl_FragColor=vec4(c+(hz(gl_FragCoord.xy)-.5)/200.,1.);}`}));
  m.frustumCulled=false;m.renderOrder=-10;m.onBeforeRender=(r,s,c)=>m.material.uniforms.P.value.setFromMatrixPosition(c.matrixWorld);return m;}
// ---------- FUEGO, BRASAS Y FAROLAS ----------
const inst=(g,m,L)=>{const o=new THREE.InstancedMesh(g,m,L.length),M=new THREE.Matrix4();L.forEach(([x,y,z,s=1,h=s],i)=>o.setMatrixAt(i,M.makeScale(s,h,s).setPosition(x,y,z)));o.frustumCulled=false;return o;};
// plano que gira hacia la camara sin inclinarse; la escala va en la matriz de cada copia
const DE_PIE='varying vec2 u;varying float id,ds;void main(){u=uv;vec3 c=instanceMatrix[3].xyz;id=c.x*1.7+c.z*3.1;vec2 k=normalize(cameraPosition.xz-c.xz);vec3 p=c+vec3(k.y,0.,-k.x)*position.x*instanceMatrix[0][0]+vec3(0.,position.y*instanceMatrix[1][1],0.);vec4 q=viewMatrix*vec4(p,1.);ds=-q.z;gl_Position=projectionMatrix*q;}';
const plano=()=>new THREE.PlaneGeometry(1,1).translate(0,.5,0);
function llamas(L,T){return inst(plano(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{T},vertexShader:DE_PIE,
  fragmentShader:`uniform float T;varying vec2 u;varying float id,ds;${RUIDO}void main(){float t=T*1.7+id;vec2 p=vec2((u.x-.5)*2.,u.y);p.x+=(nz(vec2(u.y*2.5-t*1.3,id))-.5)*.75*u.y;float n=fbm(vec2(p.x*2.2+id,u.y*2.-t*1.5));float w=(1.-u.y)*.62*smoothstep(0.,.12,u.y)+.03;float f=smoothstep(w,w*.15,abs(p.x))*smoothstep(1.05,.2,u.y+n*.62);f*=.55+n;vec3 c=mix(vec3(.75,.1,.01),vec3(1.,.48,.08),smoothstep(.15,.55,f));c=mix(c,vec3(1.,.88,.5),smoothstep(.55,1.,f));gl_FragColor=vec4(c*f,1.);}`}),L);}
function humos(L,T){const o=inst(plano(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{T},vertexShader:DE_PIE,
  fragmentShader:`uniform float T;varying vec2 u;varying float id,ds;${RUIDO}void main(){float x=(u.x-.5)*2.;x-=u.y*u.y*.55;float w=.13+u.y*.42;float n=fbm(vec2(x*2.6+id,u.y*3.4-T*.055));float a=smoothstep(w,w*.2,abs(x)+(.5-n)*.35)*smoothstep(1.,.55,u.y)*smoothstep(0.,.05,u.y);vec3 c=mix(vec3(.07,.07,.1),vec3(.2,.2,.29),n)+vec3(.85,.32,.08)*exp(-u.y*9.)*(.7+.3*n);gl_FragColor=vec4(c,a*.72);}`}),L);o.renderOrder=-5;return o;}
function conos(L){const H=1,g=new THREE.CylinderGeometry(.07,1,H,20,1,true).translate(0,-.5,0);return inst(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
  vertexShader:'varying float y,f,ds;void main(){y=uv.y;vec4 w=instanceMatrix*vec4(position,1.);vec3 n=normalize(vec3(position.x,0.,position.z)),e=normalize(cameraPosition-w.xyz);e.y=0.;f=abs(dot(n,normalize(e)));vec4 q=viewMatrix*w;ds=-q.z;gl_Position=projectionMatrix*q;}',
  fragmentShader:'varying float y,f,ds;void main(){float a=f*f*pow(y,1.7)*.17*smoothstep(1.2,5.,ds);gl_FragColor=vec4(vec3(1.,.74,.42)*a,1.);}'}),L);}
function brasas(L,T){const K=16,n=L.length*K,p=new Float32Array(n*3),s=new Float32Array(n*3);for(let i=0;i<n;i++){const f=L[i/K|0];p.set([f[0]+rand(-.2,.2),f[1]+.1,f[2]+rand(-.2,.2)],i*3);s.set([Math.random()*5,rand(2.2,5),rand(6.28)],i*3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('s',new THREE.BufferAttribute(s,3));
  const o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{T,h:glowMat().uniforms.h,t:{value:glowTex()}},
    vertexShader:'attribute vec3 s;uniform float T,h;varying float a;void main(){float k=fract((T+s.x)/s.y);vec3 p=position;p.y+=k*4.2;p.x+=sin(T*1.4+s.z)*.5*k+k*k*1.3;p.z+=cos(T*1.1+s.z*2.)*.5*k;a=(1.-k)*smoothstep(0.,.08,k);vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(.075*h/-q.z,1.,16.);}',
    fragmentShader:'uniform sampler2D t;varying float a;void main(){gl_FragColor=vec4(vec3(1.,.45,.1)*texture2D(t,gl_PointCoord).a*a*1.6,1.);}'}));o.frustumCulled=false;return o;}
// ventanas encendidas en las torres del fondo: la ciudad no esta muerta del todo
function ventanas(T){const p=[],c=[];for(let i=0;i<30;i++){const a=i/30*PI*2+.07,R=84+(i*7%4)*17,h=20+(i*11%7)*7,w=11+(i%3)*4,x=Math.cos(a)*R,z=Math.sin(a)*R,n=i%4===1?0:4+(i*5%7);
    for(let k=0;k<n;k++){const u=(Math.random()*5|0)-2,y=6+(Math.random()*(h-10)/3.2|0)*3.2;/* cara que mira al centro */p.push(x-Math.cos(a)*(w*.5+.6)-Math.sin(a)*u*w*.16,y,z-Math.sin(a)*(w*.5+.6)+Math.cos(a)*u*w*.16);c.push(k%5===0?2:Math.random());}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('k',new THREE.Float32BufferAttribute(c,1));
  const o=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{T,h:glowMat().uniforms.h},vertexShader:'attribute float k;uniform float T,h;varying vec3 c;void main(){vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(1.5*h/-q.z,1.5,16.);float p=k>1.5?step(.35,fract(sin(floor(T*7.+position.x))*431.7)):1.;c=mix(vec3(.85,.55,.24),vec3(.5,.62,.85),step(.8,k)*step(k,1.))*(.45+.3*fract(k*7.))*p;}',fragmentShader:'varying vec3 c;void main(){vec2 q=abs(gl_PointCoord-.5);if(q.x>.3)discard;gl_FragColor=vec4(c,1.);}'}));o.frustumCulled=false;return o;}
// ---------- EL SUELO CUENTA LO QUE PASO: sangre seca, regueros, papeles y manchas de aceite ----------
// Solo en la calle (a cielo abierto y a ras de suelo). Cuatro mallas instanciadas, sin sombras ni colision
function huella(k){const c=HU[k];if(c)return c;return HU[k]=huella0(k);}
const HU=[];
function huella0(k){return canvasTex(128,128,(x,W,H)=>{const r=Math.random;x.clearRect(0,0,W,H);
  if(k===0){x.fillStyle='#fff';for(let i=0;i<26;i++){const a=r()*6.28,d=i<6?r()*14:14+r()*40,R=i<6?18+r()*14:2+r()*7;x.globalAlpha=i<6?.85:.7;x.beginPath();x.ellipse(64+Math.cos(a)*d,64+Math.sin(a)*d,R,R*(.6+r()*.4),a,0,6.28);x.fill();}}
  else if(k===1){x.strokeStyle='#fff';x.lineCap='round';for(let i=0;i<3;i++){x.globalAlpha=.5+r()*.3;x.lineWidth=6+r()*10;x.beginPath();x.moveTo(10,60+r()*10);x.bezierCurveTo(45,40+r()*40,80,50+r()*30,118,58+r()*14);x.stroke();}
    x.globalAlpha=.85;x.fillStyle='#fff';x.beginPath();x.ellipse(16,64,15,12,0,0,6.28);x.fill();}
  else if(k===2){x.fillStyle='#fff';x.globalAlpha=1;x.save();x.translate(64,64);x.rotate(.2);x.fillRect(-30,-40,60,80);x.fillStyle='#777';for(let y=-30;y<34;y+=7)x.fillRect(-24,y,40+r()*8-10,2);x.restore();}
  else{const g=x.createRadialGradient(64,64,4,64,64,60);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.6,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.beginPath();x.ellipse(64,64,60,44,.4,0,6.28);x.fill();}});}
// de dia, en los demas mapas: tierra y polvo acumulado, manchas de aceite, papeles y hojas secas (en la nieve, menos y sin aceite)
const DIA=[['#4a3a28',40,[1.2,3],.95,3],['#151310',16,[1,2.4],.25,3],['#e8e2d2',34,[.24,.36],.9,2],['#6b5530',50,[.12,.22],.9,0]],NIEVE=[['#8a8f96',24,[1.4,3.2],.6,3],['#e8e2d2',14,[.24,.36],.9,2],['#4a3a28',22,[.14,.24],.9,0]];
export function suelo(w,T){return pinta(w,T||(w.def.snow?NIEVE:DIA));}
function suelo0(w){const g=new THREE.Group(),h=(w.half?.x||52)-2,PL=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),E=new THREE.Vector3();
  // tipo: color, cuantas, tamano, lo que brilla (la sangre fresca y el aceite reflejan algo)
  return pinta(w,[['#6a0c09',60,[.8,2],.18,0],['#520a07',26,[1.8,3.4],.22,1],['#e6dfca',110,[.24,.36],.85,2],['#0b0a09',22,[1.3,2.8],.1,3]]);}
// cada tipo: color, cuantas, tamano, aspereza y que huella usa (0 salpicon, 1 reguero, 2 papel, 3 mancha redonda)
function pinta(w,T){const g=new THREE.Group(),h=(w.half?.x||52)-2,hz=(w.half?.z||52)-2,PL=new THREE.PlaneGeometry(1,1).rotateX(-PI/2),M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),E=new THREE.Vector3();
  T.forEach(([col,n0,[a,b],ro,k],o)=>{const n=Math.round(n0*Math.min(2.5,Math.max(.4,h*hz/2500))),m=new THREE.MeshStandardMaterial({map:huella(k),color:col,roughness:ro,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),I=new THREE.InstancedMesh(PL,m,n);let c=0;
    for(let t=0;t<n*12&&c<n;t++){const x=(Math.random()*2-1)*h,z=(Math.random()*2-1)*hz,d=w.ray(x,40,z,0,-1,0,45),y=40-d;if(d>=45||y>.25||y<-.3)continue;
      const s=a+Math.random()*(b-a);q.setFromAxisAngle(Y,Math.random()*PI*2);E.set(s,1,k===2?s*1.3:s*(k===1?.45:.8));M.compose(new THREE.Vector3(x,y+.015+o*.002,z),q,E);I.setMatrixAt(c++,M);}
    I.count=c;I.instanceMatrix.needsUpdate=true;I.frustumCulled=false;I.receiveShadow=true;I.userData.keep=1;g.add(I);});
  return g;}
export function noche(w,s,hemi){
  s.fog.density=-Math.abs(s.fog.density);s.background=null;const T={value:0},c=cielo();c.material.uniforms.T=T;s.add(c);
  const F=w.fuegos||[],L=w.farolas||[];
  if(F.length)s.add(llamas(F.map(f=>[f[0],f[1],f[2],.95,1.35]),T),brasas(F,T));
  if(L.length)s.add(conos(L.map(l=>[l[0],l[1],l[2],2,l[1]])));
  s.add(suelo0(w));
  s.add(humos([[-66,0,-40,34,62],[58,0,-62,30,54],[70,0,38,38,70],[-48,0,70,30,50]],T),ventanas(T));
  // relampagos lejanos, sin trueno: dos destellos cortos
  let sig=rand(8,16),r=0;const hi=hemi?.intensity;
  w.anim.push((t,dt)=>{T.value=t;sig-=dt;if(sig<0){r=.55;sig=rand(14,32);}r=Math.max(0,r-dt);const v=r>.4?1:r>.3?.1:r>.2?.7:r*2;c.material.uniforms.R.value=v;if(hemi)hemi.intensity=hi*(1+v*.5);});
}
// ---------- ACABADO DE LA IMAGEN ----------
// Copia lo ya dibujado (asi se conserva el suavizado de bordes), saca lo brillante a un cuarto de resolucion,
// lo difumina en dos tamaños y lo suma. Con los graficos en bajo no se hace.
let P=null;
function prepara(){const cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),sc=new THREE.Scene();q.frustumCulled=false;sc.add(q);
  const M=(u,f)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 u;'+f}),V=()=>({value:null}),V2=()=>({value:new THREE.Vector2()});
  return{cam,q,sc,w:0,h:0,tex:null,rt:[],
    alto:M({t:V(),p:V2(),D:{value:0}},'uniform sampler2D t;uniform vec2 p;uniform float D;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2==0?-1.:1.,i<2?-1.:1.);vec3 q=texture2D(t,u+o*p).rgb;float l=max(q.r,max(q.g,q.b));c+=q*smoothstep(mix(.62,.95,D),1.,l);}gl_FragColor=vec4(c*.25*(1.-D*.75),1.);}'),
    borra:M({t:V(),p:V2()},'uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.227;c+=(texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316;c+=(texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}'),
    fin:M({t:V(),a:V(),b:V(),T:{value:0},D:{value:0}},`uniform sampler2D t,a,b;uniform float T,D;float hz(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
      void main(){vec3 c=texture2D(t,u).rgb,g=texture2D(a,u).rgb*.55+texture2D(b,u).rgb*.75;c=1.-(1.-c)*(1.-min(g,1.));float l=dot(c,vec3(.3,.59,.11));
      c=mix(vec3(l),c,mix(1.12,1.14,D));c=mix(c,c*c*(3.-2.*c),mix(.3,.26,D));c*=mix(mix(vec3(.9,.98,1.1),vec3(.97,.99,1.03),D),mix(vec3(1.05,1.,.94),vec3(1.02,1.,.98),D),smoothstep(.05,.6,l));vec2 v=u-.5;c*=1.-smoothstep(.16,.7,dot(v,v)*1.5)*mix(.38,.2,D);c+=(hz(u*917.+fract(T)*7.)-.5)*.022;gl_FragColor=vec4(c,1.);}`)};}
// dia: de dia (la isla) el brillo solo sale de lo muy claro, la viñeta es mas suave y el color se toca menos
export function acabado(R,t,dia=0){if(!(S.set.q>0))return;P||(P=prepara());P.alto.uniforms.D.value=P.fin.uniforms.D.value=dia;const cv=R.domElement,w=cv.width,h=cv.height;
  if(P.w!==w||P.h!==h){P.tex?.dispose();P.rt.forEach(r=>r.dispose());P.tex=new THREE.FramebufferTexture(w,h);P.tex.minFilter=P.tex.magFilter=THREE.LinearFilter;P.rt=[4,4,10,10].map(k=>new THREE.WebGLRenderTarget(Math.max(1,w/k|0),Math.max(1,h/k|0),{depthBuffer:false}));P.w=w;P.h=h;}
  const[a1,a2,b1,b2]=P.rt,pasa=(m,src,rt,x,y)=>{m.uniforms.t.value=src;m.uniforms.p?.value.set(x,y);P.q.material=m;R.setRenderTarget(rt);R.render(P.sc,P.cam);};
  R.copyFramebufferToTexture(P.tex);const tm=R.toneMapping;R.toneMapping=THREE.NoToneMapping;
  pasa(P.alto,P.tex,a1,1/w,1/h);pasa(P.borra,a1.texture,a2,1/a1.width,0);pasa(P.borra,a2.texture,a1,0,1/a1.height);
  pasa(P.borra,a1.texture,b1,1/b1.width,0);pasa(P.borra,b1.texture,b2,0,1/b1.height);pasa(P.borra,b2.texture,b1,2/b1.width,0);pasa(P.borra,b1.texture,b2,0,2/b1.height);
  P.fin.uniforms.a.value=a1.texture;P.fin.uniforms.b.value=b2.texture;P.fin.uniforms.T.value=t;pasa(P.fin,P.tex,null);R.toneMapping=tm;}
