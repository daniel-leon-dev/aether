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
