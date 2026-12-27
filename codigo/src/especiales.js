import {THREE as T,clamp} from './util.js';
import {sfx} from './audio.js';

const V=(...a)=>new T.Vector3(...a), pi=Math.PI;
export const especiales=Object.create(null);
const cache=new Map();
// Cada especial ocupa el hueco de su categoría: las pesadas y las de dos manos van en la principal;
// las pistolas, las hojas y los explosivos de mano, en la secundaria.
const SECUNDARIAS=new Set(['duales','taser','balistico','tomahawk','c4','claymore']);
export const huecoEspecial=id=>especiales[id]?.hueco===2?2:1;
// ranura de la mano: 4 la especial principal, 5 la secundaria
export const ranuraEspecial=(p,id)=>p.especial===id?4:p.especial2===id?5:0;
function ficha(id,name,tipo,uso,mag,dmg,espera,modelo,accion,mv=.93){
  especiales[id]={id,name,tipo,uso,mag,dmg,espera,modelo,accion,mv,especial:true,cls:'especial',slot:1,hueco:SECUNDARIAS.has(id)?2:1,
    rel:1,rof:60/espera,sp:.009,rec:.5,rng:45,ads:.2,snd:{pitch:.9,body:1}};
}
export function modeloEspecial(id,proyectil=false){
  const key=id+proyectil;
  if(!cache.has(key)){
    const g=new T.Group(),mats={};
    const tonos={negro:0x101821,goma:0x242c32,azul:0x264763,metal:0x8397a5,oro:0xd49746,verde:0x546349,rojo:0xc84923,marfil:0xe9ddd0};
    function pieza(geo,c,x,y,z,rx=0,ry=0,rz=0){
      const mat=mats[c]??=(c[0]==='#'?new T.MeshBasicMaterial({color:c}):new T.MeshStandardMaterial({color:tonos[c],metalness:c==='goma'?.1:.65,roughness:.43}));
      const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.userData.keep=1;g.add(o);return o;
    }
    const caja=(c,x,y,z,w,h,d,...r)=>pieza(new T.BoxGeometry(w,h,d),c,x,y,z,...r);
    const tubo=(c,x,y,z,r,h,rx=pi/2,rz=0)=>pieza(new T.CylinderGeometry(r,r,h,16),c,x,y,z,rx,0,rz);
    const barra=(c,a,b,r)=>{const u=V(...a),v=V(...b),o=tubo(c,...u.clone().lerp(v,.5).toArray(),r,u.distanceTo(v),0);o.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize());return o;};
    const datos=especiales[id].modelo({caja,tubo,barra,proyectil,pieza})||{};
    const {l=.33,y=.05,grip=[0,-.04,0],fore=[0,-.02,-.21]}=datos;
    cache.set(key,{g,datos:{a:{muzzle:[l,y],vert:true,mag:[0,0]},id,grip:V(...grip),fore:V(...fore),muzzle:V(0,y,-l),sightY:y+.037}});
  }
  const {g,datos}=cache.get(key),o=g.clone();o.userData={...datos,muzzle:datos.muzzle.clone()};return o;
}

