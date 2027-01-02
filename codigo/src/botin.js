// Batalla real: objetos del suelo, mochila, protecciones, curas y accesorios.
// Lo mismo sirve para el jugador y para los bots: cada uno lleva un inventario 'inv'.
import {THREE,clamp,rng,rand,pick} from './util.js';
import {WEAPONS,stats,makeWeapon,OPTICS,PARTS} from './weapons.js';
import {canvasTex} from './textures.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// municion: peso por bala y cuantas trae cada caja del suelo
export const MUN={
  '9mm':{n:'9 mm',peso:.375,caja:30,c:'#d8b24a'},
  '45':{n:'.45 ACP',peso:.4,caja:25,c:'#b88a3a'},
  '556':{n:'5,56 mm',peso:.5,caja:30,c:'#7fae4c'},
  '762':{n:'7,62 mm',peso:.7,caja:30,c:'#c8773c'},
  '12g':{n:'Calibre 12',peso:1.25,caja:10,c:'#c84a3a'},
  '300':{n:'.300 Magnum',peso:1,caja:10,c:'#6c5cb4'},
  // solo salen en las cajas fuertes, con su arma
  cohete:{n:'Cohete',peso:6,caja:2,c:'#8fa24e'},
  virote:{n:'Virote explosivo',peso:3,caja:4,c:'#b98cff'}
};
// que municion usa cada arma del suelo
export const CALIBRE={p19:'9mm',avispa:'9mm',brisa:'9mm',vibora:'9mm',px90:'9mm',cobra:'45',matador:'45',susurro:'45',trueno:'12g',trituradora:'12g',mandibula:'12g',
  ak47:'762',scar:'762',halcon:'762',llanero:'762',interv:'762',kar98:'762',m24:'762',m4a1:'556',niebla:'556',orion:'556',m250:'556',awp:'300',bengala:null,
  rpg:'cohete',ballesta:'virote',ciclon:'556',eclipse:'300'};
