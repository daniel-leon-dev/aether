import test from 'node:test';
import assert from 'node:assert/strict';
import {THREE} from '../src/util.js';
globalThis.location={protocol:'file:'};
const lienzo=()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true}),width:0,height:0});
globalThis.document??={createElement:lienzo};
const {Game}=await import('../src/game.js');
const {Ta,TACTICAS}=await import('../src/tacticas.js');
const {D,net}=await import('../src/duelo.js');
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);

// mundo plano, con una pared opcional en x = muro
function juego(muro=null){
  const g=Object.create(Game.prototype),avisos=[];
  const w={scene:new THREE.Scene(),hn:[0,1,0],ray(x,y,z,dx,dy,dz,max=200){let t=Infinity;if(dy<0&&-y/dy<=max)t=-y/dy;if(muro!==null&&dx){const q=(muro-x)/dx;if(q>0&&q<=max)t=Math.min(t,q);}return t;},
    los(a,b){return muro===null||(a.x-muro)*(b.x-muro)>0;}};
  Object.assign(g,{w,t:10,z:null,net:false,state:'play',nades:[],nubes:[],humoM:null,mode:'tdm',killcam:{clip:null},def:{},keys:{},
    fx:{lamp(){},flash(){},spark:{add(){}}},ui:{toast:x=>avisos.push(x),ammo(){}},gear:()=>false});
  const e=(team,x,o={})=>({team,ni:0,alive:true,pos:V(x,0,0),vel:V(),yaw:0,pitch:0,h:1.8,eye:1.62,prot:0,...o});
  g.p=e(0,0,{player:true,thr:0,nades:2,tac:Ta.lleva(g)});g.ents=[g.p];
  return{g,e,avisos};
}
const mirando=(e,p)=>{e.yaw=Math.atan2(-(p.x-e.pos.x),-(p.z-e.pos.z));return e;};

test('el humo tapa al abrirse, deja de tapar al irse y no cruza paredes',()=>{
  const {g}=juego(),a=V(-10,1.6,0),b=V(10,1.2,0);
  Ta.humo(g,V(0,.1,0));
  assert.equal(Ta.tapa(g,a,b),false);
  g.t+=2;
  for(let z=-2;z<=2;z++)assert.ok(Ta.tapa(g,V(-10,1.6,z),V(10,1.2,z)),'z='+z);
  assert.equal(Ta.tapa(g,V(-10,1.6,9),V(10,1.2,9)),false,'por fuera se ve');
  assert.equal(Ta.tapa(g,a,V(-6,1.2,0)),false,'lo que hay delante se ve');
  assert.equal(Ta.tapa(g,V(0,1.6,0),V(.9,1.2,0)),false,'pegados dentro del humo se ven');
  g.t+=12;assert.equal(Ta.tapa(g,a,b),false);
  const m=juego(1).g;Ta.humo(m,V(0,.1,0));
  assert.ok(m.nubes[0].L.every(q=>q.x<1));
});

test('los bots no ven ni siguen a quien está en el humo o detrás',()=>{
  const {g,e}=juego(),b=mirando(e(1,-12,{next:0,skill:1,bi:1,dmgBy:new Map()}),g.p.pos),D={},ojo=V(-12,1.62,0),rutas=[];
  g.ents.push(b);g.w.nodes=[V(30,0,30)];g.w.path=(a,q)=>{rutas.push(V(q.x,q.y,q.z));return[a,q];};
  g.think(b,ojo,D);assert.ok(b.see);assert.equal(b.target,g.p);
  // dentro de la nube, también cerca del borde que da al bot
  Ta.humo(g,V(2,.1,0));g.t+=2;
  g.think(b,ojo,D);assert.equal(b.see,false);
  // se mueve por detrás del humo: el bot va a donde lo vio, no a donde está
  g.p.pos.set(9,0,1);g.think(b,ojo,D);assert.equal(b.see,false);
  g.route(b);assert.deepEqual(rutas[0].toArray(),[0,0,0]);assert.equal(b.caza,null);
  // y cuando el humo se va, lo vuelve a ver
  g.t+=13;g.think(b,ojo,D);assert.ok(b.see);
});

test('dos ordenadores montan la misma nube',()=>{
  const a=juego().g,b=juego().g;
  Ta.humo(a,V(3.123,.1,-7.5));Ta.humo(b,V(3.123,.1,-7.5));
  assert.deepEqual(a.nubes[0].L,b.nubes[0].L);
});

