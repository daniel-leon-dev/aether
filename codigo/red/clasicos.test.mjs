import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../src/world.js';
import {REFINERIA,ACUEDUCTO} from '../src/clasicos.js';

test('la cadena quita la colisión una sola vez y se detiene ante un muro',()=>{
  const w=new World({half:{x:10,z:10},build(w){
    w.barrel(0,0);w.barrel(2,0);w.barrel(4,0);
    w.B(3,0,0,.2,2,4);
  }},1).build();
  w.ray(-2,.5,0,1,0,0);
  const first=w.hitBox,blasts=[];
  function blast(p){blasts.push(p.x);w.chain(p,4,blast);}
  w.ignite(first,blast);w.ignite(first,blast);
  assert.deepEqual(blasts,[0,2]);
  assert.equal(first.drum.parent,null);
  assert.equal(w.barrels.size,1);
  assert.equal(w.ray(-2,.5,0,1,0,0),4.9);
});

for(const [map,x,z] of [[REFINERIA,0,0],[ACUEDUCTO,-10,-9]]){
  test(map.name+' conecta la base con la planta elevada',()=>{
    const w=new World(map,1).build();w.nav();
    const nodes=new Set([w.nodeAt({...w.bases[0],y:0})]);
    for(const n of nodes)for(const m of n.e)nodes.add(m);
    const top=w.nodeAt({x,y:3,z});
    assert.ok(nodes.has(top)&&top.y===3&&Math.hypot(top.x-x,top.z-z)<1);
  });
}

test('un disparo detona el barril y atribuye el daño al tirador',async()=>{
  globalThis.location={protocol:'file:'};
  const {Game}=await import('../src/game.js');
  const {Vector3}=await import('three');
  const w=new World({half:{x:10,z:10},build(w){w.barrel(0,0);}},1).build();
  const p={player:true,shake:0},target={alive:true,pos:new Vector3(1,0,1),h:1.8,yaw:0};
  const hits=[],o=new Vector3(-6,.5,0);
  const g=Object.assign(Object.create(Game.prototype),{w,p,ents:[target],cam:{position:o},
    enemies:()=>true,fx:{boom(){}},damage(e,q,by){hits.push({e,q,by});}});
  g.shoot(p,o,new Vector3(1,0,0),{},o,false);
  assert.equal(hits.length,1);
  assert.ok(hits[0].q>100&&hits[0].by===p&&hits[0].e===target);
});
