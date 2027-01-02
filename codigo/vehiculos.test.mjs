import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {Vehiculo,TIPOS_V} from './src/vehiculos.js';
import {isla} from './src/isla.js';

function circuito(tipo,x=0){
  const w={scene:new Scene(),suelo:()=>2,pon(){},quita(){},near:()=>[],half:{x:500,z:500},
    gen:{pueblos:[],carreteras:[{P:[[0,-500],[0,500]]}]}};
  const v=new Vehiculo({w},tipo,x,0,0,1);
  v.sonido=()=>{};v.sube({},0);v.in.th=1;
  const avanza=(n,hz=60)=>{for(let i=0;i<n;i++)v.update({w,ents:[]},1/hz);};
  return {v,avanza};
}
test('Las dos motos aparecen en ambas islas y admiten copiloto',()=>{
  for(const km of [4,8]){
    const mapa=isla(42,km);
    for(const t of ['moto','enduro']){
      assert.ok(mapa.vehiculos.some(v=>v.t===t));
      const {v}=circuito(t);
      assert.ok(v.sube({},1));assert.equal(v.libre(),-1);
    }
  }
});
test('La deportiva gana en asfalto y la enduro en tierra',()=>{
  const punta=(tipo,x)=>{const {v,avanza}=circuito(tipo,x);avanza(360);return v.v;};
  assert.ok(punta('moto',0)>punta('enduro',0));
  assert.ok(punta('moto',8)<punta('enduro',8));
});
test('Frenar sin gasolina enciende los pilotos y no mete marcha atrás',()=>{
  const {v,avanza}=circuito('sedan');avanza(120);v.in.th=-1;v.gas=0;
  avanza(1);assert.ok(v.m.userData.freno.visible);
  avanza(90);assert.equal(v.v,0);v.gas=5;avanza(20);assert.ok(v.v<0);
});
test('La dirección actúa en ambas ruedas delanteras y la moto recupera la vertical',()=>{
  for(const t of ['sedan','todo','buggy','moto','enduro']){
    const {v,avanza}=circuito(t);avanza(90);v.in.st=1;avanza(20);
    assert.ok(v.yaw<0);
    for(const q of v.m.userData.ruedas)assert.equal(q.rotation.y<0,q.position.z>0);
    if(v.T.moto)assert.ok(v.roll>.15);
    v.in.st=0;avanza(60);assert.ok(Math.abs(v.roll)<.01);
  }
});
test('Soltar el turbo conserva la inercia a 30 y 120 FPS',()=>{
  for(const hz of [30,120]){
    const {v,avanza}=circuito('sedan');v.in.turbo=true;avanza(6*hz,hz);
    const punta=v.v;v.in.turbo=false;avanza(1,hz);
    assert.ok(v.v<punta&&v.v>v.T.vmax);avanza(hz,hz);assert.equal(v.v,v.T.vmax);
  }
});
test('El copiloto avanza entre paquetes y la predicción se detiene si se pierde la red',()=>{
  for(const hz of [30,60,120]){
    const {v}=circuito('sedan'),g={t:0,w:{pon(){},quita(){}}};
    v.asientos[0]={rem:true};
    const p={pos:v.pos.clone(),vel:v.pos.clone()};
    v.sube(p,1);
    for(let i=0;i<hz;i++){
      g.t=i/hz;
      if(i%(hz/15)===0)v.recibeMovimiento(g,[1,0,2,24*g.t,0,24,0,0]);
      v.avanzaRemoto(g,1/hz);v.colocaOcupante(p);
      assert.ok(Math.abs(v.pos.z-24*(i+1)/hz)<1e-6);
      assert.equal(p.pos.z,v.asiento(1).z);
    }
    for(let i=0;i<hz;i++)v.avanzaRemoto(g,1/hz);
    assert.ok(Math.abs(v.pos.z-24*(14/15+.15))<1e-6);
  }
});
test('Las correcciones de red suavizan la parada y giran por el arco corto',()=>{
  const {v}=circuito('moto'),g={t:1,w:{pon(){},quita(){}}};
  v.asientos[0]={rem:true};
  v.recibeMovimiento(g,[1,0,2,0,3.13,10,0,0]);
  v.recibeMovimiento(g,[1,0,2,-1,-3.13,0,.1,.2]);
  assert.equal(v.pos.z,0);
  v.avanzaRemoto(g,1/60);
  assert.ok(v.pos.z<0&&v.pos.z>-1&&v.yaw>3.13);
  for(let i=0;i<60;i++)v.avanzaRemoto(g,1/60);
  assert.ok(Math.abs(v.pos.z+1)<1e-5);
  v.asientos[0]=null;v.sube({player:true},0);
  assert.equal(v.remoto,0);assert.equal(v.red,null);
});
test('La berlina necesita más distancia para frenar en tierra',()=>{
  function distancia(x){
    const {v,avanza}=circuito('sedan',x);
    v.v=20;v.in.th=-1;
    avanza(5);assert.ok(v.cabeceo>0);
    for(let i=0;i<200&&v.v>0;i++)avanza(1);
    assert.equal(v.v,0);return v.pos.z;
  }
  assert.ok(distancia(10)>distancia(0)*1.1);
});
test('Al subir de marcha bajan las revoluciones y la caja evita cambios repetidos',()=>{
  const {v}=circuito('sedan'),g={cam:{position:v.pos},p:{veh:v}};
  let rpm;v.so={set(t){rpm=t;}};
  const mueve=f=>{v.v=f*v.T.vmax;Vehiculo.prototype.sonido.call(v,g);return rpm;};
  const antes=mueve(.19);
  assert.ok(mueve(.21)<antes);assert.equal(v.marcha,2);
  mueve(.19);assert.equal(v.marcha,2);
  mueve(.1);assert.equal(v.marcha,1);
});

