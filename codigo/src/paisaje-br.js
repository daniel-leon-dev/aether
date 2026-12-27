// Paisaje de Isla Ceniza: lo que hace que el campo no parezca vacio, al estilo de las granjas de Erangel.
// Campos de trigo, de rastrojo con balas de paja, arados y de huerta; vallas de madera; tendido electrico
// junto a las carreteras; coches abandonados en el arcen; muros de piedra en ruinas; arbustos;
// silos junto a las naves de las granjas y depositos de agua en los pueblos.
// paisaje(G) solo calcula los datos (con la semilla de la isla: sale igual en los dos ordenadores);
// montaPaisaje(w) los dibuja por trozos de 512 m que se enseñan segun la distancia.
import {THREE,clamp,lerp,rng} from './util.js';
import {pbr} from './textures.js';
import {sombraPersonajes} from './sombras.js';

export const TRIGO=1,ARADO=2,HUERTA=3,RASTROJO=4;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// distancia de un punto a una polilinea
function aLinea(L,x,z){let b=Infinity;for(let i=0;i<L.length-1;i++){const[a0,a1]=L[i],[b0,b1]=L[i+1],dx=b0-a0,dz=b1-a1,l=dx*dx+dz*dz||1,t=clamp(((x-a0)*dx+(z-a1)*dz)/l,0,1),d=Math.hypot(x-a0-dx*t,z-a1-dz*t);if(d<b)b=d;}return b;}

