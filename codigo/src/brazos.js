// Brazos en primera persona: izquierdo con guante tactico y manga; derecho con el guantelete mecanico del Nomada
import {THREE} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {acabar,arista,pule,ocluye,proyecta} from './acabados.js';
const PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),std=o=>new THREE.MeshStandardMaterial(o);
const HM={
  guante:()=>acabar(std({color:'#2b2c2e',roughness:.8}),'tela',{color:false,rel:.5}),
  cuero:()=>acabar(std({color:'#4a3a2b',roughness:.62}),'cuero'),
  cueroN:()=>acabar(std({color:'#1d1c1c',roughness:.6}),'cuero'),
  goma:()=>acabar(std({color:'#141415',roughness:.7}),'polimero'),
  manga:()=>acabar(std({color:'#2c2f36',roughness:.92}),'tela',{color:false}),
  cincha:()=>acabar(std({color:'#3b3428',roughness:.9}),'nailon',{color:false}),
  acero:()=>acabar(std({color:'#41454d',roughness:.36,metalness:.92}),'acero',{gasta:'#b2b6bd'}),
  oscuro:()=>acabar(std({color:'#17181b',roughness:.5,metalness:.6}),'acero',{gasta:'#777b82'}),
  au:()=>acabar(std({color:'#a87839',roughness:.3,metalness:1}),'cepillado',{gasta:'#ecc98a',fuerza:.7}),
  azul:()=>acabar(std({color:'#1a2550',roughness:.8}),'nailon',{color:false}),
  glow:()=>new THREE.MeshBasicMaterial({color:new THREE.Color(.09,.36,1),toneMapped:false})},hc={};
