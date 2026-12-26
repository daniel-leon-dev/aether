import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

// El juego entero sin pantalla ni sonido: solo se usan los mapas, los sitios de salida y las reglas de los modos.
globalThis.location={protocol:'file:'};
const lienzo=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:lienzo,apply:()=>lienzo,set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>lienzo})};
globalThis.localStorage={getItem:()=>null,setItem(){}};
const r=await build({stdin:{contents:`import './src/astral.js';export {MAPS,ZOM} from './src/maps.js';export {World} from './src/world.js';
  export * as N from './src/nacer.js';export {O,CASA,LLEVA,SUELO,PUESTA} from './src/objetivos.js';export {mapasPara} from './src/modos.js';export {net} from './src/duelo.js';export {THREE} from './src/util.js';`,resolveDir:process.cwd()},
  bundle:true,write:false,format:'cjs',platform:'node',loader:{'.webp':'dataurl'}});
const mod={};new Function('module','require',r.outputFiles[0].text)(mod,()=>({}));
const {net,MAPS,World,N,O,CASA,LLEVA,SUELO,PUESTA,mapasPara,THREE}=mod.exports;

const mundos=new Map();
function mundo(i,mode){
  const k=i+mode;
  if(!mundos.has(k)){const w=new World({...MAPS[i],mode},1).build();w.nav();mundos.set(k,w);}
  return mundos.get(k);
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),hip=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ve=(w,a,b)=>w.los({x:a.x,y:a.y+1.6,z:a.z},{x:b.x,y:b.y+1.5,z:b.z});

test('en todos los mapas hay bases, objetivos y salidas que funcionan',()=>{
  for(const [i,m] of mapasPara('sd')){
    const w=mundo(i,'sd'),[a,b]=N.bases(w),p=N.puntos(w);
    assert.ok(hip(a,b)>30,m.id);
    // las dos zonas de la bomba quedan mas cerca de quien defiende, separadas y a la misma distancia del ataque
    for(const z of p.zonas)assert.ok(b.d[z.i]<a.d[z.i],m.id);
    assert.ok(hip(...p.zonas)>12,m.id);
    assert.ok(Math.abs(a.d[p.zonas[0].i]-a.d[p.zonas[1].i])<8,m.id);
    // el centro de Dominio es justo y cada bandera de casa esta en su lado
    const [A,B,C]=p.dominio;
    assert.ok(Math.abs(a.d[B.i]-b.d[B.i])<10,m.id);
    assert.ok(a.d[A.i]<b.d[A.i]&&b.d[C.i]<a.d[C.i],m.id);
    const F=[0,1].map(l=>N.filas(w,l,8));
    for(const f of F){assert.equal(f.length,8,m.id);for(const n of f)for(const q of f)assert.ok(n===q||hip(n,q)>.8,m.id);}
    assert.ok(F[0].every(n=>F[1].every(q=>!ve(w,n,q))),m.id+': los equipos se ven al salir');
  }
});

function partida(mode,i=1,por=2){
  const w=mundo(i,mode),avisos=[];
  w.scene=new THREE.Scene();
  const g={w,mode,def:w.def,eqs:true,t:10,time:300,scores:[0,0],state:'play',nades:[],caidos:[],keys:{},net:false,limit:0,
    cam:{position:V(0,0,0)},fx:{},p:null,enemies:(a,b)=>a!==b&&a.team!==b.team,finish(){this.state='end';},explode(){this.boom=true;},
    ui:{toast:x=>avisos.push(x),punto(){},banda:(t,s)=>avisos.push(t+': '+s),weapon(){}}};
  g.ents=Array.from({length:por*2},(_,k)=>({ni:k+1,name:'B'+k,team:k%2,alive:true,pos:V(0,0,0),yaw:0,pitch:0,gold:0,lastHit:-9,ground:true,ob:0}));
  g.p={player:true,team:9,alive:false,dt:0,pos:V(0,0,0)};
  g.spawn=(e,first)=>{const n=N.nace(g,e,first);e.pos.set(n.x,n.y,n.z);e.yaw=n.yaw;e.alive=true;};
  O.start(g);
  for(const e of g.ents)g.spawn(e,true);
  return{g,o:g.o,avisos,pasa(s){for(let t=0;t<s;t+=.05){g.t+=.05;O.update(g,.05);}}};
}

test('al salir nadie comparte sitio, aunque cada ordenador se ponga primero en su lista',()=>{
  const a=partida('sd',1,4).g,b=partida('sd',1,4).g;
  [b.ents[0],b.ents[2]]=[b.ents[2],b.ents[0]];for(const e of b.ents)b.spawn(e,true);
  const sitio=(g,n)=>g.ents.find(e=>e.ni===n).pos;
  assert.ok(hip(sitio(a,1),sitio(b,3))>.8);
  for(const e of a.ents)assert.ok(hip(e.pos,sitio(b,e.ni))<.01);
});

