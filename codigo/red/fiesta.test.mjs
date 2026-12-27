import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';

globalThis.location={protocol:'file:'};
const {F,ESCALA,UNA,esFiesta}=await import('../src/fiesta.js');
const {WEAPONS,stats}=await import('../src/weapons.js');
const {PERFILES,REPARTO,armaDe,ideal}=await import('../src/perfiles.js');
await import('../src/astral.js');
const {TIPOS}=await import('../src/modos.js');

const persona=(name,extra={})=>({name,alive:true,pos:new Vector3(),vel:new Vector3(),k:0,d:0,hp:100,max:100,tac:{humo:1,ciega:1},am:[],...extra});
function partida(mode,n=4){
  const p=persona('Tú',{player:true}),bots=Array.from({length:n-1},(_,i)=>persona('Bot'+i,{wid:'ak47'}));
  const avisos=[];
  const g={mode,net:false,val:false,t:0,state:'play',p,ents:[p,...bots],avisos,
    ui:{toast:t=>avisos.push(t),banda:t=>avisos.push(t),ammo(){}},
    enemies(a,b){return a!==b&&(a.team<0||a.team!==b.team);},
    eq(){return this.fi.eq;},
    ammo(){p.am=this.eq().map(id=>({n:stats(id,{},false).mag}));F.municion(this);},
    equip(){p.st=stats(p.slot===2?'cuchillo':this.eq()[p.slot],{},false);},
    finish(){this.state='end';}};
  F.start(g);
  for(const e of g.ents)F.nace(g,e);
  return {g,p,bots};
}
const mata=(g,e,by,s={name:'Fusil',id:'ak47'})=>{e.alive=false;F.muere(g,e,by,s);if(by&&by!==e)by.k++;};

test('los tres modos aparecen en Partida y solo usan armas que existen',()=>{
  for(const m of ['escalada','infeccion','unabala']){assert.ok(TIPOS[m]?.n,m);assert.ok(esFiesta(m));}
  assert.equal(esFiesta('ffa'),false);
  for(const id of ESCALA)assert.ok(id==='cuchillo'||WEAPONS[id],id);
  assert.equal(ESCALA.at(-1),'cuchillo');
  assert.equal(new Set(ESCALA).size,ESCALA.length);
  assert.ok(WEAPONS[UNA.arma]);
});

test('escalada: cada baja sube un arma, el cuchillo te baja uno y gana la baja con la última',()=>{
  const {g,p,bots:[a,b]}=partida('escalada');
  assert.equal(g.fi.eq[0],ESCALA[0]);
  mata(g,a,p);
  assert.equal(p.nivel,1);
  assert.equal(g.fi.eq[0],ESCALA[1]);
  assert.equal(p.slot,0);
  // a cuchillo se baja un nivel
  mata(g,p,b,{name:'Cuchillo'});
  assert.equal(p.nivel,0);
  assert.equal(b.nivel,1);
  assert.equal(b.st.name,WEAPONS[ESCALA[1]].name);
  // nadie baja de cero
  mata(g,p,b,{name:'Cuchillo'});
  assert.equal(p.nivel,0);
  // al último nivel va a cuchillo y no puede sacar otra cosa
  p.nivel=ESCALA.length-2;p.alive=true;
  mata(g,a,p);
  assert.equal(p.slot,2);
  assert.equal(F.cambia(g,0),false);
  assert.equal(F.cambia(g,2),true);
  assert.equal(g.fi.fin,null);
  mata(g,b,p,{name:'Cuchillo'});
  assert.equal(g.fi.fin,p);
  F.update(g,1);
  assert.equal(g.state,'end');
  const rank=[...g.ents].sort(F.orden(g));
  assert.equal(rank[0],p);
  assert.equal(F.gana(g,rank),1);
});

