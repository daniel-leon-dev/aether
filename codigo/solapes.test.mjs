import test from 'node:test';
import assert from 'node:assert/strict';
import {isla} from './src/isla.js';
// huella [ancho, fondo] de cada tipo (la misma que usan las siluetas de lejos); r impar la gira 90 grados
const DIM={terminal:[23,13],radar:[10,21],casa:[10,8],casagrande:[12,10],bloque:[14,10],escuela:[24,14],central:[26,18],cabana:[6,5],nave:[18,12],hangar:[24,16],barracon:[16,8],torre:[4,4]};
test('En la Batalla real ningún edificio se monta sobre otro (casas, naves, cabañas...)',()=>{
  for(const[seed,km]of[[1,8],[7,8],[123,8],[5,4],[99,4]]){const G=isla(seed,km),E=G.edificios.map(e=>{let[w,d]=DIM[e.tipo]||[8,8];if(e.r&1)[w,d]=[d,w];return{...e,w,d};});
    const malos=[];for(let i=0;i<E.length;i++)for(let j=i+1;j<E.length;j++){const a=E[i],b=E[j];if(Math.abs(a.x-b.x)<(a.w+b.w)/2-.01&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.01)malos.push(`${a.tipo}+${b.tipo} en ${a.x|0},${a.z|0}`);}
    assert.equal(malos.length,0,`isla ${seed} (${km} km): ${malos.slice(0,6).join('; ')}`);}
});

import {Isla,construye} from './src/isla.js';
test('La prisión y el supermercado se conectan con pueblos distintos y salidas despejadas',()=>{
  for(const km of [4,8]){
    const w=new Isla({});w.gen=isla(5,km);w.modo='cajas';w.ventanas=[];w.trozo={};
    const red=w.gen.edificios.filter(e=>e.local);
    assert.deepEqual(red.slice(0,2).map(e=>e.local),['Prisión','Supermercado']);
    assert.ok(red.length>2);
    assert.equal(new Set(red.map(e=>e.pueblo)).size,red.length);
    for(const e of red){
      const o=construye(w,e,5),[x,y,z]=e.boca;
      assert.ok(o.sp.length>=2);
      assert.ok(!w.boxes.some(b=>b.x0<x+.35&&b.x1>x-.35&&b.z0<z+.35&&b.z1>z-.35&&b.y0<y+1.8&&b.y1>y+.1));
    }
  }
});

import {paisaje} from './src/paisaje-br.js';
test('Destinos separados, suelo nivelado e isla del tesoro ocasional',()=>{
  for(const [semilla,km] of [[6,4],[33,8],[17,4],[5,8]]){
    const G=isla(semilla,km);paisaje(G);
    assert.equal(G.destinos.length,semilla%3===0?12:11);
    for(const a of G.destinos){
      for(const b of G.destinos)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>a.R+b.R);
      if(a.id===0)assert.ok(G.alto(a.x,a.z)<0);
      else assert.ok(Math.abs(a.y-G.alto(a.x+10,a.z-10))<.1);
    }
  }
});
