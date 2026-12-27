// El anfitrión elige variantes, mueve los monstruos y resuelve golpes.
// El invitado recibe el aspecto antes de la foto de alta y los avisos de ataque.
import {THREE,clamp,rand,pick} from './util.js';
import {net} from './duelo.js';
import {Z} from './zombis.js';
import {sfx} from './audio.js';

const V=(...a)=>new THREE.Vector3(...a), A=V(), B=V();
const nombres=['','El Aullador','El Acorazado','La Acechadora','El Corruptor','El Devorador','El Verdugo','La Madre','El Coloso','El Heraldo Astral'];
const colores=['','#ffbb49','#80c8ee','#ff5586','#97ff46','#ff7149','#ff5625','#53f5c2','#ffd456','#c176ff'];
const avisos=['','¡Interrumpe el aullido!','Apunta a las piernas o la espalda','¡Esquiva el salto!','¡Ácido! Sal del círculo','¡Rompe el agarre disparando al brazo!','¡Embestida! Apártate','¡Dispara a La Madre para destruir el nido!','Salta ante el temblor','¡Sal del portal!'];
const humano=g=>!g.net||net.host;
const gente=g=>g.ents.filter(e=>(e.player||e.rem)&&e.alive&&!e.caido);
const estado=z=>z.director??={reloj:0,ritmo:1,quietos:new Map(),altas:new Map(),zonas:[],especial:0};
const fuera=(g,e)=>g.z.historia?.arena||e?.historia||e?.ni>=1000000;
const fase=e=>e.hp/e.max>.7?1:e.hp/e.max>.3?2:3;
const visible=(g,a,b)=>g.w.los(A.set(a.x,a.y+1,a.z),B.set(b.x,b.y+1,b.z));
const envia=(g,m)=>{if(g.net&&net.host)net.manda({t:'zh',...m});};

