import {THREE,smooth,clamp,lerp,rng} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasTex,glowTex} from './textures.js';
import {acabar,ocluye,proyecta} from './acabados.js';
import {soldado} from './soldados.js';
import {nomada} from './nomada.js';
const PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z);
// esqueleto: mira hacia -Z, brazos caidos en reposo
const J={hips:[null,0,.97,0],spine:['hips',0,1.1,0],chest:['spine',0,1.27,0],neck:['chest',0,1.49,.01],head:['neck',0,1.57,0],
 uaR:['chest',.2,1.42,0],faR:['uaR',.215,1.14,0],haR:['faR',.22,.89,0],uaL:['chest',-.2,1.42,0],faL:['uaL',-.215,1.14,0],haL:['faL',-.22,.89,0],
 thR:['hips',.1,.93,0],shR:['thR',.11,.51,0],ftR:['shR',.112,.09,0],thL:['hips',-.1,.93,0],shL:['thL',-.11,.51,0],ftL:['shL',-.112,.09,0],
 c0:['hips',0,1.0,.1],c1:['c0',0,.72,.13],c2:['c1',0,.44,.15]};
const BN=Object.keys(J),BI=Object.fromEntries(BN.map((n,i)=>[n,i]));
// modelos hechos fuera (importados.js los carga al arrancar y los apunta aqui); si faltan, quien lo lleve sale de Operador
const IMPORT={},IMPORT_K=['polaco','bosque','robot'];export const HUESOS=BI,HUESO_Y=J.head[2];
// brazalete del color del equipo en los dos brazos de un modelo importado: se ajusta al grosor real de su brazo
function brazaletes(P,JJ,team){const col=team===0?'#58a6ff':'#ff5a44',L=[];
  for(const n of['uaR','uaL']){const j=BI[n],yb=JJ[n][2]*.5+JJ[n==='uaR'?'faR':'faL'][2]*.5;let x=0,z=0,c=0;const pts=[];
    for(const{g}of P){const p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<yb-.04||y>yb+.04)continue;if(si.getX(i)!==j||sw.getX(i)<.9)continue;pts.push([p.getX(i),p.getZ(i)]);x+=p.getX(i);z+=p.getZ(i);c++;}}
    if(c<8)continue;const f=JJ[n==='uaR'?'faR':'faL'];x=(JJ[n][1]+f[1])/2;z=(JJ[n][3]+f[3])/2;const D=pts.map(([a,b])=>Math.hypot(a-x,b-z)).filter(d=>d<.1).sort((a,b)=>a-b);if(D.length<6)continue;const r=D[Math.floor(D.length*.7)]+.004;
    const g=new THREE.CylinderGeometry(r*1.04,r*1.04,.045,20,1,true);g.translate(x,yb,z);const k=g.attributes.position.count,I=new Uint16Array(k*4),W=new Float32Array(k*4);for(let i=0;i<k;i++){I[i*4]=j;W[i*4]=1;}
    g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.userData.keep=1;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.7);
    const mat=new THREE.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:.12,roughness:.75,side:THREE.DoubleSide});mat.userData.keep=1;L.push({m:'importado',g,mat});}
  return L;}
// cada importado trae sus articulaciones; los faldones (c0..c2) siguen a la cadera como en los nuestros
export const registraImportado=(k,p)=>{if(!p)return;const j={};for(const n of BN){const q=p.J[n];j[n]=q?[J[n][0],...q]:[J[n][0],J[n][1],J[n][2]-J.hips[2]+p.J.hips[1],J[n][3]];}IMPORT[k]={parts:p.parts,J:j};};
class Body{
  constructor(){this.p={};this.r=rng(9);}
  put(g,mat){(this.p[mat]||(this.p[mat]=[])).push(g);}
  // pieza rigida unida a un hueso
  rig(g,bone,mat,col){if(mat==='cloth'&&this.pc&&col===this.pc)mat='piel';if(g.index)g=g.toNonIndexed();const n=g.attributes.position.count,c=new THREE.Color(col),C=new Float32Array(n*3),I=new Uint16Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){C.set([c.r,c.g,c.b],i*3);I[i*4]=BI[bone];W[i*4]=1;}
    if(g._col)for(let i=0;i<n;i++)C.set(g._col,0);if(mat!=='face')g.deleteAttribute('uv');for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));this.put(g,mat);return this;}
  box(bone,mat,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){const b=Math.min(w,h,d)*.18,g=new THREE.ExtrudeGeometry(rect(w-2*b,h-2*b),{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1});g.translate(0,0,-(d-2*b)/2);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  cyl(bone,mat,col,x,y,z,r,h,rx=0,rz=0,r2=r,s=12){const g=new THREE.CylinderGeometry(r,r2,h,s);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,0,rz)));g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  tor(bone,mat,col,x,y,z,r,t,rx=0,ry=0,sx=1,sz=1,s=22){const band=r>.04;if(band)r*=.93;const g=new THREE.TorusGeometry(r,band&&mat==='cloth'?t*.55:t,6,s);g.rotateX(PI/2);if(band&&mat==='cloth')g.scale(1,3,1);g.scale(sx,1,sz);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,0)));g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  sph(bone,mat,col,x,y,z,a,b=a,c=a){const g=new THREE.SphereGeometry(1,14,10);g.scale(a,b,c);g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  // tubo organico con pesos mezclados: anillos [y,cx,cz,rx,rz,huesoA,huesoB,pesoB,color?]
  // con o.wr se afina el tubo (mas anillos) y se le hacen pliegues de ropa, mas marcados cerca de las articulaciones
  loft(rings,mat,col,o={}){if(mat==='cloth'&&this.pc&&col===this.pc)mat='piel';const wr=o.wr||0,S=wr&&!o.dbl?Math.max(20,o.s||0):o.s||14,P=[],C=[],I=[],W=[],X=[],c0=new THREE.Color(col),A=rings.map(r=>({v:r.slice(0,5),w:{[r[5]]:1-(r[7]||0),...(r[6]&&r[7]?{[r[6]]:r[7]}:{})},c:r[8]?new THREE.Color(r[8]):c0})),L=[],K=wr?4:1;
    A.forEach((q,j)=>{L.push(q);const z=A[j+1];if(z&&K>1){const a=A[j-1]||q,d=A[j+2]||z;for(let k=1;k<K;k++){const t=k/K,v=q.v.map((b,m)=>m<2?lerp(b,z.v[m],t):b+.5*t*(z.v[m]-a.v[m]+t*(2*a.v[m]-5*b+4*z.v[m]-d.v[m]+t*(3*(b-z.v[m])+d.v[m]-a.v[m])))),w={};for(const n of new Set([...Object.keys(q.w),...Object.keys(z.w)]))w[n]=(q.w[n]||0)*(1-t)+(z.w[n]||0)*t;L.push({v,w,c:q.c.clone().lerp(z.c,t)});}}});
    const n=L.length,sd=(rings[0][1]||0)*40;L.forEach(({v:r,w,c},j)=>{const B=Object.entries(w).filter(q=>q[1]>.001).sort((a,b)=>b[1]-a[1]).slice(0,4),tw=B.reduce((s,q)=>s+q[1],0),art=B.length>1?1.5:1,bor=Math.min(1,Math.min(j,n-1-j)/3);for(let i=0;i<=S;i++){const a=o.open?-PI/2+o.open+i/S*(PI*2-2*o.open):i/S*PI*2,ca=Math.cos(a),sa=Math.sin(a),e=o.e||.8,y=r[0];
        const f=wr?(Math.sin(y*78+Math.sin(a*2+y*21+sd)*1.9+a)*.55+Math.sin(y*41-a*2+sd)*.5+Math.sin(a*5+y*30)*.25)*wr*.62*art*bor:0,k=1+f;P.push(r[1]+Math.sign(ca)*Math.pow(Math.abs(ca),e)*r[3]*k,y,r[2]+Math.sign(sa)*Math.pow(Math.abs(sa),e)*r[4]*k);const sh=1+f*1.6;C.push(c.r*sh,c.g*sh,c.b*sh);for(let q=0;q<4;q++){I.push(B[q]?BI[B[q][0]]:0);W.push(B[q]?B[q][1]/tw:0);}}});
    const m=S+1;for(let j=0;j<n-1;j++)for(let i=0;i<S;i++){const a=j*m+i,b=a+m;X.push(a,b,a+1,a+1,b,b+1);if(o.dbl)X.push(a,a+1,b,a+1,b+1,b);}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);if(!o.dbl){g.computeVertexNormals();
      // anillos dados de arriba abajo o de abajo arriba: las caras siempre hacia fuera
      let v=0;for(let q=0;q<X.length;q+=3){const[a,b,c]=[X[q]*3,X[q+1]*3,X[q+2]*3];v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])+P[a+1]*(P[b+2]*P[c]-P[b]*P[c+2])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c]);}if(o.fuera&&v<0){for(let q=0;q<X.length;q+=3){const t=X[q];X[q]=X[q+1];X[q+1]=t;}g.setIndex(X);g.computeVertexNormals();}}
    if(!o.dbl){const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j*m,b=a+S,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}}
    g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g=g.toNonIndexed();if(o.dbl)g.computeVertexNormals();this.put(g,mat);return this;}
  // cable o cinta que pasa por unos puntos
  tubo(bone,mat,col,pts,r,s=7){const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),Math.max(8,pts.length*4),r,s);return this.rig(g,bone,mat,col);}
  // media cascara: rodilleras y coderas (z: hacia donde abomba)
  concha(bone,mat,col,x,y,z,a,b,c,s){const g=new THREE.SphereGeometry(1,18,14,s<0?PI:0,PI);g.scale(a,b,c);const P=g.attributes.position;for(let i=0;i<P.count;i++){const u=P.getX(i)/a,v=P.getY(i)/b,k=Math.max(Math.abs(u),Math.abs(v));if(k>.001){const l=Math.min(1.16,1/Math.max(.86,1-Math.abs(u*v)*.7));P.setX(i,P.getX(i)*l);P.setY(i,P.getY(i)*l);}}g.computeVertexNormals();g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  rueda(bone,mat,col,x,y,z,r,h,ry){const g=new THREE.CylinderGeometry(r*.94,r,h,20);g.rotateX(-PI/2);g.rotateY(-ry);g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  // capucha abierta por delante, con el borde caido sobre la frente
  capucha(bone,mat,col,m2){for(const[k,c,m]of[[1,col,mat],[.955,'#0c0c0d',m2]]){const n=26,q=12,P=[],X=[];for(let j=0;j<=q;j++)for(let i=0;i<=n;i++){const t=j/q,u=i/n*2-1,an=u*2.28,th=t*PI*.93+.0,ry=.128*k,cy=1.668,y=cy+Math.cos(th)*ry-(t>.7?(t-.7)*.12:0),rr=Math.pow(Math.sin(th),.75),ab=1-Math.max(0,(t-.12))*.12,a=an*ab,w=1+Math.sin(t*19+u*7)*.018+Math.sin(u*13+t*5)*.012,x=Math.sin(a)*.114*rr*w*k,z=.022+Math.cos(a)*.128*rr*w*k-(Math.abs(u)>.9?.012:0);P.push(x,y,z);}for(let j=0;j<q;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,d=a+n+1;X.push(a,d,a+1,a+1,d,d+1,a,a+1,d,a+1,d+1,d);}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);g=g.toNonIndexed();g.computeVertexNormals();this.rig(g,bone,m,c);}return this;}
}
const rect=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);return s;};
const vc=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o}),
  // tejidos: brillo de fibra rasante (sheen), que es lo que separa una tela de un plastico mate
  vt=(o,k=.55)=>new THREE.MeshPhysicalMaterial({vertexColors:true,sheen:1,sheenRoughness:.62,sheenColor:new THREE.Color(k*.5,k*.5,k*.47),...o}),
  MAT={cloth:()=>acabar(vt({roughness:.86,metalness:0}),'tela'),tela:()=>MAT.cloth(),camo:()=>acabar(vt({roughness:.9,metalness:0}),'camo'),nailon:()=>acabar(vt({roughness:.84,metalness:0},.42),'nailon'),dura:()=>acabar(vc({roughness:.55,metalness:.1}),'ceramica',{color:false,gasta:'#8d8f92',fuerza:.0}),goma:()=>acabar(vc({roughness:.72,metalness:0}),'polimero'),piel:()=>acabar(vc({roughness:.6,metalness:0}),'piel'),lente:()=>new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.08,metalness:.6,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.8}),metal:()=>acabar(vc({roughness:.32,metalness:.95}),'cepillado'),glow:()=>new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),pano:()=>acabar(vc({roughness:.92,metalness:0}),'tela',{color:false,rel:.42}),cuero:()=>acabar(vc({roughness:.46,metalness:.05}),'cuero',{rel:.5}),coraza:()=>acabar(vc({roughness:.34,metalness:.7}),'ceramica',{color:false}),pelo:()=>vc({roughness:.62,metalness:.02}),face:()=>new THREE.MeshStandardMaterial({map:faceTex(),roughness:.62}),skin:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62})},mc={};