// Armas del suelo con su peso de aparición, siguiendo el reparto de PUBG en Erangel: cada una ocupa
// el hueco de su equivalente (P92, P1911, R1895, Skorpion, S1897, S686, S12K, UZI, UMP45, Vector,
// M416, AKM, M16A4, SCAR-L, Beryl, SKS, Kar98k, M24, Win94, Mosin y M249). Por clases queda así:
// pistolas 21 %, escopetas 15 %, subfusiles 14 %, asalto 29 %, tirador 4 %, cerrojo 16 % y ligeras 1 %.
// Los cerrojos salen bastante más que en PUBG (allí rondan el 6 %). El AWP solo sale en los suministros.
export const SUELO={
  p19:5.5,cobra:4.5,matador:2.5,avispa:2,brisa:2.2,bengala:1.2,
  trueno:5,mandibula:4.5,trituradora:2.5,
  vibora:4.5,susurro:4.5,px90:2,
  m4a1:7,ak47:6.5,niebla:5,scar:4,orion:.6,
  halcon:3,
  kar98:5.5,m24:2.6,llanero:2.6,interv:2,
  m250:.6
};
// la munición del suelo sigue a las armas: cada calibre sale tanto como las armas que lo usan
export const PESO_MUN=Object.entries(Object.entries(SUELO).reduce((m,[id,w])=>{const c=CALIBRE[id];if(c)m[c]=(m[c]||0)+w;return m;},{'300':.25}));
// las cajas aéreas: el AWP (como el AWM) sale el doble que el resto
export const SUMINISTRO=['awp','awp','m250','orion','scar'];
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
  // raros: solo en el avión de carga y el búnker (brraros.js); se usan con Z o desde la mochila
  muelle:{t:'raro',n:'Granada de impulso',p:10,c:'#58d6ff',caja:1,txt:'Lánzala: todo lo que pille cerca sale volando (tú también, si la tiras a tus pies)'},
  escudo:{t:'raro',n:'Escudo desplegable',p:15,c:'#7fb2ff',caja:1,txt:'Planta un muro de energía delante durante 25 s; aguanta unos cuantos tiros'},
  mina:{t:'raro',n:'Mina de proximidad',p:12,c:'#ff6a4a',caja:1,txt:'La dejas a tus pies; estalla cuando pasa un enemigo cerca'},
  arbusto:{t:'raro',n:'Disfraz de arbusto',p:8,c:'#6fbf4a',caja:1,txt:'Durante 60 s eres un arbusto: quieto, casi nadie te ve; si te mueves, se nota'},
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
export function admite(id,k){const w=WEAPONS[id];if(!w)return false;const h=ACC[k],c=w.cls;if(w.hoja||w.sin?.includes(h))return false;// el Filo (y lo que la Armería no deja) no lleva accesorios
  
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
      else if(q<.4){const c=pesa(PESO_MUN,r);pon(s,{k:'mun',m:c,n:MUN[c].caja});}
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

// el avión de carga: lo de un suministro y dos o tres objetos raros
export const RAROS=['muelle','escudo','mina','arbusto'];
export function cargaAerea(r){const L=suministro(r);for(let i=0;i<2+(r()*2|0);i++)L.push({k:RAROS[r()*RAROS.length|0],n:1});return L;}
// las cajas fuertes: un arma de las locas, cargada, con su municion, y proteccion de nivel 3.
// Los bots no saben usarlas (brbots.js no las coge).
export const PREMIOS={rpg:{n:3,mun:4},ballesta:{n:3,mun:8},ciclon:{n:2,mun:100},eclipse:{n:2,mun:12}};
export const esPremio=id=>Object.hasOwn(PREMIOS,id);
export function cajaFuerte(r=Math.random){const L=[],ids=Object.keys(PREMIOS),tot=ids.reduce((s,k)=>s+PREMIOS[k].n,0);let x=r()*tot,wid=ids[0];
  for(const k of ids){x-=PREMIOS[k].n;if(x<=0){wid=k;break;}}
  const w=WEAPONS[wid],a=armaNueva(wid,w.mag);if(wid==='eclipse')a.cfg={optic:'x4'};
  L.push({k:'arma',a},{k:'mun',m:CALIBRE[wid],n:PREMIOS[wid].mun});
  L.push(r()<.5?{k:'chaleco',lv:3,dur:250}:{k:'casco',lv:3,dur:230});
  L.push({k:'adrenalina',n:1});if(r()<.5)L.push({k:'kit',n:1});else L.push({k:'granada',n:2});
  return L.map(o=>({n:1,...o}));}

// ---------- modelos de los objetos del suelo ----------
const proto={},MATS={};
const caja=(w,h,d,c,e=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:.6,emissive:c,emissiveIntensity:e}));m.position.y=h/2;return m;};
const cil=(r,h,c,s=10)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,s),new THREE.MeshStandardMaterial({color:c,roughness:.5}));m.position.y=h/2;return m;};
// material compartido por color y acabado
const mt=(c,o={})=>{const k=c+JSON.stringify(o);return MATS[k]||(MATS[k]=new THREE.MeshStandardMaterial({color:c,roughness:.55,...o}));};
const VIDRIO=o=>mt(o.c,{roughness:.08,metalness:.1,transparent:true,opacity:o.op??.5,depthWrite:false});
// pieza suelta: geometría, material, posición y giro
const pz=(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const me=new THREE.Mesh(geo,m);me.position.set(x,y,z);me.rotation.set(rx,ry,rz);g.add(me);return me;};
const Bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d),Cy=(r,h,s=20,r2=r)=>new THREE.CylinderGeometry(r2,r,h,s),Rb=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,3,r);
const torno=(L,s=24)=>new THREE.LatheGeometry(L.map(([r,y])=>new THREE.Vector2(r,y)),s);
// etiquetas pintadas una vez
const TEX={};
const etiqueta=(k,w,h,f)=>TEX[k]||(TEX[k]=canvasTex(w,h,f));
const latax=()=>etiqueta('lata',256,128,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0d2a52');gr.addColorStop(1,'#071630');x.fillStyle=gr;x.fillRect(0,0,w,h);
  x.fillStyle='#3ad4ff';x.fillRect(0,14,w,6);x.fillRect(0,h-20,w,6);
  for(const o of[0,128]){x.fillStyle='#ffe23a';x.beginPath();x.moveTo(o+70,26);x.lineTo(o+44,70);x.lineTo(o+62,70);x.lineTo(o+50,104);x.lineTo(o+84,56);x.lineTo(o+66,56);x.lineTo(o+78,26);x.fill();
    x.font='900 30px Arial Black, Arial';x.fillStyle='#ffffff';x.fillText('VOLT',o+88,76);}});
const frascox=()=>etiqueta('frasco',128,64,(x,w,h)=>{x.fillStyle='#f4f1e8';x.fillRect(0,0,w,h);x.fillStyle='#c8202a';x.fillRect(0,0,w,10);x.fillRect(0,h-6,w,6);
  x.font='700 22px Arial';x.fillStyle='#24303c';x.fillText('Rx 400',10,40);x.font='12px Arial';x.fillText('Analgésico',10,56);});
