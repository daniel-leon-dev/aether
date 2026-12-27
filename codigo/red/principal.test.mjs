import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location={protocol:'file:'};
const {Game}=await import('../src/game.js');
const especialesMod=await import('../src/especiales.js'),{equipaEspecial,especiales}=especialesMod;
const partida=()=>Object.assign(Object.create(Game.prototype),{
  p:{alive:true,slot:1,am:[]},killcam:{},eq:()=>['aether','vectra'],
  equip(){this.p.id=this.en(this.p.slot);}
});
test('cada especial va en su hueco: 1 cambia la principal y 2 la secundaria',()=>{
  const g=partida(),{huecoEspecial}=especialesMod;
  const principales=['bastion',...Object.keys(especiales).filter(id=>huecoEspecial(id)===1)];
  const secundarias=Object.keys(especiales).filter(id=>huecoEspecial(id)===2);
  assert.deepEqual(secundarias.sort(),['balistico','c4','claymore','duales','taser','tomahawk']);
  for(const id of [...principales,null]){
    equipaEspecial(g,id,1);
    g.swap(0);assert.equal(g.p.id,id||'aether');
    g.swap(2);assert.equal(g.p.ant,0);
    g.swap(g.p.ant);assert.equal(g.p.id,id||'aether');
    g.swap(1);assert.equal(g.p.id,'vectra');
    g.swap(3);g.swap(4);assert.equal(g.p.id,'vectra');
  }
  // con una especial principal puesta, la secundaria especial se lleva a la vez
  equipaEspecial(g,'m79');
  for(const id of [...secundarias,null]){
    equipaEspecial(g,id,2);
    g.swap(1);assert.equal(g.p.id,id||'vectra');
    g.swap(2);assert.equal(g.p.ant,1);
    g.swap(g.p.ant);assert.equal(g.p.id,id||'vectra');
    g.swap(0);assert.equal(g.p.id,'m79');
  }
  // una especial no entra en el hueco que no es el suyo
  equipaEspecial(g,'taser',1);assert.equal(g.p.principal,0);
  equipaEspecial(g,'arco',2);assert.equal(g.p.secundaria,1);
});
test('las dos especiales gastan cargas por separado',()=>{
  const g=partida();
  equipaEspecial(g,'arco');equipaEspecial(g,'c4');
  g.p.am[4].n=0;assert.equal(g.p.am[5].n,2);
  equipaEspecial(g,null,2);assert.equal(g.p.am[5],undefined);assert.equal(g.p.am[4].n,0);
});
test('cambiar de principal conserva las cargas gastadas durante la vida',()=>{
  const g=partida();
  equipaEspecial(g,'m79');g.p.am[4].n=0;
  equipaEspecial(g,'bastion');assert.equal(g.p.am[4],undefined);
  equipaEspecial(g,'m79');assert.equal(g.p.am[4].n,0);
  g.z={};g.swap(0);assert.equal(g.p.id,'aether');
});
