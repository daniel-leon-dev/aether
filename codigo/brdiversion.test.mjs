import test from 'node:test';
import assert from 'node:assert/strict';
import {ruido,oye,ganas,acercamiento,rampa,nivelBots,mezcla,OIDO} from './src/brritmo.js';
import {sitiosTorres,junto,activa,apagadas,consola,TORRE} from './src/brtorres.js';
import {isla,Isla,preparaIsla} from './src/isla.js';
// zona.js, game.js y coop.js tiran del navegador: aquí van copias mínimas
const DIFF=[{n:'Recluta',err:.07,dmg:.42},{n:'Regular',err:.043,dmg:.6},{n:'Veterano',err:.027,dmg:.82},{n:'Élite',err:.017,dmg:1,mueve:1}];
const dado=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

const bot=(x,z,team=1)=>({pos:{x,y:0,z},team});

test('Los bots oyen tiros lejanos de otros equipos, pero no los suyos ni los que ya han valorado',()=>{
  const L=[];
  ruido(L,0,0,10,OIDO.tiro,0);
  assert.equal(oye(bot(200,0),L,11)?.x,0);
  assert.equal(oye(bot(200,0,0),L,11),null,'su propio equipo');
  assert.equal(oye(bot(500,0),L,11),null,'demasiado lejos');
  assert.equal(oye(bot(10,0),L,11),null,'tan cerca ya lo ve');
  assert.equal(oye(bot(200,0),L,30),null,'el ruido ya se ha apagado');
  const e=bot(200,0);e.oidos=new Set([L[0].id]);
  assert.equal(oye(e,L,11),null);
});

test('Se acercan sin ir derechos al tirador y con más ganas en dificultades altas',()=>{
  const r={x:0,z:0},e=bot(300,0);
  for(let i=0;i<20;i++){
    const m=acercamiento(e,r);const d=Math.hypot(m.x,m.z);
    assert.ok(d>=34&&d<=56,'se queda a 35-55 m: '+d);
    assert.ok(m.x>0,'por su lado');
  }
  assert.ok(ganas(3,.5)>ganas(0,.5));
  assert.ok(ganas(1,1)>ganas(1,0));
});

test('Los bots empiezan un nivel por debajo y acaban casi uno por encima',()=>{
  assert.equal(rampa(-1),-1);
  assert.ok(rampa(2)>rampa(0));
  assert.equal(nivelBots(0,-1),0);
  assert.equal(nivelBots(3,8),3);
  assert.ok(Math.abs(nivelBots(2,-1)-1)<1e-9);
  assert.ok(nivelBots(1,6)>1.7);
  const m=mezcla(DIFF,1.5);
  assert.ok(m.err<DIFF[1].err&&m.err>DIFF[2].err);
  assert.ok(m.dmg>DIFF[1].dmg&&m.dmg<DIFF[2].dmg);
  // lo que solo tiene Élite entra a partir de la mitad
  assert.equal(mezcla(DIFF,2.2).mueve,undefined);
  assert.equal(mezcla(DIFF,2.6).mueve,1);
});

test('Las torres de radio salen en tierra, separadas y lejos de casas; se apagan con la zona',()=>{
  const G=isla(4207,4),T=sitiosTorres(G,dado(9),5,900);
  assert.ok(T.length>=3,'torres: '+T.length);
  for(const t of T){
    assert.ok(G.alto(t.x,t.z)>1);
    assert.ok(!G.edificios.some(e=>Math.abs(e.x-t.x)<28&&Math.abs(e.z-t.z)<28));
    for(const o of T)if(o!==t)assert.ok(Math.hypot(o.x-t.x,o.z-t.z)>=900);
  }
  assert.deepEqual(sitiosTorres(G,dado(9),5,900).map(t=>t.x),T.map(t=>t.x),'igual en los dos ordenadores');
  const t=T[0],c=consola(t);
  assert.ok(junto(t,{x:c.x,y:t.y+.3,z:c.z}));
  assert.ok(!junto(t,{x:c.x+5,y:t.y,z:c.z}));
  assert.ok(activa(t,{fase:0}));
  assert.ok(!activa(t,{fase:TORRE.apagado}));
  assert.ok(apagadas({fase:TORRE.apagado}));
  assert.ok(!activa({...t,usada:true},{fase:0}));
});

import {companeros,vistaEquipo,zoomMapa} from './src/brmapa.js';

test('Al abrir el mapa se encuadra al equipo vivo, incluso durante el descenso',()=>{
  const p={...bot(100,300,0),alive:true},aliado={...bot(300,100),alive:true,fase:'para'};
  const br={G:{S:4000},equipos:[{m:[p,aliado,{...aliado,fase:'avion'},bot(-1900,0)]}]};
  assert.deepEqual(companeros(br,p),[aliado]);
  assert.deepEqual(vistaEquipo(br,p),{zoom:6,centro:{x:200,z:200}});
  aliado.pos.x=-1900;
  assert.equal(vistaEquipo(br,p).zoom,4000/2800);
  p.alive=false;
  assert.deepEqual(vistaEquipo(br,p).centro,{x:-1900,z:100});
  aliado.alive=false;
  assert.deepEqual(vistaEquipo(br,p),{zoom:1,centro:null});
});