// espoleta con cuchara y anilla para granadas, humo y cegadoras (y: altura de la tapa)
function espoleta(g,y,r){const m=mt('#9a9ea4',{metalness:.85,roughness:.32});pz(g,Cy(.013,.026,14),m,0,y+.013);pz(g,Cy(.016,.008,14),m,0,y+.004);
  const c=pz(g,Bx(.016,.075,.004),m,r+.004,y-.022,0,0,0,-.08);c.rotation.z=.12;pz(g,Bx(.016,.02,.004),m,r-.004,y+.018,0,0,0,-1.1);
  pz(g,new THREE.TorusGeometry(.012,.0022,8,20),m,-.022,y+.02,0,0,Math.PI/2,.5);}
// junta las piezas de un modelo que comparten material en una sola malla: un objeto del suelo pasa de ~9 dibujos a 1-3
// (en un pueblo hay cien objetos a la vista). Si lleva algo que no sea una malla normal, se deja como esta
function funde(g){let raro=false;g.traverse(o=>{if(o!==g&&!o.isMesh&&!o.isGroup&&o.type!=='Object3D')raro=true;if(o.isSkinnedMesh||o.isInstancedMesh||Array.isArray(o.material))raro=true;});if(raro)return g;
  g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),G=new Map(),M=new THREE.Matrix4();let n=0;
  g.traverse(o=>{if(!o.isMesh)return;const m=o.material,k=[m.type,m.color?.getHex(),m.emissive?.getHex(),m.emissiveIntensity,m.metalness,m.roughness,m.map?.uuid,m.normalMap?.uuid,m.transparent,m.opacity,m.side,m.vertexColors,m.flatShading].join();
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(M.multiplyMatrices(inv,o.matrixWorld));for(const a in geo.morphAttributes)delete geo.morphAttributes[a];
    if(!G.has(k))G.set(k,{m,L:[],s:false});const q=G.get(k);q.L.push(geo);q.s||=o.castShadow;n++;});
  if(n<=G.size)return g;
  const out=new THREE.Group();out.position.copy(g.position);out.quaternion.copy(g.quaternion);out.scale.copy(g.scale);out.userData={...g.userData};
  for(const{m,L,s}of G.values()){const comun=Object.keys(L[0].attributes).filter(a=>L.every(x=>x.attributes[a]&&x.attributes[a].itemSize===L[0].attributes[a].itemSize));
    for(const x of L)for(const a of Object.keys(x.attributes))if(!comun.includes(a))x.deleteAttribute(a);
    const f=mergeGeometries(L,false);if(!f)return g;const me=new THREE.Mesh(f,m);me.castShadow=s;out.add(me);}
  return out;}
