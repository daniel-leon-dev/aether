import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Object3D,PerspectiveCamera,Scene} from 'three';

globalThis.location={protocol:'file:'};
const {Killcam,valora}=await import('../src/killcam.js');

const actor=(name,x)=>({
  name,alive:true,pos:new Vector3(x,0,0),vel:new Vector3(),yaw:0,pitch:0,ground:true,
  ch:{root:new Object3D(),gun:{},setGun(g){this.gun=g;},update(dt,s){this.visto=s;}}
});
function partida(){
  const a=actor('Ana',0),b=actor('Blas',8),fx={disparos:0,update(){},flash(){this.disparos++;},tracer(){},hitBody(){},boom(){},baja(){return false;}};
  const g={t:0,ents:[a,b],nades:[],fx,lzDot:{},bl:{count:2},cam:new PerspectiveCamera(),muzW:()=>new Vector3(),
    w:{scene:new Scene(),ray:()=>Infinity}};
  return {g,a,b,k:new Killcam()};
}
const arma={name:'Fusil',snd:{pitch:1,body:1}};
const graba=(g,k,s)=>{for(let i=0;i<s*60;i++){k.record(g);g.t+=1/60;g.ents[0].pos.z-=.05;}};

test('sin bajas no hay repetición y el final sale directo',()=>{
  const {g,k}=partida();
  graba(g,k,1);
  assert.equal(k.final(g,()=>{}),false);
});

test('la repetición final va a cámara lenta, enseña la baja y avisa una sola vez',()=>{
  const {g,a,b,k}=partida();
  graba(g,k,4);
  k.shot(g,a,b.pos,arma);
  k.remember(g,b,a,'Fusil','shot',a.pos,arma);
  b.alive=false;
  // la partida sigue hasta que acaba el tiempo
  graba(g,k,5);
  const z=a.pos.z;
  let fin=0,real=0,cae=0;
  assert.equal(k.final(g,()=>fin++),true);
  assert.equal(k.clip.weapon,'Ana → Blas · Fusil');
  const juego=k.clip.end-k.clip.time+.78;
  while(k.clip&&real<20){k.update(g,1/60);real+=1/60;if(b.ch.visto?.dead)cae++;assert.ok(g.cam.position.toArray().every(Number.isFinite));}
  assert.equal(fin,1);
  assert.ok(real>juego*1.5&&real<9,`dura ${real}`);
  assert.ok(cae>60);
  assert.equal(g.fx.disparos,1);
  assert.equal(a.pos.z,z);
});

test('se puede saltar, pero no nada más empezar',()=>{
  const {g,a,b,k}=partida();
  graba(g,k,3);
  k.remember(g,b,a,'Cuchillo','',a.pos,{name:'Cuchillo'});
  let fin=0;
  k.final(g,()=>fin++);
  k.skip(g);
  assert.equal(fin,0);
  for(let i=0;i<30;i++)k.update(g,1/60);
  k.skip(g);
  assert.equal(fin,1);
  assert.equal(k.clip,null);
});

test('una baja propia o con el rival ya muerto no rompe la cámara',()=>{
  for(const muerto of [true,false]){
    const {g,a,b,k}=partida();
    graba(g,k,2);
    if(muerto)a.alive=false;
    k.remember(g,b,muerto?a:b,'Granada','boom',b.pos,{name:'Granada'});
    let fin=0;
    k.final(g,()=>fin++);
    for(let i=0;i<900&&k.clip;i++)k.update(g,1/60);
    assert.equal(fin,1);
  }
});

test('la jugada de la partida es la mejor baja, no la última',()=>{
  const {g,a,b,k}=partida();
  const c={...b,name:'Ciro',pos:new Vector3(-6,0,0),ch:{root:new Object3D(),gun:{},setGun(){},update(dt,s){this.visto=s;}}};
  g.ents.push(c);
  graba(g,k,3);
  // doble baja de Ana a la cabeza
  k.remember(g,b,a,'Fusil','shot',a.pos,arma,true);b.alive=false;
  graba(g,k,2);
  k.remember(g,c,a,'Fusil','shot',a.pos,arma,true);c.alive=false;
  graba(g,k,6);
  // después, una baja normal de Blas, ya vivo otra vez
  b.alive=true;c.alive=true;graba(g,k,1);
  k.remember(g,c,b,'Fusil','shot',b.pos,arma,false);
  assert.equal(k.last.killer,a);
  assert.match(k.last.motivo,/Doble baja/);
  assert.deepEqual(k.last.caidos,[b]);
  // la serie entera entra en la repetición
  assert.ok(k.last.end-k.last.frames[0].time>2.4);
  let fin=0;
  assert.equal(k.final(g,()=>fin++),true);
  assert.equal(k.clip.final,true);
  for(let i=0;i<1200&&k.clip;i++)k.update(g,1/60);
  assert.equal(fin,1);
});

test('lo que hace especial una baja suma',()=>{
  const base=valora({victim:{},killer:{ground:true},s:{name:'Fusil'}}).nota;
  for(const extra of [{head:true},{dist:50},{serie:3},{s:{muro:1}},{s:{name:'Cuchillo'}},{victim:{streak:5}},{killer:{ground:false}},{killer:{player:true,ground:true}}])
    assert.ok(valora({victim:{},killer:{ground:true},s:{name:'Fusil'},...extra}).nota>base,JSON.stringify(extra));
  assert.equal(valora({victim:{},killer:{ground:true},s:{},serie:3}).motivo,'Triple baja');
});
