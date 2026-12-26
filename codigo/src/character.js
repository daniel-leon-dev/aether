import {THREE,clamp,lerp,rng} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvasTex,glowTex} from './textures.js';
const PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z);
// esqueleto: mira hacia -Z, brazos caidos en reposo
const J={hips:[null,0,.97,0],spine:['hips',0,1.1,0],chest:['spine',0,1.27,0],neck:['chest',0,1.49,.01],head:['neck',0,1.57,0],
 uaR:['chest',.2,1.42,0],faR:['uaR',.215,1.14,0],haR:['faR',.22,.89,0],uaL:['chest',-.2,1.42,0],faL:['uaL',-.215,1.14,0],haL:['faL',-.22,.89,0],
 thR:['hips',.1,.93,0],shR:['thR',.11,.51,0],ftR:['shR',.112,.09,0],thL:['hips',-.1,.93,0],shL:['thL',-.11,.51,0],ftL:['shL',-.112,.09,0],
 c0:['hips',0,1.0,.1],c1:['c0',0,.72,.13],c2:['c1',0,.44,.15]};
const BN=Object.keys(J),BI=Object.fromEntries(BN.map((n,i)=>[n,i]));
class Body{
  constructor(){this.p={};this.r=rng(9);}
  put(g,mat){(this.p[mat]||(this.p[mat]=[])).push(g);}
  // pieza rigida unida a un hueso
  rig(g,bone,mat,col){if(g.index)g=g.toNonIndexed();const n=g.attributes.position.count,c=new THREE.Color(col),C=new Float32Array(n*3),I=new Uint16Array(n*4),W=new Float32Array(n*4);for(let i=0;i<n;i++){C.set([c.r,c.g,c.b],i*3);I[i*4]=BI[bone];W[i*4]=1;}
    if(mat!=='face'&&mat!=='hair')g.deleteAttribute('uv');for(const k in g.attributes)if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4));this.put(g,mat);return this;}
  box(bone,mat,col,x,y,z,w,h,d,rx=0,ry=0,rz=0){const b=Math.min(w,h,d)*.18,g=new THREE.ExtrudeGeometry(rect(w-2*b,h-2*b),{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:1});g.translate(0,0,-(d-2*b)/2);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  cyl(bone,mat,col,x,y,z,r,h,rx=0,rz=0,r2=r,s=12){const g=new THREE.CylinderGeometry(r,r2,h,s);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,0,rz)));g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  tor(bone,mat,col,x,y,z,r,t,rx=0,ry=0,sx=1,sz=1,s=22){const band=r>.04;if(band)r*=.93;const g=new THREE.TorusGeometry(r,band&&mat==='cloth'?t*.55:t,6,s);g.rotateX(PI/2);if(band&&mat==='cloth')g.scale(1,3,1);g.scale(sx,1,sz);g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,0)));g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  sph(bone,mat,col,x,y,z,a,b=a,c=a){const g=new THREE.SphereGeometry(1,14,10);g.scale(a,b,c);g.translate(x,y,z);return this.rig(g,bone,mat,col);}
  // tubo organico con pesos mezclados: anillos [y,cx,cz,rx,rz,huesoA,huesoB,pesoB,color?]
  loft(rings,mat,col,o={}){const S=o.s||14,n=rings.length,P=[],C=[],I=[],W=[],X=[],wr=o.wr||0,c0=new THREE.Color(col);
    rings.forEach((r,j)=>{const c=r[8]?new THREE.Color(r[8]):c0;for(let i=0;i<=S;i++){const a=o.open?-PI/2+o.open+i/S*(PI*2-2*o.open):i/S*PI*2,ca=Math.cos(a),sa=Math.sin(a),e=o.e||.8,k=1+wr*(Math.sin(a*3+j*2.1)+Math.sin(a*5-j*1.7)*.6);P.push(r[1]+Math.sign(ca)*Math.pow(Math.abs(ca),e)*r[3]*k,r[0],r[2]+Math.sign(sa)*Math.pow(Math.abs(sa),e)*r[4]*k);const sh=1+wr*2.2*Math.sin(a*3+j*2.1);C.push(c.r*sh,c.g*sh,c.b*sh);I.push(BI[r[5]],BI[r[6]||r[5]],0,0);W.push(1-(r[7]||0),r[7]||0,0,0);}});
    const m=S+1;for(let j=0;j<n-1;j++)for(let i=0;i<S;i++){const a=j*m+i,b=a+m;X.push(a,b,a+1,a+1,b,b+1);if(o.dbl)X.push(a,a+1,b,a+1,b+1,b);}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);if(!o.dbl)g.computeVertexNormals();
    if(!o.dbl){const N=g.attributes.normal;for(let j=0;j<n;j++){const a=j*m,b=a+S,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l);}}
    g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g=g.toNonIndexed();if(o.dbl)g.computeVertexNormals();this.put(g,mat);return this;}
}
const rect=(w,h)=>{const s=new THREE.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);return s;};
const MAT={cloth:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.02}),metal:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.95}),glow:()=>new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),face:()=>new THREE.MeshStandardMaterial({map:faceTex(),roughness:.62}),skin:()=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62}),hair:()=>new THREE.MeshStandardMaterial({vertexColors:true,map:hairTex(),roughness:.5,metalness:.05,side:THREE.DoubleSide})},mc={};
// ropa de los soldados: devuelve un poco de su propio color aunque este a la sombra, para que no se queden en una mancha negra
MAT.clothS=()=>{const m=MAT.cloth();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.55+.006;');};m.customProgramCacheKey=()=>'soldado';return m;};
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
function limbs(b,o){ // brazos y piernas comunes
  for(const[s,q]of[[1,'R'],[-1,'L']]){
    const w=o.wr;b.loft([[.96,s*.075,0,.115,.12,'hips'],[.9,s*.095,0,.108,.118,'hips','th'+q,.6],[.8,s*.1,0,.1*o.leg,.108*o.leg,'th'+q],[.66,s*.105,0,.09*o.leg,.096*o.leg,'th'+q],[.55,s*.11,-.004,.08*o.leg,.086*o.leg,'th'+q,'sh'+q,.25],[.49,s*.11,0,.078*o.leg,.083*o.leg,'th'+q,'sh'+q,.75],[.43,s*.111,.01,.082*o.leg,.088*o.leg,'sh'+q],[.35,s*.111,.01,.08*o.leg,.088*o.leg,'sh'+q],[.28,s*.112,.008,.07*o.leg,.076*o.leg,'sh'+q],[.2,s*.112,.004,.062*o.leg,.066*o.leg,'sh'+q]].reverse(),'cloth',o.pants,{wr:w});
    // bota
    b.loft([[.0,s*.112,-.042,.064,.15,'ft'+q],[.05,s*.112,-.04,.069,.15,'ft'+q],[.095,s*.112,-.02,.066,.118,'ft'+q],[.13,s*.112,.004,.064,.08,'ft'+q,'sh'+q,.4],[.2,s*.112,.004,.074,.08,'sh'+q],[.29,s*.112,.006,.083,.088,'sh'+q],[.33,s*.112,.006,.088,.092,'sh'+q],[.335,s*.112,.006,.07,.072,'sh'+q]],'cloth',o.boot);b.box('ft'+q,'cloth','#0c0c0e',s*.112,.016,-.042,.142,.034,.315);
    b.loft([[1.47,s*.15,0,.05,.075,'chest'],[1.455,s*.195,0,.075,.082,'chest','ua'+q,.6],[1.4,s*.206,0,.074*o.arm,.08*o.arm,'ua'+q],[1.28,s*.209,0,.064*o.arm,.069*o.arm,'ua'+q],[1.18,s*.213,0,.057*o.arm,.061*o.arm,'ua'+q,'fa'+q,.25],[1.11,s*.215,0,.056*o.arm,.06*o.arm,'ua'+q,'fa'+q,.75],[1.0,s*.217,0,.051*o.arm,.054*o.arm,'fa'+q],[.9,s*.22,0,.04*o.arm,.044*o.arm,'fa'+q]].reverse(),'cloth',o.sleeve,{wr:w});
    // mano cerrada sobre el arma
    b.sph('ha'+q,'cloth',o.glove,s*.22,.85,0,.032,.046,.04);b.box('ha'+q,'cloth',o.glove,s*.212,.81,-.022,.045,.05,.055,.4);b.box('ha'+q,'cloth',o.glove,s*.19,.845,-.03,.02,.05,.022,.5);
  }}
function torso(b,c,wr=.02){b.loft([[.9,0,0,.16,.115,'hips'],[.98,0,0,.158,.115,'hips'],[1.06,0,0,.148,.108,'hips','spine',.5],[1.15,0,-.002,.152,.11,'spine'],[1.26,0,-.006,.172,.122,'spine','chest',.6],[1.36,0,-.006,.19,.126,'chest'],[1.44,0,0,.178,.112,'chest'],[1.49,0,.006,.12,.085,'chest'],[1.52,0,.008,.066,.066,'chest','neck',.5]],'cloth',c,{wr,s:18});}

// ---------- NOMADA ASTRAL (tu personaje) ----------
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
  // ojos entornados, iris castano
  for(const s of[-1,1]){const P=(x,y)=>[X(s*x),Y(y)],T=(...v)=>{for(let i=0;i<v.length;i+=2)v[i]=X(s*v[i]),v[i+1]=Y(v[i+1]);return v;};const mv=(x,y)=>g.moveTo(...P(x,y)),qd=(a,b,c,d)=>g.quadraticCurveTo(...T(a,b,c,d));
    const eye=()=>{g.beginPath();mv(.0155,1.6345);qd(.0215,1.6418,.031,1.6424);qd(.0405,1.6424,.0465,1.638);qd(.0425,1.6318,.0325,1.6312);qd(.022,1.6308,.0155,1.6345);};
    g.fillStyle='#e4dcd6';eye();g.fill();g.save();eye();g.clip();
    const[ix,iy]=P(.0305,1.6375),r=.0063*PX;g.fillStyle='#1c0f0d';g.beginPath();g.arc(ix,iy,r,0,7);g.fill();let k=g.createRadialGradient(ix,iy+r*.35,r*.1,ix,iy,r*.92);k.addColorStop(0,'#9a6238');k.addColorStop(.6,'#5b341f');k.addColorStop(1,'#2a1712');g.fillStyle=k;g.beginPath();g.arc(ix,iy,r*.88,0,7);g.fill();g.fillStyle='#0a0507';g.beginPath();g.arc(ix,iy,r*.42,0,7);g.fill();
    k=g.createLinearGradient(0,Y(1.6425),0,Y(1.6365));k.addColorStop(0,'rgba(30,12,16,.85)');k.addColorStop(1,'rgba(30,12,16,0)');g.fillStyle=k;g.fillRect(X(.06),Y(1.645),.12*PX,.012*PX);g.fillStyle='#fff';g.beginPath();g.ellipse(ix-r*.36,iy-r*.28,r*.2,r*.25,0,0,7);g.fill();g.fillStyle='rgba(190,215,255,.7)';g.beginPath();g.arc(ix+r*.4,iy+r*.42,r*.12,0,7);g.fill();g.restore();
    // pestanas y parpado
    g.fillStyle='#160b0d';g.beginPath();mv(.0148,1.634);qd(.021,1.6432,.031,1.6441);qd(.0415,1.6442,.0498,1.6388);qd(.0455,1.6392,.0465,1.6378);qd(.0405,1.6418,.031,1.6416);qd(.022,1.641,.0148,1.634);g.fill();
    g.strokeStyle='rgba(60,24,24,.8)';g.lineWidth=3;g.lineCap='round';g.beginPath();mv(.0225,1.6313);qd(.034,1.6296,.0455,1.6368);g.stroke();g.strokeStyle='rgba(96,44,40,.75)';g.lineWidth=4;g.beginPath();mv(.0175,1.6425);qd(.029,1.6487,.0455,1.6448);g.stroke();
    // cejas gruesas, casi rectas, bajando hacia dentro
    g.fillStyle='#1a1012';g.beginPath();mv(.0115,1.6492);qd(.027,1.6545,.0395,1.6598);qd(.0465,1.6605,.0545,1.6552);qd(.046,1.6572,.0395,1.6555);qd(.028,1.6505,.0128,1.6442);qd(.0108,1.6465,.0115,1.6492);g.fill();
    g.strokeStyle='rgba(26,16,18,.55)';g.lineWidth=2.5;for(let i=0;i<16;i++){const t=i/15,x=.0125+t*.034,y=1.6462+t*.0118;g.beginPath();mv(x,y);g.lineTo(...P(x+.0036,y+.0034-t*.002));g.stroke();}}
  // cicatriz fina bajo el ojo, como en la ilustracion
  M([[.049,1.622],[.0475,1.612,.0445,1.603]],'rgba(120,56,48,.65)',4);M([[.0478,1.6215],[.0463,1.612,.0434,1.6035]],'rgba(250,208,186,.5)',3);}));}
