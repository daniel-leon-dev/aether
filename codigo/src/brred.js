import {sfx} from './audio.js';
import {marcaRecibida} from './marcas.js';
import {recibirAyuda} from './reanimacion.js';
// Batalla real entre dos ordenadores. El mapa, el botin, los coches y los bots salen igual en los dos
// porque se generan con el mismo numero. El anfitrion mueve a los bots y decide la zona; cada uno lleva
// a su jugador y los coches que conduce. Aqui va lo que se tienen que contar: estado, botin, coches, derribos y final.
import {THREE,clamp,lerp} from './util.js';
import {WEAPONS,stats,makeWeapon} from './weapons.js';
import {net,D} from './duelo.js';
import {Co,de} from './coop.js';
import {BR} from './br.js';
import {MUN,OBJ,ACC} from './botin.js';
import {Puertas,ROTURAS} from './aberturas.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),CERO=V(),fin=Number.isFinite,r2=x=>Math.round(x*100)/100;
const FASE=[null,'avion','caida','para'],faseN=f=>Math.max(0,FASE.indexOf(f??null));
// también las que no salen en la Armería (los cerrojos de la isla)
const ARMAS=Object.getOwnPropertyNames(WEAPONS);
let SIG=1;
// un objeto que llega de fuera se comprueba antes de ponerlo en el suelo
function limpio(o){if(!o||typeof o!=='object'||![o.id,o.x,o.y,o.z].every(fin))return null;const k=String(o.k||'');const b={id:o.id,x:o.x,y:o.y,z:o.z,n:clamp(o.n|0,1,999),k};
  if(k==='arma'){if(!o.a||!Object.hasOwn(WEAPONS,o.a.id))return null;const c={};for(const h of['optic','boca','bajo','carg'])if(typeof o.a.cfg?.[h]==='string'&&Object.hasOwn(ACC,o.a.cfg[h]))c[h]=o.a.cfg[h];b.a={id:o.a.id,n:clamp(o.a.n|0,0,200),cfg:c};}
  else if(k==='mun'){if(!Object.hasOwn(MUN,o.m))return null;b.m=o.m;}
  else if(k==='casco'||k==='chaleco'||k==='mochila'){b.lv=clamp(o.lv|0,1,3);if(k!=='mochila')b.dur=clamp(+o.dur||1,1,300);}
  else if(!Object.hasOwn(OBJ,k)&&!Object.hasOwn(ACC,k))return null;
  if(o.caja)b.caja=1;return b;}
