// Batalla real: objetos del suelo, mochila, protecciones, curas y accesorios.
// Lo mismo sirve para el jugador y para los bots: cada uno lleva un inventario 'inv'.
import {THREE,clamp,rng,rand,pick} from './util.js';
import {WEAPONS,stats,makeWeapon,OPTICS,PARTS} from './weapons.js';

// municion: peso por bala y cuantas trae cada caja del suelo
export const MUN={
  '9mm':{n:'9 mm',peso:.375,caja:30,c:'#d8b24a'},
  '45':{n:'.45 ACP',peso:.4,caja:25,c:'#b88a3a'},
  '556':{n:'5,56 mm',peso:.5,caja:30,c:'#7fae4c'},
  '762':{n:'7,62 mm',peso:.7,caja:30,c:'#c8773c'},
  '12g':{n:'Calibre 12',peso:1.25,caja:10,c:'#c84a3a'},
  '300':{n:'.300 Magnum',peso:1,caja:10,c:'#6c5cb4'}
};
// que municion usa cada arma del suelo
export const CALIBRE={p19:'9mm',avispa:'9mm',brisa:'9mm',vibora:'9mm',px90:'9mm',cobra:'45',matador:'45',susurro:'45',trueno:'12g',trituradora:'12g',mandibula:'12g',
  ak47:'762',scar:'762',halcon:'762',llanero:'762',interv:'762',m4a1:'556',niebla:'556',orion:'556',m250:'556',awp:'300',bengala:null};
// armas del suelo con su peso de aparicion; las de los suministros no salen en el suelo
const SUELO={p19:8,avispa:3,brisa:3,cobra:3,matador:1,vibora:6,px90:3,susurro:3,trueno:5,mandibula:2.5,trituradora:1.5,ak47:4.5,m4a1:4.5,niebla:3,scar:2,orion:1.2,llanero:3,halcon:1.6,interv:1,bengala:.35};
export const SUMINISTRO=['awp','m250','scar','interv','orion'];
export const esPistola=id=>WEAPONS[id]?.slot===2;

// todo lo que se puede coger: t tipo, n nombre, p peso, c color
export const OBJ={
  venda:{t:'cura',n:'Venda',p:2,c:'#e8e2d4',dura:4,hasta:75,suma:10,caja:5},
  botiquin:{t:'cura',n:'Botiquín',p:10,c:'#f2f2f2',dura:6,hasta:75,pone:75,caja:1},
  kit:{t:'cura',n:'Kit médico',p:20,c:'#ff8a3a',dura:8,hasta:100,pone:100,caja:1},
  bebida:{t:'impulso',n:'Bebida energética',p:4,c:'#4ad0ff',dura:4,imp:40,caja:1},
  analgesico:{t:'impulso',n:'Analgésicos',p:10,c:'#ffffff',dura:6,imp:60,caja:1},
  adrenalina:{t:'impulso',n:'Jeringa de adrenalina',p:20,c:'#ff4a6a',dura:8,imp:100,caja:1},
  granada:{t:'arrojable',n:'Granada',p:18,c:'#4b5a36',caja:1},
  humo:{t:'arrojable',n:'Granada de humo',p:14,c:'#9aa0a6',caja:1},
  cegadora:{t:'arrojable',n:'Cegadora',p:12,c:'#2a2c30',caja:1},
  molotov:{t:'arrojable',n:'Cóctel incendiario',p:18,c:'#c8662a',caja:1},
  gasolina:{t:'gasolina',n:'Bidón de gasolina',p:20,c:'#c42a20',caja:1},
  casco:{t:'casco',n:'Casco',c:'#5b6650'},
  chaleco:{t:'chaleco',n:'Chaleco',c:'#6b6a50'},
  mochila:{t:'mochila',n:'Mochila',c:'#6a5a40'},
  arma:{t:'arma'},
  mun:{t:'mun'}
};
// accesorios: a que hueco del arma va cada uno (los nombres son los de la armeria)
export const ACC={punto:'optic',holo:'optic',x4:'optic',x8:'optic',silenciador:'boca',compensador:'boca',empunadura:'bajo',laser:'bajo',ampliado:'carg',rapido:'carg'};
export const accNombre=k=>(OPTICS[k]||PARTS[ACC[k]]?.[k])?.name||k;
const PESO_ACC={x8:15,x4:10};
// protecciones por nivel: cuanto quitan del daño y cuanto aguantan
export const PROT={casco:[[.3,80],[.4,150],[.55,230]],chaleco:[[.3,200],[.4,220],[.55,250]]};
export const MOCHILA=[60,150,210,270];
export const NIVEL=['','Nivel 1','Nivel 2','Nivel 3'];

