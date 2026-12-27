// Coordenadas en metros. Se conserva la altura del impacto en ventanas y azoteas.
export function marcaRecibida(a,aliado,limite){
  if(!aliado||!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))return null;
  const [x,y,z]=a;
  return Math.max(Math.abs(x),Math.abs(z))<=limite&&Math.abs(y)<=2200?{x,y,z}:null;
}

export function marcaMira(g){
  const o=g.cam.position,d=g.cam.getWorldDirection(o.clone());
  const impacto=g.trace(o,d,g.p,2200);
  if(!impacto.hit)return;
  const {x,y,z}=o.clone().addScaledVector(d,impacto.d);
  const estado=g.br||g;
  if(g.br&&Math.max(Math.abs(x),Math.abs(z))>g.br.G.half)return;
  const m=estado.marca;
  if(m&&Math.hypot(m.x-x,m.y-y,m.z-z)<3)return null;
  return {x,y,z};
}