// hueco 1 cambia la principal (Bastión o una especial principal); hueco 2, la secundaria. null deja el arma normal
export function equipaEspecial(g,id,hueco=id==='bastion'?1:huecoEspecial(id)){
  const p=g.p,valida=especiales[id]&&huecoEspecial(id)===hueco;
  let ranura,puesta;
  if(hueco===2){p.secundaria=valida?5:1;puesta=p.especial2=valida?id:null;ranura=5;}
  else{p.principal=id==='bastion'?3:valida?4:0;puesta=p.especial=p.principal===4?id:null;ranura=4;}
  if(!puesta){delete p.am[ranura];return;}
  const cargas=p.cargasEspeciales??=new Map();
  if(!cargas.has(puesta))cargas.set(puesta,{n:especiales[puesta].mag});
  p.am[ranura]=cargas.get(puesta);
}
export function usaEspecial(g,K,dt){
  const p=g.p,s=p.st,a=p.am[p.slot===5?5:4];
  if(p.paralisis>g.t){p.tension=0;return;}
  if(p.draw>.15||p.cool>0||p.melee>0||p.toss>0||p.slide>0)return;
  if(!K.M1&&!K.M2&&!p.tension){p.seco=false;return;}
  const o=V(g.view.x,g.view.y,g.view.z);
  const d=g.dirFrom(p.yaw,p.pitch,0,V());
  const dispara=(coste=1,espera=s.espera)=>{
    if(a.n<coste){if(!p.seco){g.ui.toast('Sin cargas · cambia de arma');sfx.dry();}p.seco=true;return false;}
    a.n-=g.campo?0:coste;p.cool=espera;p.prot=0;p.sprint=false;p.fireT=g.t;p.ch.kick=1;p.kick=1;p.shake=Math.min(1,p.shake+.12);
    g.ui.ammo(p);return true;
  };
  if(!K.M1&&!K.M2)p.seco=false;
  s.accion({g,p,s,a,K,dt,o,d,dispara});
}
function lanza(g,s,o,d,vel,gravedad,impacto){
  const m=modeloEspecial(s.id,true);
  g.w.scene.add(m);m.position.copy(o);
  const v=d.multiplyScalar(vel);
  g.vuelos.push({m,o,v,gravedad,impacto,t:6});
  if(g.net)g.avisaEspecial('vuelo',o,s.id,v,gravedad);
}
export function avanzaEspeciales(g,dt){
  if(g.corte&&g.t>=g.corte.t){
    const n=g.corte;g.corte=null;
    if(g.p.alive&&g.p.id==='katana')corta(g,n);
  }
  for(const n of [...(g.dispositivos||[])]){
    if(!(n.eco||g.p).alive||g.t-n.t>90){n.m.removeFromParent();g.dispositivos.splice(g.dispositivos.indexOf(n),1);continue;}
    if(!n.eco&&n.s.id==='claymore'&&g.t-n.t>.8&&detecta(g,n))detona(g,n);
  }
  const hacha=ranuraEspecial(g.p,'tomahawk');
  for(const m of g.hachas||[]){
    if(!g.p.alive||!hacha){m.removeFromParent();continue;}
    if(m.position.distanceTo(g.p.pos.clone().add(V(0,.8,0)))<1.5&&g.w.los(g.view,m.position)){
      m.removeFromParent();g.p.am[hacha].n=Math.min(2,g.p.am[hacha].n+1);sfx.click();g.ui.ammo(g.p);
    }
  }
  if(g.hachas)g.hachas=g.hachas.filter(m=>m.parent);
  for(let i=g.vuelos.length;i--;){
    const n=g.vuelos[i],d=n.v.clone().normalize(),l=n.v.length()*dt;
    const t=g.trace(n.o,d,n.by||g.p,l);
    n.o.addScaledVector(d,Math.min(l,t.d));n.m.position.copy(n.o);n.m.lookAt(n.o.clone().sub(d));
    if(n.m.userData.id==='tomahawk')n.m.rotateX(n.t*22);
    n.v.y-=n.gravedad*dt;
    if(t.hit&&t.d<=l||(n.t-=dt)<=0){
      n.m.removeFromParent();g.vuelos.splice(i,1);
      if(t.hit&&t.d<=l)n.impacto(n.o.addScaledVector(d,-.035),t,n);
    }
  }
}
function estalla(g,o,s,rad){
  const carga={...s,rad};
  g.explode(o,g.p,carga);
  if(g.net)g.avisaEspecial('boom',o,s.id);
}
function flecha({caja,tubo,barra,proyectil}){
  if(!proyectil){
    tubo('goma',0,0,-.19,.019,.19,0);
    for(const k of [-1,1]){
      barra('azul',[0,.07*k,-.19],[0,.24*k,-.28],.022);
      for(const x of [-.013,.013])barra('negro',[x,.23*k,-.28],[x,.44*k,-.135],.009);
      tubo('oro',0,.44*k,-.135,.045,.02,0,pi/2);
      tubo('negro',0,.44*k,-.135,.032,.024,0,pi/2);
      tubo('metal',0,.44*k,-.135,.009,.03,0,pi/2);
      barra('metal',[0,.44*k,-.095],[0,-.44*k,-.13],.0018);
      barra('marfil',[0,.44*k,-.095],[0,0,.065],.002).name='cuerda'+k;
    }
    tubo('negro',0,-.09,-.37,.012,.27);
    tubo('oro',0,-.09,-.5,.018,.036);
    caja('#7ef8ee',-.025,.083,-.22,.006,.014,.006);
  }
  tubo('metal',-.013,.025,-.235,.004,.62).name='asta';
  tubo('rojo',-.013,.025,-.55,.014,.075).name='punta';
  caja('oro',-.013,.025,.02,.004,.033,.08).name='pluma';
  return {grip:[0,.025,.065],fore:[0,-.025,-.19],l:.59,y:.025};
}
ficha('arco','Cénit','Arco compuesto','Mantén el clic izquierdo para tensar y suelta para lanzar una flecha explosiva. Más tensión aumenta velocidad y daño.',5,185,.82,flecha,({g,p,s,K,dt,o,d,dispara})=>{
  if(K.M1){p.tension=clamp((p.tension||0)+dt/.95,0,1);return;}
  if(!p.tension)return;
  const f=p.tension;p.tension=0;
  if(!dispara())return;
  sfx.cuerda(null,true);lanza(g,s,o,d,21+61*f,10,pos=>estalla(g,pos,{...s,dmg:75+110*f},2.6));
});
export function animaEspecial(g,H,u){
  const p=g.p,carga=p.am[p.slot===5?5:4];
  if(['taser','balistico','c4'].includes(p.id)){
    H.position.y+=.046*(1-p.ads);H.position.z-=.046;H.rotation.y+=.16*(1-p.ads);
  }
  if(p.id==='katana'){
    const a=carga,f=clamp((g.t-(a.ultimo??-1))/.33,0,1),k=Math.sin(pi*f),lado=a.combo===1?-1:1;
    H.rotation.x+=.46-.45*k;H.rotation.y+=lado*k*1.35-.26;H.rotation.z+=.45-lado*k*1.1;
    H.position.z-=.12*k;H.position.x-=.18*k;
  }
  if(p.id==='duales'){
    H.position.x*=.08;H.position.y+=.043;H.position.z-=.072;
    const a=carga;
    for(const m of g.gun.children){
      const i=m.position.x>0?1:0;
      m.userData.z??=m.position.z;
      m.position.z=m.userData.z+.045*Math.max(0,((a.siguiente?.[i]||0)-g.t)/.19)**2;
    }
  }
  if(p.id==='tomahawk'){
    H.rotation.x-=.55*(p.kick||0);H.rotation.y+=.43;H.rotation.z-=.18;
  }
  if(p.id==='arco'){
    const f=p.tension||0;
    H.rotation.z-=.21;H.position.x+=.04;H.position.z-=.06;
    u.grip=u.grip.clone().setZ(.065+.19*f);
    for(const m of g.gun.children){
      if(m.name.startsWith('cuerda')){
        const k=Number(m.name.slice(6)),z=.16+.19*f;
        m.position.z=-.095+z/2;m.scale.y=Math.hypot(.44,z)/Math.hypot(.44,.16);
        m.quaternion.setFromUnitVectors(V(0,1,0),V(0,-k*.44,z).normalize());
      }else if(m.name){m.position.z=({asta:-.235,punta:-.55,pluma:.02})[m.name]+.19*f;m.visible=carga.n>0;}
    }
  }
}

