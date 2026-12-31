// Distrito Quemado: ciudad en ruinas más grande que la de ciudad.js (132 x 132 m), pensada para el Rey de la colina
// y los modos por equipos. En el centro, una plaza elevada (la colina de verdad) con escaleras por los cuatro lados.
// Dos mitades giradas 180 grados para que las dos bases (oeste y este) sean iguales.
import {THREE} from './util.js';
import {GEO} from './world.js';
import {bloque,solar,coche,bus,barrera,escombro,bidonFuego,arbolSeco,iglesia,horizonte,roto} from './ciudad.js';
const PI=Math.PI,H='hormigon',LA='ladrillo',NEGRO=[.05,.06,.08];
const MITAD=66,PLAZA=10,ALTO=2.4;

// la plaza elevada del centro: un zócalo de piedra con escaleras, sacos terreros y una fuente rota encima
function plaza(W){
  const P={tint:[.95,.9,.82]};
  W.B(0,0,0,PLAZA*2,ALTO,PLAZA*2,'piedra',{...P,seg:2});
  W.B(0,ALTO,0,PLAZA*2+.3,.12,PLAZA*2+.3,'piedra',{nc:1,tint:[1.1,1.05,.96]});
  // una escalera ancha en el centro de cada lado (sube hacia la plaza)
  const n=8,run=.5,L=n*run;
  for(let r=0;r<4;r++){W.push(0,0,r);W.stairs(-PLAZA-L,0,0,4.2,ALTO,n,run,'piedra',0,{tint:[1.02,.98,.9]});
    // pretil roto a los lados de la escalera
    for(const s of[-1,1])roto(W,'z',-PLAZA+.2,s>0?2.4:-PLAZA+.4,PLAZA-2.8,ALTO,'piedra',P,.35,1.1,.2);
    W.pop();}
  // fuente partida en el centro
  W.G(new THREE.CylinderGeometry(3.2,3.4,.55,28),0,ALTO+.27,0,'piedra',{tint:[1.05,1,.92]});W.round(0,0,3.3,ALTO+.55);
  W.B(0,ALTO,0,1.2,2.2,1.2,'piedra',{tint:[1.08,1.04,.96]});W.G(GEO.rock,1.6,ALTO+.7,-1.1,'laton',{s:[.8,.5,.6],tint:[.5,.62,.56]});
  // cobertura encima: sacos y escombro, sin tapar las escaleras
  W.push(0,0,0,ALTO);
  for(const[x,z,r]of[[-6.2,-6.2,0],[6.2,6.2,0],[-6.2,6.2,1],[6.2,-6.2,1]])W.sandbags(x,z,2.6,r,3);
  escombro(W,[[-7.6,3.4,.9],[7.4,-3.6,.9]]);W.crate(-3.6,-7.4,1.05);W.crate(3.6,7.4,1.05);
  W.pop();
  for(const[x,z]of[[-8.6,-8.6],[8.6,8.6],[-8.6,8.6],[8.6,-8.6]])W.lamp(x,z,'#ffd2a0',ALTO+4.2,1.4);
}

// fachadas del borde: una fila de casas altas que cierra el mapa
function borde(W){
  const C=[[.72,.8,.86],[.86,.84,.8],[.8,.86,.8],[.62,.7,.78]],D=MITAD-1.5;
  for(let s=0;s<4;s++){W.push(0,0,s);let x=-MITAD-1,k=s;
    while(x<MITAD+.9){let w=Math.min(MITAD+1-x,8+W.rnd()*5);if(MITAD+1-x-w<4)w=MITAD+1-x;const c=C[k&3],m=k%3?LA:H,cx=x+w/2,calle=Math.abs(cx)<6.5,h=calle?5:9+W.rnd()*10;
      W.B(cx,0,-D,w,h,3,m,{tint:c,seg:2.2});W.B(cx,3.5,-D,w-.03*(k%2+1),.25,3.2,H,{nc:1,tint:[.7,.68,.66],seg:4});
      if(!calle)for(let i=1.5;i<w-1;i+=2.5)for(let y=1.1;y<h-1.8;y+=3.4){if(W.rnd()<.18)continue;W.B(x+i,y,-D+1.5,1.25,1.6,.06,'blanco',{nc:1,tint:NEGRO,seg:3});}
      x+=w;k++;}
    W.pop();}
}

