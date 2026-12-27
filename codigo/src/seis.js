import {GEO} from './world.js';
import {CUPULA} from './aerodromo.js';

const ink=[.08,.14,.21], coral=[.95,.24,.08], teal=[.04,.45,.51], gold=[1,.65,.1];
const white=[.96,.97,1],leaf=[.13,.37,.14];
function tree(w,x,z,h=4){
  w.B(x,0,z,.42,h,.42,'madera');
  for(const s of [-1,1])w.G(GEO.sph,x+s*.55,h+s*.45,z,'blanco',{s:[1.55,1.9,1.45],tint:leaf});
}
function block(w,x,z,width,depth,h,tint,mat='metal'){
  w.B(x,0,z,width,h,depth,mat,{tint});
  w.B(x,h,z,width+.12,.1,depth+.12,mat,{nc:1});
}
function villa(w,x,z,tint,top){
  w.push(x,z);
  const door=[[3,2,0,2.4]],windows=[[2,2,.95,1.5],[7,2,.95,1.5]];
  w.house(10,8,{h:3,mat:'adobe',frame:'madera',floor:'madera',top,tint,roof:'tejas',
    f1:{n:door,s:[[8,2,0,2.4]],e:door,w:door},f2:top==='terrace'?{}:{n:windows,s:windows,e:[[3,3,.9,1.6]],w:door}});
  w.pop();
}
function suburb(w,c){
  villa(w,-9,-8,c,'room');
  for(let i=0;i<3;i++)tree(w,-17+i*5,13,3.8+i*.4);
  block(w,-10,7,9,.85,1.35,leaf,'blanco');
  block(w,-3,10,.85,5,1.35,leaf,'blanco');
  // Quiosco de jardín abierto hacia el paseo.
  for(const x of [-3,0])for(const z of [1,4])w.B(x,0,z,.24,3,.24,'madera');
  w.B(-1.5,3,2.5,4,.28,4,'tejas',{techo:1});
  block(w,-1.5,4,3,.52,1.1,c,'madera');
  w.barrel(-5,5);w.crate(-12,4,1.25);
  for(let x=-21;x<-2;x+=3)w.B(x,.02,0,1.6,.02,.12,'blanco',{nc:1,tint:gold});
}
function foundry(w,c){
  w.stairs(-7,1.5,0,2.5,3,8,.5,'metal');
  block(w,-1.7,-1.5,1,1,2.75,ink);
  w.B(-1.5,3,-2.9,3,.9,.16,'metal',{tint:coral});
  w.container(-10,-8,0,c,0,true);
  w.sandbags(-11,6,6,1);
  for(const x of [-5,-2]){
    w.round(x,10,1.22,3.6);
    w.G(GEO.cyl,x,1.8,10,'metal',{s:[1.22,3.6,1.22],tint:coral});
    for(const y of [.4,3.3])w.G(GEO.cyl,x,y,10,'metal',{s:[1.26,.2,1.26],tint:ink});
  }
  w.barrel(-7,9);w.barrel(-8,9);
  for(const x of [-3,3]){
    w.B(x,0,-3,.34,9,.34,'metal',{tint:ink});
    if(x>0)for(let i=0;i<3;i++)w.G(GEO.box,x,4.5+1.6*i,0,'metal',{s:[.16,.16,6.2],rx:(i%2?1:-1)*.25,tint:coral});
  }
  w.B(0,8.8,-3,6,.35,.4,'metal',{tint:gold});
}
function range(w,c){
  // Galería de blancos con parapetos alternos.
  for(let i=0;i<4;i++){
    const x=-19+i*4;
    w.B(x,0,-14,.2,1.65,.18,'madera');
    for(let j=0;j<4;j++)w.G(GEO.cyl,x,1.6,-14+.03*j,'blanco',{rx:Math.PI/2,s:[.59-j*.14,.04,.59-j*.14],tint:j%2?coral:white});
  }
  w.sandbags(-12,-10,7,0);
  w.sandbags(-4,-6,5,1);
  w.container(-17,8,1,c,0,true);
  w.B(-6,0,9,5,3,5,'madera',{tint:c});
  w.stairs(-12.5,9,0,2.4,3,8,.5,'madera');
  w.B(-3.65,3,9,.3,.85,5,'madera');
  for(const x of [-9,-3])block(w,x,-1,1,4,2.5,c,'madera');
  w.crate(-7,2,1.1);w.barrel(-10,-5);
  for(const x of [-20,-15,-9])tree(w,x,15,5);
}
function resort(w,c){
  villa(w,-12,9,white,'terrace');
  w.B(-8,0,-10,12,.12,5,'piedra');
  w.B(-8,.12,-10,11,.04,4,'agua',{nc:1});
  for(const x of [-15,-1])tree(w,x,-10,5);
  for(let i=0;i<7;i++)w.B(-6+i*.55,0,-5,.22,3,.35,'madera');
  block(w,-5,2,5,.65,1.15,leaf,'blanco');
  block(w,-18,-6,2,6,2.5,c,'piedra');
  for(const x of [-14,-10,-6]){
    w.B(x,0,-13,.25,3,.25,'madera');
    w.B(x,0,-16,.25,3,.25,'madera');
  }
  for(let i=0;i<16;i++)w.B(-14.5+i*.6,3,-14.5,.36,.15,4,'madera',{tint:ink});
  block(w,-10,-15,6,1,1.1,white,'blanco');
  w.barrel(-16,-4);w.crate(-20,10,1.2);
  w.G(GEO.box,0,2.8,-.6,'laton',{s:[.55,4,.55],rz:.67,tint:c});
}
function ferry(w,c){
  // Puente de mando sobre el paseo de popa.
  w.B(-10,2.75,-3,9,.25,6,'blanco',{techo:1});
  w.stairs(-18.5,-4,0,2.4,3,8,.5,'metal');
  for(const x of [-14,-6]){
    w.B(x,0,-4,.42,2.75,3,'blanco');
    if(x===-6)w.B(x,3,-3,.24,.88,6,'metal',{tint:ink});
  }
  w.B(-10,3,-5.9,9,.8,.2,'blanco');
  w.B(-10,3,-1,4,1,1,'metal',{tint:c});
  for(let i=0;i<3;i++){
    const x=-16+4*i;
    block(w,x,7,2.8,1,1,white,'blanco');
    w.B(x,1,7,2.6,.15,.9,'blanco',{tint:c});
  }
  // Botes de rescate con borda y bancos.
  w.G(GEO.sph,-4,.56,10,'blanco',{s:[3.4,.74,1.22],tint:coral});
  w.B(-4,0,10,5.7,1.15,2,'metal',{nv:1});
  for(const x of [-5,-4,-3])w.B(x,1.25,10,.3,.08,1.12,'madera',{nc:1});
  w.barrel(-7,6);
  block(w,-2,-3,2.5,5,3.5,white,'blanco');
  w.B(-2,2.1,-3,2.6,.9,5.1,'metal',{tint:ink,nc:1});
  w.B(-2,3.5,-3,.2,4,.2,'metal');
  w.G(GEO.sph,-2,7,-3,'blanco',{s:[.7,.7,.7]});
}
function skyline(w,c){
  w.B(-8,2.75,7,12,.25,3,'metal',{techo:1,tint:ink});
  w.stairs(-18,7,0,2.5,3,8,.5,'metal');
  for(const x of [-13,-3])w.B(x,0,7,.6,2.75,3,'hormigon');
  w.B(-8,3,8.4,12,.9,.2,'metal',{tint:c});
  for(const x of [-16,-9,-2]){
    block(w,x,-9,4,3,2.2,ink);
    for(let i=0;i<7;i++)w.B(x,.25+i*.25,-7.48,3.6,.09,.08,'metal',{nc:1});
  }
  for(const x of [-15,-12]){
    block(w,x,1,2.4,2,1.26,white);
    w.G(GEO.cyl,x,1.38,1,'metal',{s:[.84,.06,.84],tint:ink});
    for(let i=0;i<4;i++)w.G(GEO.box,x,1.42,1,'metal',{s:[1.6,.04,.08],ry:i*.785});
  }
  w.barrel(-12,-7);w.crate(-6,3,1.3);
  block(w,-5,0,2,5,3,c);
  for(let i=0;i<12;i++){
    const x=-33+i*6,h=4+(i*13)%21,z=-26-(i%3)*5;
    w.B(x,-3,z,5,h+3,6,'metal',{nc:1,tint:ink});
    for(let y=1;y<h;y+=2)w.B(x,y,z+3,4,.55,.08,'luz',{nc:1,tint:(i+y)%3?gold:teal});
  }
}

