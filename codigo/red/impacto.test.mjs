import test from 'node:test';
import assert from 'node:assert/strict';
import {marca,ladoGolpe} from '../src/impacto.js';
test('la baja de cabeza conserva la señal de penetración y evita sobrescrituras',()=>{
  const ui={hmT:0};
  assert.equal(marca(ui,true,true,true),'k h pared');
  assert.equal(marca(ui,false,false,false),null);
  ui.hmT-=.1;
  assert.equal(marca(ui,false,false,false),'');
  assert.equal(marca(ui,false,true,false),'k');
});
test('la caída usa el eje lateral local incluso al girar',()=>{
  const e={pos:{x:0,z:0},yaw:0};
  assert.equal(ladoGolpe(e,{x:-1,z:0}),1);
  e.yaw=Math.PI/2;
  assert.equal(ladoGolpe(e,{x:0,z:-1}),-1);
  assert.equal(Math.abs(ladoGolpe(e,e.pos)),0);
});