let ht;function hairTex(){return ht||(ht=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#b4b0ae';g.fillRect(0,0,w,h);for(let i=0;i<150;i++){const v=Math.random();g.fillStyle=v>.62?`rgba(255,246,238,${.1+Math.random()*.4})`:`rgba(20,12,10,${.15+Math.random()*.45})`;g.fillRect(Math.random()*w,0,.6+Math.random()*2.2,h);}}));}
const gs=(v,m,q)=>Math.exp(-((v-m)**2)/(2*q*q));
// perfil de la cabeza: [altura, media anchura, frente, nuca, centro]
const HEAD=[[1.5335,.004,.072,-.05,-.062],[1.5365,.017,.083,-.036,-.06],[1.543,.027,.089,-.018,-.052],[1.555,.041,.0905,.012,-.036],[1.571,.0545,.0905,.04,-.018],[1.59,.0635,.0915,.062,-.004],[1.612,.0695,.0935,.078,.004],[1.638,.0735,.0935,.088,.006],[1.662,.0755,.096,.094,.006],[1.69,.0765,.0965,.096,.006],[1.717,.074,.09,.093,.006],[1.742,.0645,.075,.081,.006],[1.762,.0485,.054,.061,.006],[1.775,.029,.031,.037,.006],[1.781,.001,-.004,.007,.006]];
function nomadHead(b,hair=true){
  const R=96,C=88,pos=[],uv=[],ix=[];
  for(let j=0;j<=R;j++){const t=j/R*(HEAD.length-1),i=Math.min(HEAD.length-2,t|0),f=t-i,q=k=>{const a=HEAD[Math.max(0,i-1)][k],b=HEAD[i][k],c=HEAD[i+1][k],d=HEAD[Math.min(HEAD.length-1,i+2)][k];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)));},y=q(0),w=Math.max(.0005,q(1)),fr=q(2),bk=q(3),zc=q(4);
    for(let c=0;c<=C;c++){const u=c/C*2-1,a=PI*Math.sign(u)*Math.pow(Math.abs(u),1.35),sn=Math.sin(a),cs=Math.cos(a);let x=w*Math.sign(sn)*Math.pow(Math.abs(sn),.86),z=cs>0?zc-(fr+zc)*Math.pow(cs,.92):zc+(bk-zc)*Math.pow(-cs,.9),Y=y;
      if(cs>0){const ax=Math.abs(x);let d=0;const nt=clamp((1.655-y)/.058,0,1),nd=y<1.597?gs(y,1.597,.0062):1;d+=(.002+.0165*Math.pow(nt,1.3))*nd*gs(x,0,.0046+.0022*nt)*(y<1.67?1:gs(y,1.67,.008));d+=.0046*gs(ax,.0086,.0036)*gs(y,1.5945,.0052);
        d-=.0072*gs(ax,.03,.0145)*gs(y,1.6375,.009);d-=.0035*gs(ax,.0135,.005)*gs(y,1.641,.008);d+=.0032*gs(ax,.03,.018)*gs(y,1.6545,.0055);d+=.0035*gs(ax,.047,.014)*gs(y,1.613,.011);d-=.0022*gs(ax,.05,.012)*gs(y,1.585,.012);
        d+=.0042*gs(x,0,.013)*gs(y,1.5672,.0028);d+=.0046*gs(x,0,.0115)*gs(y,1.5592,.003);d-=.0022*gs(x,0,.016)*gs(y,1.5635,.0013);d-=.0026*gs(x,0,.014)*gs(y,1.5525,.003);d+=.0035*gs(x,0,.011)*gs(y,1.544,.005);d+=.002*gs(x,0,.016)*gs(y,1.575,.008);z-=d*Math.min(1,cs*2.2);}
      pos.push(x,Y,z);uv.push(.5-x*PX/1024,1-(FY-Y)*PX/1024);}}
  for(let j=0;j<R;j++)for(let c=0;c<C;c++){const a=j*(C+1)+c,d=a+C+1;ix.push(a,a+1,d,a+1,d+1,d);}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();{const N=g.attributes.normal;let out=N.getZ((R>>1)*(C+1)+(C>>1))<0;if(!out){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}for(let j=0;j<=R;j++){const a=j*(C+1),e=a+C,n=V(N.getX(a)+N.getX(e),N.getY(a)+N.getY(e),N.getZ(a)+N.getZ(e)).normalize();N.setXYZ(a,n.x,n.y,n.z);N.setXYZ(e,n.x,n.y,n.z);}}
  b.rig(g,'head','face','#fff');
  const SK='#c8937a';b.loft([[1.46,0,.014,.056,.056,'chest'],[1.52,0,.012,.049,.051,'neck'],[1.56,0,.008,.047,.05,'neck','head',.6],[1.59,0,.012,.046,.05,'head']],'skin',SK,{s:20,e:1});b.loft([[1.44,0,.006,.108,.09,'chest'],[1.49,0,.01,.076,.074,'chest','neck',.4],[1.525,0,.012,.0605,.0625,'neck'],[1.536,0,.012,.058,.06,'neck'],[1.538,0,.012,.05,.052,'neck']],'cloth','#17151a',{s:20,e:1});
  for(const s of[-1,1]){const put=(q,m,c)=>{q.rotateZ(-s*.12);q.rotateY(s*.42);q.translate(s*.0765,1.622,.012);b.rig(q,'head',m,c);};const e=new THREE.SphereGeometry(1,16,12);e.scale(.0075,.0265,.0155);put(e,'skin','#d09a80');const r=new THREE.TorusGeometry(1,.2,8,22,PI*1.55);r.rotateZ(-.5);r.scale(.0125,.0225,.018);r.rotateY(PI/2);r.translate(s*.0065,.003,0);put(r,'skin','#dba68c');const i=new THREE.SphereGeometry(1,10,8);i.scale(.003,.0135,.0075);i.translate(s*.0068,.0005,0);put(i,'skin','#7e4638');const l=new THREE.SphereGeometry(.0052,8,8);l.translate(s*.004,-.0235,-.002);put(l,'skin','#dba68c');b.sph('head','metal','#d9b26a',s*.0865,1.5985,.009,.0032);}
  if(!hair)return;const r=rng(11),CY=1.69,RX=.0825,RY=.0985,RZ=.1005;
  // punto sobre el craneo: az = giro (0 = frente), th = bajada desde la coronilla, o = separacion
  const at=(az,th,o)=>{const sa=Math.sin(az),ca=Math.cos(az);if(th<=PI/2){const st=Math.sin(th);return V(st*sa*(RX+o),CY+Math.cos(th)*(RY+o),.004-st*ca*(RZ+o));}const d=(th-PI/2)*.1,k=1-d*1.15;return V(sa*(RX*k+o),CY-d,.004-ca*(RZ*k+o));};
  const cols=['#2a201d','#33261f','#3c2d26','#221a19','#46352c'];
  const lock=(o)=>{const n=o.n||9,S=6,pt=[];for(let i=0;i<=n;i++){const t=i/n;pt.push(at(o.az+(o.da||0)*t+(o.wv||0)*Math.sin(t*5+o.ph)*t,lerp(o.t0,o.t1,Math.pow(t,o.pw||.9)),.003+(o.of||0)+(o.lift||0)*Math.sin(Math.min(1,t*1.25)*PI*.8)+(o.fl||0)*Math.pow(t,3)));}
    const P=[],N=[],I=[],UV=[],u0=r(),c0=V(0,CY,.004);for(let i=0;i<=n;i++){const t=i/n,T=pt[Math.min(n,i+1)].clone().sub(pt[Math.max(0,i-1)]).normalize(),U=pt[i].clone().sub(c0).normalize(),W=T.clone().cross(U).normalize(),Nn=W.clone().cross(T).normalize(),w=o.w*Math.pow(Math.sin(Math.min(1,.2+t*.8)*PI),.75)*(t>.55?1-(t-.55)*.55:1)*(i===n?0:1),h=w*.24;for(let k=0;k<S;k++){const a=k/S*PI*2,p=pt[i].clone().addScaledVector(W,Math.cos(a)*w).addScaledVector(Nn,Math.sin(a)*h+(1-Math.abs(Math.cos(a)))*w*.12);P.push(p.x,p.y,p.z);const m=W.clone().multiplyScalar(Math.cos(a)*.8).addScaledVector(Nn,Math.sin(a)*1.1).addScaledVector(U,.35).normalize();N.push(m.x,m.y,m.z);UV.push(u0+Math.cos(a)*.16,t);}}
    for(let i=0;i<n;i++)for(let k=0;k<S;k++){const a=i*S+k,b2=i*S+(k+1)%S,c=a+S,d=b2+S;I.push(a,c,b2,b2,c,d);}const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));q.setIndex(I);
    {const v=k=>V(P[k*3],P[k*3+1],P[k*3+2]),a=v(I[24*2]),e=v(I[24*2+1]),f=v(I[24*2+2]),nn=e.clone().sub(a).cross(f.clone().sub(a)),m=V(N[I[48]*3],N[I[48]*3+1],N[I[48]*3+2]);if(nn.dot(m)<0){for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t;}q.setIndex(I);}}
    b.rig(q,'head','hair',o.c||cols[r()*cols.length|0]);};
  const D=PI/180,j=(a)=>(r()-.5)*2*a;
  {const q=new THREE.SphereGeometry(1,24,18,0,PI*2,0,PI*.35);q.scale(RX+.0025,RY+.002,RZ+.002);q.translate(0,CY-.004,.005);b.rig(q,'head','hair','#1a1312');const n=new THREE.SphereGeometry(1,24,14,PI*1.0,PI,PI*.42,PI*.36);n.scale(RX-.001,RY,RZ-.002);n.translate(0,CY,.006);b.rig(n,'head','hair','#1a1312');}
  // capa baja: nuca y laterales, puntas hacia fuera
  for(let i=0;i<34;i++){const az=(78+i/33*204+j(3))*D,back=Math.abs(az-PI)<1.25;lock({az,t0:62*D,t1:(back?150:126)*D+j(.12),w:.0115+r()*.004,lift:.006+r()*.006,fl:.012+r()*.036,da:j(.18),wv:.12,ph:r()*6});}
  for(let i=0;i<44;i++){const az=(66+i/43*228+j(6))*D,back=Math.abs(az-PI)<1.2;lock({az,t0:34*D,t1:(back?122:108)*D+j(.16),w:.013+r()*.006,lift:.014+r()*.014,fl:.016+r()*.036,da:j(.22),wv:.15,ph:r()*6,of:.004});}
  // coronilla revuelta
  for(let i=0;i<56;i++){const az=i*2.39996+j(.3),fr=Math.cos(az)>.55;lock({az,t0:(4+r()*12)*D,t1:(fr?62:84)*D+j(.2),w:.0145+r()*.006,lift:.022+r()*.022,fl:.006+r()*.03,da:j(.42),wv:.2,ph:r()*6,of:.005});}
  // flequillo: mechones largos sobre la frente
  for(const[az,t1,w,da,wv]of[[-58,122,.013,-.16,.1],[-47,113,.0145,-.12,.12],[-36,105,.015,.14,.12],[-26,109,.0145,.2,.1],[-15,100,.0145,-.1,.12],[-5,113,.0135,.16,.12],[5,106,.0145,-.22,.1],[16,101,.0145,.16,.12],[26,108,.015,-.14,.12],[37,106,.0145,.2,.1],[48,115,.0145,.12,.12],[59,124,.013,.14,.1]])lock({az:az*D,t0:18*D,t1:t1*D,w,da,wv,ph:r()*6,lift:.016+r()*.006,fl:.003+r()*.007,of:.004,n:11});
  for(let i=0;i<13;i++)lock({az:(-60+i*10+j(4))*D,t0:10*D,t1:(86+j(9))*D,w:.0155+r()*.003,lift:.021+r()*.008,fl:.004+r()*.012,da:j(.3),wv:.14,ph:r()*6,of:.006});
  // rizos sueltos que rompen la silueta
  for(let i=0;i<17;i++){const t=i/16*2-1;lock({az:t*78*D+j(.08),t0:52*D,t1:(80+Math.abs(t)*22+j(5))*D,w:.011+r()*.004,lift:.006+r()*.006,fl:.003,da:j(.3),wv:.16,ph:r()*6,n:6});}
  for(let i=0;i<46;i++){const az=(35+r()*290)*D;lock({az,t0:(18+r()*45)*D,t1:(70+r()*42)*D,w:.005+r()*.004,lift:.024+r()*.02,fl:.024+r()*.034,da:j(.4),wv:.3,ph:r()*6,of:.006});}
}
function compass(b,bone,x,y,z,r,face){const at=(g)=>{if(face==='x')g.rotateY(PI/2);g.translate(x,y,z);return g;};b.rig(at(new THREE.TorusGeometry(r,r*.14,6,24)),bone,'metal','#c8954a');b.rig(at(new THREE.TorusGeometry(r*.45,r*.08,5,16)),bone,'metal','#c8954a');for(let i=0;i<8;i++){const g=new THREE.ConeGeometry(r*.12,r*1.36,4);g.translate(0,r*.68,0);g.rotateZ(i*PI/4);b.rig(at(g),bone,'metal','#d9a95e');}b.rig(at(new THREE.SphereGeometry(r*.2,8,8)),bone,'glow',GL);}
function buildNomad(){
  const b=new Body(),BK='#15151b',CO='#1b1b24',LE='#33231b',AU='#b98440',NB='#16286e';
  limbs(b,{pants:'#1d1a1c',boot:'#17171c',sleeve:BK,glove:'#101014',leg:1.08,arm:1.1,wr:.055});torso(b,'#1e1b1f',.025);nomadHead(b);
  // chaqueta corta abierta
  for(const s of[-1,1]){b.loft([[1.17,s*.095,-.012,.092,.139,'spine'],[1.26,s*.095,-.012,.1,.146,'spine','chest',.6],[1.37,s*.1,-.01,.108,.15,'chest'],[1.46,s*.092,-.004,.1,.13,'chest'],[1.5,s*.06,.004,.066,.1,'chest']],'cloth',CO,{wr:.02});b.box('chest','cloth',CO,s*.052,1.3,-.142,.05,.3,.02,.05,0,s*.09);b.box('chest','glow','#2f74ff',s*.028,1.29,-.149,.006,.26,.012,.05,0,s*.09);
    b.box('chest','metal',AU,s*.05,1.18,-.152,.022,.03,.012);b.loft([[1.36,s*.216,0,.082,.088,'ua'+(s>0?'R':'L')],[1.43,s*.21,0,.092,.098,'ua'+(s>0?'R':'L')],[1.485,s*.18,0,.066,.09,'chest','ua'+(s>0?'R':'L'),.5]],'cloth',LE);b.tor('ua'+(s>0?'R':'L'),'metal',AU,s*.215,1.36,0,.086,.006);}
  b.box('chest','cloth',CO,0,1.34,.128,.28,.3,.03,-.05);compass(b,'chest',0,1.36,.15,.055);
  // cuello alto con ribete
  b.loft([[1.47,0,.012,.098,.098,'chest'],[1.53,0,.014,.108,.112,'chest','neck',.4],[1.585,0,.026,.13,.134,'chest','neck',.5]],'cloth',CO,{dbl:1,s:18,open:.5});b.loft([[1.578,0,.026,.133,.137,'chest','neck',.5],[1.588,0,.026,.133,.137,'chest','neck',.5]],'metal',AU,{dbl:1,s:18,open:.5});b.loft([[1.475,0,.012,.092,.092,'chest'],[1.53,0,.014,.1,.104,'chest','neck',.4],[1.58,0,.026,.12,.124,'chest','neck',.5]],'cloth',NB,{dbl:1,s:18,open:.52});for(const s of[-1,1])b.box('neck','metal',AU,s*.069,1.535,-.082,.018,.07,.014,-.1,s*.5);
  // correas, brujulas, cadena
  b.box('chest','cloth',LE,.02,1.33,-.158,.36,.045,.016,0,0,.62);b.box('chest','metal',AU,-.06,1.3,-.168,.05,.052,.01,0,0,.62);b.box('chest','metal',AU,.09,1.4,-.166,.02,.05,.01,0,0,.62);compass(b,'chest',.082,1.37,-.176,.031);
  for(let i=0;i<9;i++)b.tor('chest','metal',AU,.082-.0+Math.sin(i/8*PI)*.045,1.335-i*.017,-.168,.008,.0022,i%2?PI/2:0,0,1,1,8);
  b.loft([[.955,0,0,.176,.132,'hips'],[1.015,0,0,.17,.128,'hips']],'cloth',LE,{s:18});compass(b,'hips',.05,.985,-.14,.036);b.box('hips','metal',AU,-.05,.985,-.134,.06,.054,.012);b.box('hips','cloth',LE,-.05,.985,-.139,.036,.032,.012);
  for(const[x,z]of[[.19,-.02],[-.19,-.02],[-.185,.07]])b.box('hips','cloth',LE,x,.91,z,.06,.12,.09);for(const x of[.222,-.222])b.box('hips','metal',AU,x,.915,-.02,.01,.03,.03);
  for(const[s,l]of[[1,14],[-1,12]])for(let i=0;i<l;i++){const t=i/(l-1);b.tor('hips','metal',AU,s*(.04+t*.14),.95-Math.sin(t*PI)*.12,-.14+t*.07,.0085,.0024,i%2?PI/2:.3,.4,1,1,8);}
  // perneras: correas y rodillera
  for(const[q,s]of[['R',1],['L',-1]]){b.tor('th'+q,'cloth',LE,s*.103,.74,0,.112,.014);b.box('th'+q,'metal',AU,s*.103,.74,-.12,.04,.04,.014);b.tor('sh'+q,'metal','#8a6234',s*.111,.4,.008,.1,.009);b.box('sh'+q,'metal',AU,s*.111,.42,-.09,.05,.06,.014);
    for(const y of[.29,.2,.12])b.tor('sh'+q,'cloth',LE,s*.112,y,.004,.09-(.3-y)*.07,.013);for(const y of[.29,.2])b.box('sh'+q,'metal',AU,s*.112,y,-.089,.034,.03,.014);b.box('ft'+q,'metal','#8f6a40',s*.112,.052,-.165,.118,.066,.06);b.box('sh'+q,'glow','#2f74ff',s*.112,.245,-.086,.008,.05,.008);b.box('ft'+q,'glow','#2f74ff',s*.182,.06,-.03,.004,.01,.1);b.box('th'+q,'cloth','#232024',s*.21,.68,.01,.035,.14,.1);}
  // brazo izquierdo: correas y brazal
  for(const y of[1.3,1.24])b.tor('uaL','cloth',LE,-.211,y,0,.072,.01);b.box('uaL','metal',AU,-.285,1.27,0,.012,.06,.04);b.loft([[.92,-.219,0,.05,.054,'faL'],[1.06,-.216,0,.06,.064,'faL']],'cloth','#17151a');for(const y of[.94,.99,1.04])b.tor('faL','cloth',LE,-.218,y,0,.058,.007);
  // brazo derecho mecanico
  b.loft([[.9,.22,0,.046,.05,'faR'],[.98,.218,0,.058,.063,'faR'],[1.06,.216,0,.064,.07,'faR'],[1.12,.215,0,.06,.066,'faR']],'metal','#30323c');for(const[y,r]of[[1.13,.075],[1.03,.07],[.93,.058]])b.tor('faR','metal',AU,.217,y,0,r,.011);for(const y of[1.08,.96]){for(const[x,z,rx,rz]of[[.29,0,0,PI/2],[.217,-.074,PI/2,0]]){b.cyl('faR','metal',AU,x,y,z,.034,.02,rx,rz);b.cyl('faR','glow',GL,x+(rz?.008:0),y,z-(rx?.008:0),.021,.02,rx,rz);}}for(const s of[-1,1])b.cyl('faR','metal',AU,.217+s*.05,1.02,-.045,.008,.2);b.box('haR','metal','#8f6a40',.232,.86,-.004,.05,.05,.07);b.tor('uaR','metal',AU,.211,1.24,0,.074,.01);b.tor('uaR','cloth',LE,.211,1.3,0,.074,.012);
  // faldon y capa rasgada (azul por dentro)
  const panel=(x0,x1,y0,y1,z0,z1,bA,seed)=>{const r=rng(seed),n=12,m=9,P=[],C=[],I=[],W=[],X=[],o=new THREE.Color('#14141c'),bl=new THREE.Color('#142a78');for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/m,k=v>.55?(r()*.5+((i%3)*.2))*(v-.55)*.5:0,x=lerp(x0,x1,u)*(1+v*.35),y=lerp(y0,y1,v)+k,z=lerp(z0,z1,v)+Math.sin(u*PI*4+v*2)*.018*(v+.2)-Math.abs(u-.5)*.1;P.push(x,y,z);const c=o.clone().lerp(bl,Math.pow(v,2.2)*.9);C.push(c.r,c.g,c.b);const f=v*2.99,a=Math.min(2,f|0),q=f-a;I.push(BI['c'+a],BI['c'+Math.min(2,a+1)],0,0);W.push(1-q,q,0,0);}
    for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,c=a+n+1;if(j===m-1&&i%3===1)continue;X.push(a,c,a+1,a+1,c,c+1,a,a+1,c,a+1,c+1,c);}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.setIndex(X);g=g.toNonIndexed();g.computeVertexNormals();b.put(g,'cloth');};
  panel(-.19,.19,1.0,.3,.135,.25,'c0',3);{const P=[],C=[],I=[],W=[],X=[],r=rng(6),o=new THREE.Color('#15151d'),bl=new THREE.Color('#142a78'),n=10,m=11;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/m,y=lerp(1.47,.36,v)+(v>.6?(r()*.3+(i%2)*.16)*(v-.6)*.7:0);P.push(lerp(-.2,.06+v*.1,u)*(1+v*.3),y,.13+Math.sin(v*1.7)*.09+Math.sin(u*11+v*2)*.016*(v+.3)-(v<.15?(.15-v)*.5:0));const c=o.clone().lerp(bl,Math.pow(v,2.4)*.9);C.push(c.r,c.g,c.b);if(y>1.02){I.push(BI.chest,BI.c0,0,0);const k=clamp((1.35-y)/.33,0,1);W.push(1-k,k,0,0);}else{const f=clamp((1.02-y)/.66*2,0,1.99),q=f|0;I.push(BI['c'+q],BI['c'+Math.min(2,q+1)],0,0);W.push(1-(f-q),f-q,0,0);}}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,c=a+n+1;if(j===m-1&&i%3===1)continue;X.push(a,c,a+1,a+1,c,c+1,a,a+1,c,a+1,c+1,c);}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(W,4));g.setIndex(X);g=g.toNonIndexed();g.computeVertexNormals();b.put(g,'cloth');for(let i=0;i<14;i++){const t=i/13;b.tor('chest','metal',AU,lerp(-.17,.19,t),1.42-Math.sin(t*PI)*.09-t*.2,.185,.009,.0025,i%2?PI/2:0,.3,1,1,8);}}panel(.1,.25,.98,.44,.05,.1,'c0',8);panel(-.25,-.1,.98,.44,.05,.1,'c0',12);
  return b;}