// ---------- datos ----------
export function paisaje(G){
  if(G.paisaje)return G.paisaje;
  const R=rng(G.seed+9001),S=G.S,half=G.half,ocho=G.km!==4,alto=G.alto;
  // celdas de 64 m con los trozos de carretera y rio que pasan por ellas, para mirar distancias rapido
  const K=64,celda=(x,z)=>(Math.floor(x/K)+512)*2048+Math.floor(z/K)+512,vias=new Map();
  const apunta=(L,tipo)=>{for(let i=0;i<L.length-1;i++){const seg=[L[i],L[i+1]];const n=Math.ceil(Math.hypot(L[i+1][0]-L[i][0],L[i+1][1]-L[i][1])/K)+1;
    for(let k=0;k<=n;k++){const x=lerp(L[i][0],L[i+1][0],k/n),z=lerp(L[i][1],L[i+1][1],k/n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const c=celda(x+a*K,z+b*K);if(!vias.has(c))vias.set(c,new Set());vias.get(c).add({seg,tipo});}}}};
  for(const c of G.carreteras)apunta(c.P,'via');for(const L of G.calles)apunta(L,'via');if(G.rio?.length)apunta(G.rio,'rio');
  const aVia=(x,z,tipo)=>{let b=Infinity;const s=vias.get(celda(x,z));if(s)for(const q of s)if(!tipo||q.tipo===tipo){const d=aLinea(q.seg,x,z);if(d<b)b=d;}return b;};
  const rioAncho=(G.anchoRio||20);
  const enPueblo=(x,z,m=1.25)=>G.pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R*m+20);
  // edificios por celdas de 64 m: se mira solo lo de alrededor
  const casas=new Map();for(const e of G.edificios){const k=celda(e.x,e.z);if(!casas.has(k))casas.set(k,[]);casas.get(k).push(e);}
  const casaCerca=(x,z,r)=>{const n=Math.ceil(r/K);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const L=casas.get(celda(x+a*K,z+b*K));if(L)for(const e of L)if(Math.abs(e.x-x)<r&&Math.abs(e.z-z)<r)return true;}return false;};
  const llano=(x,z,r)=>{let lo=1e9,hi=-1e9;for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7],[r*.7,-r*.7],[-r*.7,r*.7]]){const h=alto(x+a,z+b);lo=Math.min(lo,h);hi=Math.max(hi,h);}return[hi-lo,lo];};
  const libre=(x,z,r)=>{const y=alto(x,z);return y>3&&aVia(x,z)>r+6&&aVia(x,z,'rio')>rioAncho+r&&!enPueblo(x,z)&&!casaCerca(x,z,r+8);};

  // ---------- campos: rectangulos girados alrededor de las granjas y en lo llano entre pueblos ----------
  const campos=[],granjas=G.edificios.filter(e=>e.pueblo<0);
  const solapa=(c)=>campos.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<(Math.hypot(o.a,o.b)+Math.hypot(c.a,c.b))*.5+6);
  const prueba=(x,z,ang)=>{const a=lerp(70,170,R()),b=lerp(50,120,R()),c={x,z,a,b,ang,tipo:[TRIGO,TRIGO,RASTROJO,ARADO,HUERTA,TRIGO,RASTROJO][R()*7|0]};
    const r=Math.hypot(a,b)/2;if(solapa(c))return null;const[pend,lo]=llano(x,z,r*.8);if(pend>r*.16||lo<3.5)return null;
    // las esquinas y el centro, fuera de carreteras, rio, pueblos y casas
    const ca=Math.cos(ang),sa=Math.sin(ang);for(const[u,v]of[[0,0],[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]){const px=x+(u*a/2)*ca-(v*b/2)*sa,pz=z+(u*a/2)*sa+(v*b/2)*ca;if(!libre(px,pz,4))return null;}
    if(G.edificios.some(e=>{const dx=e.x-x,dz=e.z-z,u=dx*ca+dz*sa,v=-dx*sa+dz*ca;return Math.abs(u)<a/2+12&&Math.abs(v)<b/2+12;}))return null;
    campos.push(c);return c;};
  for(const e of granjas){const n=1+(R()*3|0);for(let k=0;k<n*3&&k<9;k++){const d=lerp(70,150,R()),t=R()*6.28,ang=(e.r||0)*Math.PI/2+(R()<.5?0:Math.PI/2)+(R()-.5)*.2;prueba(e.x+Math.cos(t)*d,e.z+Math.sin(t)*d,ang);}}
  for(let t=0;t<(ocho?5000:1600)&&campos.length<(ocho?300:110);t++){const x=(R()-.5)*S*.86,z=(R()-.5)*S*.86;if(alto(x,z)<5)continue;
    // los campos se agrupan en manchas de cultivo, no salen sueltos en mitad del bosque
    const m=Math.sin(x*.0021+1.7)*Math.cos(z*.0017-.6)+Math.sin((x+z)*.0011);if(m<.15)continue;
    const c=prueba(x,z,(R()<.6?Math.round(R()*4)*Math.PI/2:R()*3.14)+(R()-.5)*.12);if(c&&R()<.5){// un vecino pegado, como en una parcelacion
      const ca=Math.cos(c.ang),sa=Math.sin(c.ang),s=R()<.5?1:-1;prueba(c.x+ca*(c.a+8)*s,c.z+sa*(c.a+8)*s,c.ang);}}
  // dentro de un campo: tipo y orientacion de los surcos
  const dentro=(c,x,z,m=0)=>{const dx=x-c.x,dz=z-c.z,ca=Math.cos(c.ang),sa=Math.sin(c.ang),u=dx*ca+dz*sa,v=-dx*sa+dz*ca;return Math.abs(u)<c.a/2+m&&Math.abs(v)<c.b/2+m;};
  const rejilla=new Map(),KC=128;for(const c of campos){const r=Math.hypot(c.a,c.b)/2;for(let x=c.x-r;x<=c.x+r+KC;x+=KC)for(let z=c.z-r;z<=c.z+r+KC;z+=KC){const k=Math.floor(x/KC)*4096+Math.floor(z/KC);if(!rejilla.has(k))rejilla.set(k,[]);rejilla.get(k).push(c);}}
  const campoEn=(x,z,m=0)=>{const L=rejilla.get(Math.floor(x/KC)*4096+Math.floor(z/KC));if(L)for(const c of L)if(dentro(c,x,z,m))return c;return null;};

  // ---------- piezas ----------
  const vallas=[],postes=[],balas=[],coches=[],ruinas=[],arbustos=[],silos=[],depositos=[],carteles=[];
  // vallas: rodean la mitad de los campos con un hueco de entrada
  for(const c of campos){if(R()>.55)continue;const ca=Math.cos(c.ang),sa=Math.sin(c.ang),lados=[[1,0],[0,1],[-1,0],[0,-1]],hueco=R()*4|0;
    lados.forEach(([u,v],i)=>{if(R()<.15)return;const L=(u?c.b:c.a)+6,cx=u*(c.a/2+3),cz=v*(c.b/2+3),dir=u?[0,1]:[1,0];
      for(let s=-L/2;s<L/2-.1;s+=3){if(i===hueco&&Math.abs(s)<5)continue;if(R()<.04)continue;const lx=cx+dir[0]*s,lz=cz+dir[1]*s,x=c.x+lx*ca-lz*sa,z=c.z+lx*sa+lz*ca;
        const wx=dir[0]*ca-dir[1]*sa,wz=dir[0]*sa+dir[1]*ca;vallas.push([x,alto(x,z),z,Math.atan2(-wz,wx),R()<.06]);}});}
  // tendido electrico junto a las carreteras principales
  for(const c of G.carreteras){if(c.P.length<4)continue;const lado=R()<.5?1:-1;let acc=0,ant=null;
    for(let i=1;i<c.P.length;i++){const[x0,z0]=c.P[i-1],[x1,z1]=c.P[i],l=Math.hypot(x1-x0,z1-z0);if(!l)continue;const nx=-(z1-z0)/l,nz=(x1-x0)/l;
      for(let s=(48-acc)%48;s<l;s+=48){const x=x0+(x1-x0)*s/l+nx*11*lado,z=z0+(z1-z0)*s/l+nz*11*lado,y=alto(x,z);
        const ok=y>1.2&&!casaCerca(x,z,9)&&aVia(x,z,'rio')>rioAncho+4;
        if(ok){const p=[x,y,z,Math.atan2(nx,nz),ant];postes.push(p);ant=p;}else ant=null;}
      acc=(acc+l)%48;}}
  // balas de paja en los rastrojos y en algun trigal; pilas de pacas junto a las granjas
  for(const c of campos){if(c.tipo!==RASTROJO&&!(c.tipo===TRIGO&&R()<.2))continue;const n=Math.round(c.a*c.b/900*(.6+R()*.6)),ca=Math.cos(c.ang),sa=Math.sin(c.ang);
    for(let k=0;k<n;k++){const u=(R()-.5)*(c.a-10),v=(R()-.5)*(c.b-10),x=c.x+u*ca-v*sa,z=c.z+u*sa+v*ca;balas.push([x,alto(x,z),z,R()*6.28,0]);}}
  for(const e of granjas)if(R()<.5){const t=R()*6.28,x=e.x+Math.cos(t)*14,z=e.z+Math.sin(t)*14;if(!enPueblo(x,z)&&!casaCerca(x,z,9)&&aVia(x,z)>7)balas.push([x,alto(x,z),z,R()*6.28,1]);}
  // coches abandonados en el arcen, alguno volcado
  for(let k=0;k<(ocho?110:45);k++){const c=G.carreteras[R()*G.carreteras.length|0];if(!c||c.P.length<3)continue;const i=R()*(c.P.length-1)|0,[x0,z0]=c.P[i],[x1,z1]=c.P[i+1],l=Math.hypot(x1-x0,z1-z0)||1,t=R(),s=R()<.5?1:-1;
    const x=lerp(x0,x1,t)+(-(z1-z0)/l)*6.2*s,z=lerp(z0,z1,t)+((x1-x0)/l)*6.2*s,y=alto(x,z);if(y<1.5||enPueblo(x,z,.9)||casaCerca(x,z,8))continue;
    coches.push([x,y,z,Math.atan2(x1-x0,z1-z0)+(R()-.5)*.7+(R()<.5?0:Math.PI),R()*5|0,R()<.12]);}
  // muros de piedra en ruinas: restos de casas (tres o cuatro paños) o tapias sueltas
  for(let t=0,n=0;t<4000&&n<(ocho?70:28);t++){const x=(R()-.5)*S*.85,z=(R()-.5)*S*.85;if(!libre(x,z,10)||campoEn(x,z,8))continue;const[p]=llano(x,z,7);if(p>2)continue;
    const ang=R()*3.14,ca=Math.cos(ang),sa=Math.sin(ang),w=lerp(6,10,R()),d=lerp(5,8,R()),y=alto(x,z),L=[];
    for(const[u,v,lw,eje]of[[0,-d/2,w,0],[0,d/2,w,0],[-w/2,0,d,1],[w/2,0,d,1]]){if(R()<.3)continue;
      // cada paño en trozos de distinta altura, con huecos
      for(let s=-lw/2;s<lw/2-.5;s+=lerp(1.1,2.2,R())){if(R()<.18)continue;const q=Math.min(lw/2-s,lerp(.9,2,R())),h=lerp(.6,2.6,R())*(R()<.2?.4:1),lu=eje?u:u+s+q/2,lv=eje?v+s+q/2:v;
        L.push([x+lu*ca-lv*sa,y,z+lu*sa+lv*ca,eje?.55:q,h,eje?q:.55,ang]);}}
    if(L.length){ruinas.push(L);n++;}}
  // arbustos: en las lindes de los campos, al borde de las carreteras y en manchas por el monte
  for(const c of campos){const ca=Math.cos(c.ang),sa=Math.sin(c.ang);for(let k=0;k<(c.a+c.b)/9;k++){const p=R()*2*(c.a+c.b),u=p<c.a?p-c.a/2:p<c.a+c.b?c.a/2:p<2*c.a+c.b?c.a*1.5+c.b-p:-c.a/2,v=p<c.a?-c.b/2:p<c.a+c.b?p-c.a-c.b/2:p<2*c.a+c.b?c.b/2:2*c.a+1.5*c.b-p;
    const lu=u+Math.sign(u||1)*5,lv=v+Math.sign(v||1)*5,x=c.x+lu*ca-lv*sa,z=c.z+lu*sa+lv*ca;if(aVia(x,z)>7)arbustos.push([x,alto(x,z),z,lerp(.6,1.25,R()),R()]);}}
  for(let t=0;t<(ocho?5000:1800);t++){const x=(R()-.5)*S*.9,z=(R()-.5)*S*.9,y=alto(x,z);if(y<3||enPueblo(x,z,1.05)||campoEn(x,z,3)||aVia(x,z)<7||aVia(x,z,'rio')<rioAncho*.6)continue;
    const n=1+(R()*4|0);for(let k=0;k<n;k++){const X=x+(R()-.5)*9,Z=z+(R()-.5)*9;arbustos.push([X,alto(X,Z),Z,lerp(.6,1.4,R()),R()]);}}
  // silos junto a las naves de las granjas
  for(const e of granjas){if(e.tipo!=='nave'||R()<.25)continue;const n=1+(R()<.5),t=R()*6.28;for(let k=0;k<n;k++){const x=e.x+Math.cos(t)*14+Math.cos(t+1.57)*k*7.5,z=e.z+Math.sin(t)*14+Math.sin(t+1.57)*k*7.5;
    if(aVia(x,z)<8||casaCerca(x,z,8.5))continue;silos.push([x,alto(x,z)-.2,z,lerp(13,17,R())]);}}
  // depositos de agua: uno en la linde de casi todos los pueblos, se ven desde lejos
  for(const p of G.pueblos){if(p.mil||R()<.25)continue;for(let k=0;k<12;k++){const t=R()*6.28,d=p.R*lerp(.95,1.2,R()),x=p.x+Math.cos(t)*d,z=p.z+Math.sin(t)*d,y=alto(x,z);if(y<2||aVia(x,z)<9||casaCerca(x,z,9))continue;depositos.push([x,y,z,R()*6.28]);break;}}
  // carteles con el nombre del pueblo en la carretera de entrada
  for(const p of G.pueblos)for(const c of G.carreteras){let mejor=null,bd=1e9;for(const q of c.P){const d=Math.abs(Math.hypot(q[0]-p.x,q[1]-p.z)-(p.R+30));if(d<bd){bd=d;mejor=q;}}
    if(mejor&&bd<14){const dx=mejor[0]-p.x,dz=mejor[1]-p.z,l=Math.hypot(dx,dz)||1,x=mejor[0]+(-dz/l)*6,z=mejor[1]+(dx/l)*6;if(!casaCerca(x,z,4))carteles.push([x,alto(x,z),z,Math.atan2(dx,dz),p.n]);}}

  // los arboles que caen dentro de un campo se quitan (en la granja no hay bosque)
  for(let i=G.arboles.length;i--;){const a=G.arboles[i];if(campoEn(a[0],a[2],2))G.arboles.splice(i,1);}
  return G.paisaje={campos,campoEn,vallas,postes,balas,coches,ruinas,arbustos,silos,depositos,carteles};
}

