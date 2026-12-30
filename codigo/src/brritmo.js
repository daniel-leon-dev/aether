// Ritmo de la Batalla real: los tiros se oyen de lejos y atraen a otras escuadras,
// y los bots empiezan flojos y se endurecen a medida que se cierra la zona.
// Aquí solo hay cuentas (sin escena) para poder probarlas sin el juego.

// a cuántos metros llega cada ruido
export const OIDO={tiro:380,pelea:300,explosion:450,torre:900};
// cuánto dura un ruido en el aire y cuántos se recuerdan
const VIVE=8,MAX=48;
let SIG=1;

// apunta un ruido; se olvidan los viejos
export function ruido(lista,x,z,t,r,team){
  lista.push({id:SIG++,x,z,t,r,team});
  while(lista.length>MAX||lista.length&&t-lista[0].t>VIVE)lista.shift();
}

// el ruido más cercano que un bot puede oír y que aún no ha valorado
export function oye(e,lista,t){
  let mejor=null,md=Infinity;
  for(const r of lista){
    if(t-r.t>VIVE||r.team===e.team||e.oidos?.has(r.id))continue;
    const d=Math.hypot(r.x-e.pos.x,r.z-e.pos.z);
    // muy cerca ya lo ve; demasiado lejos no lo oye
    if(d<30||d>r.r)continue;
    if(d<md){md=d;mejor=r;}
  }
  return mejor;
}

// probabilidad de acudir: más en dificultades altas y en los bots agresivos
export function ganas(nivel,agr){return [.3,.45,.6,.75,.85,.95][Math.round(Math.max(0,Math.min(5,nivel)))]*(.5+agr);}

// no va derecho al tirador: se queda a 35-55 m, por su lado y algo ladeado
export function acercamiento(e,r,azar=Math.random){
  const dx=e.pos.x-r.x,dz=e.pos.z-r.z,d=Math.hypot(dx,dz)||1;
  const a=Math.atan2(dz,dx)+(azar()-.5)*1.2,m=Math.min(d*.6,35+azar()*20);
  return{x:r.x+Math.cos(a)*m,z:r.z+Math.sin(a)*m};
}

// los bots suben de nivel con la zona: uno menos que el elegido al principio y casi uno más al final
export function rampa(fase){return Math.max(-1,Math.min(.8,-1+(fase+1)*.3));}
// Elite se queda en Elite como mucho; solo Leyenda llega a Leyenda
// Leyenda empieza ya en Leyenda y con la zona sube hasta un escalon mas (5: solo existe en la Batalla real)
export function nivelBots(base,fase){if(base>=4)return Math.min(5,4+Math.max(0,(fase+1)*.14));return Math.max(0,Math.min(Math.max(3,base),base+rampa(fase)));}

// mezcla dos niveles de dificultad seguidos; lo que solo tiene el de arriba entra a partir de la mitad
export function mezcla(D,n){
  const i=Math.min(D.length-1,Math.floor(n)),j=Math.min(D.length-1,i+1),k=n-i,a=D[i],b=D[j],o={...a};
  for(const key in b){
    if(typeof b[key]!=='number')continue;
    if(typeof a[key]==='number')o[key]=a[key]+(b[key]-a[key])*k;
    else if(k>=.5)o[key]=b[key];
  }
  o.n=D[Math.round(n)].n;
  return o;
}