function modeloDe(o){const k=o.k==='arma'?'a:'+o.a.id:o.k==='mun'?'m:'+o.m:o.k+(o.lv?o.lv:'');if(proto[k])return proto[k].clone();const g=new THREE.Group();let escala=1;
  if(o.k==='arma'){const w=makeWeapon(o.a.id,{},true);const b=new THREE.Box3().setFromObject(w);w.position.y=-b.min.y+.02;g.add(w);g.rotation.z=0;}
  else if(o.k==='mun'){// lata metálica de munición con la franja del calibre y tres cartuchos encima
    const c=MUN[o.m].c,oliva=mt('#3c4232',{metalness:.55,roughness:.5}),lat=mt('#c99a4a',{metalness:.9,roughness:.3});
    pz(g,Rb(.3,.15,.14,.012),oliva,0,.075);pz(g,Rb(.312,.026,.152,.008),oliva,0,.158);pz(g,Bx(.302,.034,.142),mt(c,{emissive:c,emissiveIntensity:.3}),0,.08);
    pz(g,Bx(.11,.012,.022),mt('#2a2d26',{metalness:.6}),0,.176);for(const x of[-.06,.06])pz(g,Bx(.012,.022,.024),mt('#2a2d26',{metalness:.6}),x,.17);
    pz(g,Bx(.03,.05,.02),oliva,.15,.13,0);
    for(let i=0;i<3;i++){const b=pz(g,Cy(.0055,.05,10),lat,-.06+i*.022,.177,.045,0,0,Math.PI/2);b.rotation.y=.25*i;const p=pz(g,new THREE.ConeGeometry(.0055,.016,10),mt(c,{metalness:.7,roughness:.35}),-.06+i*.022+Math.cos(.25*i)*.033,.177,.045-Math.sin(.25*i)*.033,0,.25*i,-Math.PI/2);}
  }
  else if(o.k==='casco'){const m=new THREE.Mesh(new THREE.SphereGeometry(.17,14,8,0,6.3,0,1.6),new THREE.MeshStandardMaterial({color:['#7a7356','#56604a','#23262a'][o.lv-1],roughness:.55}));m.position.y=.02;g.add(m);}
  else if(o.k==='chaleco'){const c=['#8a8060','#566048','#24262a'][o.lv-1];g.add(caja(.55,.1,.62,c));const p=caja(.4,.06,.4,'#1c1c1c');p.position.y=.12;g.add(p);}
  else if(o.k==='mochila'){const c=['#7a6a48','#4f5a3e','#2d3a4a'][o.lv-1];g.add(caja(.42,.22+o.lv*.05,.5,c));}
  else if(o.k==='venda'){escala=1.25;// dos rollos de gasa, uno a medio desenrollar, con su faja de papel
    const gasa=mt('#f1ece0',{roughness:.95}),alma=mt('#cfc5b0',{roughness:.9}),faja=mt('#3f78c4',{roughness:.7});
    for(const[x,z,ry]of[[-.04,0,0],[.07,.03,.5]]){pz(g,Cy(.042,.09,22),gasa,x,.042,z,0,ry,Math.PI/2);pz(g,Cy(.013,.092,12),alma,x,.042,z,0,ry,Math.PI/2);pz(g,Cy(.0425,.026,22),faja,x,.042,z,0,ry,Math.PI/2);}
    const t=pz(g,Bx(.085,.003,.16),gasa,-.04,.002,.1);t.rotation.y=.12;pz(g,Bx(.085,.012,.03),gasa,-.04,.02,.045,.9,.12,0);}
  else if(o.k==='botiquin'){escala=1.2;// maletín blanco de plástico con cruz, cierres y asa
    const blanco=mt('#f2f2ee',{roughness:.35}),gris=mt('#9aa0a6',{roughness:.4,metalness:.3}),rojo=mt('#d0202a',{roughness:.45});
    pz(g,Rb(.36,.13,.26,.025),blanco,0,.065);pz(g,Bx(.364,.008,.264),gris,0,.088);
    pz(g,Bx(.15,.006,.048),rojo,0,.131);pz(g,Bx(.048,.006,.15),rojo,0,.131);
    for(const x of[-.11,.11]){pz(g,Bx(.035,.03,.012),gris,x,.085,.133);}
    pz(g,new THREE.TorusGeometry(.04,.008,8,18,Math.PI),gris,0,.1,.132,0,0,0);
    pz(g,Bx(.006,.07,.2),blanco,.18,.06,0);}
  else if(o.k==='kit'){escala=1.15;// bolsa de trauma naranja con correas, cremallera y cruz
    const lona=mt('#e0622a',{roughness:.85}),negro=mt('#202224',{roughness:.8}),blanco=mt('#f4f4f0',{roughness:.6}),rojo=mt('#c8202a',{roughness:.6}),refl=mt('#e8f04a',{roughness:.4,emissive:'#e8f04a',emissiveIntensity:.15});
    pz(g,Rb(.48,.2,.3,.06),lona,0,.1);pz(g,Bx(.44,.008,.008),negro,0,.19,.12);pz(g,Bx(.44,.008,.008),negro,0,.19,-.12);
    for(const x of[-.14,.14])pz(g,Bx(.045,.206,.306),negro,x,.1,0);
    pz(g,Cy(.062,.006,28),blanco,0,.201);pz(g,Bx(.07,.008,.022),rojo,0,.204);pz(g,Bx(.022,.008,.07),rojo,0,.204);
    pz(g,Bx(.36,.022,.004),refl,0,.07,.151);pz(g,Bx(.36,.022,.004),refl,0,.07,-.151);
    pz(g,new THREE.TorusGeometry(.05,.01,8,18,Math.PI),negro,0,.2,0,0,Math.PI/2,0);}
  else if(o.k==='bebida'){escala=1.3;// lata de bebida energética
    const metal=mt('#c9cdd2',{metalness:.9,roughness:.25});
    const t=latax();pz(g,Cy(.033,.118,28),new THREE.MeshStandardMaterial({map:t,roughness:.3,metalness:.55}),0,.071);
    pz(g,torno([[0,0],[.026,0],[.031,.005],[.033,.012]],28),metal);pz(g,torno([[.033,.13],[.028,.143],[.0245,.148],[.025,.152],[.022,.152],[0,.149]],28),metal);
    pz(g,Bx(.012,.002,.022),metal,0,.152,.006);}
  else if(o.k==='analgesico'){escala=1.3;// bote naranja translúcido con tapa blanca, etiqueta y dos pastillas fuera
    const ambar=VIDRIO({c:'#e98a2a',op:.72}),tapa=mt('#f6f6f2',{roughness:.5});
    pz(g,Cy(.032,.085,24),ambar,0,.0425);pz(g,Cy(.0325,.045,24,.0325),new THREE.MeshStandardMaterial({map:frascox(),roughness:.6}),0,.045);
    pz(g,Cy(.024,.04,16),mt('#f4ead8',{roughness:.6}),0,.025);
    pz(g,Cy(.036,.028,28),tapa,0,.099);for(let i=0;i<14;i++){const a=i/14*Math.PI*2;pz(g,Bx(.004,.024,.004),tapa,Math.cos(a)*.036,.099,Math.sin(a)*.036,0,-a,0);}
    for(const[x,z,a]of[[.06,.02,.4],[.055,-.03,1.9]]){const c=new THREE.CapsuleGeometry(.0055,.012,4,10);pz(g,c,mt('#ffffff',{roughness:.4}),x,.006,z,Math.PI/2,0,a);}}
  else if(o.k==='adrenalina'){escala=1.25;// jeringa grande: cuerpo transparente, líquido rojo, émbolo y aguja
    const cuerpo=VIDRIO({c:'#e8f2f6',op:.4}),liq=mt('#ff2a4a',{emissive:'#ff2a4a',emissiveIntensity:.35,roughness:.2}),gris=mt('#b8bcc2',{metalness:.8,roughness:.3}),naranja=mt('#ff8a1a',{roughness:.5});
    const y=.018;pz(g,Cy(.017,.15,20),cuerpo,0,y,0,0,0,Math.PI/2);pz(g,Cy(.0135,.1,16),liq,.02,y,0,0,0,Math.PI/2);
    pz(g,Cy(.0145,.012,16),mt('#202224'),-.031,y,0,0,0,Math.PI/2);pz(g,Cy(.004,.07,10),gris,-.1,y,0,0,0,Math.PI/2);pz(g,Cy(.018,.006,20),gris,-.136,y,0,0,0,Math.PI/2);
    pz(g,Bx(.006,.016,.06),gris,-.074,y,0);pz(g,new THREE.ConeGeometry(.012,.022,16),gris,.086,y,0,0,0,-Math.PI/2);pz(g,Cy(.0012,.05,6),gris,.12,y,0,0,0,Math.PI/2);
    pz(g,Cy(.0172,.018,20),naranja,.045,y,0,0,0,Math.PI/2);}
  else if(o.k==='granada'){escala=1.3;// cuerpo segmentado verde oliva
    const oliva=mt('#4b5a36',{roughness:.6}),osc=mt('#323c24',{roughness:.7});
    const s=pz(g,new THREE.SphereGeometry(.044,20,14),oliva,0,.054);s.scale.set(1,1.22,1);
    for(const y of[-.02,0,.02])pz(g,new THREE.TorusGeometry(Math.sqrt(.044**2-(y/1.22)**2)+.001,.0025,6,24),osc,0,.054+y,0,Math.PI/2,0,0);
    for(let i=0;i<3;i++)pz(g,new THREE.TorusGeometry(.0455,.0022,6,24),osc,0,.054,0,0,i*Math.PI/3,0).scale.set(1,1.22,1);
    espoleta(g,.104,.03);}
  else if(o.k==='humo'||o.k==='cegadora'){escala=1.3;const humo=o.k==='humo',cuerpo=mt(humo?'#7d8a80':'#2a2c30',{roughness:.55,metalness:humo?.3:.5}),banda=mt(humo?'#5bd06a':'#e8e6e0',{roughness:.5});
    pz(g,Cy(.032,.13,24),cuerpo,0,.065);for(const y of[.012,.118])pz(g,Cy(.0335,.008,24),mt('#55585c',{metalness:.7}),0,y);
    if(humo){pz(g,Cy(.0328,.03,24),banda,0,.08);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;pz(g,Cy(.004,.004,8),mt('#202224'),Math.cos(a)*.022,.1305,Math.sin(a)*.022);}}
    else{pz(g,Cy(.0328,.012,24),banda,0,.1);for(const y of[.04,.072])for(let i=0;i<10;i++){const a=i/10*Math.PI*2;pz(g,Cy(.006,.004,10),mt('#0e0f10'),Math.cos(a)*.0318,y,Math.sin(a)*.0318,0,-a,Math.PI/2);}}
    espoleta(g,.13,.032);}
  else if(o.k==='molotov'){escala=1.2;// botella de vidrio verde con gasolina y el trapo metido en el cuello
    pz(g,torno([[0,0],[.034,0],[.037,.006],[.037,.13],[.03,.158],[.0135,.188],[.0135,.232],[.0155,.236],[.0135,.24]],26),VIDRIO({c:'#3f7a3a',op:.55}));
    pz(g,torno([[0,.004],[.033,.004],[.033,.095],[0,.095]],22),mt('#d88a2a',{transparent:true,opacity:.8,roughness:.2,emissive:'#7a3a0a',emissiveIntensity:.25}));
    const trapo=mt('#d9ccae',{roughness:1});pz(g,Cy(.012,.05,10),trapo,0,.25);const c=pz(g,Bx(.04,.07,.006),trapo,.018,.255,0,0,0,-.5);c.rotation.y=.3;
    pz(g,new THREE.TorusGeometry(.0145,.003,6,16),mt('#6a4a2a'),0,.226,0,Math.PI/2,0,0);
    pz(g,Bx(.05,.06,.002),mt('#e8e0c8',{roughness:.9}),0,.07,.0372);}
  else if(o.k==='gasolina'){// bidón rojo con la X en relieve, tres asas y boca con tapón
    const rojo=mt('#b4231b',{roughness:.42,metalness:.25}),osc=mt('#202224',{roughness:.6});
    pz(g,Rb(.34,.44,.16,.022),rojo,0,.22);
    for(const z of[-.081,.081])for(const a of[-.62,.62])pz(g,Bx(.36,.028,.01),rojo,0,.21,z,0,0,a);
    for(const x of[-.05,0,.05])pz(g,Bx(.016,.05,.025),rojo,x,.46,-.03);pz(g,Bx(.14,.016,.03),rojo,0,.49,-.03);
    pz(g,Cy(.018,.05,14),rojo,.12,.45,.04,0,0,-.5);pz(g,Cy(.021,.022,14),osc,.135,.475,.04,0,0,-.5);
    pz(g,Bx(.3,.012,.13),osc,0,.006,0);}
  else if(o.k==='muelle'){escala=1.3;g.add(cil(.045,.11,'#2b3036',14));const b=cil(.047,.03,'#58d6ff',14);b.position.y=.06;b.material=mt('#58d6ff',{emissive:'#1aa8ff',emissiveIntensity:1.2});g.add(b);const t=cil(.012,.04,'#c9ced4',8);t.position.y=.13;g.add(t);}
  else if(o.k==='escudo'){escala=1.2;const c=caja(.26,.07,.18,'#2d3440');g.add(c);const f=caja(.24,.015,.16,'#7fb2ff',1.2);f.position.y=.075;g.add(f);}
  else if(o.k==='arbusto'){escala=1.2;for(const[x,y,z,r]of[[0,.07,0,.09],[.07,.05,.03,.06],[-.06,.05,-.02,.065],[0,.12,.02,.055]]){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(r,0),mt('#4f8f35'));b.position.set(x,y,z);g.add(b);}}
  else if(o.k==='mina'){escala=1.3;const d=cil(.09,.035,'#3a3f34',18);g.add(d);const l=caja(.025,.02,.025,'#ff3020',2);l.position.y=.045;g.add(l);}
  else if(ACC[o.k]){const op=ACC[o.k]==='optic',m=op?cil(.05,.26,'#1c1e22'):caja(.12,.06,.18,'#24262a');if(op){m.rotation.z=Math.PI/2;m.position.y=.05;}g.add(m);}
  else g.add(caja(.2,.2,.2,'#888'));
  if(escala!==1)for(const m of g.children)m.position.multiplyScalar(escala),m.scale.multiplyScalar(escala);
  g.traverse(m=>{if(m.isMesh){m.castShadow=false;m.userData.keep=1;}});
  proto[k]=funde(g);return proto[k].clone();}
// el mismo modelo, para lo que se lanza (el cóctel en el aire)
export const modeloObjeto=k=>modeloDe(typeof k==='string'?{k,n:1}:k);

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