// choque de lo grande: coches, balas, muros, silos y depositos. Se llama en la pasada de cajas
export function chocaPaisaje(W,P){
  const caja=(x,y,z,w,h,d,ang)=>{// las cajas de choque no giran: un rectangulo girado se cubre con su caja alineada mas pequeña
    const ca=Math.abs(Math.cos(ang)),sa=Math.abs(Math.sin(ang)),bw=w*ca+d*sa,bd=w*sa+d*ca,k=Math.min(1,(w*d)/(bw*bd)+.25);W.B(x,y,z,bw*Math.sqrt(k),h,bd*Math.sqrt(k),'piedra',{nv:1});};
  for(const[x,y,z,a,,v]of P.coches)caja(x,y-.1,z,1.8,v?1.4:1.45,4.2,a);
  for(const[x,y,z,a,pila]of P.balas)pila?caja(x,y-.1,z,2.6,1.6,1.3,a):caja(x,y-.1,z,1.3,1.45,1.3,0);
  for(const L of P.ruinas)for(const[x,y,z,w,h,d,a]of L)caja(x,y-.3,z,w,h+.3,d,a);
  for(const[x,y,z,h]of P.silos)W.B(x,y,z,4.6,h,4.6,'metal',{nv:1});
  for(const[x,y,z]of P.depositos)for(const a of[-1,1])for(const b of[-1,1])W.B(x+a*2.4,y,z+b*2.4,.45,12,.45,'metal',{nv:1});
}

