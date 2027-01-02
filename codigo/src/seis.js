// Seis escenarios simétricos de diseño propio. Cada lado se construye una vez y se gira 180°,
// así las dos bases tienen exactamente la misma partida. Cada mapa tiene su propio borde
// (no una valla genérica) y un paisaje de fondo sin colisión para que no parezca una caja.
import {THREE} from './util.js';
import {GEO,hex} from './world.js';
import {CUPULA} from './aerodromo.js';

import {PI,ink,coral,teal,gold,white,leaf,leaf2,lawn,tierra,negro,cristal,madera,block,baranda,tree,palmera,seto,banco,coche,farola,sombrilla,tumbona,maceta,casaFondo,torreFondo,rocas} from './decorado.js';

// ---------- PLAZA DEL LIMONAR ----------
function villa(w,x,z,tint,top,shut){
  w.push(x,z);
  const door=[[3,1.8,0,2.4]],win=[[2.2,1.6,.95,1.4],[7.4,1.6,.95,1.4]];
  w.house(10,8,{h:3,mat:'adobe',frame:'madera',ftint:[.94,.92,.86],floor:'madera',suelo:'piedra',top,tint,roof:'tejas',shut,
    plinth:[.82,.78,.72],corn:[.98,.96,.92],rug:[.18,.3,.4],
    f1:{n:door,s:[[7.6,1.8,0,2.4],[3,1.6,.95,1.4]],e:door,w:[[4,1.6,.95,1.4]]},
    f2:top==='terrace'?{}:{n:win,s:win,e:[[4,1.6,.95,1.4]],w:[[3,1.8,0,2.4]]}});
  w.pop();
}
const JARDIN={
  floor:'hormigon',
  borde(w,X,Z,c){
    // tapia de ladrillo con albardilla y pilares, y seto por dentro
    for(const [ax,len,o] of [['x',2*X,-Z],['z',2*Z,-X]]){
      ax==='x'?w.B(0,0,o,len,2.3,.4,'ladrillo'):w.B(o,0,0,.4,2.3,len,'ladrillo');
      ax==='x'?w.B(0,2.3,o,len+.2,.14,.6,'piedra',{nc:1,tint:[1,.96,.9]}):w.B(o,2.3,0,.6,.14,len+.2,'piedra',{nc:1,tint:[1,.96,.9]});
      for(let i=-len/2+3;i<len/2;i+=6)ax==='x'?w.B(i,0,o,.7,2.7,.7,'ladrillo',{tint:[.9,.86,.82]}):w.B(o,0,i,.7,2.7,.7,'ladrillo',{tint:[.9,.86,.82]});
    }
  },
  fondo(w,X,Z){
    for(let i=0;i<6;i++){
      const x=-X+3+i*8.5;
      casaFondo(w,x,-Z-7,7,6,3+(i%3)*1.4,[[1,.94,.84],[.95,.86,.74],[.9,.94,.96]][i%3]);
      tree(w,x+4.2,-Z-2.4,4.6+(i%2),i%2?leaf2:leaf);
    }
    for(let i=0;i<3;i++)casaFondo(w,-X-7,-Z+5+i*9,6,7,4,[1,.9,.8]);
  },
  centro(w,X){
    // plaza empedrada con bordillos de piedra (ya no es una calle con rayas)
    w.B(0,0,0,2*X,.015,6,'piedra',{nc:1,tint:[1.02,.94,.82]});
    for(const s of [-1,1]){
      w.B(0,0,s*3.6,2*X,.16,1.2,'hormigon',{tint:[1.08,1.06,1.02]});
      w.B(0,.16,s*3.02,2*X,.02,.08,'piedra',{nc:1,tint:[1.1,1.1,1.1]});
    }
    for(let x=-X+1.5;x<X;x+=3)w.B(x,.016,0,.12,.01,6,'piedra',{nc:1,tint:[.8,.74,.66]});
    // fuente de piedra en el centro: pilon ochavado con agua, columna, taza y chorros
    w.G(new THREE.CylinderGeometry(2.6,2.7,.7,8),0,.35,0,'piedra',{tint:[1.06,1.02,.95]});
    w.round(0,0,2.65,.7);
    w.G(new THREE.CylinderGeometry(2.35,2.35,.05,8),0,.62,0,'agua',{uv:[2,2]});
    w.G(new THREE.CylinderGeometry(.35,.45,1.9,10),0,1.3,0,'piedra',{tint:[1.04,1,.94]});w.G(new THREE.CylinderGeometry(1,.3,.35,12),0,2.2,0,'piedra',{tint:[1.04,1,.94]});
    w.G(new THREE.CylinderGeometry(.85,.85,.04,12),0,2.36,0,'agua',{uv:[1,1]});w.G(GEO.sph,0,2.7,0,'piedra',{s:[.28,.4,.28],tint:[1.04,1,.94]});
    for(let i=0;i<4;i++){const a=i*PI/2;w.G(GEO.cyl,Math.cos(a)*.85,1.5,Math.sin(a)*.85,'agua',{s:[.04,1.5,.04]});}
    // limoneros en macetones en las cuatro esquinas de la plaza
    for(const[x,z]of[[-6,-2],[6,2],[-6,2],[6,-2]]){w.G(new THREE.CylinderGeometry(.55,.45,.6,10),x,.3,z,'piedra',{tint:[.95,.6,.45]});tree(w,x,z,2.6,[.2,.36,.14]);for(let i=0;i<7;i++)w.G(GEO.sph,x+Math.cos(i*2.2)*.75,1.9+(i%3)*.3,z+Math.sin(i*2.2)*.75,'blanco',{s:[.09,.11,.09],tint:[1.2,1,.2]});}
  },
  lado(w,c){
    villa(w,-9,-8,c===teal?[1.02,1,.96]:[1.04,.98,.9],'room',c===teal?[.12,.36,.4]:[.18,.4,.2]);
    // patio delantero con murete encalado, albardilla de piedra y geranios encima
    w.B(-9,0,-3.4,10.4,.02,.9,'piedra',{nc:1,tint:[.95,.86,.74]});
    for(const [a,b] of [[-14.6,-11],[-7,-3.6]]){
      w.B((a+b)/2,0,-3.1,b-a,.95,.3,'adobe',{tint:[1.08,1.06,1.02]});
      w.B((a+b)/2,.95,-3.1,b-a+.1,.08,.38,'piedra',{nc:1,tint:[.95,.88,.78]});
      for(let x=a+.5;x<b;x+=1.2){w.G(GEO.pot,x,1.03,-3.1,'piedra',{s:[.5,.45,.5],tint:[.95,.5,.35]});w.G(GEO.sph,x,1.42,-3.1,'blanco',{s:[.2,.14,.2],tint:(x*7|0)%2?[1.1,.2,.25]:[1.1,.5,.7]});}
    }
    for(const x of [-12.3,-5.7])maceta(w,x,-2.4,.8);
    w.barrel(-14,-2.4);w.barrel(-3.2,-12.6);
    // farolillo de hierro en la puerta del patio
    w.B(-10.4,0,-2.6,.08,1.6,.08,'metal',{nc:1,tint:negro});w.B(-10.4,1.6,-2.6,.26,.34,.26,'luz',{nc:1,tint:[1.3,1,.6]});
    // cochera con coche y trastos
    for(const x of [-15,-9])for(const z of [6,11.6])w.B(x,0,z,.24,2.6,.24,'madera',{tint:white});
    w.B(-12,2.6,8.8,6.6,.2,6.2,'madera',{tint:[.9,.88,.84]});
    w.B(-12,2.8,8.8,6.8,.08,6.4,'metal',{nc:1,tint:c});
    coche(w,-12,8.8,1,c===teal?[.2,.5,.56]:[.78,.22,.14]);
    w.crate(-9.8,11,1);w.crate(-9.8,11,.7,1);
    w.light(-12,2.4,8.8,'#ffe2b0',.9,6,.4);
    // patio trasero: setos, columpio y caseta
    seto(w,-5,9.5,6,1);seto(w,-19,6,4,0);
    for(const x of [-21,-17])w.B(x,0,13.5,.14,2.4,.14,'metal',{nc:1,tint:c});
    w.B(-19,2.35,13.5,4.2,.12,.12,'metal',{nc:1,tint:c});
    for(const x of [-20,-18])w.B(x,.5,13.5,.5,.05,.3,'madera',{nc:1});
    w.B(-19,0,13.5,4.2,2.4,.3,'metal',{nv:1});
    tree(w,-4,14.3,4.3);tree(w,-22,-13.5,4.8,leaf2);tree(w,-1.5,-13,4);
    banco(w,-6.5,4.6,2);
    // puesto del mercado: mostrador de madera con cajas de limones y un toldo de rayas
    w.push(-4,-4.6,0);
    for(const a of [-1.4,1.4])for(const b of[-.9,.3])w.B(a,.16,b,.1,2.4,.1,'madera',{nc:1,tint:[.55,.4,.28]});
    w.B(0,.16,-.6,3,1,.6,'madera',{tint:[.62,.46,.3]});
    for(let i=0;i<3;i++){w.B(-1+i,1.16,-.6,.8,.22,.5,'madera',{nc:1,tint:[.75,.6,.4]});for(let k=0;k<6;k++)w.G(GEO.sph,-1.25+i+(k%3)*.25,1.42,-.75+(k>2?.25:0),'blanco',{s:[.1,.12,.1],tint:i===1?[1.2,.5,.1]:[1.2,1,.2]});}
    for(let i=0;i<6;i++)w.B(-1.45+i*.58,2.56,-.3,.58,.08,1.6,'blanco',{nc:1,tint:i%2?[.95,.95,.92]:c});
    w.pop();
    farola(w,-17,-4.4,'#ffd9a0',4.4);farola(w,-6,4.4,'#ffd9a0',4.4);
    coche(w,-18,1.2,0,[.88,.86,.8]);
  }
};