// ---------- SOLDADOS RIVALES ----------
const PAL=[['#4a4a38','#3a3a2c','#26241e','#c9a06a'],['#2c3340','#20252e','#15171c','#7fa7d8'],['#6a5a42','#4d4231','#2c251c','#d8b070'],['#3b3f3a','#22261f','#161814','#8fc27a'],['#5a3030','#2e2426','#191416','#e07050'],['#55585e','#34373c','#1c1e21','#d0d4da'],['#3c3350','#282338','#17141f','#b79af0'],['#2f4a48','#223432','#141d1c','#62d0c0'],['#6b6456','#3f3a30','#201d18','#f0d080']];
function buildSoldier(i,team){
  const b=new Body(),p=PAL[i%PAL.length].slice(),v=i%5;if(team===0){p[0]='#2d3d58';p[1]='#1d2636';p[3]='#58a6ff';}if(team===1){p[0]='#5c2f2a';p[1]='#33201e';p[3]='#ff5a44';}
  limbs(b,{pants:p[0],boot:'#1a1714',sleeve:p[0],glove:'#1b1b1c',leg:1.06,arm:1.06,wr:.035});torso(b,p[0]);
  b.loft([[1.08,0,-.004,.176,.142,'spine'],[1.2,0,-.006,.186,.15,'spine','chest',.5],[1.36,0,-.006,.196,.152,'chest'],[1.44,0,0,.15,.125,'chest']],'cloth',p[1],{s:18});for(const x of[-.1,0,.1])b.box('spine','cloth',p[2],x,1.14,-.158,.078,.13,.045);b.box('chest','cloth',p[2],.09,1.34,-.156,.1,.07,.03);b.box('chest','cloth',p[3],-.09,1.36,-.15,.07,.045,.02);
  if(v%2===0)b.box('chest','cloth',p[1],0,1.28,.19,.28,.36,.13);else b.box('chest','cloth',p[2],0,1.3,.155,.24,.28,.05);for(const s of[-1,1]){b.box('chest','cloth',p[1],s*.12,1.46,0,.06,.03,.2);b.box('th'+(s>0?'R':'L'),'cloth',p[2],s*.19,.74,0,.05,.16,.11);b.box('sh'+(s>0?'R':'L'),'cloth',p[2],s*.11,.5,-.085,.105,.12,.035);b.tor('ua'+(s>0?'R':'L'),'cloth',p[3],s*.208,1.3,0,.074,.012);}
  b.loft([[.94,0,0,.17,.126,'hips'],[1.0,0,0,.166,.124,'hips']],'cloth',p[2],{s:18});b.box('hips','cloth',p[2],.18,.93,.02,.05,.1,.09);b.box('hips','cloth',p[2],-.18,.93,.0,.05,.1,.12);
  // cabeza
  b.loft([[1.47,0,.01,.07,.07,'chest'],[1.56,0,.01,.058,.062,'neck','head',.5]],'cloth',p[2]);b.sph('head','cloth',v===3?'#b98a6c':p[2],0,1.655,0,.088,.118,.102);
  const helm=()=>{b.loft([[1.655,0,.008,.114,.13,'head'],[1.7,0,.006,.118,.134,'head'],[1.75,0,.004,.108,.124,'head'],[1.785,0,.004,.076,.09,'head'],[1.8,0,.004,.01,.01,'head']],'cloth',p[1],{s:18});b.box('head','cloth',p[2],0,1.735,-.126,.04,.04,.03);for(const s of[-1,1])b.box('head','cloth',p[2],s*.112,1.65,.0,.03,.07,.06);};
  if(v===0||v===2||v===4){helm();b.box('head','metal','#20242a',0,1.662,-.094,.146,.05,.04);b.box('head',v===4?'glow':'metal',v===4?p[3]:'#5b7f96',0,1.664,-.114,.13,v===4?.018:.036,.01);}
  if(v===1){b.loft([[1.55,0,.022,.105,.115,'neck','head',.7],[1.65,0,.022,.114,.126,'head'],[1.74,0,.024,.104,.116,'head'],[1.79,0,.03,.06,.07,'head'],[1.8,0,.03,.008,.008,'head']],'cloth',p[0],{s:16});b.box('head','cloth','#0d0e10',0,1.65,-.092,.13,.16,.03);for(const s of[-1,1])b.box('head','glow',p[3],s*.03,1.668,-.112,.034,.01,.008,0,0,s*.2);}
  if(v===3){b.sph('head','cloth',p[1],0,1.7,.008,.096,.088,.108);b.box('head','cloth',p[1],0,1.708,-.13,.13,.012,.09,.12);b.box('head','cloth',p[2],0,1.6,-.05,.13,.075,.115);b.box('head','metal','#15181c',0,1.665,-.09,.14,.034,.03);}
  return b;}
