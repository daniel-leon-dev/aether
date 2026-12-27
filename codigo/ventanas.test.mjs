import test from 'node:test';
import assert from 'node:assert/strict';
import {Isla} from './src/isla.js';
import {damp} from './src/util.js';

const w=new Isla({semilla:42,km:4,mode:'br',half:{x:2048,z:2048}},0).build();
for(const tipo of ['casa','cabana']){
  const casa=w.edificios.find(e=>e.tipo===tipo&&e.r===0&&e.pueblo>=0);
  const frente=casa.z+(tipo==='casa'?4:2.5);
  for(const fps of [30,60,120])for(const sentido of [-1,1]){
    test(tipo+' · ventana desde parado a '+fps+' FPS, dirección '+sentido,()=>{
      const pos={x:casa.x+(tipo==='casa'?2.4:1.5),y:casa.y,z:frente+(sentido<0?.36:-.66)};
      const p={pos,vel:{x:0,y:7,z:0},ground:false,player:true,h:1.8,r:.35};
      for(let i=0;i<fps*.65;i++){
        p.vel.z=damp(p.vel.z,sentido*(p.crouch?2.7:5),p.ground?13:2.2,1/fps);
        w.move(p,1/fps);
      }
      assert.ok(sentido*(pos.z-frente+.15)>.5,'Posición relativa '+(pos.z-frente));
    });
  }
}