// ---------- MIRADOR ----------
const MIRADOR={
  floor:'piedra',mar:-6,
  borde(w,X,Z,c){
    // barandilla de vidrio hacia el mar en los lados largos, muro encalado en los extremos
    w.B(0,0,-Z,2*X,.5,.5,'piedra',{tint:[1.05,1,.92]});
    w.B(0,.5,-Z,2*X,.7,.08,'metal',{tint:[.5,.7,.75]});
    w.B(0,1.2,-Z,2*X,.06,.14,'metal',{nc:1,tint:[.75,.76,.78]});
    for(let x=-X;x<=X;x+=3)w.B(x,.5,-Z,.08,.72,.12,'metal',{nc:1,tint:[.75,.76,.78]});
    w.B(-X,0,0,.6,3.4,2*Z,'adobe',{tint:white});
    w.B(-X,3.4,0,.8,.14,2*Z,'piedra',{nc:1});
    for(const z of [-Z+3,Z-3])w.G(GEO.sph,-X+.5,3.6,z,'blanco',{s:[.9,.7,.9],tint:[.8,.25,.55]});
  },
  fondo(w,X,Z){
    // acantilado bajo la terraza
    w.B(0,-6,-Z-1.2,2*X+4,6,2.2,'piedra',{nc:1,tint:[.95,.9,.8]});
    rocas(w,[[-20,-Z-4,4,-6],[-8,-Z-5,5,-6],[6,-Z-4.5,4.5,-6],[18,-Z-5,5.5,-6],[-28,-Z-3,4,-6]],[1.15,1,.85]);
    for(const [x,z,s] of [[-60,-80,16],[-15,-110,22],[45,-95,14],[95,-70,20]]){w.G(GEO.rock,x,-10,z,'roca',{s:[s*2,s*.6,s],ry:x,tint:[.58,.62,.52]});}
    // casas blancas al otro lado de la tapia
    for(let i=0;i<4;i++){const z=-Z+4+i*10;w.B(-X-6,0,z,8,4+(i%2)*2.5,7,'adobe',{nc:1,tint:white});w.B(-X-6,4+(i%2)*2.5,z,8.2,.3,7.2,'piedra',{nc:1});}
    for(let i=0;i<3;i++)palmera(w,-X-2.4,-Z+6+i*12,7+i);
  },
  centro(w){
    // fuente de lámina con un olivo
    w.G(new THREE.CylinderGeometry(2.8,2.9,.6,28),0,.3,0,'piedra',{tint:[1.1,1.05,.95]});
    w.round(0,0,2.85,.6);
    w.G(new THREE.CylinderGeometry(2.5,2.5,.05,28),0,.6,0,'agua');
    w.B(0,0,0,1.4,1.3,1.4,'piedra',{tint:[1.1,1.05,.95]});
    tree(w,0,0,3.9,[.2,.3,.14]);
    for(const z of [-6,6])for(const x of [-2,2])maceta(w,x,z,.9);
  },
  lado(w,c){
    w.push(-12,9);
    w.house(10,8,{h:3,mat:'adobe',frame:'madera',ftint:[.36,.28,.22],floor:'madera',suelo:'piedra',top:'terrace',tint:white,pergola:c===teal?[.1,.45,.5]:[.85,.36,.2],
      plinth:[.75,.72,.66],corn:[.96,.94,.9],rug:[.3,.24,.16],shut:c===teal?[.1,.4,.45]:[.6,.25,.15],
      f1:{n:[[3,1.8,0,2.4],[7.5,2.6,.6,1.6]],s:[[7,1.8,0,2.4]],e:[[4,1.8,0,2.4]],w:[[3,1.6,.95,1.4]]},f2:{}});
    w.pop();
    // piscina con borde, escalerilla y tumbonas
    // hundida en el suelo: paredes y fondo de azulejo, escalones en un extremo y agua en la que se entra (se vadea hasta el pecho)
    {const X=-8,Z=-10,W=11.4,D=4.4,F=1.45,az={tint:[.5,.82,.9]},pb={tint:[1.1,1.06,.98]};w.hoyo(X,Z,W,D);
      w.B(X,-F-.3,Z,W,.3,D,'blanco',az);for(const s of[-1,1]){w.B(X,-F,Z+s*(D/2-.12),W,F,.24,'blanco',az);w.B(X+s*(W/2-.12),-F,Z,.24,F,D-.48,'blanco',az);}
      for(let k=0;k<4;k++)w.B(X+W/2-.24-(4-k)*.45/2,-F,Z-D/2+.24+.75,(4-k)*.45,(k+1)*F/4,1.5,'blanco',{tint:[.62,.9,.96]});
      w.B(X,-F+.01,Z,W-1,.01,.18,'blanco',{nc:1,tint:[.05,.18,.28]});
      for(const s of[-1,1]){w.B(X,0,Z+s*(D/2+.25),W+1,.08,.5,'piedra',pb);w.B(X+s*(W/2+.25),0,Z,.5,.08,D,'piedra',pb);}
      w.agua(X,Z,W-.48,D-.48,-.22);
      for(const z of[Z-D/2+.3,Z-D/2+1.25])w.B(X+W/2-.1,0,z,.06,.9,.06,'metal',{nc:1,tint:[.8,.8,.82]});}
    w.B(-8,0,-6.6,14,.05,1.8,'madera',{nc:1,tint:[.9,.72,.55]});
    for(const x of [-13,-10.5,-5.5])tumbona(w,x,-6.6,1,c===teal?[.85,.95,.98]:[1,.9,.82]);
    sombrilla(w,-8,-6.4,c===teal?[.15,.5,.55]:[.9,.38,.2]);
    // pérgola de madera sobre el comedor exterior
    for(const x of [-15,-11,-7])for(const z of [-13.4,-16.6])w.B(x,0,z,.22,2.9,.22,'madera',{tint:[.8,.66,.5]});
    for(let i=0;i<16;i++)w.B(-15.3+i*.56,2.9,-15,.14,.16,3.8,'madera',{nc:1,tint:[.7,.55,.4]});
    for(const z of [-13.4,-16.6])w.B(-11,2.75,z,8.4,.18,.18,'madera',{nc:1,tint:[.7,.55,.4]});
    w.table(-11,-15);
    block(w,-10,-17.8,6,.8,1.1,white,'adobe');
    // terraza de la base con jardineras y muro bajo
    block(w,-18,-6,2,6,2.5,white,'adobe');
    w.B(-18,2.5,-6,2.1,.25,6.1,'tejas',{nc:1});
    block(w,-5,2,5,.65,1.15,[.85,.8,.7],'piedra');
    seto(w,-5,2.6,4.6,0,.6,.5);
    palmera(w,-15.5,-9.5,6.2);palmera(w,-1.5,-13.6,6.8);palmera(w,-20,12,6.4);palmera(w,-4,15,7);
    for(const [x,z] of [[-19,4],[-22,-3],[-6,7.5],[-17.5,15]])maceta(w,x,z,1.1);
    w.barrel(-16,-3.4);w.barrel(-20,-15.6,[.2,.45,.6]);w.crate(-20,10,1.2);w.crate(-24.6,6,1.1);
    farola(w,-14,3.8,'#ffe6c0',3.8,1);farola(w,-3,-3.6,'#ffe6c0',3.8,1);
  }
};

