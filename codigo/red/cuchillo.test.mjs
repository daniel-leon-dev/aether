import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';

globalThis.location={protocol:'file:'};
const {Game}=await import('../src/game.js');

test('la cuchillada frontal es letal y respeta paredes y alcance',()=>{
  const p={pos:new Vector3(),yaw:0,shake:0};
  const rival={pos:new Vector3(0,0,-1),h:1.8,alive:true,yaw:Math.PI};
  let visible=true;
  const g={p,view:p.pos,ents:[rival],enemies:()=>true,w:{los:()=>visible},
    fx:{hitBody(){}},damage(e,q,by,head,from,s){
      assert.equal(s.id,'cuchillo');
      e.hp-=q;
    }};
  for(const vida of [100,150,175,2500]){
    rival.hp=rival.max=vida;
    Game.prototype.corta.call(g);
    assert.ok(rival.hp<=0);
  }
  rival.hp=100;
  visible=false;
  Game.prototype.corta.call(g);
  assert.equal(rival.hp,100);
  visible=true;
  rival.pos.z=-3;
  Game.prototype.corta.call(g);
  assert.equal(rival.hp,100);
});
