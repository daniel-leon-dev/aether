// Tirolinas y cuerdas de la Batalla real, para moverse rápido.
// - Entre azoteas de bloques y escuelas del mismo pueblo, con una cuerda en la fachada para subir desde la calle.
// - Desde una azotea hacia las afueras del pueblo.
// - Cables largos desde lo alto de una colina hasta el llano.
// Con F junto a un poste (o cerca del cable, también en el aire) te enganchas; vas en el sentido en que miras.
// Puedes disparar colgado. Espacio te suelta. Todo sale igual en los dos ordenadores (mismo mapa y semilla).
import {THREE,clamp} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {AGUA} from './isla.js';

// cuelga: de la mano a los pies; poste: alto del gancho sobre el suelo
export const TIRO={cuelga:2,poste:2.9,sube:7,baja:10,agarre:1.8};
const PISO=3.2,PLANA={bloque:[14,10,2],escuela:[24,14,2]};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

// ---------- el cable: muestras cada metro con su caída en el centro ----------
function linea(tipo,A,B,pieA,pieB,sag){
  const L0=A.distanceTo(B),n=tipo==='cuerda'?1:Math.max(2,Math.ceil(L0)),P=[],S=[0];
  for(let i=0;i<=n;i++){const t=i/n,p=V().lerpVectors(A,B,t);p.y-=sag*4*t*(1-t);P.push(p);if(i)S.push(S[i-1]+p.distanceTo(P[i-1]));}
  const caja={x0:Math.min(A.x,B.x)-3,x1:Math.max(A.x,B.x)+3,z0:Math.min(A.z,B.z)-3,z1:Math.max(A.z,B.z)+3};
  return{tipo,A,B,P,S,L:S[n],pieA,pieB,caja};
}
// punto del cable a s metros del principio (y la tangente si se pide)
export function punto(T,s,out,tan){const S=T.S,P=T.P;s=clamp(s,0,T.L);let i=1;while(i<S.length-1&&S[i]<s)i++;
  const k=(s-S[i-1])/Math.max(1e-6,S[i]-S[i-1]);out.lerpVectors(P[i-1],P[i],k);if(tan)tan.subVectors(P[i],P[i-1]).normalize();return out;}
// cuerpo colgando libre por todo el recorrido (menos junto a los postes)
function despejada(w,T,margen){for(let i=0;i<T.P.length;i++){if(T.S[i]<margen||T.L-T.S[i]<margen)continue;const p=T.P[i],y=p.y-TIRO.cuelga-.1;
  if(w.h(p.x,p.z)>y-.3||y<AGUA+.4||!w.free(p.x,y,p.z,.32,TIRO.cuelga))return false;}return true;}