// ---------- FUNDICIÓN ----------
const FUNDICION={
  floor:'hormigon',
  borde(w,X,Z,c){
    for(const [ax,len,o] of [['x',2*X,-Z],['z',2*Z,-X]]){
      ax==='x'?w.B(0,0,o,len,4.2,.3,'chapa',{tint:[.62,.56,.5]}):w.B(o,0,0,.3,4.2,len,'chapa',{tint:[.62,.56,.5]});
      for(let i=-len/2;i<=len/2;i+=4.2)ax==='x'?w.B(i,0,o,.4,4.6,.5,'metal',{tint:ink}):w.B(o,0,i,.5,4.6,.4,'metal',{tint:ink});
      ax==='x'?w.B(0,4.2,o,len,.2,.5,'metal',{nc:1,tint:ink}):w.B(o,4.2,0,.5,.2,len,'metal',{nc:1,tint:ink});
    }
  },
  fondo(w,X,Z){
    // naves de diente de sierra y chimeneas tras la tapia
    for(let i=0;i<5;i++){
      const x=-X+2+i*9,h=8+(i%2)*3;
      w.B(x,0,-Z-9,8.6,h,12,'ladrillo',{nc:1,tint:[.75,.6,.55]});
      for(let k=0;k<3;k++)w.G(GEO.box,x,h+1,-Z-13+k*4,'chapa',{s:[8.6,.12,4.3],rx:.45,tint:[.45,.42,.4]});
      for(let k=-3;k<=3;k+=2)w.B(x+k,h-3.5,-Z-2.98,1.2,2.2,.05,'luz',{nc:1,tint:(i+k)%3?[1,.55,.2]:[.3,.25,.22]});
    }
    for(const [x,z,h] of [[-14,-Z-14,26],[-4,-Z-16,32],[9,-Z-12,22]]){
      w.G(GEO.cyl,x,h/2,z,'ladrillo',{s:[1.4,h,1.4],tint:[.7,.5,.42]});
      for(const y of [h-1.2,h-3])w.G(GEO.cyl,x,y,z,'metal',{s:[1.48,.5,1.48],tint:coral});
      w.B(x,h,z,.3,.3,.3,'luz',{nc:1,tint:[1,.1,.05]});
    }
  },
  centro(w){
    w.B(0,2.75,0,6,.25,6,'rejilla',{techo:1,tint:[.9,.9,.9]});
    for(const a of [-2.8,2.8])for(const b of [-2.8,2.8])w.B(a,0,b,.3,2.75,.3,'metal',{tint:ink});
    w.B(0,0,0,6,.03,6,'blanco',{nc:1,tint:[.95,.7,.1]});
    for(let i=-2.6;i<2.7;i+=.9)w.G(GEO.box,i,.035,0,'blanco',{s:[.32,.01,6],ry:.6,tint:negro});
    // crisol colgado de la grúa puente
    w.B(0,9,0,2*21,.5,.6,'metal',{nc:1,tint:gold});
    w.G(GEO.cyl,0,6.4,0,'metal',{s:[1.1,1.4,1.1],tint:[.3,.25,.22]});
    w.G(GEO.cyl,0,7.15,0,'luz',{s:[.95,.05,.95],tint:[1,.5,.12]});
    for(const a of [-.6,.6])w.B(a,7.2,0,.06,1.8,.06,'metal',{nc:1,tint:negro});
    w.light(0,5.4,0,'#ff9a40',1.6,10,.9);
  },
  lado(w,c){
    w.stairs(-7,1.5,0,2.5,3,8,.5,'metal');
    for(const z of [.2,2.8])baranda(w,'x',-7,z,4,0,[.85,.6,.1]);
    w.B(-1.5,3,-2.9,3,.9,.16,'metal',{tint:coral});
    block(w,-1.7,-1.5,1,1,2.75,ink);
    // horno con la boca encendida
    w.push(-10.5,-8);
    w.B(0,0,0,5.6,3.4,3.4,'ladrillo',{tint:[.8,.62,.55]});
    w.B(0,3.4,0,5.9,.3,3.7,'metal',{nc:1,tint:ink});
    w.B(0,.6,1.71,2,1.4,.05,'luz',{nc:1,tint:[1,.42,.08]});
    w.B(0,2,1.72,2.4,.16,.12,'metal',{nc:1,tint:negro});
    w.G(GEO.cyl,1.6,5.6,-.6,'metal',{s:[.5,4.6,.5],tint:[.3,.28,.26]});
    w.light(0,1.3,2.8,'#ff7a26',1.8,8,.9);
    w.pop();
    // lingotes y moldes
    for(let i=0;i<3;i++)for(let k=0;k<2-(i>1);k++)w.B(-14.2+i*.62,k*.32,-4.4,.55,.3,1.6,'laton',{tint:[.75,.7,.62]});
    // contenedor de chatarra junto al horno
    w.B(-11.4,0,-4.6,2.8,1.9,1.7,'chapa',{tint:[.5,.42,.3]});
    for(let k=0;k<5;k++)w.G(GEO.box,-12.4+k*.5,2,-4.6+(k%2-.5)*.6,'metal',{s:[.9,.12,.3],ry:k*.9,rz:(k%3-1)*.3,tint:[.55,.4,.3]});
    w.sandbags(-11,6,6,1);
    // depósitos con escalerilla y tuberías
    for(const x of [-5,-2]){
      w.round(x,10,1.22,3.6);
      w.G(GEO.cyl,x,1.8,10,'metal',{s:[1.22,3.6,1.22],tint:c===teal?[.25,.5,.55]:[.8,.35,.2]});
      for(const y of [.4,3.3])w.G(GEO.cyl,x,y,10,'metal',{s:[1.26,.2,1.26],tint:ink});
      w.G(GEO.cone,x,3.85,10,'metal',{s:[1.24,.5,1.24],tint:[.5,.5,.52]});
      for(let y=.3;y<3.6;y+=.3)w.B(x+1.26,y,10,.04,.04,.5,'metal',{nc:1,tint:negro});
    }
    w.G(GEO.cyl,-3.5,3.1,10,'metal',{rz:PI/2,s:[.18,3,.18],tint:gold});
    w.G(GEO.cyl,-8,3.1,12,'metal',{rx:PI/2,s:[.22,6,.22],tint:[.5,.52,.55]});
    w.B(-8,0,13,.3,3.2,.3,'metal',{tint:ink});
    w.barrel(-7,9);w.barrel(-8,9,[.3,.45,.3]);w.barrel(-7.5,8.1,[.7,.6,.1]);
    // torre de la grúa con riostras
    for(const x of [-3]){
      w.B(x,0,-3,.4,9,.4,'metal',{tint:gold});
      for(let i=0;i<4;i++)w.G(GEO.box,x,1.2+2*i,-3.4,'metal',{s:[.1,2.6,.1],rx:(i%2?1:-1)*.65,tint:gold});
    }
    // Dejar paso entre el horno, el contenedor y los muros de la base.
    w.container(-16.3,-12.3,0,c,0,true);
    // cinta transportadora
    w.B(-15,0,1,1.2,1,6,'metal',{tint:ink});
    w.B(-15,1,1,1,.12,6,'rejilla',{nc:1});
    for(let z=-1.8;z<3.9;z+=.8)w.G(GEO.cyl,-15,1.02,z,'metal',{rz:PI/2,s:[.1,1.1,.1],tint:[.6,.6,.6]});
    for(let k=0;k<3;k++)w.B(-15,1.12,-.5+k*1.6,.6,.35,.6,'laton',{nc:1,tint:[.6,.55,.5]});
    // franjas de seguridad y manchas
    for(let x=-20;x<-1;x+=2)w.B(x,.012,-5.8,1,.01,.16,'blanco',{nc:1,tint:[.95,.72,.1]});
    for(const [x,z,s] of [[-9,-2,1.4],[-4,6,1],[-13,10,1.8]])w.G(GEO.cyl,x,.011,z,'blanco',{s:[s,.01,s*.7],tint:[.15,.14,.13]});
    w.lamp(-19,-5,'#ffcf89',5,1.4);w.lamp(-12,13,'#ffcf89',5,1.2);
  }
};

