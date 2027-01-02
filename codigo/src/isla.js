import {inicioCasa,finCasa,escombros} from './derrumbe.js';
import {arbol,pradera,sueloNatural} from './naturaleza.js';
import {preparaVidrios,montaVidrios,preparaPuertas,montaPuertas} from './aberturas.js';
// Isla Ceniza: el mapa de Batalla real. Se genera entero a partir de una semilla, igual en los dos ordenadores.
// isla() calcula los datos (alturas, pueblos, carreteras, rio, puentes, edificios, botin, vehiculos, arboles) sin dibujar nada;
// Isla (la clase) los convierte en el mundo jugable: terreno por alturas, edificios por zonas y colisiones en una rejilla dispersa.
import {THREE,clamp,lerp,rng} from './util.js';
import {World,STEP,olasTex} from './world.js';
import {pbr,tileOf} from './textures.js';
import {sombraPersonajes} from './sombras.js';
import {paredes} from './desgaste.js';
import {montaAmbiente} from './ambiente-br.js';
import {casaKit,CASAS_KIT,GEO as GEO_KIT} from './casas-kit.js';
import {mueble,pisoCasa,pisoBloque,barracon as barraconM,cabana as cabanaM,tiendaGasolinera,aulaEscuela,centralElectrica,celda,superMercado,estacion,almacen,salaRadar,estacionMas} from './casas-muebles.js';
import {NAT,ARBOLES,PINOS,rocaForma,azar} from './naturaleza-modelos.js';
import {paisaje,chocaPaisaje,montaPaisaje,pintaCampos,mascaraCampos,SURCOS} from './paisaje-br.js';

// lado del mapa en metros segun la opcion elegida (8 km como el original, 4 km para partidas rapidas)
export const TAM={8:8192,4:4096,2:2048};
// muestras de altura por lado (N+1 con los bordes)
const N=1024;
export const AGUA=0;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};

// ---------- ruido de gradiente con semilla ----------
function ruido(seed){
  const r=rng(seed),p=new Uint8Array(512),q=[...Array(256).keys()];
  for(let i=255;i>0;i--){const j=r()*(i+1)|0;[q[i],q[j]]=[q[j],q[i]];}
  for(let i=0;i<512;i++)p[i]=q[i&255];
  const gr=(h,x,y)=>{switch(h&7){case 0:return x+y;case 1:return x-y;case 2:return-x+y;case 3:return-x-y;case 4:return x;case 5:return-x;case 6:return y;default:return-y;}};
  const f=t=>t*t*t*(t*(t*6-15)+10);
  const n=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y),xf=x-X,yf=y-Y,xi=X&255,yi=Y&255,u=f(xf),v=f(yf);
    const a=p[p[xi]+yi],b=p[p[xi+1]+yi],c=p[p[xi]+yi+1],d=p[p[xi+1]+yi+1];
    return lerp(lerp(gr(a,xf,yf),gr(b,xf-1,yf),u),lerp(gr(c,xf,yf-1),gr(d,xf-1,yf-1),u),v)*.72;};
  // suma de octavas, aprox. entre -1 y 1
  n.fbm=(x,y,o=4)=>{let s=0,a=1,t=0;for(let i=0;i<o;i++){s+=n(x,y)*a;t+=a;a*=.5;x*=2.03;y*=2.03;}return s/t;};
  return n;
}

// nombres propios de los pueblos (inventados)
const NOMBRES=['Puerto Salitre','Villafría','Los Almendros','La Cantera','Molinos','Pozo Negro','San Telmo','Las Lomas','Robledal','Aguasal','Peñaclara','Valdecaña','El Arenal','Fuentevieja','Altozano','Campollano','Monteluz','Riberas'];

// distancia de un punto a una polilinea [[x,z],...]
function aLinea(L,x,z){let b=Infinity,bi=0,bt=0;for(let i=0;i<L.length-1;i++){const[a0,a1]=L[i],[b0,b1]=L[i+1],dx=b0-a0,dz=b1-a1,l=dx*dx+dz*dz||1,t=clamp(((x-a0)*dx+(z-a1)*dz)/l,0,1),px=a0+dx*t,pz=a1+dz*t,d=Math.hypot(x-px,z-pz);if(d<b){b=d;bi=i;bt=t;}}return{d:b,i:bi,t:bt};}
// cruce de dos segmentos (devuelve el punto o null)
function cruce(a,b,c,d){const r=[b[0]-a[0],b[1]-a[1]],s=[d[0]-c[0],d[1]-c[1]],k=r[0]*s[1]-r[1]*s[0];if(Math.abs(k)<1e-9)return null;const t=((c[0]-a[0])*s[1]-(c[1]-a[1])*s[0])/k,u=((c[0]-a[0])*r[1]-(c[1]-a[1])*r[0])/k;return t>=0&&t<=1&&u>=0&&u<=1?[a[0]+r[0]*t,a[1]+r[1]*t]:null;}

// ---------- datos de la isla ----------
function muestreo(H,half,res){
  const I=(i,j)=>j*(N+1)+i;
  return (x,z)=>{const fx=clamp((x+half)/res,0,N-1e-4),fz=clamp((z+half)/res,0,N-1e-4),i=fx|0,j=fz|0,u=fx-i,v=fz-j,a=H[I(i,j)],b=H[I(i+1,j)],c=H[I(i,j+1)],d=H[I(i+1,j+1)];return u+v<1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);};
}

// Solo una plantilla. Cada partida modifica alturas, edificios y árboles propios.
let plantilla;
export function preparaIsla(seed,km=8){
  if(plantilla?.seed!==seed||plantilla?.km!==km){
    const {alto,...datos}=isla(seed,km);
    plantilla=datos;
  }
  const G=structuredClone(plantilla);
  G.alto=muestreo(G.H,G.half,G.res);
  return G;
}

