// Coberturas que se rompen en la Batalla real, repartidas por pueblos y bases:
// - Pilas de cajas de madera y barricadas de tablones: aguantan unos cuantos tiros y se rompen.
// - Muros de sacos terreros: las balas casi no les hacen nada; los explosivos, sí.
// Las balas pasan la madera (con menos daño), así que no son un escondite eterno.
// Salen igual en los dos ordenadores; quien la rompe se lo cuenta al otro (brred.js).
import {THREE,clamp,rand} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {AGUA} from './isla.js';

// w ancho, d fondo, h alto, hp aguante, bala: cuánto les hace una bala (los sacos casi nada)
export const COB={
  cajas:{w:2.3,d:1.1,h:1.15,hp:260,bala:1,m:'madera'},
  tablas:{w:3,d:.4,h:1.25,hp:150,bala:1,m:'madera'},
  sacos:{w:2.8,d:.8,h:1.05,hp:420,bala:.08,m:'piedra'},
  // el escudo desplegable (brraros.js): no sale en el mapa, lo planta un jugador
  escudo:{w:3.2,d:.3,h:2.2,hp:600,bala:1,m:'metal'}
};

// ---------- dónde van: suelo llano y libre en pueblos y bases, fuera de carreteras ----------
export function generaCoberturas(w,G,r){
  const out=[],seg=(x,z,[[ax,az],[bx,bz]])=>{const dx=bx-ax,dz=bz-az,k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(ax+dx*k-x,az+dz*k-z);};
  const enCalle=(x,z)=>(G.carreteras||[]).some(c=>c.P.some(([a,b])=>Math.abs(a-x)<7&&Math.abs(b-z)<7))||(G.calles||[]).some(c=>seg(x,z,c)<5);
  for(const p of G.pueblos){
    const n=p.mil?14:clamp(Math.round(p.R/9),4,10);
    for(let k=0,hechas=0;k<n*8&&hechas<n;k++){
      const a=r()*Math.PI*2,d=Math.sqrt(r())*p.R*.95,x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=w.h(x,z);
      const tipo=p.mil?(r()<.6?'sacos':'cajas'):(r()<.5?'cajas':r()<.6?'tablas':'sacos'),T=COB[tipo],giro=r()<.5?0:1;
      const[a2,b2]=giro?[T.d,T.w]:[T.w,T.d];
      if(y<AGUA+.5||enCalle(x,z))continue;
      if(Math.abs(w.suelo(x,y+6,z)-y)>.06||!w.free(x,y+.05,z,Math.max(a2,b2)/2+1.2,2.4))continue;
      if([[a2/2,b2/2],[-a2/2,b2/2],[a2/2,-b2/2],[-a2/2,-b2/2]].some(([u,v])=>Math.abs(w.h(x+u,z+v)-y)>.35))continue;
      if(out.some(c=>Math.hypot(c.x-x,c.z-z)<6))continue;
      out.push({i:out.length,tipo,x,y,z,giro,hp:T.hp,rota:false,sem:r()});hechas++;
    }
  }
  return out;
}
export function cajaChoque(c){const T=COB[c.tipo],[a,b]=c.giro?[T.d,T.w]:[T.w,T.d];return{x0:c.x-a/2,x1:c.x+a/2,z0:c.z-b/2,z1:c.z+b/2,y0:c.y-.3,y1:c.y+T.h,m:T.m};}

// ---------- modelos: una geometría por tipo, compartida ----------
const GEO={},MAT={};
function lote(fn,redondo){const L={};const B=(k,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>{const g=redondo?new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*.42):new THREE.BoxGeometry(w,h,d);g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);(L[k]||(L[k]=[])).push(g);};fn(B);const o={};for(const k in L)o[k]=mergeGeometries(L[k]);return o;}
function geos(tipo){if(GEO[tipo])return GEO[tipo];
  if(tipo==='cajas')GEO[tipo]=lote(B=>{// dos cajas grandes con listones y una pequeña encima
    for(const s of[-1,1]){const x=s*.58;B('a',x,.55,0,1.1,1.1,1.1);for(const[u,v]of[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]])B('b',x+u,.55,v,.08,1.12,.08);
      for(const z of[-.56,.56]){B('b',x,.08,z,1.12,.1,.03);B('b',x,1.02,z,1.12,.1,.03);B('b',x,.55,z,1.1,.08,.03,0,0,Math.PI/4.6*s);}}
    B('a',-.45,1.42,.05,.75,.6,.75,0,.3);});
  else if(tipo==='tablas')GEO[tipo]=lote(B=>{// tablones clavados a tres postes
    for(const x of[-1.35,0,1.35])B('b',x,.62,-.08,.12,1.3,.12);
    for(let i=0;i<5;i++)B('a',0,.16+i*.24,.06,3,.2,.05,0,0,(i%2?1:-1)*.02);
    B('a',0,.62,.1,2.6,.16,.04,0,0,.38);});
  else GEO[tipo]=lote(B=>{// sacos terreros en tres hiladas, al tresbolillo
    for(let f=0;f<3;f++){const n=f===2?4:5,o=f%2?.28:0;for(let i=0;i<n;i++)B(i%2?'a':'b',-1.12+o+i*.56,.17+f*.34,0,.54,.32,.78,0,(i*7%5-2)*.03,0);}},true);
  return GEO[tipo];}
const COL={cajas:{a:'#9a7346',b:'#5d4128'},tablas:{a:'#8b6a45',b:'#4d3a28'},sacos:{a:'#a39a74',b:'#8e8663'}};
export function coberturaModelo(c){const g=new THREE.Group(),G=geos(c.tipo);
  for(const k in G){const id=c.tipo+k,m=MAT[id]||(MAT[id]=new THREE.MeshStandardMaterial({color:COL[c.tipo][k],roughness:.9}));const me=new THREE.Mesh(G[k],m);me.castShadow=true;me.receiveShadow=true;g.add(me);}
  g.position.set(c.x,c.y,c.z);g.rotation.y=c.giro?Math.PI/2:0;g.traverse(o=>{o.userData.keep=1;});return g;}

// ---------- daño: devuelve true si se acaba de romper ----------
export function golpea(c,q,explosion){if(c.rota)return false;c.hp-=q*(explosion?1:COB[c.tipo].bala);return c.hp<=0;}
// trozos al romperse
export function astillas(g,c){const T=COB[c.tipo],cols=c.tipo==='escudo'?['#8fd0ff','#ffffff','#4f9dff']:c.tipo==='sacos'?['#a39a74','#c2b48a','#7a6f50']:['#9a7346','#5d4128','#c79a62'];
  for(let k=0;k<(c.tipo==='sacos'?18:26);k++)g.fx.trozo(1,[c.x+rand(-T.w/2,T.w/2)*(c.giro?.3:1),c.y+rand(.2,T.h),c.z+rand(-T.w/2,T.w/2)*(c.giro?1:.3)],[rand(-3,3),rand(1.5,5),rand(-3,3)],rand(.06,.2),rand(1,1.8),cols[k%3],c.y);
  for(let k=0;k<6;k++)g.fx.smoke.add(c.x+rand(-1,1),c.y+rand(.3,1),c.z+rand(-1,1),rand(-.4,.4),rand(.3,1),rand(-.4,.4),.55,.5,.45,.5,1.4,1.2,0,.6);}