// ---------- dónde van ----------
export function generaTirolinas(w,G,r,km){
  const out=[],usos=new Map(),pon=T=>{T.i=out.length;out.push(T);return T;};
  // azoteas planas sin estorbos donde se engancha el poste
  const azotea=(t,x,z)=>Math.abs(w.suelo(x,t.y+3,z)-t.y)<.12&&w.free(x,t.y+.05,z,.55,2);
  const techos=G.edificios.filter(e=>PLANA[e.tipo]&&e.pueblo>=0).map(e=>{let[a,b,pi]=PLANA[e.tipo];if(e.r&1)[a,b]=[b,a];return{e,x:e.x,z:e.z,y:e.y+pi*PISO+.02,a,b};}).filter(t=>azotea(t,t.x,t.z)||azotea(t,t.x+1.5,t.z)||azotea(t,t.x,t.z+1.5));
  // el punto de la azotea hacia una dirección, metido 1,4 m desde el borde
  const borde=(t,dx,dz)=>{const k=Math.min((t.a/2-1.4)/Math.max(1e-6,Math.abs(dx)),(t.b/2-1.4)/Math.max(1e-6,Math.abs(dz)));return{x:t.x+dx*k,z:t.z+dz*k};};
  const enAzotea=(t,dx,dz)=>{const q=borde(t,dx,dz);return azotea(t,q.x,q.z)?q:null;};
  const tiro=(A,B,ya,yb,sag)=>{const d=V(B.x-A.x,0,B.z-A.z).normalize();
    return linea('tiro',V(A.x,ya+TIRO.poste,A.z),V(B.x,yb+TIRO.poste,B.z),{x:A.x-d.x*.9,y:ya,z:A.z-d.z*.9},{x:B.x+d.x*.9,y:yb,z:B.z+d.z*.9},sag);};
  // suelo libre en el llano (sin casas, agua ni árboles)
  const llano=(x,z,y)=>y>AGUA+.6&&Math.abs(w.suelo(x,y+6,z)-y)<.08&&w.free(x,y+.05,z,.8,2.2)&&[[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].every(([a,b])=>Math.abs(w.h(x+a,z+b)-y)<.6);
  for(let pi=0;pi<G.pueblos.length;pi++){
    const L=techos.filter(t=>t.e.pueblo===pi);if(!L.length)continue;let n=0;
    // entre azoteas: las parejas más cercanas primero
    const pares=[];for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const d=Math.hypot(L[i].x-L[j].x,L[i].z-L[j].z);if(d>20&&d<100)pares.push([d,L[i],L[j]]);}
    pares.sort((a,b)=>a[0]-b[0]);
    for(const[d,t1,t2]of pares){if(n>=3)break;if((usos.get(t1)||0)>=2||(usos.get(t2)||0)>=2)continue;
      const dx=(t2.x-t1.x)/d,dz=(t2.z-t1.z)/d,A=enAzotea(t1,dx,dz),B=enAzotea(t2,-dx,-dz);if(!A||!B)continue;
      const T=tiro(A,B,t1.y,t2.y,Math.hypot(B.x-A.x,B.z-A.z)*.025);
      if(w.ray(T.A.x,T.A.y+.3,T.A.z,(T.B.x-T.A.x)/T.L,(T.B.y-T.A.y)/T.L,(T.B.z-T.A.z)/T.L,T.L)<T.L*.98||!despejada(w,T,1.6))continue;
      pon(T);n++;usos.set(t1,(usos.get(t1)||0)+1);usos.set(t2,(usos.get(t2)||0)+1);}
    // una bajada desde la azotea más alejada del centro hacia fuera del pueblo
    const p=G.pueblos[pi],lejos=[...L].sort((a,b)=>Math.hypot(b.x-p.x,b.z-p.z)-Math.hypot(a.x-p.x,a.z-p.z));
    for(const t of lejos.slice(0,3)){let hecho=false;
      for(let k=0;k<6&&!hecho;k++){const a=Math.atan2(t.z-p.z,t.x-p.x)+(r()-.5)*1.4,dx=Math.cos(a),dz=Math.sin(a),A=enAzotea(t,dx,dz);if(!A)continue;
        const D=55+r()*45,bx=A.x+dx*D,bz=A.z+dz*D,by=w.h(bx,bz);if(by>t.y-4||!llano(bx,bz,by))continue;
        const T=tiro(A,{x:bx,z:bz},t.y,by,D*.02);if(!despejada(w,T,1.6))continue;pon(T);usos.set(t,(usos.get(t)||0)+1);hecho=true;}
      if(hecho)break;}
  }
  // cuerdas para subir a las azoteas que tienen tirolina
  for(const[t,u]of usos){if(!u)continue;
    const lados=[[1,0],[-1,0],[0,1],[0,-1]];for(let i=lados.length;i-->1;){const j=r()*(i+1)|0;[lados[i],lados[j]]=[lados[j],lados[i]];}
    for(const[nx,nz]of lados){let hecho=false;
      for(const f of[0,.25,-.25]){const h=nx?t.a/2:t.b/2,o=(nx?t.b:t.a)*f,tx=nx?0:1,tz=nx?1:0;
        const bx=t.x+nx*(h+.55)+tx*o,bz=t.z+nz*(h+.55)+tz*o,gy=w.h(bx,bz),ax=t.x+nx*(h-1.1)+tx*o,az=t.z+nz*(h-1.1)+tz*o;
        if(gy<AGUA+.3||Math.abs(gy-t.e.y)>1.6||Math.abs(w.suelo(bx,gy+3,bz)-gy)>.1||!w.free(bx,gy+.05,bz,.45,2)||!w.free(bx+nx*.8,gy+.05,bz+nz*.8,.45,1.9)||!azotea(t,ax,az))continue;
        // la cuerda baja por fuera de la fachada; arriba te deja dentro del peto
        const T=linea('cuerda',V(bx,gy+1.25,bz),V(bx,t.y+1.25,bz),{x:bx+nx*.8,y:gy,z:bz+nz*.8},{x:ax,y:t.y,z:az},0);T.n={x:nx,z:nz};pon(T);hecho=true;break;}
      if(hecho)break;}}
  // cables largos: de lo alto de una colina hasta el llano
  const largos=(km===2?2:km===4?4:9),sep=(km===2?350:km===4?500:800),tops=[];
  for(let k=0;k<500&&tops.length<largos;k++){
    const x=(r()-.5)*G.S*.84,z=(r()-.5)*G.S*.84,y=w.h(x,z);if(y<AGUA+10||tops.some(q=>Math.hypot(q.x-x,q.z-z)<sep)||!llano(x,z,y))continue;
    if(G.pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R+20))continue;
    let mejor=null;
    for(let j=0;j<10;j++){const a=r()*Math.PI*2,D=140+r()*160,bx=x+Math.cos(a)*D,bz=z+Math.sin(a)*D,by=w.h(bx,bz);
      if(y-by<16||Math.abs(bx)>G.half-60||Math.abs(bz)>G.half-60||!llano(bx,bz,by))continue;
      const T=tiro({x,z},{x:bx,z:bz},y,by,D*.015);if(!despejada(w,T,2))continue;if(!mejor||y-by>mejor.c){mejor=T;mejor.c=y-by;}}
    if(mejor){tops.push({x,z});pon(mejor);}
  }
  return out;
}