// ropa de los soldados: devuelve un poco de su propio color aunque este a la sombra, para que no se queden en una mancha negra
const visto=k=>{const polvo=['cloth','tela','camo','goma'].includes(k)?1:0,m=MAT[k](),a=m.onBeforeCompile,l=m.customProgramCacheKey.call(m);m.onBeforeCompile=(s,r)=>{a.call(m,s,r);s.vertexShader='varying float vAlto;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAlto=position.y;');
  // polvo que sube desde las botas, rodillas gastadas y un relleno minimo para que la sombra no sea un agujero negro
  s.fragmentShader='varying float vAlto;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(polvo?'{float ba=1.-smoothstep(.04,.62,vAlto),ro=exp(-pow((vAlto-.5)*11.,2.))*.5;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.4,.32)*(.75+.5*dot(diffuseColor.rgb,vec3(.33))),clamp(ba*.42+ro*.22,0.,.6));}':''))
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(1.-vDt.y*.8)*.09+.002;');};m.customProgramCacheKey=()=>l+'soldado'+polvo;return m;};
for(const k of['cloth','tela','camo','nailon','dura','goma','piel'])MAT[k+'S']=()=>visto(k);
const gm=k=>mc[k]||(mc[k]=MAT[k]());
// ---------- BORDE DE LOS ENEMIGOS ----------
// Una copia del cuerpo un pelin mas gorda y vista por dentro: solo asoma por el contorno. Las paredes la tapan, asi que no se ve a nadie a traves.
// Mide siempre lo mismo en pantalla, este cerca o lejos
export const BORDES=[null,['Rojo','#ff1f2d'],['Amarillo','#fff01a'],['Morado','#e23bff']];
const borde=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{col:{value:new THREE.Color()},px:{value:new THREE.Vector2()}},
  vertexShader:'#include <common>\n#include <skinning_pars_vertex>\nuniform vec2 px;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvec2 n=(projectionMatrix*vec4(normalMatrix*objectNormal,0.)).xy;float l=length(n);if(l>1e-4)gl_Position.xy+=n/l*px*gl_Position.w;}',
  fragmentShader:'uniform vec3 col;void main(){gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\n}'});
let bordeOn=true;
// h y a: alto y forma de la pantalla. i: color elegido en Ajustes (0, sin borde)
export function ponBorde(i,a,h){bordeOn=!!BORDES[i];if(bordeOn)borde.uniforms.col.value.set(BORDES[i][1]);const y=2*Math.max(1.6,h*.0022)/h;borde.uniforms.px.value.set(y/a,y);}
const GL='#58a6ff';
function limbs(b,o){const TL=o.tela||'cloth',CU=o.cuero||'cloth'; // brazos y piernas comunes
  for(const[s,q]of[[1,'R'],[-1,'L']]){
    const w=o.wr;b.loft([[.96,s*.075,0,.115,.12,'hips'],[.9,s*.095,0,.108,.118,'hips','th'+q,.6],[.8,s*.1,0,.1*o.leg,.108*o.leg,'th'+q],[.66,s*.105,0,.09*o.leg,.096*o.leg,'th'+q],[.55,s*.11,-.004,.08*o.leg,.086*o.leg,'th'+q,'sh'+q,.25],[.49,s*.11,0,.078*o.leg,.083*o.leg,'th'+q,'sh'+q,.75],[.43,s*.111,.01,.082*o.leg,.088*o.leg,'sh'+q],[.35,s*.111,.01,.08*o.leg,.088*o.leg,'sh'+q],[.28,s*.112,.008,.07*o.leg,.076*o.leg,'sh'+q],[.2,s*.112,.004,.062*o.leg,.066*o.leg,'sh'+q]].reverse(),TL,o.pants,{wr:w});
    // bota: horma con puntera, caña acolchada, cordones y suela con tacos
    b.loft([[.022,s*.112,-.042,.056,.146,'ft'+q],[.05,s*.112,-.042,.059,.149,'ft'+q],[.078,s*.112,-.034,.057,.137,'ft'+q],[.1,s*.112,-.018,.054,.108,'ft'+q],[.125,s*.112,.002,.052,.076,'ft'+q,'sh'+q,.35],[.17,s*.112,.006,.056,.066,'sh'+q],[.24,s*.112,.006,.064,.07,'sh'+q],[.285,s*.112,.006,.068,.073,'sh'+q],[.3,s*.112,.006,.066,.071,'sh'+q]],CU,o.boot,{s:20,e:.9});
    b.loft([[.0,s*.112,-.042,.06,.15,'ft'+q],[.006,s*.112,-.042,.063,.154,'ft'+q],[.026,s*.112,-.042,.063,.154,'ft'+q],[.03,s*.112,-.042,.058,.149,'ft'+q]],CU,'#0e0e0f',{s:20,e:.85});for(let k=0;k<5;k++)b.box(k<2?'ft'+q:'sh'+q,'cloth','#0d0d0e',s*.112,.092+k*.036,-.108+k*.018-(k>2?.0:0)+Math.max(0,k-2)*.008,.05,.007,.012,k<2?-.7:-.1);
    b.loft([[.265,s*.112,.006,.074,.079,'sh'+q],[.275,s*.112,.006,.084,.09,'sh'+q],[.31,s*.112,.006,.086,.091,'sh'+q],[.35,s*.111,.008,.08,.087,'sh'+q]],TL,o.pants,{wr:.07});
    b.loft([...(o.hombro?[[1.487,s*.192,0,.0004,.0004,'ua'+q],[1.482,s*.194,0,.034*o.arm,.038*o.arm,'ua'+q],[1.462,s*.199,0,.06*o.arm,.066*o.arm,'ua'+q],[1.435,s*.203,0,.072*o.arm,.078*o.arm,'ua'+q]]:[[1.47,s*.15,0,.05,.075,'chest'],[1.455,s*.195,0,.075,.082,'chest','ua'+q,.6]]),[1.4,s*.206,0,.074*o.arm,.08*o.arm,'ua'+q],[1.28,s*.209,0,.064*o.arm,.069*o.arm,'ua'+q],[1.18,s*.213,0,.057*o.arm,.061*o.arm,'ua'+q,'fa'+q,.25],[1.11,s*.215,0,.056*o.arm,.06*o.arm,'ua'+q,'fa'+q,.75],[1.0,s*.217,0,.051*o.arm,.054*o.arm,'fa'+q],[.9,s*.22,0,.04*o.arm,.044*o.arm,'fa'+q]].reverse(),TL,o.sleeve,{wr:w});
    // mano cerrada sobre el arma: dorso, cuatro dedos doblados y pulgar
    b.loft([[.905,s*.22,0,.031,.036,'fa'+q,'ha'+q,.6],[.885,s*.2205,-.001,.027,.033,'ha'+q],[.86,s*.221,-.002,.026,.039,'ha'+q],[.832,s*.219,-.004,.0235,.041,'ha'+q],[.816,s*.216,-.006,.018,.037,'ha'+q],[.812,s*.215,-.006,.004,.012,'ha'+q]].reverse(),CU,o.glove,{s:16});
    for(let k=0;k<4;k++){const z=.026-k*.0195;b.tubo('ha'+q,CU,o.glove,[[s*.222,.828,z],[s*.212,.8,z-.002],[s*.188,.796,z-.004],[s*.178,.818,z-.004]],.0098,8);}b.tubo('ha'+q,CU,o.glove,[[s*.212,.872,-.03],[s*.196,.85,-.043],[s*.178,.832,-.04]],.0105,8);
  }}
