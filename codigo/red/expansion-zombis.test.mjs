import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../src/util.js';
import {stats} from '../src/weapons.js';
import {S} from '../src/save.js';
import {cristales,rompe} from '../src/cristales.js';
globalThis.location={protocol:'file:'};
const {Z}=await import('../src/zombis.js');
const {Astral}=await import('../src/astral.js');
const {Historia}=await import('../src/historia.js');
const {Horda}=await import('../src/horda.js');
const v=(...args)=>new THREE.Vector3(...args);
function partida(){
  S.superviviente=null;
  const g={t:2,state:'play',z:{niv:{},pot:{},per:{},vivos:[],oro:1500,cerca:{t:'forja'},ronda:6},
    killcam:{},p:{alive:true,id:'p19',pos:v(),k:0},ui:{toast(){}},fx:{lamp(){}},equip(){}};
  Astral.start(g);return g;
}
test('las tres legendarias son exclusivas de Zombis y se pueden forjar',()=>{
  const g=partida();
  for(const [id,nombre,k] of [['eclipse','Singularidad',4],['mandibula','Leviatán',5],['ciclon','Tempestad',0]]){
    g.z.niv[id]=2;
    const s=Z.arma(g,stats(id),id);
    assert.equal(s.name,nombre+' ★★');assert.equal(s.elemento,k);
    assert.equal(stats(id).elemento,undefined);
  }
});
test('la infusión se cobra una vez y queda asociada al arma',()=>{
  const g=partida();
  Astral.tecla(g,6);Astral.tecla(g,7);assert.equal(g.z.oro,0);
  assert.equal(Z.arma(g,stats('p19'),'p19').elemento,1);
  g.z.oro=1500;Astral.tecla(g,7);assert.equal(g.z.oro,1500);
  g.p.id='cobra';g.z.oro=10;Astral.tecla(g,7);assert.equal(g.z.astral.elem.cobra,undefined);
});
test('el pulso se carga con 15 bajas y no lanza a los jefes',()=>{
  const g=partida();
  const enemigo=jefe=>({jefe,pos:v(1,0,1),vel:v()});
  g.z.vivos=[enemigo(false),enemigo(true)];
  for(let i=0;i<14;i++)Astral.baja(g,{},false,'p19');
  Astral.tecla(g,4);assert.equal(g.z.astral.carga,14);
  Astral.baja(g,{},true,'p19');Astral.tecla(g,4);
  assert.equal(g.z.astral.carga,0);assert.equal(g.z.vivos[0].vel.y,4);assert.equal(g.z.vivos[1].vel.y,0);
  assert.equal(S.superviviente.armas.p19,15);
});
test('los retos diarios y semanales no repiten sus premios',()=>{
  const g=partida();
  for(let i=0;i<160;i++)Astral.baja(g,{},true,'p19');
  assert.equal(g.z.astral.xp,160*15+250+1000);
  for(let i=0;i<12;i++)Astral.fin(g);
  assert.equal(S.superviviente.historial.length,8);
});
test('las anclas solo se cargan en su zona y requieren cinco bajas cada una',()=>{
  const g=partida(),z=g.z;
  z.abre=new Set(['centro']);
  const h=z.historia={f:5,carga:[0,0,0],obj:[0,1,2].map(n=>({f:5,n,p:v(n*20,0,0),zn:n?'no':'centro'}))};
  Historia.muerte(g,{pos:v(20,0,0)});assert.deepEqual(h.carga,[0,0,0]);
  z.abre.add('no');
  for(const q of h.obj)for(let i=0;i<6;i++)Historia.muerte(g,{pos:q.p});
  assert.deepEqual(h.carga,[5,5,5]);assert.equal(h.f,6);
});
test('el blindaje protege de frente y se rompe al perder vida',()=>{
  const g=partida();g.z.pot={};
  const e={pos:v(0,0,3),horda:2,hp:100,max:100,yaw:0,hMetal:3};
  assert.equal(Horda.dano(g,e,100,false,0),42);
  assert.equal(Horda.dano(g,e,100,false,4),100);
  e.hp=30;assert.equal(Horda.dano(g,e,100,true,0),150);
});
test('los cristales solo se rompen si la trayectoria llega y no generan fragmentos dos veces',()=>{
  const w={scene:new THREE.Scene(),ventanas:[{x:0,y:1,z:2,w:1,h:1,giro:false}]};
  let trozos=0;const g={w,fx:{trozo(){trozos++;}}};cristales(w);
  const origen=v(0,1,0),d=v(0,0,1);
  rompe(g,origen,d,1);assert.equal(trozos,0);
  rompe(g,origen,d,3);rompe(g,origen,d,3);assert.equal(trozos,14);
});
