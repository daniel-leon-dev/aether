import {GEO} from './world.js';
import {CUPULA} from './aerodromo.js';
import {THREE} from './util.js';
import {PI,white,negro,leaf,tree,palmera,maceta,casaFondo,farola,rocas} from './decorado.js';

const acero=[.12,.19,.24],oxido=[.85,.21,.045],mar=[.05,.34,.39];
function recinto(W,mat,h){
  const {x,z}=W.half;
  W.border();
  for(const s of [-1,1]){
    W.B(s*x,0,0,.5,h,2*z,mat);
    W.B(0,0,s*z,2*x,h,.5,mat);
    for(let i=-x+2;i<x;i+=4)W.B(i,0,s*(z-.25),.42,h+.3,.45,mat);
  }
}


// Refinería: columnas de destilación, esferas de gas y antorcha tras el muro; tuberías y marcas en el patio.
function plantaFondo(W){
  const {x:X,z:Z}=W.half;
  for(let r=0;r<4;r++){
    W.push(0,0,r);const d=r%2?X:Z,L=r%2?Z:X;
    for(let i=0;i<2;i++){
      const x=(i?.55:-.6)*L,h=13+((i+r)%3)*4,z=-d-13-(i%2)*5;
      W.G(GEO.cyl,x,h/2,z,'metal',{s:[1.1,h,1.1],tint:[.78,.8,.82]});
      for(let y=4;y<h;y+=4){W.G(GEO.cyl,x,y,z,'rejilla',{s:[1.6,.1,1.6],tint:[.8,.8,.8]});W.G(GEO.torus,x,y+.9,z,'metal',{s:[1.55,1.55,.5],rx:PI/2,tint:[.9,.75,.1]});}
      W.B(x,h,z,.3,.3,.3,'luz',{nc:1,tint:[1,.1,.05]});
    }
    for(const x of [(r&1?-1:1)*L*.2]){
      W.G(GEO.sph,x,5,-d-24,'metal',{s:[4,4,4],tint:[.88,.9,.92]});
      for(let k=0;k<6;k++){const a=k*PI/3;W.G(GEO.cyl,x+Math.cos(a)*3.4,1.6,-d-24+Math.sin(a)*3.4,'metal',{s:[.18,3.2,.18],tint:[.5,.52,.55]});}
    }
    // rack de tuberías a lo largo del muro
    for(const y of [4.2,4.7])W.G(GEO.cyl,0,y,-d-1.6,'metal',{rz:PI/2,s:[.22,2*L+6,.22],tint:y>4.5?oxido:[.6,.62,.64]});
    for(let x=-L;x<=L;x+=6){W.B(x,0,-d-1.6,.25,4.9,.25,'metal',{nc:1,tint:acero});W.B(x,3.9,-d-1.6,.25,.2,1.2,'metal',{nc:1,tint:acero});}
    // marcas y luces en el patio
    for(let x=-L+3;x<L-2;x+=2.4)W.B(x,.012,-d+2.4,1.2,.01,.14,'blanco',{nc:1,tint:[.95,.72,.1]});
    W.lamp(-L+2,-d+2,'#ffcf89',4.6,1.2);
    W.pop();
  }
  // antorcha con llama
  W.G(GEO.cyl,-30,15,-26,'metal',{s:[.6,30,.6],tint:acero});
  W.G(GEO.cone,-30,31.2,-26,'luz',{s:[1,2.6,1],tint:[1,.55,.12]});
  W.G(GEO.cone,-30,30.8,-26,'luz',{s:[.6,1.8,.6],tint:[1,.9,.5]});
  for(const [x,z,s] of [[-6,-2,1.6],[7,3,1.2],[-12,10,1.4],[13,-9,1.8]])W.G(GEO.cyl,x,.011,z,'blanco',{s:[s,.01,s*.7],tint:[.15,.14,.13]});
  // volantes de válvula en los depósitos
  for(const s of [-1,1])for(const x of [-3,1])W.G(GEO.torus,s*x,1.3,s*(-6+1.7),'metal',{s:[.35,.35,1.4],tint:oxido});
}
// Acueducto: buganvillas, tendederos, macetas y un pueblo encalado con colinas y mar alrededor.
function puebloFondo(W){
  const {x:X,z:Z}=W.half,tonos=[[1,.95,.86],[.98,.86,.72],[.96,.97,.98],[1,.9,.78]];
  for(let r=0;r<4;r+=2){
    W.push(0,0,r);
    for(let i=0;i<5;i++)casaFondo(W,-X-6,-Z+4+i*8,6,7,4+(i%3)*1.6,tonos[i%4]);
    // campanario
    if(r===0){W.B(-X-10,0,-Z-12,4,16,4,'adobe',{nc:1,tint:[1,.95,.86]});W.B(-X-10,12,-Z-9.98,1.6,2.4,.05,'metal',{nc:1,tint:negro});W.G(GEO.cone,-X-10,17.4,-Z-12,'tejas',{s:[3.2,3,3.2],ry:PI/4});}
    // buganvillas sobre la tapia
    for(let x=-X+5;x<X-4;x+=9)for(let k=0;k<4;k++)W.G(GEO.sph,x+k*.55-.8,4.1+Math.sin(k*2)*.35,-Z+.45,'blanco',{s:[.5,.42,.4],ry:k,tint:k%2?[.82,.18,.48]:[.95,.3,.6]});
    // tendedero entre la casa con terraza y el muro
    W.B(-14,5.2,-14.5,.04,.04,10,'metal',{nc:1,tint:[.3,.3,.3]});
    for(let k=0;k<6;k++)W.B(-14,4.3,-18.5+k*1.6,.03,.9,1.1,'blanco',{nc:1,tint:[[.95,.95,.95],[.3,.5,.8],[.95,.75,.3],[.85,.3,.25]][k%4]});
    for(const [x,z] of [[-20,-4],[-8,4.5],[-14,17],[-22,12]])maceta(W,x,z,1);
    palmera(W,-25,-17,7);palmera(W,-3,16.5,6.5);
    farola(W,-11,-3,'#ffd9a0',4,1);
    W.pop();
  }
  // mar y colinas
  W.B(0,-1.2,0,500,.1,500,'agua',{nc:1});
  for(let i=0;i<14;i++){const a=i/14*PI*2;W.G(GEO.rock,Math.cos(a)*95,-6,Math.sin(a)*80,'roca',{s:[30,14+(i*7%5)*4,20],ry:a,tint:[.62,.66,.46]});}
  W.B(0,-1.2,0,2*X+40,1.2,2*Z+40,'arena',{nc:1,tint:[.9,.8,.6]});
}