// ---------- POLÍGONO ----------
function hesco(w,x,z,n,rot=0){
  w.push(x,z,rot);
  for(let i=0;i<n;i++){
    const a=-n/2+.55+i*1.1;
    w.B(a,0,0,1.06,1.35,1.06,'rejilla',{tint:[.75,.72,.6]});
    w.B(a,1.35,0,.98,.06,.98,'arena',{nc:1});
  }
  w.pop();
}
function diana(w,x,z,r=0,h=1.7){
  w.push(x,z,r);
  w.B(0,0,0,.12,h-.5,.12,'madera',{tint:madera});
  w.B(0,h-.6,0,.8,1.1,.05,'madera',{tint:[.92,.86,.72]});
  for(let j=0;j<4;j++)w.G(GEO.cyl,0,h-.05,.03+j*.006,'blanco',{rx:PI/2,s:[.36-j*.085,.01,.36-j*.085],tint:j%2?white:coral});
  w.pop();
}
const POLIGONO={
  floor:'arena',
  borde(w,X,Z,c){
    // valla de malla con postes de hormigón y talud de tierra
    for(const [ax,len,o] of [['x',2*X,-Z],['z',2*Z,-X]]){
      ax==='x'?w.B(0,0,o,len,3,.08,'rejilla',{tint:[.8,.8,.8]}):w.B(o,0,0,.08,3,len,'rejilla',{tint:[.8,.8,.8]});
      for(let i=-len/2;i<=len/2;i+=3)ax==='x'?w.B(i,0,o,.2,3.3,.2,'hormigon'):w.B(o,0,i,.2,3.3,.2,'hormigon');
      ax==='x'?w.B(0,3.2,o,len,.05,.05,'metal',{nc:1,tint:negro}):w.B(o,3.2,0,.05,.05,len,'metal',{nc:1,tint:negro});
    }
  },
  fondo(w,X,Z){
    // talud de parada de balas y pinar
    w.G(GEO.box,0,1,-Z-4,'arena',{s:[2*X+10,5,6],rx:-.5,tint:[.78,.66,.46]});
    for(let i=0;i<22;i++){
      const x=-X-6+i*2.9,z=-Z-8-(i*7%5),h=6+(i*5%4);
      w.G(GEO.cyl,x,h*.3,z,'madera',{s:[.2,h*.6,.2],tint:[.45,.35,.28]});
      for(let k=0;k<3;k++)w.G(GEO.cone,x,h*(.45+k*.2),z,'blanco',{s:[1.6-k*.42,h*.34,1.6-k*.42],ry:k,tint:k%2?[.05,.15,.08]:[.07,.19,.09]});
    }
    for(let i=0;i<5;i++)w.G(GEO.rock,-X+i*13,-8,-Z-70,'roca',{s:[34,14+i%3*5,18],ry:i,tint:[.42,.52,.4]});
    for(let i=0;i<9;i++){const z=-Z+2+i*4.2,x=-X-4-(i%2)*3,h=6+(i%3);w.G(GEO.cyl,x,1,z,'madera',{s:[.2,2,.2],tint:[.45,.35,.28]});for(let k=0;k<3;k++)w.G(GEO.cone,x,h*(.4+k*.2),z,'blanco',{s:[1.5-k*.4,h*.34,1.5-k*.4],ry:k,tint:k%2?[.05,.15,.08]:[.07,.19,.09]});}
  },
  centro(w){
    // torre de control baja en el centro, con banderola
    hesco(w,0,-5,3,1);hesco(w,0,5,3,1);
    w.B(0,0,0,4,.05,4,'hormigon',{nc:1});
    w.B(0,0,0,.14,6.5,.14,'metal',{tint:[.8,.8,.8]});
    w.B(.5,5.6,0,1,.7,.03,'blanco',{nc:1,tint:coral});
  },
  lado(w,c){
    // galería de blancos con techo de chapa
    for(let i=0;i<5;i++)diana(w,-21+i*3.4,-14.2);
    w.B(-14,2.4,-12.5,16,.15,3.2,'chapa',{tint:[.7,.68,.62]});
    for(const x of [-21.5,-14,-6.5])w.B(x,0,-11,.2,2.4,.2,'madera',{tint:madera});
    for(let i=0;i<5;i++){w.B(-21+i*3.4,0,-10.2,2.6,1.05,.7,'madera',{tint:[.72,.6,.48]});w.B(-21+i*3.4,1.05,-10.2,2.8,.06,.9,'madera',{nc:1});}
    // siluetas abatibles en el campo
    for(const [x,z] of [[-16,-5.5],[-9,-12],[-3,-9]]){w.B(x,0,z,.5,1.75,.06,'metal',{tint:[.3,.33,.28]});w.G(GEO.sph,x,1.95,z,'metal',{s:[.24,.28,.05],tint:[.3,.33,.28]});}
    w.sandbags(-12,-6,7,0);
    w.sandbags(-4,-2,5,1);
    hesco(w,-9,-1,3);hesco(w,-18.5,6.5,2,1);
    // torre de vigilancia de madera: plataforma a 3 m, barandilla y tejadillo
    w.push(-6,9);
    for(const a of [-2.3,2.3])for(const b of [-2.3,2.3])w.B(a,0,b,.3,5.6,.3,'madera',{tint:[.58,.46,.36]});
    w.B(0,0,0,5,3,5,'madera',{tint:[.72,.6,.48]});
    w.B(0,3,-2.45,5,.95,.1,'madera',{tint:[.6,.5,.4]});
    w.B(2.45,3,0,.1,.95,5,'madera',{tint:[.6,.5,.4]});
    for(const b of [-1.9,1.9])w.B(-2.45,3,b,.1,.95,1.2,'madera',{tint:[.6,.5,.4]});
    w.B(0,5.6,0,5.8,.16,5.8,'chapa',{tint:c,techo:1});
    w.B(0,3,1.3,1.2,.4,.8,'madera',{tint:[.4,.32,.26]});
    w.light(0,5.2,0,'#ffe6b0',1,6,.4);
    w.pop();
    w.stairs(-12.5,9,0,2.4,3,8,.5,'madera');
    // barracón de instrucción
    w.push(-17,9);
    w.wall('x',-4,-2.6,8,2.8,.25,[[2.2,1.6,0,2.2],[5.8,1.4,1,1]],'madera',0,{frame:'madera',ftint:[.4,.33,.26]});
    w.wall('x',-4,2.6,8,2.8,.25,[[4,1.4,1,1]],'madera',0,{frame:'madera',ftint:[.4,.33,.26]});
    w.wall('z',-3.9,-2.5,5,2.8,.25,[[2.5,1.6,0,2.2]],'madera');
    w.B(0,2.8,0,8.6,.2,5.8,'chapa',{tint:[.4,.45,.36],techo:1});
    w.table(0,0);
    w.light(0,2.4,0,'#ffd7a1',1.2,6,.4);
    w.pop();
    w.container(-17,8,1,c,0,true);
    // circuito: neumáticos y muro de trepa
    for(let i=0;i<4;i++)for(const b of [0,.7])w.G(GEO.torus,-22+i*.9,.16,-3.4+b,'metal',{s:[.4,.4,1.6],rx:PI/2,tint:negro});
    w.B(-3,0,-14,3,1.9,.3,'madera',{tint:[.7,.58,.46]});
    for(const x of [-9,-3])block(w,x,-1,1,4,2.5,c,'madera');
    w.crate(-7,2,1.1);w.crate(-7,2,.8,1.1);w.barrel(-10,-5);w.barrel(-20,-6.5,[.3,.42,.3]);
    for(const x of [-21,-15,-9,-1])tree(w,x,15.2,5,[.16,.34,.16]);
    w.lamp(-12,-3.5,'#ffe0b0',4.5,1.1);
  }
};

