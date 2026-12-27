// Piezas de decorado compartidas por los mapas: vegetación, mobiliario, vehículos y paisaje de fondo.
import {THREE} from './util.js';
import {GEO} from './world.js';

export const PI=Math.PI;
export const ink=[.08,.14,.21],coral=[.95,.24,.08],teal=[.04,.45,.51],gold=[1,.65,.1];
export const white=[.96,.97,1],leaf=[.08,.24,.08],leaf2=[.13,.32,.09],lawn=[.42,.62,.3],tierra=[.62,.5,.36];
export const negro=[.07,.07,.08],cristal=[.1,.16,.22],madera=[.62,.5,.4];

// ---------- piezas comunes ----------
export function block(w,x,z,width,depth,h,tint,mat='metal'){
  w.B(x,0,z,width,h,depth,mat,{tint});
  w.B(x,h,z,width+.12,.1,depth+.12,mat,{nc:1});
}
// barandilla: choque de 95 cm y barras a la vista
export function baranda(w,ax,x,z,len,y=0,tint=[.3,.33,.38]){
  const X=ax==='x',P=(a,yy,l,h,o)=>X?w.B(x+a,y+yy,z,l,h,.07,'metal',o):w.B(x,y+yy,z+a,.07,h,l,'metal',o);
  P(len/2,0,len,.95,{nv:1});
  for(const yy of [.45,.88])P(len/2,yy,len,.07,{nc:1,tint});
  const n=Math.max(1,Math.round(len/1.3));
  for(let i=0;i<=n;i++)P(.04+i*(len-.08)/n,0,.07,.93,{nc:1,tint});
}
export function tree(w,x,z,h=4,t=leaf){
  w.G(GEO.cyl,x,h*.4,z,'madera',{s:[.17,h*.8,.17],tint:[.55,.42,.32]});
  w.B(x,0,z,.38,h*.8,.38,'madera',{nv:1});
  const L=[[0,0,0,1.5],[.8,-.4,.3,1.05],[-.7,-.3,-.4,1.1],[.1,.5,-.6,.95],[-.2,-.2,.75,1]];
  L.forEach(([a,b,c,s],i)=>w.G(GEO.sph,x+a,h+b,z+c,'blanco',{s:[s,s*.85,s],ry:i,tint:i%2?leaf2:t}));
}
// Cada par de foliolos nace del mismo nervio. Compartimos la malla
// y separamos el envés para que la iluminación tenga normales opuestas.
function fronda(n){
  const vertices=[],indices=[];
  const punto=(t,lado)=>{
    const ancho=.42*Math.sin(PI*t)**.65;
    vertices.push(lado*ancho,.68*Math.sin(PI*t)-1.12*t*t-Math.abs(lado)*ancho*.55,
      2.65*t+Math.abs(lado)*ancho*.63);
  };
  for(let i=0;i<n;i++)for(const lado of [-1,1]){
    const a=i/n,b=(i+1)/n,k=vertices.length/3;
    punto(a,0);punto(b,0);
    punto(a+.08/n,lado);punto(b-(i%3===0?.39:.18)/n,lado);
    const caras=[k,k+1,k+2,k+2,k+1,k+3];
    indices.push(...(lado>0?caras:caras.reverse()));
  }
  const hoja=new THREE.BufferGeometry();
  hoja.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  hoja.setIndex(indices);hoja.computeVertexNormals();
  const reverso=hoja.clone();
  reverso.index.array.reverse();reverso.computeVertexNormals();
  return [hoja,reverso];
}
const hojas=[fronda(6),fronda(12)];
export function copaPalmera(w,x,y,z){
  const [haz,envés]=hojas[w.q>0?1:0];
  for(let i=0;i<11;i++){
    const nivel=i%3,escala=.88+.16*Math.sin(i*4+x);
    const pose={ry:i*2.4+z,rx:nivel*.32-.38,s:[1,escala,escala]};
    const tint=[[.29,.49,.09],[.13,.34,.065],[.18,.27,.045]][nivel];
    w.G(haz,x,y,z,'blanco',{...pose,tint});
    w.G(envés,x,y,z,'blanco',{...pose,tint:tint.map(v=>v*.72)});
  }
}
export function palmera(w,x,z,h=6){
  for(let i=0;i<7;i++)w.G(GEO.cyl,x+.06*i*i/7,h*(i+.5)/7,z,'madera',{s:[.19-.012*i,h/7+.06,.19-.012*i],tint:[.75,.66,.54]});
  w.B(x,0,z,.38,h,.38,'madera',{nv:1});
  copaPalmera(w,x+.42,h,z);
  w.G(GEO.sph,x+.42,h+.05,z,'madera',{s:[.34,.28,.34],tint:[.45,.33,.2]});
}
export function seto(w,x,z,len,rot=0,h=1.15,d=.85){
  w.push(x,z,rot);
  w.B(0,0,0,len,h,d,'blanco',{tint:leaf});
  const n=Math.max(2,Math.round(len/.7));
  for(let i=0;i<n;i++)w.G(GEO.sph,-len/2+(i+.5)*len/n,h,0,'blanco',{s:[.48,.26,d*.58],ry:i,tint:i%2?leaf2:leaf});
  w.pop();
}
export function banco(w,x,z,r,tint=[.62,.46,.32]){
  w.push(x,z,r);
  w.B(0,.4,0,2,.08,.5,'madera',{tint});
  w.B(0,.52,-.22,2,.4,.07,'madera',{tint,nc:1});
  for(const a of [-.85,.85])w.B(a,0,0,.08,.4,.42,'metal',{tint:negro,nc:1});
  w.B(0,0,0,2,.45,.5,'madera',{nv:1});
  w.pop();
}
export function coche(w,x,z,r,tint){
  w.push(x,z,r);
  w.B(0,.3,0,4.3,.7,1.8,'metal',{tint});
  w.B(-.25,1,0,2.3,.68,1.62,'metal',{tint:cristal,nc:1});
  for(const a of [-1.42,-.25,.92])w.B(a,1,0,.1,.68,1.66,'metal',{nc:1,tint});
  w.B(-.25,1.66,0,2.36,.09,1.68,'metal',{tint});
  w.B(-.25,1,0,2.2,.7,1.55,'metal',{nv:1});
  w.B(2.16,.62,0,.05,.18,1.5,'metal',{nc:1,tint:negro});
  for(const b of [-.6,.6]){
    w.B(2.17,.66,b,.05,.12,.32,'luz',{nc:1,tint:[1,.95,.8]});
    w.B(-2.17,.7,b,.05,.12,.3,'luz',{nc:1,tint:[1,.1,.06]});
  }
  for(const a of [-1.35,1.35])for(const b of [-.84,.84]){
    w.G(GEO.cyl,a,.36,b,'metal',{rx:PI/2,s:[.36,.24,.36],tint:negro});
    w.G(GEO.cyl,a,.36,b*1.02,'metal',{rx:PI/2,s:[.2,.24,.2],tint:[.6,.62,.66]});
  }
  w.B(0,0,0,4.1,.3,1.6,'metal',{nv:1});
  w.pop();
}
export function farola(w,x,z,col='#ffd9a0',h=4.2,int=1.2){w.lamp(x,z,col,h,int);}
// toldo o sombrilla redonda (sin choque)
export function sombrilla(w,x,z,tint){
  w.G(GEO.cyl,x,1.15,z,'metal',{s:[.04,2.3,.04],tint:[.8,.8,.8]});
  w.G(GEO.cone,x,2.45,z,'blanco',{s:[1.5,.5,1.5],tint});
  w.B(x,0,z,.12,2.3,.12,'metal',{nv:1});
}
export function tumbona(w,x,z,r,tint=white){
  w.push(x,z,r);
  w.B(0,.3,0,1.9,.1,.7,'madera',{tint:madera});
  w.G(GEO.box,-.75,.62,0,'blanco',{s:[.7,.08,.66],rz:-.6,tint});
  w.B(.15,.4,0,1.3,.05,.62,'blanco',{nc:1,tint});
  w.pop();
}
export function maceta(w,x,z,s=1){
  w.G(GEO.pot,x,0,z,'tejas',{s:[s*1.2,s,s*1.2],tint:[1.1,.9,.75]});
  w.G(GEO.sph,x,s*1.05,z,'blanco',{s:[.45*s,.4*s,.45*s],tint:leaf2});
  w.B(x,0,z,.6*s,.85*s,.6*s,'arena',{nv:1});
}
// casa sin colisión para el paisaje de fondo
export function casaFondo(w,x,z,wd,d,h,tint,techo=[.72,.3,.2]){
  w.B(x,0,z,wd,h,d,'adobe',{nc:1,tint});
  const R=1.3,ov=.4,hd=d/2+ov,an=Math.atan2(R,hd),L=Math.hypot(R,hd);
  for(const q of [-1,1])w.G(GEO.box,x,h+R/2,z+q*hd/2,'tejas',{s:[wd+.6,.14,L],rx:q*an,tint:techo});
  w.G(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-d/2,0),new THREE.Vector2(d/2,0),new THREE.Vector2(0,R*(d/2)/hd)]),{depth:wd,bevelEnabled:false}).translate(0,0,-wd/2).rotateY(PI/2),x,h,z,'adobe',{tint});
  for(let i=-wd/2+1.2;i<wd/2-.8;i+=2.2)for(let y=1;y<h-.6;y+=2.6){
    w.B(x+i,y,z+d/2+.01,.9,1.1,.04,'luz',{nc:1,tint:(i*7+y*3|0)%3?[.2,.26,.3]:[1,.78,.45]});
    w.B(x+i,y,z-d/2-.01,.9,1.1,.04,'metal',{nc:1,tint:[.2,.26,.3]});
  }
}
export function torreFondo(w,x,z,wd,d,h,tint,lit){
  w.B(x,-40,z,wd,h+40,d,'metal',{nc:1,tint});
  for(let y=1;y<h;y+=2.2){
    for(let i=-wd/2+1;i<wd/2-.5;i+=1.8){
      const on=lit&&((x*3+y*7+i*11)|0)%4===0;
      w.B(x+i,y,z+d/2+.02,1.1,1.2,.05,on?'luz':'metal',{nc:1,tint:on?[1,.8,.48]:[.14,.18,.26]});
    }
  }
  w.B(x,h,z,wd+.3,.4,d+.3,'metal',{nc:1,tint:negro});
}
export function rocas(w,L,tint){for(const [x,z,s,y=0] of L)w.G(GEO.rock,x,y+s*.3,z,'roca',{s:[s,s*.7,s],ry:x*3+z,tint});}