export function isla(seed,km=8){
  const S=TAM[km]||TAM[8],half=S/2,res=S/N,sc=S/8192,R=rng(seed),nz=ruido(seed),nz2=ruido(seed+17);
  const H=new Float32Array((N+1)*(N+1)),I=(i,j)=>j*(N+1)+i;
  // altura sin retocar: la costa se deforma con ruido, colinas suaves y alguna sierra
  const cruda=(x,z)=>{const u=x/half,v=z/half,r=Math.hypot(u,v),costa=.8+nz.fbm(u*1.6+7,v*1.6+3,4)*.2,tierra=ss(costa+.05,costa-.12,r);
    const col=nz.fbm(x/(900*sc**.5),z/(900*sc**.5),5)*.5+.5,sie=Math.max(0,nz2.fbm(x/(1500*sc**.5)+40,z/(1500*sc**.5),4)+.05)*1.6;
    return tierra*(2.5+col*30+sie*sie*85)+(1-tierra)*-22;};
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)H[I(i,j)]=cruda(-half+i*res,-half+j*res);
  const alto=muestreo(H,half,res);
  const tocar=(x0,z0,x1,z1,f)=>{const i0=clamp(Math.floor((x0+half)/res),0,N),i1=clamp(Math.ceil((x1+half)/res),0,N),j0=clamp(Math.floor((z0+half)/res),0,N),j1=clamp(Math.ceil((z1+half)/res),0,N);for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const k=I(i,j);H[k]=f(-half+i*res,-half+j*res,H[k]);}};

  // ---------- rio: cruza la isla de norte a sur haciendo curvas ----------
  const rio=[];{const x0=(R()-.5)*S*.3,f=R()*6;for(let k=0;k<=40;k++){const t=k/40;rio.push([x0+Math.sin(t*5.2+f)*S*.07+nz.fbm(t*3,9,2)*S*.08,lerp(-half*1.05,half*1.05,t)]);}}
  const anchoRio=Math.max(28,46*sc);
  // retoca las muestras a menos de 'r' de una polilinea: f(altura, distancia, i, t) con el tramo mas cercano
  const D=new Float32Array((N+1)*(N+1)).fill(Infinity),Q=new Int32Array(D.length),Qt=new Float32Array(D.length);
  const porLinea=(P,r,f)=>{const tocadas=[];for(let s=0;s<P.length-1;s++){const[a0,a1]=P[s],[b0,b1]=P[s+1],dx=b0-a0,dz=b1-a1,l=dx*dx+dz*dz||1;
      const i0=clamp(Math.floor((Math.min(a0,b0)-r+half)/res),0,N),i1=clamp(Math.ceil((Math.max(a0,b0)+r+half)/res),0,N),j0=clamp(Math.floor((Math.min(a1,b1)-r+half)/res),0,N),j1=clamp(Math.ceil((Math.max(a1,b1)+r+half)/res),0,N);
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=-half+i*res,z=-half+j*res,t=clamp(((x-a0)*dx+(z-a1)*dz)/l,0,1),d=Math.hypot(x-a0-dx*t,z-a1-dz*t);if(d>r)continue;const k=I(i,j);if(D[k]===Infinity)tocadas.push(k);if(d<D[k]){D[k]=d;Q[k]=s;Qt[k]=t;}}}
    for(const k of tocadas){H[k]=f(H[k],D[k],Q[k],Qt[k],-half+(k%(N+1))*res,-half+Math.floor(k/(N+1))*res);D[k]=Infinity;}};
  porLinea(rio,anchoRio*2.6,(h,d)=>lerp(h,Math.min(h,-4.5),ss(anchoRio*2.6,anchoRio*.55,d)));
  const tierra=(x,z)=>alto(x,z)>2.2;
  const lejosRio=(x,z,m)=>aLinea(rio,x,z).d>m;

  // ---------- pueblos ----------
  const nT=(km===2?5:km===4?9:18),pueblos=[];const sep=(km===2?430:km===4?620:880);
  const llano=(x,z,r)=>{let lo=1e9,hi=-1e9;for(let a=0;a<8;a++){const h=alto(x+Math.cos(a)*r,z+Math.sin(a)*r);lo=Math.min(lo,h);hi=Math.max(hi,h);}return hi-lo;};
  // la base militar va primero: en un extremo, lejos del centro
  for(let tries=0;tries<4000&&pueblos.length<nT;tries++){const mil=!pueblos.length,x=(R()-.5)*S*(mil?.8:.74),z=(R()-.5)*S*(mil?.8:.74);
    if(mil&&Math.hypot(x,z)<S*.25)continue;
    const Rr=(mil?170:lerp(105,180,R()))*(km===2?.75:1);if(!tierra(x,z)||alto(x,z)<5||!lejosRio(x,z,Rr+90))continue;
    let ok=true;for(let a=0;a<12&&ok;a++)if(!tierra(x+Math.cos(a)*Rr*1.25,z+Math.sin(a)*Rr*1.25))ok=false;if(!ok)continue;
    if(llano(x,z,Rr)>32-tries/400)continue;if(pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<sep))continue;
    pueblos.push({x,z,R:Rr,y:0,mil,n:mil?'Base Ámbar':'',tier:mil?3:1});}
  const L=NOMBRES.slice();for(let i=L.length;i-->1;){const j=R()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]];}
  let k0=0;for(const p of pueblos)if(!p.mil){p.n=L[k0++%L.length];}
  // dos pueblos especiales con mejor botin: la escuela y la central
  pueblos.filter(p=>!p.mil).slice(0,2).forEach((p,i)=>{p.esp=i?'central':'escuela';p.tier=2;p.n=i?'Central de '+p.n:'Escuela de '+p.n;});

  const distritos=pueblos.filter(p=>!p.mil&&!p.esp);
  for(const [i,tipo] of ['terminal','radar'].entries()){
    const p=distritos[i];
    if(p){p.esp=tipo;p.n=tipo==='terminal'?'Terminal Cobre':'Radar Boreal';p.tier=2;}
  }

  // ---------- carreteras: arbol minimo entre pueblos y algun atajo ----------
  const sobreTierra=(a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/40);for(let i=1;i<n;i++){const t=i/n;if(alto(lerp(a.x,b.x,t),lerp(a.z,b.z,t))<1.2&&lejosRio(lerp(a.x,b.x,t),lerp(a.z,b.z,t),anchoRio*1.1))return false;}return true;};
  const aristas=[];for(let i=0;i<pueblos.length;i++)for(let j=i+1;j<pueblos.length;j++){const a=pueblos[i],b=pueblos[j],d=Math.hypot(a.x-b.x,a.z-b.z);if(d<S*.55&&sobreTierra(a,b))aristas.push([d,i,j]);}
  aristas.sort((a,b)=>a[0]-b[0]);const grupo=pueblos.map((_,i)=>i),raiz=i=>grupo[i]===i?i:(grupo[i]=raiz(grupo[i]));const usa=[];
  for(const[d,i,j]of aristas){const a=raiz(i),b=raiz(j);if(a!==b){grupo[a]=b;usa.push([i,j]);}else if(R()<.26&&d<S*.28)usa.push([i,j]);}
  const carreteras=usa.map(([i,j])=>{const a=pueblos[i],b=pueblos[j],d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(2,Math.ceil(d/16)),ox=-(b.z-a.z)/d,oz=(b.x-a.x)/d,cu=(R()-.5)*d*.22,P=[];
    // una curva amplia y una ondulacion suave por carretera (antes cada punto llevaba su propio azar y salia en zigzag).
    // Se siguen sacando los mismos numeros al azar para que el resto de la isla no cambie
    const az=[];for(let k=0;k<=n;k++)az.push(R()-.5);const on=az[0]*d*.03,fa=az[1%az.length]*6;
    for(let k=0;k<=n;k++){const t=k/n,w=Math.sin(t*Math.PI)*cu+Math.sin(t*Math.PI*3+fa)*Math.sin(t*Math.PI)*on;P.push([lerp(a.x,b.x,t)+ox*w,lerp(a.z,b.z,t)+oz*w]);}return{P,a:i,b:j};});
  // Pasos transversales con aproximaciones rectas y enlace a cada orilla.
  let nuevos=0;
  for(const i of [14,25,19,11,28,16,22,12,26,18,24]){
    if(nuevos>=((km===2?1:km===4?2:3)))break;
    const x=(rio[i][0]+rio[i+1][0])/2,z=(rio[i][1]+rio[i+1][1])/2;
    if(carreteras.some(c=>aLinea(c.P,x,z).d<anchoRio*4))continue;
    const accesos=[-1,1].map(s=>({x:x+s*anchoRio*4,z}));
    const extremos=accesos.map((a,j)=>pueblos.filter(p=>(p.x-x)*(j?1:-1)>anchoRio*3&&tierra(a.x,z)&&sobreTierra(a,p))
      .sort((p,q)=>Math.hypot(p.x-a.x,p.z-z)-Math.hypot(q.x-a.x,q.z-z))[0]);
    if(!extremos.every(Boolean))continue;
    const P=[],ruta=[extremos[0],...accesos,extremos[1]];
    for(let j=1;j<ruta.length;j++){
      const a=ruta[j-1],b=ruta[j],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/12);
      for(let k=0;k<n;k++)P.push([lerp(a.x,b.x,k/n),lerp(a.z,b.z,k/n)]);
    }
    P.push([extremos[1].x,extremos[1].z]);
    carreteras.push({P,a:pueblos.indexOf(extremos[0]),b:pueblos.indexOf(extremos[1])});nuevos++;
  }
  // puentes donde una carretera cruza el rio
  const puentes=[];for(const c of carreteras)for(let k=0;k<c.P.length-1;k++)for(let q=0;q<rio.length-1;q++){const x=cruce(c.P[k],c.P[k+1],rio[q],rio[q+1]);if(!x||puentes.some(b=>Math.hypot(b.x-x[0],b.z-x[1])<10))continue;
    const dx=c.P[k+1][0]-c.P[k][0],dz=c.P[k+1][1]-c.P[k][1],eje=Math.abs(dx)>Math.abs(dz)?'x':'z',L2=anchoRio*2.9;
    const y=Math.max(3.2,alto(x[0]+(eje==='x'?L2:0),x[1]+(eje==='z'?L2:0)),alto(x[0]-(eje==='x'?L2:0),x[1]-(eje==='z'?L2:0)));puentes.push({x:x[0],z:x[1],eje,L:L2*2,y,c});}
  // Cubrir los huecos entre cruces incluso donde no hay dos pueblos enfrentados.
  const largo=anchoRio*2.9;
  for(let z=-half+160;z<half-160;z+=80){
    const i=rio.findIndex(p=>p[1]>=z),[u,v]=rio[i-1],[a,b]=rio[i];
    const x=lerp(u,a,(z-v)/(b-v));
    if(puentes.some(p=>Math.abs(p.z-z)<(p.eje==='x'?350:p.L/2+45)))continue;
    const extremos=[-1,1].map(s=>x+s*largo);
    if(!extremos.every(X=>tierra(X,z)&&tierra(X+Math.sign(X-x)*60,z)))continue;
    if(pueblos.some(p=>Math.hypot(Math.max(0,Math.abs(p.x-x)-largo-60),p.z-z)<p.R+24))continue;
    const P=[],n=Math.ceil((largo+64)/10);
    for(let k=-n;k<=n;k++)P.push([x+k*(largo+64)/n,z]);
    const c={P};carreteras.push(c);
    const y=Math.max(3.2,...extremos.map(X=>alto(X,z)));
    puentes.push({x,z,eje:'x',L:largo*2,y,c});
  }
  const enPaso=(x,z,r)=>puentes.some(b=>{
    const dx=Math.abs(b.x-x),dz=Math.abs(b.z-z);
    return b.eje==='x'?dx<b.L/2+64&&dz<r:dz<b.L/2+64&&dx<r;
  });
  // perfil suave: la carretera sigue el terreno pero sin baches
  for(const c of carreteras){const Y=c.P.map(([x,z])=>Math.max(alto(x,z),1.6));const Y2=Y.map((_,k)=>{let s=0,n=0;for(let q=-6;q<=6;q++){const y=Y[clamp(k+q,0,Y.length-1)];s+=y;n++;}return s/n;});c.Y=Y2;}
  // aplanar carreteras
  for(const c of carreteras)porLinea(c.P,14,(h,d,i,t,x,z)=>{if(h<0&&!lejosRio(x,z,anchoRio*1.4))return h;return lerp(h,lerp(c.Y[i],c.Y[i+1],t),ss(14,5.5,d));});
  // pueblos llanos
  for(const p of pueblos){p.y=Math.max(4,alto(p.x,p.z));const r=p.R*1.25;tocar(p.x-r*1.25,p.z-r*1.25,p.x+r*1.25,p.z+r*1.25,(x,z,h)=>{const d=Math.hypot(x-p.x,z-p.z);return lerp(h,p.y,ss(r*1.22,r*.86,d));});}
  // accesos a los puentes al nivel del tablero
  for(const b of puentes){const r=b.L/2+40;tocar(b.x-r,b.z-r,b.x+r,b.z+r,(x,z,h)=>{const a=b.eje==='x'?Math.abs(x-b.x):Math.abs(z-b.z),l=b.eje==='x'?Math.abs(z-b.z):Math.abs(x-b.x);if(l>14+res||a<b.L/2-anchoRio*1.4)return h;const k=ss(14+res,6+res,l)*ss(b.L/2+40,b.L/2+res*1.5,a);return lerp(h,b.y,k);});}

  // ---------- edificios ----------
  const edif=[],ocupado=[];const libre=(x,z,r)=>!ocupado.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+r);
  const pon=(tipo,x,z,r,p,extra={})=>{edif.push({tipo,x,z,r,y:p?p.y:alto(x,z),pueblo:p?pueblos.indexOf(p):-1,tier:p?p.tier:1,...extra});};
  const calles=[];
  for(const p of pueblos){const paso=36,nb=Math.ceil(p.R/paso);
    if(p.mil){// base: hangares, barracones y torres dentro de un muro
      const W2=p.R*.82;p.muro=W2;
      for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const x=p.x+a*paso*1.2,z=p.z+b*paso*1.2;if(Math.abs(a)===2&&Math.abs(b)===2){pon('torre',x,z,0,p);continue;}const q=R();pon(q<.35?'hangar':q<.7?'barracon':q<.85?'nave':'bloque',x,z,(b<0?2:0),p);}
      ocupado.push([p.x,p.z,p.R*1.1]);continue;}
    for(let a=-nb;a<=nb;a++)for(let b=-nb;b<=nb;b++){const cx=p.x+a*paso,cz=p.z+b*paso;if(Math.hypot(a*paso,b*paso)>p.R)continue;if(R()<.24&&(a||b))continue;
      const q=R(),esp=p.esp&&!a&&!b;
      if(esp)pon(p.esp,cx,cz,0,p,{tier:p.esp==='terminal'||p.esp==='radar'?3:p.tier});
      else if(Math.abs(a)<=1&&Math.abs(b)<=1&&p.esp==='terminal')pon(a&&b?'hangar':'terminal',cx,cz,b<0?2:0,p);
      else if(Math.abs(a)<=1&&Math.abs(b)<=1&&p.esp==='radar')pon(a&&b?'torre':'barracon',cx,cz,b<0?2:0,p);
      else if(q<.42){pon('casa',cx,cz-7,2,p);pon(R()<.5?'casa':'casagrande',cx,cz+7,0,p);}
      else if(q<.58)pon('casagrande',cx,cz,R()<.5?0:2,p);
      else if(q<.68)pon('nave',cx,cz,R()<.5?0:2,p);
      else if(q<.84){for(const[sx,sz,r]of[[-6.5,-6.5,2],[6.5,-6.5,2],[-6.5,6.5,0],[6.5,6.5,0]])if(R()<.85)pon('cabana',cx+sx,cz+sz,r,p);}
      else pon('bloque',cx,cz,R()<.5?0:2,p);}
    for(let a=-nb;a<=nb+1;a++){const o=(a-.5)*paso,Rc=p.R+12;if(Math.abs(o)>=Rc)continue;const hc=Math.sqrt(Rc*Rc-o*o);calles.push([[p.x+o,p.z-hc],[p.x+o,p.z+hc]]);calles.push([[p.x-hc,p.z+o],[p.x+hc,p.z+o]]);}
    ocupado.push([p.x,p.z,p.R*1.15]);}
  // granjas y casas sueltas por el campo
  const nG=(km===2?12:km===4?34:95);for(let t=0;t<6000&&edif.filter(e=>e.pueblo<0).length<nG*2;t++){const x=(R()-.5)*S*.85,z=(R()-.5)*S*.85;if(!tierra(x,z)||alto(x,z)<4||!lejosRio(x,z,80)||enPaso(x,z,36)||!libre(x,z,60)||llano(x,z,18)>4)continue;
    const y=alto(x,z),r=28;tocar(x-r*1.6,z-r*1.6,x+r*1.6,z+r*1.6,(X,Z,h)=>lerp(h,y,ss(r*1.6,r,Math.hypot(X-x,Z-z))));
    // granja de 1 a 3 edificios: cada uno se separa segun su tamano real (una nave mide 18 x 12 m) para que nunca se monten
    const n=1+(R()*3|0),MED={casa:[10,8],cabana:[6,5],nave:[18,12]},hecho=[];
    for(let k=0;k<n;k++){const q=R(),t=q<.45?'casa':q<.75?'cabana':'nave',r=R()*4|0,[w,d]=r&1?[MED[t][1],MED[t][0]]:MED[t];let ox=0,oz=0;
      if(k===1){const a=hecho[0];ox=a.w/2+w/2+5;}if(k===2){const a=hecho[0];oz=Math.max(...hecho.map(h=>h.d))/2+d/2+5;ox=-(a.w-w)/2;}
      hecho.push({w,d});pon(t,x+ox,z+oz,r,null);}
    ocupado.push([x,z,52]);}
  // ---------- sitios sueltos: algo cada pocos cientos de metros ----------
  // Como en los battle royale de movil: entre pueblo y pueblo siempre hay algo a la vista. Junto a las carreteras, gasolineras,
  // moteles, controles y talleres; por el campo, caserios, campamentos, torres de vigia, almacenes y granjas. Son edificios
  // del juego (con botin, puertas y cristales), separados por su tamano real para que no se monten.
  const sitios=[],MEDS={casa:[10,8],casagrande:[12,10],cabana:[6,5],nave:[18,12],torre:[4,4],bloque:[14,10],barracon:[16,8],hangar:[24,16],surtidor:[11,7.5]};
  const radioDe=P=>Math.max(...P.map(([t,dx,dz])=>Math.hypot(dx,dz)+Math.hypot(...MEDS[t])/2))+6;
  const hueco=(x,z,r)=>tierra(x,z)&&alto(x,z)>=4&&lejosRio(x,z,r+60)&&!enPaso(x,z,r+20)&&libre(x,z,r+8)&&llano(x,z,r*.7)<6&&
    !pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R*1.15+r+90)&&!sitios.some(q=>Math.hypot(q.x-x,q.z-z)<((km===2?160:km===4?230:300)));
  // giro del grupo entero (0..3, de 90 en 90 grados): las piezas y su orientacion giran con el
  const ponSitio=(x,z,P,n,g)=>{const rad=radioDe(P),y=alto(x,z),gx=[1,0,-1,0][g],gz=[0,1,0,-1][g];
    tocar(x-rad*1.6,z-rad*1.6,x+rad*1.6,z+rad*1.6,(X,Z,h)=>lerp(h,y,ss(rad*1.6,rad,Math.hypot(X-x,Z-z))));
    for(const[t,dx,dz,r]of P)pon(t,x+dx*gx-dz*gz,z+dx*gz+dz*gx,(r+g)%4,null,{sitio:n});
    ocupado.push([x,z,rad+12]);sitios.push({x,z,n,r:rad});};
  const CARRETERA=[['Gasolinera',[['surtidor',0,0,0],['nave',0,13,0],['casa',16,10,1]]],['Motel',[['bloque',0,0,0],['cabana',13,6,1],['cabana',13,-6,1]]],
    ['Control',[['torre',0,0,0],['barracon',10,0,1]]],['Taller',[['nave',0,0,0],['cabana',-14,0,3]]]];
  const CAMPO=[['Caserío',[['casa',0,0,0],['casagrande',0,16,2],['nave',22,6,1]]],['Campamento',[['cabana',0,0,0],['cabana',9,0,0],['cabana',4.5,9,2],['torre',-9,8,0]]],
    ['Vigía',[['torre',0,0,0],['cabana',7,0,1]]],['Almacén',[['hangar',0,0,0],['barracon',0,16,0]]],['Granja',[['nave',0,0,0],['casa',0,14,2],['cabana',14,12,1]]]];
  {const paso=(km===2?260:km===4?330:420);
    for(const c of carreteras){let acc=paso*.5;for(let k=1;k<c.P.length;k++){const[x0,z0]=c.P[k-1],[x1,z1]=c.P[k],l=Math.hypot(x1-x0,z1-z0);acc+=l;if(acc<paso)continue;
      const T=CARRETERA[R()*CARRETERA.length|0],rad=radioDe(T[1]),s=R()<.5?1:-1,nx=-(z1-z0)/(l||1),nz=(x1-x0)/(l||1),x=x1+nx*s*(rad+16),z=z1+nz*s*(rad+16);
      if(!hueco(x,z,rad))continue;if(carreteras.some(q=>q!==c&&aLinea(q.P,x,z).d<rad+10))continue;
      ponSitio(x,z,T[1],T[0],(Math.round(Math.atan2(-nz*s,-nx*s)/(Math.PI/2))+4)%4);acc=0;}}
    const pc=(km===2?240:km===4?300:380);
    for(let gz=-half+pc/2;gz<half;gz+=pc)for(let gx=-half+pc/2;gx<half;gx+=pc){const x=gx+(R()-.5)*pc*.6,z=gz+(R()-.5)*pc*.6,T=CAMPO[R()*CAMPO.length|0],rad=radioDe(T[1]);
      if(!hueco(x,z,rad))continue;if(carreteras.some(q=>aLinea(q.P,x,z).d<rad+14))continue;if(edif.some(e=>e.pueblo<0&&!e.sitio&&Math.hypot(e.x-x,e.z-z)<rad+70))continue;
      ponSitio(x,z,T[1],T[0],R()*4|0);}}
  // ---------- relieve del campo abierto: lomas, crestas y barrancos ----------
  // Como en Erangel: el terreno tapa lo que hay detras y cada loma esconde algo. Solo lejos de pueblos,
  // granjas, carreteras, puentes y rio, asi que nada de lo ya colocado cambia de sitio.
  {const M=new Float32Array((N+1)*(N+1)).fill(1),nzR=ruido(seed+33),nzC=ruido(seed+41),K=(x,z)=>I(Math.round((x+half)/res),Math.round((z+half)/res));
    const circulo=(cx,cz,r0,r1)=>tocar(cx-r1,cz-r1,cx+r1,cz+r1,(x,z,h)=>{const k=K(x,z);M[k]=Math.min(M[k],ss(r0,r1,Math.hypot(x-cx,z-cz)));return h;});
    for(const o of ocupado)circulo(o[0],o[1],o[2]*1.05,o[2]*1.05+110);
    for(const b of puentes)circulo(b.x,b.z,b.L/2+40,b.L/2+150);
    for(const c of carreteras)porLinea(c.P,75,(h,d,i,t,x,z)=>{const k=K(x,z);M[k]=Math.min(M[k],ss(18,75,d));return h;});
    porLinea(rio,anchoRio*5.5,(h,d,i,t,x,z)=>{const k=K(x,z);M[k]=Math.min(M[k],ss(anchoRio*2.7,anchoRio*5.5,d));return h;});
    const f=(sc**.5);
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const k=I(i,j),h=H[k];if(h<3||M[k]<=0)continue;const x=-half+i*res,z=-half+j*res,m=M[k]*ss(3,14,h);
      const cr=1-Math.abs(nzR.fbm(x/(620*f),z/(620*f),4))*1.45,cresta=Math.max(0,cr)**3*24;// crestas afiladas
      const loma=nzR.fbm(x/(210*f)+31,z/(210*f)-8,3)*6;// lomas pequeñas que cortan la vista
      const ba=Math.abs(nzC.fbm(x/(950*f),z/(950*f),3)),barranco=-11*ss(.075,0,ba);// barrancos serpenteantes
      H[k]=Math.max(h+m*(cresta+loma+barranco),Math.min(h,2.8));}}
  // Un acceso por pueblo. Se conservan las huellas y los giros de las naves.
  const barrios=new Set();
  for(const e of edif){
    if(e.tipo!=='nave'||e.pueblo<0||barrios.has(e.pueblo))continue;
    e.estacion=barrios.size;barrios.add(e.pueblo);
    e.local=['Prisión','Supermercado','Estación'][Math.min(2,e.estacion)];
  }
  edif.forEach((e,i)=>{e.y=alto(e.x,e.z);e.id=i;});

  // ---------- arboles y rocas ----------
  const arboles=[],rocas=[],nzB=ruido(seed+5),cerca=(x,z)=>pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R*1.35)||!libre(x,z,6);
  const pasoA=km===4?17:21;
  for(let z=-half;z<half;z+=pasoA)for(let x=-half;x<half;x+=pasoA){const X=x+(R()-.5)*pasoA,Z=z+(R()-.5)*pasoA,b=nzB.fbm(X/700,Z/700,3);const y=alto(X,Z);
    if(y<2.5||(b<-.04&&R()>.08))continue;if(R()>(b>.22?.92:.6))continue;if(enPaso(X,Z,12)||cerca(X,Z)||!lejosRio(X,Z,anchoRio*1.3))continue;
    arboles.push([X,y,Z,lerp(6,13,R()),R()<.35?1:0]);
    if(R()<.035)rocas.push([X+3,alto(X+3,Z+2),Z+2,lerp(1.2,3.2,R())]);}
  // fuera de las carreteras (solo se comprueban los de las celdas por las que pasa alguna)
  {const G=new Map(),K=64;for(const c of carreteras)for(const[x,z]of c.P){const k=(Math.floor(x/K)+512)*2048+Math.floor(z/K)+512;if(!G.has(k))G.set(k,[]);G.get(k).push(c);}
    for(let i=arboles.length;i--;){const[x,,z]=arboles[i],k=(Math.floor(x/K)+512)*2048+Math.floor(z/K)+512,L=G.get(k);if(L&&L.some(c=>aLinea(c.P,x,z).d<9))arboles.splice(i,1);}}

  // ---------- vehiculos: en carreteras y pueblos; barcas en la costa ----------
  const vehiculos=[],nV=(km===2?16:km===4?35:80),tipos=['sedan','pickup','todo','furgo','buggy','moto','enduro','sedan'];
  for(let k=0;k<nV;k++){const c=carreteras[R()*carreteras.length|0];if(!c)break;const i=1+(R()*(c.P.length-3)|0),[x,z]=c.P[i],[x2,z2]=c.P[i+1],a=Math.atan2(x2-x,z2-z),s=R()<.5?1:-1,ox=Math.cos(a)*7*s,oz=-Math.sin(a)*7*s;
    if(!lejosRio(x+ox,z+oz,anchoRio*1.6))continue;vehiculos.push({t:tipos[R()*tipos.length|0],x:x+ox,z:z+oz,yaw:a+(R()<.5?0:Math.PI)});}
  for(const p of pueblos)for(let k=0;k<(p.mil?5:2);k++){const a=R()*6.28,x=p.x+Math.cos(a)*(p.R+14),z=p.z+Math.sin(a)*(p.R+14);if(tierra(x,z))vehiculos.push({t:p.mil?'todo':tipos[R()*tipos.length|0],x,z,yaw:R()*6.28});}
  for(let t=0,n=0;t<3000&&n<((km===2?5:km===4?10:24));t++){const a=R()*6.28,r=half*lerp(.55,.95,R()),x=Math.cos(a)*r,z=Math.sin(a)*r;if(alto(x,z)>-2.5||alto(x,z)<-9)continue;
    let costa=false;for(let q=0;q<8&&!costa;q++)if(alto(x+Math.cos(q)*30,z+Math.sin(q)*30)>1)costa=true;if(!costa)continue;
    // la proa mira al mar abierto: con rumbo al azar muchas salian contra el embarcadero o la playa y al acelerar no se movian
    let sx=0,sz=0;for(let q=0;q<16;q++){const u=q/16*6.283;for(let d=6;d<60;d+=6)if(alto(x+Math.sin(u)*d,z+Math.cos(u)*d)>-.5){sx+=Math.sin(u)*(60-d);sz+=Math.cos(u)*(60-d);break;}}
    const giro=R()*6.28;vehiculos.push({t:'lancha',x,z,yaw:sx||sz?Math.atan2(-sx,-sz)+(giro-3.14)*.15:giro});n++;}
  // en el rio tambien
  for(let k=4;k<rio.length-4;k+=9){const[x,z]=rio[k];if(alto(x,z)<-2){const[x2,z2]=rio[k+1],giro=R()*6.28;vehiculos.push({t:'lancha',x,z,yaw:Math.atan2(x2-x,z2-z)+(giro<3.14?0:Math.PI)});}}// a lo largo del cauce, no contra la orilla

  let coches=0;
  for(const v of vehiculos)if(['todo','sedan','pickup','furgo'].includes(v.t)){
    if(coches%9===0)v.t='policia';else if(coches%9===1)v.t='monster';coches++;
  }
  return{seed,km,S,half,N,res,H,alto,pueblos,carreteras,calles,rio,anchoRio,puentes,edificios:edif,arboles,rocas,vehiculos,sitios};
}