// Todas las piezas están ancladas a huesos. Se comparten recursos entre las
// apariciones y se retiran los accesorios al reciclar un cuerpo del fondo.
const modelos=new Map(), tintas=new Map();
function pieza(e,hueso,forma,color,x,y,z,w,h,d,rx=0,rz=0){
  if(!modelos.has(forma))modelos.set(forma,forma==='caja'?new THREE.BoxGeometry():forma==='aro'?new THREE.TorusGeometry(.5,.052,6,20):forma==='pua'?new THREE.ConeGeometry(.5,1,6):new THREE.IcosahedronGeometry(.5,1));
  if(!tintas.has(color))tintas.set(color,color==='#374559'?new THREE.MeshStandardMaterial({color,metalness:.6,roughness:.48}):new THREE.MeshBasicMaterial({color,toneMapped:false}));
  const m=new THREE.Mesh(modelos.get(forma),tintas.get(color));
  m.userData.keep=1;m.position.set(x,y,z);m.rotation.set(rx,0,rz);m.scale.set(w,h,d);
  e.ch.bones[hueso].add(m);e.ch.apendices.push(m);return m;
}
function aspecto(e,k){
  const c=colores[k],placa='#374559';
  const hueso=(...a)=>pieza(e,...a);
  e.nucleo=hueso('chest','luz',c,0,.065,-.16,.11,.14,.08);
  if(k===1)for(let i=0;i<3;i++)hueso('neck','aro',c,0,.025*i,-.05,.17+i*.035,.18,.18,Math.PI/2);
  if(k===2||k===8){
    e.placas=[hueso('chest','caja',placa,0,.015,-.15,.42,.33,.13),hueso('head','caja',placa,0,.155,0,.31,.14,.31)];
    for(const s of [-1,1])e.placas.push(hueso('chest','caja',placa,s*.236,.15,0,.18,.17,.34,0,-s*.2));
    hueso('head','caja',c,0,.115,-.16,.25,.028,.03);
  }
  if(k===3||k===6)for(const s of [-1,1])for(let i=0;i<3;i++)hueso('chest','pua',c,s*(.16+.023*i),.2-i*.09,.11,.086,k===6?.54:.29,.07,.5+i*.22,-s*.68);
  if(k===4||k===7)for(const s of [-1,1])for(let i=0;i<3;i++)hueso('chest','luz',c,s*(.15+.03*i),.19-i*.105,.1,.18,.18,.18);
  if(k===5)for(let i=0;i<4;i++)hueso('uaR','pua',c,.09,-.058*i,.01,.095,.25,.09,.3,-1.05);
  if(k===9)for(let i=0;i<2;i++)hueso('chest','aro',c,0,.32,.24,.68+i*.22,.68+i*.22,.5,i*.48);
}
function variante(g,e,k){
  if(!k)return;
  e.ch.variante=e.horda=k;e.name=nombres[k];e.hTiempo=e.jefe?3:rand(1,2.4);e.hFase=1;
  if(!e.aj&&!e.jefe){
    e.max=e.hp=Math.ceil(e.hp*[1,.88,1.4,.85,1.08,1.48][k]);
    e.v=[0,2.25,2.4,5.5,2.8,3.55][k];
  }
  aspecto(e,k);
  if(e.jefe){estado(g.z).jefe=e;g.ui.toast(e.name+' · '+['Esquiva su carga','Destruye sus nidos','Rompe sus placas','Evita los portales'][k-6]);}
  else if(k===2)sfx.martillo(e.pos);
}
function elige(g,e,h){
  const z=g.z;
  if(e.jefe)return 6+(Math.max(1,Math.floor(z.ronda/5))-1)%4;
  const caza=z.noche?.ev===4,r=caza?Math.max(8,z.ronda):z.ronda;
  if(r<4||e.z==='bomba'||h.especial>g.t||h.ritmo<.85||h.cria)return 0;
  const vivos=z.vivos?.filter(o=>o.alive&&o.horda&&!o.jefe)||[];
  if(vivos.length>=(g.net?4:3)+(caza?1:0))return 0;
  const lista=[1,2,3,4,5].filter(k=>r>=[0,4,6,8,11,15][k]&&!vivos.some(o=>o.horda===k));
  if(!lista.length||h.estreno===z.ronda&&Math.random()>(caza?.5:.19))return 0;
  const k=h.estreno!==z.ronda?lista.at(-1):pick(lista);
  h.estreno=z.ronda;h.especial=g.t+(caza?rand(1.5,2.5):rand(3.5,6));return k;
}
function director(g,h,dt){
  const z=g.z;
  if(z.pausa>0){h.ritmo=1;h.quietos.clear();return;}
  if(z.cad>0)z.cad-=dt*(h.ritmo-1);
  h.reloj-=dt;if(h.reloj>0)return;h.reloj=.5;
  const jugadores=gente(g);let riesgo=0;
  for(const p of jugadores){
    let sitio=h.quietos.get(p);
    if(!sitio||sitio.pos.distanceToSquared(p.pos)>16){sitio={pos:p.pos.clone(),t:g.t};h.quietos.set(p,sitio);}
    let cerca=0;for(const e of z.vivos)if(e.pos.distanceToSquared(p.pos)<49)cerca++;
    const am=p.am?.[p.slot],escaso=p.player&&am&&!am.r&&am.n<=4;
    riesgo=Math.max(riesgo,(1-p.hp/p.max)*.67+Math.min(.6,cerca*.11)+(g.t-p.lastHit<2?.23:0)+(escaso?.16:0));
  }
  h.separados=jugadores.length===2&&jugadores[0].pos.distanceToSquared(jugadores[1].pos)>625;
  if(riesgo>.7&&!(h.descanso>g.t)){h.descanso=g.t+13;h.alivio=g.t+3.4;}
  h.ritmo=h.alivio>g.t?.38:riesgo>.55?.8:riesgo<.18&&z.ronda>=3?1.32:1;
  // El aullido adelanta entradas de la misma ronda, sin añadir bajas obligatorias.
  if(h.llamada>g.t&&riesgo<.7)h.ritmo=2.4;
}