test('El copiloto asoma por la derecha y vuelve al asiento al dejar de apuntar',()=>{
  const {v}=circuito('sedan');
  const e={asi:1,pos:v.pos.clone(),vel:v.pos.clone()};
  v.colocaOcupante(e);
  const origen=e.pos.clone();
  e.asoma=1;v.colocaOcupante(e);
  assert.ok(e.pos.x>v.pos.x+v.T.ancho/2);
  assert.ok(e.pos.y>origen.y);
  e.asoma=0;v.colocaOcupante(e);
  assert.deepEqual(e.pos,origen);
});
test('El daño letal deja ocho segundos para evacuar y otro golpe no reinicia la cuenta',()=>{
  const {v}=circuito('sedan');
  v.dano({},1400);assert.equal(v.hp,350);
  v.dano({},350);assert.equal(v.ard,8);
  v.ard=3;v.dano({},100);assert.equal(v.ard,3);
});

import {PerspectiveCamera,Vector3} from 'three';
test('Cabina, cámara exterior y salida progresiva del copiloto',async()=>{
  globalThis.location={protocol:'file:'};
  const {BR}=await import('./src/br.js');
  const {v}=circuito('heli'),poses=[];
  const p={pos:new Vector3(),vel:new Vector3(),yaw:Math.PI,pitch:-.13,asoma:0,asi:0,veh:v,
    ch:{root:{},update(dt,s){poses.push(s);}},inv:{armas:[]},slot:2};
  const g={p,br:{dist:{veh:0}},keys:{},cam:new PerspectiveCamera(),
    w:{suelo:()=>0,ray(...args){assert.equal(args.at(-1),v);return Infinity;}}};
  const paso=()=>BR.enCoche(g,1/60,true);
  paso();
  assert.equal(v.m.userData.exterior.visible,false);
  assert.equal(v.m.userData.interior.visible,true);
  assert.equal(p.ch.root.visible,false);
  assert.ok(g.cam.getWorldDirection(new Vector3()).z>.98);
  g.br.exterior=true;paso();
  assert.equal(v.m.userData.exterior.visible,true);
  assert.ok(g.cam.position.distanceTo(v.pos)>10);
  p.asi=1;g.keys.M2=true;
  for(let i=0;i<13;i++)paso();
  assert.ok(poses.at(-1).asoma>.45&&poses.at(-1).asoma<.6);
  for(let i=0;i<14;i++)paso();
  assert.equal(poses.at(-1).asoma,1);
  assert.ok(g.cam.position.x>v.T.ancho/2);
  g.keys.M2=false;
  for(let i=0;i<27;i++)paso();
  assert.equal(poses.at(-1).asoma,0);
});
test('Búnker en las cuatro orientaciones: abrir una vez y mantener el acceso al cambiar de fase',async()=>{
  globalThis.location={protocol:'file:'};
  const {Eventos,juntoPuerta,bunkerModelo,choquePuerta,EVENTO}=await import('./src/breventos.js');
  for(let giro=0;giro<4;giro++){
    const b={x:0,y:2,z:0,giro,abierto:false,abre:0};
    b.m=bunkerModelo(b);b.puerta=choquePuerta(b);
    const q=EVENTO.bunker.fondo/2+8.4+2.2+1,p={alive:true,pos:new Vector3(q*Math.sin(giro*Math.PI/2),2,q*Math.cos(giro*Math.PI/2))};
    const ev={aviones:[],meteoros:[],cristales:[]};
    let cajas=0,quitadas=0;
    const g={p,br:{bunker:b,ev,zona:{fase:0,meta:()=>({})}},ui:{toast(){}},
      w:{quita(c){assert.equal(c,b.puerta);quitadas++;}},brCajaFija(){cajas++;}};
    assert.ok(juntoPuerta(b,p));assert.ok(!juntoPuerta(b,{...p,veh:{}}));
    Eventos.abreBunker(g,p);Eventos.abreBunker(g,p);
    for(let i=0;i<80;i++)Eventos.paso(g,1/60,false);
    g.br.zona.fase++;Eventos.paso(g,.1,false);
    assert.equal(b.abre,1);assert.equal(cajas,4);assert.equal(quitadas,1);
  }
});