function torso(b,c,wr=.02,m='cloth'){b.loft([[.9,0,0,.16,.115,'hips'],[.98,0,0,.158,.115,'hips'],[1.06,0,0,.148,.108,'hips','spine',.5],[1.15,0,-.002,.152,.11,'spine'],[1.26,0,-.006,.172,.122,'spine','chest',.6],[1.36,0,-.006,.19,.126,'chest'],[1.44,0,0,.178,.112,'chest'],[1.49,0,.006,.12,.085,'chest'],[1.52,0,.008,.066,.066,'chest','neck',.5]],m,c,{wr,s:24});}

// ---------- CARA DEL NOMADA ASTRAL ---------- (el resto del cuerpo esta en nomada.js)
// cara pintada: 1024 px que cubren de la barbilla a la frente (PX pixeles por metro)
const PX=5600,FY=1.715;let ft;function faceTex(){return ft||(ft=canvasTex(1024,1024,(g)=>{
  const X=x=>512-x*PX,Y=y=>(FY-y)*PX,rad=(x,y,rx,ry,c,o)=>{g.save();g.translate(X(x),Y(y));g.scale(rx*PX,ry*PX);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(${c},${o})`);q.addColorStop(.55,`rgba(${c},${o*.45})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();};
  g.fillStyle='#dba88c';g.fillRect(0,0,1024,1024);
  // volumen: sombra de pelo, laterales, bajo pomulos y bajo el labio
  let q=g.createLinearGradient(0,0,0,300);q.addColorStop(0,'rgba(92,48,44,.75)');q.addColorStop(1,'rgba(120,66,56,0)');g.fillStyle=q;g.fillRect(0,0,1024,300);
  for(const s of[-1,1]){rad(s*.075,1.61,.03,.09,'110,58,50',.55);rad(s*.047,1.588,.022,.02,'128,66,54',.35);rad(s*.031,1.644,.024,.014,'110,54,50',.5);rad(s*.012,1.642,.008,.012,'110,54,50',.45);rad(s*.036,1.615,.018,.011,'240,190,164',.4);rad(s*.03,1.612,.02,.01,'205,110,92',.16);}
  rad(0,1.62,.0045,.026,'250,212,188',.55);rad(0,1.5985,.007,.006,'252,214,192',.6);rad(0,1.553,.016,.005,'120,62,52',.42);rad(0,1.545,.014,.006,'240,190,164',.35);rad(0,1.576,.006,.007,'140,76,62',.3);
  rad(.009,1.62,.006,.024,'120,62,54',.3);
  // nariz
  for(const s of[-1,1]){rad(s*.0062,1.5895,.0042,.0024,'88,38,34',.6);rad(s*.0125,1.594,.004,.007,'120,60,52',.42);}
  // boca: labio superior mas oscuro, comisura derecha un poco subida
  const M=(pts,c,w)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.quadraticCurveTo(X(p[0]),Y(p[1]),X(p[2]),Y(p[3])):g.moveTo(X(p[0]),Y(p[1])));g.stroke();};
  g.fillStyle='rgba(164,88,78,.85)';g.beginPath();g.moveTo(X(-.0205),Y(1.5645));g.quadraticCurveTo(X(-.009),Y(1.5705),X(-.003),Y(1.5706));g.quadraticCurveTo(X(0),Y(1.5692),X(.003),Y(1.5706));g.quadraticCurveTo(X(.009),Y(1.5705),X(.0205),Y(1.5638));g.quadraticCurveTo(X(0),Y(1.562),X(-.0205),Y(1.5645));g.fill();
  g.fillStyle='rgba(198,118,102,.8)';g.beginPath();g.moveTo(X(-.018),Y(1.564));g.quadraticCurveTo(X(0),Y(1.5615),X(.018),Y(1.5635));g.quadraticCurveTo(X(.009),Y(1.5556),X(0),Y(1.5553));g.quadraticCurveTo(X(-.009),Y(1.5556),X(-.018),Y(1.564));g.fill();rad(0,1.5588,.009,.002,'244,186,168',.6);
  M([[-.0215,1.5652],[-.01,1.5628,0,1.5638],[.01,1.5632,.0215,1.5638]],'#43191a',5);
  for(const s of[-1,1])rad(s*.022,1.5645,.004,.004,'90,42,38',.55);
  // ojos entornados, iris azul
  for(const s of[-1,1]){const P=(x,y)=>[X(s*x),Y(y)],T=(...v)=>{for(let i=0;i<v.length;i+=2)v[i]=X(s*v[i]),v[i+1]=Y(v[i+1]);return v;};const mv=(x,y)=>g.moveTo(...P(x,y)),qd=(a,b,c,d)=>g.quadraticCurveTo(...T(a,b,c,d));
    const eye=()=>{g.beginPath();mv(.0155,1.6345);qd(.0215,1.6418,.031,1.6424);qd(.0405,1.6424,.0465,1.638);qd(.0425,1.6318,.0325,1.6312);qd(.022,1.6308,.0155,1.6345);};
    g.fillStyle='#e4dcd6';eye();g.fill();g.save();eye();g.clip();
    const[ix,iy]=P(.0305,1.6375),r=.0063*PX;g.fillStyle='#1c0f0d';g.beginPath();g.arc(ix,iy,r,0,7);g.fill();let k=g.createRadialGradient(ix,iy+r*.35,r*.1,ix,iy,r*.92);k.addColorStop(0,'#a9dcff');k.addColorStop(.6,'#3f8ee6');k.addColorStop(1,'#143a86');g.fillStyle=k;g.beginPath();g.arc(ix,iy,r*.88,0,7);g.fill();g.fillStyle='#0a0507';g.beginPath();g.arc(ix,iy,r*.42,0,7);g.fill();
    k=g.createLinearGradient(0,Y(1.6425),0,Y(1.6365));k.addColorStop(0,'rgba(30,12,16,.85)');k.addColorStop(1,'rgba(30,12,16,0)');g.fillStyle=k;g.fillRect(X(.06),Y(1.645),.12*PX,.012*PX);g.fillStyle='#fff';g.beginPath();g.ellipse(ix-r*.36,iy-r*.28,r*.2,r*.25,0,0,7);g.fill();g.fillStyle='rgba(190,215,255,.7)';g.beginPath();g.arc(ix+r*.4,iy+r*.42,r*.12,0,7);g.fill();g.restore();
    // pestanas y parpado
    g.fillStyle='#160b0d';g.beginPath();mv(.0148,1.634);qd(.021,1.6432,.031,1.6441);qd(.0415,1.6442,.0498,1.6388);qd(.0455,1.6392,.0465,1.6378);qd(.0405,1.6418,.031,1.6416);qd(.022,1.641,.0148,1.634);g.fill();
    g.strokeStyle='rgba(60,24,24,.8)';g.lineWidth=3;g.lineCap='round';g.beginPath();mv(.0225,1.6313);qd(.034,1.6296,.0455,1.6368);g.stroke();g.strokeStyle='rgba(96,44,40,.75)';g.lineWidth=4;g.beginPath();mv(.0175,1.6425);qd(.029,1.6487,.0455,1.6448);g.stroke();
    // cejas gruesas, casi rectas, bajando hacia dentro
    g.fillStyle='#1a1012';g.beginPath();mv(.0115,1.6492);qd(.027,1.6545,.0395,1.6598);qd(.0465,1.6605,.0545,1.6552);qd(.046,1.6572,.0395,1.6555);qd(.028,1.6505,.0128,1.6442);qd(.0108,1.6465,.0115,1.6492);g.fill();
    g.strokeStyle='rgba(26,16,18,.55)';g.lineWidth=2.5;for(let i=0;i<16;i++){const t=i/15,x=.0125+t*.034,y=1.6462+t*.0118;g.beginPath();mv(x,y);g.lineTo(...P(x+.0036,y+.0034-t*.002));g.stroke();}}
  // cicatriz fina bajo el ojo, como en la ilustracion
  M([[.049,1.622],[.0475,1.612,.0445,1.603]],'rgba(120,56,48,.65)',4);M([[.0478,1.6215],[.0463,1.612,.0434,1.6035]],'rgba(250,208,186,.5)',3);}));}
