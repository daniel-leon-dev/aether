import test from 'node:test';
import assert from 'node:assert/strict';
import {dirige,salto} from '../src/impulso.js';
const jugador=()=>({pos:{x:0,y:0,z:0},vel:{y:0},r:.34,ground:true});
test('girar no acelera y no depende de los fps',()=>{
  for(const fps of [30,60,120]){
    const v={x:0,z:-9.6};
    for(let i=0;i<fps/2;i++)dirige(v,1,1/fps);
    assert.ok(Math.abs(v.x-9.6*Math.sin(.675))<1e-8);
  }
});
test('salto tardío y anticipado, sin salto doble ni repetición',()=>{
  const p=jugador(),f=(t,k)=>salto(p,{},t,k,true,0,0,0,1);
  f(0,false);p.ground=false;
  assert.ok(f(.08,true));assert.ok(!f(.09,false));assert.ok(!f(.1,true));
  p.vel.y=-3;f(.5,false);assert.ok(!f(.6,true));p.ground=true;p.vel.y=0;
  assert.ok(f(.7,true));assert.ok(!f(.71,true));
});
test('un único impulso de pared y cornisa con techo libre',()=>{
  const p=jugador();p.ground=false;
  const w={ray:()=>.45,free:()=>false};
  const f=(t,k,l)=>salto(p,w,t,k,true,1,l,0,1);
  assert.ok(!f(1,true,0));w.free=()=>true;assert.ok(f(1.1,true,0));
  p.vel.y=0;f(2,false,1);assert.ok(!f(2.1,true,1));
  Object.assign(p,{jl:false,apoyo:false});
  assert.ok(salto(p,w,3,true,true,0,1,0,1));assert.ok(p.vel.x<0);
});