test('por equipos se reaparece en tu lado y sin nadie delante',()=>{
  for(const mode of ['tdm','ctf']){
    const {g}=partida(mode==='tdm'?'dom':mode,3,4);
    g.mode=mode;if(mode==='tdm')g.o=null;
    const [a,b]=N.bases(g.w);let vistos=0;
    for(let k=0;k<60;k++){
      const e=g.ents[k%8],l=N.lado(g,e.team);e.alive=false;g.t+=1;g.spawn(e);
      const n=g.w.nodeAt(e.pos),d=[a.d[n.i],b.d[n.i]];
      assert.ok(d[l]<d[1-l]*1.1,`${mode}: ${d}`);
      if(g.ents.some(o=>o.team!==e.team&&ve(g.w,e.pos,o.pos)))vistos++;
    }
    assert.ok(vistos<=6,`${mode}: ${vistos} a la vista`);
  }
});

test('en Dominio se nace junto a la bandera propia',()=>{
  const {g,o}=partida('dom',1,3);
  o.P[0].due=1;o.P[2].due=0; // los lados se han dado la vuelta
  for(const e of g.ents)e.pos.set(0,0,0);
  let cerca=0;
  for(let k=0;k<20;k++){const e=g.ents[0];e.alive=false;g.t+=20;g.spawn(e);if(hip(e.pos,o.P[2].p)<hip(e.pos,o.P[0].p))cerca++;}
  assert.equal(cerca,20);
});

test('Dominio: diez segundos para tomar, en disputa no avanza y puntúa cada cinco',()=>{
  const {g,o,pasa}=partida('dom'),[x,y]=g.ents;
  x.pos.copy(o.P[1].p);pasa(9.5);assert.equal(o.P[1].due,-1);
  y.pos.copy(o.P[1].p);const q=o.P[1].q;pasa(3);assert.equal(o.P[1].q,q);
  y.pos.set(99,0,99);pasa(1);assert.equal(o.P[1].due,0);
  const s=g.scores[0];pasa(10);assert.ok(g.scores[0]-s>=2&&g.scores[1]===0);
});

test('Dominio: descanso a mitad de partida y se cambia de lado',()=>{
  const {g,o,pasa}=partida('dom');
  g.scores=[7,3];g.time=150.02;pasa(.1);
  assert.ok(o.fin>0);pasa(4.2);
  assert.equal(o.ronda,2);assert.equal(o.cam,1);assert.equal(g.state,'count');assert.deepEqual(g.scores,[7,3]);
  g.state='play';g.time=.02;pasa(3);assert.equal(g.state,'end');
});

test('Capturar la bandera: solo puntúa con la propia en casa, y se cae al morir',()=>{
  const {g,o,pasa}=partida('ctf'),[x,y]=g.ents,[mia,suya]=o.B;
  x.pos.copy(suya.base);pasa(.1);assert.equal(suya.est,LLEVA);assert.equal(suya.q,x);
  y.pos.copy(mia.base);pasa(.1);assert.equal(mia.est,LLEVA);y.pos.set(0,0,0);
  x.pos.copy(mia.base);pasa(.1);assert.deepEqual(g.scores,[0,0]);
  y.alive=false;pasa(.1);assert.equal(mia.est,SUELO);
  x.pos.copy(mia.p);pasa(.1);assert.equal(mia.est,CASA);
  x.pos.copy(mia.base);pasa(.1);assert.deepEqual(g.scores,[1,0]);assert.equal(suya.est,CASA);
  x.pos.copy(suya.base);pasa(.1);x.alive=false;x.pos.set(0,0,0);pasa(.1);assert.equal(suya.est,SUELO);
  for(const e of g.ents)if(e.team)e.pos.set(28,0,0);
  pasa(31);assert.equal(suya.est,CASA);
});

test('Buscar y destruir: poner, explotar, cambiar de lado y volver a nacer solo en la ronda siguiente',()=>{
  const {g,o,pasa}=partida('sd'),[x,y,z]=g.ents;
  O.muere(g,z,null);assert.equal(z.resp,1e9);
  o.t=6;x.pos.copy(o.b.p);pasa(.1);assert.equal(o.b.q,x);
  x.pos.copy(o.Z[0].p);pasa(4.5);assert.equal(o.b.est,LLEVA);pasa(1);assert.equal(o.b.est,PUESTA);
  // sin atacantes la ronda sigue: hay que quitar la bomba
  for(const e of g.ents)if(e.team===0)e.alive=false;else e.pos.set(28,0,0);
  pasa(1);assert.deepEqual(g.scores,[0,0]);
  pasa(45);assert.ok(g.boom);assert.deepEqual(g.scores,[1,0]);
  pasa(4.2);assert.equal(o.ronda,2);assert.equal(O.ataca(g),1);assert.ok(g.ents.every(e=>e.alive));assert.equal(o.b.est,SUELO);
});

