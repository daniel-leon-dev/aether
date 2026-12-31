import test from 'node:test';
import assert from 'node:assert/strict';
import {Isla} from './src/isla.js';
import {Vehiculo} from './src/vehiculos.js';

for(const km of [4,8])test('Cruzar los nuevos puentes en berlina en la isla de '+km+' km',()=>{
  const w=new Isla({semilla:42,km,mode:'br',half:{x:4096,z:4096}},0).build();
  const g={w,ents:[],t:0,damage(){assert.fail('Choque en el puente')}};
  const pasos=w.gen.puentes.filter(b=>b.c.a==null);
  assert.ok(pasos.length>=3);
  for(const b of pasos){
    const v=new Vehiculo(g,'sedan',b.x-b.L/2-5,b.z,Math.PI/2,1);
    v.sonido=()=>{};v.sube({},0);v.in.th=1;
    for(let i=0;i<1200&&v.pos.x<b.x+b.L/2+5;i++)v.update(g,1/60);
    assert.ok(v.pos.x>=b.x+b.L/2+5,'No cruza en z='+b.z+' x relativa '+(v.pos.x-b.x));
    assert.ok(!v.hundido);
  }
});

test('Una detonación abre el centro del puente sin quitar los accesos y derriba un muro y un árbol',async()=>{
  globalThis.location={protocol:'file:'};
  const {destruye,onda}=await import('./src/brdanos.js');
  const w=new Isla({semilla:42,km:4,mode:'br'},0).build();
  const g={w,ui:{toast(){}},br:{veh:[]}},b=w.gen.puentes[0];
  const suelo=()=>w.suelo(b.x,b.y+.1,b.z);
  const x=b.x+(b.eje==='x'?10:0),z=b.z+(b.eje==='z'?10:0);
  assert.equal(suelo(),b.y);
  onda(g,{x:b.x,y:b.y,z:b.z},{dmg:160});
  assert.ok(b.roto&&suelo()<b.y);
  assert.equal(w.suelo(x,b.y+.1,z),b.y);
  for(const q of [w.boxes.find(q=>q.muro),w.boxes.find(q=>q.arbol)]){
    const cerca=()=>w.near(q.x0,q.z0,1,[]).includes(q);
    assert.ok(cerca());destruye(g,q);destruye(g,q);assert.ok(!cerca());
  }
});

test('Los apoyos rotos hunden solo su casa y el derrumbe se reproduce en red',async()=>{
  globalThis.location={protocol:'file:'};
  const {destruye}=await import('./src/brdanos.js');
  const w=new Isla({semilla:42,km:4,mode:'br'},0).build();
  const g={w,br:{veh:[]}},casas=new Set(w.boxes.filter(b=>b.casa).map(b=>b.casa));
  for(const tipo of ['casa','casagrande','cabana']){
    const e=w.gen.edificios.find(e=>e.tipo===tipo),c=e.estructura;
    assert.ok(casas.has(c)&&c.apoyos.length>=4);
    const existe=b=>w.near(b.x0,b.z0,1,[]).includes(b);
    destruye(g,c.apoyos[0],true);
    assert.ok(!c.caida&&existe(c.apoyos.at(-1)));
    for(const b of c.apoyos)destruye(g,b,true);
    assert.ok(c.caida&&c.piezas.every(b=>!existe(b)));
    assert.ok(c.ventanas.every(v=>v.rota)&&c.puertas.every(d=>d.rota&&!existe(d.caja)));
  }
  assert.equal([...casas].filter(c=>c.caida).length,3);
});

test('El derrumbe no arrastra la casa vecina del lote y deja ruinas al volver',async()=>{
  globalThis.location={protocol:'file:'};
  const {Group,MeshBasicMaterial}=await import('three');
  const {destruye,mueveRestos}=await import('./src/brdanos.js');
  const {preparaPuertas}=await import('./src/aberturas.js');
  const w=new Isla({semilla:42,mode:'br',half:{x:50,z:50}},0);
  Object.assign(w,{modo:'cajas',gen:{pueblos:[{}]},edificios:[],botinSitios:[],ventanas:[],puertas:[],vidrios:true,raiz:new Group()});
  w.mat=()=>new MeshBasicMaterial();w.empieza(0,0);
  const t=w.trozo;
  t.lista=[0,1].map(i=>({id:i*2+1,pueblo:0,x:16*i,y:0,z:0,r:i,tipo:'casa'}));
  for(const e of t.lista)w.edificio(e);
  w.vidrios=false;preparaPuertas(w);w.index();w.monta(t);
  const [a,b]=t.lista.map(e=>e.estructura),g={w,br:{veh:[]}};
  const vista=c=>Object.fromEntries(c.tramos.map(({material,geo,v,fin})=>[material,geo.attributes.position.array.slice(v*3,fin*3)]));
  const antes=vista(a),vecina=vista(b);
  for(const q of a.apoyos)destruye(g,q,true);
  mueveRestos(g,.9);
  assert.notDeepEqual(vista(a),antes);assert.deepEqual(vista(b),vecina);
  mueveRestos(g,1);
  assert.equal(a.tramos.length,0);
  const restos=()=>t.det.children.find(o=>o.isInstancedMesh&&o.count>150).instanceMatrix.array;
  const inicial=restos().slice();
  w.monta(t);assert.deepEqual(restos(),inicial);assert.deepEqual(vista(b),vecina);
});