// que admite cada arma
export function admite(id,k){const w=WEAPONS[id];if(!w)return false;const h=ACC[k],c=w.cls;
  if(h==='optic'){if(k==='x8')return c==='precisión';if(c==='pistolas')return k==='punto'||k==='holo';return['asalto','subfusiles','precisión','ligeras'].includes(c)||id==='trituradora';}
  if(h==='boca')return c!=='escopetas'&&c!=='ligeras'&&id!=='bengala';
  if(h==='bajo')return['asalto','subfusiles','ligeras','precisión'].includes(c);
  if(h==='carg')return id!=='mandibula'&&id!=='trueno'&&id!=='bengala'&&c!=='ligeras';
  return false;}

// ---------- inventario ----------
export const invNuevo=()=>({armas:[null,null],pistola:null,casco:null,chaleco:null,mochila:0,b:{},imp:0});
export const capacidad=inv=>MOCHILA[inv.mochila|0];
export function pesoDe(k,n=1){if(MUN[k])return MUN[k].peso*n;if(ACC[k])return(PESO_ACC[k]||8)*n;return(OBJ[k]?.p||0)*n;}
export function peso(inv){let s=0;for(const k in inv.b)s+=pesoDe(k,inv.b[k]);return s;}
// cuantas unidades caben
export function caben(inv,k,n){const p=pesoDe(k);if(!p)return n;return clamp(Math.floor((capacidad(inv)-peso(inv))/p+1e-6),0,n);}
export const mete=(inv,k,n)=>{if(n>0)inv.b[k]=(inv.b[k]||0)+n;};
export const saca=(inv,k,n)=>{const q=Math.min(n,inv.b[k]||0);inv.b[k]=(inv.b[k]||0)-q;if(inv.b[k]<=0)delete inv.b[k];return q;};
export const hay=(inv,k)=>inv.b[k]|0;
// un arma del suelo o de la mochila: id, balas dentro y accesorios puestos
export const armaNueva=(id,n)=>({id,n:n??0,cfg:{}});
export const stArma=a=>stats(a.id,a.cfg,false);
export const tipoMunicion=id=>id==='bengala'?'Bengalas':MUN[CALIBRE[id]]?.n;
export function nombreArma(id){
  const tipo=tipoMunicion(id);
  return WEAPONS[id].name+(tipo?' · '+tipo:'');
}
export function nombreObjeto(o){if(o.k==='arma')return nombreArma(o.a.id);if(o.k==='mun')return MUN[o.m].n;if(o.k==='casco'||o.k==='chaleco'||o.k==='mochila')return OBJ[o.k].n+' · '+NIVEL[o.lv];if(ACC[o.k])return accNombre(o.k);return OBJ[o.k]?.n||o.k;}
export const textoObjeto=o=>nombreObjeto(o)+(o.n>1&&o.k!=='arma'?' ×'+o.n:'')+(o.k==='casco'||o.k==='chaleco'?` (${Math.round(o.dur)})`:'');

