// Solo se puntúan rivales visibles. Un tirador activo puede desplazar al blanco actual.
export function amenaza(o,e,t,d,angulo,conocido){
  const dispara=t-(o.loud??-99)<.7;
  const peligro=dispara?(o.target===e?.48:.73):1;
  // El tirador reciente pesa más que una pelea entre bots, incluso a la espalda.
  const respuesta=agresor(e,o,t) ? 0.24 : !e.brb&&(o.player||o.rem) ? 0.72 : 1;
  return respuesta*(d*(conocido?.74:1)+angulo*5)*peligro*(o.cae?3:1);
}
// Prueba ambos lados desde el torso antes de iniciar un desplazamiento lateral.
export function lateral(w,e,nx,nz,lado){
  const p=e.pos;
  for(const s of [lado,-lado]){
    if(w.ray(p.x,p.y+.85,p.z,-nz*s,0,nx*s,1.8)>=1.8)return s;
  }
  return 0;
}

export function agresor(e,o,t){
  return e.atacante===o&&t-e.atacadoT<5;
}
// Distancia del torso al segmento recorrido, limitado por el primer impacto.
export function roza(e,o,d,fin){
  const x=e.pos.x-o.x,y=e.pos.y+e.h*.55-o.y,z=e.pos.z-o.z;
  const avance=x*d.x+y*d.y+z*d.z;
  return avance>0&&avance<fin&&x*x+y*y+z*z-avance*avance<2.25*2.25;
}
