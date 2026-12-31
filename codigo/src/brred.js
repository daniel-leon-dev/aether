import {destruye} from './brdanos.js';
import {abreBanco,acciona} from './brdestinos.js';
import {Dinos} from './brdinos.js';
import {caracteriza,trampa,humoNinja} from './brespeciales.js';
import {pulsa,sorpresa,blindado} from './brcaos.js';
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
import {Eventos} from './breventos.js';
import {estallaMuelle} from './brraros.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),CERO=V(),fin=Number.isFinite,r2=x=>Math.round(x*100)/100;
const FASE=[null,'avion','caida','para'],faseN=f=>Math.max(0,FASE.indexOf(f??null));
// también las que no salen en la Armería (los cerrojos de la isla)
const ARMAS=Object.getOwnPropertyNames(WEAPONS);
let SIG=1;
// lo guardado por el propio invitado antes de recargar: solo armas y protecciones que existen
const arma=a=>a&&typeof a==='object'&&Object.hasOwn(WEAPONS,a.id)?{id:a.id,n:clamp(a.n|0,0,200),cfg:Object.fromEntries(Object.entries(a.cfg||{}).filter(([h,k])=>['optic','boca','bajo','carg'].includes(h)&&typeof k==='string'&&Object.hasOwn(ACC,k)))}:null;
const prot=o=>o&&typeof o==='object'?{lv:clamp(o.lv|0,1,3),dur:clamp(+o.dur||1,1,300)}:null;
// un objeto que llega de fuera se comprueba antes de ponerlo en el suelo
function limpio(o){if(!o||typeof o!=='object'||![o.id,o.x,o.y,o.z].every(fin))return null;const k=String(o.k||'');const b={id:o.id,x:o.x,y:o.y,z:o.z,n:clamp(o.n|0,1,999),k};
  if(k==='arma'){if(!o.a||!Object.hasOwn(WEAPONS,o.a.id))return null;const c={};for(const h of['optic','boca','bajo','carg'])if(typeof o.a.cfg?.[h]==='string'&&Object.hasOwn(ACC,o.a.cfg[h]))c[h]=o.a.cfg[h];b.a={id:o.a.id,n:clamp(o.a.n|0,0,200),cfg:c};}
  else if(k==='mun'){if(!Object.hasOwn(MUN,o.m))return null;b.m=o.m;}
  else if(k==='casco'||k==='chaleco'||k==='mochila'){b.lv=clamp(o.lv|0,1,3);if(k!=='mochila')b.dur=clamp(+o.dur||1,1,300);}
  else if(!Object.hasOwn(OBJ,k)&&!Object.hasOwn(ACC,k))return null;
  if(o.caja)b.caja=1;return b;}
