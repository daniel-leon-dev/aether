import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../src/util.js';
import {stats,danoImpacto,canAttach} from '../src/weapons.js';
globalThis.location={protocol:'file:'};
const {Game,danoFilo}=await import('../src/game.js');
const {D}=await import('../src/duelo.js');

test('las tres secundarias tienen funciones distintas en ambos modos',()=>{
  for(const val of [true,false]){
    const [auto,filo,posta]=['brisa','filo','posta'].map(id=>stats(id,{},val));
    assert.ok(auto.auto&&auto.mag===18&&auto.slot===2);
    assert.ok(stats('brisa',{esp:'rafaga'},val).rof>auto.rof);
    assert.ok(filo.sup&&filo.hoja&&filo.mag===3&&filo.slot===2);
    assert.ok(!canAttach('filo','optic')&&!canAttach('posta','carg'));
    const vida=val?150:75;
    assert.ok(['head','body','leg'].every(z=>danoImpacto(filo,8,z)>=vida));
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
    g.trace=()=>({hit:true,e:{hp:175,max:175},part:'leg',d:.1});
    g.projectiles(.05);
    assert.equal(g.nades.length,0);
    if(rem)D.x(g,by,{n:1,r:3,p:[0,0,0]});
  }
  assert.equal(impactos.length,1);
  assert.ok(impactos[0]>=175+100,'mata aunque el rival lleve chaleco y blindaje');
});

test('Filo mata de un golpe a cualquiera, tambien a zombis con coraza y jefes',()=>{
  for(const val of [true,false])for(const parte of ['head','body','leg']){
    const s=stats('filo',{},val);
    for(const vida of [75,150,175])assert.ok(danoFilo(s,{hp:vida,max:vida},parte)*.8>=vida+50);
    for(const vida of [100,2500,40000])assert.ok(danoFilo(s,{z:1,hp:vida,max:vida},parte)*.42>=vida);
  }
});

test('Matador, Avispa y Bengala son secundarias con un papel propio',()=>{
  for(const val of [true,false]){
    const vida=val?150:75,[mat,avi,ben,p19]=['matador','avispa','bengala','p19'].map(id=>stats(id,{},val));
    assert.ok([mat,avi,ben].every(s=>s.slot===2));
    // el revolver mata de un tiro a la cabeza y de dos al cuerpo a media distancia, y atraviesa
    assert.ok(danoImpacto(mat,20,'head')>=vida&&2*danoImpacto(mat,20,'body')>=vida&&mat.perf===1);
    // la pistola ametralladora remata antes que la P-19 de cerca
    const ttk=(s,d)=>(Math.ceil(vida/danoImpacto(s,d,'body'))-1)*60/s.rof;
    assert.ok(avi.auto&&ttk(avi,6)<ttk(p19,6));
    assert.ok(ben.virote&&ben.fuego>0&&ben.rad>0);
  }
});

test('la explosión de la Bengala deja ardiendo a los rivales, no a quien dispara',()=>{
  const g=Object.create(Game.prototype),dueño={alive:true,player:true,pos:new THREE.Vector3(9,0,0),team:-1},rival={alive:true,pos:new THREE.Vector3(0,0,0),team:-1};
  Object.assign(g,{ents:[dueño,rival],p:{shake:0},cam:{position:new THREE.Vector3(30,0,0)},fx:{boom(){}},mancha(){},w:{los:()=>true},damage(){}});
  g.explode(new THREE.Vector3(0,1,0),dueño,stats('bengala',{},false));
  assert.ok(rival.qm>0&&rival.qb===dueño&&rival.qs.fuego>0);
  assert.ok(!dueño.qm);
});