// ---------- edificios: cada uno devuelve sus sitios de botin y sus puntos de paso, en coordenadas del mundo ----------
const PISO=3.2,T=.3;
// pone un punto local en el mundo con la transformacion actual
const aMundo=(W,x,y,z)=>{const[X,Z]=W.tp(x,z);return[X,W.T[W.T.length-1].y+y,Z];};
function tejado(W,w,d,y,mat,tint){
  // tejado a dos aguas: piezas decorativas y tiras inclinadas de choque
  const R=Math.min(2.2,d*.24),ov=.5,hd=d/2+ov,an=Math.atan2(R,hd),L=Math.hypot(R,hd);
  for(const q of[-1,1]){W.G(BOX,0,y+R/2,q*hd/2,mat,{s:[w+.9,.16,L+.06],rx:q*an,tint});W.tilt(0,y+R/2,q*hd/2,w+.9,.16,L+.06,q*an,6);}
  if(W.modo!=='cajas'&&mat==='tejas'){
    const madera=[.38,.29,.23],zinc=[.39,.43,.45];
    W.G(CIL,0,y+R+.065,0,mat,{s:[.14,w+.99,.14],rz:Math.PI/2,tint});
    for(const lado of [-1,1]){
      W.G(BOX,0,y-.095,lado*hd,'madera',{s:[w+.94,.2,.11],tint:madera});
      W.G(BOX,0,y-.09,lado*(hd+.1),'metal',{s:[w+.96,.115,.15],tint:zinc});
      for(const q of [-1,1])W.G(BOX,lado*(w/2+.46),y+R/2,q*hd/2,'madera',{s:[.11,.22,L+.15],rx:q*an,tint:madera});
      const x=lado*(w/2-.23);
      W.G(CIL,x,(y-.35)/2,lado*(d/2+.08),'metal',{s:[.057,y-.35,.057],tint:zinc});
      W.G(BOX,x,y-.25,lado*(d/2+.33),'metal',{s:[.115,.11,.63],rx:-lado*.47,tint:zinc});
    }
  }
  W.G(hastial(w-.04,d,R*(d/2)/hd),0,y,0,'adobe',{tint:[.9,.86,.8]});
}
function hastial(w,d,h){const s=new THREE.Shape();s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(0,h);const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);return g;}
const BOX=new THREE.BoxGeometry(1,1,1),FOLLAJE=new THREE.IcosahedronGeometry(1,0);
// Decoración de entrada, sin alterar los huecos ni las rutas de los bots.
function entrada(W,x,z,alto,tono){
  const madera=[.36,.24,.17],hierro=[.21,.23,.24];
  const b=(dx,y,dz,w,h,d,m,tint,rx=0)=>W.G(BOX,x+dx,y,z+dz,m,{s:[w,h,d],tint,rx});
  b(0,alto+.37,.51,2.52,.105,1.22,'tejas',tono,.21);
  b(0,alto+.17,1.07,2.54,.14,.12,'madera',madera);
  for(const k of [-1,1]){
    b(k*.91,alto+.26,.51,.115,.12,1.09,'madera',madera,.21);
    b(k*.91,alto-.04,.38,.09,.09,.88,'madera',madera,-.66);
  }
  b(1.16,alto-.45,.08,.19,.38,.15,'metal',hierro);
  b(1.16,alto-.45,.18,.15,.23,.12,'blanco',[1.65,1.35,.86]);
  b(1.16,alto-.31,.16,.25,.06,.24,'metal',hierro);
  b(0,.026,.55,1.24,.025,.66,'madera',[.52,.36,.25]);
}
function aparador(W,x,y,z,w,h,d){
  if(W.modo==='cajas')return;
  const b=(dx,dy,dz,a,l,f,m,tint)=>W.G(BOX,x+dx,y+dy,z+dz,m,{s:[a,l,f],tint});
  b(0,h-.03,0,w+.07,.08,d+.05,'madera',[.86,.68,.49]);
  for(const k of [-1,1]){
    b(k*w*.245,h*.49,d/2+.021,w*.46,h*.76,.04,'madera',[.85,.69,.52]);
    b(k*.105,h*.56,d/2+.06,.045,.15,.046,'metal',[.36,.33,.28]);
  }
}
// casa de una o varias plantas, puerta al sur (+z local) y escalera junto al muro oeste
function casa(W,w,d,pisos,o){
  const w2=w/2,d2=d/2,m=o.mat,sp=[],wp=[],px=-w2+w*.32,de=o.deco||{};
  for(let f=0;f<pisos;f++){const y=f*PISO;
    // marcos, alfeizares, contraventanas, zocalo en la planta baja e imposta entre plantas: solo adorno, sin choque
    const fr=s=>({tint:o.tint,frame:de.frame,ftint:de.ftint,shut:de.shut,out:s,plinth:f?null:de.plinth,corn:de.corn});
    W.wall('x',-w2,d2-T/2,w,PISO,T,f?[[w*.32,1.4,.8,1.72],[w*.72,1.4,.8,1.72]]:[[w*.32,1.3,0,2.3],[w*.74,1.4,.8,1.72]],m,y,fr(1));
    W.wall('x',-w2,-d2+T/2,w,PISO,T,f?[[w*.5,1.4,.8,1.72]]:[[w*.7,1.2,0,2.3],[w*.28,1.4,.8,1.72]],m,y,fr(-1));
    W.wall('z',-w2+T/2,-d2+T,d-2*T,PISO,T,[[(d-2*T)*.42,1.3,.8,1.72]],m,y,fr(-1));
    W.wall('z',w2-T/2,-d2+T,d-2*T,PISO,T,f?[[(d-2*T)*.5,1.3,.8,1.72]]:[[(d-2*T)*.55,1.3,.8,1.72]],m,y,fr(1));
    if(f){// forjado con hueco de escalera
      const hx0=-w2+T,hx1=hx0+1.35,hz1=d2-T,hz0=hz1-4.55;
      W.B((hx1+w2-T)/2,y-.22,0,w2-T-hx1,.22,d-2*T,o.suelo||'madera');W.B((hx0+hx1)/2,y-.22,(-d2+T+hz0)/2,hx1-hx0,.22,hz0+d2-T,o.suelo||'madera');
      W.B(hx1+.04,y,(hz0+hz1)/2,.06,.95,hz1-hz0,'madera',{tint:[.5,.4,.32]});
      W.stairs(hx0+.675,hz1-.95,1,1.3,PISO,8,.43,'madera',y-PISO,{tint:[.7,.6,.5]});
      wp.push([hx0+.68,y-PISO,hz1-.7],[hx0+.68,y,hz0-.6]);}
    // muebles basicos para cubrirse
    W.B(w2-1.6,y,-d2+1.2,1.6,.8,.9,'madera',{tint:[.7,.55,.42]});
    if(w>8)W.B(.6,y,.2,1.6,.65,.85,'madera',{nv:1});
    aparador(W,w2-1.6,y,-d2+1.2,1.6,.8,.9);
    if(w>8)mueble(W,'tableCloth',.6,y,.2,0,{tint:[[1,.85,.8],[.8,.9,1],[1,1,.85]][(W.idE|0)%3]});
    // muebles de verdad segun lo que sea (casas-muebles.js)
    {const t=W.tipoE;if(t==='casa'||t==='casagrande')pisoCasa(W,{w,d,T,f,y,pisos,id:W.idE,mesa:w>8});
     else if(t==='bloque')pisoBloque(W,{w,d,T,f,y,id:W.idE,motel:W.sitioE==='Motel'});else if(t==='barracon')barraconM(W,{w,d,T});else if(t==='escuela')aulaEscuela(W,{w,d,T,y,f,id:W.idE|0});}
    if(W.modo!=='cajas'){
      // Jambas y repisas bajo los huecos; las hojas quedan libres para saltar.
      for(const x of (f?[px,w*.22]:[w*.24])){
        for(const lado of [-1,1])W.G(BOX,x+lado*.755,y+1.66,d2,'madera',{s:[.095,1.72,.13],tint:[.43,.34,.25]});
        W.G(BOX,x,y+.694,d2+.065,'piedra',{s:[1.76,.11,.26],tint:[.84,.8,.71]});
      }
      if(f&&!o.plana){
        const x=w*.22;
        W.G(BOX,x,y+.51,d2+.19,'madera',{s:[1.37,.23,.33],tint:[.58,.35,.23]});
        for(let i=-2;i<=2;i++){
          W.G(FOLLAJE,x+i*.24,y+.68,d2+.21,'blanco',{s:[.21,i%2?.13:.18,.18],tint:i%2?[.16,.31,.09]:[.29,.43,.12]});
          W.G(FOLLAJE,x+i*.24,y+.77,d2+.32,'blanco',{s:[.065,.07,.07],tint:i%2?[.94,.37,.22]:[.92,.74,.36]});
        }
      }
      const tono=de.shut||[.37,.23,.18];
      W.G(BOX,.6,y+.031,.2,'blanco',{s:[3.35,.012,2.18],tint:tono});
      W.G(BOX,.6,y+.04,.2,'blanco',{s:[3.15,.011,1.98],tint:[.68,.54,.39]});
      W.G(CIL,.6,y+PISO-.39,.2,'metal',{s:[.018,.42,.018],tint:[.25,.25,.25]});
      W.G(CIL,.6,y+PISO-.66,.2,'blanco',{s:[.29,.19,.29],tint:[1.15,.94,.67]});
    }
    for(const[x,z]of[[w2-1.2,d2-1.2],[1.8,-d2+1.3],[-w2+2.6,-d2+1.9],[w2-1.6,-d2+2.4]])sp.push(aMundo(W,x,y+(z===-d2+2.4?.82:0),z));
    wp.push([1,y,0]);}
  W.B(0,-.02,0,w-2*T+.02,.04,d-2*T+.02,o.suelo||'madera',{nc:1,tint:[.75,.68,.6]});
  const y=pisos*PISO;W.B(0,y-.22,0,w,.24,d,m,{tint:o.tint});
  if(o.plana){W.B(0,y,-d2+.1,w,.5,.2,m,{tint:o.tint});W.B(0,y,d2-.1,w,.5,.2,m,{tint:o.tint});W.B(-w2+.1,y,0,.2,.5,d,m,{tint:o.tint});W.B(w2-.1,y,0,.2,.5,d,m,{tint:o.tint});if(de.corn){const c={nc:1,tint:de.corn};W.B(0,y+.42,-d2+.1,w+.16,.1,.36,'piedra',c);W.B(0,y+.42,d2-.1,w+.16,.1,.36,'piedra',c);W.B(-w2+.1,y+.42,0,.36,.1,d+.16,'piedra',c);W.B(w2-.1,y+.42,0,.36,.1,d+.16,'piedra',c);}}
  else tejado(W,w,d,y,o.tejado||'tejas',o.ttint);
  return{sp,wp:[[px,0,d2+1.6],[px,0,d2-1.3],...wp],puerta:[px,0,d2+1.6]};
}
function cabana(W,o){const w=6,d=5,w2=3,d2=2.5,m='madera',fr={tint:o.tint};
  W.wall('x',-w2,d2-T/2,w,2.8,T,[[2,1.2,0,2.1],[4.5,1.35,.72,1.8]],m,0,fr);W.wall('x',-w2,-d2+T/2,w,2.8,T,[[3,1.35,.72,1.8]],m,0,fr);W.wall('z',-w2+T/2,-d2+T,d-2*T,2.8,T,[],m,0,fr);W.wall('z',w2-T/2,-d2+T,d-2*T,2.8,T,[[2.2,1.35,.72,1.8]],m,0,fr);
  W.B(0,2.6,0,w,.2,d,m,{tint:o.tint});tejado(W,w,d,2.8,'tejas',[.55,.5,.48]);W.B(1.6,0,-1.4,1.2,.75,.7,'madera',{tint:[.6,.5,.4]});cabanaM(W,{id:W.idE|0});
  return{sp:[aMundo(W,-2.1,.5,-.6),aMundo(W,1.6,.75,-1.4),aMundo(W,1.8,0,1.2)],wp:[[-1,0,d2+1.5],[-1,0,d2-1.1],[0,0,0]],puerta:[-1,0,d2+1.5]};}
function nave(W,w,d,h,o){const w2=w/2,d2=d/2,m=o.mat||'chapa',fr={tint:o.tint};
  W.wall('x',-w2,d2-T/2,w,h,T,[[w*.5,4.2,0,4.4],[w*.15,1.2,3,1]],m,0,fr);W.wall('x',-w2,-d2+T/2,w,h,T,[[w*.8,1.4,0,2.4],[w*.35,1.6,3.2,1]],m,0,fr);
  W.wall('z',-w2+T/2,-d2+T,d-2*T,h,T,[[(d-2*T)*.5,2,3.4,1]],m,0,fr);W.wall('z',w2-T/2,-d2+T,d-2*T,h,T,[[(d-2*T)*.5,1.4,0,2.4]],m,0,fr);
  W.B(0,h-.2,0,w,.22,d,m,{tint:o.tint});W.B(0,-.02,0,w-.6,.04,d-.6,'hormigon',{nc:1});
  // cubierta a dos aguas de chapa gris, pilares de esquina, canalones y bajantes, y marquesina sobre el porton
  tejado(W,w,d,h,'chapa',[.46,.48,.52]);
  for(const a of[-1,1])for(const b of[-1,1]){W.B(a*(w2-.05),0,b*(d2-.05),.42,h,.42,'metal',{tint:[.3,.32,.35]});W.B(a*(w2+.12),0,b*(d2+.12),.12,h,.12,'metal',{nc:1,tint:[.38,.4,.42]});}
  for(const b of[-1,1])W.B(0,h-.35,b*(d2+.62),w+1,.18,.22,'metal',{nc:1,tint:[.36,.38,.4]});
  W.B(w*.5-w2,4.5,d2+.9,5.4,.14,1.8,'metal',{nc:1,tint:[.32,.34,.36]});for(const x of[-2.5,2.5])W.B(w*.5-w2+x,4.15,d2+1.7,.08,.4,.08,'metal',{nc:1,tint:[.3,.3,.3]});
  if(o.local){
    const prision=o.local==='Prisión',mercado=o.local==='Supermercado';
    const color=prision?[1,.38,.06]:mercado?[.1,.8,.42]:[.1,.5,1];
    W.B(0,4.7,d2+.1,10,.68,.14,'blanco',{tint:color,nc:1});
    // Boca del túnel al fondo, con bandas azules y un dintel.
    for(const x of [-1.4,1.4])W.B(x,0,-5.3,.24,2.6,.6,'blanco',{tint:[.1,.55,1]});
    W.B(0,2.6,-5.3,3,.32,.6,'blanco',{tint:[.1,.55,1]});
    W.B(0,0,-5.8,2.6,2.6,.1,'metal',{tint:[.07,.08,.12],nc:1});
    const sp=[];
    for(const lado of [-1,1]){
      if(prision){
        for(const z of [-5,-1.7,1.6,4.9])W.B(lado*5.45,0,z,6.6,3,.18,'hormigon');
        for(const z of [-3.4,0,3.3]){
          for(let j=0;j<8;j++)W.B(lado*2.2,0,z-1.42+j*.23,.09,3,.09,'metal');
          celda(W,lado,z);
          sp.push(aMundo(W,lado*3.6,0,z));
        }
      }else if(mercado){
        for(const x of [2.4,5.6]){
          W.B(lado*x,0,-1,.86,1.5,5,'metal');
          for(const y of [.45,1,1.55]){
            W.B(lado*x,y,-1,1.1,.07,5,'blanco');
            for(let j=0;j<10;j++)W.B(lado*x,y+.07,j*.48-3.2,.96,.32,.34,'blanco',{nc:1,tint:[j%3?.95:.2,j%2?.32:.8,y/2]});
          }
          sp.push(aMundo(W,lado*(x+1.15),0,-1));
        }
        W.B(lado*4,0,3.7,3,.95,1,'metal');W.B(lado*3,.95,3.7,.6,.42,.55,'metal');
      }
    }
    if(mercado)superMercado(W);else if(!prision){for(const[x,y,z]of estacion(W))sp.push(aMundo(W,x,y,z));estacionMas(W);}
    return{sp,wp:[[0,0,8],[0,0,3],[0,0,0],[0,0,-4]],puerta:[0,0,8]};
  }
  if(W.tipoE==='radar')return{sp:salaRadar(W,{w,d,T}).map(([x,y,z])=>aMundo(W,x,y,z)),wp:[[0,0,d2+2],[0,0,d2-1.5],[-3,0,2.5],[w2-3,0,-d2+3],[-w2+3,0,-d2+3]],puerta:[0,0,d2+2]};
  if(W.tipoE==='central')return{sp:centralElectrica(W,{w,d,T}).map(([x,y,z])=>aMundo(W,x,y,z)),wp:[[0,0,d2+2],[0,0,d2-1.5],[0,0,0],[w2-3,0,-d2+3],[-w2+3,0,-d2+3]],puerta:[0,0,d2+2]};
  if(W.tipoE==='nave'&&W.sitioE==='Gasolinera')return{sp:tiendaGasolinera(W,{w,d,T}).map(([x,y,z])=>aMundo(W,x,y,z)),wp:[[0,0,d2+2],[0,0,d2-1.5],[0,0,0],[w2-3,0,-d2+3],[-w2+3,0,-d2+3]],puerta:[0,0,d2+2]};
  const sp=[];for(const[x,z]of[[-w2+2.2,-d2+2],[w2-2.4,-d2+2.4],[-w2+2.6,d2-2.6],[0,-d2+2.2],[w2-2.5,1.2]]){W.crate(x,z,1.2);sp.push(aMundo(W,x+1.3,0,z));}
  W.crate(-w2+2.2,-d2+2,1,1.2);W.B(-w2+4.8,0,0,.5,2.4,d*.5,'metal',{tint:[.4,.42,.45]});almacen(W,{w,d,T});sp.push(aMundo(W,-w2+4,0,0),aMundo(W,w2-4,0,-1));
  return{sp,wp:[[0,0,d2+2],[0,0,d2-1.5],[0,0,0],[w2-3,0,-d2+3],[-w2+3,0,-d2+3]],puerta:[0,0,d2+2]};}
function torre(W,o){const h=7.5,m='madera';for(const a of[-1.8,1.8])for(const b of[-1.8,1.8])W.B(a,0,b,.3,h,.3,m,{tint:[.55,.45,.38]});
  W.B(0,h,0,4.2,.22,4.2,m);for(const[x,z,w,d]of[[0,-2,4.2,.15],[-2,0,.15,4.2],[2,0,.15,4.2]])W.B(x,h+.22,z,w,1,d,m,{tint:[.6,.5,.4]});W.B(0,h+2.6,0,4.6,.2,4.6,'chapa',{tint:[.4,.45,.4]});for(const a of[-1.9,1.9])for(const b of[-1.9,1.9])W.B(a,h+.22,b,.16,2.4,.16,m,{nc:1});
  W.stairs(-.6,2.2+16*.46,1,1.1,h,16,.46,m,0,{open:1});
  return{sp:[aMundo(W,.8,h+.22,-.8)],wp:[[-.6,0,2.2+16*.46+1.4],[-.6,0,2.2+16*.46+.2],[-.6,h,1.6],[.6,h,-.6]],puerta:[-.6,0,2.2+16*.46+1.4]};}
