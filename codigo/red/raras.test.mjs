import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,stats} from '../src/weapons.js';
import {RARAS} from '../src/raras-armas.js';
globalThis.location={protocol:'file:'};
const {Rar,VALE}=await import('../src/raras.js');
const {reserva}=await import('../src/zombis.js');
test('las armas especiales existen, pero no salen en la Armería',()=>{
  for(const id in RARAS){
    assert.ok(Object.hasOwn(WEAPONS,id));
    assert.ok(!Object.keys(WEAPONS).includes(id));
    assert.ok(VALE.includes(RARAS[id].raro)&&typeof Rar[RARAS[id].raro]==='function');
    assert.equal(reserva(stats(id)),RARAS[id].res);
  }
});
test('el frío se pasa solo y, congelado, no se mueve',()=>{
  const e={frio:.6,vel:{set(){this.q=1;}}};
  assert.equal(Rar.frio({},e,1),false);
  assert.ok(e.frio<.6);
  e.frio=1;e.hielo=2;
  assert.equal(Rar.frio({},e,.5),true);
  assert.equal(e.hielo,1.5);
});
