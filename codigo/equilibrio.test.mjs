import test from 'node:test';
import assert from 'node:assert/strict';
import {WEAPONS,VIDA,stats,danoVal,danoClasico,danoImpacto,danoExplosion,ESP,OPTICS,canAttach} from './src/weapons.js';
import {visor} from './src/miras.js';

const ids=Object.keys(WEAPONS);
const distancias=[5,10,15,20,30,40,60,90];
const bala=(s,d,parte)=>s.v?danoVal(s,d,parte):danoClasico(s,d);
const tiempo=(s,d,val,ads)=>{
  const impactos=Math.ceil((val?150:VIDA)/bala(s,d,'body'));
  return (impactos-1)*60/(s.rof*(ads&&s.v?s.v.ar:1))+Math.floor((impactos-1)/s.mag)*s.rel;
};
test('todas las armas, ópticas y piezas especiales en ambos modos',()=>{
  assert.equal(ids.length,33);
  for(const id of ids)for(const val of [true,false]){
    for(const esp of [undefined,...Object.keys(ESP[id]||{})]){
      const s=stats(id,{esp},val);
      for(const k of ['rof','mag','rel','rng','dmg','ads','mv','rec','sp'])assert.ok(Number.isFinite(s[k])&&s[k]>0,id+' '+k);
      for(const parte of ['head','body','leg']){
        let anterior=Infinity;
        for(const d of distancias){
          const q=bala(s,d,parte);
          assert.ok(q>0&&q<=anterior,id+' '+parte);
          anterior=q;
        }
      }
    }
    for(const [optic,op] of Object.entries(OPTICS)){
      const w=WEAPONS[id];
      if(!canAttach(id,'optic')||op.only&&!op.only.includes(w.cls)||optic==='x4'&&w.slot!==1)continue;
      const s=stats(id,{optic},val);
      if(op.scope){
        assert.equal(s.op.zoom,op.zoom);
        assert.doesNotMatch(visor(s.op),/NaN|undefined/);
      }
    }
  }
});

// Tiempos ideales al torso sin fallos. Las armas de área, perdigones, fuego y
// giro necesitan una simulación distinta. No se equiparan a un solo proyectil.
for(const val of [true,false])test('ventajas y costes por clase con '+(val?150:VIDA)+' de vida',()=>{
  const filas=[];
  for(const id of ids){
    const s=stats(id,{},val);
    if(s.hoja||s.pel||s.rocket||s.virote||s.llama||s.giro)continue;
    const tiempos=[false,true].flatMap(ads=>distancias.map(d=>tiempo(s,d,val,ads)));
    const clase=s.cls==='firma'?(s.slot===1?'asalto':'pistolas'):s.cls;
    const v=s.v;
    const costes=[...tiempos,s.ads,s.rel,-s.mag,v?v.fb[0]:s.sp,v?v.fb[1]:s.sp,
      v?v.up:s.rec,v?v.gr:s.rec,v?v.eq:0,-(v?v.run:s.mv),-s.rof,...distancias.map(d=>-bala(s,d,'body'))];
    if(v)costes.push(...distancias.map(d=>-bala(s,d,'head')));
    filas.push({id,clase,costes});
    if(process.env.INFORME)console.log(id,tiempos.slice(8).map(t=>Math.round(t*1000)).join(' '));
  }
  const pares=[];
  for(const a of filas)for(const b of filas){
    if(a!==b&&a.clase===b.clase&&a.costes.every((x,i)=>x<=b.costes[i]))pares.push([a.id,b.id]);
  }
  assert.deepEqual(pares,[]);
});
test('alcance y umbrales de daño',()=>{
  const arma=id=>stats(id,{},true);
  assert.ok(tiempo(arma('pulsar'),10,true,true)<tiempo(arma('pulsar'),30,true,true));
  assert.equal(tiempo(arma('interv'),10,true,true),0);
  assert.ok(tiempo(arma('interv'),30,true,true)>0);
  assert.equal(tiempo(arma('awp'),60,true,true),0);
  assert.ok(tiempo(arma('vibora'),5,true,true)<tiempo(arma('ak47'),5,true,true));
  assert.ok(tiempo(arma('vibora'),40,true,true)>tiempo(arma('ak47'),40,true,true));
});

test('escopetas a corta distancia y fuera del alcance eficaz',()=>{
  for(const val of [true,false]){
    for(const id of ids.filter(id=>WEAPONS[id].pel)){
      const s=stats(id,{},val);
      const total=d=>s.pel*bala(s,d,'body');
      assert.ok(total(4)>=(val?150:VIDA),id);
      // Un torso circular de 24 cm de radio ocupa solo una fracción del cono.
      const cono=s.v?s.v.fb[0]*Math.PI/180:s.sp;
      const cerca=s.slot===2?3:6;
      const radioCerca=Math.tan(cono)*cerca;
      assert.ok(total(cerca)*Math.min(1,(.24/radioCerca)**2)>=(val?150:VIDA),id);
      const radio=Math.tan(s.v?s.v.fb[1]*Math.PI/180:s.sp*.65)*25;
      assert.ok(total(25)*Math.min(1,(.24/radio)**2)<(val?150:VIDA),id);
    }
  }
  const auto=stats('trituradora',{},true);
  assert.ok(auto.pel*bala(auto,8,'body')<150);
});

