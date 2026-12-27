import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {recuerda,rodea,instinto} from '../src/instinto.js';
test('el asaltante cambia de entrada tras dos bajas en el mismo sitio',()=>{
  const rival={pos:new Vector3(12,0,0)},e={bi:0,pos:new Vector3(),last:rival.pos.clone(),lastT:1,caza:rival};
  const w={nodeAt:p=>p,path:(a,b)=>[a,b]};
  recuerda(e,rival,1);
  assert.equal(rodea(e,w,2),null);
  recuerda(e,rival,5);
  e.lastT=6;
  rival.pos.z=30;
  assert.equal(Math.abs(rodea(e,w,7)[1].z),8);
  assert.equal(rodea(e,w,8),null);
  e.lastT=60;
  assert.equal(rodea(e,w,61),null);
});
test('el flanqueador prueba el otro lado y respeta rutas bloqueadas',()=>{
  const e={bi:1,pos:new Vector3(),last:new Vector3(10,0,0),lastT:0};
  assert.ok(instinto({bi:2}).distancia>instinto(e).distancia);
  const w={nodeAt:p=>p,path:(a,b)=>b.z<0?[a,b]:null};
  assert.equal(rodea(e,w,1)[1].z,-5);
  e.lastT=2;
  assert.equal(rodea(e,{...w,path:()=>null},3),null);
});