// ---------- dibujo ----------
// Lote: junta cajas y cilindros girados en una sola malla por material, con uv en metros
const M4=new THREE.Matrix4(),N3=new THREE.Matrix3(),V3=new THREE.Vector3(),S3=new THREE.Vector3(),Q=new THREE.Quaternion();
class Lote{
  constructor(){this.m=new Map();}
  arr(k){if(!this.m.has(k))this.m.set(k,{p:[],n:[],u:[],c:[]});return this.m.get(k);}
  geo(base,mat,x,y,z,sx,sy,sz,rot,col,tile=2){const a=this.arr(mat),P=base.attributes.position.array,N=base.attributes.normal.array,e=M4.compose(V3.set(x,y,z),Q.setFromEuler(rot),S3.set(sx,sy,sz)).elements,m=N3.getNormalMatrix(M4).elements,t=1/tile;
    for(let i=0;i<P.length;i+=3){const px=P[i],py=P[i+1],pz=P[i+2],nx=N[i],ny=N[i+1],nz=N[i+2],lx=px*sx*t,ly=py*sy*t,lz=pz*sz*t,ax=Math.abs(nx),ay=Math.abs(ny);
      if(ay>.6)a.u.push(lx,lz);else if(ax>.6)a.u.push(lz,ly);else a.u.push(lx,ly);
      a.p.push(e[0]*px+e[4]*py+e[8]*pz+e[12],e[1]*px+e[5]*py+e[9]*pz+e[13],e[2]*px+e[6]*py+e[10]*pz+e[14]);
      const qx=m[0]*nx+m[3]*ny+m[6]*nz,qy=m[1]*nx+m[4]*ny+m[7]*nz,qz=m[2]*nx+m[5]*ny+m[8]*nz,l=Math.hypot(qx,qy,qz)||1;a.n.push(qx/l,qy/l,qz/l);a.c.push(col[0],col[1],col[2]);}}
  caja(mat,x,y,z,w,h,d,yaw,col,o={}){this.geo(CAJA,mat,x,y+h/2,z,w,h,d,E.set(o.rx||0,yaw,o.rz||0,'YXZ'),col,o.tile);}
  cil(mat,x,y,z,r,h,yaw,col,o={}){this.geo(o.lados===6?CIL6:CIL,mat,x,y,z,r,h,r,E.set(o.rx||0,yaw,o.rz||0,'YXZ'),col,o.tile);}
  mallas(mats,sombra=true){const out=[];for(const[k,a]of this.m){if(!a.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));g.computeBoundingSphere();
    const m=new THREE.Mesh(g,mats(k));m.castShadow=sombra;m.receiveShadow=true;m.matrixAutoUpdate=false;out.push(m);}this.m.clear();return out;}
}
const CAJA=new THREE.BoxGeometry(1,1,1).toNonIndexed(),CIL=new THREE.CylinderGeometry(1,1,1,12).toNonIndexed(),CIL6=new THREE.CylinderGeometry(1,1,1,6).toNonIndexed(),E=new THREE.Euler();
const rgb=(c,k=1)=>{const q=new THREE.Color(c);return[q.r*k,q.g*k,q.b*k];};
const PINTURA=['#7d2f22','#3f5a6e','#cfc8b8','#4b5a3a','#8a6a2e'].map(c=>rgb(c));

