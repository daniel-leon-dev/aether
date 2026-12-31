// Muebles de verdad dentro de las casas, cabañas, bloques, barracones, el motel y la tienda de la gasolinera de la isla.
// Son los del "Furniture Kit" de Kenney (CC0) y van dentro de la malla de cada edificio (W.G), así que no añaden nada
// que dibujar aparte. Los grandes (camas, sofás, neveras, armarios, mostradores) chocan como una caja; los pequeños no.
// Coordenadas del edificio: la puerta principal da a +z. Con giro 0 un mueble mira a -z (su espalda queda en +z).
import {geoMueble,medida} from './mobiliario.js';
import {rng,THREE} from './util.js';
const PI=Math.PI,E=PI/2;
// giro para que el mueble mire hacia (dx,dz)
const mira=(dx,dz)=>Math.atan2(-dx,-dz);
export function mueble(W,n,x,y,z,ry=0,o={}){
  if(W.modo==='cajas'&&!o.choca)return;const {geo,col}=geoMueble(n);
  W.G(geo,x,y,z,'blanco',{ry,col,tint:o.tint||[1,1,1],box:o.choca?1:0});}
// pegado a una pared: centro del mueble a su fondo/2 de la cara interior de la pared, mirando hacia dentro
const contra=(W,n,pared,u,y,lim,o={})=>{const [w,,d]=medida(n),e=d/2+.02;
  if(pared==='n')mueble(W,n,u,y,lim+e,PI,o);       // pared de atras (z=lim), mira a +z
  else if(pared==='s')mueble(W,n,u,y,lim-e,0,o);   // pared de delante, mira a -z
  else if(pared==='e')mueble(W,n,lim-e,y,u,E,o);   // pared este (x=lim), mira a -x
  else mueble(W,n,lim+e,y,u,-E,o);};               // pared oeste, mira a +x
const TELA=[[.55,.62,.8],[.85,.55,.45],[.6,.75,.55],[.9,.85,.7],[.7,.6,.85]];
// sillas alrededor de una mesa de w x d (largo en x) centrada en x,z
function sillas(W,x,y,z,w,d,n=4,tint){const s=[[0,d/2+.35,0,-1],[0,-d/2-.35,0,1],[w/2+.35,0,-1,0],[-w/2-.35,0,1,0]];
  for(let i=0;i<n;i++){const[a,b,dx,dz]=s[i];mueble(W,'chairCushion',x+a,y,z+b,mira(dx,dz),{tint});}}
// ---------- casas de pueblo y casas grandes (planta baja: cocina, comedor y salon; arriba: dormitorio) ----------
// w,d: medidas de la casa; T: grosor de muro; f: piso; y: altura del suelo; mesa: si hay mesa en el centro (.6,.2)
export function pisoCasa(W,{w,d,T,f,y,pisos,id,mesa}){const r=rng(id*31+f*7+5),w2=w/2,d2=d/2,xi=w2-T,zi=d2-T,tela=TELA[id%TELA.length];
  if(mesa)sillas(W,.6,y,.2,1.5,.85,4,[.9,.8,.7]);
  if(f===0){
    // cocina en la esquina del fondo al oeste: nevera, fregadero y armario con microondas y cafetera
    contra(W,'kitchenFridge','n',-xi+.45,y,-zi,{choca:1});contra(W,'kitchenCabinet','n',-xi+1.33,y,-zi,{choca:1});
    contra(W,'kitchenSink','n',-xi+2.21,y,-zi,{choca:1});mueble(W,'kitchenCoffeeMachine',-xi+1.33,y+.9,-zi+.3,PI);
    // salon: sofa contra la pared este mirando al oeste, mesa baja delante, lampara de pie y una planta
    contra(W,'loungeSofa','e',1.1,y,xi,{choca:1,tint:tela});
    mueble(W,'tableCoffee',xi-1.55,y,1.1,E);mueble(W,'books',xi-1.5,y+.46,1.2,.4);
    mueble(W,'lampRoundFloor',xi-.25,y,2.35);mueble(W,'pottedPlant',xi-.3,y,zi-.3);
    if(r()<.6)mueble(W,'radio',xi-1.6,y+.46,.75,E);
    mueble(W,'trashcan',-xi+3,y,-zi+.3);
  }else{
    // dormitorio: cama con el cabecero en la pared este, mesilla, armario al fondo y alfombra
    const zc=Math.min(1.8,zi-.75);
    mueble(W,'bedSingle',xi-1.14,y,zc,E,{choca:1,tint:tela});
    mueble(W,'cabinetBedDrawer',xi-.27,y,zc+.9,E);mueble(W,'lampSquareFloor',xi-.2,y,zc-.85);
    contra(W,'bookcaseClosedWide','n',-xi+.85,y,-zi,{choca:1});
    if(r()<.35)mueble(W,'bear',xi-1.3,y+.55,zc,E);
    if(w>10){mueble(W,'bedSingle',xi-1.14,y,zc-1.5,E,{choca:1,tint:TELA[(id+2)%TELA.length]});}
  }}