// ---------- ZOMBIS ----------
const ZPAL=[['#5c6176','#6f6755','#a8b89a'],['#845852','#474f60','#b7bfa3'],['#7e8c70','#584f4b','#9ab0a2'],['#9d8f76','#434858','#bec09a']];
function buildZombie(i,t){
  const b=new Body(),J=t==='jefe',C=t==='corredor',X=t==='bomba',[sh,pa,sk]=J?['#41394a','#322e3c','#888194']:C?['#9b413c','#393236','#c68576']:X?['#6e6e44','#464336','#c9c670']:ZPAL[i%4],o='#231a18',s='#6e2720',ojo=J?'#ff4a20':C?'#ff3a2a':X?'#ffb030':'#d8ff7a';
  limbs(b,{pants:pa,boot:'#17130f',sleeve:C?sk:sh,glove:sk,leg:J?1.3:C?.86:1,arm:J?1.42:C?.84:1,wr:.06});torso(b,C?sk:sh,.05);
  for(const[a,q]of[[1,'R'],[-1,'L']]){const k=J?1.5:C?.9:1.05;b.loft([[.88,a*.22,0,.042*k,.046*k,'fa'+q],[.98,a*.217,0,.052*k,.055*k,'fa'+q],[1.07,a*.215,0,.056*k,.06*k,'fa'+q],[1.09,a*.215,0,.06*k,.064*k,'fa'+q]],'cloth',sk,{wr:.05});for(const z of[-.03,0,.03])b.box('ha'+q,'cloth','#2a2420',a*.215,.765,z-.02,.013,.06,.014,.25);b.box('th'+q,'cloth',s,a*.1,.72,-.098,.08,.11,.012,.1);}
  // ropa rota, costillas y sangre
  b.box('chest','cloth',s,-.05,1.36,-.122,.15,.17,.02,-.05,0,.3);for(let k=0;k<3;k++)b.box('chest','cloth','#c9bda0',-.06,1.31+k*.045,-.137,.12,.014,.012,0,0,.12);b.box('spine','cloth',s,.07,1.13,-.112,.1,.13,.014,0,0,-.4);b.box('chest','cloth',s,.1,1.34,.122,.13,.2,.014,0,0,.5);
  // cabeza: craneo hundido, mandibula caida y ojos encendidos
  b.loft([[1.47,0,.01,.06,.062,'chest'],[1.57,0,0,.052,.056,'neck','head',.5]],'cloth',sk);b.sph('head','cloth',sk,0,1.69,.008,.088,.1,.104);b.sph('head','cloth',sk,0,1.62,-.03,.064,.062,.068);b.box('head','cloth',o,0,1.595,-.082,.066,.036,.03);b.box('head','cloth',sk,0,1.558,-.062,.076,.028,.066,.35);b.box('head','cloth','#d6caa6',0,1.61,-.098,.05,.009,.006);b.box('head','cloth',o,0,1.645,-.098,.02,.022,.014);
  for(const a of[-1,1]){b.sph('head','cloth',o,a*.036,1.685,-.084,.025,.021,.016);b.sph('head','glow',ojo,a*.036,1.685,-.099,.0095);b.sph('head','cloth',sk,a*.09,1.67,.01,.012,.026,.018);}
  if(!C&&!J)b.sph('head','cloth',['#1d1814','#4a3a26','#2c2a2a','#5a5148'][i%4],.012,1.735,.028,.084,.07,.092);
  if(!C&&!J&&!X){b.box('chest','cloth',sh,.0,1.0,.1,.24,.16,.012,.15,0,.1);if(i%4===1)b.box('chest','cloth','#8a2a22',.02,1.4,-.13,.045,.2,.012);if(i%4===3)b.box('chest','cloth','#c8a040',0,1.3,-.128,.34,.05,.012);}
  if(X){b.sph('spine','cloth',sk,0,1.16,-.07,.2,.2,.19);for(const[x,y,z,r]of[[.06,1.2,-.235,.05],[-.08,1.12,-.225,.042],[.03,1.05,-.215,.036],[-.03,1.27,-.205,.034],[.14,1.14,-.17,.04],[-.15,1.22,-.15,.036]])b.sph('spine','glow','#ff8a20',x,y,z,r);b.sph('chest','glow','#ffa030',.1,1.42,.09,.045);b.sph('chest','glow','#ff8a20',-.09,1.34,.12,.055);}
  if(J){const H='#17151c',A='#7a5a30';b.loft([[1.1,0,0,.2,.16,'spine'],[1.26,0,-.004,.24,.18,'spine','chest',.5],[1.4,0,0,.25,.18,'chest'],[1.5,0,.01,.15,.13,'chest']],'cloth',H,{s:18});for(const a of[-1,1]){const q=a>0?'R':'L';b.sph('ua'+q,'cloth',H,a*.24,1.42,0,.13,.11,.13);for(let k=0;k<3;k++)b.loft([[1.47,a*(.17+k*.06),0,.024,.024,'ua'+q],[1.62-k*.03,a*(.2+k*.085),0,.002,.002,'ua'+q]],'cloth','#a89878',{s:6});b.loft([[1.72,a*.07,0,.028,.028,'head'],[1.8,a*.13,-.02,.02,.02,'head'],[1.9,a*.14,-.07,.002,.002,'head']],'cloth','#a89878',{s:7});b.box('th'+q,'cloth',H,a*.13,.74,-.1,.15,.24,.05);b.box('sh'+q,'cloth',A,a*.11,.46,-.1,.15,.2,.04);b.tor('fa'+q,'cloth',A,a*.217,1.0,0,.085,.016);}
    for(const[x,y,w,r]of[[0,1.34,.2,.5],[.06,1.24,.16,-.6],[-.08,1.2,.13,.2]])b.box('chest','glow','#ff5a20',x,y,-.178,w,.016,.012,0,0,r);b.box('head','cloth',H,0,1.735,-.085,.19,.034,.05);}
  return b;}
