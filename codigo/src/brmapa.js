export function companeros(br,p){
  return (br.equipos[p.team]?.m||[]).filter(e=>e!==p&&e.alive&&e.fase!=='avion');
}

export function vistaEquipo(br,p){
  const grupo=companeros(br,p);
  if(!grupo.length||p.fase==='avion')return {zoom:1,centro:null};
  if(p.alive)grupo.push(p);
  const xs=grupo.map(e=>e.pos.x),zs=grupo.map(e=>e.pos.z);
  const izq=Math.min(...xs),der=Math.max(...xs),arr=Math.min(...zs),ab=Math.max(...zs);
  // Reservar margen para los nombres y los desplazamientos mientras se consulta el mapa.
  const lado=Math.max(der-izq,ab-arr)*1.4;
  return {zoom:Math.max(1,Math.min(6,br.G.S/Math.max(1,lado))),centro:{x:(izq+der)/2,z:(arr+ab)/2}};
}