// ---------- bloques del pueblo: oficinas (y la recepcion y las habitaciones del motel) ----------
export function pisoBloque(W,{w,d,T,f,y,id,motel}){const w2=w/2,d2=d/2,xi=w2-T,zi=d2-T,r=rng(id*17+f*3+1);
  if(motel){
    if(f===0){
      // recepcion: mostrador, sofas de espera, planta y maquina de cafe
      for(let i=0;i<3;i++)mueble(W,'kitchenBar',xi-1.8,y,-.6+i*.86,E,{choca:1});
      mueble(W,'computerScreen',xi-1.75,y+.84,0,-E);mueble(W,'chairDesk',xi-.9,y,0,-E);
      contra(W,'loungeSofaLong','n',-1,y,-zi,{choca:1,tint:[.85,.4,.35]});mueble(W,'tableCoffeeGlass',-1,y,-zi+2.3);
      mueble(W,'pottedPlant',xi-.3,y,zi-.3);mueble(W,'pottedPlant',-1-1.4,y,-zi+.35);
      contra(W,'kitchenFridgeSmall','e',-zi+1.9,y,xi,{choca:1});mueble(W,'kitchenCoffeeMachine',xi-.3,y+1.2,-zi+1.9,E);
    }else{
      // habitaciones: camas en fila con el cabecero en la pared este y en la del fondo, mesillas y tele
      for(const z of[-1.2,zi-1.4]){mueble(W,'bedSingle',xi-1.14,y,z,E,{choca:1,tint:TELA[(id+z|0)%5]});mueble(W,'cabinetBedDrawer',xi-.27,y,z+.85,E);}
      contra(W,'cabinetTelevision','n',1.5,y,-zi,{choca:1});mueble(W,'televisionModern',1.5,y+.62,-zi+.25,PI);
      contra(W,'bookcaseClosedWide','n',-2,y,-zi,{choca:1});
    }
    return;}
  // oficinas: mesas con ordenador y silla, archivadores y alguna planta
  const filas=[-zi+2,1.3];
  for(const z of filas)for(const x of[xi-1.2,xi-3.2]){if(r()<.15)continue;mueble(W,'desk',x,y,z,0,{choca:1});mueble(W,'computerScreen',x,y+.77,z-.15,0);mueble(W,'computerKeyboard',x,y+.77,z+.15,0);mueble(W,'chairDesk',x,y,z+.75,0,{tint:[.5,.55,.7]});}
  for(const x of[-2,-1.2]){contra(W,'bookcaseOpen','n',x,y,-zi,{choca:1});for(const h of[.42,.86,1.3])if(r()<.8)mueble(W,'books',x+(r()-.5)*.3,y+h,-zi+.26,PI);}
  mueble(W,'pottedPlant',xi-.3,y,zi-.3);mueble(W,'kitchenCoffeeMachine',-1.6,y+1.76,-zi+.28,PI);
  if(r()<.5)mueble(W,'cardboardBoxClosed',xi-.3,y,-zi+.3);}
