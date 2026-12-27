// Torres de radio de la Batalla real: la segunda oportunidad.
// Se mantiene F junto a la consola y, al acabar, un rayo sube al cielo: vuelven en paracaídas los
// compañeros caídos y, si no hay ninguno, quien la activa se guarda un regreso para cuando le eliminen.
// El rayo se ve y se oye desde lejos (atrae a otras escuadras). Cada torre sirve una vez.
import {THREE,clamp,rand} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {AGUA} from './isla.js';

// activar: segundos con F; apagado: fase de la zona en la que se apagan todas; alto: desde dónde se cae al volver
export const TORRE={activar:6,apagado:5,alto:320,radio:2.4};
const ALTO=27,CONSOLA=3.1;

// sitios para las torres: en alto, en tierra llana, lejos de casas, pueblos y carreteras, y separadas entre sí
export function sitiosTorres(G,r,n,sep){
  const S=G.S,out=[],cerca=(x,z,d)=>G.carreteras.some(c=>c.P.some(([a,b])=>Math.abs(a-x)<d&&Math.abs(b-z)<d));
  for(let k=0;k<n;k++){
    let best=null,bs=-Infinity;
    for(let i=0;i<70;i++){
      const x=(r()-.5)*S*.82,z=(r()-.5)*S*.82,nota=r()*25;
      if(out.some(t=>Math.hypot(t.x-x,t.z-z)<sep))continue;
      const hs=[[0,0],[-3,-3],[3,-3],[-3,3],[3,3],[0,CONSOLA+.6]].map(([a,b])=>G.alto(x+a,z+b));
      const lo=Math.min(...hs),hi=Math.max(...hs);
      if(lo<AGUA+2||hi-lo>1.6)continue;
      if(G.pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R+40))continue;
      if(G.edificios.some(e=>Math.abs(e.x-x)<28&&Math.abs(e.z-z)<28))continue;
      if(cerca(x,z,16))continue;
      // mejor en lo alto: se ven desde más lejos
      if(hi+nota>bs){bs=hi+nota;best={x,z,y:lo};}
    }
    if(best)out.push({...best,i:out.length});
  }
  return out;
}

// la consola: a cuánto se está de ella
export const consola=t=>({x:t.x,z:t.z+CONSOLA});
export function junto(t,pos){const c=consola(t);return Math.hypot(pos.x-c.x,pos.z-c.z)<TORRE.radio&&Math.abs(pos.y-t.y)<2.2;}
// ¿se puede activar? (sin usar y antes de que se apaguen)
export const apagadas=zona=>!!zona&&zona.fase>=TORRE.apagado;
export const activa=(t,zona)=>!t.usada&&!apagadas(zona);

