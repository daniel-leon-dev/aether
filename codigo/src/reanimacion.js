// Cada intento pertenece a un único compañero. Los avisos de red caducan
// si el otro equipo deja de enviar su estado.
export function iniciarAyuda(br,p,objetivo,dt){
  if(!objetivo||objetivo.ni!==br.ayudando)br.reanima=0;
  br.ayudando=objetivo?.ni??0;
  if(objetivo){
    br.reanima+=dt;
    p.vel.x=p.vel.z=0;
  }
}

export function recibirAyuda(e,id,t,ttl){
  e.ayudando=Number.isInteger(id)&&id>0?id:0;
  e.ayudaHasta=t+ttl;
}

export function enReanimacion(g,e){
  if(!e.cae||!e.alive)return false;
  const br=g.br;
  if(e.lejos&&e.ayudaLejana)return true;
  return br.equipos[e.team]?.m.some(s=>{
    if(s===e||!s.alive||s.cae||s.veh||s.fase)return false;
    const id=s===g.p?br.ayudando:s.ayudando;
    if(id!==e.ni)return false;
    if((s.rem||s.aj)&&!(s.ayudaHasta>br.t))return false;
    return Math.hypot(s.pos.x-e.pos.x,s.pos.z-e.pos.z)<2.2&&Math.abs(s.pos.y-e.pos.y)<1.6;
  })??false;
}

export function desangrar(e,dt,duracion){
  if(!e.salva)e.hp=Math.max(0,e.hp-dt*100/duracion*Math.pow(1.6,(e.caeN||1)-1));
}
