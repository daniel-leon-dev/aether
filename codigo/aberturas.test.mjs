import test from 'node:test';
import assert from 'node:assert/strict';
import {Isla} from './src/isla.js';
import {Puertas,rompeRejilla,atraviesa,ROTURAS,VIDA_PUERTA} from './src/aberturas.js';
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

test('A tiros la puerta se rompe de alguna de sus maneras y deja pasar',()=>{
  const L=w.puertas.filter(d=>!d.ab&&!d.nx&&!d.rota),d=L[0];
  const cruza=()=>{const p={pos:{x:d.x,y:d.y+.02,z:d.z-1.2*d.dentro},vel:{x:0,y:0,z:0},ground:true,r:.35,h:1.8};
    for(let i=0;i<120;i++){p.vel.z=4*d.dentro;w.move(p,1/60);}return (p.pos.z-d.z)*d.dentro;};
  const dir={x:0,y:0,z:d.dentro},p={x:d.x,y:d.y+1,z:d.z};let n=0;
  while(!d.rota&&n<50){Puertas.tiro(g,d,p,dir,{dmg:30});n++;}
  assert.equal(n,Math.ceil(VIDA_PUERTA/30));assert.ok(ROTURAS.includes(d.rota));assert.equal(d.lado,d.dentro);
  assert.ok(cruza()>1,'rota se cruza');assert.equal(Puertas.alterna(g,d,null,false),false,'ya no se cierra');
  // sin mando (el tiro es del otro ordenador) no se rompe hasta que llega el aviso
  const e=L[1];for(let i=0;i<20;i++)Puertas.tiro(g,e,{x:e.x,y:e.y+1,z:e.z},dir,{dmg:30},false);assert.ok(!e.rota);
  assert.ok(Puertas.rompe(g,e,'mitad',-1,true));assert.equal(e.rota,'mitad');
  // de todas las maneras: cada una llega a quedarse quieta
  const vistas=new Set();for(const f of L.slice(2,90)){Puertas.tiro(g,f,{x:f.x,y:f.y+(Math.random()<.5?.4:1.9),z:f.z},dir,{dmg:200,pel:Math.random()<.3?8:0});vistas.add(f.rota);}
  for(let i=0;i<600;i++)Puertas.update(1/60);
  for(const f of L.slice(0,90))if(f.rota==='cae')assert.ok(Math.abs(f.rk-1.53)<1e-6&&f.rv===0);else if(f.rota==='cuelga'||f.rota==='mitad')assert.ok(Math.abs(f.rk-1)<.01);
  assert.equal(vistas.size,4,[...vistas].join());
});

test('Una explosión al lado revienta la puerta cerrada',()=>{
  const d=w.puertas.find(d=>!d.ab&&!d.rota);Puertas.explota(g,{x:d.x+(d.nx?1:0),y:d.y+.5,z:d.z+(d.nx?0:1)});
  assert.ok(d.rota==='astillas'||d.rota==='cae');assert.equal(d.lado,-1,'cae lejos de la explosión');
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

import {tajoVidrio} from './src/cristales.js';
import {preparaVidrios} from './src/aberturas.js';
import {Vector3} from 'three';
import {amenaza,lateral} from './src/amenaza.js';
import {perfiles} from './src/timbres.js';
test('Un tajo rompe el cristal al alcance, salvo si hay una pared delante',()=>{
  const v={x:0,y:1.5,z:2,w:2,h:2},w={ventanas:[v],ray:()=>1};
  preparaVidrios(w);
  const partida={...g,w},o=new Vector3(0,1.5,0),d=new Vector3(0,0,1);
  assert.ok(!tajoVidrio(partida,o,d));
  w.ray=(...args)=>args.at(-1);
  assert.ok(!tajoVidrio(partida,o,d,1.9));
  assert.ok(tajoVidrio(partida,o,d));
  assert.ok(v.rota);
  assert.ok(!tajoVidrio(partida,o,d));
});
test('Los bots responden al fuego y cambian de lado ante un muro',()=>{
  const e={pos:new Vector3()},o={target:e,loud:2};
  assert.ok(amenaza(o,e,2.1,12,0,false)<amenaza({},e,2.1,10,0,true));
  assert.equal(lateral({ray:(x,y,z,dx)=>dx>0?1.8:.3},e,0,1,1),-1);
  assert.equal(lateral({ray:()=>.1},e,0,1,1),0);
});
test('Cada perfil de disparo es único y los fusiles conservan su cerrojo',()=>{
  assert.equal(new Set(Object.values(perfiles).map(String)).size,Object.keys(perfiles).length);
  for(const id of ['kar98','awp','m24','interv'])assert.ok(stats(id,{},false).snd.bolt&&perfiles[id]);
});
