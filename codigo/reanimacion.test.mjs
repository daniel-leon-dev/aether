import test from 'node:test';
import assert from 'node:assert/strict';
import {iniciarAyuda,recibirAyuda,enReanimacion,desangrar} from './src/reanimacion.js';

function partida(){
  const m=[1,2,3].map(ni=>({ni,team:0,alive:true,pos:{x:0,y:0,z:0},vel:{x:0,z:0},cae:ni!==1,hp:20}));
  const g={p:m[0],br:{t:1,equipos:[{m}]}};
  return {g,p:m[0],a:m[1],b:m[2]};
}
test('Se pausa desde el primer instante y se reanuda al soltar F',()=>{
  const {g,p,a}=partida();
  a.hp=.1;
  iniciarAyuda(g.br,p,a,.1);
  a.salva=enReanimacion(g,a);
  desangrar(a,9,30);
  assert.equal(a.hp,.1);
  iniciarAyuda(g.br,p,null,.1);
  a.salva=enReanimacion(g,a);
  desangrar(a,.1,30);
  assert.equal(a.hp,0);
  assert.equal(g.br.reanima,0);
});
test('La pausa y el progreso pertenecen a un solo compañero',()=>{
  const {g,p,a,b}=partida();
  iniciarAyuda(g.br,p,a,6);
  assert.ok(!enReanimacion(g,b));
  iniciarAyuda(g.br,p,b,.1);
  assert.equal(g.br.reanima,.1);
  assert.ok(!enReanimacion(g,a));
  assert.ok(enReanimacion(g,b));
  p.pos.x=3;
  assert.ok(!enReanimacion(g,b));
});
for(const tipo of ['rem','aj'])test('La ayuda por red caduca o se cancela · '+tipo,()=>{
  const {g,p,a}=partida();g.p=a;p[tipo]=true;
  recibirAyuda(p,a.ni,1,.4);
  assert.ok(enReanimacion(g,a));
  recibirAyuda(p,0,1,.4);
  assert.ok(!enReanimacion(g,a));
  recibirAyuda(p,a.ni,1,.4);
  g.br.t=1.5;
  assert.ok(!enReanimacion(g,a));
});