function marca(g,k,p,radio,tiempo,autor){
  const h=estado(g.z);
  const m=new THREE.Mesh(new THREE.RingGeometry(.9,1,42),new THREE.MeshBasicMaterial({color:colores[k],side:THREE.DoubleSide,transparent:true,opacity:.8,depthWrite:false}));
  m.position.copy(p);m.position.y+=.045;m.rotation.x=-Math.PI/2;m.scale.setScalar(radio);
  g.w.scene.add(m);h.zonas.push({m,k,p:p.clone(),radio,t:tiempo,max:tiempo,autor,tick:0});
}
function limpia(a){a.m.removeFromParent();a.m.geometry.dispose();a.m.material.dispose();}
function zonas(g,h,dt){
  for(let i=h.zonas.length;i--;){
    const a=h.zonas[i];a.t-=dt;
    if(a.t<=0||g.z.pausa>0||fuera(g)){limpia(a);h.zonas.splice(i,1);continue;}
    a.m.material.opacity=.6+.28*Math.sin(a.t*13);
    if(a.k!==4||a.max-a.t<1)continue;
    a.tick-=dt;if(a.tick>0)continue;a.tick=.48;
    for(let n=0;n<6;n++){
      const r=rand(a.radio),b=rand(6.28);
      g.fx.spark.add(a.p.x+r*Math.sin(b),a.p.y+.08,a.p.z+r*Math.cos(b),0,.7,0,.3,1,.05,.8,.18,.48,0);
    }
    if(humano(g)&&a.autor)for(const p of gente(g)){
      if(p.pos.distanceTo(a.p)<a.radio&&visible(g,p.pos,a.p))g.damage(p,9,a.autor,false,a.p,{name:'Ácido'});
    }
  }
}
function alerta(g,e,k,p,tiempo){
  if(k===4||k===9||k===7)marca(g,k,p,k===9?3.7:k===4?2.45:1.55,k===4?5.8:tiempo,e);
  if(k===4)g.fx.seg(A.copy(e.pos).setY(e.pos.y+1.5),p,.065,colores[k],.95,1);
  if(k===6||k===3)g.fx.seg(A.copy(e.pos).setY(e.pos.y+.09),B.copy(p).setY(p.y+.09),.035,colores[k],tiempo,0);
  if(k===1)sfx.zombi(e.pos,2);else if(k===4)sfx.llama(e.pos);else if(k===9)sfx.arc(p);else if(k===6)sfx.martillo(e.pos);else sfx.zombi(e.pos,1);
  if(e.pos.distanceTo(g.p.pos)<20||e.jefe)g.ui.toast(avisos[k]);
  e.hAviso=g.t+tiempo;
}
function prepara(g,e,p,k,tiempo){
  const b=p.clone();e.hAtaque={k,b,t:tiempo,hp:e.hp};
  alerta(g,e,k,b,tiempo);envia(g,{a:'aviso',i:e.ni,k,p:b.toArray(),u:tiempo});
}
function nido(g,e,h,b){
  const z=g.z;
  if(z.vivos.length>=24)return;
  h.cria=true;
  try{
    for(let i=0;i<e.hFase+1;i++){
      const n=Z.cerca(g,A.set(b.x+rand(-2,2),b.y,b.z+rand(-2,2)),3);
      if(!n||gente(g).some(o=>o.pos.distanceTo(V(n.x,n.y,n.z))<3.5))continue;
      Z.crea(g,'corredor',V(n.x,n.y+.02,n.z),.74,Z.vida(z.ronda)*.42,rand(6.28),z.nz=(z.nz||99)+1);
    }
  }finally{h.cria=false;}
}
function resuelve(g,e,p,h,a){
  const b=a.b,k=a.k,delta=b.clone().sub(e.pos);delta.y=0;delta.normalize();
  if(k===1){
    h.llamada=g.t+3;
    // Si ya han salido todos, el grito atrae a los rezagados.
    for(const o of g.z.vivos)if(!o.jefe&&!o.rastra)o.hCarrera=g.t+3;
  }else if(k===3||k===6){
    e.hCarga={v:delta,t:k===3?.6:.86,vuelo:k===3};
    if(k===3){e.vel.y=5.6;e.ground=false;e.jumped=true;}
  }else if(k===5){
    if(!e.manco&&p.pos.distanceTo(e.pos)<2.7&&visible(g,e.pos,p.pos)){
      if(p===g.p)h.atrapado={e,t:2.1,hp:e.hp};
      else envia(g,{a:'agarre',i:e.ni});
      e.hParado=g.t+2.1;
    }
  }else if(k===7)nido(g,e,h,b);
  else if(k===9){
    e.pos.copy(b);e.vel.set(0,0,0);e.nx=0;e.go=null;e.nd=null;
    sfx.arc(b);g.fx.lamp(b,colores[k],50);
    for(const o of gente(g))if(o.pos.distanceTo(b)<3.7&&visible(g,o.pos,b)&&o.ground)g.damage(o,38+e.hFase*5,e,false,b,{name:'Onda astral'});
  }
}
function habilidad(g,e,p,dt,h){
  const k=e.horda;
  if(k===2||k===8||e.rastra)return;
  if(e.hAtaque){
    const a=e.hAtaque;a.t-=dt;
    if((k===7||k===1)&&a.hp-e.hp>e.max*(k===7?.045:.28)){
      e.hAtaque=null;e.hAviso=0;e.hParado=g.t+1.2;
      for(const zona of h.zonas)if(zona.autor===e)zona.t=0;
      g.ui.toast(k===7?'Nido destruido':'Aullido interrumpido');
      envia(g,{a:'corte',i:e.ni});return;
    }
    if(a.t<=0){e.hAtaque=null;resuelve(g,e,p,h,a);}
    return;
  }
  e.hTiempo-=dt;if(e.hTiempo>0||e.at>0||e.hCarga)return;
  const d=e.pos.distanceTo(p.pos);
  if(d>22||!visible(g,e.pos,p.pos)){e.hTiempo=.3;return;}
  if(k===1&&d>3)prepara(g,e,p.pos,k,1.8);
  else if(k===3&&d>3&&d<8&&e.ground)prepara(g,e,p.pos,k,.68);
  else if(k===4&&d>3.5&&d<16&&p.ground)prepara(g,e,p.pos,k,1);
  else if(k===5&&d<2.6&&!e.manco)prepara(g,e,p.pos,k,.65);
  else if(k===6&&d>3&&d<14&&e.ground)prepara(g,e,p.pos,k,1.25-e.hFase*.12);
  else if(k===7)prepara(g,e,e.pos,k,1.6);
  else if(k===9){
    const n=Z.cerca(g,p.pos,3);
    if(n)prepara(g,e,V(n.x,n.y+.02,n.z),k,1.65-e.hFase*.15);
  }
  e.hTiempo=e.hAtaque?(e.jefe?9-e.hFase*1.35:k===1?13:7):.25;
}
function carga(g,e,dt){
  const a=e.hCarga;a.t-=dt;
  const v=a.v,vel=a.vuelo?11:15;
  const muro=g.w.ray(e.pos.x,e.pos.y+.85,e.pos.z,v.x,0,v.z,vel*dt+.45)<vel*dt+.45;
  for(const o of gente(g))if(!muro&&o.pos.distanceTo(e.pos)<1.5&&visible(g,e.pos,o.pos)){
    g.damage(o,a.vuelo?25:44,e,false,e.pos,{name:a.vuelo?'Salto':'Embestida'});a.t=0;break;
  }
  if(muro||a.t<=0){
    e.hCarga=null;e.hParado=g.t+(muro?2.2:.78);e.ac=1;
    if(muro){sfx.boom(e.pos);g.fx.lamp(e.pos,'#ffb15c',28);}
    e.vel.x=e.vel.z=0;return;
  }
  e.vel.x=v.x*vel;e.vel.z=v.z*vel;e.yaw=Math.atan2(-v.x,-v.z);
}
function visual(g,e){
  if(!e.horda||fuera(g,e))return;
  const f=fase(e);
  if(e.placas)for(const m of e.placas){
    if(f!==1&&m.visible){
      const p=m.getWorldPosition(V());
      g.fx.trozo(1,p.toArray(),[rand(-2,2),3,rand(-2,2)],.2,2,'#536782',e.pos.y);
    }
    m.visible=f===1;
  }
  e.nucleo.scale.setScalar(e.hAviso>g.t?.32+.08*Math.sin(23*g.t):f===3?.245:.14);
  if(!e.jefe)return;
  if(f!==e.hFase){
    e.hFase=f;g.fx.lamp(e.pos,colores[e.horda],45);sfx.martillo(e.pos);
    g.ui.toast(e.name+(f===2?' · Fase II':' · Furia'));
  }
  if(e.hudFase===f)return;e.hudFase=f;
  const b=document.querySelector('#zb span');
  if(b){
    b.textContent=e.name+' · '+['','I','II','III'][f];
    const barra=document.querySelector('#zb i');if(barra)barra.style.background=colores[e.horda];
  }
}
export const Horda={
  crea(g,e){
    for(const m of e.ch.apendices||[])m.removeFromParent();e.ch.apendices=[];e.ch.variante=0;
    if(fuera(g,e))return;
    const h=estado(g.z),k=e.aj?h.altas.get(e.ni):elige(g,e,h);h.altas.delete(e.ni);
    if(k){variante(g,e,k);envia(g,{a:'tipo',i:e.ni,k});}
  },
  paso(g,dt){
    const h=estado(g.z);zonas(g,h,dt);if(fuera(g)){h.atrapado=null;return;}
    if(humano(g))director(g,h,dt);
    for(const e of g.z.vivos)visual(g,e);
    if(h.jefe&&!h.jefe.alive){
      const e=h.jefe;h.jefe=null;
      g.fx.lamp(e.pos,colores[e.horda],85);
      if(humano(g))Z.suelta(g,e.pos.clone().add(A.set(1,0,0)),['oro','golpe','bomba','oro'][e.horda-6]);
    }
    if(h.atrapado){
      const a=h.atrapado,e=a.e,p=g.p;a.t-=dt;
      if(!p.alive||p.caido||!e.alive||e.falta&3||e.hp<a.hp-e.max*.18||a.t<=0||e.pos.distanceTo(p.pos)>3)h.atrapado=null;
      else {p.vel.x=p.vel.z=0;p.slide=0;}
    }
  },
  flanco(g,p,q){
    const h=g.z.director,s=h?.quietos.get(p);
    if(!s||fuera(g)||h.ritmo<.85)return 0;
    const x=q.x-p.pos.x,z=q.z-p.pos.z;
    const lado=Math.abs(x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(Math.hypot(x,z)||1);
    return (g.t-s.t>8?8:h.separados?4:0)*lado;
  },
  mueve(g,e,p,dt,sp){
    if(fuera(g,e))return sp;
    if(!e.horda)return e.hCarrera>g.t?sp*1.35:sp;
    habilidad(g,e,p,dt,estado(g.z));
    if(e.hCarga){e.at=0;e.ac=.45;carga(g,e,dt);return 0;}
    if(e.hAtaque||e.hParado>g.t){e.at=0;e.ac=.3;return 0;}
    return e.jefe?sp*(1+(e.hFase-1)*.19):sp;
  },
  dano(g,e,q,head,miem){
    if(!e.horda||fuera(g,e)||g.z.pot.golpe&&!e.jefe)return q;
    if(e.horda===5&&(miem&3))return q*1.8;
    if(e.horda!==2&&e.horda!==8)return q;
    const f=fase(e);if(f===3)return q*(head?1.5:1.18);
    if(f===2||head||miem||g.parte==='leg')return q;
    const dx=e.pos.x-g.p.pos.x,dz=e.pos.z-g.p.pos.z;
    if(dx*Math.sin(e.yaw)+dz*Math.cos(e.yaw)<0)return q;
    if(!(e.hMetal>g.t)){sfx.impact(e.pos,'metal');e.hMetal=g.t+.18;}
    return q*.42;
  },
  rx(g,R,m){
    if(!g.z||net.host||!Number.isInteger(m.i)||m.i<100||m.i>=1000000||fuera(g))return;
    const h=estado(g.z),e=g.ents.find(o=>o.z&&o.ni===m.i);
    if(m.a==='tipo'&&Number.isInteger(m.k)&&m.k>=1&&m.k<=9){
      if(e&&!e.horda)variante(g,e,m.k);
      else if(!e){if(h.altas.size>=64)h.altas.clear();h.altas.set(m.i,m.k);}
    }else if(e&&m.a==='aviso'&&m.k===e.horda&&Array.isArray(m.p)&&m.p.length===3&&m.p.every(Number.isFinite)&&Number.isFinite(m.u)){
      alerta(g,e,m.k,V(...m.p),clamp(m.u,.1,3));
    }else if(e&&m.a==='corte'){
      e.hAviso=0;for(const zona of h.zonas)if(zona.autor===e)zona.t=0;
      g.ui.toast(e.horda===7?'Nido destruido':'Aullido interrumpido');
    }else if(e&&m.a==='agarre'&&e.horda===5)h.atrapado={e,t:2.1,hp:e.hp};
  }
};