function impacto(g,t,o,s,daño=s.dmg){
  if(!t.e)return;
  g.parte=t.part;g.miem=t.m||0;
  g.damage(t.e,daño,g.p,t.part==='head',g.p.pos.clone(),s);
}
function hacha({caja,tubo,barra,pieza}){
  barra('goma',[0,-.17,.06],[0,.24,-.1],.017);
  for(let i=0;i<9;i++)tubo(i%4?'negro':'oro',0,-.125+i*.019,.042-i*.0075,.019,.012,-.37);
  const filo=new T.Shape();
  filo.moveTo(-.06,.2);filo.lineTo(-.13,.265);filo.lineTo(-.26,.28);
  filo.quadraticCurveTo(-.285,.19,-.215,.095);filo.lineTo(-.16,.19);filo.closePath();
  pieza(new T.ExtrudeGeometry(filo,{depth:.014,bevelThickness:.004,bevelSize:.004,bevelSegments:2}),'metal',.007,0,0,0,-pi/2);
  caja('azul',0,.228,-.115,.048,.062,.14,.12);
  tubo('oro',0,.223,-.09,.014,.052,0,pi/2);
  caja('rojo',0,.24,-.166,.05,.009,.038);
  return {grip:[0,-.04,.01],fore:[-.15,-.1,-.16],l:.26,y:.21};
}
ficha('tomahawk','Gavilán','Tomahawk','Lanza con clic izquierdo. Mata de un impacto y queda donde cayó. Acércate para recogerlo.',2,220,.72,hacha,({g,s,K,o,d,dispara})=>{
  if(!K.M1||!dispara())return;
  sfx.whiz(null,.69);
  lanza(g,s,o,d,31,12,(pos,t,n)=>{
    impacto(g,t,pos,s);
    if(g.campo)return;
    n.m.position.copy(pos);n.m.rotation.x=-.8;g.w.scene.add(n.m);
    (g.hachas??=[]).push(n.m);
  });
},1.08);