// ---------- barracon militar: literas en fila contra la pared del fondo y taquillas ----------
export function barracon(W,{w,d,T}){const xi=w/2-T,zi=d/2-T;
  for(const x of[-xi+.7,-xi+3.8,-xi+7.3,-xi+10.9]){mueble(W,'bedSingle',x,0,-zi+1.14,PI,{choca:1,tint:[.55,.62,.45]});mueble(W,'cabinetBedDrawer',x+.85,0,-zi+.25,PI,{tint:[.6,.65,.55]});}
  contra(W,'bookcaseClosedWide','e',zi-1.2,0,xi,{choca:1,tint:[.55,.6,.5]});mueble(W,'table',-xi+1.5,0,zi-1.2,0,{choca:1});sillas(W,-xi+1.5,0,zi-1.2,1.68,.9,2);}
// ---------- cabaña (y las del motel): cama, mesilla, silla junto a la mesa y alfombra ----------
export function cabana(W,{id}){const tela=TELA[id%TELA.length];
  mueble(W,'bedSingle',-2.1,0,-1.07,PI,{choca:1,tint:tela});mueble(W,'cabinetBedDrawer',-1.2,0,-1.98,PI);
  mueble(W,'chair',1.6,0,-.75,0);mueble(W,'rugRound',.3,0,.6,0,{tint:[.8,.55,.45]});mueble(W,'lampSquareFloor',2.5,0,-1.95);
  if(id%3===0)mueble(W,'radio',1.6,.75,-1.5,0);}
// ---------- tienda de la gasolinera (nave de 18 x 12): estanterias, neveras, mostrador y cafe ----------
// devuelve los sitios del botin (en coordenadas del edificio)
export function tiendaGasolinera(W,{w,d,T}){const xi=w/2-T,zi=d/2-T,sp=[];
  // neveras de bebidas en la pared del fondo
  for(let i=0;i<6;i++)contra(W,'kitchenFridge','n',-xi+.6+i*.88,0,-zi,{choca:1,tint:i%2?[.85,.95,1]:[1,1,1]});
  // gondolas: dos filas de estanterias con genero de colores (cajas finas, sin choque) sobre un mueble que si choca
  for(const x of[-5.8,-2.8])for(const z of[1,3.4]){W.B(x,0,z,2.2,1.5,.7,'metal',{tint:[.75,.78,.8]});
    for(const yy of[.5,1.05]){W.B(x,yy,z,2.3,.05,.8,'blanco',{nc:1});for(let j=0;j<6;j++)W.B(x-.95+j*.38,yy+.05,z,.3,.3,.72,'blanco',{nc:1,tint:[[.9,.25,.2],[.95,.75,.2],[.2,.55,.9],[.3,.75,.35]][(j+(x>0?1:0)+(yy>.6?2:0))%4]});}
    sp.push([x,0,z+1]);}
  // mostrador con caja junto a la entrada, cafe y microondas, y la papelera
  for(let i=0;i<3;i++)mueble(W,'kitchenBar',4.2,0,1.6+i*.86,-E,{choca:1});
  mueble(W,'computerScreen',4.25,.84,2.5,E);mueble(W,'kitchenCoffeeMachine',4.2,.84,1.5,-E);mueble(W,'stoolBar',5.2,0,2.4,-E);
  contra(W,'kitchenCabinet','e',-zi+2,0,xi,{choca:1});mueble(W,'kitchenMicrowave',xi-.4,.9,-zi+2,E);
  mueble(W,'trashcan',2.6,0,zi-.4);mueble(W,'pottedPlant',-xi+.35,0,zi-.35);
  for(const[x,z]of[[xi-.6,-zi+.6],[xi-1.2,-zi+.5],[xi-.6,-zi+1.2]])mueble(W,x>xi-1?'cardboardBoxClosed':'cardboardBoxOpen',x,0,z,0);
  sp.push([2,0,-zi+1.6],[4.2,0,.4],[-xi+1.4,0,zi-1.4]);
  return sp;}
