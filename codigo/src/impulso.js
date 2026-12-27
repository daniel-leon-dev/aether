export function dirige(v,eje,dt){
  const a=eje*1.35*dt,c=Math.cos(a),s=Math.sin(a),x=v.x;
  v.x=c*x-s*v.z;
  v.z=s*x+c*v.z;
}

export function salto(p,w,t,pulsa,activo,frente,lado,sy,cy){
  const nuevo=pulsa&&!p.jl;
  p.jl=pulsa;
  if(!activo){p.pedido=p.borde=p.inercia=-1;return false;}
  if(p.ground){p.borde=t+.09;p.apoyo=false;p.inercia=-1;}
  if(nuevo)p.pedido=t+.12;
  if(p.pedido>=t&&p.borde>=t&&p.vel.y<=0){
    if(p.slide>0)p.inercia=t+.28;
    p.vel.y=7;
  }else if(!p.ground&&!p.apoyo&&p.vel.y<3&&p.vel.y> -8){
    const {x,y,z}=p.pos;
    const cerca=p.r+.22;
    if(frente>0&&pulsa&&w.ray(x,y+.22,z,-sy,0,-cy,cerca)<cerca){
      // La cornisa debe tener suelo y espacio para el cuerpo. El motor mueve al jugador.
      const X=x-sy*.65,Z=z-cy*.65,h=1.05-w.ray(X,y+1.05,Z,0,-1,0,1.05);
      if(!(h>.15&&h<.78)||!w.free(X,y+h+.01,Z,p.r,1.8)||!w.free(x,y+.01,z,p.r,1.8+h))return false;
      p.vel.y=Math.sqrt(40*(h+.12));p.vel.x=-sy*4;p.vel.z=-cy*4;
    }else if(nuevo&&lado&&w.ray(x,y+.85,z,lado*cy,0,-lado*sy,cerca)<cerca){
      p.vel.x=-lado*cy*6-sy*frente*3;p.vel.z=lado*sy*6-cy*frente*3;p.vel.y=5;
    }else return false;
    p.apoyo=true;p.inercia=t+.22;
  }else return false;
  p.pedido=p.borde=-1;
  p.ground=false;p.slide=0;
  return true;
}
