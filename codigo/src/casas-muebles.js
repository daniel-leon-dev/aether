// Muebles de verdad dentro de las casas, cabañas, bloques, barracones, el motel y la tienda de la gasolinera de la isla.
// Son los del "Furniture Kit" de Kenney (CC0) y van dentro de la malla de cada edificio (W.G), así que no añaden nada
// que dibujar aparte. Los grandes (camas, sofás, neveras, armarios, mostradores) chocan como una caja; los pequeños no.
// Coordenadas del edificio: la puerta principal da a +z. Con giro 0 un mueble mira a -z (su espalda queda en +z).
import {geoMueble,medida} from './mobiliario.js';
import {rng} from './util.js';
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
