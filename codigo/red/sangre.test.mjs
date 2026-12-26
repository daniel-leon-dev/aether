import test from 'node:test';
import assert from 'node:assert/strict';
import {despieza,Sangre} from '../src/sangre.js';
const azar=(v,f)=>{const r=Math.random;Math.random=()=>v;try{return f();}finally{Math.random=r;}};
const bala={name:'AK-47'};
test('la cabeza salta con un tiro a la cabeza o un cuchillazo, no con un tiro al cuerpo',()=>{
  assert.equal(azar(0,()=>despieza(true,bala,'head')),16);
  assert.equal(azar(0,()=>despieza(false,{name:'Cuchillo'},'body')),16);
  assert.equal(azar(0,()=>despieza(false,bala,'leg')),4);
  assert.equal(azar(.99,()=>despieza(true,bala,'head')),0);
});
test('una explosión puede arrancarlo todo y el fuego no corta nada',()=>{
  assert.equal(azar(0,()=>despieza(false,{name:'Granada'},'body')),31);
  assert.equal(azar(0,()=>despieza(true,{name:'Dragón · fuego'},'head')),0);
});
test('sin sistema de sangre (pruebas, servidor) no hace nada ni falla',()=>{
  const g={fx:{},ents:[]};
  Sangre.impacto(g,{});Sangre.muerte(g,{});Sangre.paso(g,{});Sangre.update(g,.1);
});