test('Caos rota cada minuto y el botón se agota en la partida clásica',async()=>{
  globalThis.location={protocol:'file:'};
  const {caos,sorpresa}=await import('./src/brcaos.js');
  const br={t:39,turno:-1,caos:true,orden:['luna','rapido'],boton:{tapa:{position:{}}}};
  const g={br,w:{},ui:{toast(){}}};
  caos(g);assert.equal(br.turno,-1);
  br.t++;caos(g);assert.equal(g.w.lunar,true);
  br.t=100;caos(g);assert.equal(g.w.lunar,false);assert.equal(br.regla,'rapido');
  br.caos=false;sorpresa(g,'luna');caos(g);assert.equal(g.w.lunar,true);
  br.t+=60;caos(g);assert.equal(g.w.lunar,false);assert.equal(br.regla,null);
});

test('Patrulla y monster tienen ruedas independientes y el cristal se rompe',()=>{
  for(const t of ['policia','monster']){
    const {v}=circuito(t);
    const rueda=v.m.userData.ruedas[0];
    const p=rueda.position.clone().add(v.pos);
    assert.equal(v.impacto(p),0);v.rompe(0);
    assert.equal(v.pinchazos,1);
    v.rompe(8);assert.ok(v.sinCristal);
    assert.equal(v.m.userData.ruedas.length,4);
  }
});

test('Caos conserva las armas especiales y restaura la escala tras miniaturas',async()=>{
  globalThis.location={protocol:'file:'};
  const {caos}=await import('./src/brcaos.js');
  const br={t:40,caos:true,turno:-1,orden:['rpg','mini','luna','muertos']};
  const e={alive:true,inv:{armas:[{id:'trueno'}]},especialBR:'abuelo'};
  const g={br,ents:[e],w:{},ui:{toast(){}}};
  caos(g);
  assert.equal(e.inv.armas[0].id,'trueno');
  br.t=100;caos(g);assert.equal(e.escalaBR,.55);
  br.t=160;caos(g);assert.equal(e.escalaBR,1);
  e.alive=false;e.brb=true;br.t=220;caos(g);assert.equal(e.alive,false);
});