function aguja({caja,tubo,proyectil}){
  if(!proyectil){
    tubo('goma',0,0,-.015,.026,.22);
    for(let i=0;i<8;i++)tubo('negro',0,0,.063-i*.018,.028,.008);
    for(const z of [.09,-.124])tubo('metal',0,0,z,.032,.024);
    caja('rojo',.019,.022,-.076,.023,.02,.048);
    caja('negro',0,0,-.14,.095,.028,.014);
  }
  caja('metal',0,0,-.24,.037,.008,.2);
  caja('azul',0,.005,-.221,.015,.004,.15);
  for(const x of [-1,1])caja('marfil',x*.009,0,-.367,.018,.006,.071,0,x*.25);
  caja('oro',0,.008,-.18,.006,.003,.045);
  return {grip:[0,0,0],fore:[-.11,-.1,-.16],l:.4,y:0};
}
ficha('balistico','Aguja','Cuchillo balístico','Clic izquierdo para disparar la hoja sin ruido. El derecho apuñala a menos de dos metros sin gastar hojas.',4,180,.83,aguja,({g,p,s,K,o,d,dispara})=>{
  if(K.M2&&dispara(0,.52)){
    sfx.whiz(null,1.33);const t=g.trace(o,d,p,1.9);if(t.d<=1.9)impacto(g,t,o,s);return;
  }
  if(!K.M1||!dispara())return;
  sfx.click(880,.45);lanza(g,s,o,d,48,8,(pos,t)=>impacto(g,t,pos,s));
},1.09);