function pieza(L,tipo,q,r){
  const[x,y,z]=q;
  if(tipo==='valla'){// a: giro que pone el eje x de la pieza a lo largo de la valla
    const a=q[3],caido=q[4],dx=Math.cos(a),dz=-Math.sin(a),col=rgb('#8a7458',.8+r()*.3);
    L.caja('madera',x-dx*1.5,y-.2,z-dz*1.5,.13,1.45,.13,a,col);// poste
    if(!caido)for(const h of[.45,.95])L.caja('madera',x,y+h,z,3.05,.09,.05,a,col);
    else L.caja('madera',x-dz*.5,y+.04,z+dx*.5,3,.09,.05,a,col);return;}
  if(tipo==='bala'){const a=q[3];if(q[4]){// pila de pacas rectangulares
      for(let i=0;i<5;i++){const fila=i<3?0:1,o=fila?(i-3.5)*1.25:(i-1)*1.25,col=rgb('#cdb06a',.85+r()*.25);L.caja('liso',x+Math.cos(a)*o,y+fila*.55,z-Math.sin(a)*o,1.2,.55,.6,a,col);}return;}
    L.cil('liso',x,y+.72,z,.75,1.3,a,rgb('#c9a95c',.82+r()*.25),{rz:Math.PI/2});
    for(const s of[-1,1])L.cil('liso',x+Math.cos(a)*.655*s,y+.72,z-Math.sin(a)*.655*s,.6,.02,a,rgb('#a8873f'),{rz:Math.PI/2});return;}
  if(tipo==='coche'){const a=q[3],pin=PINTURA[q[4]],v=q[5],k=.55+r()*.35,col=pin.map(c=>c*k),ox=Math.sin(a),oz=Math.cos(a);
    const rz=v?Math.PI*.92:0,Y=v?1.45:0;// volcado: del reves y algo hundido
    const put=(lx,ly,lz,w,h,d,mat,c)=>{const yy=v?Y-ly-h:ly;L.caja(mat,x+ox*lz+oz*lx,y+yy,z+oz*lz-ox*lx,w,h,d,a,c,{rz:v?0:0});};
    put(0,.32,0,1.78,.62,4.2,'metal',col);put(0,.94,-.25,1.6,.56,2.1,'metal',col);
    put(0,.98,-.25,1.62,.44,2.12,'liso',[.08,.09,.1]);// cristales rotos, oscuros
    put(0,.62,2.05,1.7,.2,.12,'metal',[.35,.3,.26]);put(0,.62,-2.05,1.7,.2,.12,'metal',[.35,.3,.26]);
    for(const s of[-1,1])for(const t of[-1.35,1.35])L.cil('liso',x+ox*t+oz*s*.8,y+(v?1.15:.22),z+oz*t-ox*s*.8,.34,.26,a,[.06,.06,.06],{rz:Math.PI/2});
    // oxido en el capo y el techo
    put(0,.95,1.3,1.5,.02,1.1,'liso',[.36,.18,.08]);return;}
  if(tipo==='ruina'){const[,,,w,h,d,a]=q;const col=rgb('#9a9286',.8+r()*.3);L.caja('piedra',x,y-.3,z,w,h+.3,d,a,col,{tile:2.5});
    if(h>1.2&&r()<.4)L.caja('piedra',x,y+h,z,w*.6,.2,d,a,col.map(c=>c*.9),{tile:2.5});return;}
  if(tipo==='arbusto'){const s=q[3],t=q[4],col=rgb(t<.3?'#4e6a2e':t<.7?'#5d7a34':'#6f7f3a',.8+r()*.3);
    for(let i=0;i<2;i++){const b=i*2.6+t*6,d=s*.4;L.geo(BOLA,'liso',x+Math.cos(b)*d,y+s*.45,z+Math.sin(b)*d,s*(.8+r()*.4),s*(.6+r()*.3),s*(.8+r()*.4),E.set(0,b,0),col.map(c=>c*(.85+i*.1)));}
    return;}
  if(tipo==='silo'){const h=q[3],col=rgb('#b9bdc0',.85+r()*.2);L.cil('metal',x,y+h/2,z,2.3,h,0,col,{tile:1.2});L.geo(CUPULA,'metal',x,y+h,z,2.35,1.4,2.35,E.set(0,0,0),col.map(c=>c*.95));
    for(let i=1;i<h/2.2;i++)L.cil('metal',x,y+i*2.2,z,2.34,.08,0,col.map(c=>c*.8));
    L.caja('metal',x+2.35,y,z,.06,h,.5,0,[.3,.3,.3]);for(let i=0;i<h/.5;i++)L.caja('metal',x+2.42,y+i*.5+.25,z,.05,.04,.5,0,[.3,.3,.3]);return;}
  if(tipo==='deposito'){const a=q[3],metal=rgb('#7d868c'),tanque=rgb('#9ea7a3');
    for(const u of[-1,1])for(const v of[-1,1]){L.caja('metal',x+u*2.4,y,z+v*2.4,.32,12.4,.32,0,metal);}
    for(const h of[4,8])for(const[u,v,w,d]of[[0,-2.4,4.8,.12],[0,2.4,4.8,.12],[-2.4,0,.12,4.8],[2.4,0,.12,4.8]])L.caja('metal',x+u,y+h,z+v,w,.12,d,0,metal);
    L.cil('metal',x,y+14.2,z,3.6,4.2,a,tanque,{tile:1.5});L.geo(CUPULA,'metal',x,y+16.3,z,3.7,1.3,3.7,E.set(0,0,0),tanque.map(c=>c*.9));L.cil('metal',x,y+12.2,z,3.9,.25,0,metal);
    for(let i=0;i<32;i++)L.caja('metal',x+3.95,y+i*.5,z,.05,.04,.5,0,metal);L.caja('metal',x+3.95,y,z+.27,.05,16,.05,0,metal);L.caja('metal',x+3.95,y,z-.27,.05,16,.05,0,metal);return;}
  if(tipo==='cartel'){const a=q[3],ca=Math.cos(a),sa=Math.sin(a);for(const s of[-1,1])L.caja('metal',x+ca*s*.9,y,z-sa*s*.9,.08,2.2,.08,a,[.4,.4,.4]);L.caja('liso',x,y+1.6,z,2.2,.7,.06,a,[.9,.9,.86]);L.caja('liso',x,y+1.57,z,2.3,.76,.04,a,[.1,.25,.55]);return;}
}
const BOLA=new THREE.IcosahedronGeometry(1,0).toNonIndexed(),CUPULA=new THREE.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2).toNonIndexed();