// ---------- casas de madera del kit (8 x 6): sillas, cocina, tele sobre el aparador; arriba, cama ----------
export function pisoKit(W,{f,y,id}){const tela=TELA[id%TELA.length];
  if(f===0){
    for(const x of[2.2,3])mueble(W,'chairCushion',x,y,-1.42,0,{tint:[.9,.8,.7]});
    contra(W,'kitchenFridge','n',-.4,y,-2.9,{choca:1});contra(W,'kitchenSink','n',.5,y,-2.9,{choca:1});
    mueble(W,'televisionModern',3.48,y+1.15,1.4,E);mueble(W,'pottedPlant',3.6,y,2.6);mueble(W,'lampRoundFloor',-3.7,y,2.5);
  }else{
    mueble(W,'bedSingle',-2.78,y,1.4,-E,{choca:1,tint:tela});mueble(W,'cabinetBedDrawer',-3.65,y,2.3,-E);
    if(id%3===1)mueble(W,'bear',-2.6,y+.55,1.4,-E);mueble(W,'lampSquareFloor',-3.75,y,.45);
  }}
// ---------- escuela (24 x 14, dos plantas): un aula por planta mirando a la pizarra del muro de delante ----------
export function aulaEscuela(W,{w,d,T,y,f,id}){const xi=w/2-T,zi=d/2-T,r=rng(id*13+f*5+3);
  // pupitres en filas, dejando libre el paso de la puerta y la mesa del centro
  for(const x of[-8.4,-6.6,3.6,5.6,7.6])for(const z of[-3.6,-1.6,.6,2.6]){if(x<0&&z>2)continue;
    mueble(W,'desk',x,y,z,PI,{choca:1,tint:[.95,.9,.8]});mueble(W,'chair',x-.35,y,z-.62,PI);mueble(W,'chair',x+.35,y,z-.62,PI);
    if(r()<.35)mueble(W,'books',x+(r()-.5)*.8,y+.77,z,r()*6);if(r()<.2)mueble(W,'laptop',x+(r()-.5)*.6,y+.77,z,PI);}
  // mesa del profesor junto a la pizarra, estanterias con libros al fondo, plantas y percha
  mueble(W,'desk',2.2,y,5.3,0,{choca:1});mueble(W,'chairDesk',2.2,y,6.05,0);mueble(W,'laptop',2.4,y+.77,5.3,0);mueble(W,'books',1.8,y+.77,5.2,.3);
  for(const x of[-2.4,-1.6]){contra(W,'bookcaseOpen','n',x,y,-zi,{choca:1});for(const h of[.42,.86,1.3])if(r()<.85)mueble(W,'books',x+(r()-.5)*.3,y+h,-zi+.26,PI);}
  mueble(W,'pottedPlant',xi-.3,y,zi-.3);mueble(W,'pottedPlant',-xi+.35,y,-zi+.35);mueble(W,'trashcan',3.6,y,zi-.3);
  if(f===0)mueble(W,'coatRackStanding',-6.2,y,zi-.4);}