test('El tanque alinea la boca con el centro de la cámara y nunca dispara hacia atrás',async()=>{
  globalThis.location={protocol:'file:'};
  const {Tanques:base}=await import('./src/brtanque.js');
  const {PerspectiveCamera,Vector3,Object3D}=await import('three');
  const Tanques={...base,modeloProyectil:()=>new Object3D()};
  const {v}=circuito('tanque'),cam=new PerspectiveCamera(),tiros=[];
  v.m.rotation.set(.05,.4,-.08,'YXZ');
  const p={yaw:Math.PI,veh:v,asi:0};
  let distancia=80;
  const g={cam,keys:{M1:true},w:{scene:new Scene(),ray(...args){
    assert.equal(args.at(-1),v);return distancia;
  }},lanza:t=>tiros.push(t),fx:{smoke:{add(){}}}};
  for(const a of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const centro=v.pos.clone();centro.y+=3.2;
    cam.position.copy(centro).add(new Vector3(-11*Math.sin(a),.5,-11*Math.cos(a)));
    cam.lookAt(centro);
    v.carga=0;
    const antes=tiros.length;
    Tanques.apunta(g,v,p,.01,true);
    assert.equal(tiros.length,antes);
    Tanques.apunta(g,v,p,2,true);
    assert.equal(tiros.length,antes+1);
    const t=tiros.at(-1),blanco=cam.position.clone().addScaledVector(cam.getWorldDirection(new Vector3()),distancia);
    const tiempo=Math.hypot(blanco.x-t.p.x,blanco.z-t.p.z)/Math.hypot(t.v.x,t.v.z);
    const llegada=t.p.clone().addScaledVector(t.v,tiempo);
    llegada.y-=4.905*tiempo**2;
    assert.ok(t.obus&&llegada.distanceTo(blanco)<.01);
    Tanques.apunta(g,v,p,.1,true);
    assert.equal(tiros.length,antes+1);
  }
  for(distancia of [5,14]){
    Tanques.apunta(g,v,p,5,true);
    assert.equal(tiros.length,4);
    assert.equal(v.carga,0);
  }
});

test('La avioneta gira la hélice en el morro y conserva la vista de piloto',()=>{
  const {v}=circuito('avioneta'),{rotor,cola,exterior,interior}=v.m.userData;
  assert.ok(rotor.position.z>2.8);
  assert.equal(cola.visible,false);
  const antes=rotor.rotation.y;
  v.animaRuedas(.1);
  assert.notEqual(rotor.rotation.y,antes);
  v.vistaPiloto(true);
  assert.equal(exterior.visible,false);
  assert.equal(interior.visible,true);
});

test('Un RPG directo derriba el helicóptero y un obstáculo protege al que está detrás',async()=>{
  globalThis.location={protocol:'file:'};
  const {Game}=await import('./src/game.js');
  const {Object3D,Vector3}=await import('three');
  const {v}=circuito('heli');
  v.asientos.fill(null);
  const explosiones=[],by={st:{id:'rpg',rocket:1,dmg:320}};
  const g={br:{veh:[v]},filosClavados(){},fx:{spark:{add(){}},smoke:{add(){}}},
    explode(p,autor,s){explosiones.push(s.name);},trace:()=>({d:.25,hit:true,box:{}})};
  const dispara=()=>{
    g.nades=[{by,s:by.st,m:new Object3D(),p:new Vector3(),v:new Vector3(0,0,42),r:1,rpg:true,t:5}];
    Game.prototype.projectiles.call(g,.02);
  };
  dispara();assert.equal(v.hp,v.T.hp);
  g.trace=()=>({d:.25,hit:true,box:{veh:v}});
  dispara();assert.equal(v.roto,true);assert.equal(v.ard,0);assert.equal(v.ultimo,by);
  dispara();assert.equal(explosiones.filter(n=>n==='Explosión de vehículo').length,1);
});

test('El fuego sostenido derriba el helicóptero también al recibir el daño en red',async()=>{
  globalThis.location={protocol:'file:'};
  const {BR}=await import('./src/br.js'),{Red}=await import('./src/brred.js');
  const {v}=circuito('heli'),remoto=circuito('heli').v;
  v.asientos.fill(null);remoto.asientos.fill(null);
  const g={br:{veh:[remoto]},fx:{spark:{add(){}}},explode(){}};
  for(let i=1;i<=29;i++){
    BR.tiroCoche(g,v,{dmg:30},{},v.pos);
    Red.rx.bd(g,null,{i:remoto.id,q:75,parte:-1});
    assert.equal(v.hp,remoto.hp);
    assert.equal(v.roto,i===29);assert.equal(remoto.roto,v.roto);
  }
});