const hm=k=>hc[k]||(hc[k]=HM[k]());
class Pieza{
  constructor(){this.p={};}
  add(g,m,w=0){if(g.index)g=g.toNonIndexed();for(const k in g.attributes)if(k!=='position')g.deleteAttribute(k);g=arista(g,2,w);(this.p[m]||(this.p[m]=[])).push(pule(g,.45));return this;}
  // tubo organico: secciones con centro, dos ejes y radios
  piel(L,m,S=20,tapa=true){const P=[],T=L.map(f=>Array.from({length:S},(_,j)=>f(j/S*PI*2))),q=(a,b,c)=>P.push(...a,...b,...c);for(let i=0;i<T.length-1;i++)for(let j=0;j<S;j++){const k=(j+1)%S;q(T[i][j],T[i+1][j],T[i][k]);q(T[i][k],T[i+1][j],T[i+1][k]);}
    if(tapa)for(const[i,d]of[[0,0],[T.length-1,1]]){const c=[0,1,2].map(k=>T[i].reduce((s,p)=>s+p[k],0)/S);for(let j=0;j<S;j++){const k=(j+1)%S;d?q(c,T[i][k],T[i][j]):q(c,T[i][j],T[i][k]);}}
    let v=0;for(let i=0;i<P.length;i+=9)v+=P[i]*(P[i+4]*P[i+8]-P[i+5]*P[i+7])+P[i+1]*(P[i+5]*P[i+6]-P[i+3]*P[i+8])+P[i+2]*(P[i+3]*P[i+7]-P[i+4]*P[i+6]);if(v<0)for(let i=0;i<P.length;i+=9)for(let k=0;k<3;k++){const t=P[i+3+k];P[i+3+k]=P[i+6+k];P[i+6+k]=t;}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));return this.add(g,m);}
  elipse(L,m,S,e=2.4){return this.piel(L.map(([z,x,y,rx,ry])=>a=>{const c=Math.cos(a),s=Math.sin(a);return[x+Math.sign(c)*Math.abs(c)**(2/e)*rx,y+Math.sign(s)*Math.abs(s)**(2/e)*ry,z];}),m,S);}
  // dedo: tubo que pasa por los puntos con radio variable y pliegues en los nudillos
  dedo(pts,rs,m,cor=0){const c=new THREE.CatmullRomCurve3(pts,false,'centripetal'),n=16,F=[],up=V(0,1,0);for(let i=0;i<=n;i++){const t=i/n,p=c.getPoint(t),T=c.getTangent(t),A=up.clone().addScaledVector(T,-up.dot(T)).normalize(),B=T.clone().cross(A),k=t*(rs.length-1),j=Math.min(rs.length-2,k|0);let r=rs[j]+(rs[j+1]-rs[j])*(k-j);if(i===n)r*=.45;else if(i===n-1)r*=.86;F.push(a=>p.clone().addScaledVector(A,Math.cos(a)*r*1.04).addScaledVector(B,Math.sin(a)*r).toArray());}return this.piel(F,m,14);}
  bola(x,y,z,a,b,c,m,rx=0,ry=0){const g=new THREE.SphereGeometry(1,16,12);g.scale(a,b,c);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z);return this.add(g,m);}
  caja(x,y,z,w,h,d,m,ry=0,M){const b=Math.min(w,h,d)*.24,s=new THREE.Shape();s.moveTo(-w/2+b,-h/2+b);s.lineTo(w/2-b,-h/2+b);s.lineTo(w/2-b,h/2-b);s.lineTo(-w/2+b,h/2-b);const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2});g.translate(0,0,-(d-2*b)/2);g.rotateY(ry);g.translate(x,y,z);if(M)g.applyMatrix4(M);return this.add(g,m,b);}
  aro(z,r,t,m,k=1){const g=new THREE.TorusGeometry(r,t,8,32);g.scale(1,1,k);g.translate(0,0,z);return this.add(g,m);}
  // anillo con canto: perfil [z, radio] girado sobre el eje del brazo
  torno(L,m,S=36){const g=new THREE.LatheGeometry(L.map(([z,r])=>new THREE.Vector2(r,z)),S);g.rotateX(PI/2);return this.add(g,m,.0016);}
  fuera(x,y,z){for(const l of Object.values(this.p))for(const g of l)g.translate(x,y,z);return this;}
  malla(o,c=.005){ocluye(Object.values(this.p).flat(),c,.9);for(const m in this.p){const g=mergeGeometries(this.p[m].map(q=>proyecta(q,4)));g.userData.keep=1;const e=new THREE.Mesh(g,hm(m));e.userData.keep=1;o.add(e);}return o;}
}
// mano derecha cerrada sobre un cilindro a lo largo de Y (la izquierda es su espejo). El dorso mira a +X y la muñeca sale por +Z
function mano(R,mec){const H=new Pieza(),pm=mec?'cueroN':'cuero',fm=mec?'acero':'guante',tm=mec?'cueroN':'guante';
  H.elipse([[.064,R+.012,-.002,.0215,.0275],[.05,R+.0125,-.002,.0205,.0295],[.032,R+.013,-.0015,.0185,.0355],[.012,R+.0135,0,.0165,.0405],[-.006,R+.0145,.0,.0145,.0415],[-.016,R+.016,.0,.011,.0395],[-.02,R+.0165,0,.006,.036]],mec?'cueroN':'guante',24,2.7);
  // palma y base del pulgar
  H.bola(R-.001,.021,.026,.0125,.02,.025,pm,.35,-.25);H.bola(R-.0005,-.018,.022,.0095,.018,.024,pm,-.1,-.2);
  const l=[.95,1.05,1,.84];for(let i=0;i<4;i++){const y=.0305-i*.0203,r=.0098-(i===3?.0013:0),q=l[i];let P=[V(R+.0185,y,-.006),V(R+.0215,y,-.022*q),V(R+.011,y-.0008,-.0415*q),V(R-.007,y-.0015,-.0475*q),V(R-.024,y-.002,-.038*q),V(-R*.72-.004,y-.003,-.017*q)];
    if(mec&&i===0||!mec&&0)P=[V(R+.0185,y,-.006),V(R+.0205,y+.005,-.026),V(R+.013,y+.0095,-.05),V(R-.0,y+.0115,-.0635),V(R-.016,y+.0115,-.066),V(-.002,y+.011,-.0625)];
    H.dedo(P,[r*1.12,r*1.12,r,r*1.02,r*.94,r*.86],i===3||!mec?tm:tm);
    if(mec){ // falanges de acero con junta dorada
      const c=new THREE.CatmullRomCurve3(P,false,'centripetal');for(const[t0,t1,k]of[[.06,.27,1.2],[.33,.52,1.18],[.58,.76,1.14]]){const a=c.getPoint(t0),b=c.getPoint(t1),d=b.clone().sub(a),L=d.length(),g=new THREE.CylinderGeometry(r*k*.96,r*k,L,16,1,false);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate((a.x+b.x)/2+.0012,(a.y+b.y)/2,(a.z+b.z)/2-.0006);H.add(g,fm,.002);}
      const k=c.getPoint(.02);H.bola(k.x+.0035,k.y,k.z,.0082,.0088,.0094,'au');}
    else{ // refuerzos de goma sobre los nudillos y costuras
      H.bola(R+.0262,y,-.0085,.0066,.0088,.0125,'goma');H.bola(R+.0262,y,-.026*q,.0052,.0072,.0088,'goma',0,.45);H.bola(R+.0125,y-.0008,-.0485*q,.0072,.0068,.0046,'goma',0,.9);}}
  const T=[V(R+.002,.03,.036),V(R-.009,.0385,.024),V(R-.024,.0425,.008),V(R-.038,.0425,-.007),V(R-.05,.041,-.018)];H.dedo(T,[.0135,.0125,.0112,.0105,.009],tm);
  if(mec){H.caja(R+.0285,0,.02,.0055,.066,.042,'acero',-.12);H.caja(R+.0312,0,.02,.0035,.05,.028,'au',-.12);H.bola(R+.0335,0,.02,.0025,.0095,.0095,'glow');H.bola(R-.0265,.0445,.004,.0095,.0085,.011,'acero');}
  else{H.caja(R+.0285,.0,.028,.0032,.052,.03,'goma',-.1);for(let i=0;i<3;i++)H.caja(R+.0305,0,.019+i*.0085,.0022,.042,.0034,'goma',-.1);}
  return H;}