const gs=(v,m,q)=>Math.exp(-((v-m)**2)/(2*q*q));
// perfil de la cabeza: [altura, media anchura, frente, nuca, centro]
const HEAD=[[1.5335,.004,.072,-.05,-.062],[1.5365,.017,.083,-.036,-.06],[1.543,.027,.089,-.018,-.052],[1.555,.041,.0905,.012,-.036],[1.571,.0545,.0905,.04,-.018],[1.59,.0635,.0915,.062,-.004],[1.612,.0695,.0935,.078,.004],[1.638,.0735,.0935,.088,.006],[1.662,.0755,.096,.094,.006],[1.69,.0765,.0965,.096,.006],[1.717,.074,.09,.093,.006],[1.742,.0645,.075,.081,.006],[1.762,.0485,.054,.061,.006],[1.775,.029,.031,.037,.006],[1.781,.001,-.004,.007,.006]];
// corte de la cabeza a la altura t (en filas de HEAD) y punto [x,z] de ese corte segun el giro a (0 = frente)
const corte=t=>{const i=Math.min(HEAD.length-2,t|0),f=t-i;return HEAD[i].map((b,k)=>{const a=HEAD[Math.max(0,i-1)][k],c=HEAD[i+1][k],d=HEAD[Math.min(HEAD.length-1,i+2)][k];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));});};
const contorno=([y,w0,fr,bk,zc],a)=>{const w=Math.max(.0005,w0),sn=Math.sin(a),cs=Math.cos(a);let x=w*Math.sign(sn)*Math.pow(Math.abs(sn),.86),z=cs>0?zc-(fr+zc)*Math.pow(cs,.92):zc+(bk-zc)*Math.pow(-cs,.9);
      if(cs>0){const ax=Math.abs(x);let d=0;const nt=clamp((1.655-y)/.058,0,1),nd=y<1.597?gs(y,1.597,.0062):1;d+=(.002+.0165*Math.pow(nt,1.3))*nd*gs(x,0,.0046+.0022*nt)*(y<1.67?1:gs(y,1.67,.008));d+=.0046*gs(ax,.0086,.0036)*gs(y,1.5945,.0052);
        d-=.0072*gs(ax,.03,.0145)*gs(y,1.6375,.009);d-=.0035*gs(ax,.0135,.005)*gs(y,1.641,.008);d+=.0032*gs(ax,.03,.018)*gs(y,1.6545,.0055);d+=.0035*gs(ax,.047,.014)*gs(y,1.613,.011);d-=.0022*gs(ax,.05,.012)*gs(y,1.585,.012);
        d+=.0042*gs(x,0,.013)*gs(y,1.5672,.0028);d+=.0046*gs(x,0,.0115)*gs(y,1.5592,.003);d-=.0022*gs(x,0,.016)*gs(y,1.5635,.0013);d-=.0026*gs(x,0,.014)*gs(y,1.5525,.003);d+=.0035*gs(x,0,.011)*gs(y,1.544,.005);d+=.002*gs(x,0,.016)*gs(y,1.575,.008);z-=d*Math.min(1,cs*2.2);}return[x,z];};
