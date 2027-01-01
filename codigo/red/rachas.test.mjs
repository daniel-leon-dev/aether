import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Vector3,Quaternion} from 'three';

// Sustituimos el audio y la conexión para jugar sin navegador.
const bundle=await build({entryPoints:['src/rachas.js'],bundle:true,write:false,format:'cjs',
  plugins:[{name:'sin-navegador',setup(b){
    b.onResolve({filter:/^\.\/(audio|duelo|rachas-fx)\.js$/},args=>({path:args.path,namespace:'dobles'}));
    b.onLoad({filter:/.*/,namespace:'dobles'},()=>({contents:'export const sfx=new Proxy({},{get:()=>()=>{}}),D={racha(){}},Fx=new Proxy({},{get:()=>()=>{}});'}));
  }}]});
const mod={};
new Function('module',bundle.outputFiles[0].text)(mod);
const {Ra}=mod.exports;
function partida(){
  const g={p:{alive:true,streak:0},t:0,state:'play',killcam:{},ui:{toast(){}}};
  Ra.start(g);
  return g;
}

test('cada vida permite ganar otra carga y el blindaje solo absorbe 50',()=>{
  const g=partida();
  for(let vida=0;vida<2;vida++){
    for(let i=1;i<=13;i++)Ra.suma(g);
    Ra.muerte(g);
  }
  assert.deepEqual(g.racha.tengo,{radar:2,perro:2,paquete:2,mortero:2,torreta:2,dron:2,supernova:2});
  assert.equal(Ra.premio(g,0),'blindaje');
  assert.equal(Ra.absorbe(g,35),0);
  assert.equal(Ra.absorbe(g,25),10);
  assert.equal(Ra.absorbe(g,8),8);
  Ra.premio(g,0);
  Ra.muerte(g);
  assert.equal(g.racha.blindaje,0);
  assert.equal(g.racha.tengo.radar,2);
  Ra.start(g);
  assert.equal(g.racha.tengo.radar,0);
});

test('el paquete siempre trae algo y las rachas automáticas no alargan la racha',()=>{
  const g=partida();
  assert.equal(Ra.premio(g,.9999),'supernova');
  assert.equal(g.racha.tengo.supernova,1);
  for(let i=0;i<1;i+=.05)assert.ok(Ra.premio(g,i));
  for(const name of ['Torreta','Dron','Supernova'])assert.equal(Ra.cuenta({name}),false);
  for(const name of ['Mortero','Granada','AK-47'])assert.equal(Ra.cuenta({name}),true);
});

// un campo llano sin paredes, con un rival delante y un compañero al lado
function campo(){
  const g=partida(),V=(x,y,z)=>new Vector3(x,y,z);
  const ente=(x,z,mas)=>({pos:V(x,0,z),h:1.8,yaw:0,hp:75,alive:true,prot:0,...mas});
  Object.assign(g.p,ente(0,0));
  g.rival=ente(0,-10);g.amigo=ente(3,-3,{amigo:true});
  g.ents=[g.p,g.rival,g.amigo];
  g.enemies=(a,b)=>a!==b&&!!a.amigo===!!b.amigo&&!(a===g.p&&b.amigo);
  g.w={scene:{add(){}},los:()=>g.ve!==false,free:()=>true,ray:(x,y,z,dx,dy,dz)=>dy<0?y:Infinity};
  g.fx=new Proxy({},{get:()=>()=>{}});
  g.ui.destello=()=>{};
  g.damage=(e,q,by,h,f,s)=>{e.hp-=q;g.con=s.name;if(e.hp<=0)e.alive=false;};
  g.pasa=t=>{for(let i=0;i<t*60;i++){g.t+=1/60;Ra.update(g,1/60);}};
  return g;
}

test('la torreta y el dron matan a quien ven, respetan paredes y se acaban',()=>{
  for(const [k,n] of [['torreta','Torreta'],['dron','Dron']]){
    const g=campo();
    g.racha.tengo[k]=2;
    g.ve=false;
    Ra.usa(g,k);
    Ra.usa(g,k);
    assert.equal(g.racha.tengo[k],1);
    g.pasa(3);
    assert.equal(g.rival.hp,75);
    g.ve=true;
    g.pasa(6);
    assert.equal(g.rival.alive,false);
    assert.equal(g.con,n);
    assert.equal(g.amigo.hp,75);
    g.pasa(20);
    assert.equal(g.racha.obj.length,0);
  }
});