const cache={},bcache={};
// ---------- PERSONAJE ANIMADO ----------
const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),v0=V(),v1=V(),v2=V(),v3=V(),m0=new THREE.Matrix4(),DN=V(0,-1,0);
export class Character{
  constructor(kind,idx=0,team=-1){
    const key=kind+idx+'_'+team;let parts=cache[key];if(!parts){const b=kind==='nomad'?buildNomad():kind==='zombi'?buildZombie(idx,team):buildSoldier(idx,team);parts=cache[key]=Object.entries(b.p).map(([m,l])=>{const g=mergeGeometries(l);g.userData.keep=1;g.boundingSphere=new THREE.Sphere(V(0,1,0),1.7);return{m,g};});}
    this.root=new THREE.Group();this.bones={};const list=[];for(const n of BN){const o=new THREE.Bone(),[p,x,y,z]=J[n];o.name=n;this.bones[n]=o;list.push(o);if(p){const q=J[p];o.position.set(x-q[1],y-q[2],z-q[3]);this.bones[p].add(o);}else o.position.set(x,y,z);o.userData.r=o.position.clone();}
    const inv=BN.map(n=>new THREE.Matrix4().makeTranslation(-J[n][1],-J[n][2],-J[n][3])),sk=new THREE.Skeleton(list,inv);this.body=new THREE.Group();this.body.add(this.bones.hips);this.root.add(this.body);this.meshes=[];
    for(const{m,g}of parts){const s=new THREE.SkinnedMesh(g,gm(kind==='sol'&&m==='cloth'?'clothS':m));s.userData.keep=1;s.boundingSphere=g.boundingSphere;s.bind(sk,new THREE.Matrix4());s.castShadow=false;this.body.add(s);this.meshes.push(s);}
    this.sk=sk;this.key=key;this.ph0=Math.random()*9;this.gun=null;this.gh=new THREE.Group();this.body.add(this.gh);this.ph=Math.random()*6;this.t=Math.random()*9;this.dead=0;this.kick=0;this.kind=kind;this.crouch=0;this.speed=0;this.hy=0;this.air=0;
    if(kind==='nomad'){const o=this.orb=new THREE.Group(),G=new THREE.MeshStandardMaterial({color:'#b98440',metalness:1,roughness:.3});o.add(new THREE.Mesh(new THREE.SphereGeometry(.05,16,12),new THREE.MeshStandardMaterial({color:'#20222c',metalness:.9,roughness:.3})),new THREE.Mesh(new THREE.TorusGeometry(.05,.008,6,24),G),new THREE.Mesh(new THREE.TorusGeometry(.1,.0035,6,36),G),new THREE.Mesh(new THREE.TorusGeometry(.125,.0025,6,36),G));o.children[3].rotation.x=1.2;const c=new THREE.Mesh(new THREE.SphereGeometry(.024,12,10),new THREE.MeshBasicMaterial({color:'#6db4ff',toneMapped:false}));c.position.z=-.036;o.add(c);const h=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#2f7bff',blending:THREE.AdditiveBlending,depthWrite:false,opacity:.6}));h.scale.setScalar(.3);o.add(h);this.root.add(o);o.traverse(x=>x.userData.keep=1);}
  }
  // marca a este personaje como enemigo del jugador
  enemigo(si){if(this.bor){this.bor.removeFromParent();this.bor=null;}if(!si)return;let g=bcache[this.key];if(!g){g=bcache[this.key]=mergeGeometries(cache[this.key].map(({g})=>{const q=new THREE.BufferGeometry();for(const k of['position','normal','skinIndex','skinWeight'])q.setAttribute(k,g.attributes[k]);return q;}));g.userData.keep=1;g.boundingSphere=new THREE.Sphere(V(0,1,0),1.7);}
    const s=this.bor=new THREE.SkinnedMesh(g,borde);s.userData.keep=1;s.boundingSphere=g.boundingSphere;s.bind(this.sk,new THREE.Matrix4());this.body.add(s);}
  // postura de zombi: brazos por delante, cabeza caida y zarpazo
  zombi(s,ph,m){const B=this.bones,t=this.t,C=s.zom==='corredor',J=s.zom==='jefe',w=Math.sin(t*1.7+this.ph0),k=s.at||0,z=k?Math.sin(clamp(k/.5,0,1)*PI*.5)*(k<.5?1:Math.max(0,1-(k-.5)*4)):0,sl=s.sl||0,u=sl?(sl<.62?Math.min(1,sl/.45):Math.max(0,1-(sl-.62)*9)):0,su=s.sube||0;
    const L=C?.42:J?.16:.2;B.spine.rotation.x-=L*.6-z*.25+u*-.3;B.chest.rotation.set(-L*.5+w*.03+(k>.5?-.35*(1-k)*2:0),Math.sin(ph)*.12*(1+m),w*.05);B.hips.rotation.z+=w*.03;B.neck.rotation.set(.12+L*.5,0,w*.1);B.head.rotation.set(L*.5+.05,w*.12,.16*Math.sin(t*.8+this.ph0));
    for(const[q,o,x]of[['R',PI,1],['L',0,-1]]){const a=C?Math.sin(ph+o)*.9*m-.2:J?.35+Math.sin(ph+o)*.35*m:1.12+Math.sin(t*2.1+o)*.1+(q==='L'?-.22:.1);B['ua'+q].rotation.set(lerp(lerp(lerp(a,2.7,z),2.95,u),2.6,su),0,x*(J?.24:.1)-x*z*.25);B['fa'+q].rotation.set(lerp(C?1.1:J?.55:.32,.35,Math.max(z,u)),0,0);}
    if(!C)B.thR.rotation.x*=.62;}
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
    this.ph+=dt*(4.2+this.speed*1.35)*(m>.04?1:0);let hyT=0;if(sp>.4){hyT=Math.atan2(-rt,Math.abs(fw)<.3&&Math.abs(rt)>.3?.8:Math.abs(fw))*(fw<-.3?-1:1);hyT=clamp(hyT,-1,1);}this.hy=lerp(this.hy,hyT,1-Math.exp(-9*dt));const dir=fw<-.3?-1:1,ph=this.ph*dir;this.air=lerp(this.air,s.ground?0:1,1-Math.exp(-12*dt));const air=this.air;
    B.hips.position.y=.97-cr*.36-Math.abs(Math.sin(ph))*.03*m-(.02);B.hips.rotation.set(-m*.12*dir-cr*.1,this.hy,Math.sin(ph)*.035*m);
    for(const[q,o]of[['R',0],['L',PI]]){const a=Math.sin(ph+o),c=Math.cos(ph+o);const st=q==='R'?-.05:.08;B['th'+q].rotation.set((a*.78*m+m*.1+st)*(1-air)+cr*1.25+air*(q==='R'?.7:.15),0,(q==='R'?1:-1)*.05*(1+cr*2));B['sh'+q].rotation.x=-(Math.max(0,c)*1.25*m+.1*m+.06)*(1-air)-cr*(1.75-Math.max(0,c)*.0)-air*.9;B['ft'+q].rotation.x=-(B['th'+q].rotation.x+B['sh'+q].rotation.x)*.75+B.hips.rotation.x*-.4;}
    const br=Math.sin(this.t*1.8)*.012,pi=clamp(s.pitch,-1.1,1.1);B.spine.rotation.set(-cr*.12+m*.02*dir,-this.hy*.55,0);B.chest.rotation.set(pi*.45+br-.05,-this.hy*.45-.22,-Math.sin(ph)*.03*m);B.neck.rotation.set(pi*.25,.12,0);B.head.rotation.set(pi*.2+.06,.1,-.06);
    const cl=.12+m*.62*(fw>0?1:.2)+Math.sin(this.t*2.3+this.ph)*.05;B.c0.rotation.set(-cl*.5-cr*.5,0,0);B.c1.rotation.set(-cl*.45+Math.sin(ph*2)*.09*m,0,Math.sin(this.t*2)*.05);B.c2.rotation.set(-cl*.4+Math.sin(ph*2-1)*.16*m,0,Math.sin(this.t*2-1)*.07);
    this.kick=Math.max(0,this.kick-dt*9);R.updateMatrixWorld(true);
    // arma y brazos
    const g=this.gun;if(g){const u=g.userData,pist=u.a.muzzle[0]<.26;B.chest.getWorldPosition(v0);this.body.worldToLocal(v0);const rl=s.reload?Math.sin(clamp(s.reload,0,1)*PI):0,run=s.sprint?1:0;this.run=lerp(this.run||0,run,1-Math.exp(-9*dt));const rr=this.run;
      this.gh.position.set(v0.x+.1-rr*.05,v0.y+(pist?.17:.1)-rr*.14-rl*.05,v0.z-(pist?.42:.27)+this.kick*.04+rr*.08);this.gh.position.y+=pi*.28;this.gh.position.z+=Math.abs(pi)*.06;this.gh.rotation.set(pi+rl*.35-rr*.35,rr*.75,rl*.25,'YXZ');
      if(s.menu){this.gh.position.set(.13,v0.y-.12,v0.z-.24);this.gh.rotation.set(.32,.95,-.12,'YXZ');}
      this.gh.updateMatrix();const T=v=>v.clone().applyMatrix4(this.gh.matrix);const gr=T(u.grip),fo=T(u.fore);if(rl>0){fo.y-=rl*.14;fo.z+=rl*.12;}
      gr.z+=.02;this.ik('uaR','faR','haR',gr,v3.set(.75,-.65,.35).clone());fo.y-=.03;this.ik('uaL','faL','haL',fo,v3.set(-.6,-.8,.1).clone());}
    else for(const[q,o,x]of[['R',PI,1],['L',0,-1]]){B['ua'+q].rotation.set(Math.sin(ph+o)*.6*m,0,x*.12);B['fa'+q].rotation.set(.25+m*.7,0,0);}
    if(s.zom&&!s.dead)this.zombi(s,ph,m);
    if(D>0){const k=De;B.uaR.rotation.set(1.2*k,0,1.1*k);B.uaL.rotation.set(.5*k,0,-1.3*k);B.thR.rotation.x=.5*k;B.shR.rotation.x=-.9*k;B.thL.rotation.x=.1*k;this.body.rotation.set((s.deadF??1)*k*PI/2*.97,0,0,'YXZ');this.body.position.set(0,k*.13,0);this.gh.visible=D<.25;}
    else{this.body.rotation.set(0,0,0);this.body.position.set(0,0,0);this.gh.visible=true;}
    if(this.orb){const o=this.orb;o.position.set(.48+Math.sin(this.t*.9)*.05,1.78+Math.sin(this.t*1.6)*.05-cr*.4,.12);o.rotation.y=-.2;o.children[2].rotation.set(1.1,this.t*1.1,0);o.children[3].rotation.set(.4,-this.t*.8,.6);o.visible=!s.dead;}
  }
}
// ---------- BRAZOS EN PRIMERA PERSONA ----------
// mano que agarra un cilindro a lo largo de Y; derecha. La izquierda es su espejo
function hand(o){
  const G=new Map(),add=(g,m)=>{if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');(G.get(m)||(G.set(m,[]),G.get(m))).push(g);};
  const seg=(a,b,r0,r1,m)=>{const d=b.clone().sub(a),l=d.length(),g=new THREE.CylinderGeometry(r1,r0,l,9);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);add(g,m);const s=new THREE.SphereGeometry(r1*1.02,9,7);s.translate(b.x,b.y,b.z);add(s,m);};
  const bx=(x,y,z,w,h,d,m,ry=0)=>{const b=Math.min(w,h,d)*.25,g=new THREE.ExtrudeGeometry(rect(w-2*b,h-2*b),{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2});g.translate(0,0,-(d-2*b)/2);g.rotateY(ry);g.translate(x,y,z);add(g,m);};
  const R=o.r||.021;bx(R+.012,-.002,.016,.026,.082,.062,o.palm,-.35);bx(R+.027,-.0,.012,.01,.068,.05,o.back,-.35);
  for(let i=0;i<4;i++){const y=.031-i*.0205,l=[.95,1.04,1,.86][i],r=.0098-(i===3?.0012:0);const p0=V(R+.02,y,-.012),p1=V(R+.012,y-.001,-.012-.034*l),p2=V(R-.018,y-.002,-.02-.036*l),p3=V(-R*.75-.004,y-.003,-.006-.03*l);if(o.trig&&i===0){p1.set(R+.012,y+.012,-.05);p2.set(.012,y+.012,-.066);p3.set(-.004,y+.011,-.062);}
    seg(p0,p1,r*1.08,r,o.f1);seg(p1,p2,r,r*.95,o.f2);seg(p2,p3,r*.93,r*.8,o.f3);const k=new THREE.SphereGeometry(r*1.18,8,6);k.translate(p0.x+.004,p0.y,p0.z+.002);add(k,o.kn);if(o.plate){bx(R+.022,y,-.03,.008,.0155,.024,o.plate,.18);const q=new THREE.SphereGeometry(.0035,6,6);q.translate(R+.028,y,-.012);add(q,'glow');}}
  seg(V(R+.004,.03,.03),V(-.006,.043,.024),.0125,.0112,o.f1);seg(V(-.006,.043,.024),V(-.026,.04,-.004),.011,.009,o.f3);
  return G;}