// ---------- central electrica (nave de 26 x 18): turbinas, armarios electricos, sala de control y tuberias ----------
const TUBO=new THREE.CylinderGeometry(1,1,1,24);
export function centralElectrica(W,{w,d,T}){const xi=w/2-T,zi=d/2-T,sp=[],ac={tint:[.55,.6,.66]},am=[1,.78,.1];
  // dos turbinas tumbadas a lo largo, con su bancada, una carcasa de colores y la tuberia que sube al techo
  for(const s of[-1,1]){const x=s*7.8;
    W.B(x,0,3,3,.5,5.6,'hormigon',{tint:[.7,.7,.7]});
    W.G(TUBO,x,1.75,3,'metal',{s:[1.25,5,1.25],rx:PI/2,box:1,tint:[.35,.5,.62]});
    W.G(TUBO,x,1.75,.35,'metal',{s:[1.4,.3,1.4],rx:PI/2,tint:[.25,.27,.3]});W.G(TUBO,x,1.75,5.65,'metal',{s:[1.4,.3,1.4],rx:PI/2,tint:[.25,.27,.3]});
    W.G(TUBO,x,1.75,-.3,'metal',{s:[.7,1,.7],rx:PI/2,tint:am});
    W.G(TUBO,x,5.8,3,'metal',{s:[.28,5.2,.28],tint:[.6,.6,.62]});W.G(TUBO,s*10.4,8.2,3,'metal',{s:[.28,5.2,.28],rz:PI/2,tint:[.6,.6,.62]});
    for(const z of[-.15,6.15])W.B(x,0,z,3.2,.02,.12,'blanco',{nc:1,tint:am});for(const a of[-1,1])W.B(x+a*1.6,0,3,.12,.02,6.4,'blanco',{nc:1,tint:am});
    sp.push([x-s*2.2,0,3]);}
  // armarios electricos en la pared oeste, con luces
  for(let i=0;i<4;i++){const z=-1.6+i*1.65;contra(W,'bookcaseClosedWide','w',z,0,-xi,{choca:1,...ac});W.B(-xi+.53,1.2,z-.4,.02,.06,.06,'blanco',{nc:1,tint:i%2?[.2,1,.3]:[1,.2,.15]});}
  // sala de control contra la pared del fondo: mesas con pantallas, sillas y un panel grande
  for(const x of[-3.2,-1.4,.4,2.2]){mueble(W,'desk',x,0,-zi+.6,0,{choca:1});mueble(W,'computerScreen',x-.3,.77,-zi+.45,0);mueble(W,'computerScreen',x+.35,.77,-zi+.45,0);mueble(W,'chairDesk',x,0,-zi+1.35,0,{tint:[.4,.45,.55]});}
  W.B(-.5,1.6,-zi+.04,7,1.8,.08,'blanco',{nc:1,tint:[.08,.1,.14]});for(let i=0;i<10;i++)W.B(-3.6+i*.7,2.3-(i%3)*.35,-zi+.1,.4,.18,.02,'blanco',{nc:1,tint:i%3?[.2,.8,1]:[1,.7,.1]});
  mueble(W,'kitchenCoffeeMachine',4,0,-zi+.3,PI);mueble(W,'trashcan',4.6,0,-zi+.3);
  sp.push([-1.4,0,-zi+2.4],[xi-2,0,-zi+2],[-xi+2,0,zi-2]);
  return sp;}
// ---------- locales de las naves del pueblo (la boca del tunel queda al fondo, en el centro) ----------
// prision: en cada celda una cama de verdad con el cabecero en la pared, vater y lavabo
export function celda(W,lado,z){const z0=z-1.65,z1=z+1.65;
  W.B(lado*7.6,0,z1-.66,2.25,.55,1.14,'metal',{nv:1});mueble(W,'bedSingle',lado*7.57,0,z1-.66,lado*E,{tint:[.62,.64,.66]});
  mueble(W,'toilet',lado*5.4,0,z0+.57,PI,{choca:1});mueble(W,'bathroomSink',lado*4.3,0,z0+.38,PI);}