// el tendido: postes con cruceta y tres cables que cuelgan entre poste y poste
function tendido(L,p,r){const[x,y,z,a,ant]=p,ca=Math.cos(a),sa=Math.sin(a),col=rgb('#5d4a38',.85+r()*.2);
  L.cil('madera',x,y+4.5,z,.14,9.2,0,col,{lados:6});L.caja('madera',x,y+8.25,z,.14,.14,2.4,a,col);
  for(const s of[-1,0,1])L.cil('liso',x+sa*s*1,y+8.45,z+ca*s*1,.06,.22,0,[.75,.78,.8]);
  if(!ant)return;const[X,Y,Z,A]=ant,cb=Math.cos(A),sb=Math.sin(A);
  for(const s of[-1,0,1]){const p0=[X+sb*s,Y+8.5,Z+cb*s],p1=[x+sa*s,y+8.5,z+ca*s],n=4;let q0=p0;
    for(let i=1;i<=n;i++){const t=i/n,c=[lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t)-Math.sin(t*Math.PI)*.9,lerp(p0[2],p1[2],t)];
      const dx=c[0]-q0[0],dy=c[1]-q0[1],dz=c[2]-q0[2],l=Math.hypot(dx,dy,dz);L.geo(CAJA,'liso',(c[0]+q0[0])/2,(c[1]+q0[1])/2,(c[2]+q0[2])/2,.035,.035,l,E.set(-Math.asin(dy/l),Math.atan2(dx,dz),0,'YXZ'),[.08,.08,.08]);q0=c;}}}

