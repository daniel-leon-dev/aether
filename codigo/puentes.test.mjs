import test from 'node:test';
import assert from 'node:assert/strict';
import {Isla} from './src/isla.js';
import {Vehiculo} from './src/vehiculos.js';

for(const km of [4,8])test('Cruzar los nuevos puentes en berlina en la isla de '+km+' km',()=>{
  const w=new Isla({semilla:42,km,mode:'br',half:{x:4096,z:4096}},0).build();
  const g={w,ents:[],t:0,damage(){assert.fail('Choque en el puente')}};
  const pasos=w.gen.puentes.filter(b=>b.c.a==null);
  assert.ok(pasos.length>=3);
  for(const b of pasos){
    const v=new Vehiculo(g,'sedan',b.x-b.L/2-5,b.z,Math.PI/2,1);
    v.sonido=()=>{};v.sube({},0);v.in.th=1;
    for(let i=0;i<1200&&v.pos.x<b.x+b.L/2+5;i++)v.update(g,1/60);
    assert.ok(v.pos.x>=b.x+b.L/2+5,'No cruza en z='+b.z+' x relativa '+(v.pos.x-b.x));
    assert.ok(!v.hundido);
  }
});