// supermercado: neveras al fondo, cajas registradoras con pantalla y taburete, carteles de pasillo y genero en cajas
export function superMercado(W){
  for(const lado of[-1,1]){for(let i=0;i<6;i++)mueble(W,'kitchenFridge',lado*(2.8+i*.88),0,-5.55,PI,{choca:1,tint:i%2?[.85,.95,1]:[1,1,1]});
    mueble(W,'computerScreen',lado*4.6,.95,3.6,lado*E);mueble(W,'stoolBar',lado*4.3,0,4.6,0);
    for(const x of[2.4,5.6])W.B(lado*x,2.4,-1,.9,.4,.05,'blanco',{nc:1,tint:x>4?[1,.75,.1]:[.1,.7,.35]});
    mueble(W,'cardboardBoxClosed',lado*8.2,0,4.4,0);mueble(W,'cardboardBoxOpen',lado*8.1,0,3.7,.3);mueble(W,'pottedPlant',lado*1.6,0,5.4);}
  mueble(W,'trashcan',2.4,0,5.4);}
// estacion de metro: taquilla con mostrador, bancos de espera, panel de salidas, maquinas de bebidas y papeleras
export function estacion(W){const sp=[];
  for(let i=0;i<3;i++)mueble(W,'kitchenBar',6.4,0,1.6+i*.86,-E,{choca:1});mueble(W,'computerScreen',6.45,.84,2.5,E);mueble(W,'chairDesk',7.4,0,2.5,E);
  W.B(7.6,1,2.5,.05,2.4,3.2,'blanco',{nc:1,tint:[.7,.78,.85]});
  for(const x of[-6.5,-4.8,-3.1])for(const z of[-1.2,1.4]){mueble(W,'benchCushion',x,0,z,PI,{choca:1,tint:[.3,.5,.85]});mueble(W,'benchCushion',x,0,z+.42,0,{choca:1,tint:[.3,.5,.85]});}
  // panel de salidas sobre la boca del tunel
  W.B(0,3.1,-5.55,3.6,.9,.08,'blanco',{nc:1,tint:[.04,.05,.07]});for(let i=0;i<3;i++)W.B(-.3,2.85+i*.25,-5.5,2.6,.09,.02,'blanco',{nc:1,tint:[1,.7,.1]});
  for(const x of[-8.1,-7.2])mueble(W,'kitchenFridge',x,0,-5.55,PI,{choca:1,tint:[1,.45,.4]});
  for(const[x,z]of[[-2,4.8],[2.6,-4.9],[-8.1,4.8]])mueble(W,'trashcan',x,0,z);mueble(W,'pottedPlant',8.1,0,-5.3);mueble(W,'pottedPlant',2,0,5.3);
  sp.push([-4.8,0,3],[5,0,-3],[-5,0,-3.4],[4.6,0,4.2]);return sp;}
