import test from 'node:test';
import assert from 'node:assert/strict';
import {SEIS} from './src/seis.js';
import {World} from './src/world.js';

const mundo=new World(SEIS.find(m=>m.id==='fundicion'),0).build();
for(const lado of [-1,1])for(const sentido of [-1,1]){
  test(`La Colada permite rodear el contenedor junto a la bandera (lado ${lado}, sentido ${sentido})`,()=>{
    // Recorrer el perímetro y el interior del contenedor sin saltar.
    const ruta=[[-20.05,-8],[-20.05,-14.2],[-12,-14.2],[-12,-10.35],[-20.05,-10.35],[-20.05,-12.3],[-12,-12.3]];
    if(sentido<0)ruta.reverse();
    const e={pos:{x:lado*ruta[0][0],y:0,z:lado*ruta[0][1]},vel:{x:0,y:0,z:0},r:.36,h:1.8,ground:true};
    for(const [x,z] of ruta.slice(1)){
      e.vel.x=lado*x-e.pos.x;
      e.vel.z=lado*z-e.pos.z;
      for(let i=0;i<60;i++)mundo.move(e,1/60);
      assert.ok(Math.hypot(e.pos.x-lado*x,e.pos.z-lado*z)<.01,`Paso bloqueado hacia ${x}, ${z}`);
    }
  });
}
