import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';

globalThis.location={protocol:'file:'};
const {Game}=await import('../src/game.js');
const {stats}=await import('../src/weapons.js');

test('un cohete al suelo mata a varios rivales, respeta paredes y no mata a quien lo dispara',()=>{
  const ente=(x,mas)=>({pos:new Vector3(x,0,0),vel:new Vector3(),h:1.8,alive:true,hp:125,...mas});
  const p=ente(-1,{player:true,shake:0}),cerca=ente(1),medio=ente(3),lejos=ente(6);
  let visible=true;
  const g={p,ents:[p,cerca,medio,lejos],enemies:(a,b)=>a!==b,w:{los:()=>visible},
    cam:{position:new Vector3(0,1.6,0)},fx:{boom(){}},mancha:()=>null,
    damage(e,q){e.hp-=q;}};
  const estalla=()=>{for(const e of g.ents)e.hp=125;Game.prototype.explode.call(g,new Vector3(0,.1,0),p,stats('rpg',{},false));};
  estalla();
  assert.ok(cerca.hp<=0&&medio.hp<=0);
  assert.ok(lejos.hp>0&&lejos.hp<125);
  assert.ok(p.hp>75&&p.hp<125&&p.vel.y>0);
  visible=false;
  estalla();
  assert.equal(medio.hp,125);
});
