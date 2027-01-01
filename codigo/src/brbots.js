import {especial} from './brespeciales.js';
import {Guerra} from './guerra.js';
import {amenaza,lateral,agresor} from './amenaza.js';
// Bots de la Batalla real. Saltan del avion con su escuadra, buscan botin, se curan, van a la zona,
// cogen coches, levantan a los suyos y pelean. Solo los que estan cerca de alguien de verdad se mueven
// con fisica, vista y disparos de verdad; los lejanos van por el mapa de forma simplificada y sus peleas se resuelven por sorteo.
import {THREE,clamp,lerp,damp,rand,pick,angDiff} from './util.js';
import {WEAPONS,stats,makeWeapon,danoClasico} from './weapons.js';
import {Character} from './character.js';
import {sfx} from './audio.js';
import {S} from './save.js';
import {net} from './duelo.js';
import {Co} from './coop.js';
import {DIFF} from './game.js';
import {AGUA} from './isla.js';
import {conduce} from './vehiculos.js';
import {maniobra,flanco,rescate} from './brtacticas.js';
import {FASES} from './zona.js';
import {oye,ganas,acercamiento,nivelBots,mezcla} from './brritmo.js';
import {BR,REANIMA} from './br.js';
import {Puertas} from './aberturas.js';
import {invNuevo,OBJ,MUN,CALIBRE,ACC,admite,caben,saca,hay,esPistola,SUELO,armaNueva,PROT,esPremio} from './botin.js';
let REG=0;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V(),CERO=V();
// a cuantos metros de alguien de verdad un bot pasa a moverse con todo detalle
const CERCA=300,LEJOS=340,VISTA=520;
// cuanto pegan las peleas que se resuelven por sorteo entre bots lejanos (ahora que llevan municion, para que no se vacie la isla al principio)
const DUELO=.27;
// las personas pesan mas al elegir blanco: si no, en cuanto dos bots se enzarzan no vuelven a mirar al jugador
// (con este peso, alguien a 40 m compite con un bot a 12 m que ya les dispara)
const HUMANO=.3;
// BASE: la dificultad elegida; NIV: la de ahora, que sube con la zona (brritmo.js)
let BASE=1,NIV=1,FASE=null,DMIX=null;const dif=()=>DMIX||DIFF[BASE];
// un escalon por encima de Leyenda para el final de las partidas en Leyenda: apuntan y reaccionan aun antes y casi no esperan
// Leyenda en la Batalla real: casi imposible (pedido despues de ganar mas de 20 partidas seguidas en Leyenda).
// lejos: cuanto empeora la punteria pasados 60 m (los demas 1.3); mov: cuanto les cuesta seguir a quien corre de lado (1 = como los demas);
// vista: angulo en el que te ven sin buscarte (los demas 1.15 rad); sexto: probabilidad por segundo de notar a una persona a la vista
// a menos de 260 m aunque no mire hacia alli; casco/chaleco: nivel con el que aterrizan
const diffBR=()=>DIFFBR||(DIFFBR=[...DIFF.slice(0,4),
  {...DIFF[4],err:.0055,react:.08,turn:28,dmg:1.45,rof:1.12,espera:.15,fija:5.5,oye:32,guia:1,ojo:.3,nade:.85,lejos:1,mov:.4,vista:1.7,sexto:.3,equipo:2},
  {n:'Leyenda',err:.0038,react:.06,turn:34,dmg:1.7,rof:1.18,espera:.08,fija:7,oye:40,guia:1,ojo:.25,mueve:1,nade:.95,lejos:.9,mov:.28,vista:2.1,sexto:.5,equipo:3}]);let DIFFBR=null;
// alcance al que se atreve a disparar segun el arma
const ALCANCE={lanzadores:140,escopetas:32,pistolas:70,subfusiles:85,asalto:230,ligeras:230,'precisión':420};
const alcance=a=>{if(!a)return 2;const c=WEAPONS[a.id]?.cls;let r=ALCANCE[c]||80;if(a.cfg?.optic==='x4')r*=1.5;if(a.cfg?.optic==='x8')r*=1.9;return Math.min(r,560);};
// lo que le vale a un bot un objeto (0: no lo quiere)
function valor(e,o){const inv=e.inv;
  if(o.k==='arma'){const a=o.a,w=WEAPONS[a.id];if(!w||a.id==='bengala'||esPremio(a.id)&&!(e.rpg&&a.id==='rpg'))return 0;const cal=CALIBRE[a.id];const sc=notaDe(e,a.id);// las de las cajas fuertes no las saben usar
    if(esPistola(a.id))return inv.pistola||inv.armas[0]?0:3+sc;const peor=Math.min(...inv.armas.map(x=>x?notaDe(e,x.id):-1));return sc>peor+.5?6+sc+(cal&&hay(inv,cal)?2:0):0;}
  if(o.k==='mun'){const usa=[...inv.armas,inv.pistola].some(a=>a&&CALIBRE[a.id]===o.m);return usa&&hay(inv,o.m)<MUN[o.m].caja*4&&caben(inv,o.m,1)?5:0;}
  if(o.k==='casco'||o.k==='chaleco'){const t=inv[o.k];return!t||t.lv<o.lv?7+o.lv:0;}
  if(o.k==='mochila')return(inv.mochila|0)<o.lv?5+o.lv:0;
  if(OBJ[o.k]?.t==='cura'||OBJ[o.k]?.t==='impulso')return hay(inv,o.k)<(o.k==='kit'?1:o.k==='venda'?8:3)&&caben(inv,o.k,1)?4:0;
  if(o.k==='granada')return hay(inv,'granada')<3&&caben(inv,'granada',1)?2:0;
  if(ACC[o.k])return[...inv.armas,inv.pistola].some(a=>a&&admite(a.id,o.k)&&!a.cfg[ACC[o.k]])?3:0;
  return 0;}