for(const hz of [30,60,120])test('Avioneta: ascenso, nivelación y toma suave a '+hz+' FPS',()=>{
  const {v,avanza}=circuito('avioneta');
  v.in.alt=1;avanza(hz*3,hz);
  assert.ok(v.pos.y>30&&v.pitch<-.1);
  v.in.alt=0;avanza(hz,hz);
  const y=v.pos.y;
  avanza(hz,hz);assert.ok(Math.abs(y-v.pos.y)<.01&&Math.abs(v.pitch)<.01);
  v.in.alt=-1;avanza(hz,hz);assert.ok(v.pitch>.1&&v.vy<0);
  avanza(hz*6,hz);
  assert.equal(v.pos.y,2);assert.equal(v.vy,0);assert.equal(v.hp,v.T.hp);
  assert.ok(Math.abs(v.pitch)<.01);
});
test('La avioneta estabiliza la altura en el techo y cae sin motor',()=>{
  const {v,avanza}=circuito('avioneta');
  v.in.th=0;v.in.alt=1;avanza(60*42);
  assert.ok(v.pos.y<=382.01&&v.pos.y>381.9);
  v.gas=0;avanza(60);assert.ok(v.vy<0);
});
test('La avioneta remota sigue ascendiendo entre muestras y admite paquetes anteriores',()=>{
  const {v}=circuito('avioneta');
  const g={t:1,w:{quita(){},pon(){}}},q=[1,0,20,0,0,0,0,0,100,50,0,0,0];
  v.recibeMovimiento(g,[...q,10]);v.avanzaRemoto(g,.1);
  assert.equal(v.pos.y,21);
  v.recibeMovimiento(g,q);v.avanzaRemoto(g,.1);
  assert.ok(v.pos.y<21&&v.pos.y>=20);
});

test('Cada vehículo conserva geometría válida al animar sus piezas y frenar',()=>{
  for(const tipo of Object.keys(TIPOS_V)){
    const {v}=circuito(tipo);
    v.v=7;v.frenando=true;v.animaRuedas(1/60);v.coloca();
    assert.equal(v.m.userData.freno.visible,true,tipo);
    v.m.updateMatrixWorld(true);
    v.m.traverse(o=>{
      if(!o.isMesh)return;
      o.geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius),tipo);
      assert.ok(o.matrixWorld.elements.every(Number.isFinite),tipo);
    });
  }
});

test('Al reconectar, el chasis destruido bloquea solo su ubicación final y se conserva la mecha',async t=>{
  globalThis.location={protocol:'file:'};
  const {Red}=await import('./src/brred.js'),{net}=await import('./src/duelo.js');
  const host=net.host,manda=net.manda;
  t.after(()=>{net.host=host;net.manda=manda;});
  let foto;
  net.manda=m=>{foto=m;};
  const juego=()=>{
    const veh=[circuito('sedan').v,circuito('buggy').v];
    veh[1].id=2;
    const origen=new Set(veh.flatMap(v=>v.cajas));
    return {t:1,w:{boxes:[],quita:b=>origen.delete(b),pon:b=>origen.add(b)},br:{t:1,veh,suelo:{todos:new Map()}},origen};
  };
  const a=juego(),b=juego();
  a.br.veh[0].pos.x=42;a.br.veh[0].roto=true;
  a.br.veh[1].ard=4.25;a.br.veh[1].hp=0;
  net.host=true;Red.foto(a);net.host=false;Red.rx.bfoto(b,null,foto);
  const [chasis,buggy]=b.br.veh;
  assert.ok(chasis.roto&&chasis.avisado&&chasis.m.visible);
  assert.equal(chasis.m.position.x,42);
  const cajas=[...b.origen].filter(q=>q.veh===chasis);
  assert.ok(cajas.length&&cajas.every(q=>q.x0>40));
  assert.equal(buggy.ard,4.25);
});