export const REFINERIA={...CUPULA,id:'refineria',name:'Refinería',seed:84,
  desc:'Patio industrial · pasarela, depósitos y túneles de carga',half:{x:21,z:16},
  sky:{...CUPULA.sky,sun:[.72,.32,.5],top:[84,83,115],hor:[255,168,84]},sunC:'#ffbb82',
  build(W){
    W.ground('hormigon');recinto(W,'hormigon',3.3);
    W.bases=[{x:-18,z:0},{x:18,z:0}];
    W.B(0,2.77,0,13,.23,3,'metal',{techo:1,tint:acero});
    for(let r=0;r<4;r+=2){
      W.push(0,0,r);
      W.stairs(-10.5,0,0,3,3,8,.5,'metal');
      W.B(-4,0,0,.65,2.8,3,'metal',{tint:oxido});
      W.B(-3,3,-1.43,4,.86,.14,'metal',{tint:oxido});
      W.B(0,2.68,-1.4,13,.09,.12,'luz',{nc:1,tint:[1,.62,.18]});
      W.container(-11,-9,0,r?mar:oxido,0,true);
      W.container(-12,6,1,acero);
      W.crate(-6,6,1.4);W.crate(-6,6,1,1.4);
      W.barrel(-7.3,6);W.barrel(-8.3,5);
      W.B(-2,0,-12,5,1.15,1,'hormigon');
      W.barrel(-5,-12);
      for(const x of [-3,1]){
        W.G(GEO.cyl,x,2.25,-6,'metal',{s:[1.65,4.5,1.65]});
        W.round(x,-6,1.65,4.5);
        for(const y of [.35,3.55,4.4])W.G(GEO.cyl,x,y,-6,'metal',{s:[1.69,.23,1.69],tint:oxido});
        // escalera de gato por fuera, barandilla arriba, manometro y valvula de rueda
        for(const k of[-.22,.22])W.G(GEO.box,x+k,2.4,-6+1.72,'metal',{s:[.05,4.6,.05],tint:[.9,.75,.1]});for(let y=.4;y<4.6;y+=.35)W.G(GEO.box,x,y,-6+1.72,'metal',{s:[.44,.04,.04],tint:[.9,.75,.1]});
        W.G(GEO.torus,x,5.05,-6,'metal',{s:[1.6,1.6,.5],rx:PI/2,tint:[.9,.75,.1]});for(let k=0;k<8;k++){const a=k*PI/4;W.G(GEO.box,x+Math.cos(a)*1.6,4.78,-6+Math.sin(a)*1.6,'metal',{s:[.05,.55,.05],tint:[.9,.75,.1]});}
        W.G(GEO.cyl,x+1.2,1.3,-6+1.2,'metal',{s:[.14,.14,.14],rx:PI/2,ry:PI/4,tint:[.9,.9,.9]});W.G(GEO.torus,x-1.28,1.1,-6+1.28,'metal',{s:[.3,.3,.8],ry:-PI/4,tint:[.8,.1,.08]});
      }
      // tuberia que une los dos depositos, con codos y soportes
      W.G(GEO.cyl,-1,3.9,-6,'metal',{s:[.22,2.4,.22],rz:PI/2,tint:[.75,.76,.78]});for(const x of[-1.6,-.4])W.G(GEO.cyl,x,3.9,-6,'metal',{s:[.28,.12,.28],rz:PI/2,tint:oxido});
      W.G(GEO.cyl,1,4.6,-7.9,'metal',{s:[.18,1.4,.18],tint:[.75,.76,.78]});W.G(GEO.cyl,1,5.3,-12.6,'metal',{s:[.18,9.4,.18],rx:PI/2,tint:[.75,.76,.78]});for(const z of[-10,-13,-16])W.G(GEO.box,1,2.65,z,'metal',{s:[.16,5.3,.16],tint:acero});
      for(let i=0;i<3;i++){
        const h=12+4*i;
        W.G(GEO.cyl,8+i*4,h/2,-22,'metal',{s:[1.3,h,1.3],tint:acero});
        for(const y of [h-1,h-3])W.G(GEO.cyl,8+i*4,y,-22,'metal',{s:[1.32,1,1.32],tint:i%2?[.9,.9,.88]:oxido});
        // plataformas con barandilla, escalera hasta arriba y luz roja de aviso
        for(let y=5;y<h-2;y+=5){W.G(GEO.cyl,8+i*4,y,-22,'rejilla',{s:[1.9,.1,1.9],tint:[.7,.7,.7]});W.G(GEO.torus,8+i*4,y+.9,-22,'metal',{s:[1.85,1.85,.5],rx:PI/2,tint:[.9,.75,.1]});}
        for(const k of[-.25,.25])W.G(GEO.box,8+i*4+k,h/2,-22+1.36,'metal',{s:[.06,h,.06],tint:[.9,.75,.1]});
        W.G(GEO.sph,8+i*4,h+.25,-22,'luz',{s:[.3,.3,.3],tint:[2.4,.25,.15]});W.G(GEO.cyl,8+i*4,h+.05,-22,'metal',{s:[1.1,.1,1.1],tint:[.05,.05,.05]});
      }
      for(let k=0;k<3;k++)W.G(GEO.cyl,12,6+k*.6,-20.2,'metal',{s:[.2+k*.04,10,.2+k*.04],rz:PI/2,tint:[[.75,.76,.78],oxido,[.35,.5,.4]][k]});for(const x of[7,11,15,17])W.G(GEO.box,x,3.4,-20.2,'metal',{s:[.2,6.8,.2],tint:acero});
      W.pop();
    }
    plantaFondo(W);
  }
};