// ---------- engancharse: junto a un extremo o cerca del cable ----------
const P0=V(),P1=V(),TAN=V();
export function cercaDe(lista,pos,mira,enAire){let mejor=null,md=1e9;
  for(const T of lista){const c=T.caja;if(pos.x<c.x0||pos.x>c.x1||pos.z<c.z0||pos.z>c.z1)continue;
    for(const[pie,s,dir]of[[T.pieA,0,1],[T.pieB,T.L,-1]]){const d=Math.hypot(pos.x-pie.x,pos.z-pie.z);if(d<1.7&&Math.abs(pos.y-pie.y)<1.5&&d<md){md=d;mejor={T,s,dir};}}
    // a media altura: la mano cerca del cable (saltando desde una azotea, por ejemplo)
    if(T.tipo==='tiro'&&(enAire||!mejor))for(let i=1;i<T.P.length-1;i++){const p=T.P[i],d=Math.hypot(p.x-pos.x,p.y-TIRO.cuelga+.3-pos.y,p.z-pos.z);
      if(d<TIRO.agarre&&d+.5<md){md=d+.5;punto(T,T.S[i],P0,TAN);mejor={T,s:T.S[i],dir:TAN.x*mira.x+TAN.z*mira.z+TAN.y*mira.y>=0?1:-1};}}}
  return mejor;}

// ---------- velocidad: más rápido cuesta abajo ----------
export function velocidad(T,dir,tan){if(T.tipo==='cuerda')return dir>0?TIRO.sube:TIRO.baja;const k=tan.y*dir;return clamp(17-k*48,8,30);}

// ---------- modelos: un solo lote para todos los cables y otro para los postes ----------
function tubo(L,a,b,r,lado=6){const d=V().subVectors(b,a),len=d.length();if(len<1e-3)return;const g=new THREE.CylinderGeometry(r,r,len,lado,1,true);g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(V().addVectors(a,b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)));L.push(g);}
function cubo(L,x,y,z,w,h,d){const g=new THREE.BoxGeometry(w,h,d);g.deleteAttribute('uv');g.translate(x,y,z);L.push(g);}
export function modelos(lista){
  const cable=[],metal=[],amarillo=[],choques=[];
  for(const T of lista){
    if(T.tipo==='cuerda'){
      const n=T.n,a=T.A,b=T.B;tubo(cable,V(a.x,a.y-1.25,a.z),V(b.x,b.y+.5,b.z),.03,5);
      // pescante: sale de la azotea por encima del peto
      const yt=b.y-1.25,ix=b.x-n.x*1.1,iz=b.z-n.z*1.1;
      tubo(metal,V(ix,yt,iz),V(ix,yt+2,iz),.06);tubo(metal,V(ix,yt+2,iz),V(b.x,b.y+.75,b.z),.05);
      cubo(amarillo,b.x,b.y+.6,b.z,.16,.22,.16);choques.push({x0:ix-.12,x1:ix+.12,z0:iz-.12,z1:iz+.12,y0:yt,y1:yt+2,m:'metal'});
      continue;}
    for(let i=1;i<T.P.length;i++)tubo(cable,T.P[i-1],T.P[i],.025,5);
    // postes: tubo con brazo hasta el gancho y una franja amarilla para verlos de lejos
    // el poste va a un lado del gancho: detrás queda el sitio donde se sube y se baja
    for(const[g,otro]of[[T.A,T.P[1]],[T.B,T.P[T.P.length-2]]]){const d=V(g.x-otro.x,0,g.z-otro.z).normalize(),px=g.x-d.z*.75,pz=g.z+d.x*.75,y0=g.y-TIRO.poste;
      tubo(metal,V(px,y0-.3,pz),V(px,g.y+.35,pz),.08,8);tubo(metal,V(px,g.y+.3,pz),V(g.x,g.y+.05,g.z),.05);
      cubo(amarillo,px,y0+1.4,pz,.2,.5,.2);cubo(amarillo,g.x,g.y+.08,g.z,.18,.2,.12);
      choques.push({x0:px-.12,x1:px+.12,z0:pz-.12,z1:pz+.12,y0,y1:g.y+.35,m:'metal'});}
  }
  const grupo=new THREE.Group();
  const pon=(geos,mat)=>{if(!geos.length)return;const m=new THREE.Mesh(mergeGeometries(geos),mat);m.castShadow=true;m.frustumCulled=false;m.userData.keep=1;grupo.add(m);};
  pon(cable,new THREE.MeshStandardMaterial({color:0x2b2b2b,roughness:.5,metalness:.6}));
  pon(metal,new THREE.MeshStandardMaterial({color:0x6e737a,roughness:.45,metalness:.7}));
  pon(amarillo,new THREE.MeshStandardMaterial({color:0xf2b21b,roughness:.6}));
  grupo.userData.keep=1;
  return{grupo,choques};
}
