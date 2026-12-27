import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../src/world.js';
import {SEIS} from '../src/seis.js';
import {bases,puntos} from '../src/nacer.js';

const alturas={nuketown:[-9,-8],rust:[0,0],raid:[-12,9],firingrange:[-6,9],hijacked:[-10,-3],highrise:[-8,7]};
for(const map of SEIS)test(map.name+' permite llegar desde ambas bases a los dos altos y a los objetivos',()=>{
  const w=new World(map,1).build();w.nav();
  const [x,z]=alturas[map.id],p=puntos(w);
  const altos=[1,-1].map(s=>w.nodeAt({x:s*x,y:3,z:s*z}));
  for(const n of altos)assert.equal(n.y,3);
  for(const base of bases(w)){
    for(const n of [...altos,...p.zonas,...p.dominio])assert.ok(Number.isFinite(base.d[n.i]));
  }
  assert.ok(w.barrels.size>=2);
});
