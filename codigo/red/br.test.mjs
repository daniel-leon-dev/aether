import test from 'node:test';
import assert from 'node:assert/strict';
import {isla} from '../src/isla.js';
import {invNuevo,mete,saca,caben,peso,capacidad,MOCHILA,suministro} from '../src/botin.js';

test('la isla de Batalla real sale igual con la misma semilla y tiene pueblos, casas y vehiculos',()=>{
  const a=isla(4207,4),b=isla(4207,4);
  assert.equal(a.pueblos.length,b.pueblos.length);
  assert.deepEqual(a.pueblos.map(p=>p.n),b.pueblos.map(p=>p.n));
  assert.ok(a.pueblos.length>=4);
  assert.ok(a.edificios.length>40);
  assert.ok(a.vehiculos.length>=8);
  // hay coches de sobra: unos 2 por cada 3 bots en la isla grande y casi 1 por bot en la pequeña
  assert.ok(a.vehiculos.length>=60);
  assert.ok(isla(4207,8).vehiculos.length>=80)// el resto salen al montar el paisaje: los coches del arcen y de las calles que se conducen;
  for(const e of a.edificios)assert.ok(Math.abs(e.x)<a.half&&Math.abs(e.z)<a.half);
});

test('la mochila limita lo que cabe por peso y crece con el nivel',()=>{
  const inv=invNuevo();
  assert.equal(capacidad(inv),MOCHILA[0]);
  const n=caben(inv,'556',1000);
  assert.ok(n>0&&n<1000);
  mete(inv,'556',n);
  assert.equal(caben(inv,'556',10),0);
  assert.ok(peso(inv)<=capacidad(inv));
  inv.mochila=3;
  assert.ok(caben(inv,'556',10)===10);
  assert.equal(saca(inv,'556',n+50),n);
  assert.equal(inv.b['556'],undefined);
});

test('la caja de suministros trae un arma con mira y algo mas',()=>{
  const L=suministro(()=>.3);
  assert.equal(L[0].k,'arma');
  assert.ok(L[0].a.cfg.optic);
  assert.ok(L.length>1);
});
