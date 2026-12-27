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
