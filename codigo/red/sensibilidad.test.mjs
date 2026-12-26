import test from 'node:test';import assert from 'node:assert/strict';
globalThis.location??={protocol:'file:'};
const {Game}=await import('../src/game.js');const {S}=await import('../src/save.js');
const gira=(op,ads)=>{const p={alive:true,yaw:0,pitch:0,ads,sway:{x:0,y:0},st:{op}};Game.prototype.look.call({killcam:{},state:'play',p},100,0);return -p.yaw;};
const punto={zoom:1.35},x4={zoom:4,scope:1};
test('la sensibilidad al apuntar va aparte para miras normales y telescópicas',()=>{
  Object.assign(S.set,{apunta:1,lupa:1});const cadera=gira(punto,0),n=gira(punto,1),l=gira(x4,1);
  assert.ok(Math.abs(n-cadera/1.25)<1e-9&&Math.abs(l-cadera/4)<1e-9);
  Object.assign(S.set,{apunta:.5,lupa:2});
  assert.ok(Math.abs(gira(punto,1)-n*.5)<1e-9);assert.ok(Math.abs(gira(x4,1)-l*2)<1e-9);assert.equal(gira(x4,0),cadera);
  Object.assign(S.set,{apunta:1,lupa:1});
});
