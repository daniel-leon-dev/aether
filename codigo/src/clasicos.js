import {GEO} from './world.js';
import {CUPULA} from './aerodromo.js';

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
      }
      for(let i=0;i<3;i++){
        const h=12+4*i;
        W.G(GEO.cyl,8+i*4,h/2,-22,'metal',{s:[1.3,h,1.3],tint:acero});
        for(const y of [h-1,h-3])W.G(GEO.cyl,8+i*4,y,-22,'metal',{s:[1.32,1,1.32],tint:oxido});
      }
      W.pop();
    }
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
  }
};