// ---------- modelo: mástil de celosía rojo y blanco, antenas, baliza y consola ----------
function barra(L,a,b,t,col){
  const d=new THREE.Vector3().subVectors(b,a),len=d.length();
  const g=new THREE.BoxGeometry(t,len,t);g.deleteAttribute('uv');
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a,b).multiplyScalar(.5),q,new THREE.Vector3(1,1,1)));
  L(col).push(g);
}
function caja(L,x,y,z,w,h,d,col){const g=new THREE.BoxGeometry(w,h,d);g.deleteAttribute('uv');g.translate(x,y,z);L(col).push(g);}
export function torreModelo(base){
  const grupo=new THREE.Group(),lotes=new Map(),L=c=>{if(!lotes.has(c))lotes.set(c,[]);return lotes.get(c);};
  const ROJO=0xc23b2a,BLANCO=0xe6e1d6,GRIS=0x7d7f7a,OSCURO=0x2e3740,V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // losa: se hunde en el suelo para no quedar colgando en pendiente
  caja(L,0,-.6,0,6,1.6,6,GRIS);caja(L,0,.2,CONSOLA-.2,2.2,.4,2.4,GRIS);
  const ancho=y=>1.75-1.4*y/ALTO,tramos=8;
  for(let s=0;s<tramos;s++){
    const y0=.2+s*(ALTO-.2)/tramos,y1=.2+(s+1)*(ALTO-.2)/tramos,a=ancho(y0),b=ancho(y1),col=s%2?BLANCO:ROJO;
    const P0=[V(-a,y0,-a),V(a,y0,-a),V(a,y0,a),V(-a,y0,a)],P1=[V(-b,y1,-b),V(b,y1,-b),V(b,y1,b),V(-b,y1,b)];
    for(let i=0;i<4;i++){
      barra(L,P0[i],P1[i],.2,col);
      barra(L,P1[i],P1[(i+1)%4],.1,col);
      barra(L,P0[i],P1[(i+1)%4],.07,GRIS);barra(L,P0[(i+1)%4],P1[i],.07,GRIS);
    }
  }
  // remate: plataforma, mástil, antenas de panel y parabólicas
  caja(L,0,ALTO+.1,0,1.4,.2,1.4,OSCURO);
  barra(L,V(0,ALTO,0),V(0,ALTO+8,0),.16,BLANCO);barra(L,V(0,ALTO+3,0),V(0,ALTO+6,0),.28,ROJO);
  for(const[x,z]of[[.5,0],[-.5,0],[0,.5],[0,-.5]])caja(L,x*1.1,ALTO-2.2,z*1.1,x?.12:.5,1.8,z?.12:.5,BLANCO);
  for(const[y,ry]of[[ALTO*.62,.5],[ALTO*.78,2.4]]){
    const g=new THREE.CylinderGeometry(.9,.9,.25,20);g.deleteAttribute('uv');g.rotateX(Math.PI/2);
    g.applyMatrix4(new THREE.Matrix4().makeRotationY(ry));const d=ancho(y)+.3;g.translate(Math.sin(ry)*d,y,Math.cos(ry)*d);L(BLANCO).push(g);
  }
  // consola con su tejadillo y un generador al lado
  caja(L,0,.4+.65,CONSOLA,1.1,1.3,.55,OSCURO);caja(L,0,.4+2.6,CONSOLA+.1,1.6,.08,1.1,GRIS);
  barra(L,V(-.7,.4,CONSOLA-.35),V(-.7,3,CONSOLA-.35),.07,GRIS);barra(L,V(.7,.4,CONSOLA-.35),V(.7,3,CONSOLA-.35),.07,GRIS);
  caja(L,1.9,.2+.5,CONSOLA-.6,1.4,1,.9,0x5d6b46);caja(L,1.9,1.25,CONSOLA-.6,.18,.25,.18,OSCURO);
  for(const[col,geos]of lotes){
    const m=new THREE.Mesh(mergeGeometries(geos),new THREE.MeshStandardMaterial({color:col,roughness:.75,metalness:col===GRIS?.4:.15}));
    m.castShadow=true;m.receiveShadow=true;grupo.add(m);
  }
  // pantalla de la consola y baliza: cambian de color al usarla
  const pantalla=new THREE.Mesh(new THREE.PlaneGeometry(.8,.5),new THREE.MeshBasicMaterial({color:0x5fe3ff,toneMapped:false}));
  pantalla.position.set(0,.4+1.02,CONSOLA+.3);pantalla.rotation.x=-.35;grupo.add(pantalla);
  const baliza=new THREE.Mesh(new THREE.SphereGeometry(.35,12,8),new THREE.MeshBasicMaterial({color:0xff3b2a,toneMapped:false}));
  baliza.position.y=ALTO+8.3;grupo.add(baliza);
  grupo.position.set(base.x,base.y,base.z);
  grupo.traverse(o=>{o.userData.keep=1;});
  grupo.userData={pantalla,baliza};
  return grupo;
}
// cajas de choque: losa, celosía y consola
export function cajasTorre(t){
  const{x,y,z}=t;
  return[
    {x0:x-3,x1:x+3,z0:z-3,z1:z+3,y0:y-1.4,y1:y+.2,m:'piedra'},
    {x0:x-1.8,x1:x+1.8,z0:z-1.8,z1:z+1.8,y0:y+.2,y1:y+ALTO,m:'metal'},
    {x0:x-.55,x1:x+.55,z0:z+CONSOLA-.28,z1:z+CONSOLA+.28,y0:y+.4,y1:y+1.7,m:'metal'}
  ];
}
// pinta la torre: la baliza parpadea si está disponible; la pantalla se apaga al usarla
export function pintaTorre(t,disponible,tiempo){
  const{pantalla,baliza}=t.m.userData;
  pantalla.material.color.setHex(disponible?(t.cargando?0xffffff:0x5fe3ff):0x3a4048);
  baliza.material.color.setHex(disponible?0xff3b2a:0x3a2a28);
  baliza.visible=!disponible||Math.sin(tiempo*3.2+t.i)>-.2;
}