test('armas especiales con límites de alcance, arranque y recarga',()=>{
  for(const val of [true,false]){
    const [fuego,giro,rpg,arco]=['dragon','ciclon','rpg','ballesta'].map(id=>stats(id,{},val));
    assert.ok(fuego.llama&&fuego.rng*1.25<12&&fuego.fuego>0);
    assert.ok(.65*.5/giro.giro+tiempo(giro,5,val,true)>.45);
    assert.ok(rpg.rocket&&arco.virote&&arco.rad<6.2);
    assert.equal(rpg.mag,1);
    assert.equal(arco.mag,1);
    assert.ok(arco.rel<rpg.rel&&arco.dmg<rpg.dmg);
  }
});

test('el daño por zona respeta el alcance y la clase',()=>{
  for(const id of ids)for(const val of [true,false]){
    const s=stats(id,{},val);
    if(s.rocket||s.virote||s.llama||s.hoja)continue;
    for(const d of distancias){
      const golpe=parte=>danoImpacto(s,d,parte);
      assert.equal(golpe('body'),bala(s,d,'body'));
      assert.ok(golpe('leg')<=golpe('body')&&golpe('body')<golpe('head'),id);
      if(!val&&s.cls==='subfusiles')assert.ok(golpe('head')<VIDA,id);
    }
  }
});

test('los subfusiles ganan al AK de cerca y pierden a 40 metros',()=>{
  for(const val of [true,false]){
    const ak=stats('ak47',{},val);
    for(const id of ids.filter(id=>WEAPONS[id].cls==='subfusiles')){
      const s=stats(id,{},val);
      assert.ok(tiempo(s,5,val,true)<tiempo(ak,5,val,true),id);
      assert.ok(tiempo(s,40,val,true)>tiempo(ak,40,val,true),id);
    }
  }
});

test('la explosión del RPG es letal de cerca, escala con el arma y perdona a quien lo dispara',()=>{
  for(const val of [true,false]){
    const s=stats('rpg',{},val),k=val?1.5:1,vida=val?150:VIDA;
    const q=(d,propia)=>danoExplosion(s,d,propia)*k;
    // Mata a 3,5 m del pecho incluso con chaleco, pero no a cualquier distancia.
    assert.ok(q(3.5)>=vida+25);
    assert.ok(q(5)>0&&q(5)<vida);
    assert.equal(q(s.rad+.1),0);
    // Más mortífero que la granada y que el virote en toda la zona cercana.
    for(const d of [0,1,2,3])for(const x of [{dmg:150},stats('ballesta',{},val)])assert.ok(danoExplosion(s,d)>danoExplosion(x,d));
    // El salto con cohete cuesta menos de media vida, también con el arma forjada.
    const forjado={...s,dmg:s.dmg*2};
    assert.ok(q(0,true)<vida/2);
    assert.equal(danoExplosion(forjado,1,true),danoExplosion(s,1,true));
    assert.equal(danoExplosion(forjado,1),2*danoExplosion(s,1));
  }
});

// Modo clásico (75 de vida): ningún automático mata de dos al cuerpo, solo los
// francotiradores matan de uno y ninguna pieza especial cruza esos umbrales.
test('umbrales de bajas del modo clásico con todas las piezas especiales',()=>{
  for(const id of ids)for(const esp of [undefined,...Object.keys(ESP[id]||{})]){
    const s=stats(id,{esp},false);
    if(s.rocket||s.virote||s.llama||s.hoja||s.pel)continue;
    const cuerpo=bala(s,5,'body'),nombre=id+' '+(esp||'');
    if(s.cls!=='precisión')assert.ok(cuerpo<VIDA,nombre);
    if(s.auto)assert.ok(cuerpo*2<VIDA,nombre);
    if(s.slot===2)assert.ok(tiempo(s,10,false,true)>=.15,nombre);
  }
});

test('en clásico los subfusiles mandan de cerca y los fusiles a media distancia',()=>{
  const de=cls=>ids.filter(id=>WEAPONS[id].cls===cls).map(id=>stats(id,{},false));
  for(const smg of de('subfusiles'))for(const ar of de('asalto')){
    assert.ok(tiempo(smg,5,false,true)<tiempo(ar,5,false,true),smg.id+' '+ar.id);
    assert.ok(tiempo(smg,35,false,true)>tiempo(ar,35,false,true),smg.id+' '+ar.id);
  }
});