// ---------- botin del suelo al empezar: mismo resultado en los dos ordenadores ----------
const pesa=(L,r)=>{let s=0;for(const[,w]of L)s+=w;let x=r()*s;for(const[k,w]of L){x-=w;if(x<=0)return k;}return L[L.length-1][0];};
const LV=[[[1,60],[2,35],[3,5]],[[1,40],[2,45],[3,15]],[[1,18],[2,52],[3,30]]];
export function siembra(sitios,semilla){const r=rng(semilla+101),L=[],armas=Object.entries(SUELO);let id=1;
  const pon=(s,o)=>{const a=r()*6.28,d=r()*.45;L.push({id:id++,x:s.x+Math.cos(a)*d,y:s.y+.02,z:s.z+Math.sin(a)*d,n:1,...o});};
  for(const s of sitios){const t=clamp(s.tier|0,1,3),veces=r()<.35+t*.1?2:1;
    for(let v=0;v<veces;v++){const q=r();
      if(q<.16+t*.03){// arma con su municion
        const wid=pesa(armas,r),c=CALIBRE[wid];pon(s,{k:'arma',a:armaNueva(wid,0)});if(c)for(let i=0;i<1+(r()*2|0);i++)pon(s,{k:'mun',m:c,n:MUN[c].caja});}
      else if(q<.4){const c=pesa([['9mm',6],['45',3],['556',5],['762',5],['12g',3],['300',.2]],r);pon(s,{k:'mun',m:c,n:MUN[c].caja});}
      else if(q<.54){const k=pesa([['venda',55],['botiquin',35],['kit',6+t*3]],r);pon(s,{k,n:OBJ[k].caja});}
      else if(q<.62){const k=pesa([['bebida',60],['analgesico',35],['adrenalina',3+t*2]],r);pon(s,{k,n:1});}
      else if(q<.73){const k=pesa([['casco',4],['chaleco',4],['mochila',4]],r),lv=pesa(LV[t-1],r);pon(s,k==='mochila'?{k,lv}:{k,lv,dur:PROT[k][lv-1][1]});}
      else if(q<.84){const k=pesa([['punto',6],['holo',5],['x4',2.5+t],['x8',.4+t*.4],['silenciador',2],['compensador',4],['empunadura',4],['laser',2.5],['ampliado',4],['rapido',3]],r);pon(s,{k,n:1});}
      else if(q<.91){const k=pesa([['granada',4],['humo',3],['cegadora',3],['molotov',3]],r);pon(s,{k,n:1});}
      else if(q<.94)pon(s,{k:'gasolina',n:1});}}
  return L;}
// lo que trae un suministro aereo
export function suministro(r=Math.random){const L=[],wid=SUMINISTRO[r()*SUMINISTRO.length|0];L.push({k:'arma',a:{...armaNueva(wid,0),cfg:{optic:wid==='awp'||wid==='interv'?'x8':'x4',boca:wid==='m250'?undefined:'silenciador'}}});
  L.push({k:'mun',m:CALIBRE[wid],n:wid==='m250'?150:30});
  L.push(r()<.5?{k:'chaleco',lv:3,dur:250}:{k:'casco',lv:3,dur:230});
  L.push({k:pick(['kit','adrenalina','botiquin']),n:1});if(r()<.5)L.push({k:'x8',n:1});
  if(r()<.4)L.push({k:'mochila',lv:3});return L.map(o=>({n:1,...o}));}

