// Prepara muebles del "Furniture Kit" de Kenney (CC0) para los edificios del Battle Royale (hospital, banco, laboratorio y
// centro comercial). Lee los .obj y .mtl, los pasa a metros (una unidad de Kenney son 20 cm), los centra con la base en el
// suelo y escribe src/muebles-kenney.js: por mueble, los vertices de cada triangulo en milimetros (int16, en base64) y el
// color de cada triangulo (indice de una paleta comun). Asi no hace falta cargar nada al arrancar.
// Uso: node herramientas/muebles-kenney.mjs "<carpeta Models del zip>"
// El zip original esta en extras/referencias/modelos/kenney_furniture_kit.zip (fuera del repo).
import fs from 'fs';import path from 'path';
const dir=process.argv[2],ESC=.2;
const USA=['bedSingle','bench','benchCushion','bookcaseOpen','bookcaseClosedWide','books','cabinetBedDrawer','cardboardBoxClosed','cardboardBoxOpen',
  'chair','chairCushion','chairDesk','chairRounded','coatRackStanding','computerKeyboard','computerScreen','desk','deskCorner','kitchenBar','kitchenCabinet',
  'kitchenCoffeeMachine','kitchenFridge','kitchenFridgeSmall','kitchenMicrowave','kitchenSink','lampRoundFloor','lampSquareFloor','laptop','loungeChair','loungeSofa',
  'loungeSofaLong','plantSmall1','plantSmall2','plantSmall3','pottedPlant','rugRectangle','rugRound','sideTable','sideTableDrawers','speaker','stoolBar','table',
  'tableCloth','tableCoffee','tableCoffeeGlass','tableRound','televisionModern','trashcan','bear','toilet','bathroomSink','washer','radio','coatRack','cabinetTelevision'];
const pal=[],palIdx=new Map(),out={};
for(const n of USA){
  const mtl={};let cur=null;for(const l of fs.readFileSync(path.join(dir,n+'.mtl'),'utf8').split(/\r?\n/)){const t=l.trim().split(/\s+/);if(t[0]==='newmtl')cur=t[1];else if(t[0]==='Kd'&&cur)mtl[cur]=t.slice(1,4).map(Number);}
  const V=[],T=[];let col=[1,1,1];
  for(const l of fs.readFileSync(path.join(dir,n+'.obj'),'utf8').split(/\r?\n/)){const t=l.trim().split(/\s+/);
    if(t[0]==='v')V.push(t.slice(1,4).map(Number));else if(t[0]==='usemtl')col=mtl[t[1]]||[1,1,1];
    else if(t[0]==='f'){const ix=t.slice(1).map(q=>{const k=parseInt(q.split('/')[0]);return k<0?V.length+k:k-1;});for(let i=1;i+1<ix.length;i++)T.push([ix[0],ix[i],ix[i+1],col]);}}
  const mn=[0,1,2].map(i=>Math.min(...V.map(v=>v[i]))),mx=[0,1,2].map(i=>Math.max(...V.map(v=>v[i]))),c=[(mn[0]+mx[0])/2,mn[1],(mn[2]+mx[2])/2];
  const P=new Int16Array(T.length*9),C=new Uint8Array(T.length);
  T.forEach((t,k)=>{for(let j=0;j<3;j++)for(let i=0;i<3;i++)P[k*9+j*3+i]=Math.round((V[t[j]][i]-c[i])*ESC*1000);
    const h=t[3].map(q=>Math.round(q*255)).join(',');if(!palIdx.has(h)){palIdx.set(h,pal.length);pal.push(t[3].map(q=>+q.toFixed(3)));}C[k]=palIdx.get(h);});
  out[n]={p:Buffer.from(P.buffer).toString('base64'),c:Buffer.from(C).toString('base64'),m:[0,1,2].map(i=>+((mx[i]-mn[i])*ESC).toFixed(3))};
}
const js=`// Generado por herramientas/muebles-kenney.mjs a partir del "Furniture Kit" de Kenney (CC0, https://kenney.nl/assets/furniture-kit). No editar a mano.
// p: vertices de cada triangulo en milimetros (int16, base64); c: color de cada triangulo (indice de PALETA); m: medidas en metros (ancho, alto, fondo).
export const PALETA=${JSON.stringify(pal)};
export const MUEBLES={
${Object.entries(out).map(([k,v])=>`  ${k}:${JSON.stringify(v)}`).join(',\n')}
};
`;
fs.writeFileSync(new URL('../src/muebles-kenney.js',import.meta.url),js);
console.log(USA.length,'muebles,',pal.length,'colores,',(js.length/1024).toFixed(0),'KB');