test('Buscar y destruir: desactivar, eliminar y agotar el tiempo dan la ronda a quien toca',()=>{
  let p=partida('sd'),d=p.g.ents[1];
  p.o.b.est=PUESTA;p.o.b.t=40;p.o.b.p.copy(p.o.Z[1].p);d.pos.copy(p.o.b.p);p.g.ents[3].pos.set(0,0,0);
  p.pasa(7);assert.deepEqual(p.g.scores,[0,0]);p.pasa(1);assert.deepEqual(p.g.scores,[0,1]);
  p=partida('sd');for(const e of p.g.ents)if(e.team)e.alive=false;p.pasa(.1);assert.deepEqual(p.g.scores,[1,0]);
  p=partida('sd');p.g.time=.02;p.pasa(.1);assert.deepEqual(p.g.scores,[0,1]);
  p=partida('sd');p.g.limit=1;p.g.time=.02;p.pasa(3);assert.equal(p.g.state,'end');
});

test('los objetivos del jugador suman para su racha',()=>{
  const con=(mode,f)=>{const p=partida(mode),e=p.g.ents[0];e.player=true;p.g.p=e;p.g.racha={puntos:0,tengo:{}};f({...p,e});return p.g.racha.puntos;};
  // hasta 2 puntos no se gana ninguna racha, asi que no hace falta pantalla
  assert.equal(con('dom',({o,e,pasa})=>{e.pos.copy(o.P[1].p);pasa(10.5);}),1);
  assert.equal(con('dom',({o,e,pasa})=>{o.P[1].due=1;e.pos.copy(o.P[1].p);pasa(10.5);}),2);
  assert.equal(con('ctf',({o,e,pasa})=>{e.pos.copy(o.B[1].base);pasa(.1);}),1);
  assert.equal(con('sd',({g,o,e,pasa})=>{o.t=6;e.pos.copy(o.b.p);pasa(.1);e.pos.copy(o.Z[0].p);g.keys.KeyF=true;pasa(5.5);assert.equal(o.b.est,PUESTA);}),2);
});

// dos ordenadores en bandos distintos: cada uno llama 0 a su equipo y el invitado lo ve todo del reves
function pareja(mode){
  const A=partida(mode,1,4),B=partida(mode,1,4),cola=[];
  A.g.net=B.g.net=true;B.g.gira=1;B.g.ajeno=true;
  for(const e of B.g.ents)e.team^=1;
  A.g.riv=A.g.ents[1];Object.assign(A.g.riv,{rem:true,sn:[]});
  O.start(B.g);B.o=B.g.o;
  const manda=net.manda;net.manda=m=>cola.push(structuredClone(m));
  return{A,B,cola,llega(){net.host=false;try{for(const m of cola.splice(0))if(m.t==='o')O.rx(B.g,m);else if(m.t==='oe')O.evento(B.g,m);}finally{net.host=true;}},fin(){net.manda=manda;net.host=true;}};
}

test('en bandos distintos los dos ordenadores ponen a cada uno en el mismo sitio',()=>{
  for(const mode of['tdm','dom','sd','ctf']){
    const p=pareja(mode);
    try{
      for(const e of p.B.g.ents)p.B.g.spawn(e,true);
      for(const e of p.A.g.ents){const q=p.B.g.ents.find(x=>x.ni===e.ni);assert.notEqual(q.team,e.team);assert.ok(hip(e.pos,q.pos)<.01,mode);}
    }finally{p.fin();}
  }
});

test('en bandos distintos el invitado ve el marcador, las banderas y los avisos desde su lado',()=>{
  let p=pareja('dom');
  try{
    p.A.o.P[0].due=0;p.A.o.P[2].due=1;p.A.g.scores=[30,12];O.foto(p.A.g);p.llega();
    assert.deepEqual(p.B.o.P.map(x=>x.due),[1,-1,0]);assert.deepEqual(p.B.g.scores,[12,30]);
  }finally{p.fin();}
  p=pareja('ctf');
  try{
    for(const t of[0,1])assert.ok(hip(p.A.o.B[t].base,p.B.o.B[1-t].base)<.01);
    const e=p.A.g.riv;e.pos.copy(p.A.o.B[0].p);p.A.pasa(.1);O.foto(p.A.g);p.llega();
    assert.equal(p.B.o.B[1].est,LLEVA);assert.equal(p.B.o.B[1].q.ni,e.ni);
    assert.ok(p.A.avisos.includes('¡Nos han robado la bandera!'));assert.ok(p.B.avisos.includes('Tienes su bandera'));
  }finally{p.fin();}
  p=pareja('sd');
  try{
    assert.equal(O.ataca(p.A.g),0);assert.equal(O.ataca(p.B.g),1);
    O.gana(p.A.g,1,'Atacantes eliminados');p.llega();
    assert.ok(p.A.avisos.some(x=>x.startsWith('Ronda perdida')));assert.ok(p.B.avisos.some(x=>x.startsWith('Ronda ganada')));
    assert.deepEqual(p.B.g.scores,[1,0]);
  }finally{p.fin();}
});
