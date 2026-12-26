import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../src/util.js';
import {stats,danoImpacto,canAttach} from '../src/weapons.js';
globalThis.location={protocol:'file:'};
const {Game}=await import('../src/game.js');
const {D}=await import('../src/duelo.js');

test('las tres secundarias tienen funciones distintas en ambos modos',()=>{
  for(const val of [true,false]){
    const [auto,filo,posta]=['brisa','filo','posta'].map(id=>stats(id,{},val));
    assert.ok(auto.auto&&auto.mag===18&&auto.slot===2);
    assert.ok(stats('brisa',{esp:'rafaga'},val).rof>auto.rof);
    assert.ok(filo.sup&&filo.hoja&&filo.mag===3&&filo.slot===2);
    assert.ok(!canAttach('filo','optic')&&!canAttach('posta','carg'));
    const vida=val?150:100;
    assert.ok(danoImpacto(filo,8,'head')>=vida&&danoImpacto(filo,8,'body')<vida);
    assert.ok(posta.slot===2&&posta.mag===2&&posta.pel*danoImpacto(posta,3,'body')>=vida);
    assert.ok(posta.pel*danoImpacto(posta,12,'body')<vida);
  }
});

test('Filo cae, impacta una vez y desaparece sin explosión local o remota',()=>{
  const g=Object.create(Game.prototype), impactos=[];
  g.ents=[];
  g.damage=(_,q)=>impactos.push(q);
  g.fx={hitBody(){}};
  g.explode=()=>assert.fail('un cuchillo no explota');
  g.trace=()=>({hit:false});
  for(const rem of [false,true]){
    const by={rem},m=new THREE.Group(),s=stats('filo',{},true);
    const n={r:3,id:1,m,by,s,t:3,p:new THREE.Vector3(),v:new THREE.Vector3(0,0,-36)};
    g.nades=[n];
    g.trace=()=>({hit:false});
    g.projectiles(.05);g.projectiles(.05);
    assert.ok(n.p.y<0&&n.p.z< -3);
    g.trace=()=>({hit:true,e:{},part:'body',d:.1});
    g.projectiles(.05);
    assert.equal(g.nades.length,0);
    if(rem)D.x(g,by,{n:1,r:3,p:[0,0,0]});
  }
  assert.deepEqual(impactos,[95]);
});