// ---------- el rayo: columna de luz y descargas que bajan del cielo ----------
const DURA=10;
export function rayo(escena,t){
  const top=t.y+ALTO+8,alto=1400;
  const nucleo=new THREE.Mesh(new THREE.CylinderGeometry(.9,1.4,alto,16,1,true),new THREE.MeshBasicMaterial({color:0xd8f4ff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));
  const halo=new THREE.Mesh(new THREE.CylinderGeometry(4,7,alto,20,1,true),new THREE.MeshBasicMaterial({color:0x4fb6ff,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}));
  for(const m of[nucleo,halo]){m.position.set(t.x,top+alto/2,t.z);m.frustumCulled=false;m.renderOrder=6;escena.add(m);}
  const N=64,chispas=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(N*6),3)),new THREE.LineBasicMaterial({color:0xeaf8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  chispas.frustumCulled=false;escena.add(chispas);
  return{t:0,top,nucleo,halo,chispas,cambio:0};
}
// devuelve false cuando ya ha terminado (y lo quita de la escena)
export function pasaRayo(R,t,dt){
  R.t+=dt;const k=R.t<.25?R.t/.25:R.t>DURA-3?clamp((DURA-R.t)/3,0,1):1,parpadeo=.75+Math.random()*.25;
  R.nucleo.material.opacity=.9*k*parpadeo;R.halo.material.opacity=.22*k;R.nucleo.scale.x=R.nucleo.scale.z=1+Math.sin(R.t*14)*.15;
  // descargas: zigzag del cielo a la punta de la torre, rehechas a saltos
  if((R.cambio-=dt)<=0){
    R.cambio=rand(.05,.14);const a=R.chispas.geometry.attributes.position,P=a.array;let i=0,x=t.x,y=R.top+220,z=t.z;
    const seg=(x2,y2,z2)=>{if(i+6>P.length)return;P[i++]=x;P[i++]=y;P[i++]=z;P[i++]=x2;P[i++]=y2;P[i++]=z2;x=x2;y=y2;z=z2;};
    while(y>R.top+1&&i<P.length-6){const ny=Math.max(R.top,y-rand(10,26)),f=(ny-R.top)/220;seg(t.x+rand(-12,12)*f,ny,t.z+rand(-12,12)*f);}
    // una rama suelta
    const bx=x,by=R.top+rand(40,140),bz=z;x=t.x;y=by;z=t.z;for(let n=0;n<5;n++)seg(x+rand(-8,8)+(x-bx)*.1,y-rand(4,12),z+rand(-8,8));
    while(i<P.length)P[i++]=0;a.needsUpdate=true;
    R.chispas.visible=k>.2&&Math.random()<.85;
  }
  R.chispas.material.opacity=k;
  if(R.t>=DURA){for(const m of[R.nucleo,R.halo,R.chispas]){m.removeFromParent();m.geometry.dispose();m.material.dispose();}return false;}
  return true;
}