// ---------- naves de almacen, talleres, granjas y hangares: estanterias de carga, palés, bidones y banco de trabajo ----------
export function almacen(W,{w,d,T}){const w2=w/2,d2=d/2,xi=w2-T,zi=d2-T,r=rng(w*7+d),ac={tint:[.3,.42,.62]},na=[.95,.55,.12];
  const puerta=w*.8-w2;
  // estanterias de carga contra el fondo (sin tapar la puerta de atras): postes azules, baldas naranjas y cajas
  for(const[a,b]of[[-w2+4,-1],[1.2,puerta-1.2]]){if(b-a<1.6)continue;const L=b-a,cx=(a+b)/2,z=-zi+.4;
    for(let i=0;i<=Math.round(L/1.8);i++)W.B(a+i*L/Math.round(L/1.8),0,z,.08,3.2,.8,'metal',ac);
    W.B(cx,0,z,L,.1,.8,'metal',{nv:1});
    for(const y of[1.05,2.15]){W.B(cx,y,z,L,.08,.82,'blanco',{nc:1,tint:na});for(let x=a+.35;x<b-.3;x+=.5)if(r()<.75)mueble(W,r()<.5?'cardboardBoxClosed':'cardboardBoxOpen',x,y+.08,z,r()<.5?0:E);}
    for(let x=a+.35;x<b-.3;x+=.5)if(r()<.5)mueble(W,'cardboardBoxClosed',x,0,z,0);}
  // palés con cajas y bidones de colores
  for(const[x,z]of[[-w2+3.4,d2-4.6],[2.8,d2-3]]){W.B(x,0,z,1.2,.14,1,'madera',{tint:[.75,.6,.42]});for(const[a,b]of[[-.3,-.25],[.3,-.25],[0,.25]])mueble(W,'cardboardBoxClosed',x+a,.14,z+b,0);}
  for(let i=0;i<4;i++){const x=w2-1.1-(i%2)*.65,z=-zi+3.5+(i>>1)*.65;W.G(TUBO,x,.45,z,'metal',{s:[.29,.9,.29],box:1,tint:[[.75,.15,.1],[.15,.4,.75],[.2,.55,.25],[.8,.6,.1]][i]});}
  // banco de trabajo contra la pared este con cajas de herramientas y lampara
  mueble(W,'table',xi-.46,0,d2-2.2,E,{choca:1,tint:[.65,.55,.45]});mueble(W,'cardboardBoxOpen',xi-.5,.65,d2-2.6,E);mueble(W,'radio',xi-.4,.65,d2-1.7,E);
  W.B(xi-.45,.65,d2-2.15,.25,.18,.5,'metal',{nc:1,tint:[.8,.12,.08]});mueble(W,'lampSquareFloor',xi-.25,0,d2-3.3);}
// ---------- radar (nave de 20 x 16): sala de control con la consola redonda del radar, puestos con pantallas,
// pantalla grande con el mapa, armarios de ordenadores y sillas ----------
export function salaRadar(W,{w,d,T}){const xi=w/2-T,zi=d/2-T,sp=[],verde=[.2,1,.45],osc=[.05,.07,.09];
  // consola central: mesa redonda con la pantalla verde y sus anillos, y sillas alrededor
  mueble(W,'tableRound',0,0,0,0,{choca:1,tint:[.5,.55,.6]});
  W.G(TUBO,0,.75,0,'blanco',{s:[.62,.02,.62],tint:osc});for(const r of[.55,.38,.2])W.G(TUBO,0,.762,0,'blanco',{s:[r,.004,r],tint:verde.map(v=>v*(.4+r))});
  W.B(.22,.765,.1,.44,.004,.02,'blanco',{nc:1,tint:verde});for(const[x,z]of[[.3,-.2],[-.25,.25],[-.1,-.35]])W.B(x,.766,z,.04,.004,.04,'blanco',{nc:1,tint:[1,.3,.2]});
  for(let i=0;i<4;i++){const a=i*E+E/2;mueble(W,'chairDesk',Math.sin(a)*1.25,0,Math.cos(a)*1.25,a,{tint:[.35,.4,.5]});}
  // puestos contra el fondo con dos pantallas cada uno, y la pantalla grande del mapa encima
  for(const x of[-5.2,-3.2,3.2,5.2]){mueble(W,'desk',x,0,-zi+.6,0,{choca:1});mueble(W,'computerScreen',x-.32,.77,-zi+.45,0);mueble(W,'computerScreen',x+.35,.77,-zi+.45,0);mueble(W,'computerKeyboard',x,.77,-zi+.8,0);mueble(W,'chairDesk',x,0,-zi+1.4,0,{tint:[.35,.4,.5]});}
  W.B(0,1.4,-zi+.05,5,2.6,.08,'blanco',{nc:1,tint:osc});W.B(0,1.55,-zi+.1,4.6,2.3,.02,'blanco',{nc:1,tint:[.04,.18,.12]});
  for(const[x,y,a,b]of[[-1.2,2.4,1.6,.9],[1,2,1.3,1.1],[-.4,1.9,.7,.4],[1.6,2.9,.6,.4]])W.B(x,y,-zi+.12,a,b,.01,'blanco',{nc:1,tint:[.1,.4,.22]});
  for(let i=0;i<6;i++)W.B(-2+i*.8,2.3+((i*7)%3)*.3,-zi+.13,.08,.08,.01,'blanco',{nc:1,tint:i%2?[1,.3,.2]:verde});
  // armarios de ordenadores en la pared oeste, con luces
  for(let i=0;i<4;i++){const z=-4+i*1.7;contra(W,'bookcaseClosedWide','w',z,0,-xi,{choca:1,tint:[.22,.24,.27]});for(let j=0;j<4;j++)W.B(-xi+.53,.5+j*.3,z-.5+j*.25,.02,.04,.04,'blanco',{nc:1,tint:j%2?verde:[.3,.7,1]});}
  // rincon del cafe, papeleras, planta y archivadores
  contra(W,'kitchenCabinet','e',zi-2,0,xi,{choca:1});mueble(W,'kitchenCoffeeMachine',xi-.4,.9,zi-2,E);mueble(W,'kitchenFridgeSmall',xi-.31,0,zi-3,E,{choca:1});
  mueble(W,'trashcan',xi-.3,0,-zi+2.6);mueble(W,'pottedPlant',-xi+.35,0,zi-.4);contra(W,'bookcaseOpen','e',-zi+3.6,0,xi,{choca:1});
  sp.push([-3,0,2.5],[3,0,2.5],[-xi+2,0,-zi+2.6],[xi-2,0,0]);return sp;}
