import test from 'node:test';
import assert from 'node:assert/strict';
import {pierde,CABEZA} from '../src/mutila.js';
const azar=(v,f)=>{const r=Math.random;Math.random=()=>v;try{return f();}finally{Math.random=r;}};
const bala={name:'P-19'},zombi=(x={})=>({max:100,hp:100,...x});
test('un brazo o una pierna se pierde al acumular daño en ese mismo miembro',()=>{
  const e=zombi();
  assert.equal(pierde(e,20,4,false,bala),0);
  assert.equal(pierde(e,20,1,false,bala),0);
  assert.equal(pierde(e,12,4,false,bala),4);
  assert.equal(pierde({...e,falta:4},50,4,false,bala),0);
});
test('la cabeza solo salta con un tiro mortal en la cabeza, y con fuego nunca',()=>{
  assert.equal(azar(0,()=>pierde(zombi({hp:0}),90,0,true,bala)),CABEZA);
  assert.equal(azar(0,()=>pierde(zombi(),90,0,true,bala)),0);
  assert.equal(azar(0,()=>pierde(zombi({hp:0}),90,0,true,{...bala,llama:1})),0);
});
test('una granada puede dejarlo sin piernas y vivo; el jefe no pierde nada',()=>{
  const g={name:'Granada'};
  assert.equal(azar(0,()=>pierde(zombi({hp:20}),80,0,false,g)),15);
  assert.equal(pierde(zombi({hp:95}),5,0,false,g),0);
  assert.equal(azar(0,()=>pierde(zombi({hp:0,jefe:true}),500,0,true,g)),0);
});
