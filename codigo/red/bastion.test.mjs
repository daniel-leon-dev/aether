import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
globalThis.location={protocol:'file:'};
const {cubre}=await import('../src/escudo.js');
const {makeWeapon,stats}=await import('../src/weapons.js');
const {Game}=await import('../src/game.js');
const frente=new Vector3(0,1,-5);
const jugador=()=>({pos:new Vector3(),yaw:0,st:stats('bastion'),slot:3,ads:0,shake:0});
test('Bastión cambia la cobertura con la postura y la orientación',()=>{
  const p=jugador(),diagonal=new Vector3(5,1,-5);
  assert.ok(cubre(p,frente,'body'));
  assert.ok(!cubre(p,frente,'head')&&!cubre(p,diagonal,'body'));
  p.ads=1;
  assert.ok(cubre(p,diagonal,'head')&&!cubre(p,frente,'leg'));
  p.crouch=true;
  assert.ok(cubre(p,frente,'leg'));
  for(const k of ['sprint','draw','melee','toss','usa','slide'])assert.ok(!cubre({...p,[k]:1},frente,'body'));
  p.yaw=Math.PI;
  assert.ok(!cubre(p,frente,'body'));
  assert.ok(cubre(p,frente.clone().negate(),'body'));
});
test('las dos vistas tienen asas separadas y un visor transparente',()=>{
  for(const low of [false,true]){
    const g=makeWeapon('bastion',{},low);
    assert.ok(g.userData.grip.x>0&&g.userData.fore.x<0);
    assert.ok(g.children.some(o=>o.material.transparent));
  }
});
test('golpear interrumpe al bot y respeta alcance y paredes',()=>{
  const p=jugador(),b={pos:new Vector3(0,0,-1),h:1.8,alive:true,hp:100};
  const g={p,view:p.pos,ents:[b],enemies:()=>true,w:{los:()=>false},fx:{hitBody(){}},damage(e,q){e.hp-=q;}};
  Game.prototype.corta.call(g);
  assert.equal(b.hp,100);
  g.w.los=()=>true;b.pos.z=-2;
  Game.prototype.corta.call(g);
  assert.equal(b.hp,100);
  b.pos.z=-1;
  Game.prototype.corta.call(g);
  assert.equal(b.hp,15);
  assert.ok(b.cool>0);
});