test('El zoom conserva el punto bajo el cursor desde una vista pegada al borde',()=>{
  const br={G:{S:4000},zoom:2,vista:{ox:-2000,oz:0,lado:2000}};
  zoomMapa(br,.25,.75,-100);
  assert.equal(br.zoom,2.5);
  assert.deepEqual(br.centro,{x:-1100,z:1100});
  br.vista={ox:-1900,oz:300,lado:1600};
  zoomMapa(br,.25,.75,100);
  assert.deepEqual(br.centro,{x:-1000,z:1000});
});

test('El trackpad permite pasos pequeños y el zoom respeta los límites',()=>{
  const br={G:{S:4000},zoom:1,vista:{ox:-2000,oz:-2000,lado:4000}};
  zoomMapa(br,.5,.5,-2);
  assert.ok(br.zoom>1&&br.zoom<1.01);
  zoomMapa(br,.5,.5,1000);
  assert.equal(br.zoom,1);
  assert.equal(br.centro,null);
  br.zoom=5;
  zoomMapa(br,.5,.5,-1000);
  assert.equal(br.zoom,6);
});

import {amenaza,roza} from './src/amenaza.js';
import {PerspectiveCamera,Matrix4,Sphere,Vector3} from 'three';
import {marcaMira,marcaRecibida} from './src/marcas.js';

test('La marca conserva la altura y solo la recibe la escuadra',()=>{
  assert.deepEqual(marcaRecibida([14,21,-4],true,2000),{x:14,y:21,z:-4});
  assert.equal(marcaRecibida([14,21,-4],false,2000),null);
  for(const a of [null,[0,0],[1,NaN,0],[2100,0,0]])assert.equal(marcaRecibida(a,true,2000),null);
});
test('Una bala avisa al bot al pasar cerca, pero no detrás del impacto',()=>{
  const e={pos:{x:1,y:0,z:30},h:1.8},o={x:0,y:1,z:0},d={x:0,y:0,z:1};
  assert.ok(roza(e,o,d,40));
  assert.ok(!roza(e,o,d,28));
  assert.ok(!roza(e,o,{...d,z:-1},40));
  e.pos.x=4;
  assert.ok(!roza(e,o,d,40));
});
test('El bot prioriza al jugador que dispara a su espalda y luego pierde el interés',()=>{
  for(const atacante of [{player:true},{rem:true}]){
    const e={atacante,atacadoT:5},actual=amenaza({},e,6,20,0,true);
    assert.ok(amenaza(atacante,e,6,40,Math.PI,false)<actual);
    assert.ok(amenaza(atacante,e,11,40,Math.PI,false)>actual);
  }
});
test('La mira marca el primer impacto, permite quitarlo y descarta el cielo',()=>{
  const cam=new PerspectiveCamera();
  cam.position.set(1,20,3);
  const g={cam,br:{G:{half:2000}},trace:()=>({hit:true,d:15})};
  g.br.marca=marcaMira(g);
  assert.deepEqual(g.br.marca,{x:1,y:20,z:-12});
  assert.equal(marcaMira(g),null);
  cam.position.y+=5;
  assert.equal(marcaMira(g).y,25);
  g.trace=()=>({hit:false});
  assert.equal(marcaMira(g),undefined);
});

test('Las velas y cajas comparten geometría sin compartir la animación',async()=>{
  const {paracaidas}=await import('./src/paracaidas.js');
  const {cajaModelo,cajaSuministro}=await import('./src/cajas-br.js');
  for(const crea of [()=>paracaidas('#4f9dff').getObjectByName('vela'),cajaModelo,cajaSuministro]){
    const a=crea(),b=crea();
    a.scale.y=.25;
    assert.equal(b.scale.y,1);
    assert.equal(a.children[0].geometry,b.children[0].geometry);
    a.traverse(o=>{
      if(!o.isMesh)return;
      assert.ok(o.userData.keep);
      o.geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius));
    });
  }
});

test('Los árboles solo actualizan las matrices que cambian de posición en la lista visible',()=>{
  const cam=new PerspectiveCamera(60,1,.1,100),escritas=[];
  const m={instanceMatrix:{},setMatrixAt(i,M){escritas.push([i,M.elements[12]]);}};
  const lista=[-4,4].map(x=>({M:new Matrix4().makeTranslation(x,0,-10),s:new Sphere(new Vector3(x,0,-10),.1)}));
  const w={acLista:[[[m],lista]]};
  const mira=x=>{cam.position.x=x;escritas.length=0;m.instanceMatrix.needsUpdate=false;Isla.prototype.arbolesVista.call(w,cam);};
  mira(0);assert.deepEqual(escritas,[[0,-4],[1,4]]);
  mira(0);assert.equal(m.instanceMatrix.needsUpdate,false);assert.equal(escritas.length,0);
  mira(4);assert.equal(m.count,1);assert.deepEqual(escritas,[[0,4]]);
  mira(0);assert.equal(m.count,2);assert.deepEqual(escritas,[[0,-4],[1,4]]);
});

test('La plantilla de la isla no conserva cambios entre partidas',()=>{
  const a=preparaIsla(4207,4),y=a.alto(0,0),x=a.edificios[0].x;
  a.H.fill(-100);
  a.edificios[0].x=-1;
  a.arboles[0].talado=true;
  const b=preparaIsla(4207,4);
  assert.equal(a.alto(0,0),-100);
  assert.equal(b.alto(0,0),y);
  assert.equal(b.edificios[0].x,x);
  assert.ok(!b.arboles[0].talado);
  assert.equal(preparaIsla(4207,8).S,8192);
  assert.equal(preparaIsla(42,8).seed,42);
});
