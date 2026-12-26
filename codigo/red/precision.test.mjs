import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,RETIRADAS,ESP,stats,devuelve} from '../src/weapons.js';
import {THREE} from '../src/util.js';
globalThis.location={protocol:'file:'};
const mem={'aether-partida-v1':JSON.stringify({gold:100,w:['aether','vectra','boreal','awp'],eq:['boreal','vectra'],
  cfg:{boreal:{optic:'x4'}},wp:{boreal:{p:['x4','pluma'],s:['fabrica','oro'],c:['dados'],k:3},awp:{p:[],s:[],c:[],k:9}}})};
globalThis.localStorage={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v;}};
const {S}=await import('../src/save.js');
const {Game}=await import('../src/game.js');

const dispara=(id,esp,val,n=4)=>{
  const g=Object.create(Game.prototype),dados=[];
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  g.ents=Array.from({length:n},(_,i)=>({alive:true,pos:V(0,0,-5-i*3),h:1.8,yaw:0,i}));
  g.w={ray:()=>Infinity};g.enemies=()=>true;g.p={alive:false};g.z=null;
  g.fx={hitBody(){},tracer(){},seg(){}};
  g.damage=(e,q)=>{dados.push([e.i,q]);e.alive=false;};
  g.shoot({player:false,vel:V(0,0,0)},V(0,1.2,0),V(0,0,-1),stats(id,{esp},val),V(0,1.2,0));
  return dados;
};
test('todas las armas de precisión atraviesan a todos los rivales en línea, con cualquier pieza',()=>{
  const ids=Object.keys(WEAPONS).filter(id=>WEAPONS[id].cls==='precisión');
  assert.equal(ids.length,5);
  for(const id of ids)for(const val of [true,false])for(const esp of [undefined,...Object.keys(ESP[id])]){
    const d=dispara(id,esp,val);
    assert.deepEqual(d.map(x=>x[0]),[0,1,2,3],id+' '+esp);
    assert.ok(d.every((x,i)=>!i||x[1]<d[i-1][1]),id);
  }
  assert.equal(dispara('ak47',undefined,false).length,1);
});
test('las armas retiradas no quedan en el juego y se devuelve lo pagado',()=>{
  for(const id in RETIRADAS)assert.ok(!Object.hasOwn(WEAPONS,id)&&!ESP[id],id);
  assert.deepEqual(S.w,['aether','vectra','awp']);
  assert.deepEqual(S.eq,['aether','vectra']);
  assert.ok(!S.wp.boreal&&!S.cfg.boreal);
  assert.equal(S.wp.awp.k,9);
  // arma 4800, mira 900 y pieza 2500 (por 1,8), baño de oro 3000 y dados 500
  assert.equal(devuelve('boreal',{p:['x4','pluma'],s:['fabrica','oro'],c:['dados']}),4800+1600+4500+3000+500);
  assert.equal(S.gold,100+14400);
});
