import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
globalThis.location={protocol:'file:'};
const {clases,grado,activaClase,activo}=await import('../src/clases.js');
function partida(rol){
  const p={rol,pos:new Vector3(),hp:60,max:100,alive:true,am:[],nades:1};
  return {p,t:3,ents:[p],enemies:(a,b)=>!!b.rival,state:'play',ui:{toast(){},ammo(){}},w:{los:()=>true}};
}
test('rangos independientes con límite de cinco',()=>{
  const cuenta={historialClase:{asalto:51}};
  assert.equal(grado('asalto',cuenta).nivel,5);assert.equal(grado('medico',cuenta).nivel,1);
});
test('Asalto · duración y recarga independientes',()=>{
  const g=partida('asalto');activaClase(g);assert.equal(g.p.hp,90);assert.ok(activo(g,'asalto'));
  g.t+=7;activaClase(g);assert.equal(g.p.hp,90);assert.ok(!activo(g,'asalto'));
});
test('Médico · cura en radio a aliados y respeta equipos',()=>{
  const g=partida('medico'),aliado={alive:true,hp:10,max:100,pos:new Vector3(1,0,0)},rival={...aliado,rival:true};
  g.ents.push(aliado,rival);activaClase(g);assert.equal(aliado.hp,65);assert.equal(rival.hp,10);
  assert.equal(g.p.hp,100);
});
test('Ingeniero · distingue torretas aliadas y enemigas',()=>{
  const g=partida('ingeniero'),o={k:'torreta',by:g.p,p:g.p.pos,fin:12};
  g.racha={obj:[o,{...o,by:{rival:true}}]};activaClase(g);
  assert.deepEqual(g.racha.obj.map(x=>x.fin),[20,g.t]);assert.equal(g.p.coraza,25);
});
test('Reconocimiento · solo marca enemigos dentro del alcance',()=>{
  const g=partida('recon'),e={alive:true,rival:true,pos:new Vector3(39,0,0)};
  g.ents.push(e,{...e,pos:new Vector3(43,0,0)});activaClase(g);
  assert.equal(e.marca,11);assert.ok(!g.ents[2].marca&&!g.p.marca);
});
test('Apoyo · una recarga por caja y retirada a los 18 segundos',async()=>{
  const {recoge}=await import('../src/clases.js'),g=partida('apoyo');
  g.cajas=[];g.w.scene={add(){}};g.ui.ammo=()=>{};g.p.ground=true;
  g.p.am=[{n:0}];g.eq=()=>['arma'];g.est=()=>({mag:20});
  activaClase(g);recoge(g);assert.equal(g.p.am[0].n,20);
  g.p.am[0].n=3;recoge(g);assert.equal(g.p.am[0].n,3);
  g.t+=19;recoge(g);assert.equal(g.cajas.length,0);
});
test('Juggernaut · consume el blindaje antes de quitar vida',async()=>{
  const {absorbeClase}=await import('../src/clases.js'),g=partida('juggernaut');
  activaClase(g);assert.equal(absorbeClase(g.p,60),0);assert.equal(absorbeClase(g.p,40),25);
  assert.equal(g.p.coraza,0);
});
test('Infiltrado · silencio de 12 segundos sin renovar antes de tiempo',()=>{
  const g=partida('infiltrado');activaClase(g);g.t+=11;
  assert.ok(activo(g,'infiltrado'));activaClase(g);g.t+=1;assert.ok(!activo(g,'infiltrado'));
});
test('Demoliciones · respeta límites y no repone pistolas',()=>{
  const g=partida('demoliciones');g.p.nades=5;g.p.especial='duales';g.p.am[4]={n:1};
  activaClase(g);assert.equal(g.p.nades,6);assert.equal(g.p.am[4].n,1);
  g.t+=40;g.p.especial='c4';g.est=()=>({mag:2});activaClase(g);assert.equal(g.p.am[4].n,2);
});
test('Platino desbloquea la mejora de cada clase y conserva la recarga de Oro',async()=>{
  const {S}=await import('../src/save.js'),antes=S.historialClase;
  try{
    S.historialClase={asalto:30,juggernaut:30};
    const g=partida('asalto');activaClase(g);
    assert.equal(g.p.poder,g.t+8);assert.equal(g.p.listo,g.t+28*.9);
    const j=partida('juggernaut');activaClase(j);assert.equal(j.p.coraza,90);
    const i=partida('ingeniero');activaClase(i);assert.equal(i.p.coraza,25);
  }finally{S.historialClase=antes;}
});
