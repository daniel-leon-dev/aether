import test from 'node:test';
import assert from 'node:assert/strict';
import {invNuevo,armaNueva,mete,CALIBRE,MUN,nombreObjeto} from './src/botin.js';
import {mejora,saquear,comparar,municionAutomatica} from './src/saqueo.js';

test('La protección debe mejorar incluso con desgaste',()=>{
  const inv=invNuevo();inv.casco={lv:2,dur:100};
  assert.ok(!mejora(inv,{k:'casco',lv:3,dur:1}));
  assert.ok(mejora(inv,{k:'casco',lv:2,dur:120}));
  assert.ok(!mejora(inv,{k:'casco',lv:1,dur:80}));
});
test('Primero mochila y armas, después accesorios y munición compatible',()=>{
  const inv=invNuevo();mete(inv,'venda',30);
  const lista=[{k:'mun',m:'556',n:120},{k:'mun',m:'762',n:10},{k:'punto'},{k:'arma',a:armaNueva('m4a1',15)},{k:'mochila',lv:2}];
  const pasos=[];
  saquear(inv,lista,(o,plan)=>{
    pasos.push(o.k);
    if(o.k==='mochila')inv.mochila=o.lv;
    if(o.k==='arma')inv.armas[plan.slot]=o.a;
    if(o.k==='mun')assert.equal(plan.n,90);
    return true;
  });
  assert.deepEqual(pasos,['mochila','arma','punto','mun']);
});
test('Conserva las armas configuradas y respeta el peso disponible',()=>{
  const inv=invNuevo();inv.armas=[armaNueva('m4a1',20),armaNueva('ak47',25)];
  inv.armas[0].cfg.optic='x4';
  assert.ok(!mejora(inv,{k:'arma',a:armaNueva('m4a1',30)}));
  assert.ok(!mejora(inv,{k:'arma',a:armaNueva('awp',5)}));
  mete(inv,'venda',29);
  assert.equal(mejora(inv,{k:'mun',m:'556',n:30}).n,4);
});

test('Las etiquetas distinguen mejoras, equivalencias y alternativas',()=>{
  const inv=invNuevo();
  inv.mochila=2;
  inv.armas=[armaNueva('m4a1',28),armaNueva('ak47',20)];
  for(const [o,estado] of [
    [{k:'mochila',lv:1},'↓ Peor'],
    [{k:'mochila',lv:3},'↑ Mejor'],
    [{k:'arma',a:armaNueva('ak47',20)},'= Igual'],
    [{k:'arma',a:armaNueva('awp',5)},'↔ Alternativa'],
    [{k:'mun',m:'9mm',n:10},'Incompatible'],
    [{k:'mun',m:'762',n:10},'＋ Útil']
  ]){
    assert.equal(comparar(inv,o),estado);
    assert.equal(!!mejora(inv,o),/^[↑＋]/.test(estado));
  }
});

test('El nombre de cada arma de la isla muestra su munición',()=>{
  for(const [id,cal] of Object.entries(CALIBRE)){
    const etiqueta=nombreObjeto({k:'arma',a:armaNueva(id)});
    assert.ok(etiqueta.endsWith(' · '+(cal?MUN[cal].n:'Bengalas')),id);
  }
});

test('Recoge munición del arma activa incluso con tres cajas y poco espacio',()=>{
  const inv=invNuevo();inv.armas[0]=armaNueva('m4a1',15);
  mete(inv,'556',119);
  const caja={m:'556',n:30};
  assert.ok(municionAutomatica(inv,caja,'556'));
  assert.ok(!municionAutomatica(inv,{m:'762',n:5},'556'));
  mete(inv,'556',1);
  assert.ok(!municionAutomatica(inv,caja,'556'));
});
