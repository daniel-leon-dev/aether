import * as THREE from 'three';
export { THREE };
// lo que no se ve no se recoloca: three recalcula en cada fotograma la posicion de todos los objetos de la escena, tambien de los
// ocultos (los 100 soldados del avion, los bots lejanos...). Un objeto oculto se salta con todo lo que lleva dentro y, al volver
// a verse, se recoloca entero. Las luces y las camaras se recolocan siempre.
{const P=THREE.Object3D.prototype,o=P.updateMatrixWorld;
  P.updateMatrixWorld=function(f){if(!this.visible&&this.parent!==null&&!this.isLight&&!this.isCamera){this.__salto=true;return;}if(this.__salto){this.__salto=false;f=true;}o.call(this,f);};}
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const rand=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
export function rng(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
