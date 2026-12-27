// Solo se puntúan rivales visibles. Un tirador activo puede desplazar al blanco actual.
export function amenaza(o,e,t,d,angulo,conocido){
  const dispara=t-(o.loud??-99)<.7;
  const peligro=dispara?(o.target===e?.48:.73):1;
  return (d*(conocido?.74:1)+angulo*5)*peligro*(o.cae?3:1);
}
// Prueba ambos lados desde el torso antes de iniciar un desplazamiento lateral.
export function lateral(w,e,nx,nz,lado){
  const p=e.pos;
  for(const s of [lado,-lado]){
    if(w.ray(p.x,p.y+.85,p.z,-nz*s,0,nx*s,1.8)>=1.8)return s;
  }
  return 0;
}