// ---------- TRAVESÍA ----------
function bote(w,x,z,c){
  w.G(GEO.sph,x,1.9,z,'blanco',{s:[3.2,.72,1.1],tint:c});
  w.B(x,2.1,z,4.6,.6,1.5,'blanco',{nc:1,tint:white});
  w.B(x,2.7,z,4.4,.08,1.5,'blanco',{nc:1,tint:c});
  for(const a of [-1.8,1.8]){w.B(x+a,0,z+.9,.16,3.4,.16,'metal',{tint:white});w.G(GEO.box,x+a,3.35,z+.55,'metal',{s:[.14,.14,.9],tint:white});}
  w.B(x,0,z,5,1.2,2.2,'metal',{nv:1});
}
const TRAVESIA={
  floor:'madera',mar:-1.5,
  borde(w,X,Z,c){
    // amurada blanca con pasamanos de madera
    w.B(0,0,-Z,2*X,1.1,.35,'blanco',{tint:white});
    w.B(0,1.1,-Z,2*X,.1,.5,'madera',{nc:1,tint:[.7,.5,.32]});
    for(let x=-X+1;x<X;x+=2.2)w.B(x,0,-Z+.25,.12,1.1,.15,'metal',{nc:1,tint:[.85,.86,.88]});
    w.B(-X,0,0,.35,1.1,2*Z,'blanco',{tint:white});
    w.B(-X,1.1,0,.5,.1,2*Z,'madera',{nc:1,tint:[.7,.5,.32]});
    // salvavidas
    for(const x of [-X+6,-X+18])w.G(GEO.torus,x,.85,-Z+.3,'blanco',{s:[.32,.32,1.8],tint:coral});
  },
  fondo(w,X,Z){
    // casco y franja de flotación
    w.B(0,-1.5,-Z-.2,2*X,1.5,.6,'blanco',{nc:1,tint:white});
    w.B(0,-1.5,-Z-.21,2*X,.5,.62,'metal',{nc:1,tint:ink});
    // proa afilada más allá del borde: casco, tablazón y amuradas que convergen
    const proa=new THREE.Shape([new THREE.Vector2(0,-Z-.4),new THREE.Vector2(15,0),new THREE.Vector2(0,Z+.4)]);
    w.G(new THREE.ExtrudeGeometry(proa,{depth:1.5,bevelEnabled:false}).rotateX(-PI/2).translate(0,-1.5,0),X,0,0,'blanco',{tint:white});
    w.G(new THREE.ExtrudeGeometry(proa,{depth:.05,bevelEnabled:false}).rotateX(-PI/2),X,0,0,'madera',{tint:[.95,.85,.75]});
    const L=Math.hypot(15,Z+.4),an=Math.atan2(Z+.4,15);
    for(const q of [-1,1]){
      w.G(GEO.box,X+7.5,.55,q*(Z+.4)/2,'blanco',{s:[L,1.1,.35],ry:q*an,tint:white});
      w.G(GEO.box,X+7.5,1.12,q*(Z+.4)/2,'madera',{s:[L,.1,.5],ry:q*an,tint:[.7,.5,.32]});
      w.G(GEO.box,X+7.5,-1.1,q*(Z+.6)/2,'metal',{s:[L,.5,.4],ry:q*an,tint:ink});
    }
    w.G(GEO.cyl,X+12,3,0,'metal',{s:[.1,6,.1],tint:white});
    w.G(GEO.cyl,X+5,.6,0,'metal',{s:[.6,1.2,.6],tint:[.35,.38,.42]});
    w.G(GEO.torus,X+5,.6,0,'metal',{s:[.7,.7,2],rx:PI/2,tint:[.85,.75,.55]});
    // costa lejana con pueblo
    for(let i=0;i<9;i++){const x=-80+i*20;w.G(GEO.rock,x,-6,-120,'roca',{s:[26,14+(i*5%4)*5,14],ry:i,tint:[.5,.62,.5]});}
    for(let i=0;i<14;i++)w.B(-30+i*4.4,-1.5,-108+(i%3),3.4,4+(i*3%4),3,'adobe',{nc:1,tint:i%3?white:[1,.86,.7]});
    w.B(0,-1.5,-104,70,.7,3,'piedra',{nc:1});
  },
  centro(w){
    // chimenea sobre el guardacalor
    w.B(0,0,0,4,2.2,3.2,'blanco',{tint:white});
    w.B(0,2.2,0,4.2,.12,3.4,'metal',{nc:1,tint:ink});
    const ch=new THREE.CylinderGeometry(1.1,1.4,5,20).scale(1.4,1,1);
    w.G(ch,0,4.7,0,'blanco',{tint:white});
    w.G(new THREE.CylinderGeometry(1.12,1.15,.9,20).scale(1.4,1,1),0,6.3,0,'metal',{tint:coral});
    w.G(new THREE.CylinderGeometry(1.1,1.1,.3,20).scale(1.4,1,1),0,7.25,0,'metal',{tint:negro});
    for(const z of [-1.62,1.62])w.B(0,.8,z,1.2,.6,.04,'metal',{nc:1,tint:negro});
  },
  lado(w,c){
    // puente de mando: cubierta alta, ventanal corrido y consola
    w.B(-10,2.75,-3,9,.25,6,'blanco',{techo:1});
    w.stairs(-18.5,-4,0,2.4,3,8,.5,'metal');
    baranda(w,'x',-18.5,-5.25,4,0,[.85,.86,.88]);
    for(const x of [-14,-6])w.B(x,0,-4,.42,2.75,3,'blanco');
    w.B(-10,3,-5.9,9,.9,.2,'blanco');
    w.B(-10,3.9,-5.9,9,1,.08,'metal',{nc:1,tint:cristal});
    w.B(-10,4.9,-4,9.6,.2,4.4,'blanco',{nc:1});
    w.B(-10,4.9,-6.1,9.8,.12,.25,'metal',{nc:1,tint:ink});
    for(const x of [-14.4,-5.6])w.B(x,3.9,-4.5,.08,1,3,'metal',{nc:1,tint:cristal});
    for(const x of [-14.4,-5.6])w.B(x,3,-5.9,.2,1.9,.2,'blanco',{nc:1});
    w.B(-6,3,-3,.24,.88,6,'metal',{tint:ink});
    w.B(-10,3,-1,4,1,1,'metal',{tint:c});
    w.B(-10,3.95,-1,3.6,.05,.7,'luz',{nc:1,tint:[.4,.9,1]});
    w.G(GEO.torus,-10,4.3,-1.6,'madera',{s:[.4,.4,.4],tint:[.55,.38,.22]});
    w.light(-10,4.5,-3,'#e6f4ff',1,7,.4);
    // radar y mástil
    w.B(-12,4.9,-3.6,.14,3.2,.14,'metal',{nc:1,tint:white});
    w.G(GEO.box,-12,8.1,-3.6,'metal',{s:[2.4,.12,.2],ry:.4,tint:negro});
    w.B(-12,7.6,-3.6,.18,.18,.18,'luz',{nc:1,tint:[1,.1,.05]});
    // botes salvavidas en pescantes
    bote(w,-16,10.8,[1,.32,.04]);
    bote(w,-4,10.8,[1,.32,.04]);
    // asientos de pasaje y taquillas de chalecos
    for(let i=0;i<3;i++){
      const x=-16+4*i;
      block(w,x,7,2.8,1,1,white,'blanco');
      w.B(x,1,7,2.6,.15,.9,'blanco',{tint:c,nc:1});
      w.B(x,.42,6.2,2.6,.42,.5,'madera',{nc:1,tint:[.8,.6,.4]});
    }
    w.B(-20.5,0,-11.8,2.6,1.4,.9,'metal',{tint:[.95,.5,.1]});
    w.B(-20.5,1.1,-11.34,2.2,.06,.02,'blanco',{nc:1});
    // ventiladores tipo hongo
    for(const [x,z] of [[-21,4],[-7,-9.6]]){w.G(GEO.cyl,x,.8,z,'metal',{s:[.35,1.6,.35],tint:white});w.G(GEO.sph,x,1.7,z,'metal',{s:[.6,.35,.6],tint:white});w.B(x,0,z,.7,1.8,.7,'metal',{nv:1});}
    // bitas y cabos
    for(const x of [-24,-12])for(const z of [-12.5,12.5]){w.G(GEO.cyl,x,.35,z,'metal',{s:[.22,.7,.22],tint:negro});w.G(GEO.cyl,x+.6,.35,z,'metal',{s:[.22,.7,.22],tint:negro});}
    w.G(GEO.torus,-23,.1,-9,'blanco',{s:[.7,.7,2],rx:PI/2,tint:[.85,.75,.55]});
    w.container(-22,-6,1,c,0,false);
    w.barrel(-7,6);w.crate(-2.4,-9.6,1.2);w.crate(-21,8.4,1.1);
    block(w,-2,-3,2.5,5,3.5,white,'blanco');
    w.B(-2,2.1,-3,2.6,.9,5.1,'metal',{tint:ink,nc:1});
    w.B(-2,3.5,-3,.2,4,.2,'metal');
    w.G(GEO.sph,-2,7,-3,'blanco',{s:[.7,.7,.7]});
    // marcas de cubierta
    for(let x=-26;x<-1;x+=4)w.B(x,.012,0,2,.01,.12,'blanco',{nc:1,tint:[.95,.9,.7]});
    w.lamp(-20,-1.5,'#fff0d0',3.4,1);
  }
};

