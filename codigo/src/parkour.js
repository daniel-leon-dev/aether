import {GEO} from './world.js';
const marca=GEO.box;
// Cada punto es el centro de aterrizaje. El primero está a nivel de calle.
export const rutas=[
  ['Andamio norte','#50e7fc',[5.5,-15],[5.5,-18],[5.5,-21.2],[4.4,-24.4],[5.6,-27.6],[5,-31],[4.9,-34.8]],
  ['Grúa sur','#ffc054',[-5.7,15.4],[-5.7,18.3],[-5.7,21.5],[-4.7,24.8],[-5.6,28],[-3.8,31],[-5.1,34.8]],
  ['Pasarela este','#bc98ff',[21.5,0],[24.6,0],[27.9,-.6],[31.3,.5],[34.6,0],[38,1],[42,0]]
].map(([nombre,color,...puntos])=>({nombre,color,puntos:puntos.map(([x,z],i)=>({x,z,y:i*.85}))}));

export function andamios(w){
  w.miradores=[];
  for(const [j,r] of rutas.entries()){
    const tinte=[[.1,.85,1],[1,.52,.06],[.6,.27,1]][j];
    const fin=r.puntos.at(-1),dx=j===0?-1:j===1?1:0,dz=j===2?-1:0;
    w.miradores.push({...fin,entrada:{x:fin.x+3.3*dx,y:0,z:fin.z+3.3*dz},turno:0});
    for(const [i,p] of r.puntos.entries()){
      const {x,y,z}=p,meta=p===fin,ancho=meta?4:i===4?1.8:2.2,b=ancho/2;
      if(i){
        w.B(x,y-.18,z,ancho,.18,ancho,meta?'madera':'rejilla',{techo:1});
        for(const lado of [-1,1]){
          const a=lado*(b-.09);
          w.B(x+a,y-.29,z,.14,.12,ancho,'metal',{nc:1});
          w.B(x+a,0,z+a,.12,y-.18,.12,'metal',{nc:1});
          // Cartelas bajo el tablero y bandas visibles desde la calle.
          w.G(marca,x+a,y-.48,z+a-lado*.22,'metal',{s:[.09,.68,.09],rx:-lado*.8});
          for(const k of [-1,1])w.B(x+k*b*.6,y-.14,z+lado*b,.44,.085,.035,'luz',{nc:1,tint:tinte});
          w.B(x+a,y+.012,z,.1,.02,ancho,'luz',{nc:1,tint:tinte});
        }
      }
      if(meta){
        // Banderín en la esquina exterior y franja roja en el lado de asalto.
        const px=x+(j===0?1:-1)*1.83,pz=z+(j===0?-1:1)*1.83;
        w.B(px,y,pz,.055,2.4,.055,'metal',{nc:1});
        for(let k=0;k<6;k++)w.B(px+.09+k*.15,y+1.72+k*.04,pz,.15,.65-k*.08,.05,'luz',{nc:1,tint:tinte});
        w.B(x+dx*1.88,y+.016,z+dz*1.88,dx?.16:1.55,.02,dz?.16:1.55,'luz',{nc:1,tint:[1,.075,.025]});
      }
      const q=r.puntos[i+1];
      if(q){
        // Flecha orientada al salto siguiente.
        const ang=Math.atan2(q.x-x,q.z-z);
        for(const s of [-1,1])w.G(marca,x+s*.15*Math.cos(ang),y+(i?.045:.08),z-s*.15*Math.sin(ang),'luz',
          {s:[.12,.025,.5],ry:ang-s*.72,tint:tinte});
      }
      w.light(x,y+.32,z,r.color,meta?1.8:.85,meta?5:3,.38);
    }
  }
}

export function refugio(w,p){
  return w.miradores?.find(m=>p.y>=m.y-.12&&p.y<m.y+2&&Math.abs(m.x-p.x)<2.4&&Math.abs(m.z-p.z)<2.4);
}
// Una única vía de asalto por mirador. El atacante despega fuera del
// voladizo y solo avanza hacia la plataforma cuando supera el borde.
export function asalto(g,e,m){
  if(e.pos.y>=m.y-.12&&!e.trepa)return false;
  if(e.trepa){
    if(e.ground||g.t>e.trepa){e.trepa=0;return true;}
    if(e.pos.y>=m.y+.03){
      e.vel.x=(m.x-e.pos.x)*3.6;e.vel.z=(m.z-e.pos.z)*3.6;
    }
    return true;
  }
  const a=m.entrada;
  if(e.rastra||!e.ground||Math.hypot(a.x-e.pos.x,a.z-e.pos.z)>.72||e.pos.y>.5)return true;
  if(m.alerta===undefined||g.t-m.alerta>2)m.turno=Math.max(m.turno,g.t+3);
  m.alerta=g.t;
  if(g.t>=m.turno){
    m.turno=g.t+(e.jefe?3:5);e.trepa=g.t+2;e.jumped=true;e.ground=false;e.vuela=1;
    e.vel.set(0,Math.sqrt(40*(m.y-e.pos.y+1)),0);
  }
  return true;
}
