import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../src/world.js';
import {CUPULA,TERMINAL} from '../src/aerodromo.js';

function entorno(def){
  const w=new World(def,1).build();
  w.nav();
  return (x,z,y=0)=>{
    const n=w.nodeAt({x,y,z});
    assert.ok(n&&Math.abs(n.y-y)<.01&&Math.hypot(n.x-x,n.z-z)<1);
    return n;
  };
}

test('la cabina conecta los dos accesos de embarque con la pista',()=>{
  const punto=entorno(TERMINAL);
  const inicio=punto(-9,14,.42),fin=punto(9,14,.42);
  const cabina=new Set([inicio]);
  for(const n of cabina)for(const m of n.e)if(m.y===.42)cabina.add(m);
  assert.ok(cabina.has(fin));
  for(const [x,z] of [[-9,10.5],[9,10.5],[0,17]]){
    const salida=punto(x,z);
    assert.ok([...cabina].some(n=>n.e.some(m=>m===salida||m.e.includes(salida))));
  }
});

test('ambos refugios de Cúpula tienen interior y azotea accesibles',()=>{
  const punto=entorno(CUPULA);
  for(const s of [-1,1]){
    punto(-8*s,13*s);
    punto(-8*s,13*s,3);
  }
});