// ---------- AZOTEAS ----------
function climatizador(w,x,z,c){
  w.B(x,0,z,3.6,1.6,2.2,'metal',{tint:[.72,.74,.76]});
  for(const a of [-.9,.9]){w.G(GEO.cyl,x+a,1.62,z,'metal',{s:[.72,.04,.72],tint:negro});for(let i=0;i<3;i++)w.G(GEO.box,x+a,1.66,z,'metal',{s:[1.3,.02,.18],ry:i*1.05,tint:[.5,.52,.55]});}
  for(let i=0;i<7;i++)w.B(x,.25+i*.18,z+1.11,3.3,.06,.04,'metal',{nc:1,tint:[.4,.42,.45]});
  w.B(x-1.9,.4,z,.2,.2,.2,'luz',{nc:1,tint:c});
}
function deposito(w,x,z){
  for(const a of [-1,1])for(const b of [-1,1])w.B(x+a,0,z+b,.16,3,.16,'metal',{tint:ink});
  // sin bloque invisible entre las patas: por debajo del deposito se puede pasar y disparar (solo chocan las patas y el tanque)
  w.G(GEO.cyl,x,4,z,'madera',{s:[1.5,2.2,1.5],tint:[.62,.48,.36]});
  for(const y of [3.3,4.6])w.G(GEO.cyl,x,y,z,'metal',{s:[1.53,.08,1.53],tint:negro});
  w.G(GEO.cone,x,5.45,z,'metal',{s:[1.6,.7,1.6],tint:[.4,.4,.42]});
}
const AZOTEAS={
  floor:'hormigon',roof:true,
  borde(w,X,Z,c){
    w.B(0,0,-Z,2*X,1.1,.4,'hormigon',{tint:[.86,.84,.82]});
    w.B(0,1.1,-Z,2*X+.2,.1,.6,'piedra',{nc:1});
    w.B(-X,0,0,.4,1.1,2*Z,'hormigon',{tint:[.86,.84,.82]});
    w.B(-X,1.1,0,.6,.1,2*Z,'piedra',{nc:1});
    for(let x=-X+2;x<X;x+=4)w.B(x,1.2,-Z,.06,.06,.06,'luz',{nc:1,tint:[1,.85,.5]});
  },
  fondo(w,X,Z){
    // fachada que cae hasta la calle y rascacielos alrededor
    w.B(0,-60,-Z-.5,2*X+1,60,1,'metal',{nc:1,tint:[.2,.22,.3]});
    for(let y=-3;y>-58;y-=3)for(let x=-X+2;x<X;x+=3)w.B(x,y,-Z-1.02,1.8,1.6,.04,((x*5+y*3)|0)%5===0?'luz':'metal',{nc:1,tint:((x*5+y*3)|0)%5===0?[1,.78,.45]:[.12,.15,.22]});
    for(let i=0;i<10;i++){
      const x=-X-12+i*8,h=8+(i*13)%26,z=-Z-18-(i%3)*9;
      torreFondo(w,x,z,6+(i%2)*2,7,h,i%2?ink:[.22,.22,.3],true);
      if(i%3===0){w.B(x,h,z,.2,6,.2,'metal',{nc:1,tint:negro});w.B(x,h+6,z,.3,.3,.3,'luz',{nc:1,tint:[1,.1,.06]});}
    }
    for(let i=0;i<4;i++)torreFondo(w,-X-16-(i%2)*8,-Z+i*10,7,6,10+i*7,[.2,.2,.28],true);
    // valla publicitaria luminosa sobre un edificio
    w.B(-6,12,-Z-20,14,5,.3,'metal',{nc:1,tint:negro});
    w.B(-6,12.3,-Z-19.82,13.4,4.4,.05,'luz',{nc:1,tint:[.2,.5,.9]});
    for(let k=0;k<3;k++)w.B(-11+k*3,13+k*.8,-Z-19.78,5,.5,.05,'luz',{nc:1,tint:[[1,.4,.5],[1,.85,.4],[.6,1,.9]][k]});
    for(let k=0;k<4;k++)w.B(-13+k*4.6,11.2,-Z-20,.2,.8,.2,'metal',{nc:1,tint:negro});
  },
  centro(w){
    // helipuerto
    w.G(new THREE.CylinderGeometry(4.2,4.2,.04,36),0,.02,0,'blanco',{tint:[.32,.34,.36]});
    w.G(new THREE.TorusGeometry(3.7,.12,4,36),0,.05,0,'blanco',{rx:PI/2,tint:[.95,.8,.2]});
    for(const [x,z,ww,d] of [[-.9,0,.35,2.6],[.9,0,.35,2.6],[0,0,1.5,.35]])w.B(x,.05,z,ww,.01,d,'blanco',{nc:1});
    for(let i=0;i<8;i++){const a=i*PI/4;w.B(Math.cos(a)*4.1,.05,Math.sin(a)*4.1,.18,.12,.18,'luz',{nc:1,tint:[.5,1,.6]});}
  },
  lado(w,c){
    // cuarto de máquinas con cubierta transitable
    w.B(-8,2.75,7,12,.25,3,'metal',{techo:1,tint:ink});
    w.stairs(-18,7,0,2.5,3,8,.5,'metal');
    baranda(w,'x',-18,5.7,4,0,[.6,.62,.66]);
    for(const x of [-13,-3])w.B(x,0,7,.6,2.75,3,'hormigon');
    w.B(-8,3,8.4,12,.9,.2,'metal',{tint:c});
    w.B(-8,0,8.4,10,2.75,.2,'hormigon',{tint:[.8,.8,.82]});
    w.B(-8,1.2,8.3,1.1,2.1,.05,'metal',{nc:1,tint:[.4,.42,.45]});
    w.B(-8,2.4,8.25,.6,.14,.05,'luz',{nc:1,tint:[.4,1,.5]});
    w.light(-8,2.4,6,'#d8ecff',1.1,7,.4);
    // climatizadores
    for(const x of [-16,-9,-2])climatizador(w,x,-9,c===teal?[.4,.9,1]:[1,.5,.3]);
    // conductos
    w.B(-9,1.6,-12,14,.7,.7,'metal',{tint:[.7,.72,.74]});
    for(const x of [-16,-9,-2])w.B(x,1.6,-10.8,.7,.7,1.6,'metal',{nc:1,tint:[.7,.72,.74]});
    for(const x of [-15,-12])deposito(w,x,1);
    w.barrel(-12,-6);w.crate(-6,3,1.3);w.crate(-6,3,.9,1.3);
    block(w,-5,0,2,5,3,c);
    // claraboya
    w.B(-20,0,-4,3,.7,3,'metal',{tint:ink});
    w.G(GEO.cone,-20,1.1,-4,'metal',{s:[2.1,.8,2.1],ry:PI/4,tint:cristal});
    w.light(-20,.4,-4,'#bfe0ff',.8,4,.3);
    // antena
    w.B(-24,0,12,.18,9,.18,'metal',{tint:[.75,.75,.78]});
    for(const y of [3,6])w.G(GEO.box,-24,y,12,'metal',{s:[1.6,.06,.06],tint:[.75,.75,.78]});
    w.B(-24,9,12,.26,.26,.26,'luz',{nc:1,tint:[1,.12,.06]});
    // grava y paneles solares
    for(let i=0;i<3;i++){w.G(GEO.box,-21+i*1.8,.6,-12.4,'metal',{s:[1.6,.05,2.2],rx:.45,tint:[.12,.2,.38]});w.B(-21+i*1.8,0,-12.4,1.6,.9,1.6,'metal',{nv:1});}
    for(let x=-26;x<-2;x+=3)w.B(x,.012,0,1.6,.01,.1,'blanco',{nc:1,tint:[.95,.8,.2]});
    w.lamp(-19,-1,c===teal?'#9fd8ff':'#ffb08a',3,1.2);
  }
};