test('la supernova mata a los enemigos a los 5 segundos y la del rival no hace daño por su cuenta',()=>{
  const g=campo();
  Ra.ajena(g,g.rival,'supernova');
  g.pasa(5.1);
  assert.equal(g.p.hp,75);
  assert.equal(g.racha.obj.length,0);
  g.racha.tengo.supernova=1;
  Ra.usa(g,'supernova');
  g.pasa(4.8);
  assert.ok(g.rival.alive);
  g.pasa(.3);
  assert.ok(!g.rival.alive&&g.amigo.alive&&g.p.alive);
});

test('el paquete se recoge una vez, cuando ya ha caído',()=>{
  const g=campo();
  Ra.pon(g,'paquete',g.p,new Vector3(0,0,0));
  g.pasa(3);
  assert.equal(g.racha.obj.length,1);
  g.pasa(.5);
  assert.equal(g.racha.obj.length,0);
});

test('el radar conserva la reserva durante 20 segundos',()=>{
  const g=partida();
  g.racha.tengo.radar=2;
  Ra.usa(g,'radar');
  g.t=19;
  Ra.usa(g,'radar');
  assert.equal(g.racha.tengo.radar,1);
  g.t=20;
  Ra.usa(g,'radar');
  assert.equal(g.racha.radar,40);
});

test('un blanco inválido conserva la carga incluso durante otro ataque',()=>{
  const g=partida();
  g.cam={position:new Vector3(),quaternion:new Quaternion()};
  g.trace=()=>({hit:true,d:15});
  g.w={ray:()=>1};
  g.racha.tengo.mortero=2;
  Ra.usa(g,'mortero');
  assert.equal(g.racha.caen.length,6);
  g.w.ray=()=>12;
  Ra.usa(g,'mortero');
  assert.equal(g.racha.tengo.mortero,1);
});

test('no hay rachas en zombis, campo de tiro o duelo por rondas',()=>{
  for(const modo of ['z','campo','uno']){
    const g=partida();
    g[modo]={};
    Ra.start(g);
    assert.equal(g.racha,null);
    assert.equal(Ra.absorbe(g,20),20);
  }
});

test('los objetivos suman varios puntos, dan todas las rachas que cruzan y se pierden al morir',()=>{
  const g=partida();
  Ra.suma(g,2);
  assert.equal(g.racha.tengo.radar,0);
  Ra.suma(g,3);
  assert.deepEqual([g.racha.tengo.radar,g.racha.tengo.paquete,g.racha.tengo.mortero,g.racha.tengo.torreta],[1,1,1,0]);
  assert.equal(Ra.estado(g,'torreta'),'5 / 7');
  Ra.muerte(g);
  assert.equal(Ra.estado(g,'torreta'),'0 / 7');
  g.p.alive=false;
  Ra.suma(g,3);
  assert.equal(g.racha.puntos,0);
});

test('asiste quien ha quitado 20 o más a un enemigo que elimina otro',()=>{
  const g=campo(),e=g.rival,otro={pos:e.pos,alive:true};
  g.ents.push(otro);
  g.enemies=(a,b)=>a!==b&&(a===e||b===e);
  const hiere=(by,q,name='AK-47')=>Ra.hiere(e,by,q,{name});
  e.dmgBy=new Map();
  hiere(g.p,12);
  hiere(g.p,100,'Torreta');
  hiere(e,50);
  assert.deepEqual(Ra.ayudan(g,e,g.amigo),[]);
  hiere(g.p,8);
  hiere(otro,40);
  assert.ok(Ra.ayudan(g,e,g.amigo).length===2);
  // quien remata no se asiste a sí mismo, y si cae solo no asiste nadie
  assert.ok(Ra.ayudan(g,e,g.p).every(x=>x===otro));
  assert.equal(Ra.ayudan(g,e,e).length,0);
  assert.equal(Ra.ayudan(g,e,null).length,0);
});

test('el perro va en el hueco que eliges y las teclas siguen el orden de las bajas',()=>{
  const {ordenaRachas,RACHAS}=mod.exports;
  ordenaRachas(4);
  assert.deepEqual(Object.keys(RACHAS),['radar','perro','paquete','mortero','torreta','dron','supernova']);
  assert.deepEqual(Object.values(RACHAS).map(r=>r.tecla),[4,5,6,7,8,9,0]);
  ordenaRachas(8);
  assert.deepEqual(Object.keys(RACHAS),['radar','paquete','mortero','torreta','perro','dron','supernova']);
  assert.equal(RACHAS.perro.tecla,8);
  ordenaRachas(99);
  assert.equal(RACHAS.perro.bajas,4);
});
