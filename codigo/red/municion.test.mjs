import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,stats} from '../src/weapons.js';
globalThis.location={protocol:'file:'};
const {Z,reserva}=await import('../src/zombis.js');
test('todas las armas llevan reserva para varias recargas, y el lanzacohetes usa sus cohetes',()=>{
  for(const id of Object.keys(WEAPONS)){
    const s=stats(id),r=reserva(s);
    assert.ok(Number.isInteger(r));
    if(s.rocket)assert.equal(r,0);else assert.ok(r>=s.mag*2,id+' '+r);
  }
});
test('al recargar no se crean ni se pierden balas',()=>{
  const s={mag:30},a={n:12,r:100};
  Z.mete(a,s);assert.deepEqual(a,{n:30,r:82});
  const b={n:4,r:9};
  Z.mete(b,s);assert.deepEqual(b,{n:13,r:0});
  Z.mete(b,s);assert.deepEqual(b,{n:13,r:0});
});