export const Red={
  start(g){SIG=1;Object.assign(Co.rx,this.rx);g.br.envT=0;g.br.botT=0;g.br.vehT=0;},
  // ids de lo que se tira durante la partida: cada uno en su tramo para no pisarse
  id(g){return(net.host||!g.net?1e6:2e6)+SIG++;},
  update(g,dt){const br=g.br,p=g.p;
    // mi estado propio de este modo
    if((br.envT-=dt)<=0||br.ultimaAyuda!==br.ayudando){br.ultimaAyuda=br.ayudando;br.envT=.1;const marca=br.marca&&g.riv?.team===p.team?[r2(br.marca.x),r2(br.marca.y),r2(br.marca.z)]:null;
      net.manda({t:'bp',marca,rg:p.regreso?1:0,ayuda:br.ayudando||0,f:faseN(p.fase),c:p.cae?1:0,v:p.veh?p.veh.id:0,a:p.asi??-1,h:Math.ceil(p.hp)});}
    // el anfitrion cuenta como van los bots
    if(net.host&&(br.botT-=dt)<=0){br.botT=.25;const l=[];for(const e of g.ents)if(e.brb&&e.alive)l.push([e.ni,faseN(e.fase),e.cae?1:0,e.veh?e.veh.id:0,e.asi??-1,ARMAS.indexOf(e.wid),e.ayudando||0]);net.manda({t:'bb',l});}
    // los coches que muevo yo
    if((br.vehT-=dt)<=0){br.vehT=.06;const l=[];for(const v of br.veh){if(v.roto||v.remoto>g.t)continue;const mio=v.conductor?(v.conductor.player||!v.conductor.rem&&!v.conductor.aj):v.dueno===(net.host?1:2);if(!mio)continue;
        if(Math.abs(v.v)<.05&&!v.vy&&v.quieto&&!v.ard&&v.luzEnviada===v.frenando&&v.giroEnviado===r2(v.giro))continue;v.luzEnviada=v.frenando;v.giroEnviado=r2(v.giro);v.quieto=Math.abs(v.v)<.05&&!v.vy;v.dueno=net.host?1:2;l.push([v.id,r2(v.pos.x),r2(v.pos.y),r2(v.pos.z),r2(v.yaw),r2(v.v),r2(v.pitch),r2(v.roll),Math.round(v.hp),Math.round(v.gas),r2(v.ard),v.giroEnviado,+v.frenando]);}
      if(l.length)net.manda({t:'bv',l});}},
  // ---------- avisos ----------
  salta(){},vida(){},
  coche(g,e,v,i){net.manda({t:'bs',e:e.ni,v:v.id,i});},
  quita(g,id){net.manda({t:'bq',i:id});},
  cuenta(g,o){net.manda({t:'bn',i:o.id,n:o.n});},
  pon(g,o){net.manda({t:'bi',o:{...o,mesh:undefined}});},
  caja(g,c,L){const it=c.ids.map(id=>g.br.suelo.todos.get(id)).filter(Boolean).map(o=>{const{mesh,...r}=o;return r;});net.manda({t:'bc',x:r2(c.x),y:r2(c.y),z:r2(c.z),n:c.n,L:it});},
  derribo(g,e,by,head,s){net.manda({t:'bk',i:e.ni,u:by?.ni,h:head?1:0,n:s?.name||''});},
  levanta(g,e){net.manda({t:'bl',i:e.ni});},
  gas(g,v){net.manda({t:'bg',i:v.id,g:Math.round(v.gas)});},
  danoCoche(g,v,q){net.manda({t:'bd',i:v.id,q:Math.round(q)});},
  explota(g,v){net.manda({t:'bx',i:v.id});},
  torre(g,i,e){net.manda({t:'btr',i,u:e.ni});},
  fin(g,w){net.manda({t:'bf',w});},
  pideCaja(g,x,z){net.manda({t:'bpc',x:Math.round(x),z:Math.round(z)});},
  puerta(g,d){net.manda({t:'bpu',i:d.id,a:d.ab?1:0});},
  puertaRota(g,d){net.manda({t:'bpr',i:d.id,m:ROTURAS.indexOf(d.rota),l:d.lado});},
  // ---------- pintar al otro jugador y a los bots del anfitrion ----------
  mueveRival(g,e,dt){if(e.fase==='avion'){e.ch.root.visible=false;return;}if(e.fase==='caida'||e.fase==='para'){D.mueve(g,e,dt);e.ch.root.visible=true;BR.pinta(g,e,dt);if(e.paraca)e.paraca.position.copy(e.pos);return;}
    if(e.paraca){e.paraca.removeFromParent();e.paraca=null;}e.ch.root.rotation.x=0;
    if(e.veh){e.veh.colocaOcupante(e);e.ch.root.visible=e.alive;e.ch.update(dt,{pos:e.pos,yaw:e.veh.yaw+Math.PI,pitch:0,vel:CERO,ground:true,crouch:true});return;}
    D.mueve(g,e,dt);if(e.cae&&e.alive)e.ch.update(dt,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:true,rastra:true});},
  mueveBot(g,e,dt){if(!e.alive){e.ch.root.visible=g.cam.position.distanceTo(e.pos)<520;if(e.ch.root.visible&&!(e.q2>2)){e.q2=(e.q2||0)+dt;e.ch.update(dt,{pos:e.pos,yaw:e.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||1});}return;}
    if(e.fase==='avion'){e.ch.root.visible=false;return;}
    if(e.veh){
      e.veh.colocaOcupante(e);
      e.ch.root.visible=g.cam.position.distanceTo(e.pos)<520;
      if(e.ch.root.visible)e.ch.update(dt,{pos:e.pos,yaw:e.veh.yaw+Math.PI,pitch:0,vel:CERO,ground:true,crouch:true});
      return;
    }
    const s=Co.sitio(g,e);if(!s)return;const d=g.cam.position.distanceTo(e.pos),vis=d<520;e.ch.root.visible=vis;if(!vis)return;
    if(e.fase==='caida'||e.fase==='para'){if(e.fase==='para'&&!e.paraca)BR.abre(g,Object.assign(e,{fase:'caida'}));if(e.fase==='caida'&&e.paraca){e.paraca.removeFromParent();e.paraca=null;}BR.pinta(g,e,dt);return;}
    if(e.paraca){e.paraca.removeFromParent();e.paraca=null;}e.ch.root.rotation.x=0;
    e.fr=(e.fr||0)+1;e.lod=(e.lod||0)+dt;const cada=d<40?1:d<120?2:d<260?4:8;if(e.fr%cada)return;const{a,b,k}=s;e.pitch=lerp(a.i,b.i,k);e.ground=!!(a.f&1);e.crouch=!!(a.f&2);
    e.ch.update(e.lod,{pos:e.pos,yaw:e.yaw,pitch:e.pitch,vel:e.vel,ground:e.ground,crouch:e.crouch,reload:a.r,sprint:Math.hypot(e.vel.x,e.vel.z)>5.2,rastra:!!e.cae});e.lod=0;},
  // ---------- recibir ----------
  rx:{
    bp(g,R,m){if(!g.br)return;
      recibirAyuda(R,m.ayuda,g.br.t,.4);
      // regreso guardado en una torre de radio; y si ya ha vuelto, vuelve a contar
      R.regreso=!!m.rg;if(R.alive&&R.fuera){R.fuera=false;R.vuelve=0;BR.recuenta(g);}
      const antes=g.br.marcaAliada;
      const marca=g.br.marcaAliada=marcaRecibida(m.marca,R.team===g.p.team,g.br.G.half);
      if(marca&&(!antes||antes.x!==marca.x||antes.y!==marca.y||antes.z!==marca.z))sfx.ui(1);
      const f=FASE[m.f|0]??null;if(R.fase!==f){if(f==='para'&&!R.paraca){R.fase='caida';BR.abre(g,R);}R.fase=f;}R.cae=m.c?1:0;R.caido=R.cae;
      const v=m.v?g.br.veh.find(x=>x.id===m.v):null;if(v!==R.veh||v&&R.asi!==m.a){if(R.veh)R.veh.baja(g,R,false);if(v&&m.a>=0&&!v.asientos[m.a])v.sube(R,m.a|0);}},
    bb(g,R,m){if(!g.br||net.host||!Array.isArray(m.l))return;
      // el anfitrion manda todos los bots vivos: si uno falta dos veces seguidas es que ha muerto alla (lejos, entre bots)
      // y el aviso no llego; sin esto seguia vivo aqui para siempre y el contador de vivos no bajaba
      const estan=new Set(m.l.map(q=>Array.isArray(q)?q[0]:-1));for(const e of g.ents){if(!e.aj||!e.alive)continue;if(estan.has(e.ni)){e.falta=0;continue;}
        if((e.falta=(e.falta||0)+1)>=2){e.falta=0;e.alive=false;e.hp=0;e.df=1;BR.muere(g,e,null);}}for(const q of m.l.slice(0,128)){if(!Array.isArray(q)||!q.every(fin))continue;const e=de(g,q[0]);if(!e?.aj)continue;if(e.fuera){e.fuera=false;BR.recuenta(g);}recibirAyuda(e,q[6],g.br.t,.75);const f=FASE[q[1]|0]??null;
        if(f!==e.fase){if(f==='para'&&!e.paraca){e.fase='caida';BR.abre(g,e);}e.fase=f;if(!f&&e.paraca){e.paraca.removeFromParent();e.paraca=null;}}e.cae=q[2]?1:0;
        const v=q[3]?g.br.veh.find(x=>x.id===q[3]):null;if(v!==e.veh||v&&e.asi!==q[4]){if(e.veh)e.veh.baja(g,e,false);if(v&&q[4]>=0&&!v.asientos[q[4]])v.sube(e,q[4]|0);}
        const id=ARMAS[q[5]];if(id&&id!==e.wid){e.wid=id;e.st=stats(id,{},false);e.ch.setGun(makeWeapon(id,{},true));}}},
    bv(g,R,m){if(!g.br||!Array.isArray(m.l))return;for(const q of m.l.slice(0,120)){if(!Array.isArray(q)||q.length<11||!q.every(fin))continue;const v=g.br.veh.find(x=>x.id===q[0]);if(!v||v.roto)continue;
        const c=v.conductor;if(c&&(c.player||!c.rem&&!c.aj))continue;v.dueno=net.host?2:1;v.hp=q[8];v.gas=q[9];v.giro=q[11]||0;v.frenando=!!q[12];if(q[10]>0)v.ard=q[10];v.recibeMovimiento(g,q);v.sonido(g);}},
    bs(g,R,m){if(!g.br)return;const e=de(g,m.e),v=g.br.veh.find(x=>x.id===m.v);if(!e||!v||e.player)return;if(m.i<0){if(e.veh)e.veh.baja(g,e,false);}else{if(e.veh)e.veh.baja(g,e,false);if(!v.asientos[m.i|0])v.sube(e,m.i|0);}},
    bq(g,R,m){if(g.br)g.br.suelo.quita(m.i);},
    bn(g,R,m){const o=g.br?.suelo.todos.get(m.i);if(o)o.n=clamp(m.n|0,1,999);},
    bi(g,R,m){if(!g.br)return;const o=limpio(m.o);if(o)g.br.suelo.pon(o);},
    bc(g,R,m){if(!g.br||![m.x,m.y,m.z].every(fin)||!Array.isArray(m.L))return;const L=m.L.slice(0,60).map(limpio).filter(Boolean);if(!L.length)return;BR.cajaRemota(g,{x:m.x,y:m.y,z:m.z},L,String(m.n||'').slice(0,20));},
    bk(g,R,m){if(!g.br)return;const e=de(g,m.i);if(!e||!e.alive||e.cae)return;const by=de(g,m.u);if(e.player){BR.derribaYo(g,by);return;}e.cae=1;e.caido=1;e.hp=100;if(e.veh)e.veh.baja(g,e,false);g.ui.feed(by,e,{name:String(m.n||'').slice(0,30)+' · derribo'},!!m.h);if(by===g.p)g.ui.punto('Derribo · '+e.name,0,1,0);},
    bl(g,R,m){if(!g.br)return;const e=de(g,m.i);if(!e?.alive||!e.cae)return;if(e.player||!e.rem&&!e.aj)BR.levanta(g,e,null,true);else{e.cae=0;e.caido=0;e.hp=12;}},
    bg(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v)v.gas=clamp(+m.g||0,0,100);},
    bd(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v&&fin(m.q))v.dano(g,clamp(m.q,0,5000),null);},
    bx(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v&&!v.roto)v.explota(g);},
    btr(g,R,m){const t=g.br?.torres?.[m.i|0];if(t&&!t.usada)BR.activaTorre(g,t,de(g,m.u)||R,true);},
    bf(g,R,m){if(!g.br||net.host)return;BR.fin(g,m.w|0);},
    bpu(g,R,m){const d=g.br&&g.w.puertas?.[m.i|0];if(d&&!!m.a!==d.ab)Puertas.alterna(g,d,null,true);},
    bpr(g,R,m){const d=g.br&&g.w.puertas?.[m.i|0];if(d)Puertas.rompe(g,d,ROTURAS[m.m|0],m.l<0?-1:1,true);},
    bpc(g,R,m){if(g.br&&net.host&&[m.x,m.z].every(fin))g.br.zona.suministro(m.x,m.z);},
    bz(g,R,m){if(g.br&&!net.host)g.br.zona.recibe(m);},bzr(g,R,m){if(g.br&&!net.host)g.br.zona.recibe(m);},bzs(g,R,m){if(g.br&&!net.host)g.br.zona.recibe(m);}
  }
};