function arena(id,name,desc,seed,x,z,T,colors,sky,extra={}){
  return {...CUPULA,id,name,desc,seed,half:{x,z},mode:seed%2?'tdm':'ffa',thumb:colors,
    sky:{...CUPULA.sky,...sky},part:['polvo','#ffe8cb'],...extra,
    build(w){
      w.ground(T.floor,0,extra.suelo);w.border();
      w.bases=[{x:4-x,z:0},{x:x-4,z:0}];
      if(T.mar!=null)w.B(0,T.mar,0,400,.1,400,'agua',{nc:1});
      T.centro(w,x,z);
      for(const r of [0,2]){
        w.push(0,0,r);
        const c=r?coral:teal;
        T.borde(w,x,z,c);
        T.fondo(w,x,z);
        // pantalla de salida con dos accesos laterales, a juego con el mapa
        block(w,9-x,0,1.4,7,2.8,c,T===TRAVESIA?'blanco':T===POLIGONO?'madera':'hormigon');
        w.B(9.72-x,2,0,.05,.22,6,'luz',{nc:1,tint:c.map(v=>v*.8+.15)});
        T.lado(w,c);
        w.pop();
      }
    }};
}
const dusk={sun:[.66,.24,.45],sunCol:[255,170,110],cloudCol:[255,180,150],glow:1.4};
export const SEIS=[
  arena('jardin','Plaza del Limonar','Plaza de pueblo · casas encaladas, cocheras y la fuente',90,25,17,JARDIN,['#7fc8d6','#e0835a'],{top:[63,138,206],hor:[255,226,190]},{suelo:[1,1,.98]}),
  arena('mirador','Acantilado Blanco','Casa encalada sobre el mar · alberca y pérgolas',91,29,19,MIRADOR,['#4fb3d2','#f6dcb4'],{top:[38,124,196],hor:[250,226,196]},{suelo:[1.12,1.06,.95],fog:['#d6e4ea',.004]}),
  arena('fundicion','La Colada','Patio de colada al atardecer · horno, grúa y depósitos',92,21,15,FUNDICION,['#ee8a43','#3b2a2c'],{...dusk,top:[86,66,84],hor:[255,150,80]},{sunI:2.6,sunC:'#ffae72',fog:['#a07a68',.012],exp:1.08,amb:.36}),
  arena('poligono','Campo del Pinar','Escuela de tiro en el pinar · blancos, torre y barracón',93,26,18,POLIGONO,['#bba86a','#3f5236'],{top:[80,140,170],hor:[239,224,184]},{suelo:[.95,.92,.85],fog:['#d9d2b8',.006]}),
  arena('travesia','Ferri Aurora','Ferri en alta mar · puente de mando y botes',94,28,14,TRAVESIA,['#45b4d8','#1f3b63'],{top:[39,120,207],hor:[205,236,255],cloudCol:[255,255,255]},{suelo:[1.02,.95,.88],fog:['#c8dcea',.004]}),
  arena('azoteas','Tejados de Neón','Tejados de la ciudad al anochecer · helipuerto y máquinas',95,29,16,AZOTEAS,['#e9806e','#2c2b58'],{...dusk,sun:[-.6,.18,.5],top:[38,36,88],hor:[255,140,100]},{sunI:2.2,sunC:'#ff9e78',envI:.55,fog:['#6a5378',.006],exp:1.12,amb:.34,lamp:1.4})
];