function granadero({caja,tubo,proyectil}){
  if(proyectil){
    tubo('oro',0,0,0,.026,.076);tubo('verde',0,0,-.045,.025,.037);return;
  }
  caja('negro',0,.034,-.064,.06,.082,.164);
  caja('oro',0,-.014,.016,.047,.085,.12,-.45);
  caja('oro',0,-.054,.185,.054,.084,.25,-.11);
  caja('goma',0,-.068,.314,.062,.105,.023);
  caja('metal',0,-.025,-.056,.012,.013,.072);
  for(const [z,r,h,c] of [[-.31,.036,.36,'azul'],[-.49,.04,.019,'metal'],[-.501,.032,.006,'negro'],[-.175,.041,.045,'negro']])tubo(c,0,.04,z,r,h);
  caja('oro',0,.002,-.286,.077,.054,.23);
  for(let i=0;i<8;i++)caja('goma',0,-.016,-.21-i*.022,.078,.018,.006);
  for(const x of [-.023,.023])caja('negro',x,.115,-.203,.007,.092,.01);
  for(let i=0;i<4;i++)caja('metal',0,.094+.021*i,-.203,.05,.004,.008);
  caja('#ffb844',0,.09,-.465,.006,.034,.008);
  return {l:.5,y:.066,fore:[0,-.013,-.27]};
}
ficha('m79','M79','Lanzagranadas','Dispara en arco. La granada explota al impactar y también puede herirte. Eleva la mira para alcanzar objetivos lejanos.',3,195,1.52,granadero,({g,p,s,K,o,d,dispara})=>{
  if(!K.M1||!dispara())return;
  p.loud=g.t;sfx.shot({id:'m79',pitch:.57,body:1.55,launch:true});lanza(g,s,o,d,24,16,pos=>estalla(g,pos,s,4.6));
},.85);

function mortero({tubo,caja,barra,proyectil}){
  if(proyectil){
    tubo('verde',0,0,0,.052,.23);tubo('oro',0,0,-.116,.038,.045);
    for(const k of [0,pi/2])caja('negro',0,0,.14,.15,.012,.09,0,0,k);
    return;
  }
  tubo('verde',0,.02,-.22,.058,.61);
  for(const z of [.08,-.09,-.36,-.515])tubo('negro',0,.02,z,.066,.032);
  tubo('metal',0,.02,-.54,.063,.026);tubo('negro',0,.02,-.555,.053,.01);
  tubo('goma',0,-.068,0,.024,.105,0);
  for(const k of [-1,1]){
    barra('metal',[k*.04,-.03,-.35],[k*.09,-.1,.07],.013);
    caja('negro',k*.09,-.1,.064,.043,.027,.052);
  }
  caja('negro',.06,.08,-.155,.069,.069,.127);
  caja('#7dffcc',.06,.08,-.09,.046,.039,.005);
  for(let i=0;i<4;i++)caja('verde',.06,.067+i*.008,-.086,.034-i*.006,.004,.004);
  return {l:.56,y:.07,fore:[0,-.045,-.32]};
}
ficha('mortero','Atlas','Mortero portátil','Apunta a una superficie a 8–65 m bajo cielo abierto. El proyectil cae tras 1,6 s. Los techos bloquean el ataque.',2,215,2.4,mortero,({g,p,s,K,o,d,dispara})=>{
  if(!K.M1||p.seco)return;
  const t=g.trace(o,d,p,65),pos=o.clone().addScaledVector(d,t.d-.12);
  if(!t.hit||t.d<8||t.d>65||g.w.ray(pos.x,pos.y,pos.z,0,1,0,24)<24){
    g.ui.toast('Atlas · marca a cielo abierto entre 8 y 65 m');p.seco=true;return;
  }
  if(!dispara())return;
  sfx.shot({id:'mortero',pitch:.46,body:1.75,launch:true});p.loud=g.t;g.ui.toast('Atlas · impacto en 1,6 s');
  lanza(g,s,pos.add(V(0,24,0)),V(0,-1,0),15,0,x=>estalla(g,x,s,6));
},.72);