export function montaPaisaje(w){
  const G=w.gen,P=paisaje(G),T=512,trozos=new Map(),R=rng(G.seed+9002);
  const de=(x,z)=>{const k=Math.floor((x+G.half)/T)*64+Math.floor((z+G.half)/T);if(!trozos.has(k))trozos.set(k,{x:Math.floor((x+G.half)/T)*T+T/2-G.half,z:Math.floor((z+G.half)/T)*T+T/2-G.half,L:new Lote(),lejos:new Lote()});return trozos.get(k);};
  for(const q of P.vallas)pieza(de(q[0],q[2]).L,'valla',q,R);
  for(const q of P.balas)pieza(de(q[0],q[2]).L,'bala',q,R);
  for(const q of P.coches)pieza(de(q[0],q[2]).L,'coche',q,R);
  for(const L of P.ruinas)for(const q of L)pieza(de(q[0],q[2]).L,'ruina',q,R);
  for(const q of P.arbustos)pieza(de(q[0],q[2]).L,'arbusto',q,R);
  for(const q of P.carteles)pieza(de(q[0],q[2]).L,'cartel',q,R);
  for(const p of P.postes)tendido(de(p[0],p[2]).L,p,R);
  // lo alto se ve desde lejos: va aparte y se enseña a mas distancia
  for(const q of P.silos)pieza(de(q[0],q[2]).lejos,'silo',q,R);
  for(const q of P.depositos)pieza(de(q[0],q[2]).lejos,'deposito',q,R);
  const liso=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});liso.onBeforeCompile=s=>sombraPersonajes(s);
  // chapa galvanizada para silos, depositos y coches: el metal de los edificios sale casi negro a la luz del dia
  const ch=pbr('chapa'),metal=new THREE.MeshStandardMaterial({vertexColors:true,map:ch.map,normalMap:ch.normalMap,roughness:.62,metalness:.18});metal.onBeforeCompile=s=>sombraPersonajes(s);
  const mats=k=>k==='liso'?liso:k==='metal'?metal:w.mat(k);
  const lista=[];for(const t of trozos.values()){t.cerca=new THREE.Group();t.alto=new THREE.Group();for(const m of t.L.mallas(mats))t.cerca.add(m);for(const m of t.lejos.mallas(mats))t.alto.add(m);t.L=t.lejos=null;
    w.scene.add(t.cerca,t.alto);t.cerca.visible=t.alto.visible=false;lista.push(t);}
  // segun la distancia al jugador: lo pequeño hasta 900 m, silos y depositos hasta 3 km
  return cam=>{for(const t of lista){const d=Math.hypot(t.x-cam.x,t.z-cam.z)-T*.7;t.cerca.visible=d<900;t.alto.visible=d<3000;}};
}

