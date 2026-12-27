import test from 'node:test';
import assert from 'node:assert/strict';
import {Isla} from './src/isla.js';
import {Puertas,rompeRejilla,atraviesa} from './src/aberturas.js';
import {SUELO,CALIBRE,siembra,suministro} from './src/botin.js';
import {WEAPONS,stats} from './src/weapons.js';

const w=new Isla({semilla:42,km:4,mode:'br',half:{x:2048,z:2048}},0).build();
const g={w,ents:[],cam:{position:{x:0,y:0,z:0,distanceToSquared:()=>0}},fx:{trozo(){}},ui:{toast(){}}};

test('La isla tiene cristales y puertas de paso con su lado de dentro',()=>{
  assert.ok(w.ventanas.length>500,'ventanas '+w.ventanas.length);
  assert.ok(w.puertas.length>200,'puertas '+w.puertas.length);
  for(const d of w.puertas){assert.ok(d.w<=1.6&&d.h<=2.6);assert.ok(d.dentro===1||d.dentro===-1);}
  assert.ok(w.puertas.some(d=>d.ab)&&w.puertas.some(d=>!d.ab));
});

test('Una puerta cerrada para el paso y al abrirla se puede cruzar',()=>{
  const d=w.puertas.find(d=>!d.ab&&!d.nx);
  const cruza=()=>{const p={pos:{x:d.x,y:d.y+.02,z:d.z+1.2*d.dentro*-1},vel:{x:0,y:0,z:0},ground:true,r:.35,h:1.8};
    for(let i=0;i<120;i++){p.vel.z=4*d.dentro;w.move(p,1/60);}return (p.pos.z-d.z)*d.dentro;};
  assert.ok(cruza()<0,'la puerta cerrada no deja pasar');
  assert.ok(Puertas.alterna(g,d,null,false));
  assert.ok(cruza()>1,'abierta se cruza');
  assert.ok(Puertas.alterna(g,d,null,false));
  assert.ok(cruza()<0,'cerrada otra vez');
});

test('No se cierra una puerta sobre alguien que está en el hueco',()=>{
  const d=w.puertas.find(d=>d.ab);const e={alive:true,pos:{x:d.x,y:d.y,z:d.z},r:.35};g.ents=[e];
  assert.equal(Puertas.alterna(g,d,null,false),false);assert.ok(d.ab);g.ents=[];
});

test('Un disparo rompe el cristal que cruza y saltar por la ventana rompe el suyo',()=>{
  const [a,b]=w.ventanas.filter(v=>!v.giro&&!v.rota);
  const o={x:a.x,y:a.y,z:a.z-20},d={x:0,y:0,z:1};
  rompeRejilla(g,o,d,15);assert.ok(!a.rota,'no llega');
  rompeRejilla(g,o,d,25);assert.ok(a.rota,'se rompe');
  atraviesa(g,{pos:{x:b.x,y:b.y-.6,z:b.z},r:.35,h:1.8});assert.ok(b.rota);
  // en diagonal, cruzando varias celdas, y una explosión al lado
  const [c,e]=w.ventanas.filter(v=>v.giro&&!v.rota),l=Math.hypot(30,1,-20),od={x:c.x-30,y:c.y-1,z:c.z+20};
  rompeRejilla(g,od,{x:30/l,y:1/l,z:-20/l},l+1);assert.ok(c.rota,'diagonal');
  rompeRejilla(g,{x:e.x+1,y:e.y,z:e.z});assert.ok(e.rota,'explosión');
});

test('El suelo sigue a PUBG y saca más cerrojos',()=>{
  const total=Object.values(SUELO).reduce((a,b)=>a+b),cerrojo=Object.entries(SUELO).filter(([id])=>WEAPONS[id].bolt).reduce((a,[,v])=>a+v,0);
  for(const id in SUELO)assert.ok(id in CALIBRE&&WEAPONS[id],id);
  assert.ok(cerrojo/total>.12,'cerrojos '+cerrojo/total);
  const L=siembra(w.botinSitios,7),armas=L.filter(o=>o.k==='arma').map(o=>o.a.id);
  for(const id of ['kar98','m24'])assert.ok(armas.includes(id),id);
  assert.ok(!armas.includes('awp'));
  for(let i=0;i<20;i++)assert.ok(suministro()[0].a.cfg.optic);
});

test('Kar98k y M24: cerrojo de 7,62 que no sale en la Armería',()=>{
  for(const id of ['kar98','m24']){const s=stats(id,{},false);assert.ok(s.bolt&&s.mag===5&&s.dmg>70);assert.equal(CALIBRE[id],'762');assert.ok(!Object.keys(WEAPONS).includes(id));}
});