// lo mismo dando la altura en metros: para lo que se apoya en la cara (embozo, pelo)
const enCara=(y,a)=>{let p=0,q=HEAD.length-1;for(let i=0;i<22;i++){const m=(p+q)/2;if(corte(m)[0]<y)p=m;else q=m;}return contorno(corte(p),a);};
function headGeo(R,C){
  const pos=[],uv=[],ix=[];
  for(let j=0;j<=R;j++){const q=corte(j/R*(HEAD.length-1)),Y=q[0];
    for(let c=0;c<=C;c++){const u=c/C*2-1,[x,z]=contorno(q,PI*Math.sign(u)*Math.pow(Math.abs(u),1.35));
      pos.push(x,Y,z);uv.push(.5-x*PX/1024,1-(FY-Y)*PX/1024);}}
  for(let j=0;j<R;j++)for(let c=0;c<C;c++){const a=j*(C+1)+c,d=a+C+1;ix.push(a,a+1,d,a+1,d+1,d);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();{const N=g.attributes.normal;let out=N.getZ((R>>1)*(C+1)+(C>>1))<0;if(!out){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}for(let j=0;j<=R;j++){const a=j*(C+1),e=a+C,n=V(N.getX(a)+N.getX(e),N.getY(a)+N.getY(e),N.getZ(a)+N.getZ(e)).normalize();N.setXYZ(a,n.x,n.y,n.z);N.setXYZ(e,n.x,n.y,n.z);}}
  return g;}
// la misma cabeza para soldados y zombis. col(x,y,z) da el color de cada punto; k la agranda (mascaras) y si(x,y,z) la recorta
function cabeza(b,col,mat='tela',k=1,si){let g=headGeo(si||mat==='piel'?84:44,si||mat==='piel'?76:48);g.deleteAttribute('uv');g=g.toNonIndexed();if(si){const P=g.attributes.position,q={position:[],normal:[]};for(let i=0;i<P.count;i+=3){let x=0,y=0,z=0;for(let c=0;c<3;c++){x+=P.getX(i+c)/3;y+=P.getY(i+c)/3;z+=P.getZ(i+c)/3;}if(si(x,y,z))for(const n in q)q[n].push(...g.attributes[n].array.slice(i*3,i*3+9));}g=new THREE.BufferGeometry();for(const n in q)g.setAttribute(n,new THREE.Float32BufferAttribute(q[n],3));}
  const P=g.attributes.position,F=new Float32Array(P.count*3),c=new THREE.Color();for(let i=0;i<P.count;i++){c.set(col(P.getX(i),P.getY(i),P.getZ(i)));F.set([c.r,c.g,c.b],i*3);}if(k!==1){g.translate(0,-1.63,0);g.scale(k,k,k);g.translate(0,1.63,0);}g._col=F;b.rig(g,'head',mat,'#fff');return b;}
function buildOperador(){const b=new Body();soldado(b,{limbs,torso,cabeza},1,-1,true);return b;}
function buildNomad(){const b=new Body();nomada(b,{BI,punto:enCara,cara:()=>headGeo(96,88)});return b;}
// ---------- SOLDADOS RIVALES ---------- (el equipo esta en soldados.js)
function buildSoldier(i,team){const b=new Body();soldado(b,{limbs,torso,cabeza},i,team);return b;}
// ---------- ZOMBIS ----------
const ZPAL=[['#5c6176','#6f6755','#a8b89a'],['#845852','#474f60','#b7bfa3'],['#7e8c70','#584f4b','#9ab0a2'],['#9d8f76','#434858','#bec09a']];
function buildZombie(i,t){
  const b=new Body(),J=t==='jefe',C=t==='corredor',X=t==='bomba',[sh,pa,sk]=J?['#41394a','#322e3c','#888194']:C?['#9b413c','#393236','#c68576']:X?['#6e6e44','#464336','#c9c670']:ZPAL[i%4],o='#1d1412',s='#431714',ojo=J?'#ff4a20':C?'#ff3a2a':X?'#ffb030':'#d8ff7a';
  b.pc=sk;limbs(b,{pants:pa,boot:'#17130f',sleeve:C?sk:sh,glove:sk,leg:J?1.3:C?.86:1,arm:J?1.42:C?.9:1,wr:.06,hombro:1});torso(b,C?sk:sh,.05);
  for(const[a,q]of[[1,'R'],[-1,'L']]){const k=J?1.5:C?.9:1.05;b.loft([[.88,a*.22,0,.042*k,.046*k,'fa'+q],[.98,a*.217,0,.052*k,.055*k,'fa'+q],[1.07,a*.215,0,.056*k,.06*k,'fa'+q],[1.09,a*.215,0,.06*k,.064*k,'fa'+q]],'cloth',sk,{wr:.05});for(const z of[-.03,0,.03])b.box('ha'+q,'cloth','#2a2420',a*.215,.765,z-.02,.013,.06,.014,.25);b.sph('th'+q,'cloth','#3a1210',a*.1,.72,-.085,.034,.052,.016);b.sph('th'+q,'cloth',s,a*.092,.685,-.083,.02,.05,.013);}
  // ropa rota, costillas y sangre
  const he=(h,x,y,z,a,c,k=1)=>{const r=rng(i*13+x*900|0);b.sph(h,'cloth','#2a0c0b',x,y,z,a,c,.022*k);for(let n=0;n<7;n++){const g=n/7*6.28+r();b.sph(h,'cloth',n%2?s:'#5a1c18',x+Math.cos(g)*a*.86,y+Math.sin(g)*c*.86,z-.002,a*(.22+r()*.16),c*(.2+r()*.2),.017*k);}};
  he('chest',-.06,1.345,-.108,.07,.08);for(let k=0;k<3;k++)for(let n=0;n<7;n++)b.sph('chest','cloth','#b8a98a',-.105+n*.015,1.303+k*.036+n*.0028,-.124-Math.sin(n/6*PI)*.007,.0105,.0068,.0068);he('spine',.07,1.13,-.098,.045,.055);he('chest',.1,1.34,.108,.055,.085);
  // cabeza: craneo hundido, mandibula caida y ojos encendidos
  b.loft([[1.47,0,.01,.06,.062,'chest'],[1.57,0,0,.052,.056,'neck','head',.5]],'cloth',sk);{const a=new THREE.Color(sk),n=new THREE.Color(o),f=new THREE.Color(s),h=new THREE.Color(),r=rng(i*7+3),mx=(r()-.5)*.03;cabeza(b,(x,y,z)=>{const ax=Math.abs(x),e=gs(ax,.031,.013)*gs(y,1.636,.011)*(z<0?1:0),c=gs(ax,.047,.012)*gs(y,1.585,.016),bo=gs(x,0,.022)*gs(y,1.561,.01)*(z<0?1:0),v=Math.sin(x*90+y*60)*Math.sin(y*120-z*70);h.copy(a).multiplyScalar(1+v*.13).lerp(n,clamp(e*1.1+c*.55+bo*1.3,0,.95));if(z<0){const m=gs(x-mx*.5,0,.021)*gs(y,1.556,.014),g=Math.max(0,Math.sin(x*310+i*2)*.6+Math.sin(x*170+i)*.5)*gs(x,0,.026)*(y<1.555?1:0);h.lerp(f,clamp((m*1.15+g*.7)*(1+v*.5),0,.9));}return h;},'piel',1.1);}b.box('head','cloth','#d6caa6',0,1.563,-.0985,.036,.007,.006);b.box('head','cloth','#c2b48c',0,1.549,-.096,.03,.006,.006);
  for(const a of[-1,1]){b.sph('head','glow',ojo,a*.0335,1.637,-.0905,.0092,.0068,.007);b.sph('head','cloth',sk,a*.0855,1.625,.012,.01,.026,.018);}
  if(!C&&!J)b.sph('head','cloth',['#1d1814','#4a3a26','#2c2a2a','#5a5148'][i%4],.006,1.742,.026,.0885,.07,.1);
  if(!C&&!J&&!X){b.box('chest','cloth',sh,.0,1.0,.1,.24,.16,.012,.15,0,.1);if(i%4===1)b.box('chest','cloth','#8a2a22',.02,1.4,-.13,.045,.2,.012);if(i%4===3)b.box('chest','cloth','#c8a040',0,1.3,-.128,.34,.05,.012);}
  if(X){b.sph('spine','cloth',sk,0,1.16,-.07,.2,.2,.19);for(const[x,y,z,r]of[[.06,1.2,-.235,.05],[-.08,1.12,-.225,.042],[.03,1.05,-.215,.036],[-.03,1.27,-.205,.034],[.14,1.14,-.17,.04],[-.15,1.22,-.15,.036]])b.sph('spine','glow','#ff8a20',x,y,z,r);b.sph('chest','glow','#ffa030',.1,1.42,.09,.045);b.sph('chest','glow','#ff8a20',-.09,1.34,.12,.055);}
  if(J){const H='#17151c',A='#7a5a30';b.loft([[1.1,0,0,.2,.16,'spine'],[1.26,0,-.004,.24,.18,'spine','chest',.5],[1.4,0,0,.25,.18,'chest'],[1.5,0,.01,.15,.13,'chest']],'cloth',H,{s:18});for(const a of[-1,1]){const q=a>0?'R':'L';b.sph('ua'+q,'cloth',H,a*.24,1.42,0,.13,.11,.13);for(let k=0;k<3;k++)b.loft([[1.47,a*(.17+k*.06),0,.024,.024,'ua'+q],[1.62-k*.03,a*(.2+k*.085),0,.002,.002,'ua'+q]],'cloth','#a89878',{s:6});b.loft([[1.72,a*.07,0,.028,.028,'head'],[1.8,a*.13,-.02,.02,.02,'head'],[1.9,a*.14,-.07,.002,.002,'head']],'cloth','#a89878',{s:7});b.box('th'+q,'cloth',H,a*.13,.74,-.1,.15,.24,.05);b.box('sh'+q,'cloth',A,a*.11,.46,-.1,.15,.2,.04);b.tor('fa'+q,'cloth',A,a*.217,1.0,0,.085,.016);}
    for(const[x,y,w,r]of[[0,1.34,.2,.5],[.06,1.24,.16,-.6],[-.08,1.2,.13,.2]])b.box('chest','glow','#ff5a20',x,y,-.178,w,.016,.012,0,0,r);b.box('head','cloth',H,0,1.735,-.085,.19,.034,.05);}
  return b;}
// zombis: piel apagada y amoratada, barro que sube desde los pies y salpicones de sangre seca, pintados en el color de
// cada vertice (no cuesta nada al dibujar). Cada variante lleva sus propias manchas
function ensucia(L,i,t,pc){const P0=new THREE.Color(pc||'#a8b89a'),pl=P0.r+P0.g+P0.b,pv=[P0.r/pl,P0.g/pl,P0.b/pl],podre=new THREE.Color(t==='bomba'?'#6d6a3c':t==='corredor'?'#6e4a44':'#56604a');const r=rng(i*31+(t==='jefe'?5:t==='corredor'?3:t==='bomba'?2:1)*97),S=[];for(let k=0;k<11;k++)S.push([(r()-.5)*.5,.35+r()*1.25,r()<.5?-1:1,.035+r()*.08]);
  const san=new THREE.Color('#2e0706'),bar=new THREE.Color('#231d15'),mor=new THREE.Color('#3b2f46'),c=new THREE.Color();
  for(const g of L){const P=g.attributes.position.array,C=g.attributes.color;if(!C)continue;const A=C.array;
    for(let k=0;k<P.length;k+=3){const x=P[k],y=P[k+1],z=P[k+2];c.setRGB(A[k],A[k+1],A[k+2]);
      const n=Math.sin(x*37+y*23+i)*Math.sin(y*41-z*29+i*2)*Math.sin(z*33+x*19),m=Math.sin(x*9+y*7+i)*Math.sin(y*11-z*8);
      // la piel (mismo tono que la del zombi, con su sombreado) se apaga hacia un verde gris de muerto
      {const sl=c.r+c.g+c.b||1,dd=Math.abs(c.r/sl-pv[0])+Math.abs(c.g/sl-pv[1])+Math.abs(c.b/sl-pv[2]);if(dd<.05){const k=sl/pl;c.copy(podre).multiplyScalar(Math.min(1.1,k)).lerp(mor,clamp(n*.8+.1,0,1)*.35);}}
      const l=(c.r+c.g+c.b)/3;c.r+=(l*.9-c.r)*.4;c.g+=(l*1.03-c.g)*.4;c.b+=(l*.88-c.b)*.4;c.multiplyScalar(.74+n*.1);
      c.lerp(mor,clamp(m-.35,0,1)*.7);c.lerp(bar,clamp((.6-y)/.55,0,1)*.6);
      for(const[sx,sy,sz,sr]of S){if(z*sz<0)continue;const d=Math.hypot(x-sx,y-sy)/sr;if(d<1)c.lerp(san,Math.min(.85,(1-d)*1.6)*(.65+.35*Math.sin(x*210+y*170)));}
      A[k]=c.r;A[k+1]=c.g;A[k+2]=c.b;}
    C.needsUpdate=true;}}
const cache={},bcache={},piezas={};
// el cuerpo entero en una sola pieza, para el borde y para el hielo
function silueta(key){let g=bcache[key];if(!g){g=bcache[key]=mergeGeometries(cache[key].map(({g})=>{const q=new THREE.BufferGeometry();for(const k of['position','normal','skinIndex','skinWeight'])q.setAttribute(k,g.attributes[k]);return q;}));g.userData.keep=1;g.boundingSphere=new THREE.Sphere(V(0,1,0),1.7);}return g;}
const hielos={};
function escarcha(k){return hielos[k]||(hielos[k]=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{a:{value:k>1?.62:.26}},
  vertexShader:'#include <common>\n#include <skinning_pars_vertex>\nvarying float f;varying vec3 w;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\ntransformed+=objectNormal*.012;\n#include <skinning_vertex>\n#include <project_vertex>\nw=position;f=1.-abs(dot(normalize(normalMatrix*objectNormal),normalize(-mvPosition.xyz)));}',
  fragmentShader:'uniform float a;varying float f;varying vec3 w;void main(){float n=sin(w.x*61.)*sin(w.y*47.)*sin(w.z*53.);vec3 c=mix(vec3(.38,.7,.92),vec3(.95,1.,1.),clamp(f*f+n*.35,0.,1.));gl_FragColor=vec4(c,clamp(a+f*.4+n*.12,0.,.95));\n#include <colorspace_fragment>\n}'}));}