// acerca el reloj propio al del anfitrión: de golpe si se ha ido mucho, poco a poco si es poco
export function ajustaReloj(t,suyo){const d=suyo-t;return Math.abs(d)>2?suyo:Math.abs(d)>.15?t+d*.3:t;}
export const Red={
  start(g){SIG=1;Object.assign(Co.rx,this.rx);g.br.envT=0;g.br.botT=0;g.br.vehT=0;g.br.guardaT=0;net.alVolver=()=>{if(g.br&&net.host)this.foto(g);};},
  // ---------- volver a una partida empezada (el invitado ha recargado la pagina, por ejemplo al pulsar Ctrl+W sin querer) ----------
  // el anfitrion le cuenta como va: tiempo, botin cogido y tirado, coches y zona; lo suyo (sitio, vida, mochila) lo guarda el propio invitado
  foto(g){const br=g.br,q=[],L=[];for(const id of br.semilla||[])if(!br.suelo.todos.has(id))q.push(id);
    for(const[id,o]of br.suelo.todos)if(!br.semilla?.has(id)&&fin(id)){const{mesh,...r}=o;L.push(r);}
    const cajas=(br.cajas||[]).map(({x,y,z,n,ids})=>({x,y,z,n,ids:ids.filter(id=>br.suelo.todos.has(id))})).filter(c=>c.ids.length);
    const parciales=[];
    for(const id of br.parciales||[]){const o=br.suelo.todos.get(id);if(o)parciales.push([id,o.n]);}
    const v=br.veh.map(x=>[x.id,r2(x.pos.x),r2(x.pos.y),r2(x.pos.z),r2(x.yaw),0,r2(x.pitch||0),r2(x.roll||0),Math.round(x.hp),Math.round(x.gas),r2(x.ard||0),0,0,r2(x.vy||0)]);
    net.manda({t:'bfoto',cajas,parciales,roturas:g.w.boxes.filter(q=>q.destruido&&!q.porDerrumbe).map(q=>q.id),bunker:!!br.bunker?.abierto,bt:r2(br.t),av:br.avion?r2(br.avion.t):0,q,L:L.slice(0,4000),v,roto:br.veh.filter(x=>x.roto).map(x=>x.id),cf:(br.fuertes||[]).filter(f=>f.abierta).map(f=>f.i),cb:(br.cobs||[]).filter(c=>c.rota&&typeof c.i==='number').map(c=>c.i)});br.zona?.envia();},
  guarda(g){const p=g.p;try{localStorage.setItem('aether.brvuelta',JSON.stringify({sm:net.sm,vivo:p.alive&&!p.fuera,fase:p.fase,pos:[r2(p.pos.x),r2(p.pos.y),r2(p.pos.z)],yaw:r2(p.yaw),hp:Math.ceil(p.hp),inv:p.inv,slot:p.slot,cae:p.cae?1:0,rg:p.regreso?1:0}));}catch{}},
  // ids de lo que se tira durante la partida: cada uno en su tramo para no pisarse
  id(g){return(net.host||!g.net?1e6:2e6)+SIG++;},
  update(g,dt){const br=g.br,p=g.p;
    if(!net.host&&(br.guardaT-=dt)<=0){br.guardaT=2;if(!p.fase||p.fase==='para')this.guarda(g);}
    // mi estado propio de este modo
    if((br.envT-=dt)<=0||br.ultimaAyuda!==br.ayudando){br.ultimaAyuda=br.ayudando;br.envT=.1;const marca=br.marca&&g.riv?.team===p.team?[r2(br.marca.x),r2(br.marca.y),r2(br.marca.z)]:null;
      net.manda({t:'bp',asoma:r2(p.asoma||0),rumbo:r2(p.yaw),inclinacion:r2(p.pitch),marca,rg:p.regreso?1:0,ayuda:br.ayudando||0,f:faseN(p.fase),c:p.cae?1:0,v:p.veh?p.veh.id:0,a:p.asi??-1,h:Math.ceil(p.hp)});}
    // el anfitrion cuenta como van los bots
    if(net.host&&(br.botT-=dt)<=0){br.botT=.25;const l=[];for(const e of g.ents)if(e.brb&&e.alive)l.push([e.ni,faseN(e.fase),e.cae?1:0,e.veh?e.veh.id:0,e.asi??-1,ARMAS.indexOf(e.wid),e.ayudando||0]);net.manda({t:'bb',l,bt:r2(br.t)});}
    // los coches que muevo yo
    if((br.vehT-=dt)<=0){br.vehT=.06;const l=[];for(const v of br.veh){if(v.roto||v.remoto>g.t)continue;const mio=v.conductor?(v.conductor.player||!v.conductor.rem&&!v.conductor.aj):v.dueno===(net.host?1:2);if(!mio)continue;
        if(Math.abs(v.v)<.05&&!v.vy&&v.quieto&&!v.ard&&v.luzEnviada===v.frenando&&v.giroEnviado===r2(v.giro))continue;v.luzEnviada=v.frenando;v.giroEnviado=r2(v.giro);v.quieto=Math.abs(v.v)<.05&&!v.vy;v.dueno=net.host?1:2;l.push([v.id,r2(v.pos.x),r2(v.pos.y),r2(v.pos.z),r2(v.yaw),r2(v.v),r2(v.pitch),r2(v.roll),Math.round(v.hp),Math.round(v.gas),r2(v.ard),v.giroEnviado,+v.frenando,r2(v.vy)]);}
      if(l.length)net.manda({t:'bv',a:Math.round(performance.now()),l});}},
  // ---------- avisos ----------
  salta(){},vida(){},
  coche(g,e,v,i){net.manda({t:'bs',e:e.ni,v:v.id,i});},
  quita(g,id){net.manda({t:'bq',i:id});},
  cuenta(g,o){if(g.br.semilla?.has(o.id))(g.br.parciales??=new Set()).add(o.id);net.manda({t:'bn',i:o.id,n:o.n});},
  pon(g,o){net.manda({t:'bi',o:{...o,mesh:undefined}});},
  caja(g,c,L){const it=c.ids.map(id=>g.br.suelo.todos.get(id)).filter(Boolean).map(o=>{const{mesh,...r}=o;return r;});net.manda({t:'bc',x:r2(c.x),y:r2(c.y),z:r2(c.z),n:c.n,L:it});},
  derribo(g,e,by,head,s){net.manda({t:'bk',i:e.ni,u:by?.ni,h:head?1:0,n:s?.name||''});},
  levanta(g,e){net.manda({t:'bl',i:e.ni});},
  gas(g,v){net.manda({t:'bg',i:v.id,g:Math.round(v.gas)});},
  danoCoche(g,v,q,parte){net.manda({t:'bd',parte,i:v.id,q:Math.round(q)});},
  explota(g,v){net.manda({t:'bx',i:v.id});},
  torre(g,i,e){net.manda({t:'btr',i,u:e.ni});},
  fuerte(g,i,e){net.manda({t:'bcf',i,u:e?.ni});},
  cob(g,i){net.manda({t:'bcb',i});},
  // objetos raros (brraros.js)
  muelle(g,p){net.manda({t:'bmu',x:r2(p.x),y:r2(p.y),z:r2(p.z)});},
  escudo(g,c){net.manda({t:'bes',i:c.i,x:r2(c.x),y:r2(c.y),z:r2(c.z),r:c.giro});},
  mina(g,m){net.manda({t:'bmi',falsa:!!m.falsa,i:m.i,x:r2(m.x),y:r2(m.y),z:r2(m.z),q:m.team,u:m.by?.ni});},
  minaBoom(g,i){net.manda({t:'bmx',i});},
  fin(g,w){net.manda({t:'bf',w});},
  pideCaja(g,x,z){net.manda({t:'bpc',x:Math.round(x),z:Math.round(z)});},
  puerta(g,d){net.manda({t:'bpu',i:d.id,a:d.ab?1:0});},
  puertaRota(g,d){net.manda({t:'bpr',i:d.id,m:ROTURAS.indexOf(d.rota),l:d.lado});},
  // ---------- pintar al otro jugador y a los bots del anfitrion ----------
  mueveRival(g,e,dt){if(e.fase==='avion'){e.ch.root.visible=false;return;}if(e.fase==='caida'||e.fase==='para'){D.mueve(g,e,dt);e.ch.root.visible=true;BR.pinta(g,e,dt);if(e.paraca)e.paraca.position.copy(e.pos);return;}
    // en tierra hay que volver a enseñarlo: si no se vio el momento en que empezaba a caer (al volver a entrar, por ejemplo) se quedaba invisible
    if(e.alive)e.ch.root.visible=!(e.ojos&&!g.p.alive);
    if(e.paraca){e.paraca.removeFromParent();e.paraca=null;}e.ch.root.rotation.x=0;
    if(e.veh){e.asoma=lerp(e.asoma||0,e.asomaMeta||0,1-Math.exp(-22*dt));e.veh.colocaOcupante(e);e.ch.root.visible=e.alive&&!(e.ojos&&!g.p.alive);e.veh.postura(e,dt);return;}
    D.mueve(g,e,dt);if(e.cae&&e.alive)e.ch.update(dt,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:true,rastra:true});},
  mueveBot(g,e,dt){this.bot(g,e,dt);if(e.ojos&&!g.p.alive&&e.alive)e.ch.root.visible=false;},// ojos: lo estoy viendo en primera persona desde el
  bot(g,e,dt){if(!e.alive){e.ch.root.visible=g.cam.position.distanceTo(e.pos)<520;if(e.ch.root.visible&&!(e.q2>2)){e.q2=(e.q2||0)+dt;e.ch.update(dt,{pos:e.pos,yaw:e.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||1});}return;}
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
    bfoto(g,R,m){const br=g.br;if(!br||net.host||!Array.isArray(m.q)||!Array.isArray(m.L))return;
      if(Array.isArray(m.roturas))for(const id of m.roturas.slice(0,4000))if(Number.isInteger(id))destruye(g,g.w.boxes[id],true);
      if(m.bunker&&br.bunker){br.bunker.abierto=true;br.bunker.abre=1;}
      if(fin(m.bt))br.t=m.bt;if(br.avion&&fin(m.av))br.avion.t=Math.max(br.avion.t,m.av);
      for(const id of m.q.slice(0,60000))if(fin(id))br.suelo.quita(id);
      let sig=SIG;for(const x of m.L.slice(0,4000)){const o=limpio(x);if(!o)continue;br.suelo.pon(o);if(o.id>2e6&&o.id<3e6)sig=Math.max(sig,o.id-2e6+1);}SIG=sig;
      if(Array.isArray(m.parciales))for(const par of m.parciales.slice(0,60000)){
        if(Array.isArray(par)&&br.semilla?.has(par[0])&&fin(par[1]))Red.rx.bn(g,R,{i:par[0],n:par[1]});
      }
      if(Array.isArray(m.cajas)&&m.cajas.length){
        const asignados=new Set(br.cajas.flatMap(c=>c.ids));
        for(const c of m.cajas.slice(0,4000)){
          if(!c||![c.x,c.y,c.z].every(fin)||!Array.isArray(c.ids))continue;
          const objetos=[];
          for(const id of c.ids.slice(0,60)){
            const o=br.suelo.todos.get(id);
            if(o?.caja&&!asignados.has(id)){objetos.push(o);asignados.add(id);}
          }
          if(objetos.length)BR.cajaRemota(g,c,objetos,String(c.n||'').slice(0,20));
        }
      }
      const rotos=new Set(Array.isArray(m.roto)?m.roto:[]);
      if(Array.isArray(m.v))for(const q of m.v.slice(0,br.veh.length)){
        if(!Array.isArray(q)||q.length<11||!q.every(fin))continue;
        const v=br.veh.find(x=>x.id===q[0]);if(!v||v.roto)continue;
        v.hp=q[8];v.gas=q[9];v.ard=clamp(q[10],0,8);
        v.remoto=0;v.recibeMovimiento(g,q);
        if(rotos.delete(v.id)){
          v.roto=true;v.avisado=1;v.ard=0;v.hp=0;v.vy=q[13]||0;
          v.carboniza();v.coloca();
        }
      }
      // Las versiones anteriores solo enviaban el identificador de los restos.
      for(const v of br.veh)if(rotos.has(v.id)&&!v.roto){
        v.roto=true;v.avisado=1;v.m.visible=false;
        for(const b of v.cajas)g.w.quita(b);
        v.cajas.length=0;
      }
      // cajas fuertes ya abiertas y coberturas rotas
      if(Array.isArray(m.cf))for(const i of m.cf.slice(0,64)){const f=br.fuertes?.[i|0];if(f)f.abierta=true;}
      if(Array.isArray(m.cb))for(const i of m.cb.slice(0,2000)){const c=br.cobs?.[i|0];if(c&&!c.rota)BR.rompeCob(g,c,true);}
      // lo mio, como lo deje
      let s=null;try{s=JSON.parse(localStorage.getItem('aether.brvuelta')||'null');}catch{}const p=g.p;
      if(s&&s.sm===net.sm&&Array.isArray(s.pos)&&s.pos.every(fin)){
        if(!s.vivo){p.alive=false;p.hp=0;p.fase=null;p.fuera=true;BR.recuenta?.(g);g.ui.toast('Has vuelto a la partida: estabas eliminado');return;}
        p.fase=null;p.pos.set(...s.pos);p.vel.set(0,0,0);p.yaw=fin(s.yaw)?s.yaw:p.yaw;p.hp=clamp(s.hp|0,1,p.max);p.regreso=!!s.rg;
        if(s.inv&&typeof s.inv==='object'&&s.inv.b){const i=s.inv;p.inv={armas:[Array.isArray(i.armas)?arma(i.armas[0]):null,Array.isArray(i.armas)?arma(i.armas[1]):null],pistola:arma(i.pistola),casco:prot(i.casco),chaleco:prot(i.chaleco),mochila:clamp(i.mochila|0,0,3),b:{},imp:0};
          for(const[k,n]of Object.entries(i.b))if(Object.hasOwn(MUN,k)||Object.hasOwn(OBJ,k)||Object.hasOwn(ACC,k))p.inv.b[k]=clamp(n|0,0,9999);}
        p.slot=[0,1,2,6].includes(s.slot)?s.slot:2;if(p.slot===6&&!p.inv.pistola||p.slot<2&&!p.inv.armas[p.slot])p.slot=2;
        if(s.cae){p.cae=0;}g.ammo();g.equip(true);BR.sincroniza(g);g.ui.toast('Has vuelto a la partida donde estabas');}},
    bp(g,R,m){if(!g.br)return;
      recibirAyuda(R,m.ayuda,g.br.t,.4);
      // regreso guardado en una torre de radio; y si ya ha vuelto, vuelve a contar
      R.regreso=!!m.rg;if(R.alive&&R.fuera){R.fuera=false;R.vuelve=0;BR.recuenta(g);}
      const antes=g.br.marcaAliada;
      const marca=g.br.marcaAliada=marcaRecibida(m.marca,R.team===g.p.team,g.br.G.half);
      if(marca&&(!antes||antes.x!==marca.x||antes.y!==marca.y||antes.z!==marca.z))sfx.ui(1);
      const f=FASE[m.f|0]??null;if(R.fase!==f){if(f==='para'&&!R.paraca){R.fase='caida';BR.abre(g,R);}R.fase=f;}R.cae=m.c?1:0;R.caido=R.cae;R.asomaMeta=clamp(+m.asoma||0,0,1);
      if(m.v&&Number.isFinite(m.rumbo)&&Number.isFinite(m.inclinacion)){R.yaw=m.rumbo;R.pitch=clamp(m.inclinacion,-1.5,1.5);}
      const v=m.v?g.br.veh.find(x=>x.id===m.v):null;if(v!==R.veh||v&&R.asi!==m.a){if(R.veh)R.veh.baja(g,R,false);if(v&&m.a>=0&&!v.asientos[m.a])v.sube(R,m.a|0);}},
    bb(g,R,m){if(!g.br||net.host||!Array.isArray(m.l))return;
      // el reloj de la partida (tren, eventos, reglas del caos) se lleva al del anfitrión: si este ordenador va a tirones se quedaría atrás
      if(fin(m.bt))g.br.t=ajustaReloj(g.br.t,m.bt);
      // el anfitrion manda todos los bots vivos: si uno falta dos veces seguidas es que ha muerto alla (lejos, entre bots)
      // y el aviso no llego; sin esto seguia vivo aqui para siempre y el contador de vivos no bajaba
      const estan=new Set(m.l.map(q=>Array.isArray(q)?q[0]:-1));for(const e of g.ents){if(!e.aj||!e.alive)continue;if(estan.has(e.ni)){e.falta=0;continue;}
        if((e.falta=(e.falta||0)+1)>=2){e.falta=0;e.alive=false;e.hp=0;e.df=1;BR.muere(g,e,null);}}for(const q of m.l.slice(0,128)){if(!Array.isArray(q)||!q.every(fin))continue;const e=de(g,q[0]);if(!e?.aj)continue;if(e.fuera){e.fuera=false;BR.recuenta(g);}recibirAyuda(e,q[6],g.br.t,.75);const f=FASE[q[1]|0]??null;
        if(f!==e.fase){if(f==='para'&&!e.paraca){e.fase='caida';BR.abre(g,e);}e.fase=f;if(!f&&e.paraca){e.paraca.removeFromParent();e.paraca=null;}}e.cae=q[2]?1:0;
        const v=q[3]?g.br.veh.find(x=>x.id===q[3]):null;if(v!==e.veh||v&&e.asi!==q[4]){if(e.veh)e.veh.baja(g,e,false);if(v&&q[4]>=0&&!v.asientos[q[4]])v.sube(e,q[4]|0);}
        const id=ARMAS[q[5]];if(id&&id!==e.wid){e.wid=id;e.st=stats(id,{},false);e.ch.setGun(makeWeapon(id,{},true));}}},
    bv(g,R,m){if(!g.br||!Array.isArray(m.l))return;for(const q of m.l.slice(0,120)){if(!Array.isArray(q)||q.length<11||!q.every(fin))continue;const v=g.br.veh.find(x=>x.id===q[0]);if(!v||v.roto)continue;
        const c=v.conductor;if(c&&(c.player||!c.rem&&!c.aj))continue;v.dueno=net.host?2:1;v.hp=q[8];v.gas=q[9];v.giro=q[11]||0;v.frenando=!!q[12];if(q[10]>0)v.ard=q[10];v.recibeMovimiento(g,q,m.a);v.sonido(g);}},
    bs(g,R,m){if(!g.br)return;const e=de(g,m.e),v=g.br.veh.find(x=>x.id===m.v);if(!e||!v||e.player)return;if(m.i<0){if(e.veh)e.veh.baja(g,e,false);}else{if(e.veh)e.veh.baja(g,e,false);if(!v.asientos[m.i|0])v.sube(e,m.i|0);}},
    bq(g,R,m){if(g.br)g.br.suelo.quita(m.i);},
    bn(g,R,m){const o=g.br?.suelo.todos.get(m.i);if(o){o.n=clamp(m.n|0,1,999);if(g.br.semilla?.has(o.id))(g.br.parciales??=new Set()).add(o.id);}},
    bi(g,R,m){if(!g.br)return;const o=limpio(m.o);if(o)g.br.suelo.pon(o);},
    bc(g,R,m){if(!g.br||![m.x,m.y,m.z].every(fin)||!Array.isArray(m.L))return;const L=m.L.slice(0,60).map(limpio).filter(Boolean);if(!L.length)return;BR.cajaRemota(g,{x:m.x,y:m.y,z:m.z},L,String(m.n||'').slice(0,20));},
    bk(g,R,m){if(!g.br)return;const e=de(g,m.i);if(!e||!e.alive||e.cae)return;const by=de(g,m.u);if(e.player){BR.derribaYo(g,by);return;}e.cae=1;e.caido=1;e.hp=100;if(e.veh)e.veh.baja(g,e,false);g.ui.feed(by,e,{name:String(m.n||'').slice(0,30)+' · derribo'},!!m.h);if(by===g.p)g.ui.punto('Derribo · '+e.name,0,1,0);},
    bl(g,R,m){if(!g.br)return;const e=de(g,m.i);if(!e?.alive||!e.cae)return;if(e.player||!e.rem&&!e.aj)BR.levanta(g,e,null,true);else{e.cae=0;e.caido=0;e.hp=12;}},
    bg(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v)v.gas=clamp(+m.g||0,0,100);},
    bsirena(g,R,m){if(R.veh?.id===m.i&&R.asi===0&&R.veh.t==='policia')R.veh.sirena=!!m.on;},
    bd(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v&&fin(m.q)){const q=clamp(m.q,0,5000);if(Number.isInteger(m.parte)){v.rompe(m.parte);v.danoArma(g,q,null);}else v.dano(g,q,null);}},
    bx(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v&&!v.roto)v.explota(g);},
    bcf(g,R,m){const f=g.br?.fuertes?.[m.i|0];if(f&&!f.abierta)BR.abreFuerte(g,f,de(g,m.u)||R,true);},
    bcb(g,R,m){const c=typeof m.i==='string'?g.br?.cobs?.find(x=>x.i===m.i):g.br?.cobs?.[m.i|0];if(c&&!c.rota)BR.rompeCob(g,c,true);},
    bespecial(g,R,m){if(!net.host&&g.br)caracteriza(g,m.id,m.k);},
    bniebla(g,R,m){if(!net.host&&g.br)humoNinja(g,m.id);},
    bderribo(g,R,m){if(g.br&&Number.isInteger(m.id))destruye(g,g.w.boxes[m.id],true);},
    bbanco(g){if(g.br)abreBanco(g,true);},
    bdino(g,R,m){Dinos.recibe(g,m);},
    bgrua(g){if(g.br)acciona(g,g.br.G.destinos.find(d=>d.id===8),true);},
    bcaos(g,R){if(net.host&&g.br)pulsa(g,R);},
    bsorpresa(g,R,m){if(!net.host&&g.br)sorpresa(g,m.k);},
    bsalto(g,R,m){if(!net.host&&g.br&&Array.isArray(m.pos)&&m.pos.length===3&&m.pos.every(fin)&&!g.p.veh)g.p.pos.fromArray(m.pos);},
    bblindado(g,R,m){if(!net.host&&g.br&&fin(m.x)&&fin(m.z)&&m.id===g.br.veh.length+1)blindado(g,m.x,m.z);},
    babrir(g,R){if(g.br&&net.host)Eventos.abreBunker(g,R);},
    bpresos(g,R){if(g.br&&net.host)Eventos.libera(g,R);},
    bev(g,R,m){if(g.br)Eventos.recibe(g,m);},
    bmu(g,R,m){if(g.br&&[m.x,m.y,m.z].every(fin))estallaMuelle(g,V(m.x,m.y,m.z));},
    bes(g,R,m){const br=g.br;if(!br||typeof m.i!=='string'||m.i.length>20||![m.x,m.y,m.z].every(fin)||br.cobs.some(c=>c.i===m.i))return;BR.ponEscudo(g,m.i,m.x,m.y,m.z,m.r?1:0);},
    bmi(g,R,m){const br=g.br;if(!br||!fin(m.i)||![m.x,m.y,m.z].every(fin)||br.minas.some(x=>x.i===m.i))return;const mina=BR.ponMina(g,m.i,m.x,m.y,m.z,m.q|0,de(g,m.u)||R);if(m.falsa&& !net.host)trampa(g,mina);},
    bmx(g,R,m){const x=g.br?.minas.find(q=>q.i===m.i);if(x)BR.estallaMina(g,x,true);},
    btr(g,R,m){const t=g.br?.torres?.[m.i|0];if(t&&!t.usada)BR.activaTorre(g,t,de(g,m.u)||R,true);},
    bf(g,R,m){if(!g.br||net.host)return;BR.fin(g,m.w|0);},
    bpu(g,R,m){const d=g.br&&g.w.puertas?.[m.i|0];if(d&&!!m.a!==d.ab)Puertas.alterna(g,d,null,true);},
    bpr(g,R,m){const d=g.br&&g.w.puertas?.[m.i|0];if(d)Puertas.rompe(g,d,ROTURAS[m.m|0],m.l<0?-1:1,true);},
    bpc(g,R,m){if(g.br&&net.host&&[m.x,m.z].every(fin))g.br.zona.suministro(m.x,m.z);},
    bz(g,R,m){if(g.br&&!net.host)g.br.zona.recibe(m);},bzr(g,R,m){if(g.br&&!net.host)g.br.zona.recibe(m);},bzs(g,R,m){if(g.br&&!net.host)g.br.zona.recibe(m);}
  }
};