const HM={skin:()=>new THREE.MeshStandardMaterial({color:'#c0896c',roughness:.62}),glove:()=>new THREE.MeshStandardMaterial({color:'#17171b',roughness:.75}),glove2:()=>new THREE.MeshStandardMaterial({color:'#2a2422',roughness:.7}),steel:()=>new THREE.MeshStandardMaterial({color:'#343742',roughness:.32,metalness:.95}),au:()=>new THREE.MeshStandardMaterial({color:'#b98440',roughness:.3,metalness:1}),leather:()=>new THREE.MeshStandardMaterial({color:'#3b281e',roughness:.6}),coat:()=>new THREE.MeshStandardMaterial({color:'#17171f',roughness:.85}),glow:()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.09,.36,1),toneMapped:false}),blue:()=>new THREE.MeshStandardMaterial({color:'#1b2f86',roughness:.7,emissive:'#0c1c66'})},hc={};
const hm=k=>hc[k]||(hc[k]=HM[k]());
const toMesh=(G,o)=>{for(const[m,l]of G){const g=mergeGeometries(l.map(x=>{x=x.index?x.toNonIndexed():x;x.deleteAttribute('uv');return x;}));g.userData.keep=1;const q=new THREE.Mesh(g,hm(m));q.userData.keep=1;o.add(q);}return o;};
export function fpArm(right){
  const H=new THREE.Group(),A=new THREE.Group();toMesh(hand(right?{palm:'steel',back:'au',f1:'steel',f2:'steel',f3:'glove',kn:'au',plate:'au',trig:1}:{palm:'glove',back:'leather',f1:'glove',f2:'glove',f3:'skin',kn:'glove2',r:.024}),H);if(!right)H.scale.x=-1;
  // antebrazo: del origen (muneca) hacia +Z
  const G=new Map(),add=(g,m)=>{(G.get(m)||(G.set(m,[]),G.get(m))).push(g);},tube=(z0,z1,r0,r1,m,s=18)=>{const g=new THREE.CylinderGeometry(r1,r0,z1-z0,s,1);g.rotateX(PI/2);g.translate(0,0,(z0+z1)/2);add(g,m);},tor=(z,r,t,m)=>{const g=new THREE.TorusGeometry(r,t,8,26);g.translate(0,0,z);add(g,m);},side=(a,r,z,rad,h,m,s=20)=>{const g=new THREE.CylinderGeometry(rad,rad,h,s);g.translate(0,r,0);g.rotateX(0);const q=new THREE.Matrix4().makeRotationZ(a);g.translate(0,0,z);g.applyMatrix4(q);add(g,m);};
  if(right){tube(-.01,.05,.027,.034,'steel');tube(.05,.22,.034,.044,'steel');tor(.0,.029,.006,'au');tor(.055,.037,.008,'au');tor(.135,.042,.006,'au');tor(.215,.05,.012,'au');
    for(const a of[0,-1.5]){for(const z of[.095,.175]){side(a,.036,z,z>.1?.029:.02,.014,'au');side(a,.041,z,z>.1?.0215:.0135,.014,'steel');side(a,.0435,z,z>.1?.016:.0095,.0135,'glow');side(a,.0465,z,z>.1?.005:.003,.014,'au');for(let i=0;i<8&&z>.1;i++){const g=new THREE.BoxGeometry(.004,.005,.009);g.translate(0,0,.029);g.rotateY(i*PI/4);g.translate(0,.041,z);g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a));add(g,'au');}}}
    for(const a of[.75,2.2,3.6]){const g=new THREE.CylinderGeometry(.006,.006,.15,8);g.rotateX(PI/2);g.translate(0,.043,.135);g.applyMatrix4(new THREE.Matrix4().makeRotationZ(a));add(g,a===.75?'glow':'au');}
    tube(.22,.27,.058,.062,'coat');tube(.265,.5,.06,.075,'coat');tor(.225,.059,.004,'blue');tor(.3,.066,.008,'leather');}
  else{tube(-.012,.03,.027,.031,'glove');tube(.025,.2,.032,.043,'glove2');for(const z of[.04,.085,.13,.175]){tor(z,.0325+z*.055,.0032,'leather');side(2.6,.034+z*.045,z,.008,.012,'au',8);side(.4,.034+z*.045,z,.008,.012,'au',8);}tube(.19,.23,.053,.057,'coat');tube(.225,.5,.056,.074,'coat');tor(.195,.054,.004,'blue');tor(.29,.064,.008,'leather');side(.4,.064,.29,.012,.012,'au',4);}
  toMesh(G,A);return{hand:H,arm:A};}