function carga({caja,tubo,barra,proyectil}){
  for(const z of [-.185,-.11,-.035])caja('verde',0,.01,z,.135,.087,.069);
  for(const x of [-.044,.044])caja('negro',x,.01,-.11,.023,.093,.23);
  caja('goma',0,.068,-.113,.092,.032,.106);
  caja('#ff7132',0,.086,-.113,.065,.005,.028);
  for(const k of [-1,1]){
    barra(k===1?'rojo':'oro',[k*.02,.074,-.15],[k*.024,.087,-.2],.004);
    barra(k===1?'rojo':'oro',[k*.024,.087,-.2],[k*.026,.05,-.2],.004);
  }
  if(!proyectil){
    caja('negro',.087,.015,.05,.05,.134,.043);
    tubo('rojo',.087,.09,.05,.015,.022,0);
    tubo('metal',.1,.139,.034,.004,.119,0);
  }
  return {grip:[.087,0,.05],fore:[0,-.041,-.137],l:.23};
}
function fija(g,s,pos,dir){
  const m=modeloEspecial(s.id,true);m.position.copy(pos);m.rotation.y=Math.atan2(-dir.x,-dir.z);
  g.w.scene.add(m);
  if(g.net)g.avisaEspecial('fija',pos,s.id,dir);
  (g.dispositivos??=[]).push({m,s,dir,t:g.t});
  sfx.click(s.id==='c4'?1300:690,.6);
}
function detona(g,n){
  if(g.net)g.avisaEspecial('quita',n.m.position,n.s.id);
  n.m.removeFromParent();g.dispositivos.splice(g.dispositivos.indexOf(n),1);
  estalla(g,n.m.position.clone(),n.s.id==='claymore'?{...n.s,cono:n.dir}:n.s,n.s.id==='c4'?5.4:3.9);
}
ficha('c4','C4','Carga remota','Clic izquierdo para lanzar una carga adhesiva. Clic derecho para detonar todas las que hayas fijado, incluso sin cargas en mano.',2,205,.57,carga,({g,p,s,K,o,d,dispara})=>{
  if(K.M2){
    const activas=g.dispositivos?.filter(n=>!n.eco&&n.s.id==='c4');
    if(activas?.length&&dispara(0))for(const n of activas)detona(g,n);
    return;
  }
  if(K.M1&&dispara()){
    sfx.whiz(null);
    const dir=d.clone();lanza(g,s,o,d,13,16,pos=>{if(p.alive)fija(g,s,pos,dir);});
  }
});

function mina({caja,barra,tubo,proyectil}){
  caja('verde',0,.015,-.09,.24,.122,.049);
  for(const k of [-1,1]){
    caja('verde',k*.143,.015,-.1,.059,.12,.048,0,k*.3);
    caja('negro',k*.11,.015,-.09,.012,.133,.056);
    tubo('negro',k*.08,.093,-.09,.015,.035,0);
    tubo('#ff5131',k*.08,.114,-.09,.01,.007,0);
    for(const z of [-1,1])barra('metal',[k*.099,-.036,-.09],[k*.127,-.154,-.09+z*.071],.006);
    if(proyectil)barra('#ff4933',[k*.08,.104,-.09],[k*.53,.104,-1.34],.002);
    caja('marfil',k*.02,.015,-.061,.052,.009,.006,0,0,-k*.56);
  }
  return {grip:[.13,0,-.076],fore:[-.13,0,-.076],l:.12};
}
export function sector(origen,dir,objetivo){
  const x=objetivo.x-origen.x,z=objetivo.z-origen.z;
  return x*dir.x+z*dir.z>Math.hypot(x,z)*.71;
}
function detecta(g,n){
  const o=n.m.position;
  return g.ents.some(e=>e.alive&&g.enemies(g.p,e)&&e.pos.distanceTo(o)<3.15&&sector(o,n.dir,e.pos)&&g.w.los(o,e.pos.clone().add(V(0,.64,0))));
}
ficha('claymore','Claymore','Mina direccional','Coloca delante de ti mirando al frente. Tarda 0,8 s en armarse. Solo detecta y daña en su cono frontal.',2,235,.95,mina,({g,p,s,K,o,d,dispara})=>{
  if(!K.M1||p.seco)return;
  const dir=V(-Math.sin(p.yaw),0,-Math.cos(p.yaw)),pos=p.pos.clone().addScaledVector(dir,1.1);pos.y+=.75;
  const h=g.w.ray(pos.x,pos.y,pos.z,0,-1,0,1.35);
  if(!Number.isFinite(h)||!g.w.los(o,pos)){p.seco=true;g.ui.toast('Busca suelo libre delante de ti');return;}
  pos.y+=.155-h;
  if(dispara())fija(g,s,pos,dir);
});

