// Proyecto Aether. El anfitrión valida las interacciones y envía solo los cambios
// de capítulo. La semilla de la partida fija las pistas en las dos pantallas.
import {THREE,rng,clamp} from './util.js';
import {Z} from './zombis.js';
import {net} from './duelo.js';
import {Co} from './coop.js';
import {S,save} from './save.js';
import {sfx} from './audio.js';

const V=(...a)=>new THREE.Vector3(...a), PI=Math.PI, Y=44, JEFE=1000000;
const autoridad=g=>!g.net||net.host;
const frecuencias=['89,1','96,7','103,5'];
const pistas=[
  'La última señal procede de la plaza.',
  '«Si alguien me oye, dad corriente al andén. La brecha sigue abierta».',
  'Registro 01 · Inyectamos energía astral en la red. Los muertos se levantaron.',
  'Registro 02 · La frecuencia de emergencia abre el canal del laboratorio.',
  '«Las campanas sincronizan la brecha. Escuchad el orden».',
  '«Tres anclas sostienen el portal. Cargadlas con los infectados».',
  '«La máquina de la Forja oculta una puerta. No hay vuelta atrás».',
  'El Custodio · El primer sujeto del experimento aún protege la brecha.',
  'El Custodio ha caído. Sella el núcleo.',
  '¡La brecha se derrumba! Cruza el último umbral.',
  'Brecha sellada'
];
const zonas={centro:'Plaza',no:'Oficinas norte',se:'Oficinas sur',ne:'Iglesia norte',so:'Iglesia sur',metro:'Metro'};
function malla(grupo,geo,color,x=0,y=0,z=0,extra={}){
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,toneMapped:false,...extra}));
  m.position.set(x,y,z);grupo.add(m);return m;
}
function aro(grupo,r,c,x=0,y=0,z=0,grosor=.025){
  return malla(grupo,new THREE.TorusGeometry(r,grosor,6,56),c,x,y,z);
}
function puerta(grupo){
  aro(grupo,1.05,0xc0adff);aro(grupo,.96,0x795bff,0,0,0,.055);
  const a=malla(grupo,new THREE.CircleGeometry(.94,48),0x241350,0,0,0,{side:THREE.DoubleSide,transparent:true,opacity:.8});
  for(let i=0;i<3;i++){const o=aro(a,.25+.2*i,0xa18cff);o.rotation.x=i*.52;o.rotation.y=.5;}
  return a;
}
function modelo(q){
  const o=new THREE.Group(),c=0xffd57a,v=0xb99aff;
  if(q.tipo==='puerta'||q.tipo==='salida')q.giro=puerta(o);
  else if(q.tipo==='fusible'){
    malla(o,new THREE.CylinderGeometry(.064,.064,.34,12),0xfff0a5);
    for(const s of [-1,1])malla(o,new THREE.CylinderGeometry(.09,.09,.08,12),0x806339,0,s*.175);
    o.rotation.z=.48;
  }else if(q.tipo==='campana'){
    malla(o,new THREE.CylinderGeometry(.13,.3,.44,16),c);
    malla(o,new THREE.SphereGeometry(.07,10,6),0xf3b24e,0,-.25);aro(o,.31,c,0,-.2).rotation.x=PI/2;
  }else if(q.tipo==='ancla'||q.tipo==='núcleo'){
    q.giro=malla(o,new THREE.OctahedronGeometry(.44),v);q.giro.scale.y=1.65;
    aro(o,.57,0x6540f7).rotation.y=.9;
    aro(o,.62,v).rotation.y=-.9;
    aro(o,7,0xa48aff,0,-.96,0,.02).rotation.x=PI/2;
  }else{
    const papel=q.tipo==='archivo';
    malla(o,new THREE.BoxGeometry(.52,papel?.64:.32,.13),papel?0xffdda1:0x26374c);
    for(let i=0;i<3;i++)malla(o,new THREE.BoxGeometry(.32-i*.04,.025,.02),papel?0x4e3b2b:c,0,.075-i*.076,.07);
    if(!papel)malla(o,new THREE.CylinderGeometry(.012,.012,.44,6),0xb2c9e6,-.19,.32);
  }
  if(!q.giro){q.giro=aro(o,.45,c,0,0,0,.013);q.giro.rotation.x=.5;}
  return o;
}
function objetivos(g,h,az){
  // Los nodos de nav ya pertenecen a la componente que permite ida y vuelta.
  const lista=[];
  function pon(f,t,x,z,zn,n=0){
    let p;
    if(f>=8)p=V(x,Y,z);
    else{
      let d=Infinity;
      for(const a of g.w.nodes){
        if(a.zn!==zn||Math.abs(a.y-(zn==='metro'?-4.6:0))>.35)continue;
        const l=(a.x-x)**2+(a.z-z)**2;
        if(l<d){d=l;p=V(a.x,a.y,a.z);}
      }
    }
    if(!p)throw Error('Falta el nodo de historia en '+zn);
    lista.push({f,tipo:t,p,zn,n});
  }
  const s=az()<.5?1:-1;
  pon(0,'fusible',s*(1+az()*1.5),6,'centro');
  pon(0,'fusible',-s*(13+az()*12),-1,'centro',1);
  pon(0,'fusible',2,-15-az()*13,'centro',2);
  pon(1,'cuadro',0,0,'metro');
  pon(2,'archivo',-18,-16,'no');pon(2,'archivo',18,16,'se',1);
  for(let i=0;i<3;i++)pon(3,'radio',(i-1)*5,0,'metro',i);
  pon(4,'campana',30,-34,'ne');pon(4,'campana',-30,34,'so',1);
  pon(5,'ancla',-16,-26,'no');pon(5,'ancla',25,-23,'ne',1);pon(5,'ancla',2,19,'centro',2);
  pon(6,'puerta',3,-11,'metro');pon(8,'núcleo',0,0);pon(9,'salida',0,-10);
  return lista;
}
function activo(h,q){
  if(q.f!==h.f)return false;
  if(h.f===0||h.f===2)return !(h.bits&(1<<q.n));
  if(h.f===5)return h.carga[q.n]<5;
  return true;
}
function escenario(g,h){
  const o=h.mundo=new THREE.Group();o.position.y=Y;g.w.scene.add(o);
  // El suelo y las cuatro caras de la arena se registran en la rejilla normal.
  const caja=(x,y,z,w,a,d,c)=>{
    g.w.pon({x0:x-w/2,x1:x+w/2,y0:Y+y-a/2,y1:Y+y+a/2,z0:z-d/2,z1:z+d/2,m:'piedra'});
    malla(o,new THREE.BoxGeometry(w,a,d),c,x,y,z);
  };
  caja(0,-.5,0,25,1,25,0x19142f);
  for(const s of [-1,1]){
    caja(12.5*s,2.5,0,1,5,25,0x302454);caja(0,2.5,12.5*s,25,5,1,0x302454);
    for(const y of [.23,4.92]){
      malla(o,new THREE.BoxGeometry(.08,.06,24),0x956bff,11.98*s,y,0);
      malla(o,new THREE.BoxGeometry(24,.06,.08),0x956bff,0,y,11.98*s);
    }
  }
  for(const r of [2,6,10,11.6])aro(o,r,0x674aab,0,.016).rotation.x=PI/2;
  for(let i=0;i<20;i++){
    const a=2*PI*i/20;
    const m=malla(o,new THREE.OctahedronGeometry(.8),0x5c42ae,17*Math.sin(a),6+i%4,17*Math.cos(a));
    m.scale.y=2+i%3;m.rotation.z=.31;
  }
  const sky=malla(o,new THREE.SphereGeometry(31,32,20),0x0d0625,0,0,0,{side:THREE.BackSide});
  const puntos=[],az=rng(317);
  for(let i=0;i<950;i++){const a=az()*PI*2,b=az()*1.55;puntos.push(29*Math.cos(b)*Math.sin(a),29*Math.sin(b),29*Math.cos(b)*Math.cos(a));}
  const estrellas=new THREE.BufferGeometry();estrellas.setAttribute('position',new THREE.Float32BufferAttribute(puntos,3));
  sky.add(new THREE.Points(estrellas,new THREE.PointsMaterial({color:0xe9dcff,size:.08})));
  h.eclipse=aro(o,4,0xf5c1ff,0,12,-20,.14);
  malla(h.eclipse,new THREE.CircleGeometry(4,64),0x070314);
  h.sello=new THREE.Group();o.add(h.sello);
  aro(h.sello,1.28,0xffcb71,0,2.1,0,.045);
  aro(h.sello,1.04,0xc48cff,0,2.1,0,.025).rotation.y=.75;
  h.aviso=aro(o,2.8,0xff6759,0,.08,0,.08);h.aviso.rotation.x=PI/2;h.aviso.visible=false;
  const p=g.p;p.pos.set(p.ni===2?2:-2,Y+.06,8);p.vel.set(0,0,0);p.pitch=p.yaw=p.stepUp=0;p.prot=3;
  p.am.forEach((_,i)=>Z.llena(g,i,true));p.cohetes=4;g.ui.ammo(p);
}
function cambio(g,h,anterior){
  if(h.f===7&&!h.arena){
    h.arena=true;g.z.por=g.z.pausa=0;g.z.falta=false;
    for(const e of [...g.ents])if(e.z)Z.quita(g,e);
    g.zvivos=g.z.vivos=[];g.z.jefe=g.z.cerca=g.z.txt=null;
    escenario(g,h);
    if(autoridad(g)){
      const hp=Math.max(4400,3300+g.z.ronda*285)*(g.net?1.55:1)*[.8,1,1.2,1.4,1.6][S.set.diff];
      const e=Z.crea(g,'jefe',V(0,Y,-7),1.68,hp,PI,JEFE);
      e.historia=true;e.name='El Custodio';e.pulso=3;
    }
  }
  if(h.f===10&&anterior!==10){
    for(const q of h.obj)if(q.o)q.o.visible=false;
    S.brecha=true;save();g.z.victoria='Brecha sellada';h.fin=0;
    Z.paga(g,5000);Z.cobra(g);g.p.prot=12;h.mundo.visible=false;
    h.rayo=aro(g.w.scene,4,0xbb99ff,0,11,0,.18);
    g.fx.lamp(V(0,9,0),'#aa88ff',180);
  }
  if(h.f!==anterior){sfx.charge();g.ui.toast(pistas[h.f]);}
  else sfx.ui(3);
}
function comunica(g,h,anterior){
  cambio(g,h,anterior);
  if(g.net)net.manda({t:'zi',f:h.f,b:h.bits,c:h.carga,v:h.votos});
}
function disponible(g,h,p,q){
  return p.alive&&!p.caido&&activo(h,q)&&(!q.zn||g.z.abre.has(q.zn))&&p.pos.distanceTo(q.p)<2.42&&
    g.w.los(V(p.pos.x,p.pos.y+1.15,p.pos.z),V(q.p.x,q.p.y+1,q.p.z));
}
function usa(g,h,p,i){
  const q=h.obj[i],f=h.f;
  if(!q||!disponible(g,h,p,q))return;
  if(f===0||f===2){h.bits|=1<<q.n;if(h.bits===(f===0?7:3))h.f++;}
  else if(f===3){if(q.n!==h.radio){g.ui.toast('Solo estática. Busca la frecuencia del archivo.');sfx.ui(2);return;}h.f++;}
  else if(f===4){
    sfx.martillo(q.p);
    if(q.n!==(h.orden^h.bits)){h.bits=0;sfx.ui(2);}
    else if(h.bits===0)h.bits=1;else h.f++;
  }else if(f===6){
    if(g.z.noche?.ex>0||g.z.jefe?.alive||g.z.falta||!g.p.alive||g.p.caido||g.net&&(!g.riv.alive||g.riv.caido))return;
    h.votos|=1<<(p.ni-1);
    if(!g.net||h.votos===3)h.f++;
  }else if(f!==5)h.f++;
  if(h.f!==f)h.bits=0;
  comunica(g,h,f);
}
function ayuda(g,h,q){
  const f=h.f;
  if(f===0)return 'Fusibles · '+h.obj.filter(o=>o.f===0&&!activo(h,o)).length+'/3';
  if(f===1)return 'Restablece la corriente en el andén';
  if(f===2)return 'Recupera los dos archivos · '+(h.bits?1:0)+'/2';
  if(f===3)return 'Sintoniza '+frecuencias[h.radio]+' MHz en el andén';
  if(f===4)return 'Campanas · '+(h.bits?'Última ':'Primera ')+((h.orden^h.bits)?'sur':'norte');
  if(f===5)return 'Elimina zombis a menos de 7 m · '+h.carga[q.n]+'/5';
  if(f===6)return g.z.noche?.ex>0?'Extracción en curso':g.z.jefe?.alive||g.z.falta?'Derrota al jefe de ronda':g.net&&(!g.riv.alive||g.riv.caido)?'Reanima a tu compañero':h.votos?'Entrada confirmada · falta un jugador':'Puerta de La Forja · viaje sin retorno';
  if(f===7)return 'El Custodio · esquiva los círculos rojos';
  return f===8?'Sella el núcleo':'Cruza el umbral';
}
function hud(g,h){
  if(!h.panel){
    const a=h.panel=document.createElement('div');a.id='historiaZ';
    a.style.cssText='position:absolute;top:17px;left:calc(clamp(110px,14vw,180px) + 32px);width:min(20vw,245px);font:500 clamp(12px,1.1vw,17px)/1.22 var(--tit);white-space:pre-line;color:#fff;text-shadow:0 1px 3px #000';
    document.querySelector('#hud').append(a);
  }
  const p=g.p,a=h.panel;
  let cerca=null,d=Infinity,guia=null;
  for(const q of h.obj){
    const on=activo(h,q);
    if(on&&!q.o){q.o=modelo(q);g.w.scene.add(q.o);}
    if(q.o)q.o.visible=on;
    if(!on)continue;
    q.o.position.copy(q.p);q.o.position.y+=1.04+Math.sin(g.t*2+q.n)*.055;
    q.giro.rotation.z=g.t*1.6;
    if(q.tipo==='archivo'||q.tipo==='radio'||q.tipo==='cuadro')q.o.lookAt(p.pos.x,q.o.position.y,p.pos.z);
    else if(q.tipo!=='salida'&&q.tipo!=='puerta')q.o.rotation.y=g.t*.7;
    if(q.f===4&&q.n===(h.orden^h.bits))guia=q;
    const l=q.p.distanceTo(p.pos);
    if(l<d){d=l;cerca=q;}
  }
  const q=guia&&d>2.42?guia:cerca;
  if(q!==cerca)d=q.p.distanceTo(p.pos);
  a.hidden=!p.alive||(h.f===0&&!h.bits&&d>4.5);
  const libre=q&&disponible(g,h,p,q);
  let foco='';
  if(q){
    const dx=q.p.x-p.pos.x,dz=q.p.z-p.pos.z;
    const flecha='↑↗→↘↓↙←↖'[(Math.round((Math.atan2(dx,-dz)+p.yaw)*4/PI)%8+8)%8];
    const zona=zonas[q.zn]||'Umbral';
    const accion=q.f===3?frecuencias[q.n]+' MHz':q.f===6?'Entrar con todo el equipo':q.tipo;
    foco=libre&&q.f!==5?'[H]  '+accion:flecha+'  '+zona+'  ·  '+Math.round(d)+' m';
  }
  const texto='◇  PROYECTO AETHER\n'+ayuda(g,h,q)+(foco?'\n'+foco:'');
  if(a.textContent!==texto)a.textContent=texto;
  return libre?q:null;
}
function final(g,h,dt){
  h.fin+=dt;
  const t=h.fin,k=clamp(t/5,0,1),a=h.panel;
  g.vmShow=false;g.cam.position.set(17*Math.sin(.9-k*.9),8+9*k,17*Math.cos(.9-k*.9));g.cam.lookAt(0,7,0);
  h.rayo.quaternion.copy(g.cam.quaternion);h.rayo.scale.setScalar(Math.max(.001,1-k*1.55));
  if(t<3)for(let i=0;i<3;i++){
    const a=Math.random()*2*PI;g.fx.spark.add(0,11,0,6*Math.cos(a),Math.random()*5,6*Math.sin(a),1.2,.7,2,1,.15,.8);
  }
  if(a){
    a.hidden=false;
    if(!a.dataset.fin){
      a.dataset.fin='1';
      a.style.cssText='position:absolute;inset:0;display:grid;place-items:end center;padding-bottom:12vh;text-align:center;white-space:pre-line;background:linear-gradient(#050314 6%,transparent 23% 60%,#050314 94%);font:600 clamp(20px,2.4vw,36px)/1.3 var(--tit);color:#e5ddff;z-index:20';
    }
    if(!h.creditos){
      const estilo=document.createElement('style');
      estilo.textContent='#hud:has(#historiaZ[data-fin]) > :not(#historiaZ){visibility:hidden}';
      h.creditos=document.createElement('span');a.append(estilo,h.creditos);
    }
    h.creditos.textContent=t<2.6?'La última señal se apaga.':'BRECHA SELLADA\nAl amanecer, la ciudad vuelve a respirar.';
    a.style.backgroundColor='rgba(5,3,20,'+clamp((t-4)/.95,0,1)+')';
  }
  if(t>=5)Z.fin(g);
}
export const Historia={
  start(g){
    const az=rng(g.net?net.sm:Math.random()*4294967296);
    const h=g.z.historia={f:0,bits:0,carga:[0,0,0],votos:0,radio:Math.floor(az()*3),orden:az()<.5?0:1};
    h.obj=objetivos(g,h,az);
  },
  update(g,dt){
    const h=g.z.historia;
    if(h.f===10){final(g,h,dt);return true;}
    const q=hud(g,h);
    if(g.keys.KeyH&&!h.tecla&&q&&q.f!==5){
      const i=h.obj.indexOf(q);
      if(autoridad(g))usa(g,h,g.p,i);else net.manda({t:'zi',i});
    }
    h.tecla=!!g.keys.KeyH;
    if(h.arena){
      const e=g.z.vivos.find(o=>o.ni===JEFE);
      h.sello.visible=!!e;
      if(e){
        e.historia=true;e.name='El Custodio';h.sello.position.copy(e.pos);h.sello.position.y-=Y;
        const fase=e.hp<e.max*.33?2:e.hp<e.max*.66?1:0;
        h.sello.rotation.y=g.t*(1+fase*.3);
        if(h.fase!==fase){
          h.fase=fase;
          const titulo=document.querySelector('#zb span'),barra=document.querySelector('#zb i');
          if(titulo)titulo.textContent=e.name+' · '+['I','II','III'][fase];
          if(barra?.style)barra.style.background=['#a38cff','#fb88ea','#ff6545'][fase];
          h.sello.children[0].material.color.setHex([0xffcb71,0xfb88ea,0xff6545][fase]);
          sfx.zombi(e.pos,2);
        }
      }
      if(h.aviso.visible){
        h.reloj-=dt;h.aviso.material.color.setHex(h.reloj>.4?0xff6759:0xffe6be);
        if(h.reloj<=0){
          h.aviso.visible=false;
          const origen=h.aviso.position.clone();origen.y=Y;
          if(e){
            sfx.boom(origen);g.fx.lamp(origen,'#d154ff',70);
            if(autoridad(g))for(const p of Co.gente(g))if(p.pos.distanceTo(origen)<2.9)g.damage(p,58,e,false,origen,{name:'Fisura'});
          }
        }
      }
      if(h.f===7&&(h.recarga=(h.recarga||0)+dt)>22){h.recarga=0;Z.llena(g,g.p.slot);g.p.cohetes=4;g.ui.toast('El umbral repone tu reserva');g.ui.ammo(g.p);}
    }
  },
  muerte(g,e){
    const h=g.z.historia;
    if(!autoridad(g))return;
    if(h.f===7&&e.ni===JEFE){h.f=8;comunica(g,h,7);return;}
    if(h.f!==5)return;
    const q=h.obj.find(q=>activo(h,q)&&g.z.abre.has(q.zn)&&q.p.distanceTo(e.pos)<7);
    if(!q)return;
    h.carga[q.n]++;
    if(h.carga.every(n=>n>=5))h.f++;
    comunica(g,h,5);
  },
  mueve(g,e,dt,live){
    const h=g.z.historia,p=Co.gente(g).sort((a,b)=>a.pos.distanceTo(e.pos)-b.pos.distanceTo(e.pos))[0];
    if(!p||!live)return;
    const dx=p.pos.x-e.pos.x,dz=p.pos.z-e.pos.z,d=Math.hypot(dx,dz)||.001;
    const fase=e.hp<e.max*.33?2:e.hp<e.max*.66?1:0;
    const v=e.at>0||d<1.6?0:3.1+fase*.9;
    e.yaw=Math.atan2(-dx,-dz);e.vel.set(v*dx/d,0,v*dz/d);
    e.ac-=dt;
    if(e.at>0){
      const t=e.at;e.at=Math.max(0,e.at-dt/.9);
      if(t>.45&&e.at<=.45&&d<2.9){g.damage(p,63,e,false,e.pos,{name:'Zarpazo'});sfx.zombi(e.pos,1);}
    }else if(d<2.25&&e.ac<=0){e.ac=1.8;e.at=1;}
    e.pulso-=dt;
    if(e.pulso<=0){
      e.pulso=5.1-fase;
      if(fase&&d>8){e.pos.set(clamp(p.pos.x-5*dx/d,-11,11),Y,clamp(p.pos.z-5*dz/d,-11,11));sfx.zombi(e.pos,2);}
      aviso(h,p.pos.x,p.pos.z);
      if(g.net)net.manda({t:'zi',x:p.pos.x,z:p.pos.z});
    }
    g.w.move(e,dt);e.gy=e.pos.y;
    e.ch.update(dt,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:true,zom:e.z,at:e.at>0?1-e.at:0});
  },
  rx(g,R,m){
    const h=g.z?.historia;
    if(!h||g.state!=='play'||h.f===10)return;
    if(net.host){
      if(Number.isInteger(m.i)&&m.i>=0&&m.i<h.obj.length)usa(g,h,R,m.i);
      return;
    }
    if(h.f===7&&Number.isFinite(m.x)&&Number.isFinite(m.z)){aviso(h,m.x,m.z);return;}
    if(!Number.isInteger(m.f)||m.f<h.f||m.f>h.f+1||m.f>10||!Array.isArray(m.c)||m.c.length!==3||!m.c.every(n=>Number.isInteger(n)&&n>=0&&n<=5))return;
    const anterior=h.f;h.f=m.f;h.bits=m.b&7;h.carga=m.c;h.votos=m.v&3;
    cambio(g,h,anterior);
  }
};
function aviso(h,x,z){
  h.aviso.visible=true;h.aviso.position.set(x,.075,z);h.reloj=1.22;sfx.beep(false);
}
