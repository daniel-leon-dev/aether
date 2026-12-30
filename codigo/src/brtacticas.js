const distancia=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const altura=(p,h)=>({x:p.x,y:p.y+h,z:p.z});

// Busca desde el lado del bot. Solo usa la última posición observada del rival.
export function cobertura(w,e,rival,zona){
  const p=e.pos, origen=altura(rival,1.55), rumbo=Math.atan2(p.z-rival.z,p.x-rival.x);
  for(const radio of [3,6,9]){
    for(const giro of [1,-1,.5,-.5,0,1.5,-1.5,2]){
      const a=rumbo+giro*Math.PI/2,x=p.x+radio*Math.cos(a),z=p.z+radio*Math.sin(a);
      const y=w.suelo(x,p.y+.6,z),destino={x,y,z};
      if(Math.abs(y-p.y)>.65||!zona.dentro(x,z,0)||!w.free(x,y+.05,z,e.r,1.8))continue;
      if(w.los(origen,altura(destino,1.25))||!w.los(altura(p,.8),altura(destino,.8)))continue;
      let libre=true;
      for(let i=1;i<radio;i++){
        const px=p.x+(x-p.x)*i/radio,pz=p.z+(z-p.z)*i/radio,h=w.suelo(px,p.y+.6,pz);
        if(Math.abs(h-p.y)>.65||!w.free(px,h+.05,pz,e.r,1.8)){libre=false;break;}
      }
      if(libre)return destino;
    }
  }
  return null;
}

// alcance: hasta donde llega su arma; si le disparan desde mas lejos, se cubre en vez de quedarse al descubierto
export function maniobra(g,e,visible,arma,alcance=Infinity){
  if(e.fuera||e.nada||!e.last||g.t-e.lastT>6){e.refugio=null;return null;}
  // sin arma y encima del rival: pelea a cuchillo
  if(!arma&&distancia(e.pos,e.last)<9){e.refugio=null;return null;}
  if(e.refugio&&g.t>=e.hastaRefugio)e.refugio=null;
  const bajoFuego=g.t-e.lastHit<1.6;
  const peligro=e.reload||!arma?.n||e.hp<48||bajoFuego||visible&&distancia(e.pos,e.last)>alcance;
  if(!e.refugio&&(visible||bajoFuego)&&peligro&&g.t>=(e.buscarT??0)&&distancia(e.pos,e.last)>5){
    e.buscarT=g.t+1.4;
    e.refugio=cobertura(g.w,e,e.last,g.br.zona);
    if(e.refugio){
      e.hastaRefugio=g.t+distancia(e.pos,e.refugio)/5+ (e.hp<48?5:2.4);
      e.ruta=null;
    }
  }
  // sin balas y bajo fuego, si no hay donde cubrirse, se aleja del tirador
  if(!e.refugio&&!arma?.n&&bajoFuego){
    const dx=e.pos.x-e.last.x,dz=e.pos.z-e.last.z,d=Math.hypot(dx,dz)||1;
    return {x:e.pos.x+dx/d*8,y:e.pos.y,z:e.pos.z+dz/d*8,sp:5.6};
  }
  // le dispara un francotirador desde mas lejos de lo que llega su arma y no hay donde cubrirse: corre en zigzag apartandose
  // de su linea de tiro (antes se quedaba quieto o iba derecho hacia el y era un blanco facil)
  const lejos=distancia(e.pos,e.last);
  if(!e.refugio&&arma?.n&&lejos>alcance&&g.t-e.lastHit<5){
    const dx=e.pos.x-e.last.x,dz=e.pos.z-e.last.z,d=lejos||1,lado=Math.floor(g.t/1.1+(e.id|0)*.37)%2?1:-1;
    return {x:e.pos.x+(dx/d*.45-dz/d*lado)*8,y:e.pos.y,z:e.pos.z+(dz/d*.45+dx/d*lado)*8,sp:5.6};
  }
  if(!e.refugio)return null;
  if(distancia(e.pos,e.refugio)>.45)return {...e.refugio,sp:5.6};
  if(!visible){e.crouch=true;return {...e.pos,sp:0};}
  e.refugio=null;
  return null;
}

// El primero mantiene el ángulo. Los demás se abren a lados alternos.
export function flanco(e,grupo){
  const activos=grupo.filter(x=>x.alive&&!x.cae&&x.see&&x.target===e.target&&distancia(x.pos,e.pos)<55);
  const i=activos.indexOf(e);
  return i<=0?0:i%2?1:-1;
}

export function rescate(g,e,grupo){
  let objetivo=null,mejor=260;
  for(const c of grupo){
    if(!c.alive||!c.cae||c===e)continue;
    const d=distancia(c.pos,e.pos);
    if(d>=mejor)continue;
    let elegido=null,coste=Infinity;
    for(const s of grupo){
      if(!s.alive||s.cae||s.veh||s.fase)continue;
      const r=distancia(s.pos,c.pos);
      if((s===g.p?g.br.ayudando:s.ayudando)===c.ni&&r<2.2&&(!s.rem||s.ayudaHasta>g.br.t)){elegido=s;break;}
      if(!s.brb||s.lejos||s.see||s.cura||g.t-s.lastHit<1.5)continue;
      if(r>=4&&(g.t-(s.ultimaVez??-99)<=4||g.t-s.lastHit<=3))continue;
      const valor=r+Math.abs(s.pos.y-c.pos.y)*4;
      if(valor<coste){coste=valor;elegido=s;}
    }
    if(elegido===e){objetivo=c;mejor=d;}
  }
  return objetivo;
}
