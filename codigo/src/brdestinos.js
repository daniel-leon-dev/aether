import {THREE as T,rng} from './util.js';
import {Vehiculo} from './vehiculos.js';
import {cajaFuerte,cargaAerea} from './botin.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {dinoModelo,anima,mueveCajas,Dinos,DINO} from './brdinos.js';

const cubo=new T.BoxGeometry(),gris=0x465564,oro=0xffb521,rojo=0xcd3529,azul=0x208dad,blanco=0xe6e1d1;
const materiales=new Map();
function bloque(g,x,y,z,w,h,d,color){
  if(!materiales.has(color))materiales.set(color,new T.MeshStandardMaterial({color}));
  const m=new T.Mesh(cubo,materiales.get(color));m.scale.set(w,h,d);m.position.set(x,y+h/2,z);g.add(m);return m;
}
function cartel(grupo,texto,x,y,z,w){
  const c=document.createElement('canvas');c.width=768;c.height=128;
  const t=c.getContext('2d');t.fillStyle='#132031';t.fillRect(0,0,768,128);
  t.fillStyle='#ffc349';t.font='bold 72px sans-serif';t.textAlign='center';t.fillText(texto.toUpperCase(),384,92,730);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,w/6),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  m.position.set(x,y,z);grupo.add(m);return {m,t,tex};
}
function recorrido(d,n,f,color,periodo){
  const puntos=Array.from({length:96},(_,i)=>new T.Vector3(...f(i*Math.PI/48)));
  const curva=new T.CatmullRomCurve3(puntos,true);
  d.m.add(new T.Mesh(new T.TubeGeometry(curva,160,.17,6,true),new T.MeshStandardMaterial({color:gris})));
  for(let i=0;i<4;i++){
    const m=new T.Group();d.m.add(m);
    bloque(m,0,0,0,2,.22,2,color);bloque(m,0,.2,-.92,2,.8,.2,color);
    for(const s of [-1,1])bloque(m,s*.94,.2,0,.12,.65,2,color);
    d.viajes.push({m,n,curva,periodo,desfase:i/4,d});
  }
}
function monta(g,d){
  const {x,y,z,id}=d,m=d.m=new T.Group();m.position.set(x,y,z);g.w.scene.add(m);
  d.solidos=[];d.viajes=[];d.bestias=[];
  const B=(a,b,c,w,h,l,color,choque=true)=>{
    const mesh=bloque(m,a,b,c,w,h,l,color);
    if(choque){
      const q={x0:x+a-w/2,x1:x+a+w/2,y0:y+b,y1:y+b+h,z0:z+c-l/2,z1:z+c+l/2,m:'metal'};
      g.w.pon(q);d.solidos.push(q);mesh.userData.caja=q;
    }
    return mesh;
  };
  const coche=(t,a,c,ang=0)=>{const v=new Vehiculo(g,t,x+a,z+c,ang,g.br.veh.length+1);g.br.veh.push(v);return v;};
  const r=rng(g.br.sem+700+id);
  let numero=0;
  const caja=(a,c,L=cargaAerea(r))=>g.brCajaFija({x:x+a,y:y+.1,z:z+c},L,d.n,7200000+id*500+numero++*30);
  const rotulo=(a,b,c,w=12)=>cartel(m,d.n,a,b,c,w);
  const pares=[-1,1];
  if(id===0){
    B(0,-6,0,31,6,104,gris);
    for(const s of pares)B(s*12,0,0,.3,.04,99,oro,false);
    for(let i=-45;i<48;i+=6)B(0,.01,i,.4,.03,3,blanco,false);
    B(-11,0,0,7,9,16,0x69767a);B(-11,9,0,9,3,12,azul);B(-11,12,0,.4,9,.4,gris);
    rotulo(-11,6,8.1,7);coche('heli',6,-25);coche('avioneta',0,22);coche('lancha',20,8);
    for(let j=0;j<10;j++)B(16+j*.85,-5,j*.01,1,5-j*.42,4,gris);
    caja(-7,-12);caja(-6,13);
  }else if(id===1){
    recorrido(d,'Noria',a=>[-10+10*Math.sin(a),10.4-10*Math.cos(a),3],rojo,25);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;B(-10+5*Math.sin(a),10.4-5*Math.cos(a)-5,2.7,.18,10,.18,i%2?oro:azul,false).rotation.z=a;}
    B(-10,0,1.3,.65,11,.7,gris);
    recorrido(d,'Montaña rusa',a=>[14+8*Math.cos(a),.45+5*(1-Math.cos(2*a)),19*Math.sin(a)],oro,12);
    for(const s of pares){B(14,0,s*19,.6,10,.6,rojo);coche('choque',s*4,16);}
    rotulo(0,5,21);caja(1,12);
  }else if([2,3,5,9].includes(id)){
    const color=[,,oro,rojo,,azul,,,,0xa74bb2][id];
    for(const s of pares){B(16*s,0,0,.45,6,24,blanco);B(10*s,0,12,12,6,.45,blanco);}
    B(0,0,-12,32,6,.45,blanco);B(0,6,0,34,.5,26,gris);B(0,4,12.4,33,2,.5,color);
    rotulo(0,5,12.7);
    if(id===3||id===5){
      B(0,0,-8,2,1.3,1.2,color);cartel(m,id===3?'Desfibrilador':'Mutación',0,2,-8,4);
    }
    if(id===2){
      for(const s of pares)B(s*9,0,-4,14,6,.55,gris);
      d.puerta=B(0,0,-4,4,6,.5,0xa6915a);cartel(m,'Explosivos',0,3,-3.69,4);
      for(const s of pares){B(s*8,0,3,9,1.1,1.6,0x7d5031);caja(s*4,-8,cajaFuerte(r));}
    }else if(id===3){
      B(0,6.5,10,1,4,1,rojo);B(0,8,10,4,1,1,rojo);
      for(const s of pares)for(const j of [-7,0,7]){
        B(s*9,0,j,5,.65,2,azul);B(s*9,.65,j,5,.18,2,blanco);
        caja(s*5,j,[{k:'kit',n:1},{k:'venda',n:4}]);
      }
    }else if(id===5){
      for(const s of pares)for(const j of [-6,0,6]){
        B(s*9,0,j,3,4,3,0x26be99);B(s*9,4,j,3.3,.5,3.3,gris);
        caja(s*5,j,[{k:'adrenalina',n:1},{k:'muelle',n:2}]);
      }
    }else{
      for(const s of pares)for(let j=-8;j<10;j+=6){
        B(s*10,0,j,10,4,.3,gris);B(s*10,0,j+2,6,1.1,1,color);caja(s*5,j+3);
      }
      for(let j=0;j<14;j++)B(-2,j*.22,5-j*.6,2,.22,.62,gris);
      B(0,3,-7,8,.15,6,gris);cartel(m,'Planta alta',0,4,-8,5);caja(0,-6);
      coche('carrito',2,9);coche('carrito',-2,9);
    }
  }else if(id===4){
    for(const s of pares){
      for(let j=0;j<9;j++)B(s*(19+j*1.1),0,0,1.12,.5+j*.48,60,j%2?azul:blanco);
      for(const a of pares)B(a*5,0,s*26,.2,3,.2,blanco);
      B(0,3,s*26,10,.2,.2,blanco);
    }
    B(0,0,0,38,.04,58,0x3d924c);B(0,.04,0,38,.02,.22,blanco,false);
    d.marcador=rotulo(0,9,-29,24);B(0,0,-30,.6,9,.6,gris);caja(8,21);
  }else if(id===6){
    for(const s of pares)for(let i=-24;i<=24;i+=4){
      B(24*s,0,i,.35,4,.35,gris);if(Math.abs(i)>3)B(i,0,s*24,.35,4,.35,gris);
    }
    rotulo(0,5,24);
    // tres dinosaurios (brdinos.js): se les puede matar
    for(let i=0;i<3;i++){
      const b=dinoModelo([0x4b7a2c,0xb0642a,0x3f6f86][i]);m.add(b);b.position.set(i*10-10,0,-6);
      const a={b,ataque:0,vida:DINO.vida,p:new T.Vector3(x+i*10-10,y,z-6)};mueveCajas(g,a);d.bestias.push(a);
    }
    caja(0,0,cajaFuerte(r));
  }else if(id===7){
    for(let j=-24;j<=24;j+=4){
      for(const s of pares)B(s*7,0,j,1,5,1,0x744429);
      B(0,5,j,15,.7,1,0x744429);
    }
    for(const s of pares)B(s*9,0,0,3,6,50,gris);
    B(0,6,0,21,2,50,gris);rotulo(0,5.9,25.1);
    recorrido(d,'Vagoneta',a=>[4*Math.cos(a),.28,21*Math.sin(a)],gris,13);
    caja(0,-19,[{k:'granada',n:3},{k:'mina',n:2}]);
  }else if(id===8){
    B(0,0,0,2,24,2,oro);B(0,23,0,40,1.2,1.5,oro);B(-17,20,0,5,3,3,gris);
    d.cable=B(14,2,0,.14,21,.14,gris,false);d.carga=B(14,0,0,4,2,4,rojo);
    for(const s of pares)for(let j=0;j<4;j++)B(-12+j*4,0,s*13,3,2+j,3,gris);
    rotulo(0,6,1.1,8);caja(14,6);
  }else if(id===10){
    for(let j=0;j<96;j++){
      const a=j*Math.PI/48;
      for(const s of [-1,0,1])B((54+s*6)*Math.sin(a),0,(36+s*6)*Math.cos(a),4.3,s?.65:.06,s?.55:12,s?(j%2?rojo:blanco):gris,false).rotation.y=a;
    }
    for(const s of pares){coche('deportivo',s*6,36,Math.PI/2);B(s*10,0,0,3,4,3,rojo);}
    for(const s of pares){
      const rampa=B(0,0,s*-36,10,.28,5,oro,false);
      rampa.rotation.z=s*.3;rampa.position.y=1.48;
    }
    rotulo(0,5,0,20);caja(3,0);
  }else{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,X=21*Math.cos(a),Z=21*Math.sin(a);
      B(X,0,Z,.65,6,.65,0x77442a);
      for(let j=0;j<3;j++)B(X,6,Z,8,.35,1.6,0x427b30,false).rotation.y=j*1.05;
    }
    for(let i=-2;i<=2;i++)caja(i*3,0,cajaFuerte(r));
    coche('lancha',0,65);
  }
}
export function destinos(g){
  for(const d of g.br.G.destinos||[])monta(g,d);
}
export function abreBanco(g,remoto=false){
  const d=g.br.G.destinos.find(d=>d.id===2);
  if(!d?.puerta)return;
  g.w.quita(d.puerta.userData.caja);d.puerta.removeFromParent();d.puerta=null;
  if(g.net&&!remoto)net.manda({t:'bbanco'});
  g.ui.toast('Banco · cámara acorazada abierta');
}
export function acciona(g,d,remoto=false){
  if(!d||d.id!==8||d.fin>g.br.t)return;
  d.fin=g.br.t+12;
  if(g.net&&!remoto)net.manda({t:'bgrua'});
}
export function pasoDestinos(g,dt){
  const br=g.br,p=g.p;br.atraccion=null;br.grua=null;br.consola=null;
  if(p.cae||!p.alive)br.montado=null;
  for(const d of br.G.destinos){
    const cerca=p.pos.distanceTo(d.m.position)<85;
    d.m.visible=g.cam.position.distanceTo(d.m.position)<1300;
    for(const v of d.viajes){
      const f=(br.t/v.periodo+v.desfase)%1;
      v.curva.getPoint(f,v.m.position);
      const dir=v.curva.getTangent(f);
      v.m.rotation.y=Math.atan2(dir.x,dir.z);
      if(!cerca)continue;
      const pos=v.m.position.clone().add(d.m.position);
      if(br.montado===v){p.pos.copy(pos);p.pos.y+=.25;p.vel.set(0,0,0);}
      else if(pos.distanceTo(p.pos)<3.7)br.atraccion=v;
    }
    if(cerca&&(d.id===3||d.id===5)&&Math.hypot(p.pos.x-d.x,p.pos.z-d.z+8,p.pos.y-d.y)<3)br.consola=d;
    if(cerca&&d.id===9&&!p.veh&&!p.fase&&p.ground&&Math.abs(p.pos.x-d.x+2)<1&&p.pos.z-d.z<5.4&&p.pos.z-d.z>-3.6)p.pos.z-=dt*2.7;
    if(d.id===10)for(const v of br.veh){
      if(!v.conductor||v.T.aire||v.T.agua||Math.abs(v.pos.x-d.x)>5||Math.abs(Math.abs(v.pos.z-d.z)-36)>2.7||v.pos.y>d.y+.5||Math.abs(v.v)<9)continue;
      v.vy=Math.min(15,Math.abs(v.v)*.46);
    }
    if(d.id===8){
      if(cerca&&Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<4)br.grua=d;
      const y=d.fin>br.t?Math.sin((d.fin-br.t)*Math.PI/12)*16:0;
      if(y||d.carga.position.y!==1){
        const q=d.carga.userData.caja;g.w.quita(q);q.y0=d.y+y;q.y1=q.y0+2;g.w.pon(q);
        d.carga.position.y=y+1;d.cable.scale.y=21-y;d.cable.position.y=12.5+y/2;
      }
    }
    if(d.marcador&&d.m.visible&&(d.sig||0)<=br.t){
      d.sig=br.t+1;const {tex,t}=d.marcador;
      t.fillRect(0,0,768,128);t.fillStyle='#132031';t.fillText(g.ents.filter(e=>e.alive).length+' VIVOS · '+p.k+' BAJAS',384,92,730);
      t.fillStyle='#ffc349';tex.needsUpdate=true;
    }
    for(const a of d.bestias){
      const pos=a.b.position.clone().add(d.m.position),ve=d.m.visible&&g.cam.position.distanceTo(pos)<260;
      if(a.muerto){if(ve)Dinos.cae(a,dt);continue;}
      // persigue a quien le ha disparado aunque esté más lejos; si no, al que tenga más cerca
      let q=null,min=DINO.vista;
      if(a.enfado?.alive&&br.t<a.enfadoT&&!a.enfado.veh&&pos.distanceTo(a.enfado.pos)<DINO.lejos){q=a.enfado;min=pos.distanceTo(q.pos);}
      else for(const e of g.ents)if(e.alive&&!e.fase&&!e.veh){
        const dist=pos.distanceTo(e.pos);if(dist<min){min=dist;q=e;}
      }
      const meta=q?.pos||new T.Vector3(d.x,d.y,d.z);
      const sentido=meta.clone().sub(pos);sentido.y=0;let v=0;
      if(sentido.length()>2.6){
        v=q?2:1;a.b.position.addScaledVector(sentido.normalize(),dt*(q?DINO.corre:DINO.anda));
        // gira poco a poco hacia donde va
        const ang=Math.atan2(-sentido.x,-sentido.z);let da=ang-a.b.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));a.b.rotation.y+=da*Math.min(1,dt*6);
        a.b.position.y=g.w.h(pos.x,pos.z)-d.y;
        a.p.copy(a.b.position).add(d.m.position);mueveCajas(g,a);
      }
      a.rugido=Math.max(0,(a.rugido||0)-dt);a.boca=a.boca||0;a.boca+=((a.rugido>0?1:q&&min<7?.45:0)-a.boca)*Math.min(1,dt*8);
      if(ve){anima(a,dt,v);Dinos.pinta(a,dt);}
      if(q&&min<3.4&&br.t>a.ataque&&!q.aj&&!q.rem){a.ataque=br.t+1.4;a.rugido=.45;g.damage(q,DINO.dano,null,false,pos,{name:'Dinosaurio'});if(Math.random()<.4)sfx.toro(pos,0);}
    }
    Dinos.envia(g,d);
  }
}
export function usaDestino(g){
  const br=g.br;
  if(br.montado){br.montado=null;g.p.amortigua=g.t+3;g.p.vel.y=3;return true;}
  if(br.atraccion){br.montado=br.atraccion;sfx.charge();return true;}
  if(br.consola){
    const d=br.consola,p=g.p;
    if(d.listo>br.t){g.ui.toast('Recargando · '+Math.ceil(d.listo-br.t)+' s');return true;}
    if(d.id===5){br.mutacion=br.t+45;g.ui.toast('Mutación · velocidad doble durante 45 s');}
    else{
      const miembros=br.equipos[p.team].m;
      const herido=miembros.find(e=>e.cae&&e.pos.distanceTo(p.pos)<7);
      if(herido)g.reanimaHospital(herido);else p.hp=p.max;
      g.ui.toast(herido?'Desfibrilador activado':'Tratamiento completo');
    }
    d.listo=br.t+60;return true;
  }
  if(br.grua){acciona(g,br.grua);return true;}
  return false;
}
export function quitaDestinos(g){
  for(const d of g.br.G.destinos||[]){
    d.m?.removeFromParent();for(const q of d.solidos||[])g.w.quita(q);for(const a of d.bestias||[])for(const q of a.cajas||[])g.w.quita(q);
    d.m?.traverse(o=>{if(o.geometry&&o.geometry!==cubo&&!o.geometry.userData.comun)o.geometry.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();}});
  }
}