test('infección: empieza un bot, quien cae cambia de bando y sin supervivientes se acaba',()=>{
  const {g,p,bots}=partida('infeccion');
  const alfa=bots.find(e=>e.infectado);
  assert.ok(alfa);
  assert.equal(bots.filter(e=>e.infectado).length,1);
  assert.equal(alfa.cuerpo,true);
  assert.equal(alfa.max,130);
  assert.equal(p.infectado,false);
  // los supervivientes llevan lo suyo
  assert.equal(g.fi.eq,null);
  assert.ok(g.enemies(p,alfa));
  const otros=bots.filter(e=>!e.infectado);
  assert.ok(!g.enemies(p,otros[0]));
  mata(g,otros[0],alfa,{name:'Cuchillo'});
  assert.equal(otros[0].infectado,true);
  assert.ok(g.enemies(p,otros[0]));
  // matar a un infectado no le cura
  mata(g,alfa,p);
  assert.equal(alfa.infectado,true);
  assert.equal(F.gana(g,[...g.ents].sort(F.orden(g))),1);
  for(const e of otros.slice(1))mata(g,e,alfa,{name:'Cuchillo'});
  assert.equal(g.fi.fin,null);
  mata(g,p,alfa,{name:'Cuchillo'});
  assert.equal(p.infectado,true);
  assert.equal(g.fi.fin,'infectados');
  F.nace(g,p);
  assert.equal(g.fi.eq[0],'cuchillo');
  assert.equal(p.slot,2);
  assert.equal(p.max,130);
});

test('una bala: una bala, mata de un tiro, recarga con bajas y sin vidas no vuelves',()=>{
  const {g,p,bots:[a,b,c]}=partida('unabala');
  assert.equal(p.am[0].n,1);
  assert.equal(a.ammo,1);
  assert.equal(p.nades,0);
  assert.equal(p.tac.humo,0);
  assert.ok(F.dano(g,a,10,p,{id:UNA.arma})>a.hp);
  assert.ok(F.dano(g,a,10,p,{name:'Cuchillo'})>a.hp);
  // las explosiones y lo demás pegan normal
  assert.equal(F.dano(g,a,10,p,{name:'Barril'}),10);
  p.am[0].n=0;
  mata(g,a,p,{id:UNA.arma});
  assert.equal(p.am[0].n,1);
  assert.equal(a.vidas,UNA.vidas-1);
  // el bot sin balas va a cuchillo hasta que haga una baja
  b.ammo=0;F.update(g,1);assert.equal(b.cuerpo,true);
  mata(g,c,b,{name:'Cuchillo'});
  assert.equal(b.ammo,1);
  assert.equal(b.cuerpo,false);
  for(let i=0;i<UNA.vidas-1;i++)mata(g,a,p,{id:UNA.arma});
  assert.equal(a.fuera,true);
  assert.equal(F.vuelve(g,a),false);
  assert.equal(F.vuelve(g,p),true);
  for(let i=0;i<UNA.vidas;i++)mata(g,p,b,{id:UNA.arma});
  assert.equal(p.fuera,true);
  assert.ok(g.fi.fin);
  const rank=[...g.ents].sort(F.orden(g));
  assert.ok(rank.indexOf(p)>rank.indexOf(b));
  assert.ok(rank.indexOf(p)<rank.indexOf(a));
});

test('lo de una partida fiesta no pasa a la siguiente',()=>{
  const {g,p}=partida('infeccion');
  p.infectado=true;p.fuera=true;p.nivel=5;
  g.mode='ffa';F.start(g);
  assert.equal(g.fi,null);
  assert.equal(p.infectado,false);
  assert.equal(p.fuera,false);
  assert.equal(p.nivel,0);
});

test('los perfiles de bot tienen armas válidas y se reparten con un solo cuchillero',()=>{
  for(const [k,P] of Object.entries(PERFILES)){
    assert.ok(P.n&&P.d,k);
    for(const id of P.armas||[])assert.ok(id==='cuchillo'||WEAPONS[id],k+' '+id);
  }
  assert.ok(REPARTO.every(k=>PERFILES[k]));
  assert.equal(REPARTO.filter(k=>k==='cuchillero').length,1);
  assert.equal(armaDe('soldado','m4a1'),'m4a1');
  assert.ok(PERFILES.tirador.armas.includes(armaDe('tirador','m4a1')));
  assert.equal(armaDe('cuchillero','m4a1'),'cuchillo');
  // cada uno pelea a su distancia
  const st=stats('ak47',{},false);
  assert.ok(ideal({perfil:'tirador'},st)>ideal({perfil:'soldado',wid:'ak47'},st));
  assert.ok(ideal({perfil:'asaltante'},st)<ideal({perfil:'soldado',wid:'ak47'},st));
});

