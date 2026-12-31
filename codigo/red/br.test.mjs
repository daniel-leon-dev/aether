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

test('Reconectar restaura las cajas de botín sin duplicarlas ni reponer lo saqueado',async t=>{
  globalThis.location={protocol:'file:'};
  const {Red}=await import('../src/brred.js'),{net}=await import('../src/duelo.js');
  const {BR}=await import('../src/br.js'),{Suelo}=await import('../src/botin.js');
  const {Scene,Vector3}=await import('three');
  const host=net.host,manda=net.manda;
  t.after(()=>{net.host=host;net.manda=manda;});
  let foto;
  net.manda=m=>{foto=JSON.parse(JSON.stringify(m));};
  function partida(){
    const scene=new Scene(),suelo=new Suelo(scene);
    suelo.pon({id:1,k:'botiquin',n:3,x:0,y:0,z:0});
    return {p:{pos:new Vector3()},w:{scene,boxes:[],suelo:()=>0},br:{veh:[],suelo,cajas:[],semilla:new Set([1])}};
  }
  const a=partida(),b=partida();
  const caja=BR.dejaCaja(a,a.p.pos,[{k:'botiquin',n:2},{k:'gasolina',n:1}],'Suministro',null,3000000);
  a.br.suelo.quita(caja.ids[1]);
  a.br.suelo.todos.get(1).n=1;
  Red.cuenta(a,a.br.suelo.todos.get(1));
  net.host=true;Red.foto(a);net.host=false;
  for(let i=0;i<2;i++)Red.rx.bfoto(b,null,foto);
  assert.equal(b.br.cajas.length,1);
  const c=BR.cajaCerca(b);
  assert.equal(c.n,'Suministro');assert.equal(c.m.parent,b.w.scene);
  assert.deepEqual(c.ids,[3000000]);
  assert.equal(b.br.suelo.todos.get(1).n,1);
  assert.equal(b.br.suelo.todos.get(3000000).n,2);
});
