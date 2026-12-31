// Muebles y género de los edificios por dentro (hospital, banco, laboratorio, centro comercial).
// Todo lo que se pone aquí se junta en UNA sola malla por edificio (colores en los vértices), así que da igual
// poner cien sillas o mil latas: se dibuja de una vez y no baja los FPS. No choca con nada: los choques los pone brdestinos.js.
// Los muebles son del "Furniture Kit" de Kenney (CC0), pasados a metros por herramientas/muebles-kenney.mjs.
// Igual que los personajes, miran hacia -z con giro 0.
import {THREE as T} from './util.js';
import {MUEBLES,PALETA} from './muebles-kenney.js';

const tri={},pal=PALETA.map(c=>new T.Color().setRGB(c[0],c[1],c[2],T.SRGBColorSpace));
function lee(n){if(tri[n])return tri[n];const q=MUEBLES[n];if(!q)throw new Error('mueble desconocido: '+n);
  const b=atob(q.p),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  const c=atob(q.c),C=new Uint8Array(c.length);for(let i=0;i<c.length;i++)C[i]=c.charCodeAt(i);
  return tri[n]={P:new Int16Array(u.buffer),C,m:q.m};}
export const medida=n=>MUEBLES[n].m;
// caja de 12 triángulos centrada en x,z con la base en y
const CARAS=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
const ESQ=[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]];
const ICO=new T.IcosahedronGeometry(1,1).toNonIndexed().attributes.position.array;
const CIL=new T.CylinderGeometry(1,1,1,14,1).toNonIndexed().attributes.position.array;

export class Mobiliario{
  constructor(){this.P=[];this.C=[];this.c=new T.Color();}
  // pone un mueble de Kenney; ry: giro (con 0 mira a -z); s: escala; tinte: color que multiplica el suyo (para variar)
  pon(n,x,y,z,ry=0,s=1,tinte=null){const {P,C}=lee(n),cs=Math.cos(ry),sn=Math.sin(ry),t=tinte!=null?new T.Color(tinte):null;
    for(let k=0;k<C.length;k++){const col=pal[C[k]];this.c.copy(col);if(t)this.c.multiply(t);
      for(let j=0;j<3;j++){const i=k*9+j*3,a=P[i]*.001*s,b=P[i+1]*.001*s,d=P[i+2]*.001*s;
        this.P.push(x+a*cs+d*sn,y+b,z-a*sn+d*cs);this.C.push(this.c.r,this.c.g,this.c.b);}}
    return this;}
  // caja: centrada en x,z, con la base a la altura y
  caja(x,y,z,w,h,d,color,ry=0){this.c.set(color);const cs=Math.cos(ry),sn=Math.sin(ry),v=ESQ.map(([a,b,e])=>{const X=a*w/2,Z=e*d/2;return[x+X*cs+Z*sn,y+h/2+b*h/2,z-X*sn+Z*cs];});
    for(const [a,b,c,e] of CARAS)for(const i of[a,b,c,a,c,e]){this.P.push(...v[i]);this.C.push(this.c.r,this.c.g,this.c.b);}return this;}
  // bola y cilindro (de pie), para balones, peluches, frascos, depósitos...
  bola(x,y,z,r,color,sy=1){this.c.set(color);for(let i=0;i<ICO.length;i+=3){this.P.push(x+ICO[i]*r,y+ICO[i+1]*r*sy,z+ICO[i+2]*r);this.C.push(this.c.r,this.c.g,this.c.b);}return this;}
  cil(x,y,z,r,h,color){this.c.set(color);for(let i=0;i<CIL.length;i+=3){this.P.push(x+CIL[i]*r,y+(CIL[i+1]+.5)*h,z+CIL[i+2]*r);this.C.push(this.c.r,this.c.g,this.c.b);}return this;}
  // la malla final: una sola, que recibe sombras pero no las echa (está bajo techo)
  malla(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.P,3));g.setAttribute('color',new T.Float32BufferAttribute(this.C,3));
    g.computeVertexNormals();g.computeBoundingSphere();
    const m=new T.Mesh(g,MAT||(MAT=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.02})));m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();return m;}
}
let MAT=null;
// el mismo mueble como geometría suelta (con normales) y sus colores por vértice, para meterlo en los edificios de la isla
// con W.G: así va en la malla del edificio y no añade nada que dibujar
const GEOS={};
export function geoMueble(n){if(GEOS[n])return GEOS[n];const {P,C}=lee(n),pos=new Float32Array(P.length),col=new Float32Array(P.length);
  for(let i=0;i<P.length;i++)pos[i]=P[i]*.001;
  for(let k=0;k<C.length;k++){const c=pal[C[k]];for(let j=0;j<3;j++){const i=k*9+j*3;col[i]=c.r;col[i+1]=c.g;col[i+2]=c.b;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.computeVertexNormals();
  return GEOS[n]={geo:g,col};}
