import test from 'node:test';
import assert from 'node:assert/strict';
import {World} from '../src/world.js';
import {THREE} from '../src/util.js';
import {rutas,refugio,asalto} from '../src/parkour.js';
globalThis.location={protocol:'file:'};
const {Z}=await import('../src/zombis.js');
const {RUINAS_Z}=await import('../src/ciudad.js');
const {Game}=await import('../src/game.js');
const w=new World(RUINAS_Z,1).build();
w.nav();
const V=(...a)=>new THREE.Vector3(...a);
const actor=q=>({pos:V(q.x,q.y,q.z),vel:V(),r:.36,h:1.8,ground:true,alive:true,ads:0,tag:0,slide:0,st:{mv:1,ads:.2}});
// Ejercitar las teclas reales hasta el paso de física sin necesitar WebGL ni el HUD.
function paso(g,dt){
  const fin=Symbol();
  g.t=(g.t??0)+dt;
  g.w={ray:w.ray.bind(w),free:w.free.bind(w),move(p,d){w.move(p,d);throw fin;}};
  try{Game.prototype.player.call(g,dt,true);}catch(e){if(e!==fin)throw e;}
}
for(const ruta of rutas)for(const fps of [30,60,120])test(ruta.nombre+' a '+fps+' FPS',()=>{
  const p=actor(ruta.puntos[0]),g={p,keys:{},state:'play',z:{per:{}},gear:()=>false,def:{}};
  for(const [i,q] of ruta.puntos.slice(1).entries()){
    const dist=()=>Math.hypot(q.x-p.pos.x,q.z-p.pos.z);
    const inicio=dist();
    let salto=false;
    for(let n=0;n<fps*1.6;n++){
      p.yaw=Math.atan2(p.pos.x-q.x,p.pos.z-q.z);
      const pulsar=!salto&&inicio-dist()>=.58;
      if(pulsar)salto=true;
      g.keys={KeyW:dist()>.38,Space:pulsar};paso(g,1/fps);
      if(salto&&p.ground&&p.vel.length()<.05)break;
    }
    assert.ok(p.ground&&Math.abs(q.y-p.pos.y)<.02&&dist()<.8,'salto '+(i+1)+' '+p.pos.toArray());
  }
  assert.ok(refugio(w,p.pos));
});
for(const m of w.miradores)test('Asalto limitado en '+m.x+','+m.z,()=>{
  const g={t:1},e=actor(m.entrada),otro=actor(m.entrada);
  assert.ok(w.free(m.entrada.x,.01,m.entrada.z,.36,1.8));
  for(let i=0;i<330;i++){
    g.t+=1/60;
    for(const a of [e,otro]){asalto(g,a,m);w.move(a,1/60);}
    if(i<175)assert.equal(e.pos.y,0);
  }
  assert.ok(e.ground&&refugio(w,e.pos),String(e.pos.toArray()));assert.equal(otro.pos.y,0);
});
