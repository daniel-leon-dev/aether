import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
globalThis.location={protocol:'file:'};
await import('./src/duelo.js');
const {O,LLEVA,PUESTA,FUERA}=await import('./src/objetivos.js');

function plantar(cam=0){
  const modo={...O,pinta(){},premio(){},avisa(){}};
  const atacante={team:cam,alive:true,pos:new Vector3(),us:0};
  const defensor={team:1-cam,alive:true,pos:new Vector3(),player:true,us:0};
  const b={est:LLEVA,q:atacante,p:new Vector3(),t:0};
  const g={o:{m:'sd',b,cam,t:0,fin:0,Z:[{p:new Vector3()}]},keys:{},cam:{position:new Vector3()},
    state:'play',time:90,ents:[atacante,defensor],scores:[0,0],limit:4,ui:{banda(){}},
    explosiones:0,explode(){this.explosiones++;}};
  const paso=dt=>modo.update(g,dt);
  for(let i=0;i<20;i++)paso(.25);
  assert.equal(b.est,PUESTA);
  assert.equal(g.time,45);
  atacante.alive=false;
  return {g,b,paso};
}

test('la bomba sigue activa sin atacantes y explota una sola vez',()=>{
  const {g,b,paso}=plantar(1);
  paso(44);
  assert.equal(b.t,1);
  assert.deepEqual(g.scores,[0,0]);
  paso(1);
  paso(.1);
  assert.equal(g.time,0);
  assert.equal(g.explosiones,1);
  assert.deepEqual(g.scores,[0,1]);
});

for(const margen of [.01,0,-.01])test('desactivación con margen de '+margen+' s',()=>{
  const {g,b,paso}=plantar();
  paso(37.5-margen);
  g.keys.KeyF=true;
  for(let i=0;i<29;i++)paso(.25);
  paso(.3);
  assert.equal(b.est,FUERA);
  assert.equal(g.explosiones,margen>0?0:1);
  assert.deepEqual(g.scores,margen>0?[0,1]:[1,0]);
});
