import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Vector3,Quaternion} from 'three';

// Sustituimos el audio y la conexión para jugar sin navegador.
const bundle=await build({entryPoints:['src/rachas.js'],bundle:true,write:false,format:'cjs',
  plugins:[{name:'sin-navegador',setup(b){
    b.onResolve({filter:/^\.\/(audio|duelo)\.js$/},args=>({path:args.path,namespace:'dobles'}));
    b.onLoad({filter:/.*/,namespace:'dobles'},()=>({contents:'export const sfx={ui(){},beep(){}},D={racha(){}};'}));
  }}]});
const mod={};
new Function('module',bundle.outputFiles[0].text)(mod);
const {Ra}=mod.exports;
function partida(){
  const g={p:{alive:true,streak:0},t:0,state:'play',killcam:{},ui:{toast(){}}};
  Ra.start(g);
  return g;
}

test('cada vida permite ganar otra carga y el blindaje solo absorbe 50',()=>{
  const g=partida();
  for(let vida=0;vida<2;vida++){
    for(let i=1;i<=8;i++)Ra.baja(g,i);
    Ra.muerte(g);
  }
  assert.deepEqual(g.racha.tengo,{radar:2,mortero:2,blindaje:2});
  Ra.usa(g,'blindaje');
  assert.equal(Ra.absorbe(g,35),0);
  Ra.usa(g,'blindaje');
  assert.equal(g.racha.tengo.blindaje,1);
  assert.equal(Ra.absorbe(g,25),10);
  assert.equal(Ra.absorbe(g,8),8);
  Ra.usa(g,'blindaje');
  Ra.muerte(g);
  assert.equal(g.racha.blindaje,0);
  assert.equal(g.racha.tengo.radar,2);
  Ra.start(g);
  assert.equal(g.racha.tengo.radar,0);
});

test('el radar conserva la reserva durante 20 segundos',()=>{
  const g=partida();
  g.racha.tengo.radar=2;
  Ra.usa(g,'radar');
  g.t=19;
  Ra.usa(g,'radar');
  assert.equal(g.racha.tengo.radar,1);
  g.t=20;
  Ra.usa(g,'radar');
  assert.equal(g.racha.radar,40);
});

test('un blanco inválido conserva la carga incluso durante otro ataque',()=>{
  const g=partida();
  g.cam={position:new Vector3(),quaternion:new Quaternion()};
  g.trace=()=>({hit:true,d:15});
  g.w={ray:()=>1};
  g.racha.tengo.mortero=2;
  Ra.usa(g,'mortero');
  assert.equal(g.racha.caen.length,6);
  g.w.ray=()=>12;
  Ra.usa(g,'mortero');
  assert.equal(g.racha.tengo.mortero,1);
});

test('no hay rachas en zombis, campo de tiro o duelo por rondas',()=>{
  for(const modo of ['z','campo','uno']){
    const g=partida();
    g[modo]={};
    Ra.start(g);
    assert.equal(g.racha,null);
    assert.equal(Ra.absorbe(g,20),20);
  }
});
