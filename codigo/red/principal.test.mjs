import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location={protocol:'file:'};
const {Game}=await import('../src/game.js');
const {equipaEspecial,especiales}=await import('../src/especiales.js');
const partida=()=>Object.assign(Object.create(Game.prototype),{
  p:{alive:true,slot:1,am:[]},killcam:{},eq:()=>['aether','vectra'],
  equip(){this.p.id=this.en(this.p.slot);}
});
test('1 selecciona una sola principal y 2 conserva la secundaria',()=>{
  const g=partida();
  for(const id of ['bastion',...Object.keys(especiales),null]){
    equipaEspecial(g,id);
    g.swap(0);assert.equal(g.p.id,id||'aether');
    g.swap(2);assert.equal(g.p.ant,0);
    g.swap(g.p.ant);assert.equal(g.p.id,id||'aether');
    g.swap(1);assert.equal(g.p.id,'vectra');
    g.swap(3);g.swap(4);assert.equal(g.p.id,'vectra');
  }
});
test('cambiar de principal conserva las cargas gastadas durante la vida',()=>{
  const g=partida();
  equipaEspecial(g,'m79');g.p.am[4].n=0;
  equipaEspecial(g,'bastion');assert.equal(g.p.am[4],undefined);
  equipaEspecial(g,'m79');assert.equal(g.p.am[4].n,0);
  g.z={};g.swap(0);assert.equal(g.p.id,'aether');
});