// ---------- modelos de los objetos del suelo ----------
const proto={};
const caja=(w,h,d,c,e=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:.6,emissive:c,emissiveIntensity:e}));m.position.y=h/2;return m;};
const cil=(r,h,c,s=10)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,s),new THREE.MeshStandardMaterial({color:c,roughness:.5}));m.position.y=h/2;return m;};
function modeloDe(o){const k=o.k==='arma'?'a:'+o.a.id:o.k==='mun'?'m:'+o.m:o.k+(o.lv?o.lv:'');if(proto[k])return proto[k].clone();const g=new THREE.Group();
  if(o.k==='arma'){const w=makeWeapon(o.a.id,{},true);const b=new THREE.Box3().setFromObject(w);w.position.y=-b.min.y+.02;g.add(w);g.rotation.z=0;}
  else if(o.k==='mun'){const c=MUN[o.m].c;g.add(caja(.34,.18,.22,'#3a3d36'));const t=caja(.345,.05,.225,c,.25);t.position.y=.13;g.add(t);}
  else if(o.k==='casco'){const m=new THREE.Mesh(new THREE.SphereGeometry(.17,14,8,0,6.3,0,1.6),new THREE.MeshStandardMaterial({color:['#7a7356','#56604a','#23262a'][o.lv-1],roughness:.55}));m.position.y=.02;g.add(m);}
  else if(o.k==='chaleco'){const c=['#8a8060','#566048','#24262a'][o.lv-1];g.add(caja(.55,.1,.62,c));const p=caja(.4,.06,.4,'#1c1c1c');p.position.y=.12;g.add(p);}
  else if(o.k==='mochila'){const c=['#7a6a48','#4f5a3e','#2d3a4a'][o.lv-1];g.add(caja(.42,.22+o.lv*.05,.5,c));}
  else if(o.k==='venda')g.add(cil(.06,.12,'#efe9dc'));
  else if(o.k==='botiquin'){g.add(caja(.34,.12,.24,'#f4f4f4'));const a=caja(.14,.125,.04,'#d02a2a');a.position.y=.0625;g.add(a);const b=caja(.04,.125,.14,'#d02a2a');b.position.y=.0625;g.add(b);}
  else if(o.k==='kit')g.add(caja(.44,.2,.3,'#f07a2a',.1));
  else if(o.k==='bebida')g.add(cil(.045,.16,'#3ac8ff'));
  else if(o.k==='analgesico')g.add(cil(.05,.13,'#ffffff'));
  else if(o.k==='adrenalina'){const m=cil(.02,.24,'#ff4a6a');m.rotation.z=Math.PI/2;m.position.y=.03;g.add(m);}
  else if(o.k==='granada'){const m=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshStandardMaterial({color:'#4b5a36'}));m.position.y=.07;g.add(m);}
  else if(o.k==='humo'||o.k==='cegadora')g.add(cil(.05,.17,OBJ[o.k].c));
  else if(o.k==='molotov'){g.add(cil(.06,.2,'#6a8a4a'));const t=cil(.02,.08,'#e8d8b0');t.position.y=.24;g.add(t);}
  else if(o.k==='gasolina')g.add(caja(.36,.42,.18,'#c42a20'));
  else if(ACC[o.k]){const op=ACC[o.k]==='optic',m=op?cil(.05,.26,'#1c1e22'):caja(.12,.06,.18,'#24262a');if(op){m.rotation.z=Math.PI/2;m.position.y=.05;}g.add(m);}
  else g.add(caja(.2,.2,.2,'#888'));
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.userData.keep=1;}});
  proto[k]=g;return g.clone();}

// ---------- el botin del suelo en la partida ----------
const K=16,clave=(x,z)=>(Math.floor(x/K)+2048)*4096+Math.floor(z/K)+2048;
export class Suelo{
  constructor(scene){this.scene=scene;this.celdas=new Map();this.todos=new Map();this.vistos=new Set();this.t=0;this.sig=1e7;this.raiz=new THREE.Group();scene.add(this.raiz);}
  pon(o){if(this.todos.has(o.id))return o;this.todos.set(o.id,o);const k=clave(o.x,o.z);if(!this.celdas.has(k))this.celdas.set(k,new Set());this.celdas.get(k).add(o);return o;}
  quita(id){const o=this.todos.get(id);if(!o)return null;this.todos.delete(id);this.celdas.get(clave(o.x,o.z))?.delete(o);if(o.mesh){o.mesh.removeFromParent();o.mesh=null;this.vistos.delete(o);}return o;}
  cerca(x,z,r,f){const out=[];for(let a=Math.floor((x-r)/K);a<=Math.floor((x+r)/K);a++)for(let b=Math.floor((z-r)/K);b<=Math.floor((z+r)/K);b++){const s=this.celdas.get((a+2048)*4096+b+2048);if(s)for(const o of s){const d=Math.hypot(o.x-x,o.z-z);if(d<=r&&(!f||f(o,d)))out.push(o);}}return out;}
  // solo tienen modelo los que estan cerca de la camara
  pinta(c,dt){this.t-=dt;if(this.t>0)return;this.t=.25;const R=55,cerca=new Set(this.cerca(c.x,c.z,R,o=>!o.caja&&Math.abs(o.y-c.y)<40));
    for(const o of this.vistos)if(!cerca.has(o)){o.mesh?.removeFromParent();o.mesh=null;this.vistos.delete(o);}
    for(const o of cerca)if(!o.mesh){const m=modeloDe(o);m.position.set(o.x,o.y,o.z);m.rotation.y=(o.id*2.399)%6.28;this.raiz.add(m);o.mesh=m;this.vistos.add(o);}}
  limpia(){for(const o of this.vistos)o.mesh?.removeFromParent();this.raiz.removeFromParent();}
}