function gemelas({caja,tubo}){
  for(const k of [-1,1]){
    const x=k*.157;
    caja('goma',x,-.043,.005,.038,.129,.054,.21);
    caja('negro',x,-.106,.02,.043,.018,.059,.21);
    caja('negro',x,.006,-.066,.046,.039,.2);
    caja(k<0?'azul':'metal',x,.038,-.078,.044,.036,.232);
    for(let i=0;i<6;i++)caja('negro',x,.04,.019-i*.01,.046,.023,.004,.28);
    caja('oro',x,.056,-.083,.022,.005,.041);
    tubo('oro',x,.038,-.201,.014,.025);tubo('negro',x,.038,-.216,.009,.01);
    caja('negro',x,-.025,-.054,.014,.009,.066);
    caja('negro',x,-.006,-.087,.014,.041,.009);
    caja('negro',x,.061,.012,.036,.012,.014);
    caja(k<0?'#64eeff':'#ffc059',x,.063,-.176,.007,.015,.008);
  }
  return {grip:[.157,-.04,0],fore:[-.157,-.04,0],l:.22,y:.038};
}
ficha('duales','Géminis','Pistolas duales','Cada botón controla la pistola de su lado. Alterna los disparos o mantén ambos para disparar a la vez. Doce balas por mano.',24,36,.19,gemelas,({g,p,s,a,K,o,dispara})=>{
  a.manos??=[12,12];a.siguiente??=[0,0];
  for(let i=0;i<2;i++){
    if(!(i?K.M2:K.M1)||a.siguiente[i]>g.t)continue;
    if(!a.manos[i]){if(!p.seco)g.ui.toast('Pistola '+(i?'derecha':'izquierda')+' vacía');p.seco=true;continue;}
    if(!dispara(1,0))continue;
    if(!g.campo)a.manos[i]--;
    a.siguiente[i]=g.t+s.espera;
    const k=i?1:-1,d=g.dirFrom(p.yaw,p.pitch,.023,V());
    const mz=o.clone().addScaledVector(d,.53).add(V(k*.16*Math.cos(p.yaw),-.15,-k*.16*Math.sin(p.yaw)));
    if(g.net)g.avisaEspecial('tiro',mz,s.id,o.clone().addScaledVector(d,g.trace(o,d,p,150).d));
    g.shoot(p,o.clone(),d,s,mz);g.fx.flash(mz,false,1);sfx.shot(s.snd);p.loud=g.t;
    p.pitch+=.007;g.ui.ammo(p);
  }
});

function taser({caja,tubo}){
  caja('goma',0,-.045,0,.043,.125,.061,.16);
  caja('oro',0,.035,-.055,.058,.081,.17);
  caja('negro',0,.035,-.143,.064,.066,.059);
  for(const k of [-1,1]){
    tubo('metal',0,.035+k*.021,-.177,.011,.029);
    tubo('#54eaff',0,.035+k*.021,-.194,.007,.006);
    for(let i=0;i<5;i++)caja('negro',k*.029,.038,-.023-.015*i,.006,.04,.007,.32);
  }
  caja('goma',0,.073,-.055,.026,.015,.154);
  caja('#7dffcc',0,.045,.032,.039,.021,.005);
  return {l:.19,y:.049,fore:[-.04,-.063,-.038]};
}
ficha('taser','Pulso','Táser','Inmoviliza durante 1,25 s hasta 9 m. Tras una descarga el objetivo tiene 3 s de inmunidad al aturdimiento.',3,18,1.3,taser,({g,p,s,K,o,d,dispara})=>{
  if(!K.M1||!dispara())return;
  const t=g.trace(o,d,p,9),fin=o.clone().addScaledVector(d,Math.min(t.d,9));
  if(g.net)g.avisaEspecial('rayo',fin,s.id);
  g.fx.bolt(g.muzV(),fin);sfx.arc(fin);
  if(t.hit&&t.d<=9)impacto(g,t,fin,s);
});
export function paraliza(e,t){
  if(e.inmune>t)return false;
  e.paralisis=t+1.25;e.inmune=e.paralisis+3;e.slide=0;e.vel.x=e.vel.z=0;
  return true;
}

