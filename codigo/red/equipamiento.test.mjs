import test from 'node:test';
import assert from 'node:assert/strict';

test('capturar la bandera en red carga la munición aunque se haya retirado un arma guardada',async()=>{
  globalThis.location={protocol:'file:'};
  globalThis.localStorage={getItem:()=>JSON.stringify({eq:['ak47','vectra'],eq1:['mp5','cobra'],wp:{}})};
  const {Game}=await import('../src/game.js');
  const {net}=await import('../src/duelo.js');
  const {S}=await import('../src/save.js');
  net.estado='juego';
  net.op={...net.op,modo:'ctf',justo:true};
  const g=Object.assign(Object.create(Game.prototype),{net:true,p:{}});
  g.ammo();
  assert.deepEqual(g.eq(),['ak47','cobra']);
  assert.deepEqual(S.eq,['ak47','vectra']);
  assert.ok(g.p.am[0].n>0&&g.p.am[1].n>0);
});