// ---------- campos en el terreno ----------
// color de cada campo en las muestras del terreno (asi se ven tambien desde el avion)
const COLOR={[TRIGO]:[.66,.55,.24],[ARADO]:[.36,.27,.18],[HUERTA]:[.22,.36,.13],[RASTROJO]:[.62,.56,.36]};
export function pintaCampos(G,C){const P=G.paisaje;if(!P)return;const NN=G.N+1;
  for(const c of P.campos){const r=Math.hypot(c.a,c.b)/2+G.res,i0=Math.max(0,Math.floor((c.x-r+G.half)/G.res)),i1=Math.min(G.N,Math.ceil((c.x+r+G.half)/G.res)),j0=Math.max(0,Math.floor((c.z-r+G.half)/G.res)),j1=Math.min(G.N,Math.ceil((c.z+r+G.half)/G.res));
    const ca=Math.cos(c.ang),sa=Math.sin(c.ang),col=COLOR[c.tipo];
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=-G.half+i*G.res-c.x,dz=-G.half+j*G.res-c.z,u=Math.abs(dx*ca+dz*sa)-c.a/2,v=Math.abs(-dx*sa+dz*ca)-c.b/2,borde=Math.max(u,v);if(borde>G.res*.5)continue;
      const k=ss(G.res*.5,-G.res*.5,borde)*.9,o=(j*NN+i)*3,var_=.9+.2*Math.sin(c.x*.13+c.z*.07);for(let q=0;q<3;q++)C[o+q]=lerp(C[o+q],col[q]*var_,k);}}}
// mascara de campos a 4 m (u 2 m en la isla pequeña) para que el terreno de cerca dibuje surcos y espigas
export function mascaraCampos(G){const P=G.paisaje,n=2048,M=new Uint8Array(n*n*2),px=G.S/n;
  for(const c of P.campos){const r=Math.hypot(c.a,c.b)/2,i0=Math.max(0,Math.floor((c.x-r+G.half)/px)),i1=Math.min(n-1,Math.ceil((c.x+r+G.half)/px)),j0=Math.max(0,Math.floor((c.z-r+G.half)/px)),j1=Math.min(n-1,Math.ceil((c.z+r+G.half)/px)),ca=Math.cos(c.ang),sa=Math.sin(c.ang);
    const ang=Math.round(((c.ang%Math.PI)+Math.PI)%Math.PI/Math.PI*255);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=-G.half+(i+.5)*px-c.x,dz=-G.half+(j+.5)*px-c.z;if(Math.abs(dx*ca+dz*sa)>c.a/2||Math.abs(-dx*sa+dz*ca)>c.b/2)continue;const o=(j*n+i)*2;M[o]=c.tipo*60;M[o+1]=ang;}}
  const t=new THREE.DataTexture(M,n,n,THREE.RGFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;}
// trozo de shader para el terreno de cerca (necesita vCsW, la posicion en el mundo)
export const SURCOS=`
  {vec2 q=(vCsW.xz+uCampoH)/uCampoS;vec2 m=texture2D(uCampos,q).rg;float tipo=floor(m.r*255./60.+.5);
   if(tipo>.5&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float an=m.g*3.14159,c=cos(an),s=sin(an);vec2 lw=vec2(c*vCsW.x+s*vCsW.z,-s*vCsW.x+c*vCsW.z);
     float lejos=1.-smoothstep(40.,140.,length(vViewPosition)),f=sin(lw.y*3.93)*.5+.5,g=texture2D(map,vCsW.xz*.37).r;
     vec3 col=tipo<1.5?mix(vec3(.62,.5,.2),vec3(.78,.66,.32),g):tipo<2.5?mix(vec3(.25,.18,.11),vec3(.42,.32,.21),f):tipo<3.5?mix(vec3(.3,.24,.15),vec3(.2,.38,.12),smoothstep(.35,.65,f)):mix(vec3(.55,.49,.3),vec3(.72,.66,.45),f*.6+g*.4);
     diffuseColor.rgb=mix(diffuseColor.rgb,col*(.9+.2*g),.85*lejos);}}`;