function katana({caja,tubo,barra}){
  tubo('goma',0,0,.033,.019,.285);
  for(let i=0;i<11;i++)for(const k of [-1,1])caja('rojo',0,0,.15-i*.022,.035,.038,.007,k*.55);
  tubo('oro',0,0,.18,.022,.021);
  tubo('negro',0,0,-.116,.057,.015);
  tubo('oro',0,0,-.124,.049,.008);
  tubo('oro',0,0,-.15,.016,.046);
  for(let i=0;i<14;i++){
    const t=i/14,y=t*t*.077,z=-.17-i*.049,w=1-t*.27;
    caja('metal',0,y,z,.009,.038*w,.053,.22*t);
    caja('azul',0,y+.008,z,.01,.018*w,.053,.22*t);
    caja('#b2ecff',0,y-.017*w,z,.01,.004,.053,.22*t);
  }
  barra('metal',[0,.065,-.81],[0,.096,-.893],.007);
  return {grip:[0,0,-.04],fore:[0,0,.125],l:.89,y:.085};
}
ficha('katana','Alba','Katana','Encadena tres cortes con el botón izquierdo. El tercero remata. El derecho consume una de tres embestidas y requiere suelo firme.',3,68,.34,katana,({g,p,s,a,K,d,dispara})=>{
  const salto=K.M2&&p.ground;
  if(!(K.M1||salto))return;
  a.combo=g.t-(a.ultimo??-2)<.82?(a.combo+1)%3:0;
  if(!dispara(salto?1:0,salto?.88:a.combo===2?.62:.34))return;
  a.ultimo=g.t;sfx.whiz(null,.82);
  if(salto){p.impulso=g.t+.18;p.rumbo=V(-Math.sin(p.yaw),0,-Math.cos(p.yaw));}
  g.corte={t:g.t+(salto?.14:.08),d,q:salto?130:a.combo===2?125:68,s};
},1.13);
function corta(g,n){
  const p=g.p,o=p.pos.clone().add(V(0,p.eye,0));
  for(const e of g.ents){
    if(!e.alive||!g.enemies(p,e))continue;
    const c=e.pos.clone().add(V(0,e.h*.65,0)),r=c.clone().sub(o);
    if(r.length()>2.45||r.normalize().dot(n.d)<.59||!g.w.los(o,c))continue;
    impacto(g,{e,part:'body'},c,n.s,n.q);
  }
}

// El propietario resuelve los impactos. Las réplicas solo dibujan.
export function replicaEspecial(g,r,k,id,o,v,gravedad){
  const s=especiales[id];
  if(!s||!o)return;
  if(k==='boom'){
    g.fx.boom(o,false,g.mancha(o));sfx.boom(o);
  }else if(k==='vuelo'&&v&&v.length()>0&&v.length()<=100&&[0,8,10,12,16].includes(gravedad)){
    const m=modeloEspecial(id,true);
    g.w.scene.add(m);m.position.copy(o);
    g.vuelos.push({m,o,v,gravedad,by:r,impacto:()=>{},t:6});
  }else if(k==='fija'&&v&&['c4','claymore'].includes(id)){
    const m=modeloEspecial(id,true);m.position.copy(o);m.rotation.y=Math.atan2(-v.x,-v.z);
    g.w.scene.add(m);g.dispositivos.push({m,s,t:g.t,eco:r});
  }else if(k==='quita'){
    const n=g.dispositivos.find(x=>x.eco===r&&x.s.id===id&&x.m.position.distanceTo(o)<.05);
    if(n){n.m.removeFromParent();g.dispositivos.splice(g.dispositivos.indexOf(n),1);}
  }else if(k==='rayo'){
    g.fx.bolt(g.muzW(r),o);sfx.arc(o);
  }else if(k==='tiro'&&v){
    g.fx.tracer(o,v,false,false);g.fx.flash(o,false,1);sfx.shot(s.snd,o);
  }
}