// la estacion, mas llena: columnas, tornos delante del tunel, quiosco, plano en la pared, reloj y mas bancos
export function estacionMas(W){const am=[1,.78,.1];
  for(const x of[-3.6,3.6])for(const z of[-2.6,2.6])W.B(x,0,z,.5,6,.5,'hormigon',{tint:[.85,.85,.82]});
  for(const s of[-1,1]){for(const x of[1.7,2.7,3.7]){W.B(s*x,0,-3.6,.18,1,.7,'metal',{tint:[.6,.62,.66]});W.B(s*x,.95,-3.6,.22,.08,.74,'blanco',{nc:1,tint:[.2,.8,.3]});}
    W.B(s*3.2,.75,-3.6,.95,.05,.05,'metal',{nc:1});}
  W.B(0,0,-4.4,8,.02,.12,'blanco',{nc:1,tint:am});
  // quiosco de prensa
  for(let i=0;i<2;i++)mueble(W,'kitchenBar',-6.6+i*.86,0,4.6,0,{choca:1,tint:[.8,.3,.25]});for(let i=0;i<6;i++)W.B(-7+i*.3,.84,4.6,.22,.03,.3,'blanco',{nc:1,tint:[[.9,.9,.85],[.95,.4,.3],[.3,.5,.9]][i%3]});
  mueble(W,'stoolBar',-6.2,0,5.4,PI);
  // plano del metro en la pared oeste y reloj sobre la taquilla
  W.B(-8.7,1.6,-1,.05,1.4,2.4,'blanco',{nc:1,tint:[.92,.92,.88]});for(const[z,c]of[[-1.6,[.9,.2,.2]],[-1,[.2,.5,.9]],[-.4,[.2,.7,.3]]])W.B(-8.66,1.6,z,.02,1,.06,'blanco',{nc:1,tint:c});W.B(-8.65,1.8,-1,.02,.06,2,'blanco',{nc:1,tint:am});
  W.G(TUBO,7.6,3.2,2.5,'blanco',{s:[.35,.05,.35],rz:E,tint:[.95,.95,.9]});W.B(7.55,3.25,2.5,.02,.24,.03,'blanco',{nc:1,tint:[.1,.1,.1]});W.B(7.55,3.2,2.58,.02,.03,.18,'blanco',{nc:1,tint:[.1,.1,.1]});
  for(const z of[-1.6,0,1.6])mueble(W,'benchCushion',-8.3,0,z+.4,-E,{choca:1,tint:[.3,.5,.85]});}