// lo bueno que es un arma para un bot
// radio en el que se busca botin al entrar en cada tipo de edificio (las naves y terminales son grandes)
const RADIO={nave:17,hangar:19,terminal:21,central:21,escuela:19,radar:13,bloque:14,casagrande:13,casa:12,cabana:8,barracon:14,torre:6};
const NOTA={'precisión':4,asalto:5,ligeras:5,subfusiles:4,escopetas:3.5,pistolas:1};
const nota=id=>(NOTA[WEAPONS[id]?.cls]||1)+(['m4a1','ak47','scar','orion','m250','awp','interv','kar98','m24'].includes(id)?1:0);
// uno de cada tres bots es tirador: quiere un cerrojo y lo guarda aunque encuentre un fusil de asalto
const notaDe=(e,id)=>nota(id)+(e.tirador&&WEAPONS[id]?.bolt?2.5:0)+((e.loco||e.rpg)&&WEAPONS[id]?.rocket?30:0);// el Loco del RPG (breventos.js) siempre con el lanzacohetes
const D2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const Bots={
  crea(g,bi,name,team){const e={brb:true,name,bi,team,ni:bi+3,aj:!!(g.net&&!net.host),pos:V(0,-500,0),vel:V(),yaw:0,pitch:0,r:.34,h:1.8,max:100,hp:100,skill:rand(.8,1.25),agr:Math.random(),tirador:bi%3===0,
      ch:new Character('sol',bi%8,-1),wid:'cuchillo',st:stats('cuchillo',{},false),sn:[],dmgBy:new Map(),alive:true,fase:'avion',inv:invNuevo(),eyeV:V(),aim:V(),
      next:rand(.3),see:false,target:null,seenT:0,cool:0,burst:0,reload:0,nz:rand(99),ruta:null,ri:0,meta:null,lejos:true,cura:null,stT:0,std:0,lastT:-99,lastHit:-9,lootT:0,negro:new Set(),visto:new Set()};
    e.ch.root.visible=false;g.w.scene.add(e.ch.root);return e;},
  // reparto de saltos: cada escuadra elige un sitio y salta cuando el avion le pasa cerca
  start(g){BASE=clamp(g.brDif|0,0,4);FASE=null;this.ajusta(g);for(const e of g.ents)if(e.brb){e.tirador=BASE>=4?e.bi%2===0:e.bi%3===0;e.franco=0;e.suelT=null;e.blindado=0;e.municionT=null;}const br=g.br,r=br.r,G=br.G,P=G.pueblos,E=g.w.edificios,a=br.avion;
    // sitios posibles a lo largo de toda la ruta (como mucho a ~700 m de ella, lo que da de si planear): pueblos con
    // plazas segun su tamano y granjas sueltas. Cada escuadra coge uno libre y lejos de los ya cogidos, asi no caen todas juntas
    const sitios=[],lat=(x,z)=>this.distRuta(a,x,z),cuando=(x,z)=>BR.cuandoPasa(g,x,z),cabe=(x,z)=>{const t=cuando(x,z);return lat(x,z)<700&&t>5&&t<a.dur-4;};
    for(const p of P){const n=1+Math.floor(p.R/70);for(let k=0;k<n;k++){const an=k*2.4+r()*.6,d=n>1?p.R*.45:0,x=p.x+Math.cos(an)*d,z=p.z+Math.sin(an)*d;if(cabe(x,z))sitios.push({x,z,v:2+(p.tier||1)+(p.mil?1:0),p});}}
    for(const b of E){if(b.pueblo>=0||!cabe(b.x,b.z)||sitios.some(q=>!q.p&&Math.hypot(q.x-b.x,q.z-b.z)<90))continue;sitios.push({x:b.x,z:b.z,v:1});}
    const cogidos=[],orden=br.equipos.filter(q=>q.m.some(e=>e.brb)).sort(()=>r()-.5);
    for(const q of orden){const L=q.m.filter(e=>e.brb);let best=null,bs=-1e9;
      for(const c of sitios){if(c.usado)continue;const cerca=cogidos.reduce((m,o)=>Math.min(m,Math.hypot(o.x-c.x,o.z-c.z)),1e9);
        // un pueblo grande admite varias escuadras en barrios distintos; fuera de eso, cuanto mas solo mejor
        const pen=cerca<(c.p?140:260)?8:cerca<450?2.5*(1-cerca/450):0,sc=c.v+r()*3.2-pen;if(sc>bs){bs=sc;best=c;}}
      let x,z;if(best){best.usado=true;x=best.x;z=best.z;}else{const t=rand(8,a.dur-6),k=t/a.dur;x=lerp(a.A.x,a.B.x,k)+(r()-.5)*900;z=lerp(a.A.z,a.B.z,k)+(r()-.5)*900;}
      cogidos.push({x,z});
      // salta antes de pasar por encima segun lo lejos que este de la ruta, para llegar planeando en diagonal
      const t=clamp(cuando(x,z)-lat(x,z)/55-rand(1,4),5,a.dur-3);
      for(const e of L){e.salto=t+r()*1.4;e.dest={x:x+(r()-.5)*30,z:z+(r()-.5)*30};}}
    this.paseT=0;},
  // dificultad de ahora segun la fase de la zona; tambien la usa el daño de sus balas (game.js)
  ajusta(g){const z=g.br.zona,f=g.br.gue?3:!z||z.modo==='antes'?-1:z.fase;if(f===FASE)return;FASE=f;NIV=nivelBots(BASE,f);DMIX=mezcla(diffBR(),NIV);g.brD=DMIX;},
  // los lideres de escuadra que oyen tiros lejanos pueden ir a ver que pasa (llegan los terceros en discordia)
  acuden(g){const br=g.br,L=br.ruidos;if(!L?.length)return;
    for(const e of g.ents){if(!e.brb||!e.alive||e.fase||e.cae||e.veh||e.see||this.lider(g,e)!==e)continue;
      if(e.acude&&g.t<e.acude.hasta)continue;if(g.t-(e.pelea||-99)<10||g.t-e.lastHit<6||e.hp<60||!this.mejor(e,50)||this.zonaDe(g,e))continue;
      const r=oye(e,L,g.t);if(!r)continue;(e.oidos||(e.oidos=new Set())).add(r.id);if(e.oidos.size>24)e.oidos.delete(e.oidos.values().next().value);
      if(Math.random()>ganas(NIV,e.agr))continue;
      const m=acercamiento(e,r);if(!br.zona.dentro(m.x,m.z,10))continue;e.acude={...m,hasta:g.t+50};
      if(e.lejos){e.meta={x:m.x,z:m.z};e.metaT=g.t+40;e.corre=true;e.casa=null;e.espera=0;}else{e.ruta=null;e.item=null;e.paseo=null;}}},
  // destello de la mira: quien apunta con mira de aumento a un bot lejano hace brillar el cristal y el bot puede verlo
  // (antes un francotirador disparaba desde fuera de lo que ve el bot y este no se enteraba hasta recibir el tiro)
  destello(g,H){for(const h of H){if(!h.alive||h.fase||h.veh||!(h.ads>.8)||!((h.st?.op?.zoom||1)>=2.5&&h.st?.op?.scope))continue;
    const fx=-Math.sin(h.yaw),fz=-Math.cos(h.yaw),ojo=V(h.pos.x,h.pos.y+1.55,h.pos.z);
    for(const e of g.ents){if(!e.brb||!e.alive||e.fase||e.cae||!g.enemies(e,h))continue;const dx=e.pos.x-h.pos.x,dz=e.pos.z-h.pos.z,d=Math.hypot(dx,dz);if(d<70||d>650)continue;
      // tiene que estar cerca de la linea de la mira (unos 6 m a cada lado)
      const lado=Math.abs(dx*fz-dz*fx),delante=dx*fx+dz*fz;if(delante<=0||lado>6+d*.01)continue;
      const mira=Math.abs(angDiff(Math.atan2(dx,dz),e.yaw))<1.7,p=[.1,.18,.28,.4,.55,.7][Math.round(NIV)]*(mira?1:.35);
      if(Math.random()>p||!g.w.los(ojo,V(e.pos.x,e.pos.y+1.5,e.pos.z)))continue;
      this.herido(g,e,h);e.lastHit=g.t;}}},
  // Leyenda: notan a las personas que tienen a la vista aunque no miren hacia alli, y aterrizan con casco y chaleco
  sexto(g,H){const D=dif();if(!D.sexto)return;const p=D.sexto*.5;
    for(const e of g.ents){if(!e.brb||!e.alive||e.fase||e.cae||e.aj)continue;
      if(D.equipo&&!e.blindado){e.blindado=1;const lv=Math.round(D.equipo),pon=o=>g.br.suelo.pon({id:'r'+(++REG),x:e.pos.x,y:e.pos.y,z:e.pos.z,n:1,...o});
        if(!e.inv.casco||e.inv.casco.lv<lv)BR.coge(g,e,pon({k:'casco',lv,dur:PROT.casco[lv-1][1]}));if(!e.inv.chaleco||e.inv.chaleco.lv<lv)BR.coge(g,e,pon({k:'chaleco',lv,dur:PROT.chaleco[lv-1][1]}));if(!e.inv.armas[0])this.encuentra(g,e);}
      // y no se quedan sin balas: cada 20 s, si les queda menos de una caja del calibre de un arma que llevan, encuentran otra
      if(D.equipo&&g.t-(e.municionT??-99)>20){e.municionT=g.t;for(const a of[...e.inv.armas,e.inv.pistola]){const c=a&&CALIBRE[a.id];if(c&&hay(e.inv,c)<MUN[c].caja)e.inv.b[c]=(e.inv.b[c]||0)+MUN[c].caja;}}
      if(e.see||e.lejos)continue;
      for(const h of H){if(!h.alive||h.fase||!g.enemies(e,h))continue;const d=D2(e.pos,h.pos);if(d>260||Math.random()>p)continue;
        if(!g.w.los(V(e.pos.x,e.pos.y+1.6,e.pos.z),V(h.pos.x,h.pos.y+1.3,h.pos.z)))continue;this.herido(g,e,h);break;}}},
  // en Leyenda la mitad de los bots son tiradores, y al que a los 60 s de aterrizar aun no ha encontrado un cerrojo le aparece uno
  francotiradores(g){if(BASE<4)return;const L=Object.keys(SUELO).filter(id=>WEAPONS[id]?.bolt&&CALIBRE[id]);if(!L.length)return;
    for(const e of g.ents){if(!e.brb||!e.alive||e.fase||e.cae||!e.tirador||e.franco)continue;e.suelT??=g.t;if(g.t-e.suelT<60)continue;e.franco=1;
      if(!e.inv.armas.some(a=>a&&WEAPONS[a.id]?.bolt)){const id=pick(L),c=CALIBRE[id],pon=o=>g.br.suelo.pon({id:'r'+(++REG),x:e.pos.x,y:e.pos.y,z:e.pos.z,n:1,...o});
        BR.coge(g,e,pon({k:'arma',a:armaNueva(id,0)}));if(c)BR.coge(g,e,pon({k:'mun',m:c,n:MUN[c].caja*2}));this.arma(g,e);}}},
  // le han dado: siempre se entera de quien y de donde, deja lo que hacia y avisa a los suyos
  // (antes, si ya tenia un blanco de antes, el 60 % de los impactos no le cambiaba nada)
  herido(g,e,by){if(!e.alive||e.fase||e.aj||!by?.pos)return;const t=g.t,d=D2(by.pos,e.pos),err=d>40?Math.min(8,d*.03):0;
    e.atacante=by;e.atacadoT=t;e.alert=t;e.lastT=t;e.last=(e.last||V()).set(by.pos.x+rand(-err,err),by.pos.y,by.pos.z+rand(-err,err));
    // cambia de blanco salvo que este peleando con otro que tiene mucho mas cerca
    const otro=!(by.player||by.rem)&&e.see&&e.target&&e.target!==by&&e.target.alive&&D2(e.target.pos,e.pos)<d*.5;
    if(!otro){if(e.target!==by){e.target=by;e.see=false;e.seenT=0;}e.next=Math.min(e.next,t);}
    e.item=null;e.paseo=null;e.casa=null;e.ruta=null;e.espera=0;e.lootT=0;if(e.cura&&e.hp>25)e.cura=null;
    // si quien dispara es una persona, pasa a moverse y mirar de verdad aunque este lejos
    if(e.lejos&&!e.veh&&(by.player||by.rem)){e.lejos=false;e.meta=null;e.vel.set(0,0,0);this.empuja(g,e);}
    const q=g.br.equipos[e.team];if(q)for(const x of q.m)if(x!==e&&x.brb&&x.alive&&!x.cae&&!x.fase&&!x.see&&D2(x.pos,e.pos)<90){x.last=(x.last||V()).copy(e.last);x.lastT=t;x.avisoT=t;x.next=t;x.atacante=by;x.atacadoT=t;}},
  distRuta(a,x,z){const dx=x-a.A.x,dz=z-a.A.z,t=dx*a.dir.x+dz*a.dir.z;return Math.abs(dx*a.dir.z-dz*a.dir.x)+(t<0?-t:0);},
  // ---------- cada fotograma, por bot (solo en el ordenador que los lleva) ----------
  update(g,e,dt,live){const br=g.br;
    // la proteccion de recien levantado se gasta tambien lejos (antes solo bajaba cerca del jugador y lejos quedaba inmortal)
    // los especiales (ninja...) y los zombis no pasan por cerca(), que es donde se gasta cerca del jugador
    if(e.prot>0&&(e.lejos||e.especialBR||e.zombiBR))e.prot-=dt;
    e.ayudando=0;e.ayudaLejana=false;
    if(!e.alive){this.cuerpo(g,e,dt);return;}
    if(e.preso){this.pinta(g,e,dt,false);return;}
    if(e.fase==='avion'){e.pos.copy(br.avion.pos);if(live&&br.avion.t>=e.salto&&BR.sobreMapa(g,br.avion.pos))BR.salta(g,e);return;}
    if(e.fase==='caida'||e.fase==='para'){this.vuela(g,e);return;}
    if(!live){this.pinta(g,e,dt,false);return;}
    if(e.veh){
      e.veh.colocaOcupante(e);
      if(e.asi>0&&!e.veh.conductor&&Math.abs(e.veh.v)<1){
        BR.desmonta(g,e);e.cocheT=g.t;e.ruta=null;
      }
    }
    if(especial(g,e,dt,this))return;
    if(e.zombiBR&&!e.cae&&!e.veh){
      let objetivo=null,d=Infinity;
      for(const q of g.ents)if(q.alive&&!q.fase&&!q.zombiBR&&q.team!==e.team){
        const r=D2(q.pos,e.pos);if(r<d){objetivo=q;d=r;}
      }
      if(objetivo){
        const x=objetivo.pos.x-e.pos.x,z=objetivo.pos.z-e.pos.z;
        this.mueve(g,e,dt,x/(d||1),z/(d||1),6,Math.atan2(-x,-z),0,true);
        if(e.pos.distanceTo(objetivo.pos)<1.8&&g.t>(e.muerde||0)){g.damage(objetivo,18,e,false,e.pos,{name:'Mordisco'});e.muerde=g.t+1;}
        this.pinta(g,e,dt,true);return;
      }
    }
    if(e.taxista&&e.veh&&e.asi===0){
      const v=e.veh;
      if(v.ard||v.gas<=0||v.roto||(v.atascos||0)>=3){BR.desmonta(g,e);e.taxista=false;v.atascos=0;}// atascado (contra una pared o metido en el agua): sigue a pie
      else{
        let presa=null,min=Infinity;
        for(const q of g.ents){
          if(!q.alive||q.fase||q.team===e.team||q.veh||q.cae)continue;
          const d=D2(q.pos,v.pos)*((q.player||q.rem) ? .35 : 1);
          if(d<min){min=d;presa=q;}
        }
        if(presa){
          const d=D2(presa.pos,v.pos),t=Math.min(1,d/22);
          const x=presa.pos.x+presa.vel.x*t,z=presa.pos.z+presa.vel.z*t;
          const k=1+32/Math.max(1,Math.hypot(x-v.pos.x,z-v.pos.z));
          conduce(g,v,{x:v.pos.x+(x-v.pos.x)*k,z:v.pos.z+(z-v.pos.z)*k},dt);
          if(d<75&&g.t>(e.pita||0)){sfx.claxon(v.pos);e.pita=g.t+2;}
          e.ch.root.visible=g.cam.position.distanceTo(e.pos)<VISTA;
          if(e.ch.root.visible)e.ch.update(dt,{pos:e.pos,yaw:v.yaw+Math.PI,pitch:0,vel:CERO,ground:true,crouch:true});
          return;
        }
      }
    }
    // si a los 40 s en tierra sigue desarmado y ningun jugador lo tiene a menos de 60 m, da por hecho que encontro un arma
    // en algun cajon (asi no quedan bots inutiles); lo que ve un jugador de cerca sigue siendo de verdad
    if(!e.regalo&&e.sueloT!=null&&g.t-e.sueloT>40&&!(e.inv.armas[0]||e.inv.armas[1]||e.inv.pistola)&&!g.ents.some(q=>(q.player||q.rem)&&q.alive&&D2(q.pos,e.pos)<60)){e.regalo=1;this.encuentra(g,e);}
    if(e.lejos)this.lejos(g,e,dt);else this.cerca(g,e,dt);},
  // en el aire: hacia el sitio elegido
  vuela(g,e){if(e.sigue){const s=e.sigue,k=e.bi%4;e.dest={x:s.pos.x+[-7,7,0,-7][k]+s.vel.x*2,z:s.pos.z+[-7,-7,9,7][k]+s.vel.z*2};}const d=e.dest||{x:e.pos.x,z:e.pos.z},dx=d.x-e.pos.x,dz=d.z-e.pos.z,L=Math.hypot(dx,dz)||1,agl=e.pos.y-g.w.h(e.pos.x,e.pos.z);e.dir={x:dx/L,z:dz/L};
    if(e.fase==='caida'){const k=L/Math.max(30,agl);e.dive=k>.55?0:clamp(1-k*1.6,0,1);e.hv=clamp(L*.9,0,34);e.alto=r01(e.bi)*40;}
    else{e.hv=L<6?0:L>agl*2?17:11;e.vy=L>agl*2?5.5:L<30?7.5:5.5;}},
  aterriza(g,e){e.sueloT=g.t;e.fase=null;e.ruta=null;e.meta=null;e.lootT=0;e.vel.set(0,0,0);e.ground=true;this.empuja(g,e);},
  // si ha quedado dentro de una pared, se busca el hueco libre mas cercano
  empuja(g,e){const W=g.w,p=e.pos;if(W.free(p.x,p.y+.05,p.z,e.r,1.7))return;for(let r=.6;r<8;r+=.6)for(let i=0;i<10;i++){const a=i*.628,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,y=W.suelo(x,p.y+1.2,z);if(Math.abs(y-p.y)<1.3&&W.free(x,y+.05,z,e.r,1.7)){p.set(x,y+.02,z);return;}}
    p.y=W.h(p.x,p.z)+.02;},
  // ---------- global: quien esta cerca, peleas lejanas, levantar a los suyos lejos de la vista ----------
  paso(g,dt){if(g.net&&!net.host)return;const br=g.br;this.paseT=(this.paseT||0)-dt;if(this.paseT>0)return;this.paseT=.5;
    const H=g.ents.filter(x=>(x.player||x.rem)&&(x.alive||x===g.p)),P=H.map(x=>x.alive?x.pos:g.cam.position);
    this.destello(g,H);this.francotiradores(g);this.sexto(g,H);
    for(const e of g.ents){if(!e.brb||!e.alive||e.fase)continue;let d=1e9;for(const p of P)d=Math.min(d,D2(e.pos,p));const antes=e.lejos;e.lejos=d>(e.lejos?CERCA:LEJOS)&&!(g.t-(e.atacadoT??-99)<20&&(e.atacante?.player||e.atacante?.rem));
      if(antes&&!e.lejos){this.empuja(g,e);e.ruta=null;e.meta=null;e.vel.set(0,0,0);}}
    // peleas entre bots lejanos: rejilla de 60 m
    this.duelos=(this.duelos||0)+1;if(this.duelos%2)return;this.acuden(g);const M=new Map(),k=(x,z)=>(Math.floor(x/60)+200)*1000+Math.floor(z/60)+200;
    for(const e of g.ents)if(e.brb&&e.alive&&!e.fase&&e.lejos){const c=k(e.pos.x,e.pos.z);if(!M.has(c))M.set(c,[]);M.get(c).push(e);}
    for(const e of g.ents){if(!e.brb||!e.alive||e.fase||!e.lejos||e.cae)continue;let b=null,bd=55;const cx=Math.floor(e.pos.x/60),cz=Math.floor(e.pos.z/60);
      for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=M.get((cx+i+200)*1000+cz+j+200);if(L)for(const o of L){if(o===e||!o.alive||!g.enemies(e,o))continue;const d=D2(e.pos,o.pos);if(d<bd&&(!o.cae||d<20)){bd=d;b=o;}}}
      if(!b||Math.random()<.39)continue;
      if(!g.w.los(e.eyeV.copy(e.pos).setY(e.pos.y+1.4),v0.copy(b.pos).setY(b.pos.y+(b.cae?.35:1.2))))continue;
      const a=this.mejor(e,bd),st=a?stats(a.id,a.cfg,false):null;
      // lejos y sin balas: da por hecho que rebusca y encuentra una caja de su calibre de vez en cuando (si no, al final se quedaban
      // todos sin balas, sin poder pelear y la partida no acababa)
      if(a&&st&&a.n<=0&&!hay(e.inv,CALIBRE[a.id])&&CALIBRE[a.id]&&g.t-(e.rebusca??-99)>20){e.rebusca=g.t;const c=CALIBRE[a.id];e.inv.b[c]=(e.inv.b[c]||0)+MUN[c].caja;}
      if(!a||!st||a.n<=0&&!this.recarga(e,a,true)){if(bd<2.5&&Math.random()<.3){e.pelea=g.t;g.damage(b,15,e,false,e.pos.clone(),{name:'Cuchillo'});}continue;}
      e.pelea=g.t;b.pelea=g.t;e.loud=g.t;e.meta={x:b.pos.x,z:b.pos.z};
      const balas=Math.min(a.n,Math.ceil(st.rof/60*1*(st.auto?.5:.8)));a.n-=balas;const acierto=clamp(.2-bd/(alcance(a)*3),.025,.22)/e.skill*(b.cae?1.6:1)*(st.pel?st.pel*.4:1);
      const q=danoClasico(st,bd)*balas*acierto*rand(.6,1.3)*DUELO;if(q>.5)g.damage(b,q,e,Math.random()<.12,e.pos.clone(),{name:WEAPONS[a.id].name,id:a.id,snd:WEAPONS[a.id].snd});}},
  // ---------- lejos de todos: moverse sin fisica ----------
  lejos(g,e,dt){const br=g.br,W=g.w;e.pinT=(e.pinT||0)-dt;

    if(e.veh){if(e.asi===0){const m=this.destino(g,e);conduce(g,e.veh,m,dt);if(D2(e.veh.pos,m)<60||e.veh.gas<=0||e.veh.roto||e.veh.ard>0||(e.veh.atascos||0)>=2){e.veh.atascos=0;BR.desmonta(g,e);}}this.pinta(g,e,dt,false);return;}
    if(e.cae){this.revivirLejos(g,e,dt);e.vel.set(0,0,0);this.pinta(g,e,dt,false);return;}
    if(this.curaLejos(g,e,dt)){e.vel.set(0,0,0);this.pinta(g,e,dt,false);return;}
    if(e.espera>g.t){e.vel.set(0,0,0);this.pinta(g,e,dt,false);return;}
    if(!e.meta||(e.metaT||0)<g.t)this.decide(g,e);
    const m=e.meta;if(m){const dx=m.x-e.pos.x,dz=m.z-e.pos.z,d=Math.hypot(dx,dz);if(d<2.5){this.llega(g,e);}else{const sp=(e.corre?5.6:4.6)*(e.nada?.55:1);e.vel.set(dx/d*sp,0,dz/d*sp);e.pos.x+=e.vel.x*dt;e.pos.z+=e.vel.z*dt;e.yaw=Math.atan2(-dx,-dz);}}
    const h=W.h(e.pos.x,e.pos.z);e.nada=h<AGUA-1.25;e.pos.y=Math.max(h,AGUA-1.25);e.ground=true;
    this.pinta(g,e,dt,false);},
  // a donde ir ahora: la zona, el lider, una casa, un paseo
  decide(g,e){const br=g.br,z=br.zona,W=g.w;e.metaT=g.t+rand(20,40);e.corre=false;e.casa=null;
    const zm=this.zonaDe(g,e);if(zm){e.meta=zm;e.corre=true;e.metaT=g.t+12;return;}
    if(e.acude&&g.t<e.acude.hasta&&D2(e.acude,e.pos)>6){e.meta={x:e.acude.x,z:e.acude.z};e.corre=true;e.metaT=g.t+12;return;}e.acude=null;
    const L=this.lider(g,e),armado=!!(e.inv.armas[0]||e.inv.armas[1]||e.inv.pistola);if(L&&L!==e&&D2(L.pos,e.pos)>(armado?45:150)){e.meta={x:L.pos.x+rand(-8,8),z:L.pos.z+rand(-8,8)};e.corre=true;e.metaT=g.t+6;return;}
    // casa sin visitar cerca (si le falta algo)
    if(this.falta(e)>0){const b=this.casa(g,e,L&&L!==e&&armado?L.pos:e.pos);if(b){e.casa=b;e.meta={x:b.puerta[0],z:b.puerta[2]};return;}}
    // paseo hacia el centro de la zona
    const c=z?.meta()||{x:0,z:0,r:1500};const a=rand(6.28),d=Math.sqrt(Math.random())*c.r*.6;e.meta={x:c.x+Math.cos(a)*d,z:c.z+Math.sin(a)*d};},
  llega(g,e){const b=e.casa;e.meta=null;if(b){e.visto.add(b.id);e.espera=g.t+rand(6,16);// se lleva lo que le sirva de esa casa
      // en dos pasadas: la municion solo le vale si ya lleva el arma (antes se quedaba con armas vacias)
      for(let k=0;k<2;k++){const L=g.br.suelo.cerca(b.x,b.z,RADIO[b.tipo]||14,()=>true).map(o=>[valor(e,o),o]).filter(q=>q[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,6);for(const[,o]of L)if(valor(e,o)>0){BR.coge(g,e,o);}this.arma(g,e);}e.casa=null;}
    else e.espera=g.t+rand(1,6);},
  casa(g,e,c){let best=null,bd=1e9;const E=g.w.edificios;for(let i=0;i<40;i++){const b=E[Math.random()*E.length|0];if(e.visto.has(b.id))continue;const d=D2(b,c);if(d<bd&&d<900&&g.br.zona.dentro(b.x,b.z,-50)){bd=d;best=b;}}
    // la mas cercana de verdad entre las de alrededor
    const lim=best?160:700;for(const b of E){if(Math.abs(b.x-c.x)>lim||Math.abs(b.z-c.z)>lim||e.visto.has(b.id))continue;const d=D2(b,c);if(d<bd){bd=d;best=b;}}return best;},
  encuentra(g,e){const L=Object.entries(SUELO).filter(([id])=>id!=='bengala'&&CALIBRE[id]);let t=L.reduce((a,b)=>a+b[1],0)*Math.random(),id=L[0][0];for(const[k,w]of L){t-=w;if(t<=0){id=k;break;}}
    const c=CALIBRE[id],pon=o=>g.br.suelo.pon({id:'r'+(++REG),x:e.pos.x,y:e.pos.y,z:e.pos.z,n:1,...o});BR.coge(g,e,pon({k:'arma',a:armaNueva(id,0)}));if(c)BR.coge(g,e,pon({k:'mun',m:c,n:MUN[c].caja*2}));this.arma(g,e);},
  flanquea(g,e,q){const A=e.atacante;if(!A||!(A.player||A.rem)||!A.alive||g.t-(e.atacadoT??-99)>15)return null;const d=D2(e.pos,e.last);
    // el que lleva cerrojo pelea desde lejos; los demas siguen rodeando hasta estar a tiro de verdad
    if(d<35||e.see&&(WEAPONS[this.mano(e)?.id]?.cls==='precisión'&&d<alcance(this.mano(e))*.9||d<110)){e.flanco=null;return null;}
    const vivos=q.m.filter(x=>x.brb&&x.alive&&!x.cae&&!x.fase),i=vivos.indexOf(e);if(vivos.length<2||i<0)return null;
    // el primero cubre: se queda donde esta, agachado y mirando al tirador
    if(i===0){if(d>alcance(this.mano(e))*1.1)return null;e.crouch=true;return {...e.pos,sp:0};}
    if(!e.flanco||g.t>e.flanco.hasta||e.flanco.de!==A){const ux=(e.pos.x-e.last.x)/d,uz=(e.pos.z-e.last.z)/d,a=(i%2?1:-1)*1.15,c=Math.cos(a),s=Math.sin(a),r=clamp(d*.45,30,70);
      const x=e.last.x+(ux*c-uz*s)*r,z=e.last.z+(ux*s+uz*c)*r;if(!g.br.zona.dentro(x,z,0)||g.w.h(x,z)<AGUA+.5){e.flanco=null;return null;}
      e.flanco={x,y:e.pos.y,z,hasta:g.t+40,de:A};}
    if(D2(e.pos,e.flanco)<10){e.flanco.hasta=0;return null;}
    return this.ve(g,e,e.flanco,5.6);},
  // falta: cuanto le falta para ir equipado
  falta(e){const inv=e.inv;return(inv.armas[0]?0:3)+(inv.armas[1]?0:1)+(inv.chaleco?0:2)+(inv.casco?0:1)+(hay(inv,'venda')+hay(inv,'botiquin')*2>4?0:1)+(inv.mochila?0:1);},
  lider(g,e){if(g.br.gue)return null;const q=g.br.equipos[e.team];if(!q)return null;return q.m.find(x=>x.alive&&!x.cae&&!x.fase)||null;},
  // tiene que ir a la zona?
  zonaDe(g,e){if(g.br.gue)return Guerra.meta(g,e);const z=g.br.zona;if(!z||z.modo==='antes'||z.modo==='fin'&&z.dentro(e.pos.x,e.pos.z,20))return null;const m=z.meta(),d=D2(e.pos,m),q=g.br.equipos[e.team];
    const falta=d-m.r*.8;if(falta<=0)return null;
    // va con tiempo: sale cuando lo que tarda andando se acerca a lo que queda para que cierre
    const queda=z.modo==='espera'?z.t+FASES[z.fase][1]*z.k:z.modo==='cierre'?z.t:0,tarda=falta/4.8;
    if(z.dentro(e.pos.x,e.pos.z,10)&&tarda<queda*(.45+e.agr*.25)-15)return null;
    if(!q.zp||q.zpF!==z.fase){const a=rand(6.28),r=Math.sqrt(Math.random())*m.r*.55;q.zp={x:m.x+Math.cos(a)*r,z:m.z+Math.sin(a)*r};q.zpF=z.fase;}return{x:q.zp.x+(e.bi%3-1)*6,z:q.zp.z+((e.bi>>2)%3-1)*6};},
  destino(g,e){return this.zonaDe(g,e)||e.meta||{x:e.pos.x,z:e.pos.z};},
  curaLejos(g,e,dt){if(e.cura){e.cura.t+=dt;if(e.cura.t>=e.cura.dur){const k=e.cura.k;e.cura=null;BR.aplica(g,e,k);}return true;}
    if(g.t-(e.pelea||-99)<5||g.t-e.lastHit<4)return false;
    if(e.hp<75){const k=e.hp<40&&hay(e.inv,'botiquin')?'botiquin':hay(e.inv,'venda')&&e.hp<75?'venda':hay(e.inv,'kit')&&e.hp<35?'kit':null;if(k&&BR.cura(g,e,k))return true;}
    if(e.inv.imp<40){const k=['bebida','analgesico'].find(x=>hay(e.inv,x));if(k&&BR.cura(g,e,k))return true;}return false;},
  revivirLejos(g,e,dt){const q=g.br.equipos[e.team];const s=q?.m.find(x=>x!==e&&x.alive&&!x.cae&&!x.fase&&D2(x.pos,e.pos)<60);if(!s||g.t-(s.pelea||-99)<4){e.reviveT=0;return;}e.reviveT=(e.reviveT||0)+dt;e.ayudaLejana=e.reviveT>D2(s.pos,e.pos)/5;if(e.reviveT>REANIMA+D2(s.pos,e.pos)/5){e.reviveT=0;s.pos.set(e.pos.x+1,e.pos.y,e.pos.z);BR.levanta(g,e,s);}},
  // ---------- cerca de alguien de verdad: como un jugador ----------
  cerca(g,e,dt){const W=g.w,D=dif(),br=g.br;if(e.prot>0)e.prot-=dt;const eye=e.eyeV.set(e.pos.x,e.pos.y+(e.cae?.5:e.h-.18)*(e.escalaBR||1),e.pos.z);
    if(e.veh){this.enCoche(g,e,dt);return;}
    if(g.t>=e.next){e.next=g.t+rand(.18,.32)*(D.ojo||1);this.mira(g,e,eye);}
    const T=e.target;let see=T&&T.alive&&e.see,mx=0,mz=0,spd=0,wantY=e.yaw,wantP=0;e.crouch=false;
    let a=this.mano(e);
    // sin arma (o sin balas) solo pelea cuerpo a cuerpo: lo primero es encontrar una, salvo que tenga al rival encima
    const sinB=!a||(!a.n&&!hay(e.inv,CALIBRE[a.id]));if(see&&sinB){if(this.aCuchillo(g,e,T))a=null;else see=false;}
    // derribado: se arrastra hacia los suyos
    if(e.cae){e.refugio=null;e.rescateId=null;const q=br.equipos[e.team],s=q?.m.filter(x=>x!==e&&x.alive&&!x.cae).sort((a,b)=>D2(a.pos,e.pos)-D2(b.pos,e.pos))[0];if(s&&D2(s.pos,e.pos)>2){const dx=s.pos.x-e.pos.x,dz=s.pos.z-e.pos.z,d=Math.hypot(dx,dz);mx=dx/d;mz=dz/d;spd=1.1;wantY=Math.atan2(-dx,-dz);}else if(see){const dx=e.pos.x-T.pos.x,dz=e.pos.z-T.pos.z,d=Math.hypot(dx,dz);mx=dx/d;mz=dz/d;spd=1.1;wantY=Math.atan2(dx,dz);}
      e.cura=null;this.mueve(g,e,dt,mx,mz,spd,wantY,0);return;}
    // curandose
    if(e.cura){e.cura.t+=dt;if(see&&e.cura.t<e.cura.dur*.7&&e.hp>25)e.cura=null;else{if(e.cura&&e.cura.t>=e.cura.dur){const k=e.cura.k;e.cura=null;BR.aplica(g,e,k);}e.crouch=true;this.mueve(g,e,dt,0,0,0,wantY,0);return;}}
    const fuera=br.zona.modo!=='antes'&&!br.zona.dentro(e.pos.x,e.pos.z);
    const salida=fuera&&this.zonaDe(g,e);
    let plan;
    if(salida){
      if(!e.escapando){e.ruta=null;e.refugio=null;}
      if(!see)this.cogeCoche(g,e,salida);
      plan=this.ve(g,e,salida,5.6);
    }else plan=see&&!a?null:(e.hp>=40&&this.flanquea(g,e,br.equipos[e.team]))||maniobra(g,e,see,a,alcance(a));
    e.escapando=!!salida;
    if(plan||see){e.reviveT=0;e.rescateId=null;}
    if(see){e.seenT+=dt;e.ultimaVez=g.t;const dx=T.pos.x-e.pos.x,dz=T.pos.z-e.pos.z,d=Math.max(.01,Math.hypot(dx,dz));e.nz+=dt;
      const er=D.err*.89*e.skill*(1+2.2*Math.exp(-e.seenT*(D.fija||1.6))+(T.vel?Math.hypot(T.vel.x,T.vel.z)*.07*(D.mov??1):0))*(d>60?(D.lejos??1.3):1);const ty=T.pos.y+(T.cae?.35:T.h*(e.aimH?.9:.62))*(T.escalaBR||1);const nx=Math.sin(e.nz*2.3)+Math.sin(e.nz*5.1+2)*.6,ny=Math.sin(e.nz*2.9+1)+Math.sin(e.nz*4.3)*.5;
      wantY=Math.atan2(-dx,-dz)+nx*er*.75;wantP=Math.atan2(ty-eye.y,d)+ny*er*.55;
      if(g.t>e.stT){e.stT=g.t+rand(.45,1.3);const lado=d>12&&d<95&&e.hp>55&&!e.reload?flanco(e,br.equipos[e.team].m):0;
        e.std=lateral(g.w,e,dx/d,dz/d,lado||pick([-1,1]));e.cr=!lado&&Math.random()<.22&&d>14;
        if(lado)e.stT=g.t+rand(1.6,2.4);}
      const id=a?Math.min(alcance(a)*.45,WEAPONS[a.id].cls==='precisión'?120:WEAPONS[a.id].cls==='escopetas'?6:48-30*e.agr):1.2,fwd=a&&(e.reload||!a.n||e.hp<35)?-.7:d>id*1.4?1:d<id*.5?-.6:0;const nX=dx/d,nZ=dz/d;mx=nX*fwd-nZ*e.std;mz=nZ*fwd+nX*e.std;const l=Math.hypot(mx,mz);if(l>.1){mx/=l;mz/=l;spd=e.cr?0:a?4.2:5.6;}
      e.crouch=e.cr&&e.seenT>.3&&!!a;
      // dispara
      e.cool-=dt;const dy=angDiff(wantY,e.yaw);
      if(!a){if(d<1.8&&e.cool<=0&&Math.abs(T.pos.y-e.pos.y)<1.6){e.cool=.8;e.ch.kick=1;sfx.patada(e.pos);g.damage(T,35,e,false,e.pos.clone(),{name:'Cuchillo'});}}
      else if(!e.reload&&e.seenT>D.react*(agresor(e,T,g.t)?.53:.88)*e.skill&&Math.abs(dy)<.12&&e.cool<=0&&a.n>0&&!(T.prot>0)&&d<alcance(a)*(agresor(e,T,g.t)?1.25:1)){const st=e.st;if(e.burst<=0)e.burst=st.auto?(d<10?12:d<30?rand(4,8):d<80?rand(2,4):1)|0:1;
        e.prot=0;e.burst--;a.n--;e.cool=60/(st.rof*(st.auto?1:D.rof))+(e.burst<=0?(st.auto?rand(.2,.5)+(d>80?.4:0):rand(.15,.4)):0)+(WEAPONS[a.id].cls==='precisión'?rand(.4,1):0);
        const m=g.muzW(e),ds=[],sp=st.pel?.055:(.004+.005*e.skill)*(WEAPONS[a.id].cls==='precisión'?.5:1);if(st.rocket)g.rocket(e,m,g.dirFrom(e.yaw,e.pitch,sp,V()));else for(let i=0;i<(st.pel||1);i++){const q=g.dirFrom(e.yaw,e.pitch,sp,V());ds.push(q);g.shoot(e,eye.clone(),q,st,m,i<3);}
        if(g.net&&ds.length)Co.tiro(g,eye,ds,e);sfx.shot(st.snd,m,st.sup);if(!st.sup)g.fx.flash(m,false,1);e.ch.kick=1;e.loud=g.t;}
      if(a&&a.n<=0&&!e.reload)this.recarga(e,a);
      // granada
      if(!plan&&!e.reload&&e.seenT>2&&d>10&&d<32&&(e.ng||0)<g.t&&hay(e.inv,'granada')){e.ng=g.t+rand(9,24);if(Math.random()<(dif().nade||.4)+.05&&!br.equipos[e.team].m.some(x=>x.alive&&D2(x.pos,T.pos)<9)){saca(e.inv,'granada',1);g.throwNade(e,g.lob(e,T.pos));}}
    }else{e.seenT=0;e.cool-=dt;
      if(a&&!e.reload&&a.n<e.st.mag*.5&&g.t-(e.lastT||0)>2)this.recarga(e,a);
      if(plan?.sp===0&&!e.reload&&e.hp<75)this.curaLejos(g,e,0);
      const obj=plan||this.objetivoCerca(g,e,dt);if(obj){const dx=obj.x-e.pos.x,dz=obj.z-e.pos.z,d=Math.hypot(dx,dz);if(d>.3){mx=dx/d;mz=dz/d;spd=obj.sp||4.8;}wantY=e.last&&g.t-e.lastT<(g.t-(e.atacadoT??-99)<8?7:3)?Math.atan2(-(e.last.x-e.pos.x),-(e.last.z-e.pos.z)):Math.atan2(-dx,-dz)+Math.sin(g.t*1.3+e.nz)*.3;}
      else wantY=e.yaw+Math.sin(g.t*.7+e.nz)*.01;}
    if(plan){
      const dx=plan.x-e.pos.x,dz=plan.z-e.pos.z,d=Math.hypot(dx,dz)||1;
      mx=dx/d;mz=dz/d;spd=plan.sp;e.crouch=!spd;
    }
    if(e.reload>0){e.reload-=dt/((e.st.rel||2)*1.15);if(e.reload<=0){e.reload=0;this.recarga(e,a,true);}}
    this.mueve(g,e,dt,mx,mz,spd,wantY,wantP,see);},
  // a donde va cuando no pelea: levantar, curarse, zona, lider, botin
  objetivoCerca(g,e,dt){const br=g.br,q=br.equipos[e.team],tranquilo=g.t-(e.ultimaVez||-99)>4&&g.t-e.lastHit>3;
    // levantar a un compañero
    const c=rescate(g,e,q.m);
    if(e.rescateId!==c?.ni){e.reviveT=0;e.rescateId=c?.ni;if(c)e.ruta=null;}
    if(c){const d=D2(c.pos,e.pos);if(d<1.6&&Math.abs(c.pos.y-e.pos.y)<1.6){e.ayudando=c.ni;e.reviveT=(e.reviveT||0)+dt;e.crouch=true;if(e.reviveT>=REANIMA){e.reviveT=0;BR.levanta(g,c,e);}return null;}e.reviveT=0;return this.ve(g,e,c.pos,5.8);}
    e.reviveT=0;
    // curarse
    if(tranquilo&&this.curaLejos(g,e,0))return null;
    // ir a la zona
    const z=this.zonaDe(g,e);if(z){this.cogeCoche(g,e,z);return this.ve(g,e,z,5.6);}
    // le estan disparando (a el o a los suyos): va hacia el tirador con el arma lista
    const tiroteo=g.t-(e.atacadoT??-99)<15||g.t-(e.avisoT??-99)<10;
    // si les dispara una persona desde lejos, el primero de la escuadra se queda cubriendo y los demas van por los lados
    if(tiroteo&&e.last&&e.hp>=40&&this.mejor(e,D2(e.pos,e.last))&&D2(e.pos,e.last)>6)return this.ve(g,e,e.last,4.8);
    // seguir al lider
    const L=this.lider(g,e);if(L&&L!==e&&D2(L.pos,e.pos)>30)return this.ve(g,e,L.pos,5.6);
    // tiros lejanos: se acerca con cuidado
    if(e.acude&&g.t<e.acude.hasta&&D2(e.acude,e.pos)>6)return this.ve(g,e,e.acude,5.2);e.acude=null;
    // si oyo algo, mira por ahi
    if(e.last&&g.t-e.lastT<6&&e.agr>.4&&this.mejor(e,30)&&e.hp>=48&&D2(e.pos,e.last)>5)return this.ve(g,e,e.last,4.6);
    // ha visto a una persona y va armado: la caza (cuanto mas dificil, mas tiempo la sigue) en vez de volver a rebuscar
    const T=e.target;if(T&&T.alive&&(T.player||T.rem)&&g.t-e.lastT<8+7*NIV&&e.hp>=45&&this.mejor(e,D2(e.pos,T.pos))&&D2(e.pos,e.last)>5&&D2(e.pos,e.last)<160&&br.zona.dentro(e.last.x,e.last.z,0))return this.ve(g,e,e.last,NIV>=2?5:4.6);
    // botin
    return this.botin(g,e,dt);},
  // camino hacia un punto: directo, con rodeo si se atasca
  ve(g,e,p,sp){if(e.ruta&&e.ri<e.ruta.length){const n=e.ruta[e.ri];if(D2(n,e.pos)<.7&&Math.abs(n.y-e.pos.y)<1.4)e.ri++;if(e.ri<e.ruta.length)return{...e.ruta[e.ri],sp:Math.min(sp,4.2)};e.ruta=null;}
    if(e.rodeo&&e.rodeo.t>g.t)return{x:e.pos.x+e.rodeo.x*5,z:e.pos.z+e.rodeo.z*5,sp};return{x:p.x,z:p.z,y:p.y,sp};},
  botin(g,e,dt){const br=g.br,W=g.w;
    if(e.item&&!br.suelo.todos.has(e.item.id)){e.item=null;e.ruta=null;}
    if(e.item){const o=e.item,d=D2(o,e.pos);if(d<2&&Math.abs(o.y-e.pos.y)<1.7){BR.coge(g,e,o);this.monton(g,e,o);this.arma(g,e);e.item=null;e.ruta=null;return null;}
      // atascado contra una pared o un mueble: prueba por la puerta y las escaleras y, si tampoco, lo deja
      if(d<e.itemD-.6){e.itemD=d;e.itemP=g.t;}else if(g.t-e.itemP>2.5){e.itemP=g.t;e.itemD=d;if(!e.itemR){e.itemR=1;e.ruta=this.rutaA(g,e,o,true);e.ri=0;}else{e.negro.add(o.id);e.item=null;e.ruta=null;return null;}}
      if(g.t>e.itemT){e.negro.add(o.id);e.item=null;e.ruta=null;return null;}return this.ve(g,e,o,e.sinArma?5.2:3.9);}
    if((e.lootT-=dt)>0)return e.paseo?this.ve(g,e,e.paseo,3.6):null;e.lootT=rand(.5,1.1);
    e.sinArma=!this.mejor(e,30);let b=null,bs=0;for(const o of br.suelo.cerca(e.pos.x,e.pos.z,e.sinArma?45:30,o=>Math.abs(o.y-e.pos.y)<7&&!e.negro.has(o.id))){const v=valor(e,o);if(v<=0)continue;const s=v/(4+D2(o,e.pos)+Math.abs(o.y-e.pos.y)*4);if(s>bs){bs=s;b=o;}}
    if(b){e.item=b;e.itemT=g.t+22;e.itemD=1e9;e.itemP=g.t;e.itemR=0;e.ruta=this.rutaA(g,e,b);e.ri=0;e.paseo=null;return this.ve(g,e,b,3.9);}
    // a la casa sin mirar mas cercana
    if(this.falta(e)>0){const c=this.casa(g,e,e.pos);if(c&&D2(c,e.pos)<600){e.visto.add(c.id);e.paseo={x:c.x,y:c.y,z:c.z};e.ruta=c.wp.map(w=>({x:w[0],y:w[1],z:w[2]})).filter(w=>w.y<=c.wp[1][1]+.5);e.ri=0;e.lootT=12;return this.ve(g,e,e.paseo,3.6);}}
    const z=br.zona.meta();e.paseo={x:lerp(e.pos.x,z.x,.15)+rand(-40,40),z:lerp(e.pos.z,z.z,.15)+rand(-40,40)};e.lootT=rand(8,15);return this.ve(g,e,e.paseo,3.6);},
  // al coger algo se lleva tambien lo que le sirva del mismo monton (el arma con su municion)
  monton(g,e,o){for(const q of g.br.suelo.cerca(o.x,o.z,2.5,q=>Math.abs(q.y-o.y)<1))if(valor(e,q)>0)BR.coge(g,e,q);},
  // sin arma: va a por el rival a cuchillo si lo tiene cerca y no hay un arma mas a mano
  aCuchillo(g,e,T){const d=D2(T.pos,e.pos);if(d<9)return true;if(d>6+5*NIV||Math.abs(T.pos.y-e.pos.y)>3)return false;
    if(e.item&&e.item.k==='arma'&&D2(e.item,e.pos)<d*.8)return false;return true;},
  // por la puerta y las escaleras hasta un objeto de dentro de una casa
  rutaA(g,e,o,forzada){const W=g.w;v0.set(e.pos.x,e.pos.y+1,e.pos.z);v1.set(o.x,o.y+.4,o.z);if(!forzada&&Math.abs(o.y-e.pos.y)<1&&W.los(v0,v1))return null;
    let b=null,bd=20;for(const E of W.edificios){if(Math.abs(E.x-o.x)>16||Math.abs(E.z-o.z)>16)continue;const d=D2(E,o);if(d<bd){bd=d;b=E;}}if(!b)return null;
    const P=b.wp.map(w=>({x:w[0],y:w[1],z:w[2]})),dentro=D2(e.pos,b)<D2(P[0],b)-.5;const L=dentro?[]:[P[0],P[1]];for(const w of P.slice(2))if(w.y<=o.y+.6&&w.y>=Math.min(e.pos.y,o.y)-.6)L.push(w);return L;},
  // mover con fisica, girar y pintar
  mueve(g,e,dt,mx,mz,spd,wantY,wantP,see){const W=g.w,D=dif();
    for(const o of g.ents)if(o!==e&&o.alive&&!o.lejos&&!o.fase&&!o.veh){const dx=e.pos.x-o.pos.x,dz=e.pos.z-o.pos.z,d=dx*dx+dz*dz;if(d<.6&&d>1e-4&&Math.abs(e.pos.y-o.pos.y)<1.5){const q=Math.sqrt(d);mx+=dx/q*.9;mz+=dz/q*.9;spd=Math.max(spd,2);}}
    if(g.br.regla==='rapido')spd*=5;
    if(e.nada)spd*=.55;e.vel.x=damp(e.vel.x,mx*spd,see?14:9,dt);e.vel.z=damp(e.vel.z,mz*spd,see?14:9,dt);e.h=e.cae?.6:e.crouch?1.35:1.8;if(!e.aj)Puertas.empuja(g,e);W.move(e,dt);e.stepUp=damp(e.stepUp||0,0,12,dt);e.gy=e.pos.y;
    // atascado: salta, y si no, rodea
    if(spd>1){e.skT=(e.skT||0)+dt;if(e.skT>.8){if(e.skP&&Math.hypot(e.pos.x-e.skP.x,e.pos.z-e.skP.z)<.4){e.sk=(e.sk||0)+1;if(e.ground&&!e.cae){e.vel.y=6.4;e.ground=false;}if(e.sk>1){const a=Math.atan2(mz,mx)+(Math.random()<.5?1.6:-1.6);e.rodeo={x:Math.cos(a),z:Math.sin(a),t:g.t+rand(.8,1.6)};e.sk=0;if(e.ruta)e.ri++;}}else e.sk=0;e.skP=(e.skP||V()).copy(e.pos);e.skT=0;}}
    const tn=D.turn*(see?1:.8),dy=angDiff(wantY,e.yaw);e.yaw+=clamp(dy*(1-Math.exp(-tn*dt*1.5)),-tn*dt,tn*dt);e.pitch=damp(e.pitch,wantP,tn*1.4,dt);
    const hs=Math.hypot(e.vel.x,e.vel.z);e.sd=(e.sd||0)+hs*dt;if(e.sd>2.2&&e.ground&&!e.cae){e.sd=0;const d=g.cam.position.distanceTo(e.pos);if(d<24)sfx.step(e.pos,g.enemies(e,g.p)?.6:.22,false);}
    this.pinta(g,e,dt,see);},
  // ve a alguien?
  // con tormenta (breventos.js) se ve menos
  mira(g,e,eye){const a=this.mano(e),R=Math.max(60,alcance(a)*1.15)*(g.br.ev?.vistaK??1);let best=null,bs=1e9;
    for(const o of g.ents){if(!o.alive||o.fase||!g.enemies(e,o)||o.prot>.2)continue;const dx=o.pos.x-e.pos.x,dz=o.pos.z-e.pos.z,d=Math.hypot(dx,dz),atk=o===e.atacante&&g.t-(e.atacadoT??-99)<8;if(d>(atk?Math.max(R,VISTA):R))continue;const ang=Math.abs(angDiff(Math.atan2(-dx,-dz),e.yaw)),known=e.target===o&&e.see;
      if(ang>(known?2.6:(dif().vista||1.15))&&d>4&&!(atk&&g.t-e.atacadoT<2.5||e.alert&&g.t-e.alert<1.5&&e.target===o))continue;
      // de lejos se ve peor a quien va agachado o tumbado entre la hierba
      if(!known&&!atk&&d>80&&(o.crouch||o.cae)&&Math.random()<.6)continue;
      // disfrazado de arbusto y quieto (brlocuras.js): solo se le ve muy de cerca
      if(o.arbusto&&g.br.t-o.arbusto<.3&&d>4)continue;
      const ty=o.pos.y+(o.cae?.35:o.h*.66);if(!g.w.los(eye,v0.set(o.pos.x,ty,o.pos.z))&&!g.w.los(eye,v0.setY(o.pos.y+(o.cae?.4:o.h-.12))))continue;
      const s=amenaza(o,e,g.t,d,ang,known)*(o.player||o.rem?HUMANO:1);if(s<bs){bs=s;best=o;}}
    if(best){if(e.target!==best){e.refugio=null;e.ruta=null;e.seenT=0;e.aimH=Math.random()<[.05,.12,.22,.36,.46,.56][Math.round(NIV)];}e.target=best;e.see=true;e.last=(e.last||V()).copy(best.pos);e.lastT=g.t;this.elige(g,e,D2(best.pos,e.pos));
      // avisa a su escuadra
      const q=g.br.equipos[e.team];if(q)for(const x of q.m)if(x!==e&&x.brb&&x.alive&&!x.see&&D2(x.pos,e.pos)<60){x.last=(x.last||V()).copy(best.pos);x.lastT=g.t;}return;}
    e.see=false;
    // oye disparos
    if(!e.last||g.t-e.lastT>3)for(const o of g.ents)if(o.alive&&g.enemies(e,o)&&g.t-(o.loud??-9)<.5){const d=D2(o.pos,e.pos);if(d<(o.st?.sup?25:110)&&(o.player||o.rem||Math.random()<.5)){e.last=o.pos.clone();
      const error=d*.12;e.last.x+=rand(-error,error);e.last.z+=rand(-error,error);e.lastT=g.t;e.ruta=null;break;}}},
  // el arma en la mano
  mano(e){const inv=e.inv,i=e.manoI;const a=i===6?inv.pistola:i!=null?inv.armas[i]:null;return a||null;},
  // cambia al arma que mejor va a esa distancia
  elige(g,e,d){const inv=e.inv,L=[[0,inv.armas[0]],[1,inv.armas[1]],[6,inv.pistola]].filter(q=>q[1]&&(q[1].n>0||hay(inv,CALIBRE[q[1].id])));if(!L.length)return;
    const s=a=>{const c=WEAPONS[a.id].cls;return(d>90?(c==='precisión'?5:c==='asalto'||c==='ligeras'?4:1):d<15?(c==='escopetas'?5:c==='subfusiles'?4.5:c==='precisión'?1:3):(c==='asalto'||c==='ligeras'?5:c==='subfusiles'?4:c==='precisión'?3:2))+(a.n>0?6:0);};
    L.sort((a,b)=>s(b[1])-s(a[1]));if(L[0][0]!==e.manoI){e.reload=0;e.burst=0;e.manoI=L[0][0];this.viste(e);e.cool=Math.max(e.cool,.55);}},
  // el mejor arma que tiene (despues de coger algo)
  arma(g,e){const inv=e.inv;if(e.manoI==null||!this.mano(e)){const i=inv.armas[0]?0:inv.armas[1]?1:inv.pistola?6:null;e.manoI=i;}this.viste(e);
    for(const a of[...inv.armas,inv.pistola])if(a&&a.n<=0)this.recarga(e,a,true);},
  viste(e){const a=this.mano(e),id=a?a.id:'cuchillo';if(e.wid===id&&e.wcf===a?.cfg)return;e.wid=id;e.wcf=a?.cfg;e.st=stats(id,a?.cfg||{},false);e.ch.setGun(makeWeapon(id,a?.cfg||{},true));},
  mejor(e,d){let b=null,bs=-1;for(const a of[...e.inv.armas,e.inv.pistola]){if(!a)continue;const s=(a.n>0||hay(e.inv,CALIBRE[a.id])?1:0)*(notaDe(e,a.id)+(d<20&&WEAPONS[a.id].cls==='escopetas'?3:0)+(d>100&&WEAPONS[a.id].cls==='precisión'?3:0));if(s>bs){bs=s;b=a;}}return bs>0?b:null;},
  // recarga: ya (de golpe) o empezando la animacion
  recarga(e,a,ya){if(!a)return false;const cal=CALIBRE[a.id],st=stats(a.id,a.cfg,false);if(!cal||a.n>=st.mag||!hay(e.inv,cal))return false;if(!ya){e.reload=1;return true;}a.n+=saca(e.inv,cal,st.mag-a.n);return true;},
  // ---------- coches ----------
  cogeCoche(g,e,z){if(g.br.gue||e.veh||D2(z,e.pos)<450||g.t-(e.cocheT||-99)<6)return;e.cocheT=g.t;const L=this.lider(g,e);
    // los pasajeros suben al coche del lider
    if(L&&L!==e&&L.veh&&!(L.veh.ard>0)&&D2(L.veh.pos,e.pos)<6){BR.monta(g,e,L.veh);return;}
    for(const v of g.br.veh){if(v.roto||v.ard>0||v.gas<5||v.T.agua||v.T.aire||v.T.tanque||v.T.excava||v.asientos[0])continue;if(D2(v.pos,e.pos)<5){BR.monta(g,e,v,0);return;}}
    if(!e.ruta){let b=null,bd=55;for(const v of g.br.veh){if(v.roto||v.ard>0||v.gas<5||v.T.agua||v.T.aire||v.T.tanque||v.T.excava||v.asientos[0])continue;const d=D2(v.pos,e.pos);if(d<bd){bd=d;b=v;}}if(b){e.ruta=[{x:b.pos.x,y:b.pos.y,z:b.pos.z}];e.ri=0;}}},
  enCoche(g,e,dt){const v=e.veh;
    if(e.asi===0){const m=this.destino(g,e),d=conduce(g,v,m,dt);
      // espera a los suyos un momento antes de arrancar
      const q=g.br.equipos[e.team],faltan=q?.m.some(x=>x!==e&&x.brb&&x.alive&&!x.cae&&!x.veh&&D2(x.pos,v.pos)<25&&v.libre()>=0);if(faltan&&(e.esperaCoche=(e.esperaCoche||0)+dt)<5){v.in.th=0;v.in.freno=true;for(const x of q.m)if(x!==e&&x.brb&&!x.veh&&D2(x.pos,v.pos)<6)BR.monta(g,x,v);}
      // atascado dos veces seguidas (marcha atrás y vuelta a chocar): se baja y sigue a pie. Antes miraba v.atasco>3.5, que conduce() nunca deja pasar de 3
      if(d<70||v.gas<=0||v.ard>0||v.roto||(v.atascos||0)>=2||e.see&&D2(e.target.pos,v.pos)<40){for(const x of[...v.asientos])if(x&&x.brb)BR.desmonta(g,x);v.atascos=0;e.esperaCoche=0;e.cocheT=g.t;}}
    else if(!v.conductor&&Math.abs(v.v)<1||v.ard>0){BR.desmonta(g,e);}// pasajero: se baja si el coche para sin conductor o empieza a arder
    if(e.veh){v.colocaOcupante(e);if(e.ch.root.visible)e.ch.update(dt,{pos:e.pos,yaw:v.yaw+Math.PI,pitch:0,vel:CERO,ground:true,crouch:true});}},
  // ---------- pintar ----------
  pinta(g,e,dt,see){const c=g.cam.position,d=c.distanceTo(e.pos),vis=d<VISTA&&!e.fase;const ch=e.ch;ch.root.visible=vis&&!(e.ojos&&!g.p.alive);if(!vis)return;// ojos: lo estas viendo en primera persona
    e.lod=(e.lod||0)+dt;e.fr=(e.fr||0)+1;const cada=d<40?1:d<120?2:d<260?4:8;if(e.fr%cada&&!e.cae)return;
    const hs=Math.hypot(e.vel.x,e.vel.z);ch.update(e.lod,{pos:v1.copy(e.pos).setY(e.pos.y-(e.stepUp||0)),yaw:e.yaw,pitch:e.pitch,vel:e.vel,ground:e.ground!==false,crouch:e.crouch,reload:e.reload?1-e.reload:0,sprint:!see&&hs>5.2,rastra:!!e.cae});e.lod=0;},
  cuerpo(g,e,dt){const vis=g.cam.position.distanceTo(e.pos)<VISTA;e.ch.root.visible=vis&&!e.fuera2&&!(e.ojos&&!g.p.alive);if(!vis||e.quieto2>2)return;e.quieto2=(e.quieto2||0)+dt;e.ch.update(dt,{pos:e.pos,yaw:e.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||1});}
};
const FASE_T=z=>z.T||60;
function r01(i){const x=Math.sin(i*12.9898)*43758.5453;return x-Math.floor(x);}
