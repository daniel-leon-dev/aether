import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
globalThis.location={protocol:'file:'};
const {clases,grado,activaClase,activo}=await import('../src/clases.js');
function partida(rol){
  const p={rol,pos:new Vector3(),hp:60,max:100,alive:true,am:[],nades:1};
  return {p,t:3,ents:[p],enemies:(a,b)=>!!b.rival,state:'play',ui:{toast(){}},w:{los:()=>true}};
}
test('rangos independientes con límite de cinco',()=>{
  const cuenta={historialClase:{asalto:51}};
  assert.equal(grado('asalto',cuenta).nivel,5);assert.equal(grado('medico',cuenta).nivel,1);
});
test('Asalto · duración y recarga independientes',()=>{
  const g=partida('asalto');activaClase(g);assert.equal(g.p.hp,90);assert.ok(activo(g,'asalto'));
  g.t+=7;activaClase(g);assert.equal(g.p.hp,90);assert.ok(!activo(g,'asalto'));
});