const {MODOS,mapasDe,net,D}=await import('../src/duelo.js');
const {ARENAS,U}=await import('../src/duelobot.js');

test('la sala ofrece todos los modos de Partida y las arenas de duelo',()=>{
  for(const [modo,tipo] of Object.entries(TIPOS)){
    assert.equal(MODOS[modo],tipo.n);
    const map=mapasDe(modo).at(-1)[0];
    net.pon({modo,map,lim:20});
    assert.equal(net.op.modo,modo);
    assert.equal(net.op.map,map);
    if(esFiesta(modo))assert.equal(net.op.lim,0);
  }
  assert.deepEqual(mapasDe('uno').map(([,m])=>m),ARENAS);
  net.pon({modo:'uno',meta:13});
  assert.equal(net.op.meta,13);
});

function enRed(mode,ajeno){
  const {g,p,bots:[riv,...bots]}=partida(mode);
  Object.assign(g,{net:true,ajeno,riv,scores:[0,0]});
  p.ni=ajeno?2:1;
  Object.assign(riv,{rem:true,ni:3-p.ni});
  bots.forEach((b,i)=>Object.assign(b,{ni:i+3,aj:ajeno}));
  F.start(g,()=>0);
  return g;
}

test('Infección elige el mismo bot en ambos equipos y nunca infecta al invitado de inicio',()=>{
  for(const ajeno of [false,true]){
    const g=enRed('infeccion',ajeno);
    assert.equal(g.fi.alfa.ni,3);
    assert.equal(g.riv.team,0);
    F.muere(g,g.riv,g.fi.alfa,{name:'Cuchillo'});
    assert.equal(g.riv.team,1);
  }
});

test('Una bala sigue mientras el otro jugador conserve vidas',()=>{
  const g=enRed('unabala',false);
  for(let i=0;i<3;i++)F.muere(g,g.p,g.riv,{});
  assert.equal(g.fi.fin,null);
  assert.equal(F.vuelve(g,g.p),false);
  for(let i=0;i<3;i++)F.muere(g,g.riv,g.ents[2],{});
  assert.ok(g.fi.fin);
});

test('Escalada comunica al invitado quién ganó y el nivel final',()=>{
  const h=enRed('escalada',false),g=enRed('escalada',true);
  h.riv.nivel=ESCALA.length-1;
  F.muere(h,h.p,h.riv,{name:'Cuchillo'});
  let mensaje;
  const emisor=net.manda,host=net.host;
  try{
    net.manda=m=>mensaje=JSON.parse(JSON.stringify(m));
    D.fin(h);net.host=false;
    D.z(g,g.riv,mensaje);
    assert.equal(g.fi.fin,g.p);
    assert.equal(g.p.nivel,ESCALA.length);
    assert.equal(g.state,'end');
  }finally{net.manda=emisor;net.host=host;}
});

test('duelo en red alterna lados y el anfitrión decide cada ronda una sola vez',()=>{
  const h=enRed('ffa',false),g=enRed('ffa',true);
  for(const x of [h,g]){
    x.ents=[x.p,x.riv];x.def=ARENAS[0];x.w=x.def;x.nades=[];
    x.spawn=e=>e.alive=true;x.ui.weapon=()=>{};
    U.start(x,5);
  }
  assert.equal(U.nace(h,h.p).x,-U.nace(g,g.p).x);
  U.muere(h,h.riv);U.muere(h,h.p);
  assert.deepEqual(h.scores,[1,0]);
  h.enviaRonda=()=>{};
  U.update(h,2);
  assert.equal(h.uno.n,2);
  assert.equal(U.nace(h,h.p).x,U.nace(g,g.p).x);
});
