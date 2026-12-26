import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,ESP,stats,precio,indicador} from '../src/weapons.js';
import {DOMINIO,manejo,tiempoRecarga,tiempoDesenfunde,cargaTubular} from '../src/dominio.js';

test('las dos piezas de dominio son gratuitas y modifican cada arma en ambos modos',()=>{
  assert.deepEqual(Object.keys(DOMINIO).sort(),Object.keys(WEAPONS).sort());
  for(const [id,d] of Object.entries(DOMINIO)){
    assert.ok(d.nota,id);
    assert.deepEqual(d.extras.map(x=>x.baj),[5,20]);
    for(const esp of ['serie','elite']){
      const pieza=ESP[id][esp];
      assert.equal(precio(id,pieza),0);
      for(const val of [true,false]){
        const base=stats(id,{},val),s=stats(id,{esp},val);
        for(const [k,v] of Object.entries(pieza.m)){
          const esperado=k==='mag'?Math.round(base[k]*v):base[k]*v;
          assert.equal(s[k],esperado,id+' '+k);
          assert.notEqual(s[k],base[k],id+' '+k);
        }
        if(pieza.vel)assert.equal(s.vel,pieza.vel);
        if(pieza.giro)assert.equal(s.giro,pieza.giro);
        assert.equal(s.dmg,base.dmg);
      }
    }
  }
});

test('los rasgos de serie se activan en las condiciones indicadas',()=>{
  const p={ground:true,vel:{x:3,z:0},crouch:true,ads:0};
  const disparo=(id,n=1,serie=0,dt=1)=>manejo(stats(id,{},true),p,{n,serie,ultimo:0},dt);
  assert.equal(disparo('ak47',20,2,.1).retro,.8);
  assert.equal(disparo('ak47',20,3,.1).retro,1);
  assert.equal(disparo('m250',50,4,.09).retro,.8);
  assert.equal(disparo('m250',50,4,1).retro,1);
  assert.equal(disparo('px90').retro,.78);
  assert.equal(disparo('cobra').preciso,.75);
  assert.equal(disparo('cobra',2,1,.4).preciso,1);
  assert.equal(disparo('trueno').preciso,.84);
  assert.equal(disparo('filo').preciso,.82);
  assert.equal(disparo('boreal').preciso,.76);
  p.ground=false;p.ads=1;
  for(const id of ['trueno','filo','boreal'])assert.equal(disparo(id).preciso,1);
  const a=stats('rpg'),b=stats('mp5');
  assert.equal(tiempoRecarga(a,0),a.rel*.84);
  assert.equal(tiempoRecarga(b,0),b.rel);
  assert.equal(tiempoRecarga(b,3),b.rel*.82);
  assert.equal(tiempoDesenfunde(stats('posta')),.75);
});

test('interrumpir y reanudar la carga de cartuchos conserva el progreso',()=>{
  for(const id of ['spas','trueno'])for(const val of [true,false]){
    const s=stats(id,{},val);
    assert.ok(Math.abs(cargaTubular(s,0,1).duracion-s.rel)<1e-8);
    const parcial=cargaTubular(s,0,.62).n;
    assert.ok(parcial>0&&parcial<s.mag);
    assert.equal(cargaTubular(s,parcial,0).n,parcial);
    assert.equal(cargaTubular(s,parcial,1).n,s.mag);
    assert.ok(cargaTubular(s,parcial,1).duracion<s.rel);
  }
});

test('la barra del arma se acorta y cambia de color según la munición',()=>{
  const panel={scale:{}},arma={userData:{panel,a:{panel:{l:1}}}};
  const colores=new Set();
  for(const n of [1,.3,.1]){
    indicador(arma,n);
    assert.equal(panel.scale.z,n);
    colores.add(panel.material.color.getHex());
  }
  assert.equal(colores.size,3);
});

test('Zombis descuenta cada cartucho y respeta la reserva al reanudar',async()=>{
  globalThis.location={protocol:'file:'};
  const {Z}=await import('../src/zombis.js');
  for(const id of ['trueno','spas']){
    const s=stats(id),am={n:0,r:4};
    const paso=(inicio,f)=>Z.mete(am,{mag:cargaTubular(s,inicio,f).n});
    paso(0,.4);
    assert.ok(am.n>0&&am.n<4);
    assert.equal(am.n+am.r,4);
    paso(am.n,1);
    assert.deepEqual(am,{n:4,r:0});
  }
});