export function construir(W){
  W.border(34);
  if(['tdm','dom','sd','ctf','rey'].includes(W.def.mode))W.bases=[{x:-58,z:0},{x:58,z:0}];
  // suelo: asfalto con dos avenidas en cruz y aceras
  W.ground(H,0,[.74,.72,.7]);
  for(const[x,z,w,d]of[[0,0,MITAD*2,9],[0,0,9,MITAD*2]])W.B(x,0,z,w,.02,d,H,{nc:1,seg:1.6,tint:[.5,.5,.52]});
  for(let x=-MITAD+2;x<MITAD;x+=3.4)if(Math.abs(x)>PLAZA+5)W.B(x,0,0,1.7,.03,.16,'blanco',{nc:1,tint:[.7,.66,.5]});
  for(let z=-MITAD+2;z<MITAD;z+=3.4)if(Math.abs(z)>PLAZA+5)W.B(0,0,z,.16,.03,1.7,'blanco',{nc:1,tint:[.7,.66,.5]});
  borde(W);plaza(W);
  for(let s=0;s<2;s++){W.push(0,0,s*2);const G=s?[.66,.8,.88]:[.84,.82,.76];
    // ===== cuarto noroeste =====
    W.push(-34,-30);bloque(W,18,13,{mat:LA,tint:G,letrero:[5,'Sign_Bakery'],p0:{n:[5,14],s:[13.5],w:[4],e:[6]},p1:{n:[],s:[9],w:[],e:[6]}});W.pop();
    W.push(-52,-36);W.house(12,10,{h:3.4,mat:H,tint:[.92,.9,.84],frame:'madera',ftint:[.5,.42,.36],floor:'madera',suelo:'madera',plinth:[.6,.58,.55],rug:[.16,.2,.26],top:'terrace',pergola:[.36,.2,.14],shut:[.24,.32,.36],f1:{s:[[9,2.4,0,2.4]],n:[[4,1.7,0,2.35]],e:[[3,1.7,0,2.35]],w:[[4,1.4,1.05,1.1]]},f2:{}});W.pop();
    W.push(-18,-50);solar(W);W.pop();
    W.push(-17,-28);bloque(W,12,11,{mat:H,tint:[.9,.9,.92],letrero:[8,'Sign_Pharmacy',.55],p0:{n:[8],s:[4],w:[5],e:[5]},p1:{n:[],s:[],w:[],e:[5]}});W.pop();
    W.push(-48,-16);bloque(W,14,10,{mat:LA,tint:[.86,.74,.66],p0:{n:[4],s:[10],w:[],e:[5]},p1:{n:[],s:[4],w:[],e:[]}});W.pop();
    W.container(-50,-52,1,[.42,.22,.16]);W.container(-36,-54,0,[.22,.32,.38],0,true);
    // ===== cuarto suroeste =====
    W.push(-30,36);iglesia(W);W.pop();
    W.push(-52,24);bloque(W,14,12,{mat:LA,tint:[.62,.76,.84],p0:{n:[10],s:[10.5],w:[4],e:[]},p1:{n:[],s:[],w:[4],e:[]}});W.pop();
    W.push(-15,52);W.house(12,10,{h:3.4,mat:LA,tint:[.86,.96,.96],frame:H,ftint:[.75,.72,.68],floor:'madera',suelo:'madera',rug:[.3,.12,.1],top:'terrace',f1:{s:[[9.4,1.7,0,2.35]],n:[[3,1.7,0,2.35]],e:[[3,1.7,0,2.35]],w:[[3,1.4,1.05,1.1]]},f2:{}});W.pop();
    // parque quemado junto a la iglesia
    W.B(-17,0,24,12,.03,8,'arena',{nc:1,tint:[.5,.46,.38]});for(const[x,z,h]of[[-21,22,5],[-14,26,5.6],[-18,28,5.2]])arbolSeco(W,x,z,h);
    // aparcamiento
    bus(W,-52,50,0,[.62,.42,.12]);coche(W,-56,58,0,[.3,.36,.42]);coche(W,-58,42,1,[.44,.16,.12]);
    // ===== avenida de la base a la plaza: coberturas a los dos lados =====
    for(const[x,z,r]of[[-46,-3.2,0],[-38,4,0],[-28,-4,0],[-22,5,0],[-45,10,1],[-30,-12,1]])barrera(W,x,z,r);
    W.sandbags(-50,6,3,0);W.sandbags(-33,-7,3,0);W.sandbags(-25,8.5,2.6,0);W.sandbags(-40,-8,3,1);
    W.push(-36,15);W.house(11,9,{h:3.3,mat:H,tint:[.9,.86,.8],frame:'madera',ftint:[.5,.42,.36],floor:'madera',suelo:'madera',top:'terrace',f1:{n:[[5.5,1.7,0,2.35]],s:[[3,1.7,0,2.35]],e:[[4,1.4,1.05,1.1]],w:[[4,1.7,0,2.35]]},f2:{}});W.pop();
    W.push(-38,52);solar(W);W.pop();bus(W,-24,-15,0,[.2,.34,.42]);
    coche(W,-42,-14,0,[.42,.14,.1]);coche(W,-24,21,1,[.2,.28,.36]);coche(W,-56,-12,0,[.55,.53,.48]);coche(W,-6,-36,1,[.2,.3,.26]);coche(W,-4,24,1,[.5,.44,.3]);
    // ===== avenida norte-sur: cobertura junto a la plaza =====
    for(const[x,z,r]of[[-6,-20,1],[-7,-44,1],[-6,32,1],[-7,58,1]])barrera(W,x,z,r);
    W.sandbags(-6.5,-28,3,1);W.sandbags(-6,44,3,1);
    for(const[x,z,k,y]of[[-29,-14,1.2],[-46,-22,1.1],[-45,-21,.9],[-9,-24,1.2],[-58,-26,1.2],[-10,16,1.1],[-27,27,1.2],[-28,28.2,.9],[-60,-58,1.2],[-26,-58,1.2],[-26,-58,.8,1.2]])W.crate(x,z,k,y||0);
    escombro(W,[[-30,-21,1.3],[-8,-40,1.6],[-46,-30,1.5],[-26,10,1.1],[-40,20,1.3],[-12,-14,1.2],[-38,-46,1.4],[-56,32,1.2]]);
    for(const[x,z]of[[-12,-10],[-31,-24],[-56,46],[-8,-56],[-20,14]])bidonFuego(W,x,z);
    for(const[x,z]of[[-24,-8],[-44,-8],[-8,-22],[-8,-48],[-24,8],[-44,8],[-8,22],[-8,46],[-28,-46],[-38,28]])W.lamp(x,z,'#ffd2a0',4.6,1.3);
    arbolSeco(W,-58,-46,5.4);arbolSeco(W,-12,-60,6);W.barrel(-30,-9,[.3,.4,.45]);W.barrel(-35,22,[.6,.3,.16]);
    W.pop();}
  // horizonte: edificios de ciudad alrededor y torres partidas detrás
  const hay=horizonte(W,14);
  for(let i=0;i<34;i++)if(!hay||i%2){const a=i/34*PI*2+.05,R=98+(i*7%4)*18,h=22+(i*11%7)*8,x=Math.cos(a)*R,z=Math.sin(a)*R,w=12+(i%3)*4;W.G(GEO.box,x,h/2-3,z,'fachada',{s:[w,h,w],ry:a,tint:[.7,.66,.64]});W.G(GEO.box,x,h-3,z,H,{s:[w*.55,h*.3,w*.6],ry:a,rz:.12,tint:[.5,.48,.5]});}
}
// atardecer con humo: luz anaranjada, niebla marrón y ceniza en el aire
export const DISTRITO={id:'distrito',name:'Distrito Quemado',mode:'tdm',gente:16,tope:60,desc:'Ciudad muy grande · plaza elevada en el centro',colina:[0,ALTO,0],half:{x:MITAD,z:MITAD},seed:91,amb:.34,build:construir,
  sky:{sun:[.62,.32,-.5],top:[64,70,96],hor:[236,160,112],gnd:[80,70,64],sunCol:[255,180,120],cloudCol:[200,160,140],clouds:.95,cover:.55,glow:1.3},
  sunI:3.1,sunC:'#ffbe88',envI:.58,luz:['#e8dcd6','#9a7a66',1.9],fog:['#b08a70',.0062],exp:1.08,part:['polvo','#ffc8a0'],thumb:['#c27a4a','#3e3640']};
