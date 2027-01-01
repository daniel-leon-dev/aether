// Gravedad efectiva de juego. El cohete lleva motor y apenas cae: ~1,5 m a 80 m.
export const GRAVEDAD_OBUS=9.81,GRAVEDAD_RPG=.8;
export const OBUS={name:'Tanque',rocket:1,dmg:420,rad:8.5};
export function presion(w,p,x,y,z,r,veh){
  const dx=x-p.x,dy=y-p.y,dz=z-p.z,d=Math.hypot(dx,dy,dz);
  if(d>=r)return 0;
  const tapado=d>.1&&w.ray?.(p.x,p.y,p.z,dx/d,dy/d,dz/d,d-.05,veh)<d-.05;
  return (1-d/r)**1.5*(tapado?.18:1);
}