// marquesina de gasolinera: tejadillo blanco y rojo sobre cuatro postes, dos islas con surtidores y un cartel alto
function surtidor(W){const bl={tint:[1.25,1.25,1.22]},ro={tint:[1.4,.32,.25]},sp=[];
  for(const a of[-4,4])for(const b of[-2.6,2.6])W.B(a,0,b,.35,4.6,.35,'metal',bl);
  W.B(0,4.6,0,11,.5,7.4,'metal',bl);W.B(0,4.45,0,11.1,.22,7.5,'metal',{...ro,nc:1});
  for(const a of[-2.4,2.4]){W.B(a,0,0,1.2,.18,5,'hormigon',{tint:[.9,.9,.88]});for(const b of[-1.4,1.4]){W.B(a,.18,b,.6,1.6,.45,'metal',ro);W.B(a,1.25,b,.62,.35,.47,'metal',{tint:[.2,.22,.25],nc:1});}sp.push(aMundo(W,a+1.2,0,0));}
  W.B(7.5,0,3,.3,7,.3,'metal',bl);W.B(7.5,6,3,.25,2.2,2.4,'metal',ro);
  return{sp,wp:[[0,0,0],[-5,0,0],[5,0,0]],puerta:[0,0,4]};}
const MATS_CASA=[['adobe',[1,.95,.88]],['ladrillo',[1,1,1]],['adobe',[.92,.97,1.04]],['piedra',[1,.98,.94]],['adobe',[1.05,.92,.8]],['hormigon',[1.05,1.05,1.02]]];
// Patios de carga con carriles de combate y grúa pórtico.
function terminal(W){
  const sp=[],wp=[],ocre={tint:[1.5,.87,.23]};
  for(const s of [-1,1]){
    for(const z of [-8,8])W.B(s*11,0,z,1,13,1,'metal',ocre);
    W.B(s*11,12.5,0,1.3,1,19,'metal',ocre);
    for(const z of [-6,6]){
      for(const x of [3.4,8]){
        const tint=x===8?[.35,.67,1.2]:[1.35,.42,.25],h=x===8?5.4:2.7;
        W.B(s*x,0,z,2.6,h,9,'chapa',{tint});
        for(const y of [0,h-.14])W.B(s*x,y,z,2.72,.14,9.1,'metal',{nc:1});
        for(const lado of [-1,1])W.B(s*x+lado*.65,0,z-Math.sign(z)*4.53,.08,2.7,.09,'metal',{nc:1});
      }
      sp.push(aMundo(W,s*5.7,0,z));wp.push([s*5.7,0,z]);
    }
    W.crate(s*1.1,3*s,1.25);
    sp.push(aMundo(W,s*1.1,0,5*s),aMundo(W,s*8,0,0));
  }
  W.B(0,13,0,26,1.4,1.8,'metal',ocre);
  W.B(6,10.6,0,2.3,2.4,2.2,'chapa',{tint:[.35,.48,.56]});
  W.B(0,6,0,.12,7,.12,'metal');W.B(0,5.5,0,1,.6,.7,'metal',ocre);
  return {sp,wp,puerta:[0,0,12]};
}
const radomo=new THREE.IcosahedronGeometry(5,2);
function radar(W){
  const out=nave(W,20,16,6,{mat:'hormigon'});
  W.B(0,6,0,7,6,7,'hormigon');
  W.B(0,11.5,0,9,.65,9,'metal');
  W.G(radomo,0,16,0,'blanco',{tint:[.96,1,1.1]});
  for(const s of [-1,1]){
    for(let i=0;i<8;i++)W.B(s*12,i*3,-6,.62,3,.62,'blanco',{tint:i%2?[1.3,.16,.09]:[1,1,1]});
    for(const y of [14,18,22])W.B(s*12,y,-6,3,.18,.22,'metal');
    W.crate(s*7,10,1.35);out.sp.push(aMundo(W,s*5,0,10));
  }
  return out;
}
// adornos de fachada segun el material: madera y contraventanas de color en las encaladas y de piedra,
// piedra clara en las de ladrillo y metal en las de hormigon
const PORTICOS=[[.22,.36,.3],[.2,.3,.44],[.48,.2,.16],[.36,.42,.26],[.55,.45,.3]];
function deco(mat,r){const sh=PORTICOS[(r()*PORTICOS.length)|0];
  if(mat==='adobe'||mat==='piedra')return{frame:'madera',ftint:[.5,.4,.32],shut:r()<.7?sh:null,plinth:[.62,.58,.54],corn:[.92,.88,.82]};
  if(mat==='ladrillo')return{frame:'piedra',ftint:[.95,.92,.86],plinth:[.55,.52,.5],corn:[.9,.87,.82]};
  return{frame:'metal',ftint:[.55,.57,.6],plinth:[.5,.5,.5],corn:[.78,.78,.76]};}
// Detalles de las casas de los pueblos, solo de adorno: chimenea y antena en los tejados, maquinas de aire,
// deposito y antena en las azoteas, y en los bajos de algunos bloques y casas grandes una tienda con toldo de rayas y letrero.
// Con su propia semilla para no mover nada de lo demas.
const CIL=new THREE.CylinderGeometry(1,1,1,10);
const COMERCIOS=[[.08,.41,.29],[.57,.19,.09],[.12,.28,.52]];
function comercio(W,px,z,tipo){
  if(W.modo==='cajas')return;
  const color=COMERCIOS[tipo],crema=[.98,.91,.72],marco=[.13,.14,.15];
  const pieza=(x,y,d,s,tint,rz=0)=>W.G(BOX,x,y,z+d,'blanco',{s,tint,rz});
  // Cada lona es una pieza, sin superponer caras en las franjas claras.
  const n=[1,7,5][tipo],ancho=[2.6,3.15,2.85][tipo];
  for(let i=0;i<n;i++){
    const x=px+ancho*((i+.5)/n-.5),tint=i%2?crema:color;
    W.G(BOX,x,2.73,z+.62,'blanco',{s:[ancho/n,.055,1.27],rx:.3,tint});
    pieza(x,2.46,1.22,[ancho/n,.19,.04],tint);
  }
  pieza(px,2.97,.09,[ancho+.14,.14,.21],marco);
  // Rótulo de la tienda sobre el muro entre la puerta y la ventana.
  const icono=(x,y,w,h,ang=0)=>pieza(x,1.76+y,.165,[w,h,.055],crema,ang);
  pieza(0,1.76,.04,[1.55,1.55,.12],marco);
  pieza(0,1.76,.12,[1.42,1.42,.06],color);
  if(tipo===0){
    icono(0,0,.32,1.04);
    for(const lado of [-1,1])icono(lado*.34,0,.36,.32);
  }else if(tipo===1){
    icono(-.08,-.09,.72,.44);icono(-.03,-.39,1,.065);
    for(const y of [-.16,.06])icono(.38,y,.2,.065);
    icono(.51,-.05,.06,.285);
    for(const x of [-.26,-.04,.18])icono(x,.31,.06,.22,-.23);
  }else{
    for(const [x,h,a] of [[-.4,.84,0],[-.16,.69,0],[.08,.9,0],[.39,.75,.26]])icono(x,h/2-.4,.17,h,a);
    icono(0,-.48,1.16,.07);
  }
}
function ciudadela(W,e,semilla){const r=rng(semilla*3+e.id*104729+11),c={nc:1},t=e.tipo;
  const w=t==='casa'?10:t==='casagrande'?12:14,d=t==='casa'?8:10,w2=w/2,d2=d/2,y=2*PISO;
  if(t==='bloque'){for(let i=0,n=1+(r()*3|0);i<n;i++)W.B(-w2+2+r()*(w-4),y,-d2+1.6+r()*(d-3.2),1.1,.8,.7,'metal',{...c,tint:[.9,.9,.88]});
    if(r()<.6){const x=w2-2.2,z=-d2+2.2;for(const a of[-.6,.6])for(const b of[-.6,.6])W.B(x+a,y,z+b,.1,1.2,.1,'metal',c);W.G(CIL,x,y+1.95,z,'metal',{s:[.95,1.5,.95],tint:[.8,.82,.84]});}
    if(r()<.5){const x=-w2+1.5;W.B(x,y,0,.06,3.2,.06,'metal',c);for(const h of[2.2,2.7,3.1])W.B(x,y+h,0,.04,.04,1.2-h*.25,'metal',c);}}
  else{const R=Math.min(2.2,d*.24),hd=d2+.5,z=-d2*.42,top=y+R*(1-Math.abs(z)/hd);
    W.B(w2-1.9,y,z,.7,top-y+.85,.7,'ladrillo',{...c,tint:[.85,.7,.6]});W.B(w2-1.9,top+.85,z,.86,.1,.86,'piedra',c);
    if(r()<.55){const x=-w2+2.4;W.B(x,y+R,0,.05,1.7,.05,'metal',c);for(const[h,l]of[[1.25,1.4],[1.5,1.05],[1.7,.7]])W.B(x,y+R+h,0,l,.03,.03,'metal',c);}}
  // tienda en el bajo, sobre la puerta de la calle
  if((t==='bloque'||t==='casagrande')&&r()<.6)comercio(W,-w2+w*.32,d2,Math.floor(r()*COMERCIOS.length));
}
// Azoteas de las bases militares (antes vacias): maquinas de aire, respiraderos, parabolica, paneles solares y antena.
// Solo adorno, sin cajas de choque, y con su propia semilla para no mover nada de lo demas.
function azoteaMil(W,e,semilla){if(W.modo==='cajas')return;const r=rng(semilla*5+e.id*7919+23),c={nc:1},b=e.tipo==='barracon',w=b?16:14,d=b?8:10,w2=w/2,d2=d/2,y=(b?1:2)*PISO;
  const sitio=(m)=>[-w2+m+r()*(w-2*m),-d2+m+r()*(d-2*m)],gris=[.84,.85,.83],oscuro=[.2,.21,.22];
  for(let i=0,n=1+(r()*3|0);i<n;i++){const[x,z]=sitio(1.6);W.B(x,y,z,1.2,.75,.8,'blanco',{...c,tint:[.74,.76,.76]});W.G(CIL,x,y+.77,z,'metal',{s:[.3,.04,.3],tint:oscuro});W.B(x,y+.12,z+.55,.08,.08,.3,'metal',{...c,tint:oscuro});}
  for(let i=0,n=2+(r()*3|0);i<n;i++){const[x,z]=sitio(1);W.G(CIL,x,y+.35,z,'metal',{s:[.1,.7,.1],tint:[.62,.63,.62]});W.G(CIL,x,y+.74,z,'metal',{s:[.17,.08,.17],tint:[.5,.5,.5]});}
  if(r()<.6){const[x,z]=sitio(1.5);W.B(x,y,z,.08,1.1,.08,'metal',c);W.G(CIL,x,y+1.25,z,'blanco',{s:[.62,.05,.62],rx:.95,ry:r()*6.28,tint:[.9,.9,.88]});W.B(x,y+1.25,z,.04,.04,.45,'metal',{...c,tint:oscuro});}
  if(r()<.55){const n=2+(r()*3|0),z=d2-1.4;for(let i=0;i<n;i++){const x=-w2+1.6+i*1.25;W.B(x,y,z-.35,.06,.5,.06,'metal',c);W.B(x,y,z+.35,.06,.25,.06,'metal',c);W.G(BOX,x,y+.5,z,'blanco',{s:[1.1,.04,.85],rx:-.42,tint:[.12,.17,.28]});}}
  if(r()<.7){const x=w2-1.2,z=-d2+1.2,h=3+r()*2.5;W.B(x,y,z,.08,h,.08,'metal',{...c,tint:[.3,.3,.3]});for(const k of[.55,.75,.92])W.B(x,y+h*k,z,.9-k*.5,.04,.04,'metal',{...c,tint:[.3,.3,.3]});W.G(BOX,x,y+h+.05,z,'blanco',{s:[.1,.1,.1],tint:[1,.15,.1]});}
}
// El reloj ocupa el paño ciego entre las dos ventanas altas.
function escuela(W,r){
  const out=casa(W,24,14,2,{mat:'ladrillo',tint:[1.05,.95,.9],plana:1,deco:deco('ladrillo',r)});
  if(W.modo==='cajas')return out;
  const cal=[.93,.86,.69],bronce=[.16,.26,.24],tinta=[.08,.12,.13];
  const pieza=(x,y,z,s,tint,rz=0)=>W.G(BOX,x,y,z,'blanco',{s,tint,rz});
  pieza(0,3.2,7.06,[3.54,6.4,.18],cal);
  for(const lado of [-1,1]){
    for(const x of [1.73,8.4,11.72]){
      pieza(lado*x,3.2,7.13,[.38,6.4,.34],cal);
      pieza(lado*x,.36,7.17,[.6,.72,.44],bronce);
    }
    pieza(lado*6.92,6.23,7.16,[10.05,.22,.42],bronce);
  }
  pieza(0,6.31,7.22,[4.1,.28,.59],bronce);
  for(const [radio,z,tint] of [[1.24,7.2,bronce],[1.08,7.28,cal],[.095,7.4,tinta]])
    W.G(ESFERA_RELOJ,0,4.59,z,'blanco',{rx:Math.PI/2,s:[radio,.12,radio],tint});
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    pieza(Math.sin(a)*.91,4.59+Math.cos(a)*.91,7.35,[.055,i%3?.13:.24,.03],tinta,-a);
  }
  for(const [a,l] of [[Math.PI/3,.76],[-Math.PI/3,.53]])
    pieza(Math.sin(a)*l/2,4.59+Math.cos(a)*l/2,7.38,[.085,l,.05],tinta,-a);
  const x=out.puerta[0];
  pieza(x,2.85,7.76,[4.32,.19,1.58],bronce);
  for(const lado of [-1,1])pieza(x+lado*1.72,2.58,7.36,[.16,.42,.76],cal);
  // Pizarras en el interior del muro frontal, sin tapar ventanas.
  for(const y of [1.55,1.55+PISO]){
    pieza(0,y,6.64,[4.62,1.64,.1],[.46,.31,.16]);
    pieza(0,y,6.58,[4.45,1.49,.045],[.07,.2,.16]);
    pieza(0,y-.74,6.51,[4.5,.06,.17],cal);
  }
  return out;
}
const ESFERA_RELOJ=new THREE.CylinderGeometry(1,1,1,32);
export function construye(W,e,semilla){const r=rng(semilla+e.id*7919);
  W.push(e.x,e.z,e.r,e.y);const c=MATS_CASA[(r()*MATS_CASA.length)|0];let out;
  W.vivienda=['casa','casagrande','cabana'].includes(e.tipo);W.tipoE=e.tipo;W.idE=e.id;W.sitioE=e.sitio;
  const inicio=W.vivienda?inicioCasa(W,e):null;
  switch(e.tipo){
    case'terminal':out=terminal(W);break;
    case'radar':out=radar(W);break;
    // la mitad de las casas de pueblo y todas las de las granjas son de madera, hechas con el kit de ElegantCrow
    case'casa':if(GEO_KIT.casaKitA&&!(e.pueblo>=0&&W.gen.pueblos[e.pueblo].mil)&&(e.pueblo<0||e.id%2===0)){out=casaKit(W,CASAS_KIT[e.id%CASAS_KIT.length],(e.id/3|0));break;}
      out=casa(W,10,8,2,{mat:c[0],tint:c[1],ttint:[.8+r()*.3,.7+r()*.2,.65],deco:deco(c[0],r)});break;
    case'casagrande':out=casa(W,12,10,2,{mat:c[0],tint:c[1],ttint:[.9,.75,.7],deco:deco(c[0],r)});break;
    case'bloque':{const m=r()<.5?'hormigon':'ladrillo';out=casa(W,14,10,2,{mat:m,tint:[1,1,1],plana:1,deco:deco(m,r)});break;}break;
    case'escuela':out=escuela(W,r);break;
    case'central':out=nave(W,26,18,9,{mat:'hormigon'});W.B(9,9,-5,3,14,3,'hormigon',{tint:[.85,.85,.85]});W.B(-9,9,-5,3,10,3,'hormigon',{tint:[.85,.85,.85]});break;
    case'cabana':out=cabana(W,{tint:[.9+r()*.2,.85,.8]});break;
    case'nave':out=nave(W,18,12,6,{local:e.local,tint:[.6+r()*.5,.7+r()*.3,.7+r()*.3]});break;
    case'hangar':out=nave(W,24,16,8,{tint:[.55,.62,.55]});break;
    case'barracon':out=casa(W,16,8,1,{mat:'hormigon',tint:[.82,.88,.8],plana:1,deco:deco('hormigon',r)});break;
    case'torre':out=torre(W);break;
    case'surtidor':out=surtidor(W);break;
  }
  W.vivienda=false;
  if(e.pueblo>=0&&W.gen.pueblos[e.pueblo].mil&&['barracon','bloque'].includes(e.tipo))azoteaMil(W,e,semilla);
  if(e.pueblo>=0&&!W.gen.pueblos[e.pueblo].mil&&['casa','casagrande','bloque'].includes(e.tipo)){
    ciudadela(W,e,semilla);
  }
  if(W.modo!=='cajas'&&['casa','cabana','casagrande'].includes(e.tipo)){
    const frente=out.puerta[2]-1.6,ancho=e.tipo==='cabana'?6:e.tipo==='casagrande'?12:frente<3.5?8:10;
    const alto=e.tipo==='cabana'?2.8:frente<3.5?6:2*PISO;
    // Esquineros y remates de la cornisa, con piedra más clara en la cara soleada.
    for(const lado of [-1,1]){
      const x=lado*(ancho/2-.09);
      W.G(BOX,x,alto/2,frente,'piedra',{s:[.21,alto,.13],tint:[.72,.67,.59]});
      for(const h of [.48,alto-.32])W.G(BOX,x,h,frente,'piedra',{s:[.31,.17,.18],tint:[.92,.88,.79]});
    }
    if(e.tipo!=='casagrande'){
      const x=out.puerta[0];
      W.G(BOX,x-1.08,1.27,frente+.08,'metal',{s:[.38,.29,.18],tint:[.27,.34,.36]});
      W.G(BOX,x-1.08,1.36,frente+.18,'metal',{s:[.32,.046,.039],tint:[.78,.76,.68]});
    }
  }
  if(W.modo!=='cajas'&&(e.tipo==='casa'||e.tipo==='cabana')){
    const [x,,z]=out.puerta;
    entrada(W,x,z-1.6,e.tipo==='cabana'?2.1:2.3,e.id%2?[.6,.42,.3]:[.42,.5,.52]);
  }
  finCasa(W,e,inicio);
  if(e.pueblo>=0&&!W.gen.pueblos[e.pueblo].mil&&['casa','casagrande','bloque'].includes(e.tipo)){
    // Farola y banco junto a la entrada, dejando libre el paso de la puerta.
    const z=out.puerta[2]+.65;
    W.B(3,0,z,.14,4,.14,'metal');
    W.B(3,3.94,z+.42,.18,.15,1,'metal');
    W.B(3,3.8,z+.79,.45,.14,.56,'blanco',{nc:1});
    if(e.id%2===0){
      for(const x of [.3,1.7])W.B(x,0,z,.15,.44,.46,'metal');
      W.B(1,.44,z,2,.1,.56,'madera');
      W.B(1,.54,z-.24,2,.45,.09,'madera');
    }
  }
  if(e.local)e.boca=aMundo(W,0,0,-4);
  const wp=out.wp.map(([x,y,z])=>aMundo(W,x,y,z)),pu=aMundo(W,...out.puerta);W.pop();
  return{sp:out.sp,wp,puerta:pu};
}