// op: brazos del operador (guante tactico y manga en los dos); si no, el derecho lleva el guantelete del Nomada
export function fpArm(der,op=false){
  const mec=der&&!op,H=new THREE.Group(),A=new THREE.Group();mano(der?.021:.0225,mec).malla(H);if(!der)H.scale.x=-1;
  // antebrazo: de la muñeca (origen) hacia +Z. Manga con arrugas de tela
  const G=new Pieza(),manga=(z0,z1,r0,r1,m,am=.0032,n=26)=>{const F=[];for(let i=0;i<=n;i++){const t=i/n,z=z0+(z1-z0)*t,r=r0+(r1-r0)*t;F.push(a=>{const w=am*(Math.sin(z*92+Math.sin(a*2+z*24)*1.7)*.75+Math.sin(z*171+a*3+1)*.4+Math.sin(a*5+z*38)*.3),q=r+w;return[Math.cos(a)*q,Math.sin(a)*q*.94,z];});}G.piel(F,m,34);};
  if(mec){
    G.elipse([[-.02,0,0,.0225,.0275],[.01,0,0,.0255,.0285],[.03,0,0,.029,.03]],'cueroN',26,2);G.torno([[-.004,.0285],[-.002,.0325],[.006,.0335],[.01,.0325],[.012,.0295]],'au');
    G.torno([[.012,.0295],[.014,.0335],[.055,.0375],[.057,.0365]],'acero');G.torno([[.057,.036],[.059,.0405],[.067,.041],[.07,.0365]],'au');G.torno([[.068,.0365],[.07,.0385],[.15,.0445],[.153,.0425]],'acero');G.torno([[.15,.0425],[.152,.0475],[.162,.048],[.165,.0425]],'au');G.torno([[.163,.0425],[.165,.0455],[.215,.0495],[.217,.047]],'acero');G.torno([[.214,.048],[.216,.055],[.23,.0565],[.234,.05]],'au');
    // esferas de brujula y conductos
    for(const a of[.1,-1.45]){const M=new THREE.Matrix4().makeRotationZ(a),cil=(r,h,y,z,m,s=30)=>{const g=new THREE.CylinderGeometry(r*.96,r,h,s);g.translate(0,y,z);g.applyMatrix4(M);G.add(g,m,.002);};cil(.0265,.01,.044,.11,'au');cil(.0215,.012,.0445,.11,'oscuro');cil(.0165,.0125,.0448,.11,'glow');cil(.0125,.0135,.0448,.11,'oscuro');cil(.0042,.015,.045,.11,'au');for(let i=0;i<4;i++){const g=new THREE.ConeGeometry(.0022,.0145,4);g.rotateX(PI/2);g.translate(0,.052,-.0085);g.rotateY(i*PI/2);g.translate(0,0,.11);g.applyMatrix4(M);G.add(g,'au');}cil(.0085,.007,.0475,.19,'au');cil(.0055,.008,.0478,.19,'glow');}
    for(const a of[.85,2.3,3.5]){const M=new THREE.Matrix4().makeRotationZ(a);for(const o of[-.0065,.0065]){const g=new THREE.CylinderGeometry(.0034,.0034,.15,10);g.rotateX(PI/2);g.translate(o,.0445,.135);g.applyMatrix4(M);G.add(g,'oscuro');}for(let i=0;i<4;i++)G.caja(0,.046,.082+i*.036,.022,.006,.006,'au',0,M);}
    manga(.225,.52,.058,.078,'manga');G.torno([[.222,.057],[.224,.0615],[.236,.0625],[.239,.059]],'azul');}
  else{
    // puño del guante con cierre, reloj y manga remangada un poco
    G.elipse([[-.022,0,0,.0215,.0275],[.0,0,0,.0245,.0285],[.022,0,0,.0282,.0295],[.05,0,0,.0305,.0315],[.054,0,0,.0285,.0295]],'guante',28,2.1);G.torno([[.004,.0265],[.005,.0305],[.02,.032],[.022,.029]],'goma');{const M=new THREE.Matrix4().makeRotationZ(-1.2);G.caja(0,.031,.013,.022,.0045,.0135,'cuero',0,M);}
    manga(.046,.52,.0365,.076,'manga',.0036,34);G.torno([[.042,.0355],[.043,.0395],[.06,.0405],[.063,.037]],'manga');
    // correa con hebilla y reloj tactico por fuera de la manga
    G.torno([[.083,.041],[.084,.0452],[.102,.0463],[.104,.042]],'goma');{const M=new THREE.Matrix4().makeRotationZ(.55),cil=(r,h,y,m)=>{const g=new THREE.CylinderGeometry(r*.94,r,h,30);g.translate(0,y,.093);g.applyMatrix4(M);G.add(g,m,.0015);};cil(.0195,.011,.0475,'oscuro');cil(.0165,.0125,.0476,'goma');cil(.0148,.0128,.0477,'acero');cil(.0138,.013,.0478,'oscuro');for(let i=0;i<4;i++)G.caja(0,.0545,.093-.0095+i*.0062,.0045+(i%2)*.004,.0005,.0014,'glow',0,M);G.caja(.021,.047,.093,.004,.006,.006,'acero',0,M);}
    G.torno([[.2,.0535],[.201,.0572],[.224,.0588],[.226,.055]],'cincha');{const M=new THREE.Matrix4().makeRotationZ(.7);G.caja(0,.058,.2125,.026,.005,.028,'au',0,M);G.caja(0,.0592,.2125,.016,.005,.017,'cincha',0,M);}G.torno([[.3,.061],[.301,.0635],[.306,.064],[.308,.061]],'azul');}
  G.malla(A,.006);return{hand:H,arm:A};}
