import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {Vehiculo} from './src/vehiculos.js';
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