// muñon: carne viva con el hueso asomando. Mira hacia abajo, salvo el del cuello
let mmat;
function munon(b){
  if(!mmat)mmat=[new THREE.MeshStandardMaterial({color:'#5e0e0b',roughness:.32}),new THREE.MeshStandardMaterial({color:'#d8cbb0',roughness:.6}),new THREE.SphereGeometry(1,10,7),new THREE.CylinderGeometry(.6,1,1,7)];
  const[c,h,e,t]=mmat,r=b===16?.05:b<4?.047:.062,g=new THREE.Group(),pon=(G,M,x,y,z,a,l,q)=>{const m=new THREE.Mesh(G,M);m.userData.keep=1;m.position.set(x,y,z);m.scale.set(a,l,q);g.add(m);return m;};
  pon(e,c,0,0,0,r,r*.75,r);
  for(let i=0;i<5;i++){const a=i*1.26+b;pon(e,c,Math.cos(a)*r*.65,-r*.55,Math.sin(a)*r*.65,r*.3,r*(.5+(i%3)*.25),r*.3);}
  pon(t,h,0,-r*.95,0,r*.3,r*1.1,r*.3);
  if(b===16)g.rotation.x=PI;
  return g;
}
// ---------- PERSONAJE ANIMADO ----------
const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v0=V(),v1=V(),v2=V(),v3=V(),m0=new THREE.Matrix4(),DN=V(0,-1,0);
// hueco del puno cerrado respecto al hueso de la mano y giro del cuchillo para que el mango vaya por el
const PUNO=new THREE.Vector3(-.02,-.075,0),QPU=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2),M1=new THREE.Matrix4();
export class Character{
  constructor(kind,idx=0,team=-1){
    if(IMPORT_K.includes(kind)&&!IMPORT[kind])kind='sol';const IM=IMPORT[kind],JJ=IM?IM.J:J;this.J=JJ;
    const key=kind+idx+'_'+team;let parts=cache[key];if(!parts&&IM)parts=cache[key]=team>=0?IM.parts.concat(brazaletes(IM.parts,JJ,team)):IM.parts;if(!parts){const b=kind==='nomad'?buildNomad():kind==='op'?buildOperador():kind==='zombi'?buildZombie(idx,team):buildSoldier(idx,team);for(const m in b.p)b.p[m]=b.p[m].map(g=>{if(m==='face'){if(g.index)g=g.toNonIndexed();g.setAttribute('dt',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));return g;}return proyecta(g,2.6);});ocluye(Object.entries(b.p).flatMap(q=>q[1]),.014,.85,[1.7,3,5.5]);if(kind==='zombi')ensucia(Object.entries(b.p).filter(q=>q[0]!=='glow').flatMap(q=>q[1]),idx,team,b.pc);parts=cache[key]=Object.entries(b.p).map(([m,l])=>{const g=mergeGeometries(l);g.userData.keep=1;g.boundingSphere=new THREE.Sphere(V(0,1,0),1.7);return{m,g};});}
    this.root=new THREE.Group();this.root.userData.personaje=1;this.bones={};const list=[];for(const n of BN){const o=new THREE.Bone(),[p,x,y,z]=JJ[n];o.name=n;this.bones[n]=o;list.push(o);if(p){const q=JJ[p];o.position.set(x-q[1],y-q[2],z-q[3]);this.bones[p].add(o);}else o.position.set(x,y,z);o.userData.r=o.position.clone();}
    const inv=BN.map(n=>new THREE.Matrix4().makeTranslation(-JJ[n][1],-JJ[n][2],-JJ[n][3])),sk=new THREE.Skeleton(list,inv);this.body=new THREE.Group();this.body.add(this.bones.hips);this.root.add(this.body);this.meshes=[];
    for(const{m,g,mat}of parts){const s=new THREE.SkinnedMesh(g,mat||gm((kind==='sol'||kind==='op')&&MAT[m+'S']?m+'S':m));s.userData.keep=1;s.boundingSphere=g.boundingSphere;s.bind(sk,new THREE.Matrix4());s.castShadow=false;s.receiveShadow=true;this.body.add(s);this.meshes.push(s);}
    this.sk=sk;this.key=key;this.ph0=Math.random()*9;this.gun=null;this.gh=new THREE.Group();this.body.add(this.gh);this.ph=Math.random()*6;this.t=Math.random()*9;this.dead=0;this.kick=0;this.tiro=0;this.kind=kind;this.crouch=0;this.speed=0;this.hy=0;this.air=0;
    if(kind==='nomad'){const o=this.orb=new THREE.Group(),G=new THREE.MeshStandardMaterial({color:'#b98440',metalness:1,roughness:.3});o.add(new THREE.Mesh(new THREE.SphereGeometry(.05,16,12),new THREE.MeshStandardMaterial({color:'#20222c',metalness:.9,roughness:.3})),new THREE.Mesh(new THREE.TorusGeometry(.05,.008,6,24),G),new THREE.Mesh(new THREE.TorusGeometry(.1,.0035,6,36),G),new THREE.Mesh(new THREE.TorusGeometry(.125,.0025,6,36),G));o.children[3].rotation.x=1.2;const c=new THREE.Mesh(new THREE.SphereGeometry(.024,12,10),new THREE.MeshBasicMaterial({color:'#6db4ff',toneMapped:false}));c.position.z=-.036;o.add(c);const h=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#2f7bff',blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));h.scale.setScalar(.3);o.add(h);this.root.add(o);o.traverse(x=>x.userData.keep=1);}
  }
  // marca a este personaje como enemigo del jugador
  enemigo(si){if(this.bor){this.bor.removeFromParent();this.bor=null;}if(!si)return;const g=silueta(this.key);
    const s=this.bor=new THREE.SkinnedMesh(g,borde);s.userData.keep=1;s.boundingSphere=g.boundingSphere;s.bind(this.sk,new THREE.Matrix4());this.body.add(s);}
  // postura de zombi: brazos por delante, cabeza caida y zarpazo
  zombi(s,ph,m){const B=this.bones,t=this.t,C=s.zom==='corredor',J=s.zom==='jefe',w=Math.sin(t*1.7+this.ph0),k=s.at||0,z=k?Math.sin(clamp(k/.5,0,1)*PI*.5)*(k<.5?1:Math.max(0,1-(k-.5)*4)):0,sl=s.sl||0,u=sl?(sl<.62?Math.min(1,sl/.45):Math.max(0,1-(sl-.62)*9)):0,su=s.sube||0;
    const L=C?.42:J?.16:.2;B.spine.rotation.x-=L*.6-z*.25+u*-.3;B.chest.rotation.set(-L*.5+w*.03+(k>.5?-.35*(1-k)*2:0),Math.sin(ph)*.12*(1+m),w*.05);B.hips.rotation.z+=w*.03;B.neck.rotation.set(.12+L*.5,0,w*.1);B.head.rotation.set(L*.5+.05,w*.12,.16*Math.sin(t*.8+this.ph0));
    for(const[q,o,x]of[['R',PI,1],['L',0,-1]]){const a=C?Math.sin(ph+o)*.9*m-.2:J?.35+Math.sin(ph+o)*.35*m:1.12+Math.sin(t*2.1+o)*.1+(q==='L'?-.22:.1);B['ua'+q].rotation.set(lerp(lerp(lerp(a,2.7,z),2.95,u),2.6,su),0,x*(J?.24:.1)-x*z*.25);B['fa'+q].rotation.set(lerp(C?1.1:J?.55:.32,.35,Math.max(z,u)),0,0);}
    if(!C)B.thR.rotation.x*=.62;
    if(su||sl)return;
    const tipo=this.variante;
    if(tipo===1){B.head.rotation.x-=.55;B.uaR.rotation.z+=.44;B.uaL.rotation.z-=.44;}
    if(tipo===2||tipo===8){B.chest.rotation.y*=.4;B.faR.rotation.x+=.6;B.faL.rotation.x+=.6;}
    if(tipo===3){B.spine.rotation.x-=.5;B.neck.rotation.x+=.52;B.uaR.rotation.x+=.5*Math.sin(ph);B.uaL.rotation.x-=.5*Math.sin(ph);}
    if(tipo===4){B.chest.rotation.x+=.18*Math.sin(t*4);B.head.rotation.x-=.24;}
    if(tipo===5){B.uaR.rotation.x+=.6;B.faR.rotation.x+=.38*Math.cos(t*3);}
    if(tipo===6)B.spine.rotation.x-=.19*m;
    if(tipo===7)B.chest.rotation.z+=.14*Math.sin(t*2);
    if(tipo===9){B.uaR.rotation.z+=1;B.uaL.rotation.z-=1;}}
  // ---------- DESMEMBRAR ----------
  // el hueso cortado se encoge a nada y en su sitio queda un muñon
  corta(mask){
    for(const m of this.mun||[])m.removeFromParent();
    this.mun=[];
    for(const[b,n]of Object.entries({1:'faR',2:'faL',4:'shR',8:'shL',16:'head'})){
      const h=this.bones[n],si=!!(mask&b);
      h.scale.setScalar(si?.001:1);
      if(!si)continue;
      const m=munon(+b);
      m.position.copy(h.userData.r);h.parent.add(m);this.mun.push(m);
    }
  }
  // el trozo de verdad: los triangulos del cuerpo que cuelgan de ese hueso, con el origen en la articulacion
  pieza(raiz){
    const k=this.key+raiz;
    let P=piezas[k];
    if(!P){
      const si=new Set(),[,x,y,z]=this.J[raiz];
      BN.forEach((n,i)=>{for(let p=n;p;p=J[p][0])if(p===raiz)si.add(i);});
      P=piezas[k]=[];
      for(const{m,g,mat}of cache[this.key]){
        const I=g.attributes.skinIndex,W=g.attributes.skinWeight,ix=g.index,N=ix?ix.count:I.count,l=[];
        const en=v=>{let s=0;for(let c=0;c<4;c++)if(si.has(I.getComponent(v,c)))s+=W.getComponent(v,c);return s>.5;};
        for(let i=0;i<N;i+=3){const t=[0,1,2].map(c=>ix?ix.getX(i+c):i+c);if(t.every(en))l.push(...t);}
        if(!l.length)continue;
        const o=new THREE.BufferGeometry();
        for(const[a,q]of Object.entries(g.attributes)){
          if(a.startsWith('skin'))continue;
          const d=new Float32Array(l.length*q.itemSize);
          l.forEach((v,j)=>{for(let c=0;c<q.itemSize;c++)d[j*q.itemSize+c]=q.getComponent(v,c);});
          o.setAttribute(a,new THREE.BufferAttribute(d,q.itemSize));
        }
        o.translate(-x,-y,-z);o.userData.keep=1;P.push([o,m,mat]);
      }
    }
    const G=new THREE.Group();
    for(const[g,m,mat]of P){const s=new THREE.Mesh(g,mat||gm(m));s.userData.keep=1;G.add(s);}
    const t=munon(raiz==='head'?16:raiz[0]==='f'?1:4);t.rotation.x+=PI;G.add(t);
    return G;
  }
  // sin piernas: tumbado boca abajo, tirando del cuerpo con los brazos
  arrastra(s,ph){
    const B=this.bones,t=this.t,z=s.at?Math.sin(clamp(s.at/.6,0,1)*PI):0;
    this.body.rotation.set(-PI/2*.95,0,Math.sin(ph)*.07);this.body.position.set(0,.16,.8);
    B.hips.position.y=.97;B.hips.rotation.set(0,Math.sin(ph)*.12,0);B.spine.rotation.set(.3+z*.25,0,Math.sin(ph)*.1);B.chest.rotation.set(.22+z*.2,Math.sin(ph)*.2,0);B.neck.rotation.set(.3,0,0);B.head.rotation.set(.45,Math.sin(t*1.3+this.ph0)*.15,.12);
    for(const[q,o,x]of[['R',0,1],['L',PI,-1]]){
      const a=Math.sin(ph+o),c=Math.max(0,Math.cos(ph+o));
      B['ua'+q].rotation.set(lerp(2.35+a*.5,2.95,z),0,x*(.28+c*.25));B['fa'+q].rotation.set(lerp(.55-a*.4,.1,z),0,0);
      B['th'+q].rotation.set(-.05+a*.1,0,x*.09);B['sh'+q].rotation.x=-.1-c*.25;B['ft'+q].rotation.x=-.8;
    }
  }
  // capa de escarcha por encima: 1 helandose, 2 congelado del todo
  capa(k){
    if((this.cap||0)===k)return;
    this.cap=k;this.esc?.removeFromParent();this.esc=null;
    if(!k)return;
    const g=silueta(this.key),s=this.esc=new THREE.SkinnedMesh(g,escarcha(k));
    s.userData.keep=1;s.boundingSphere=g.boundingSphere;s.bind(this.sk,new THREE.Matrix4());this.body.add(s);
  }
  setGun(g){if(this.gun)this.gh.remove(this.gun);this.gun=g;if(g)this.gh.add(g);}
  ik(up,lo,ha,target,pole){ // dos huesos en el espacio del cuerpo
    const B=this.bones,A=.28,L=.25;B[up].getWorldPosition(v0);this.body.worldToLocal(v0);v1.copy(target).sub(v0);let d=clamp(v1.length(),.08,A+L-.004);v1.normalize();const c=clamp((A*A+d*d-L*L)/(2*A*d),-1,1),s=Math.sqrt(1-c*c);v2.copy(pole).addScaledVector(v1,-pole.dot(v1)).normalize();
    v3.copy(v1).multiplyScalar(c).addScaledVector(v2,s);q0.setFromUnitVectors(DN,v3);this.parentQ(B[up],q1);B[up].quaternion.copy(q1.invert()).multiply(q0);
    v3.multiplyScalar(-A).addScaledVector(v1,d).normalize();q2.setFromUnitVectors(DN,v3);B[lo].quaternion.copy(q0).invert().multiply(q2);}
  parentQ(b,o){o.identity();for(let p=b.parent;p&&p!==this.body;p=p.parent)o.premultiply(p.quaternion);return o;}
  // s: {pos,yaw,pitch,vel,ground,crouch,reload(0-1),dead,deadYaw}
  update(dt,s){
    const B=this.bones,R=this.root;this.t+=dt;R.position.copy(s.pos);const cr=this.crouch=lerp(this.crouch,s.crouch?1:0,1-Math.exp(-10*dt));
    if(s.dead){this.dead=Math.min(1,this.dead+dt*1.9);}else this.dead=0;const D=this.dead,De=D<.75?(D/.75)**2:1-Math.sin((D-.75)*4*PI)*.03;
    if(this.bor)this.bor.visible=bordeOn&&!s.dead;R.rotation.y=s.yaw;const sy=Math.sin(s.yaw),cy=Math.cos(s.yaw),fw=-s.vel.x*sy-s.vel.z*cy,rt=s.vel.x*cy-s.vel.z*sy,sp=s.dead?0:Math.hypot(s.vel.x,s.vel.z);this.speed=lerp(this.speed,sp,1-Math.exp(-12*dt));const m=clamp(this.speed/4.6,0,1.25);
    // pasos: la zancada (A) crece con la velocidad y el ritmo se ajusta para que el pie no resbale por el suelo.
    // Al girar parado da pasitos en el sitio (gi). ac: si acelera o frena, para inclinarse
    const dy=s.dead||this.yA===undefined?0:Math.atan2(Math.sin(s.yaw-this.yA),Math.cos(s.yaw-this.yA))/Math.max(dt,1e-3);this.yA=s.yaw;this.yr=lerp(this.yr||0,dy,1-Math.exp(-10*dt));
    this.gi=lerp(this.gi||0,this.speed<.7&&s.ground&&!s.dead?clamp(Math.abs(this.yr)/3,0,1):0,1-Math.exp(-8*dt));const gi=this.gi;
    this.ac=lerp(this.ac||0,clamp((this.speed-(this.sp0??this.speed))/Math.max(dt,1e-3)/8,-1,1),1-Math.exp(-6*dt));this.sp0=this.speed;
    const A=clamp(.18+this.speed*.13,0,.95)*clamp(this.speed/1.2,0,1),cad=clamp(this.speed/(1.7*Math.sin(Math.max(.25,A))),1.4,3.4);
    this.ph+=dt*(PI*cad*(m>.04?1:0)+gi*PI*2.2);let hyT=0;if(sp>.4){hyT=Math.atan2(-rt,Math.abs(fw)<.3&&Math.abs(rt)>.3?.8:Math.abs(fw))*(fw<-.3?-1:1);hyT=clamp(hyT,-1,1);}this.hy=lerp(this.hy,hyT-clamp((this.yr||0)*.06,-.35,.35),1-Math.exp(-9*dt));const dir=fw<-.3?-1:1,ph=this.ph*dir;this.air=lerp(this.air,s.ground?0:1,1-Math.exp(-12*dt));const air=this.air;
    // el peso pasa de una pierna a otra (la cadera se va al lado del pie que pisa) y, parado, se mece un poco
    if(this.hx0===undefined)this.hx0=B.hips.position.x;const quieto=1-Math.min(1,m*3),mece=Math.sin(this.t*.6+this.ph0);
    B.hips.position.x=this.hx0+Math.sin(ph)*.022*Math.min(1,m*1.5+gi)+mece*.012*quieto;
    B.hips.position.y=.97-cr*.36-Math.abs(Math.sin(ph))*.03*(m+gi*.3)-(.02);B.hips.rotation.set(-m*.12*dir-cr*.1-this.ac*.06*dir,this.hy+Math.sin(ph)*.07*m,Math.sin(ph)*.035*m+mece*.02*quieto);
    for(const[q,o]of[['R',0],['L',PI]]){const a=Math.sin(ph+o),c=Math.cos(ph+o);const st=q==='R'?-.05:.08;B['th'+q].rotation.set((a*(A+.22*gi)+m*.1+st)*(1-air)+cr*1.25+air*(q==='R'?.7:.15),0,(q==='R'?1:-1)*.05*(1+cr*2));B['sh'+q].rotation.x=-(Math.max(0,c)*(A*1.5+gi*.5)+.1*m+.06)*(1-air)-cr*(1.75-Math.max(0,c)*.0)-air*.9;B['ft'+q].rotation.x=-(B['th'+q].rotation.x+B['sh'+q].rotation.x)*.75+B.hips.rotation.x*-.4;}
    const br=Math.sin(this.t*1.8)*.012,pi=clamp(s.pitch,-1.1,1.1);// el pecho gira al reves que la cadera al andar y se echa hacia delante al arrancar (hacia atras al frenar)
    B.spine.rotation.set(-cr*.12+m*.02*dir-this.ac*.1*dir,-this.hy*.55-Math.sin(ph)*.04*m,0);B.chest.rotation.set(pi*.45+br-.05,-this.hy*.45-.22-Math.sin(ph)*.05*m,-Math.sin(ph)*.03*m);B.neck.rotation.set(pi*.25,.12,0);B.head.rotation.set(pi*.2+.06,.1,-.06);
    const cl=.12+m*.62*(fw>0?1:.2)+Math.sin(this.t*2.3+this.ph)*.05;B.c0.rotation.set(-cl*.5-cr*.5,0,0);B.c1.rotation.set(-cl*.45+Math.sin(ph*2)*.09*m,0,Math.sin(this.t*2)*.05);B.c2.rotation.set(-cl*.4+Math.sin(ph*2-1)*.16*m,0,Math.sin(this.t*2-1)*.07);
    // en el menu descansa el peso en una pierna, con la otra adelantada
    if(s.asoma){
      // La cintura queda hacia el asiento mientras salen los hombros y el arma.
      const k=s.asoma*s.lado;
      B.hips.position.x+=.32*k;
      for(const pierna of [B.thR,B.thL])pierna.rotation.z+=.78*k;
      B.spine.rotation.z+=.39*k;B.chest.rotation.z-=.12*k;
      B.neck.rotation.z-=.23*k;
    }
    if(s.menu){B.hips.position.y=.957;B.hips.rotation.set(0,.2,.05);B.spine.rotation.set(-.02,-.12,-.07);B.chest.rotation.set(br-.03,-.18,-.01);B.neck.rotation.set(.02,.06,.03);B.head.rotation.set(.02,.06,-.03);
      B.thR.rotation.set(-.03,0,-.03);B.shR.rotation.x=-.02;B.ftR.rotation.set(.05,0,-.02);B.thL.rotation.set(.2,0,-.17);B.shL.rotation.x=-.3;B.ftL.rotation.set(.1,.1,.12);}
    this.kick=Math.max(0,this.kick-dt*9);this.tiro=Math.max(0,this.tiro-dt*2);R.updateMatrixWorld(true);
    // arma y brazos
    const g=this.gun;if(g){const u=g.userData,pist=u.a.muzzle[0]<.26;B.chest.getWorldPosition(v0);this.body.worldToLocal(v0);const rl=s.reload?Math.sin(clamp(s.reload,0,1)*PI):0,run=s.sprint?1:0;this.run=lerp(this.run||0,run,1-Math.exp(-9*dt));const rr=this.run;
      this.gh.position.set(v0.x+.1-rr*.05,v0.y+(pist?.17:.1)-rr*.14-rl*.05,v0.z-(pist?.42:.27)+this.kick*.04+rr*.08);this.gh.position.y+=pi*.28-Math.abs(Math.sin(ph))*.012*m;this.gh.position.x+=Math.sin(ph)*.008*m;this.gh.position.z+=Math.abs(pi)*.06;this.gh.rotation.set(pi+rl*.35-rr*.35,rr*.75,rl*.25,'YXZ');
      if(u.id==='bastion'){
        this.gh.position.set(0,v0.y+(s.guardia?.08:-.14)-rr*.1,v0.z-.49-this.kick*.12);
        this.gh.rotation.set(pi*.45,rr*.6,0);
      }
      const abrazo=s.menu&&this.kind==='nomad'&&!pist&&u.fore.z<-.08&&u.id!=='bastion';
      B.haR.quaternion.identity();B.haL.quaternion.identity();
      if(abrazo){
        this.gh.position.set(.104,v0.y-.078+br*.36,v0.z-.228);
        this.gh.rotation.set(.23+br*.35,1.26,-.055,'YXZ');
      }else if(s.menu){this.gh.position.set(.13,v0.y-.12,v0.z-.24);this.gh.rotation.set(.32,.95,-.12,'YXZ');}
      // cuchillo en mano: el brazo se arma por detras de la cabeza, suelta y acompaña hacia abajo; la otra mano queda libre
      const filo=u.id==='filo',mano1=filo||u.id==='cuchillo';
      if(filo){const k=this.tiro>0?1-this.tiro:1,ar=smooth(k/.2)*(1-smooth((k-.22)/.12)),go=smooth((k-.22)/.14)*(1-smooth((k-.5)/.45));
        this.gh.position.x+=ar*.12-go*.2;this.gh.position.y+=ar*.34-go*.12;this.gh.position.z+=ar*.42-go*.16;this.gh.rotation.x+=ar*.9-go*1.3;g.visible=k<.26||k>.72;}
      this.gh.updateMatrix();const T=v=>v.clone().applyMatrix4(this.gh.matrix);const gr=T(u.grip),fo=T(u.fore);if(rl>0){fo.y-=rl*.14;fo.z+=rl*.12;}if(mano1&&!s.menu)fo.set(v0.x-.25,v0.y-.22,v0.z-.26);
      if(abrazo){
        // El centro del puño está adelantado respecto al hueso de la muñeca.
        const sujetar=(lado,punto,eje,giro,palma,codo)=>{
          const orientacion=this.gh.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(eje,giro));
          const muneca=punto.sub(palma.applyQuaternion(orientacion));
          this.ik('ua'+lado,'fa'+lado,'ha'+lado,muneca,codo);
          const mano=B['ha'+lado];
          mano.quaternion.copy(this.parentQ(mano,q1)).invert().multiply(orientacion);
        };
        sujetar('R',gr,V(1,0,0),1.31,V(-.023,-.067,-.004),V(.34,-1,.18));
        if(u.a.vert)sujetar('L',fo,V(1,0,0),1.37,V(.023,-.067,-.004),V(-.3,-1,.18));
        else sujetar('L',fo,V(0,0,1),2.42,V(.021,-.065,-.004),V(-.36,-1,.18));
      }else{
        gr.z+=.02;this.ik('uaR','faR','haR',gr,v3.set(.75,-.65,.35).clone());fo.y-=.03;this.ik('uaL','faL','haL',fo,v3.set(-.6,-.8,.1).clone());
        // el cuchillo va dentro del puno: el mango pasa por el hueco de los dedos (eje Z de la mano, la hoja sale por el pulgar)
        if(u.id==='cuchillo'&&!s.menu){const h=B.haR;this.body.updateMatrixWorld(true);M1.copy(this.body.matrixWorld).invert().multiply(h.matrixWorld);M1.decompose(v1,q1,v2);
          this.gh.quaternion.copy(q1).multiply(QPU);this.gh.position.copy(PUNO).applyMatrix4(M1).sub(u.grip.clone().applyQuaternion(this.gh.quaternion));}}
    }
    else for(const[q,o,x]of[['R',PI,1],['L',0,-1]]){B['ua'+q].rotation.set(Math.sin(ph+o)*.6*m,0,x*.12);B['fa'+q].rotation.set(.25+m*.7,0,0);}
    if(s.zom&&!s.dead&&!s.rastra)this.zombi(s,ph,m);
    if(s.rastra){this.arrastra(s,ph);if(D>0){B.spine.rotation.x*=1-D;B.chest.rotation.x*=1-D;B.neck.rotation.x*=1-D;B.head.rotation.set(.1,.5*D,0);this.body.position.y=.16-.03*D;}}
    else if(D>0){const k=De;B.uaR.rotation.set(1.2*k,0,1.1*k);B.uaL.rotation.set(.5*k,0,-1.3*k);B.thR.rotation.x=.5*k;B.shR.rotation.x=-.9*k;B.thL.rotation.x=.1*k;this.body.rotation.set((s.deadF??1)*k*PI/2*.97,(s.lateral||0)*k*1.35,0,'YXZ');this.body.position.set(0,k*.13,0);this.gh.visible=D<.25;}
    else{if(s.golpe){B.uaR.rotation.z+=s.golpe*.22;B.uaL.rotation.z+=s.golpe*.22;}this.body.rotation.set(0,0,0);this.body.position.set(0,0,0);this.gh.visible=true;}
    if(this.orb){const o=this.orb;o.position.set(.48+Math.sin(this.t*.9)*.05,1.78+Math.sin(this.t*1.6)*.05-cr*.4,.12);o.rotation.y=-.2;o.children[2].rotation.set(1.1,this.t*1.1,0);o.children[3].rotation.set(.4,-this.t*.8,.6);o.visible=!s.dead;}
  }
}