test('la cegadora depende de mirarla, de la distancia y de lo que haya en medio',()=>{
  const {g,e}=juego(),p=V(0,.5,0),f=(x,mira=1)=>{const q=mirando(e(1,x),p);if(!mira)q.yaw+=Math.PI;return Ta.fuerza(g,q,p);};
  assert.ok(f(5)>.95);assert.ok(f(5,0)<.25);assert.ok(f(18)<f(5));assert.equal(f(30),0);
  const m=juego(2).g;assert.equal(Ta.fuerza(m,mirando(e(1,5),p),p),0);
  Ta.humo(g,V(5,.1,0));g.t+=2;assert.equal(f(12),0);
});

test('ciega a rivales y a quien la tira, no a compañeros; el bot cegado no ve',()=>{
  const {g,e,avisos}=juego(),p=V(0,.5,-5);
  const riv=mirando(e(1,4,{see:true,target:g.p}),p),com=mirando(e(0,-4),p),nace=mirando(e(1,2,{prot:1}),p),aj=mirando(e(1,3,{aj:true}),p);
  g.ents.push(riv,com,nace,aj);mirando(g.p,p);
  Ta.destello(g,p,g.p);
  assert.ok(g.p.ciega>3&&Ta.blanco(g.p)===1);
  assert.ok(Ta.ciego(g,riv)&&!riv.see&&!riv.target);
  assert.ok(!com.ciega&&!nace.ciega&&!aj.ciega);
  assert.deepEqual(avisos,['2 rivales cegados']);
  riv.see=true;g.think(riv,V(4,1.6,0),{});assert.equal(riv.see,false);
  Ta.update(g,9);assert.equal(Ta.blanco(g.p),0);
});

test('se gastan por separado, no hacen daño y viajan por wifi',()=>{
  const {g,avisos}=juego(),L=[],manda=net.manda;net.manda=m=>L.push(m);
  g.explode=()=>assert.fail('no explota');g.damage=()=>assert.fail('no hace daño');
  try{
    g.net=true;
    for(const k of Object.keys(TACTICAS)){
      g.p.thr=0;g.pideNade(k);assert.equal(g.p.tac[k],0);assert.equal(g.p.nades,2);
      const otro=juego(),R=otro.e(1,0,{rem:true,ni:2});otro.g.explode=()=>assert.fail('no explota');otro.g.ents.push(R);
      for(let i=0;i<200&&g.nades.length;i++)g.projectiles(.02);
      const [lanza,abre]=L.splice(0);
      assert.equal(lanza.r,TACTICAS[k].r);assert.equal(abre.r,TACTICAS[k].r);
      D.g(otro.g,R,lanza);assert.equal(otro.g.nades[0].k,k);
      D.x(otro.g,R,abre);assert.equal(otro.g.nades.length,0);
      if(k==='humo')assert.equal(otro.g.nubes.length,1);
      g.p.thr=0;g.pideNade(k);assert.equal(g.nades.length,0);assert.match(avisos.at(-1),/no te quedan/);
    }
  }finally{net.manda=manda;}
});

test('un fallo de carga conserva al rival y permite reintentar sin salir',async t=>{
  const original={...net},envios=[];
  t.after(()=>{for(const k of Object.keys(net))if(!(k in original))delete net[k];for(const k in original)if(!Object.getOwnPropertyDescriptor(net,k).get)net[k]=original[k];});
  let listo=false;
  const rival={nom:'Otro'};
  Object.assign(net,{estado:'sala',rival,manda:m=>envios.push(m),app:{
    duelo:async()=>{throw Error('mapa');},
    aSala:()=>{net.estado='sala';},
    ui:()=>({espera:()=>{listo=true;}})
  }});
  await net.carga(12);
  assert.equal(net.estado,'sala');
  assert.equal(net.rival,rival);
  assert.deepEqual(envios,[{t:'falloCarga',sm:12}]);
  net.app.duelo=async()=>{};
  await net.carga(13);
  assert.ok(listo);
  net.recibe(envios[0]);
  assert.ok(net.on);
  net.recibe({t:'falloCarga',sm:13});
  assert.equal(net.estado,'sala');
  assert.equal(envios.length,1);
});
