import {rng} from './util.js';

export const nombres=['Portaaviones','Parque de atracciones','Banco','Hospital','Estadio','Laboratorio','Parque jurásico','Mina abandonada','Obra','Centro comercial','Circuito','Isla del tesoro'];
export function parcelas(G,libre,allana,limpia){
  const r=rng(G.seed+39491),L=[];
  for(const id of [10,4,1,6,9,7,8,2,3,5,0,11]){
    if(id===11&&G.seed%3!==0)continue;
    const mar=id===0||id===11,R=id===10?68:id===0?62:id===4?45:34;
    for(let i=0;i<3500;i++){
      const a=r()*6.283,d=G.half*(mar?.74+r()*.19:.12+r()*.61),x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(L.some(p=>Math.hypot(p.x-x,p.z-z)<R+p.R+140))continue;
      if(mar){
        if(G.alto(x,z)>-5||[0,1,2,3,4,5,6,7].some(i=>G.alto(x+Math.sin(i*.785)*R,z+Math.cos(i*.785)*R)>-1))continue;
      }else if(!libre(x,z,R+20))continue;
      const y=mar?(id===0?4:2.6):G.alto(x,z);
      if(id!==0)allana(x,z,R,R+28,y);
      limpia(x,z,R+10);
      // piso: el suelo de los edificios (desde el centro: x0,x1,z0,z1), donde no debe salir hierba
      const piso=id===9?[-27,27,-19,33]:id===10?[-62,62,-44,44]:id===7?[-8,8,-26,26]:[2,3,5].includes(id)?[-17.5,17.5,-13,22]:null;
      L.push({id,n:nombres[id],x,y,z,R,piso});break;
    }
  }
  G.destinos=L;
}
