// Un perdigón posterior no debe borrar la confirmación de una baja.
export function marca(ui,cabeza,baja,muro){
  const prioridad=(baja?4:0)+(cabeza?2:0)+(muro?1:0);
  if(ui.hmT>ui.hmDur-.085&&ui.hmPrioridad>prioridad)return null;
  ui.hmPrioridad=prioridad;
  ui.hmDur=ui.hmT=baja?.34:.18;
  return [baja&&'k',cabeza&&'h',muro&&'pared'].filter(Boolean).join(' ');
}
export function ladoGolpe(e,origen){
  const x=e.pos.x-origen.x,z=e.pos.z-origen.z;
  return (Math.cos(e.yaw)*x-Math.sin(e.yaw)*z)/(Math.hypot(x,z)||1);
}