// ---------- el mundo jugable ----------
const C=8; // celda de la rejilla de colisiones (dispersa)
export class Isla extends World{
  constructor(def,q){super(def,q);this.trozos=[];this.trozo=null;this.mats={};this.foco=new THREE.Vector3();}
  // las caras de los edificios se dividen menos que en los mapas pequeños: no hay luz precalculada por vertice
  faces(b,mat,o){if(this.modo==='cajas')return;super.faces(b,mat,o.seg?o:{...o,seg:6});}
  grp(m){this.mats[m]=1;if(this.modo==='cajas')return VACIO;return this.trozo.g[m]||(this.trozo.g[m]={p:[],n:[],u:[],c:[],i:[],far:[]});}
  empieza(x,z,lod=true){this.trozo={x,z,g:{},lod:lod?[]:null,r:0};this.trozos.push(this.trozo);}
  // solo mira lo del edificio que se esta construyendo
  clear(){return true;}
  // dos pasadas sobre los mismos edificios: al cargar solo las cajas de choque; las caras, al acercarse a cada zona
  wall(ax,x,z,len,h,t,op,mat,y=0,o={}){
    // Solo los tramos exteriores que arrancan del suelo soportan la vivienda.
    const opciones=this.vivienda?{...o,fachada:true,plinth:null}:o;
    super.wall(ax,x,z,len,h,t,op,mat,y,opciones);
  }
  zocalo(x,z,w,d,q){
    const horizontal=w>d,largo=Math.max(w,d),grosor=Math.min(w,d);
    const lote=this.grp('piedra'),desde=lote.i.length;
    const piedra=(centro,y,l,h,vuelo,tint)=>{
      const ancho=grosor+vuelo;
      this.G(BOX,x+(horizontal?centro:0),y,z+(horizontal?0:centro),'piedra',
        {s:horizontal?[l,h,ancho]:[ancho,h,l],tint});
    };
    // La zapata se entierra para cerrar las pequeñas diferencias de cota de la parcela.
    piedra(0,-.23,largo,.63,.08,[.41,.4,.38]);
    const n=Math.ceil(largo/.92);
    for(let i=0;i<n;i++){
      const tono=.63+.08*Math.sin(13*x+7*z+i*8);
      piedra(((i+.5)/n-.5)*largo,.17,largo/n-.015,.29,.12,[tono,tono*.95,tono*.88]);
    }
    piedra(0,.35,largo,.075,.16,[.86,.8,.71]);
    (lote.secciones??=[]).push({q,desde,hasta:lote.i.length});
  }
  B(x,y,z,w,h,d,mat,o={}){
    // Identificar la misma sección en las pasadas de colisión y de dibujo.
    // También los trozos bajos (antepechos y dinteles de las ventanas): así un muro con ventanas se puede abrir del todo.
    // Las casas importadas tienen una malla única. Su zócalo se puede
    // arrancar sin abrir un agujero invisible en la pared de madera.
    if(o.fachada&&o.nv&&y===0&&h>=.4){
      this.B(x,0,z,w<d?w+.12:w,.39,d<w?d+.12:d,'piedra',{cimiento:true});
    }
    const apoyo=o.cimiento||o.fachada&&!o.nv&&y===0&&h>=.4;
    const muro=apoyo||o.fachada&&!o.nv||!o.nc&&!o.nv&&(h>=1.9||!o.tramo&&h>=.3)&&h<=5&&Math.min(w,d)<=.56&&Math.max(w,d)>=1.1&&['adobe','madera','chapa','blanco','hormigon'].includes(mat);
    if(muro&&Math.max(w,d)>4){
      const n=Math.ceil(Math.max(w,d)/3.5);
      for(let i=0;i<n;i++){
        const f=(i+.5)/n-.5;
        this.B(x+(w>d?w*f:0),y,z+(w>d?0:d*f),w>d?w/n:w,h,w>d?d:d/n,mat,o);
      }
      return null;
    }
    let clave;
    if(muro||o.tramo){
      const [a,b]=this.tp(x,z);
      clave=[a,y+this.T.at(-1).y,b,w,h,d,mat].join('/');
    }
    if(this.modo==='cajas'){
      if(o.nc)return null;
      const q=super.B(x,y,z,w,h,d,mat,o.nv?o:{...o,nv:1});
      if(clave){
        q.muro=muro;q.tramo=o.tramo;
        if(apoyo)q.apoyo=Math.max(w,d);
        (this.paneles??=new Map()).set(clave,q);
      }
      return q;
    }
    const q=clave&&this.paneles?.get(clave);
    if(q){q.caras=null;if(q.apoyo&&!q.destruido)this.zocalo(x,z,w,d,q);}
    if(o.nv||o.cimiento)return null;
    if(q?.destruido)return null;
    const lote=q&&this.grp(mat),desde=lote?.i.length;
    const b=super.B(x,y,z,w,h,d,mat,o.nc?o:{...o,nc:1});
    if(q)(lote.secciones??=[]).push({q,desde,hasta:lote.i.length});
    return b;
  }
  G(geo,x,y,z,mat,o={}){if(this.modo==='cajas'){if(o.box)super.G(geo,x,y,z,mat,o);return;}super.G(geo,x,y,z,mat,o.box?{...o,box:0}:o);}
  // en la pasada de las cajas no hace falta dibujar nada
  grpVacio(){return{p:[],n:[],u:[],c:[],i:[],far:[]};}
  build(){
    const d=this.def,G=this.gen=preparaIsla(d.semilla,d.km);this.modo='cajas';this.vidrios=true;this.ventanas=[];this.puertas=[];
    this.half={x:G.half,z:G.half};this.def.half=this.half;this.H=G.H;this.res=G.res;this.alto=G.alto;
    this.edificios=[];this.botinSitios=[];
    // pueblos: un trozo cada uno; casas sueltas: trozos de 1 km
    const zona=new Map();const trozoDe=(x,z)=>{const k=Math.floor((x+G.half)/1024)*64+Math.floor((z+G.half)/1024);if(!zona.has(k)){this.empieza(Math.floor((x+G.half)/1024)*1024+512-G.half,Math.floor((z+G.half)/1024)*1024+512-G.half);zona.set(k,this.trozo);}return zona.get(k);};
    const porPueblo=G.pueblos.map(()=>[]);for(const e of G.edificios)(e.pueblo>=0?porPueblo[e.pueblo]:null)?.push(e);
    G.pueblos.forEach((p,i)=>{this.empieza(p.x,p.z);const t=this.trozo;t.r=p.R;t.mil=p.mil?p:null;t.lista=porPueblo[i];for(const e of t.lista)this.edificio(e);if(p.mil)this.muroBase(p);});
    for(const e of G.edificios)if(e.pueblo<0){const t=this.trozo=trozoDe(e.x,e.z);(t.lista||(t.lista=[])).push(e);this.edificio(e);}
    for(const b of G.puentes){const t=this.trozo=trozoDe(b.x,b.z);t.r=Math.max(t.r,Math.hypot(b.x-t.x,b.z-t.z)+b.L/2);(t.puentes||(t.puentes=[])).push(b);this.puente(b);}
    // campos, vallas, tendido, coches, ruinas, silos... (quita los arboles que caen en los campos) y su choque
    const PZ=paisaje(G);chocaPaisaje(this,PZ);
    // arboles y rocas: solo choque (se dibujan aparte con instancias)
    for(const a of G.arboles){
      const [x,y,z,h]=a;
      const tronco=this.B(x,y-.5,z,.55,h*.55+.5,.55,'madera',{nv:1});
      tronco.arbol=a;
    }// la caja de la roca cubre casi toda la piedra dibujada (antes 1,5 veces su tamaño y se metia uno por los lados)
    // con los modelos de roca, la caja es la de la roca dibujada (un poco mas estrecha para no tropezar con el aire)
    for(const[x,y,z,s]of G.rocas){const f=rocaForma(x,y,z,s);if(f)this.B(f.cx,f.suelo,f.cz,f.w*.86,f.y+(NAT.bb[f.n].max.y*f.k)-f.suelo-.05,f.d*.86,'roca',{nv:1});else this.B(x,y-.4,z,s*1.85,s*1.15,s*1.85,'roca',{nv:1});}
    // cristales y puertas: se apuntan en esta pasada; las caras se rehacen al acercarse y no las repiten
    this.vidrios=false;preparaVidrios(this);preparaPuertas(this);
    this.index();this.groups={...this.mats};return this;}
  edificio(e){const p0=this.puertas.length,v0=this.ventanas.length,d0=this.doors.length,o=construye(this,e,this.def.semilla);const E={...e,...o,id:this.edificios.length};
    for(let i=v0;i<this.ventanas.length;i++)this.ventanas[i].t=this.trozo;
    // puertas de paso (no los portones de las naves ni los huecos del muro de la base), abriendo hacia dentro
    for(let i=d0;i<this.doors.length;i++){const d=this.doors[i];if(d.w>1.6||d.h>2.6)continue;this.puertas.push({...d,id:this.puertas.length,t:this.trozo,dentro:Math.sign(d.nx?e.x-d.x:e.z-d.z)||1});}this.edificios.push(E);for(const p of o.sp)this.botinSitios.push({x:p[0],y:p[1],z:p[2],e:E.id,tier:e.tier});
    if(e.estructura){
      e.estructura.ventanas=this.ventanas.slice(v0);
      e.estructura.puertas=this.puertas.slice(p0);
    }
    // silueta para verla de lejos
    if(this.trozo.lod&&e.tipo!=="surtidor"){const dim={terminal:[23,13,17],radar:[10,21,10],casa:[10,8,6.4],casagrande:[12,10,6.4],bloque:[14,10,9.6],escuela:[24,14,6.4],central:[26,18,9],cabana:[6,5,2.8],nave:[18,12,6],hangar:[24,16,8],barracon:[16,8,3.2],torre:[4,4,10]}[e.tipo];let[w,d,h]=dim;if(e.r&1)[w,d]=[d,w];this.trozo.lod.push([e.x,e.y,e.z,w,h,d,e.tipo,e.estructura]);}}
  muroBase(p){const s=p.muro,h=3.2;for(const[ax,x,z]of[['x',p.x-s,p.z-s],['x',p.x-s,p.z+s],['z',p.x-s,p.z-s],['z',p.x+s,p.z-s]])this.wall(ax,x,z,s*2,h,.5,[[s,9,0,h],[s*.4,4,0,h]],'hormigon',p.y,{tint:[.8,.82,.78]});}
  puente(b){const L=b.L,y=b.y,w=9;this.push(b.x,b.z,b.eje==='x'?1:0,0);
    const hueco=Math.min(14,L*.5),ala=(L-hueco)/2;
    for(const lado of [-1,0,1]){
      const z=lado*(hueco+ala)/2,l=lado?ala:hueco,tramo=lado?null:b;
      this.B(0,y-.6,z,w,.6,l,'hormigon',{tint:[.8,.8,.78],tramo});
      for(const s of [-1,1])this.B(s*(w/2-.2),y,z,.4,1,l,'hormigon',{tint:[.75,.75,.72],tramo});
      if(lado)this.B(0,y-.02,z,w-1,.04,l,'asfalto',{nc:1});
    }
    for(let z=-L/2+12;z<L/2-6;z+=22)if(Math.abs(z)>hueco/2+1)this.B(0,-8,z,w*.7,y+7.4,2.2,'hormigon',{tint:[.7,.7,.68]});
    for(let z=-L/2+4;z<L/2-2;z+=8){if(Math.abs(z)<hueco/2+1.5)continue;
      this.B(0,y+.024,z,.16,.012,3,'blanco',{nc:1});
      for(const s of [-1,1])this.B(s*4.3,y+1,z,.28,.16,.35,'blanco',{nc:1});
    }
    this.pop();}
  // ---------- rejilla dispersa ----------
  index(){const h=this.half;this.ox=-h.x-8;this.oz=-h.z-8;this.gw=Math.ceil((h.x*2+16)/C);this.gd=Math.ceil((h.z*2+16)/C);
    this.idx=new Int32Array(this.gw*this.gd).fill(-1);this.cells=[];
    this.boxes.forEach((b,i)=>{b.id=i;b.q=0;this.celdas(b,l=>l.push(b),true);});this.stamp=0;}
  cel(x,z,crea){const k=z*this.gw+x;let i=this.idx[k];if(i<0){if(!crea)return null;i=this.idx[k]=this.cells.length;this.cells.push([]);}return this.cells[i];}
  celdas(b,f,crea=true){const c=(v,o,m)=>clamp((v-o)/C|0,0,m-1);for(let z=c(b.z0,this.oz,this.gd);z<=c(b.z1,this.oz,this.gd);z++)for(let x=c(b.x0,this.ox,this.gw);x<=c(b.x1,this.ox,this.gw);x++){const l=this.cel(x,z,crea);if(l)f(l);}return b;}
  pon(b){b.q=0;return this.celdas(b,l=>l.push(b),true);}
  quita(b){this.celdas(b,l=>{const i=l.indexOf(b);if(i>=0)l.splice(i,1);},false);}
  near(x,z,r,out){out.length=0;const s=++this.stamp,x0=clamp((x-r-this.ox)/C|0,0,this.gw-1),x1=clamp((x+r-this.ox)/C|0,0,this.gw-1),z0=clamp((z-r-this.oz)/C|0,0,this.gd-1),z1=clamp((z+r-this.oz)/C|0,0,this.gd-1);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){const k=this.idx[j*this.gw+i];if(k<0)continue;for(const b of this.cells[k])if(b.q!==s){b.q=s;out.push(b);}}return out;}
  // altura del terreno (mismos triangulos que la malla)
  h(x,z){return this.alto(x,z);}
  // como h, pero bajo tierra (dentro del búnker) o en el hueco de su escalera el terreno no cuenta
  ht(x,z,y){const L=this.bajoTierra;if(L)for(const o of L)if(x>o.x0&&x<o.x1&&z>o.z0&&z<o.z1&&y<o.y)return -1e9;return this.alto(x,z);}
  suelo(x,y,z){// lo mas alto bajo (x,y,z): terreno o una caja
    let g=this.ht(x,z,y);for(const b of this.near(x,z,.05,TMP))if(b.x0<=x&&b.x1>=x&&b.z0<=z&&b.z1>=z&&b.y1<=y+.05&&b.y1>g&&!b.veh)g=b.y1;return g;}
  normal(x,z,o){const e=2,a=this.h(x-e,z),b=this.h(x+e,z),c=this.h(x,z-e),d=this.h(x,z+e);o[0]=a-b;o[1]=2*e;o[2]=c-d;const l=Math.hypot(o[0],o[1],o[2]);o[0]/=l;o[1]/=l;o[2]/=l;return o;}
  ray(ox,oy,oz,dx,dy,dz,max=200,ignoraVehiculo=null){
    this.hitBox=null;let best=max,hit=false;const s=++this.stamp,ix=1/(dx||-1e-9),iy=1/(dy||1e-9),iz=1/(dz||-1e-9),n=this.hn||(this.hn=[0,0,0]);
    let cx=Math.floor((ox-this.ox)/C),cz=Math.floor((oz-this.oz)/C);const sx=dx>0?1:-1,sz=dz>0?1:-1;
    let tx=((cx+(dx>0?1:0))*C+this.ox-ox)*ix,tz=((cz+(dz>0?1:0))*C+this.oz-oz)*iz;const ddx=Math.abs(C*ix),ddz=Math.abs(C*iz);
    for(let k=0;k<400;k++){
      if(cx>=0&&cz>=0&&cx<this.gw&&cz<this.gd){const q=this.idx[cz*this.gw+cx];if(q>=0)for(const b of this.cells[q]){if(b.q===s||ignoraVehiculo&&b.veh===ignoraVehiculo)continue;b.q=s;
        const a0=(b.x0-ox)*ix,a1=(b.x1-ox)*ix,b0=(b.y0-oy)*iy,b1=(b.y1-oy)*iy,c0=(b.z0-oz)*iz,c1=(b.z1-oz)*iz;
        const nx=a0<a1?a0:a1,ny=b0<b1?b0:b1,nz=c0<c1?c0:c1,t0=Math.max(nx,ny,nz),t1=Math.min(a0>a1?a0:a1,b0>b1?b0:b1,c0>c1?c0:c1);
        if(t1>=t0&&t0>0&&t0<best){best=t0;this.hitBox=b;hit=true;n[0]=n[1]=n[2]=0;if(t0===nx)n[0]=-sx;else if(t0===ny)n[1]=dy>0?-1:1;else n[2]=-sz;}}}
      const t=Math.min(tx,tz);if(t>best)break;if(tx<tz){tx+=ddx;cx+=sx;}else{tz+=ddz;cz+=sz;}
      if((cx<0&&sx<0)||(cz<0&&sz<0)||(cx>=this.gw&&sx>0)||(cz>=this.gd&&sz>0))break;}
    // terreno: se avanza a pasos y se afina al cruzarlo
    const tt=this.rayTerreno(ox,oy,oz,dx,dy,dz,best);if(tt<best){best=tt;hit=true;this.hitBox=TERRENO;this.normal(ox+dx*tt,oz+dz*tt,n);}
    return hit?best:Infinity;}
  cruzaHoyo(ox,oz,dx,dz,max){const m=Math.min(max,3000),x1=ox+dx*m,z1=oz+dz*m;return this.bajoTierra.some(o=>Math.max(ox,x1)>o.x0-1&&Math.min(ox,x1)<o.x1+1&&Math.max(oz,z1)>o.z0-1&&Math.min(oz,z1)<o.z1+1);}
  // rayo contra el terreno cuando hay búnker: a pasos cortos y sin contar el terreno donde no lo hay
  rayHoyo(ox,oy,oz,dx,dy,dz,max){const f=t=>oy+dy*t-this.ht(ox+dx*t,oz+dz*t,oy+dy*t);if(f(0)<-.05)return 0;const paso=Math.max(1,this.res*.35);let a=0;
    for(let t=paso;;t+=paso){const tt=Math.min(t,max);if(f(tt)<0){let lo=a,hi=tt;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(f(m)<0)hi=m;else lo=m;}return hi;}if(tt>=max)return Infinity;a=tt;if(t>4000)return Infinity;}}
  rayTerreno(ox,oy,oz,dx,dy,dz,max){if(this.bajoTierra&&this.cruzaHoyo(ox,oz,dx,dz,max))return this.rayHoyo(ox,oy,oz,dx,dy,dz,max);if(oy-this.h(ox,oz)<-.05)return 0;const paso=Math.max(1.5,this.res*.5);let a=0,ya=oy-this.h(ox,oz);
    for(let t=paso;;t+=paso){const tt=Math.min(t,max),y=oy+dy*tt-this.h(ox+dx*tt,oz+dz*tt);if(y<0){let lo=a,hi=tt;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(oy+dy*m-this.h(ox+dx*m,oz+dz*m)<0)hi=m;else lo=m;}return hi;}
      if(tt>=max)return Infinity;a=tt;ya=y;
      // muy por encima del terreno se puede dar un salto mas largo
      if(y>40&&dy>=-.2)t+=Math.min(60,y*.5);}}
  // mueve un cuerpo: cajas como en los mapas pequeños y, ademas, el terreno y el agua
  move(e,dt){const p=e.pos,v=e.vel,k=e.escalaBR||1,r=e.r*k;let h=e.h*k,left=dt;
    while(left>1e-5){const d=Math.min(left,.02);left-=d;
      for(const ax of['x','z']){const dl=v[ax]*d;if(!dl)continue;const antes=p[ax];p[ax]+=dl;let up=0,block=false,lim=0;
        for(const b of this.near(p.x,p.z,r,TMP)){if(!(b.x1>p.x-r&&b.x0<p.x+r&&b.z1>p.z-r&&b.z0<p.z+r&&b.y1>p.y+.001&&b.y0<p.y+h))continue;if(b.veh&&b.veh===e.veh)continue;
          if(b.y1-p.y<=(b.esc?STEP*1.6:STEP)&&(e.ground||v.y<=0))up=Math.max(up,b.y1-p.y);else{const e0=dl>0?b[ax+'0']-r-.001:b[ax+'1']+r+.001;lim=block?(dl>0?Math.min(lim,e0):Math.max(lim,e0)):e0;block=true;}}
        // Recoger las piernas solo si cabe el cuerpo entero agachado.
        if(block&&e.player&&!e.ground&&h>1.25&&this.free(p.x,p.y,p.z,r,1.25)){
          e.h=1.25;h=e.h*k;e.crouch=true;block=false;
          // Al superar el alféizar, recuperar el impulso perdido contra la pared.
          if(v.y>=-1)v[ax]=Math.sign(dl)*Math.max(4.5,Math.abs(v[ax]));
        }
        if(!block&&up>0){if(this.free(p.x,p.y+up+.002,p.z,r,h)){p.y+=up+.001;e.stepUp=(e.stepUp||0)+up;if(v.y<0)v.y=0;}else{p[ax]-=dl;v[ax]=0;}}
        else if(block){const back=p[ax]-dl;p[ax]=dl>0?Math.max(back-.2,Math.min(lim,back+.0001)):Math.min(back+.2,Math.max(lim,back-.0001));v[ax]=0;}
        // cuestas demasiado empinadas: no se suben andando
        if(!block&&e.ground&&!e.nada){const t=this.ht(p.x,p.z,p.y),t0=ax==='x'?this.ht(antes,p.z,p.y):this.ht(p.x,antes,p.y);if(t-t0>Math.abs(dl)*1.3&&t>p.y-.05){p[ax]=antes;v[ax]=0;}}
        p[ax]=clamp(p[ax],-this.half.x+1,this.half.x-1);}
      v.y-=(this.lunar?6:20)*d;let ny=p.y+v.y*d;const was=e.ground;let baja=-1e9;e.ground=false;
      for(const b of this.near(p.x,p.z,r,TMP)){if(!(b.x1>p.x-r&&b.x0<p.x+r&&b.z1>p.z-r&&b.z0<p.z+r))continue;if(b.veh&&b.veh===e.veh)continue;
        if(v.y<=0&&b.y1<=p.y+.02&&ny<=b.y1){ny=b.y1;e.ground=true;}else if(v.y>0&&b.y0>=p.y+h-.05&&ny+h>b.y0){ny=b.y0-h-.001;v.y=0;}
        else if(v.y<=0&&was&&!e.jumped&&e.snap!==false&&b.y1<p.y&&p.y-b.y1<=STEP)baja=Math.max(baja,b.y1);}
      const t=this.ht(p.x,p.z,p.y);
      if(ny<=t){ny=t;e.ground=true;}
      if(!e.ground&&baja>-1e9){e.stepUp=(e.stepUp||0)-(p.y-baja);ny=baja;e.ground=true;}
      // cuesta abajo se sigue pegado al terreno
      if(!e.ground&&v.y<=0&&was&&!e.jumped&&e.snap!==false&&p.y-t<=STEP*1.6){ny=t;e.ground=true;}
      // agua: se nada en la superficie
      e.nada=ny<AGUA-1.25&&t>-1e8;if(e.nada){ny=AGUA-1.25;if(v.y<0)v.y=0;e.ground=true;}
      if(e.ground){if(v.y<-2)e.land=-v.y;if(v.y<-13&&!was&&!e.nada)e.golpeCaida=-v.y;v.y=0;}p.y=ny;}}
  // sin malla de navegacion global: los bots de Batalla real van por puntos de paso
  nav(){const G=this.gen;this.nodes=G.pueblos.map(p=>({x:p.x,y:p.y,z:p.z,ok:true}));this.W=0;}
  nodeAt(){return null;}
  path(){return null;}
  // ---------- dibujo ----------
  mat(name){const k='i'+name+this.q;if(MAT[k])return MAT[k];
    if(name==='kit'){const m=new THREE.MeshStandardMaterial({map:GEO_KIT.tex,roughness:.88,metalness:0,vertexColors:true});m.onBeforeCompile=s=>{sombraPersonajes(s);paredes(s);};m.customProgramCacheKey=()=>'islaP';return MAT[k]=m;}
    const t=pbr(name),m=new THREE.MeshStandardMaterial({map:t.map,normalMap:name==='blanco'?null:t.normalMap,roughnessMap:t.orm,roughness:1,metalness:t.metalness>.2?.8:0,vertexColors:true});
    // paredes con tono desigual y chorretones (desgaste.js); el metal y el cristal se quedan limpios
    const sucia=t.metalness<=.2&&!/vidrio|cristal/.test(name);m.onBeforeCompile=s=>{sombraPersonajes(s);if(sucia)paredes(s);};m.customProgramCacheKey=()=>sucia?'islaP':'isla';return MAT[k]=m;}
  finish(){
    const G=this.gen;this.raiz=new THREE.Group();this.scene.add(this.raiz);
    // los edificios no se mueven nunca: su posicion se calcula una vez al montarlos y no en cada fotograma (eran miles de piezas)
    {const r=this.raiz;r.matrixAutoUpdate=false;r.sucio=true;r.updateMatrixWorld=function(f){if(!this.sucio&&!f)return;this.sucio=false;THREE.Object3D.prototype.updateMatrixWorld.call(this,true);};}
    // edificios por trozos, con silueta simple para lejos
    for(const t of this.trozos){t.det=null;t.g=null;if(t.lod?.length){t.far=siluetas(t.lod);this.raiz.add(t.far);}}
    this.groups=null;this.modo='caras';
    this.terreno();this.agua();this.vegetacion();this.carreteras();this.paisajeV=montaPaisaje(this);this.ambienteV=montaAmbiente(this);
  }
  terreno(){const campos=mascaraCampos(this.gen),G=this.gen,M=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:0,map:detalle()});M.map.repeat.set(1,1);
    // malla lejana de todo el mapa (cada 4 muestras) y malla de detalle que sigue al jugador
    const far=mallaTerreno(G,0,0,G.N,4,true);this.tFar=new THREE.Mesh(far,M.clone());this.tFar.material.color.setRGB(1,1,1);this.tFar.receiveShadow=true;this.tFar.matrixAutoUpdate=false;
    this.cerca={u:{value:new THREE.Vector4(0,0,-1,0)}};const U=this.cerca.u;this.tFar.material.onBeforeCompile=s=>{s.uniforms.uCerca=U;s.vertexShader='varying vec3 vMundo;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvMundo=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='uniform vec4 uCerca;varying vec3 vMundo;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(uCerca.z>0.&&abs(vMundo.x-uCerca.x)<uCerca.z&&abs(vMundo.z-uCerca.y)<uCerca.z)discard;').replace('#include <map_fragment>','diffuseColor.rgb*=vec3(.52,.52,.45)*'+MANCHAS+';');};
    this.tFar.material.customProgramCacheKey=()=>'tfar';this.hoyoU={value:new THREE.Vector4(0,0,0,0)};const HU=this.hoyoU;M.onBeforeCompile=s=>{
      sombraPersonajes(s);
      // el hueco de la escalera del búnker: ahí no se dibuja el suelo
      s.uniforms.uHoyo=HU;s.vertexShader='varying vec2 vHoyo;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvHoyo=(modelMatrix*vec4(transformed,1.)).xz;');s.fragmentShader='uniform vec4 uHoyo;varying vec2 vHoyo;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(vHoyo.x>uHoyo.x&&vHoyo.x<uHoyo.z&&vHoyo.y>uHoyo.y&&vHoyo.y<uHoyo.w)discard;');
      // campos de cultivo: espigas, surcos y rastrojo segun la mascara
      s.uniforms.uCampos={value:campos};s.uniforms.uCampoH={value:G.half};s.uniforms.uCampoS={value:G.S};
      s.fragmentShader='uniform sampler2D uCampos;uniform float uCampoH,uCampoS;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec3 grano=texture2D(map,vMapUv).rgb;
        diffuseColor.rgb*=mix(grano,vec3(.52,.52,.45),smoothstep(24.,115.,length(vViewPosition)))*${MANCHAS};
      `+SURCOS);
    };M.customProgramCacheKey=()=>'tcerca';
    this.scene.add(this.tFar);this.tMat=M;this.tCerca=null;this.cercaC=null;}
  // El suelo cercano va en cuadrados de unos 300 m: los que quedan fuera de la vista no se dibujan, y cuanto mas lejos menos
  // detalle (todo el detalle hasta 300 m, la mitad hasta 800 y una cuarta parte mas alla). Antes era una sola malla de 2,4 km
  // con todo el detalle que se dibujaba entera aunque miraras al cielo. Un faldon en cada borde tapa las rendijas entre niveles.
  // La altura también cuenta: desde el avión o cayendo (a más de 120 m del suelo) todo va con el detalle de la malla lejana, así
  // los trozos no cambian de detalle sin parar mientras se vuela (eso hacía parpadear la orilla de la playa).
  trozosSuelo(x,z,y=0){const G=this.gen,[i0,j0,L]=this.cercaR,l=L/8,T=this.tSuelo||(this.tSuelo=new Map()),ve=this.ultimaRegion===this.cercaR?null:new Set();let cambios=0;const alto=Math.max(0,y-this.h(x,z));
    for(let ti=i0;ti<i0+L;ti+=l)for(let tj=j0;tj<j0+L;tj+=l){const w=l,hh=l,x0=-G.half+ti*G.res,z0=-G.half+tj*G.res;
      const d=Math.hypot(Math.max(0,x0-x,x-(x0+w*G.res)),Math.max(0,z0-z,z-(z0+hh*G.res)),alto);let p=alto>120?4:d<300?1:d<800?2:4;
      const k=ti*(G.N+1)+tj;ve?.add(k);const t=T.get(k);if(t&&(t.p===p||cambios>=2))continue;if(t)cambios++;
      const m=new THREE.Mesh(mallaTerreno(G,ti,tj,w,p,false),this.tMat);m.receiveShadow=true;m.matrixAutoUpdate=false;this.scene.add(m);
      if(t){t.m.geometry.dispose();t.m.removeFromParent();}T.set(k,{m,p});}
    if(!ve)return;
    this.ultimaRegion=this.cercaR;
    for(const[k,t]of T)if(!ve.has(k)){t.m.geometry.dispose();t.m.removeFromParent();T.delete(k);}}
  // la zona de detalle se recoloca cuando el jugador se aleja de su centro
  actualiza(cam,camara){const G=this.gen,x=cam.x,z=cam.z,L=Math.floor(Math.min(G.N,Math.round(2400/G.res))/32)*32,paso=Math.round(600/G.res)*G.res;
    const cx=Math.round(x/paso)*paso,cz=Math.round(z/paso)*paso;
    if(!this.cercaC||this.cercaC[0]!==cx||this.cercaC[1]!==cz){this.cercaC=[cx,cz];// en múltiplos de 4 muestras, como la malla lejana: así la costa sale igual en las dos y no salta al recolocarse
      const i0=clamp(Math.round((cx+G.half)/G.res)-L/2,0,G.N-L)&~3,j0=clamp(Math.round((cz+G.half)/G.res)-L/2,0,G.N-L)&~3;
      this.cercaR=[i0,j0,L];const h=L*G.res/2-G.res*4;this.cerca.u.value.set(-G.half+(i0+L/2)*G.res,-G.half+(j0+L/2)*G.res,h,0);}
    this.trozosSuelo(x,z,cam.y);
    // edificios: detalle cerca (se monta al acercarse, de uno en uno) y silueta lejos
    let hecho=false;for(const t of this.trozos){const d=Math.hypot(t.x-x,t.z-z)-t.r;
      if(d<700&&!t.det&&!hecho&&!this.lento){this.monta(t);hecho=true;}
      if(d>1600&&t.det){for(const e of t.lista||[])if(e.estructura)e.estructura.tramos=[];for(const m of t.det.children){m.geometry.dispose();if(m.isInstancedMesh)m.dispose();}t.det.removeFromParent();t.det=null;t.vidrio=t.puertasM=t.puertasB=null;}
      const det=!!t.det&&d<700&&t.det.userData.listo!==false;if(t.det)t.det.visible=det;if(t.far)t.far.visible=!det&&d<5200;}
    this.prado?.(cam);
    this.paisajeV?.(cam);this.ambienteV?.(cam,!this.lento);
    for(const t of this.arbolesT||[]){
      const d2=(t.x-x)**2+(t.z-z)**2;
      t.m.visible=d2<2100**2;t.m.geometry=d2<350**2?t.cerca:t.lejos;
    }
    for(const t of this.rocasT||[])t.m.visible=(t.x-x)**2+(t.z-z)**2<1500**2;
    this.arbolesCerca(x,z);this.arbolesVista(camara);}
  // los arboles de cerca se miran uno a uno cada fotograma: solo se dibujan los que caen dentro de la vista (como en el video)
  arbolesVista(c){if(!c||!this.acLista)return;const F=this.acF||(this.acF=new THREE.Frustum()),M=this.acM||(this.acM=new THREE.Matrix4());c.updateMatrixWorld();M.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);F.setFromProjectionMatrix(M);
    // Las matrices son fijas hasta que arbolesCerca reconstruye la lista.
    for(const[pz,L]of this.acLista){
      let n=0,cambio=false;
      for(const q of L)if(F.intersectsSphere(q.s)){
        if(q.slot!==n){for(const m of pz)m.setMatrixAt(n,q.M);cambio=true;}
        q.slot=n++;
      }else q.slot=-1;
      for(const m of pz){m.count=n;if(cambio)m.instanceMatrix.needsUpdate=true;}
    }
  }
  rocasModelo(){const G=this.gen,M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),c=new THREE.Color(),grupos=new Map();
    for(const r of G.rocas){const f=rocaForma(...r);const k=f.n+'|'+Math.floor((r[0]+G.half)/256)+','+Math.floor((r[2]+G.half)/256);if(!grupos.has(k))grupos.set(k,[]);grupos.get(k).push(f);}
    this.rocasT=[];for(const[k,L]of grupos){const n=k.split('|')[0];let cx=0,cz=0;
      for(const{g,mat}of NAT.m[n]){const m=new THREE.InstancedMesh(g,mat,L.length);L.forEach((f,i)=>{const t=.75+azar(f.x,f.z,4)*.4;m.setMatrixAt(i,M4.compose(P.set(f.x,f.y,f.z),Q.setFromAxisAngle(UP,f.yaw),S.set(f.k,f.k,f.k)));m.setColorAt(i,c.setRGB(t,t,t*.97));});
        m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();this.scene.add(m);L.forEach(f=>{cx+=f.x;cz+=f.z;});this.rocasT.push({m,x:cx/L.length,z:cz/L.length});cx=cz=0;}}}
  // Arboles de cerca: los que quedan a menos de 120 m se cambian por los modelos de Quaternius (el de lejos se esconde en su malla)
  arbolesCerca(x,z){if(!NAT.listo||!this.gen.arboles.length)return;const n=performance.now();if(n-(this.acT||0)<250)return;this.acT=n;const G=this.gen,R=120;
    if(!this.acG){this.acG=new Map();G.arboles.forEach((a,i)=>{const k=Math.floor(a[0]/64)*4096+Math.floor(a[2]/64);if(!this.acG.has(k))this.acG.set(k,[]);this.acG.get(k).push(i);});
      this.acPool=new Map();this.acYa=new Set();}
    const ve=new Set(),cx=Math.floor(x/64),cz=Math.floor(z/64),r=Math.ceil(R/64);
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)for(const t of this.acG.get((cx+i)*4096+cz+j)||[]){const a=G.arboles[t];if(!a.talado&&a.ref&&Math.hypot(a[0]-x,a[2]-z)<R)ve.add(t);}
    let igual=ve.size===this.acYa.size;if(igual)for(const t of ve)if(!this.acYa.has(t)){igual=false;break;}if(igual)return;
    const M4=new THREE.Matrix4(),Z=new THREE.Matrix4().makeScale(0,0,0),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),toca=new Set();
    for(const t of this.acYa)if(!ve.has(t)){const a=G.arboles[t],[m,i,an,yaw]=a.ref;if(a.talado)continue;m.setMatrixAt(i,M4.compose(P.set(a[0],a[1],a[2]),Q.setFromAxisAngle(UP,yaw),S.set(an,a[3]/10,an)));toca.add(m);}
    const por=new Map();for(const t of ve){const a=G.arboles[t],L=a[4]?PINOS:ARBOLES,nm=L[Math.floor(azar(a[0],a[2],7)*L.length)];if(!por.has(nm))por.set(nm,[]);por.get(nm).push(t);}
    for(const t of ve)if(!this.acYa.has(t)){const[m,i]=G.arboles[t].ref;m.setMatrixAt(i,Z);toca.add(m);}
    for(const m of toca)m.instanceMatrix.needsUpdate=true;this.acYa=ve;
    for(const[nm,pz]of this.acPool)if(!por.has(nm))for(const m of pz)m.count=0;this.acLista=[];
    for(const[nm,L]of por){let pz=this.acPool.get(nm);if(!pz||pz[0].instanceMatrix.count<L.length){for(const m of pz||[]){m.removeFromParent();m.dispose();}
        pz=NAT.m[nm].map(({g,mat})=>{const m=new THREE.InstancedMesh(g,mat,Math.max(64,L.length*2));m.castShadow=m.receiveShadow=true;this.scene.add(m);return m;});this.acPool.set(nm,pz);}
      const bb=NAT.bb[nm],alto=bb.max.y-bb.min.y;
      // cada arbol con su matriz y su esfera; arbolesVista elige cada fotograma los que se ven
      const lista=L.map(t=>{const a=G.arboles[t],[,,an,yaw]=a.ref,k=a[3]/alto;return{M:new THREE.Matrix4().compose(P.set(a[0],a[1]-.15-bb.min.y*k,a[2]),Q.setFromAxisAngle(UP,yaw),S.set(k*an,k,k*an)),s:new THREE.Sphere(new THREE.Vector3(a[0],a[1]+a[3]/2,a[2]),a[3]*.75+8)};});// +8 m: que no desaparezca la sombra de los que tienes justo al lado
      this.acLista.push([pz,lista]);for(const m of pz){lista.forEach((q,i)=>{q.slot=i;m.setMatrixAt(i,q.M);});m.count=lista.length;m.instanceMatrix.needsUpdate=true;m.frustumCulled=false;}}}
  // monta antes de jugar una zona de cada tipo para que sus materiales se compilen en la pantalla de carga y no en pleno vuelo
  precalienta(cam){if(cam)this.actualiza(cam);const T=this.trozos.filter(t=>!t.det),uno=f=>{const t=T.find(f);if(t&&!t.det)this.monta(t);};
    uno(t=>t.mil);uno(t=>t.puentes?.length);uno(t=>!t.mil&&!t.puentes&&t.lista?.some(e=>e.pueblo<0));
    const p=T.filter(t=>!t.mil&&t.lista?.some(e=>e.pueblo>=0)).sort((a,b)=>b.lista.length-a.lista.length)[0];if(p&&!p.det)this.monta(p);}
  // caras de los edificios de una zona
  actualizaSilueta(t){
    if(!t.far)return;
    const vieja=t.far;
    t.far=siluetas(t.lod.filter(q=>!q[7]?.caida));t.far.visible=vieja.visible;
    vieja.removeFromParent();this.raiz.add(t.far);
    for(const m of vieja.children){m.geometry.dispose();m.material.dispose();}
  }
  monta(t){this.doors.length=0;this.modo='caras';this.trozo=t;t.g={};for(const e of t.lista||[])construye(this,e,this.def.semilla);if(t.mil)this.muroBase(t.mil);for(const b of t.puentes||[])this.puente(b);
    t.det=new THREE.Group();this.raiz.add(t.det);montaVidrios(this,t);montaPuertas(this,t);
    for(const name in t.g){const g=t.g[name];if(!g.p.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));geo.setIndex(g.p.length/3>65535?new THREE.Uint32BufferAttribute(g.i,1):new THREE.Uint16BufferAttribute(g.i,1));geo.computeBoundingSphere();
      for(const {casa,...rango} of g.casas||[])casa.tramos.push({geo,material:name,...rango});
      for(const {q,desde,hasta} of g.secciones||[])(q.caras??=[]).push({indice:geo.index,desde,hasta});
      const m=new THREE.Mesh(geo,this.mat(name));m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;t.det.add(m);}
    for(const e of t.lista||[])if(e.estructura?.caida)escombros(e.estructura);
    t.det.matrixAutoUpdate=false;this.raiz.sucio=true;t.g=null;this.alMontar?.(t.det);}
  agua(){const g=new THREE.PlaneGeometry(40000,40000,1,1).rotateX(-Math.PI/2);const m=new THREE.MeshStandardMaterial({color:'#226578',roughness:.19,metalness:.08,transparent:true,opacity:.82,normalMap:olasTex(),normalScale:new THREE.Vector2(.32,.32)});m.normalMap=m.normalMap.clone();m.normalMap.repeat.set(6600,6600);m.normalMap.needsUpdate=true;
    // Reflejo del cielo rasante y dos frentes de ondas de distinta longitud.
    const tiempo={value:0};this.anim.push(t=>tiempo.value=t);
    // fondo bajo el agua: el relieve en una textura pequeña (altura de -8 a 8 m en un byte) para aclarar
    // la orilla, dejar ver el fondo donde cubre poco y pintar la espuma que rompe contra la costa
    const G=this.gen,M=G.N+1,F=new Uint8Array(M*M);for(let k=0;k<M*M;k++)F[k]=clamp((G.H[k]-AGUA+8)/16*255,0,255);
    const fondo=new THREE.DataTexture(F,M,M,THREE.RedFormat,THREE.UnsignedByteType);fondo.minFilter=fondo.magFilter=THREE.LinearFilter;fondo.needsUpdate=true;this.fondoAgua=fondo;
    m.onBeforeCompile=shader=>{
      shader.uniforms.brTiempo=tiempo;shader.uniforms.brFondo={value:fondo};shader.uniforms.brIsla={value:new THREE.Vector2(G.half+G.res/2,G.res*M)};
      shader.vertexShader='varying vec2 vAguaW;\n'+shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvAguaW=(modelMatrix*vec4(transformed,1.)).xz;');
      shader.fragmentShader='uniform float brTiempo;uniform sampler2D brFondo;uniform vec2 brIsla;varying vec2 vAguaW;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 uvF=(vAguaW+brIsla.x)/brIsla.y;float hondo=8.;
          if(uvF.x>0.&&uvF.y>0.&&uvF.x<1.&&uvF.y<1.)hondo=8.-texture2D(brFondo,uvF).r*16.;
          float poco=1.-smoothstep(0.,5.,hondo);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.52,.5),poco*.75);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.27,.36),smoothstep(3.,8.,hondo)*.45);// más oscura donde cubre mucho
          diffuseColor.a*=mix(.5,1.,smoothstep(0.,3.,hondo));
          diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(5.,7.9,hondo));// en lo hondo (y fuera del mapa, donde no hay fondo) el agua tapa: si no, el borde de la isla se veia como una raya`)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          // ondas de varios tamaños y direcciones para que no se vea la textura repetida; las pequeñas se apagan a lo lejos
          // (son las que formaban la cuadrícula) y de cerca se añade un rizo fino
          float aDist=length(vViewPosition),aLejos=smoothstep(2.,12.,aDist),aCerca=1.-smoothstep(4.,40.,aDist);
          normal=normalize(mix(normal,nonPerturbedNormal,aLejos));// la textura base se repite cada 6 m y formaba una cuadricula: solo se deja a pocos metros
          vec2 o1=texture2D(normalMap,vAguaW*.027+vec2(.012,.007)*brTiempo).rg-.5;
          vec2 o2=texture2D(normalMap,mat2(.8,-.6,.6,.8)*vAguaW*.09-vec2(.02,.035)*brTiempo).rg-.5;
          vec2 o3=texture2D(normalMap,mat2(.6,.8,-.8,.6)*vAguaW*1.1+vec2(.06,-.04)*brTiempo).rg-.5;
          vec2 ondas=texture2D(normalMap,vNormalMapUv.yx*2.7-vec2(.045,.018)*brTiempo).rg-.5;
          normal=normalize(normal+vec3(ondas*.12*aCerca+o2*.17+o1*.24+o3*.1*aCerca,0.));
        `).replace('#include <opaque_fragment>',`
          float reflejo=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight=mix(outgoingLight,vec3(.39,.64,.78),.08+.68*reflejo);
          // espuma: una franja pegada a la orilla y olas que llegan y se deshacen
          float rizo=texture2D(normalMap,vAguaW*.06+vec2(.02,.013)*brTiempo).g;
          float ola=smoothstep(.55,1.,sin(hondo*4.2-brTiempo*1.6+rizo*3.)*.5+.5)*(1.-smoothstep(.2,1.6,hondo));
          float espuma=clamp((1.-smoothstep(0.,.6,hondo))*.95+ola*.85,0.,1.)*smoothstep(.2,.55,rizo+.26)*step(0.,hondo);// franja mas ancha: antes casi no se veia
          outgoingLight=mix(outgoingLight,vec3(.86,.9,.9),espuma*.75);
          #include <opaque_fragment>
        `);
    };
    const a=new THREE.Mesh(g,m);a.position.y=AGUA;a.matrixAutoUpdate=false;a.updateMatrix();a.renderOrder=2;this.scene.add(a);this.aguaM=m;this.anim.push(t=>{m.normalMap.offset.set(t*.004,t*.003);});}
  vegetacion(){
    const G=this.gen,grupos=new Map(),formas=[false,true].map(tipo=>[arbol(tipo,false),arbol(tipo,true)]);
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94});
    for(const a of G.arboles){
      // grupos de 128 m: cuanto mas pequeños, mas se quedan sin dibujar los que no se ven
      const k=Math.floor((a[0]+G.half)/128)*128+Math.floor((a[2]+G.half)/128)+a[4]*100000;
      if(!grupos.has(k))grupos.set(k,[]);grupos.get(k).push(a);
    }
    this.arbolesT=[];this.prado=pradera(this);
    const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),Sc=new THREE.Vector3();
    const tono=new THREE.Color(),rango=rng(G.seed+17);
    for(const [k,L] of grupos){
      const [lejos,cerca]=formas[k>=100000?1:0],m=new THREE.InstancedMesh(lejos,mat,L.length);
      let cx=0,cz=0;
      L.forEach(([x,y,z,h],i)=>{
        const ancho=.82+rango()*.36,luz=.79+rango()*.39;
        Q.setFromEuler(E.set(0,x*7.1+z,0));
        m.setMatrixAt(i,M4.compose(P.set(x,y,z),Q,Sc.set(ancho,h/10,ancho)));L[i].ref=[m,i,ancho,x*7.1+z];
        m.setColorAt(i,tono.setRGB(luz*(.84+rango()*.4),luz,luz*(.84+rango()*.18)));
        cx+=x;cz+=z;
      });
      m.castShadow=m.receiveShadow=true;m.computeBoundingSphere();m.boundingSphere.radius+=3;
      this.scene.add(m);this.arbolesT.push({m,cerca,lejos,x:cx/L.length,z:cz/L.length});
    }
    // rocas: modelos de Quaternius y Kenney por cuadros de 1 km (se dejan de dibujar lejos); sin ellos, las de antes
    if(G.rocas.length&&NAT.listo)this.rocasModelo();
    else if(G.rocas.length){const r=new THREE.IcosahedronGeometry(1,1),p=r.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.2*Math.sin(x*4+z*3)+.12*Math.cos(y*5);p.setXYZ(i,x*k,y*k*.75,z*k);}r.computeVertexNormals();
      const m=new THREE.InstancedMesh(r,this.mat('roca'),G.rocas.length);const c=new THREE.Color('#b2a898');G.rocas.forEach(([x,y,z,s],i)=>{M4.compose(P.set(x,y+s*.2,z),Q.setFromEuler(E.set(.12*Math.sin(z),x*3,.16*Math.cos(x))),Sc.set(s,s,s*.89));m.setMatrixAt(i,M4);m.setColorAt(i,c.clone().multiplyScalar(.7+rango()*.45));});
      m.castShadow=m.receiveShadow=true;const colores=[];
      for(let i=0;i<p.count;i++){
        const musgo=ss(.14,.66,p.getY(i)+.15*Math.sin(p.getX(i)*8));
        colores.push(.85-.43*musgo,.83-.14*musgo,.81-.58*musgo);
      }
      r.setAttribute('color',new THREE.Float32BufferAttribute(colores,3));this.scene.add(m);}}
  carreteras(){const G=this.gen,P=[],U=[],Ix=[],Cc=[],AP=[],AU=[],AI=[];
    // acera de baldosas (malla aparte, uv en metros: una baldosa de 50 cm)
    const acera=(L,ancho,sube)=>{const b=AP.length/3;for(let k=0;k<L.length;k++){const a=L[Math.max(0,k-1)],c=L[Math.min(L.length-1,k+1)],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,[x,z]=L[k];
      for(const s of[-1,1]){const X=x+nx*ancho/2*s,Z=z+nz*ancho/2*s;const y=Math.max(this.h(X,Z),this.h(x,z))+sube;AP.push(X,y,Z);AU.push(X/4,Z/4);}
      if(k){const i=b+(k-1)*2;AI.push(i,i+1,i+2,i+1,i+3,i+2);}}};
    const cinta=(L,ancho,col,sube=.07)=>{const b=P.length/3;let acc=0;for(let k=0;k<L.length;k++){const a=L[Math.max(0,k-1)],c=L[Math.min(L.length-1,k+1)],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,[x,z]=L[k];if(k)acc+=Math.hypot(x-L[k-1][0],z-L[k-1][1]);
      for(const s of[-1,1]){const X=x+nx*ancho/2*s,Z=z+nz*ancho/2*s;let y=this.h(X,Z);const mid=this.h(x,z);y=Math.max(y,mid)+sube;P.push(X,y,Z);U.push(s<0?0:1,acc/ancho);Cc.push(...col);}
      if(k){const i=b+(k-1)*2;Ix.push(i,i+1,i+2,i+1,i+3,i+2);}}};
    // las carreteras se trocean donde pasan por un puente (alli hay tablero)
    // lineas blancas de borde y discontinua en el centro, como en las carreteras de Erangel
    const desplaza=(L,o)=>L.map((q,k)=>{const a=L[Math.max(0,k-1)],c=L[Math.min(L.length-1,k+1)],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1;return[q[0]-dz/l*o,q[1]+dx/l*o];});
    const tramo=L=>{cinta(L,7.5,[.36,.37,.39]);for(const o of[-3.2,3.2])cinta(desplaza(L,o),.14,[.86,.86,.82],.085);
      let acc=0;for(let k=1;k<L.length;k++){const[x,z]=L[k-1],[u,v]=L[k],l=Math.hypot(u-x,v-z);for(let t=(6-acc%12+12)%12;t<l;t+=12){const a=t/l,b=Math.min(1,(t+4)/l);cinta([[lerp(x,u,a),lerp(z,v,a)],[lerp(x,u,b),lerp(z,v,b)]],.13,[.86,.86,.82],.085);}acc+=l;}};
    for(const c of G.carreteras){let L=[];for(const q of c.P){const enP=G.puentes.some(b=>b.c===c&&Math.hypot(b.x-q[0],b.z-q[1])<b.L/2-16);if(enP){if(L.length>1)tramo(L);L=[];}else L.push(q);}if(L.length>1)tramo(L);}
    for(const L of G.calles){const pts=[];const n=Math.ceil(Math.hypot(L[1][0]-L[0][0],L[1][1]-L[0][1])/8);for(let i=0;i<=n;i++)pts.push([lerp(L[0][0],L[1][0],i/n),lerp(L[0][1],L[1][1],i/n)]);// Aceras a ambos lados y marcas discontinuas en el centro.
      const nivel=L[0][0]===L[1][0]?.11:.13;
      acera(pts,10.4,.08);
      cinta(pts,7.2,[.31,.33,.36],nivel);
      for(const o of[-3.66,3.66])cinta(desplaza(pts,o),.24,[.66,.65,.62],nivel+.012);// bordillo de hormigon entre la calzada y la acera
      for(let j=1;j<pts.length;j++){
        const [x,z]=pts[j-1],[u,v]=pts[j];
        cinta([[x,z],[lerp(x,u,.42),lerp(z,v,.42)]],.16,[1,.86,.54],.16);
      }
    }
    // pasos de cebra en los cuatro lados de cada cruce de los pueblos
    for(const[X,Y]of G.paisaje?.cruces||[])for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]])for(let o=-3;o<=3;o+=1){const px=-dz*o,pz=dx*o;
      cinta([[X+dx*4.4+px,Y+dz*4.4+pz],[X+dx*6.9+px,Y+dz*6.9+pz]],.5,[.9,.9,.86],.17);}
    for(const e of this.edificios){
      if(e.pueblo<0||G.pueblos[e.pueblo].mil)continue;
      const [x,,z]=e.puerta,p=G.pueblos[e.pueblo],dir=e.r===2?-1:1;
      const borde=p.z+36*Math.round((e.z-p.z)/36)+dir*18;
      cinta([[x,z-dir*2],[x,borde-dir*4]],1.85,[.76,.66,.49],.06);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(Cc,3));g.setIndex(Ix);g.computeVertexNormals();
    const t=pbr('asfalto'),m=new THREE.MeshStandardMaterial({map:t.map,roughness:.92,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.onBeforeCompile=s=>sombraPersonajes(s);
    const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.matrixAutoUpdate=false;this.scene.add(me);
    if(AP.length){const ga=new THREE.BufferGeometry();ga.setAttribute('position',new THREE.Float32BufferAttribute(AP,3));ga.setAttribute('uv',new THREE.Float32BufferAttribute(AU,2));ga.setIndex(AI);ga.computeVertexNormals();
      const tb=pbr('baldosa'),ma=new THREE.MeshStandardMaterial({map:tb.map,normalMap:tb.normalMap,roughness:.86,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});ma.onBeforeCompile=s=>sombraPersonajes(s);
      const mA=new THREE.Mesh(ga,ma);mA.receiveShadow=true;mA.matrixAutoUpdate=false;this.scene.add(mA);}}
  dispose(){super.dispose();}
}
const VACIO={get p(){return[];},get n(){return[];},get u(){return[];},get c(){return[];},get i(){return[];}},TMP=[],MAT={},TERRENO={m:'roca',terreno:1,x0:0,x1:0,y0:0,y1:0,z0:0,z1:0};
// color del terreno: arena en la costa, hierba variada, tierra en los pueblos y roca en las pendientes
function colorTerreno(G,x,z,y,n,out,pueblos=G.pueblos){const pend=1-n;let r,g,b;const v=Math.sin(x*.013+z*.007)*.5+Math.sin(x*.0021-z*.0037)*.5;
  if(y<.6){r=.36;g=.34;b=.28;}else if(y<3.2){const k=ss(1.6,3.2,y);r=lerp(.78,.36,k);g=lerp(.7,.46,k);b=lerp(.52,.22,k);}
  else{const seco=.5+.24*Math.cos(x*.041+z*.024)+.26*Math.sin(z*.049-x*.015);
    r=.18+seco*.21+v*.064;g=.33+seco*.087+v*.064;b=.13+seco*.014+v*.034;if(y>60){const k=ss(60,95,y);r=lerp(r,.42,k);g=lerp(g,.43,k);b=lerp(b,.3,k);}}
  // pueblos: cesped de jardin con calvas de tierra (antes todo era tierra clara y los solares parecian a medio hacer); las bases militares, tierra
  for(const p of pueblos){if(Math.abs(p.x-x)>=p.R*1.3)continue;const d=Math.hypot(p.x-x,p.z-z);if(d<p.R*1.3){const k=ss(p.R*1.3,p.R*.7,d)*.65,m=p.mil?0:clamp(.62+.5*Math.sin(x*.083+z*.047)*Math.sin(z*.101-x*.031),0,1);
    let tr=lerp(.46,.25,m),tg=lerp(.42,.35,m),tb=lerp(.32,.16,m);
    // base militar: tierra apisonada con manchas de grava gris y de hierba seca (antes era una explanada lisa de un solo color)
    if(p.mil){const h=clamp(.5+.75*Math.sin(x*.13+z*.07)*Math.sin(z*.15-x*.05)+.25*Math.sin(x*.29+z*.23),0,1),gr=ss(.5,.75,.5+.5*Math.sin(x*.09-z*.11+1.7)*Math.cos(z*.07+x*.04));
      tr=lerp(lerp(.5,.37,h),.41,gr);tg=lerp(lerp(.45,.39,h),.4,gr);tb=lerp(lerp(.34,.2,h),.37,gr);}
    const km=p.mil?Math.min(.9,k*1.4):k;r=lerp(r,tr,km);g=lerp(g,tg,km);b=lerp(b,tb,km);}}
  if(pend>.18){const k=ss(.18,.42,pend);r=lerp(r,.45,k);g=lerp(g,.43,k);b=lerp(b,.4,k);}out[0]=r;out[1]=g;out[2]=b;}
// colores de todas las muestras, calculados una vez
function colores(G){if(G.COL)return G.COL;const NN=G.N+1,C=new Float32Array(NN*NN*3),c=[0,0,0],H=G.H,e=G.res*2;
  // Solo estos pueblos pueden teñir alguna muestra de la fila.
  for(let j=0;j<NN;j++){
    const z=-G.half+j*G.res,pueblos=G.pueblos.filter(p=>Math.abs(p.z-z)<p.R*1.3);
    for(let i=0;i<NN;i++){const a=H[j*NN+Math.max(0,i-1)],b=H[j*NN+Math.min(G.N,i+1)],cc=H[Math.max(0,j-1)*NN+i],d=H[Math.min(G.N,j+1)*NN+i],ny=e/Math.hypot(a-b,e,cc-d);colorTerreno(G,-G.half+i*G.res,z,H[j*NN+i],ny,c,pueblos);C.set(c,(j*NN+i)*3);}
  }
  // Variación de humedad y sombra difusa bajo las copas, también desde el avión.
  const humedad=ruido(G.seed+341);
  for(let j=0;j<NN;j++)for(let i=0;i<NN;i++){
    const k=j*NN+i;if(H[k]<3)continue;
    const t=humedad.fbm(i*G.res/92,j*G.res/92,3);
    C[k*3]*=1+t*.86;C[k*3+1]*=1+t*.41;C[k*3+2]*=1+t*.26;
  }
  for(const [x,,z,h] of G.arboles){
    const u=(x+G.half)/G.res,v=(z+G.half)/G.res;
    for(let i=Math.floor(u);i<=Math.ceil(u);i++)for(let j=Math.floor(v);j<=Math.ceil(v);j++){
      const peso=(1-Math.abs(i-u))*(1-Math.abs(j-v)),k=(j*NN+i)*3;
      for(let q=0;q<3;q++)C[k+q]*=1-peso*h*.047;
    }
  }
  pintaCampos(G,C);
  return G.COL=C;}
// Todos los parches de la misma resolución tienen los mismos triángulos.
const indicesTerreno=new Map();
function mallaTerreno(G,i0,j0,L,paso,sinFaldon){const n=Math.floor(L/paso),V=(n+1)*(n+1),P=new Float32Array((V+(sinFaldon?0:4*(n+1)))*3),Nn=new Float32Array(P.length),Cl=new Float32Array(P.length),U=new Float32Array(P.length/3*2),H=G.H,NN=G.N+1,nrm=[0,0,0];
  const clave=sinFaldon?-n:n,I=indicesTerreno.get(clave)||[];
  const nor=(i,j)=>{const a=H[j*NN+Math.max(0,i-1)],b=H[j*NN+Math.min(G.N,i+1)],cc=H[Math.max(0,j-1)*NN+i],d=H[Math.min(G.N,j+1)*NN+i],e=G.res*2;const x=a-b,y=e,z=cc-d,l=Math.hypot(x,y,z);nrm[0]=x/l;nrm[1]=y/l;nrm[2]=z/l;return nrm;};
  const COL=colores(G);let k=0;const put=(i,j,y)=>{const X=-G.half+i*G.res,Z=-G.half+j*G.res;P[k*3]=X;P[k*3+1]=y;P[k*3+2]=Z;const q=nor(i,j);Nn.set(q,k*3);const o=(j*NN+i)*3;Cl[k*3]=COL[o];Cl[k*3+1]=COL[o+1];Cl[k*3+2]=COL[o+2];U[k*2]=X/7;U[k*2+1]=Z/7;return k++;};
  for(let b=0;b<=n;b++)for(let a=0;a<=n;a++){const i=i0+a*paso,j=j0+b*paso;put(i,j,H[j*NN+i]);}
  if(Array.isArray(I))for(let b=0;b<n;b++)for(let a=0;a<n;a++){const q=b*(n+1)+a;I.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2);}
  if(!sinFaldon){// faldon hacia abajo en los bordes para que no se vean rendijas con la malla lejana
    const borde=[];for(let a=0;a<=n;a++)borde.push([a,0]);for(let b=1;b<=n;b++)borde.push([n,b]);for(let a=n-1;a>=0;a--)borde.push([a,n]);for(let b=n-1;b>0;b--)borde.push([0,b]);
    const base=k;for(const[a,b]of borde){const i=i0+a*paso,j=j0+b*paso;put(i,j,H[j*NN+i]-25);}const m=borde.length;if(Array.isArray(I))for(let s=0;s<m;s++){const[a,b]=borde[s],[a2,b2]=borde[(s+1)%m],p=b*(n+1)+a,q=b2*(n+1)+a2;I.push(p,base+s,q,q,base+s,base+(s+1)%m);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P.subarray(0,k*3),3));g.setAttribute('normal',new THREE.BufferAttribute(Nn.subarray(0,k*3),3));g.setAttribute('color',new THREE.BufferAttribute(Cl.subarray(0,k*3),3));g.setAttribute('uv',new THREE.BufferAttribute(U.subarray(0,k*2),2));if(Array.isArray(I))indicesTerreno.set(clave,k>65535?new Uint32Array(I):new Uint16Array(I));
  g.setIndex(new THREE.BufferAttribute(indicesTerreno.get(clave),1));g.computeBoundingSphere();return g;}
let DET;
function detalle(){return DET??=sueloNatural();}
// manchas grandes del suelo (de unos 50 y 330 m) con la misma textura del grano, para que desde el aire no se vea liso y borroso.
// El uv del terreno va en metros/7; MEDIA es el color medio de la textura, así las manchas oscurecen y aclaran sin cambiar el tono general.
const MANCHAS='mix(vec3(1.),texture2D(map,vMapUv*.13).rgb/vec3(.745,.745,.69),.5)*mix(vec3(1.),texture2D(map,vMapUv*.021).rgb/vec3(.745,.745,.69),.65)';
// edificios vistos de lejos: una caja con tejado de color
// texturas de fachada para los edificios vistos de lejos: ventanas por plantas y chapa ondulada
let TEXL=null;function texLejos(){if(TEXL)return TEXL;const hz=(f)=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');f(x);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
  TEXL={ven:hz(x=>{x.fillStyle='#fff';x.fillRect(0,0,64,64);x.fillStyle='#d8d8d8';x.fillRect(0,58,64,6);x.fillStyle='#3a3f46';x.fillRect(16,14,32,30);x.fillStyle='#5d6c7c';x.fillRect(19,17,26,12);x.fillStyle='#e8e8e8';x.fillRect(14,44,36,3);}),
    chapa:hz(x=>{for(let i=0;i<64;i++){const v=200+Math.round(Math.sin(i/64*Math.PI*8)*40);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i,0,1,64);}x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,64,3);})};return TEXL;}
function siluetas(L){const M=[[],[],[]];// 0 fachada con ventanas, 1 chapa, 2 tejados y remates lisos
  const cara=(k,a,b,c,d,col,uw=0,vh=0)=>{const m=M[k],n=new THREE.Vector3().subVectors(b,a).cross(new THREE.Vector3().subVectors(d,a)).normalize();for(const[p,u,v]of[[a,0,0],[b,uw,0],[c,uw,vh],[a,0,0],[c,uw,vh],[d,0,vh]])m.push(p.x,p.y,p.z,n.x,n.y,n.z,col[0],col[1],col[2],u,v);};
  const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
  // caja con paredes texturizadas (tw metros por ventana, th por planta) y tapa
  const muros=(k,x,y,z,w,h,d,col,tw,th,tapa)=>{const a=w/2,b=d/2,P=[V3(x-a,y,z+b),V3(x+a,y,z+b),V3(x+a,y,z-b),V3(x-a,y,z-b)];for(let i=0;i<4;i++){const p=P[i],q=P[(i+1)%4],L=p.distanceTo(q);cara(k,p,q,V3(q.x,y+h,q.z),V3(p.x,y+h,p.z),col,Math.max(1,Math.round(L/tw)),h/th);}
    if(tapa)cara(2,V3(x-a,y+h,z+b),V3(x+a,y+h,z+b),V3(x+a,y+h,z-b),V3(x-a,y+h,z-b),tapa);};
  const hash=(x,z)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v);};
  const FACH=[[.86,.8,.68],[.78,.7,.6],[.9,.86,.78],[.72,.62,.5],[.8,.76,.7]],TEJ=[[.55,.24,.16],[.42,.2,.15],[.35,.32,.3],[.5,.3,.2]],HORM=[[.66,.64,.6],[.6,.5,.42],[.72,.7,.66],[.55,.45,.4]];
  for(const[x,y,z,w,h,d,t]of L){const r=hash(x,z),y0=y-1.5;
    if(t==='casa'||t==='casagrande'||t==='cabana'){// casa: paredes con ventanas y tejado a dos aguas por el lado largo
      const hp=h*.62,c=FACH[r*5|0],tj=TEJ[(r*31|0)%4],lx=w>=d,a=w/2+.4,b=d/2+.4,cum=h*.38+hp+1.5;muros(0,x,y0,z,w,hp+1.5,d,c,3,3.2);const Y=y0+hp+1.5,T=y0+cum;
      if(lx){cara(2,V3(x-a,Y,z+b),V3(x+a,Y,z+b),V3(x+a,T,z),V3(x-a,T,z),tj);cara(2,V3(x+a,Y,z-b),V3(x-a,Y,z-b),V3(x-a,T,z),V3(x+a,T,z),tj);for(const s of[-1,1]){const X=x+s*w/2;cara(2,V3(X,Y,z+s*d/2),V3(X,Y,z-s*d/2),V3(X,T,z),V3(X,T,z),c);}}
      else{cara(2,V3(x+a,Y,z+b),V3(x+a,Y,z-b),V3(x,T,z-b),V3(x,T,z+b),tj);cara(2,V3(x-a,Y,z-b),V3(x-a,Y,z+b),V3(x,T,z+b),V3(x,T,z-b),tj);for(const s of[-1,1]){const Z=z+s*d/2;cara(2,V3(x-s*w/2,Y,Z),V3(x+s*w/2,Y,Z),V3(x,T,Z),V3(x,T,Z),c);}}}
    else if(t==='nave'||t==='hangar'){// nave: chapa ondulada con cubierta gris a dos aguas baja
      const c=[[.62,.66,.68],[.58,.52,.44],[.5,.58,.52]][r*3|0],hh=h+1.5;muros(1,x,y0,z,w,hh,d,c,1.2,hh);const T=y0+hh+Math.min(w,d)*.12,Y=y0+hh,a=w/2,b=d/2,tj=[.4,.42,.44];
      if(w>=d){cara(2,V3(x-a,Y,z+b),V3(x+a,Y,z+b),V3(x+a,T,z),V3(x-a,T,z),tj);cara(2,V3(x+a,Y,z-b),V3(x-a,Y,z-b),V3(x-a,T,z),V3(x+a,T,z),tj);}else{cara(2,V3(x+a,Y,z+b),V3(x+a,Y,z-b),V3(x,T,z-b),V3(x,T,z+b),tj);cara(2,V3(x-a,Y,z-b),V3(x-a,Y,z+b),V3(x,T,z+b),V3(x,T,z-b),tj);}}
    else{// bloques, escuela, central, barracones, terminal: hormigon o ladrillo con ventanas, azotea y peto
      const c=HORM[r*4|0],hh=h+1.5,tw=t==='torre'||t==='radar'?9:3.2;muros(t==='torre'||t==='radar'?2:0,x,y0,z,w,hh,d,c,tw,3.3,c.map(v=>v*.7));muros(2,x,y0+hh,z,w,.7,d,c.map(v=>v*.85),9,9,[.38,.38,.37]);}}
  const T=texLejos(),G=new THREE.Group();G.matrixAutoUpdate=false;
  M.forEach((A,k)=>{if(!A.length)return;const n=A.length/11,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3),U=new Float32Array(n*2);for(let i=0;i<n;i++){P.set(A.slice(i*11,i*11+3),i*3);N.set(A.slice(i*11+3,i*11+6),i*3);C.set(A.slice(i*11+6,i*11+9),i*3);U.set(A.slice(i*11+9,i*11+11),i*2);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.computeBoundingSphere();
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:k===0?T.ven:k===1?T.chapa:null,side:k===2?THREE.DoubleSide:THREE.FrontSide}));m.matrixAutoUpdate=false;G.add(m);
      // las paredes lejanas también con tono desigual y chorretones, para que no cambien de golpe al acercarse
      if(k<2){m.material.onBeforeCompile=paredes;m.material.customProgramCacheKey=()=>'lejosP';}});
  return G;}

// imagen cenital de la isla para los menus y el mapa grande (lado px)
export function plano(G,lado=512){const c=document.createElement('canvas');c.width=c.height=lado;const x=c.getContext('2d'),d=x.createImageData(lado,lado),k=G.S/lado,col=[0,0,0];
  for(let j=0;j<lado;j++){
    const Z=-G.half+(j+.5)*k,pueblos=G.pueblos.filter(p=>Math.abs(p.z-Z)<p.R*1.3);
    for(let i=0;i<lado;i++){const X=-G.half+(i+.5)*k,y=G.alto(X,Z),q=(j*lado+i)*4;
    if(y<AGUA){const p=clamp(-y/22,0,1);d.data[q]=lerp(70,22,p);d.data[q+1]=lerp(130,64,p);d.data[q+2]=lerp(150,96,p);}
    else{const a=G.alto(X-k,Z),b=G.alto(X,Z-k),sh=clamp(1+(a-y+b-y)*.06/Math.max(1,k/8),.7,1.25);colorTerreno(G,X,Z,y,.95,col,pueblos);d.data[q]=col[0]*255*sh*1.25;d.data[q+1]=col[1]*255*sh*1.25;d.data[q+2]=col[2]*255*sh*1.25;}d.data[q+3]=255;}
  }
  x.putImageData(d,0,0);x.lineCap='round';x.strokeStyle='#d9d2c0';x.lineWidth=Math.max(1,lado/400);for(const r of G.carreteras){x.beginPath();r.P.forEach(([X,Z],i)=>{const u=(X+G.half)/k,v=(Z+G.half)/k;i?x.lineTo(u,v):x.moveTo(u,v);});x.stroke();}
  x.lineWidth=Math.max(.65,6/k);x.strokeStyle='#b9b29f';
  for(const [[a,b],[u,v]] of G.calles){x.beginPath();x.moveTo((a+G.half)/k,(b+G.half)/k);x.lineTo((u+G.half)/k,(v+G.half)/k);x.stroke();}
  x.fillStyle='#3a3632';for(const e of G.edificios){const s=Math.max(1.2,(e.tipo==='hangar'||e.tipo==='nave'?18:10)/k);x.fillRect((e.x+G.half)/k-s/2,(e.z+G.half)/k-s/2,s,s);}
  // Marcar los tableros por encima de las carreteras del plano.
  for(const b of G.puentes){
    x.save();x.translate((b.x+G.half)/k,(b.z+G.half)/k);
    if(b.eje==='z')x.rotate(Math.PI/2);
    const l=b.L/k;
    x.fillStyle='#192e37';x.fillRect(-l/2,-3,l,6);
    x.fillStyle='#ffce79';x.fillRect(-l/2,-1.5,l,3);
    for(const s of [-1,1])x.fillRect(s*l/2-1,-4,2,8);
    x.restore();
  }
  return c;}