function arena(id,name,desc,seed,x,z,floor,side,colors,top,hor){
  const sea=side===ferry,roof=side===skyline;
  return {...CUPULA,id,name,desc,seed,half:{x,z},mode:seed%2?'tdm':'ffa',thumb:colors,
    sky:{...CUPULA.sky,top,hor},part:['polvo','#ffe8cb'],
    build(w){
      w.ground(floor);w.border();
      w.bases=[{x:4-x,z:0},{x:x-4,z:0}];
      if(sea)w.B(0,-1.5,0,220,.1,220,'agua',{nc:1});
      if(side===suburb)w.B(0,0,0,2*x,.015,6,'hormigon',{nc:1,tint:ink});
      if(side===foundry)w.B(0,2.75,0,6,.25,6,'metal',{techo:1});
      if(side===resort)block(w,0,0,3,3,.9,white,'piedra');
      for(const r of [0,2]){
        w.push(0,0,r);
        const c=r?coral:teal,h=sea||roof?1.1:3.2;
        const mat=sea?'blanco':side===suburb?'madera':'hormigon';
        w.B(0,0,-z,x*2,h,.35,mat);
        w.B(-x,0,0,.35,h,z*2,mat);
        w.B(0,h,-z,x*2,.12,.43,'metal',{tint:c});
        // Pantalla de salida con dos accesos laterales.
        block(w,9-x,0,1.4,7,2.8,c,mat);
        w.B(9.72-x,2,0,.05,.22,6,'blanco',{nc:1});
        side(w,c);
        w.pop();
      }
    }};
}
export const SEIS=[
  arena('nuketown','Nuketown','Barrio jardín · quioscos y casas de dos plantas',90,25,17,'arena',suburb,['#78cfd0','#e76943'],[63,153,209],[255,226,180]),
  arena('raid','Raid','Villa costera · piscinas y terrazas',91,29,19,'piedra',resort,['#58bacd','#fedfb8'],[38,134,188],[248,225,199]),
  arena('rust','Rust','Fundición · torre abierta y depósitos',92,21,15,'arena',foundry,['#ec984d','#693b34'],[126,91,84],[255,177,89]),
  arena('firingrange','Firing Range','Escuela de tiro · blancos y puestos de vigilancia',93,26,18,'arena',range,['#c2af70','#475539'],[98,146,155],[239,220,172]),
  arena('hijacked','Hijacked','Ferri rápido · puentes de mando y cubierta',94,28,14,'madera',ferry,['#49bedb','#284368'],[39,120,207],[196,235,255]),
  arena('highrise','Highrise','Azoteas al anochecer · pasarelas y ventilación',95,29,16,'hormigon',skyline,['#eb8575','#343363'],[47,43,99],[255,151,108])
];
