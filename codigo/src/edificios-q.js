// Edificios del "Ultimate Buildings Pack" de Quaternius (CC0): fachadas de ciudad con ventanas, toldos, balcones y aparatos de aire.
// Las mallas vienen de recursos/edificios-q.bin (las prepara herramientas/edificios-q.py y las lee importados.js) y se pintan
// con colores por vertice sacados de las paletas de 32 x 32 del pack: el mismo edificio sale en varios colores sin pesar mas.
// Si no estan cargadas (tests en node), edificio() no pone nada y devuelve false.
import {PALETAS} from './edificios-q-paletas.js';
export const GEO_Q={};
const PAL={};
const pal=n=>PAL[n]||(PAL[n]=Uint8Array.from(atob(PALETAS[n]),c=>c.charCodeAt(0)));
export const COLORES=Object.keys(PALETAS).filter(n=>n!=='dark'&&n!=='darkpurple'&&n!=='signs');
export const NOMBRES=()=>Object.keys(GEO_Q);
// lee el formato propio: por edificio nombre, medidas, posiciones (cm), normales (int8), casilla de paleta y triangulos
export function leeEdificios(bin,THREE){
  const dv=new DataView(bin.buffer,bin.byteOffset,bin.byteLength);let o=0;const al=k=>{o=(o+k-1)&~(k-1);};
  const n=dv.getUint32(o,true);o+=4;
  for(let e=0;e<n;e++){
    const L=dv.getUint8(o);o+=1;let nom='';for(let i=0;i<L;i++)nom+=String.fromCharCode(dv.getUint8(o+i));o+=L;al(4);
    const nv=dv.getUint32(o,true),ni=dv.getUint32(o+4,true),dims=[dv.getFloat32(o+8,true),dv.getFloat32(o+12,true),dv.getFloat32(o+16,true)];o+=20;
    const P=new Float32Array(nv*3);for(let i=0;i<nv*3;i++){P[i]=dv.getInt16(o,true)/100;o+=2;}
    const N=new Float32Array(nv*3);for(let i=0;i<nv*3;i++){N[i]=dv.getInt8(o)/127;o+=1;}al(2);
    const C=new Uint16Array(nv);for(let i=0;i<nv;i++){C[i]=dv.getUint16(o,true);o+=2;}
    const I=new Uint16Array(ni);for(let i=0;i<ni;i++){I[i]=dv.getUint16(o,true);o+=2;}al(4);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setIndex(new THREE.BufferAttribute(I,1));
    GEO_Q[nom]={geo:g,cel:C,dims};}
}
const COL={};
// color por vertice del edificio en esa paleta (de 0 a 1, en lineal aproximado para que no salga lavado)
function colores(nom,color){const k=nom+'|'+color;if(COL[k])return COL[k];
  const q=GEO_Q[nom],p=pal(color),c=new Float32Array(q.cel.length*3);
  for(let i=0;i<q.cel.length;i++){const j=q.cel[i]*3;for(let a=0;a<3;a++)c[i*3+a]=Math.pow(p[j+a]/255,2.2)*1.35;}
  return COL[k]=c;}
// mat 'lejos': mismo material que 'blanco' pero en su propia malla, que no echa sombra (fondos)
// pone un edificio con la puerta mirando hacia ry (0: hacia +z). s: escala. Sin colision (para fondos); box:1 lo hace solido
export function edificio(W,nom,x,z,ry=0,color='red',{s=1,y=0,mat='blanco',tint=[1,1,1],box=0}={}){
  const q=GEO_Q[nom];if(!q)return false;
  W.G(q.geo,x,y,z,mat,{ry,s:[s,s,s],col:colores(nom,color),tint});
  if(box){const[w,h,d]=q.dims,c=Math.abs(Math.cos(ry)),sn=Math.abs(Math.sin(ry)),bx=(w*c+d*sn)*s*.94,bz=(w*sn+d*c)*s*.94;W.B(x,y,z,bx,h*s,bz,mat,{nv:1});}
  return q.dims.map(v=>v*s);}
// anillo de edificios de fondo alrededor del centro, con la fachada hacia dentro. Devuelve false si no hay modelos
export function anilloCiudad(W,{R=70,paso=1.2,s=1.8,altos=.5,semilla=5,tint=[.92,.9,.88],mat='lejos',R2=0}={}){
  const N=NOMBRES().filter(n=>/^[2346]/.test(n));if(!N.length)return false;
  const bajos=N.filter(n=>/^[23]/.test(n)),alt=N.filter(n=>/^[46]/.test(n));let h=semilla;const r=()=>(h=(h*16807)%2147483647)/2147483647;
  for(let a=0;a<Math.PI*2-.02;){const nom=(r()<altos?alt:bajos)[r()*(r()<altos?alt:bajos).length|0]||N[0],w=GEO_Q[nom].dims[0]*s,rr=R+r()*R2,da=(w+paso)/rr,m=a+da/2;
    edificio(W,nom,Math.cos(m)*rr,Math.sin(m)*rr,Math.atan2(-Math.cos(m),-Math.sin(m)),COLORES[r()*COLORES.length|0],{s,tint,mat});a+=da;}
  return true;}
// fila recta de edificios de fondo de x0 a x1 en z, mirando hacia ry
export function filaCiudad(W,x0,x1,z,ry,{s=1.8,altos=.5,semilla=9,tint=[.92,.9,.88],mat='lejos'}={}){
  const N=NOMBRES().filter(n=>/^[2346]/.test(n));if(!N.length)return false;
  const bajos=N.filter(n=>/^[23]/.test(n)),alt=N.filter(n=>/^[46]/.test(n));let h=semilla;const r=()=>(h=(h*16807)%2147483647)/2147483647;
  for(let x=x0;x<x1;){const L=r()<altos?alt:bajos,nom=L[r()*L.length|0],w=GEO_Q[nom].dims[0]*s;edificio(W,nom,x+w/2,z,ry,COLORES[r()*COLORES.length|0],{s,tint,mat});x+=w+.5+r()*1.5;}
  return true;}
