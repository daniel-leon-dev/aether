import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Box3,Scene} from 'three';
globalThis.location={protocol:'file:'};
const {especiales,usaEspecial,avanzaEspeciales}=await import('../src/especiales.js');
const {stats,makeWeapon}=await import('../src/weapons.js');
for(const id in especiales)test(id+' · geometría finita, agarres y estadísticas',()=>{
  const modelo=makeWeapon(id),b=new Box3().setFromObject(modelo);
  assert.ok(b.getSize(new Vector3()).length()<2&&!b.isEmpty());
  assert.ok(modelo.userData.grip.distanceTo(modelo.userData.fore)>.04);
  assert.ok(stats(id).especial&&stats(id).mag>0);
});
function campo(id){
  const st=stats(id),p={st,id,ch:{},am:[],pos:new Vector3(),shake:0,vel:new Vector3()};
  p.am[4]={n:st.mag};
  return {p,t:1,view:new Vector3(0,1.6,0),dirFrom:()=>new Vector3(0,0,-1),vuelos:[],w:{scene:new Scene(),los:()=>true},ui:{ammo(){},toast(){}},trace:()=>({d:.1,hit:true}),explode(o,p,s){this.explosion=s;}};
}
test('Cénit · la tensión aumenta velocidad y daño y solo gasta al soltar',()=>{
  const tiros=[.1,1].map(dt=>{
    const g=campo('arco');usaEspecial(g,{M1:true},dt);assert.equal(g.p.am[4].n,5);
    usaEspecial(g,{},.01);assert.equal(g.p.am[4].n,4);
    const v=g.vuelos[0].v.length();avanzaEspeciales(g,.02);assert.equal(g.vuelos.length,0);
    return [v,g.explosion.dmg];
  });
  assert.ok(tiros[1].every((v,i)=>v>tiros[0][i]));
});
test('Gavilán · una sola recogida tras el impacto',()=>{
  const g=campo('tomahawk');g.p.alive=true;g.p.especial='tomahawk';
  usaEspecial(g,{M1:true},.01);avanzaEspeciales(g,.02);
  assert.equal(g.p.am[4].n,1);
  avanzaEspeciales(g,.02);assert.equal(g.p.am[4].n,2);assert.equal(g.hachas.length,0);
});
test('Aguja · la puñalada no gasta proyectiles',()=>{
  const g=campo('balistico');g.trace=()=>({e:{},d:1});g.damage=(e,q)=>g.q=q;
  usaEspecial(g,{M2:true},.02);assert.equal(g.q,180);assert.equal(g.p.am[4].n,4);
  g.p.cool=0;usaEspecial(g,{M1:true},.02);assert.equal(g.p.am[4].n,3);
});
test('M79 · caída y bloqueo entre disparos',()=>{
  const g=campo('m79');g.trace=()=>({d:Infinity});
  usaEspecial(g,{M1:true},.01);usaEspecial(g,{M1:true},.01);
  assert.equal(g.vuelos.length,1);avanzaEspeciales(g,.1);assert.ok(g.vuelos[0].v.y<0);
});
test('Atlas · sin tiro bajo techo ni a quemarropa',()=>{
  const g=campo('mortero');g.w.ray=()=>2;
  for(const d of [4,20]){g.trace=()=>({d,hit:true});g.p.seco=false;usaEspecial(g,{M1:true},.02);}
  assert.equal(g.vuelos.length,0);g.w.ray=()=>Infinity;g.p.seco=false;
  usaEspecial(g,{M1:true},.02);assert.equal(g.vuelos[0].v.y,-15);
});
test('C4 · no explota hasta que el dueño pulsa el detonador',()=>{
  const g=campo('c4');g.p.alive=true;g.p.am[4].n=1;
  usaEspecial(g,{M1:true},.01);avanzaEspeciales(g,.02);assert.ok(!g.explosion);
  g.p.cool=0;usaEspecial(g,{M2:true},.01);
  assert.equal(g.explosion.id,'c4');assert.equal(g.dispositivos.length,0);
});
test('Claymore · retardo, orientación y obstáculos',()=>{
  const g=campo('claymore');g.p.alive=true;g.p.yaw=0;g.w.ray=()=>.75;g.enemies=()=>true;
  const e={alive:true,pos:new Vector3(0,0,-2)};g.ents=[e];
  usaEspecial(g,{M1:true},.02);avanzaEspeciales(g,.02);assert.ok(!g.explosion);
  g.t+=1;e.pos.z=0;avanzaEspeciales(g,.02);assert.ok(!g.explosion);
  e.pos.z=-2;g.w.los=()=>false;avanzaEspeciales(g,.02);assert.ok(!g.explosion);
  g.w.los=()=>true;avanzaEspeciales(g,.02);assert.equal(g.explosion.id,'claymore');
});
test('Géminis · cadencia y munición independientes',()=>{
  const g=campo('duales');g.p.yaw=g.p.pitch=0;g.fx={flash(){}};g.shoot=()=>{};
  usaEspecial(g,{M1:true},.01);usaEspecial(g,{M1:true,M2:true},.01);
  assert.deepEqual(g.p.am[4].manos,[11,11]);g.t+=.2;
  usaEspecial(g,{M2:true},.01);assert.deepEqual(g.p.am[4].manos,[11,10]);
});
test('Pulso · frena sin encadenar la parálisis',async()=>{
  const {paraliza}=await import('../src/especiales.js'),e={vel:new Vector3(3,1,2)};
  assert.ok(paraliza(e,1));assert.deepEqual(e.vel.toArray(),[0,1,0]);
  assert.ok(!paraliza(e,3));assert.ok(paraliza(e,5.3));
});
test('Alba · combo frontal con remate y embestida limitada',()=>{
  const g=campo('katana');Object.assign(g.p,{ground:true,alive:true,yaw:0,eye:1.6});
  g.ents=[{alive:true,h:1.8,pos:new Vector3(0,0,-1)},{alive:true,h:1.8,pos:new Vector3(0,0,1)}];
  const daños=[];g.damage=(e,q)=>daños.push(q);g.enemies=()=>true;
  for(let i=0;i<3;i++){g.p.cool=0;usaEspecial(g,{M1:true},.01);g.t+=.4;avanzaEspeciales(g,.01);}
  assert.deepEqual(daños,[68,68,125]);g.p.cool=0;usaEspecial(g,{M2:true},.01);
  assert.ok(g.p.impulso>g.t);assert.equal(g.p.am[4].n,2);
});
test('Red · un C4 remoto no responde al detonador local y se retira por su mensaje',async()=>{
  const {replicaEspecial}=await import('../src/especiales.js'),g=campo('c4'),r={alive:true};
  g.dispositivos=[];g.p.alive=true;
  const pos=new Vector3(1,0,2);
  replicaEspecial(g,r,'fija','c4',pos,new Vector3(0,0,-1));
  usaEspecial(g,{M2:true},.01);assert.ok(!g.explosion);assert.equal(g.dispositivos.length,1);
  replicaEspecial(g,r,'quita','c4',pos);assert.equal(g.dispositivos.length,0);
});
