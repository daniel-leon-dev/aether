import test from 'node:test';
import assert from 'node:assert/strict';
import {maniobra,flanco,rescate,cobertura} from './src/brtacticas.js';

const pos=x=>({x,y:0,z:0});
const bot=x=>({pos:pos(x),alive:true,brb:true,hp:100,lastHit:-9,last:pos(20),lastT:10,r:.34});
const zona={dentro:()=>true};
const mundo={suelo:()=>0,free:()=>true,los:(a,b)=>a.x<10||b.z<2};

test('Recarga bajo presión, llega al refugio sin ver al rival y vuelve a salir',()=>{
  const g={t:10,w:mundo,br:{zona}},e=bot(0),arma={n:0};
  const p=maniobra(g,e,true,arma);
  assert.equal(p.sp,5.6);
  assert.ok(p.z>=2);
  g.t+=.7;e.pos=p;arma.n=30;
  assert.equal(maniobra(g,e,false,arma).sp,0);
  assert.ok(e.crouch);
  g.t+=3;
  assert.equal(maniobra(g,e,false,arma),null);
});
test('Descarta campo abierto, rutas bloqueadas y posiciones fuera del círculo',()=>{
  const e=bot(0);
  for(const w of [{...mundo,los:()=>true},{...mundo,free:(x,y,z)=>z<.1||z>1.9}]){
    assert.equal(cobertura(w,e,e.last,zona),null);
  }
  assert.equal(cobertura(mundo,e,e.last,{dentro:()=>false}),null);
});
test('Dos compañeros se abren a lados distintos solo si comparten blanco',()=>{
  const grupo=[0,3,6].map(bot);
  for(const e of grupo){e.see=true;e.target=1;}
  assert.deepEqual(grupo.map(e=>flanco(e,grupo)),[0,1,-1]);
  grupo[2].target=2;
  assert.equal(flanco(grupo[2],grupo),0);
});
test('Un único rescatador, con relevo si combate y prioridad al jugador',()=>{
  const a=bot(1),b=bot(3),c={...bot(0),cae:true,ni:5},grupo=[a,b,c];
  const g={t:10,br:{}};
  assert.equal(rescate(g,a,grupo),c);
  assert.equal(rescate(g,b,grupo),null);
  a.see=true;
  assert.equal(rescate(g,b,grupo),c);
  g.p={alive:true,pos:pos(1)};grupo.push(g.p);g.br.ayudando=5;
  assert.equal(rescate(g,b,grupo),null);
});
test('Si le disparan sin verse al tirador, se cubre igualmente',()=>{
  const g={t:10,w:mundo,br:{zona}},e=bot(0),arma={n:30};
  assert.equal(maniobra(g,e,false,arma),null,'tranquilo y sin ver a nadie: sigue a lo suyo');
  e.lastHit=9.8;
  const p=maniobra(g,e,false,arma);
  assert.equal(p?.sp,5.6);
});
test('Si el rival le supera en alcance, busca cobertura en vez de quedarse al descubierto',()=>{
  const g={t:10,w:mundo,br:{zona}},arma={n:30};
  assert.equal(maniobra(g,bot(0),true,arma,100),null,'a 20 m llega con su arma');
  assert.equal(maniobra(g,bot(0),true,arma,12)?.sp,5.6);
});
test('Sin arma: huye o se cubre si le disparan, pero pelea a cuchillo si lo tiene encima',()=>{
  const g={t:10,w:{...mundo,los:()=>true},br:{zona}},e=bot(0);e.lastHit=9.9;
  const p=maniobra(g,e,false,null);
  assert.equal(p.sp,5.6);
  assert.ok(p.x<0,'se aleja del tirador');
  const cerca=bot(0);cerca.lastHit=9.9;cerca.last={x:4,y:0,z:0};
  assert.equal(maniobra(g,cerca,true,null),null);
});