export const ACUEDUCTO={...CUPULA,id:'acueducto',name:'Acueducto',mode:'tdm',seed:85,
  desc:'Barrio costero · arcadas, terrazas y callejones',half:{x:28,z:20},thumb:['#70babc','#c68952'],
  build(W){
    W.ground('arena');recinto(W,'adobe',4);
    W.bases=[{x:-24,z:0},{x:24,z:0}];
    W.B(0,0,0,55,.025,5,'piedra',{nc:1});
    for(const y of [4,8]){
      W.B(0,y,0,2.6,.6,40,'piedra',{techo:1});
      for(let z=-18;z<=18;z+=6){
        W.B(0,y-4,z,2.4,4,1.5,'piedra');
        W.B(0,y-1,z,2.5,.4,2,'piedra');
        for(const s of [-1,1])W.G(GEO.box,0,y-.45,z+s*1.1,'piedra',{s:[2.38,.65,1.5],rx:s*.65});
      }
    }
    for(let r=0;r<4;r+=2){
      W.push(0,0,r);
      const tint=r?oxido:mar;
      W.B(-17,0,1,1.2,3.6,8,'adobe');
      W.B(-17,3.6,1,1.5,.25,8.4,'madera',{tint});
      W.B(-10,0,-9,8,3,6,'adobe');
      W.stairs(-18,-9,0,2.6,3,8,.5,'piedra');
      W.B(-6.2,3,-9,.4,.9,6,'adobe');
      W.B(-10,3,-6.2,8,.9,.4,'adobe');
      for(const x of [-13,-7])for(const z of [-11,-7])W.B(x,3,z,.18,2.6,.18,'madera');
      for(let i=0;i<10;i++)W.B(-13.6+i*.8,5.6,-9,.8,.12,6,'blanco',{tint:i%2?tint:undefined,techo:1});
      W.B(-9,0,8,2,2.8,7,'adobe');
      W.B(-15,0,14,9,2.6,2,'adobe');
      for(const x of [-22,-12,-4]){
        W.crate(x,10,1.25);W.crate(x+1.3,10,1);
      }
      W.barrel(-5,-7);W.barrel(-4,8.7);
      W.crate(-5,1,1.2);W.crate(-5,1,1,1.2);
      W.B(-5,0,-15,5,1.2,1,'piedra');
      for(let i=0;i<8;i++){
        const h=5+(i*7%5);
        W.B(-26+7*i,0,-24,6.9,h,7,'adobe',{nc:1});
        W.B(-26+7*i,h,-24,7,.3,7.3,'tejas',{nc:1});
      }
      W.pop();
    }
    puebloFondo(W);
  }
};
