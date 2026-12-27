// Cada bot conserva su forma de pelear durante la partida.
const estilos=[
  {rol:'asalto',distancia:.72,caza:5,pausa:.22},
  {rol:'flanco',distancia:1,caza:6,pausa:.65},
  {rol:'guardia',distancia:1.22,caza:3,pausa:1.3}
];
export const instinto=e=>estilos[e.bi%3]||estilos[1];

export function recuerda(e,rival,t){
  const previo=e.emboscada;
  const repite=previo?.rival===rival&&previo.hasta>t&&previo.sitio.distanceTo(rival.pos)<9;
  e.emboscada={sitio:rival.pos.clone(),rival,hasta:t+45,repite};
}

// Un único desvío por contacto. Solo se usa la última posición observada.
export function rodea(e,w,t){
  const p=e.last,m=e.emboscada;
  if(!p||t-e.lastT>6||e.desvio===e.lastT)return null;
  e.desvio=e.lastT;
  const peligro=m?.repite&&m.hasta>t&&m.rival===e.caza&&m.sitio.distanceTo(p)<9;
  if(!peligro&&instinto(e).rol!=='flanco')return null;
  const dx=p.x-e.pos.x,dz=p.z-e.pos.z,d=Math.hypot(dx,dz);
  if(d<5||d>32||Math.abs(p.y-e.pos.y)>2)return null;
  const lado=(e.bi%2?1:-1)*(peligro?8:5)/d;
  for(const s of [lado,-lado]){
    const n=w.nodeAt({x:p.x-dx*.3-dz*s,y:p.y,z:p.z-dz*.3+dx*s});
    if(!n||Math.abs(n.y-p.y)>1.5)continue;
    const ruta=w.path(e.pos,n);
    if(ruta?.length>1&&ruta.length<2*d+8)return ruta;
  }
  return null;
}
