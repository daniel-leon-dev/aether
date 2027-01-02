import {THREE} from './util.js';
import {filaCiudad} from './edificios-q.js';
import {GEO} from './world.js';
import {PI,negro,cristal,coche,palmera,maceta,banco,torreFondo} from './decorado.js';

const azul=[.06,.24,.42], naranja=[.95,.32,.06], tinta=[.05,.08,.12], blanco=[.92,.94,.96];
const dia={
  sky:{sun:[.52,.68,.45],top:[54,118,184],hor:[248,219,182],gnd:[154,134,110],sunCol:[255,232,198],cloudCol:[255,248,238],clouds:.7,cover:.48,glow:1},
  sunI:3.3,sunC:'#ffe4bf',envI:.75,luz:['#deedff','#bda78d',.9],fog:['#e4d3bb',.006],exp:1,amb:.42
};

export const CUPULA={...dia,id:'cupula',name:'Cúpula',mode:'ffa',desc:'Radar del desierto · búnkeres, azoteas y sala de control',half:{x:21,z:19},seed:72,thumb:['#eaa458','#594335'],part:['polvo','#ffe2ad'],
 build(W){
  W.ground('arena');W.border();
  for(let r=0;r<4;r++){
    W.push(0,0,r);
    const d=r%2?21:19;
    W.B(0,0,-d,2*(40-d),3,.4,'hormigon');
    W.B(0,2.7,-d,2*(40-d),.19,.44,'blanco',{tint:naranja,nc:1});
    // pilares del muro por fuera, postes inclinados y alambre de espino en espiral por encima
    for(let x=-(40-d)+2;x<=40-d-2;x+=4){W.B(x,0,-d-.3,.5,3.15,.3,'hormigon',{nc:1,tint:[.85,.85,.85]});W.G(GEO.box,x,3.35,-d-.15,'metal',{s:[.05,.8,.05],rx:.35,tint:[.35,.35,.37]});}
    for(let x=-(40-d)+.5;x<=40-d-.5;x+=.32)W.G(GEO.torus,x,3.52,-d-.28,'metal',{s:[.16,.16,.25],ry:PI/2+.35,tint:[.8,.8,.84]});for(const y of[3.4,3.66])W.B(0,y,-d-.28,2*(40-d)-1,.015,.015,'metal',{nc:1,tint:[.8,.8,.84]});
    for(let i=-2;i<=2;i++)W.G(GEO.rock,i*25,1,-57-W.rnd()*18,'roca',{s:[21,9+W.rnd()*14,15],tint:[1.3,1,.75]});
    W.wall('x',-5,-4.8,10,3.6,.4,[[4,2.5,0,2.6],[8,1.6,1.1,1.2]],'hormigon',0,{frame:'metal',ftint:naranja});
    W.B(0,3.6,-5,10.4,.36,.45,'metal',{tint:naranja});
    W.pop();
  }
  W.B(0,3.6,0,10,.35,10,'hormigon',{techo:1});
  const radar=new THREE.SphereGeometry(4.85,18,8,0,Math.PI*2,0,Math.PI/2).toNonIndexed();radar.computeVertexNormals();
  W.G(radar,0,4,0,'blanco',{tint:blanco,s:[1,.8,1]});
  // Nervios sobre los paneles de la cúpula.
  for(let i=0;i<8;i++){
    const arco=new THREE.TorusGeometry(4.88,.055,5,24,Math.PI).scale(1,.8,1);
    W.G(arco,0,4,0,'metal',{ry:i*Math.PI/8,tint:tinta});
  }
  W.B(0,0,0,2.4,3.6,2.4,'metal',{tint:tinta});
  // anillo de la base de la cupula, mastil encima con una antena que gira y luces rojas de aviso
  W.G(GEO.cyl,0,4.05,0,'metal',{s:[5.05,.25,5.05],tint:tinta});for(let i=0;i<4;i++){const a=i*PI/2+PI/4;W.G(GEO.sph,Math.cos(a)*4.95,4.3,Math.sin(a)*4.95,'luz',{s:[.13,.13,.13],tint:[2.4,.3,.2]});}
  W.G(GEO.cyl,0,8.6,0,'metal',{s:[.14,1.6,.14],tint:[.8,.8,.82]});W.G(GEO.sph,0,9.5,0,'luz',{s:[.16,.16,.16],tint:[2.4,.3,.2]});
  {const g=new THREE.Group();g.position.set(0,9.1,0);const M=new THREE.MeshStandardMaterial({color:'#d8dade',roughness:.4,metalness:.6});const plato=new THREE.Mesh(new THREE.SphereGeometry(1.1,16,6,0,PI*2,0,PI/3.2),M);plato.rotation.x=-PI/2.4;plato.position.z=.25;g.add(plato);const brazo=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,1.2),M);brazo.position.z=.6;g.add(brazo);W.scene.add(g);W.anim.push(t=>g.rotation.y=t*.8);}
  // placas y cables por las paredes de la sala de control
  for(let r=0;r<4;r++){W.push(0,0,r);W.B(-3.6,2.4,-4.55,1.2,.8,.08,'metal',{nc:1,tint:[.75,.76,.78]});W.B(-3.6,2.55,-4.5,.8,.35,.05,'luz',{nc:1,tint:r%2?azul:naranja});for(const y of[3.1,3.25])W.B(1,y,-4.56,8,.06,.06,'metal',{nc:1,tint:[.1,.1,.1]});W.pop();}
  for(const r of [0,2]){
    W.push(0,0,r);
    W.B(0,0,-1.55,3,.92,.72,'metal',{tint:azul});
    for(const x of [-.9,0,.9]){
      W.B(x,.92,-1.32,.78,.62,.13,'metal',{tint:tinta});
      W.B(x,1,-1.4,.64,.44,.03,'luz',{tint:r?azul:naranja,nc:1});
    }
    W.light(2,3,2,'#ffdea2',1.5,8,.5);
    W.container(-13,-10,0,r?azul:naranja,0,true);
    W.container(-16,3,1,azul);
    W.sandbags(-10,1,4,1);
    W.barrel(-13.2,6);W.crate(-12,6,1.3);W.crate(-12,6,1,1.3);
    // Dos accesos a cubierto y una azotea con parapeto discontinuo.
    W.push(-8,13);
    W.wall('x',-3.5,-2,7,2.75,.28,[[2,2,0,2.4],[5.3,1.8,1,1.2]],'hormigon');
    W.wall('x',-3.5,2,7,2.75,.28,[[5.2,2,0,2.4]],'hormigon');
    for(const x of [-3.35,3.35])W.B(x,0,0,.3,2.75,4,'hormigon');
    W.B(0,2.75,0,7,.25,4,'hormigon',{techo:1});
    W.B(1.7,3,-1.85,3.5,.87,.3,'metal',{tint:r?azul:naranja});
    W.B(-2.2,3,1.85,2.6,.87,.3,'hormigon');
    W.B(0,2.62,0,3,.1,.2,'luz',{nc:1});
    W.light(0,2.35,0,'#ffd7a1',1.6,6,.45);
    W.pop();
    W.stairs(-.5,13,2,2,3,8,.5,'metal');
    W.sandbags(4,-11,5,0);
    W.crate(1,-15,1.3);W.barrel(2.2,-15,naranja);
    W.lamp(17,15,'#ffcf89',6,1.3);
    W.pop();
  }
  desierto(W);
 }
};

export const TERMINAL={...dia,id:'terminal',name:'Terminal 7',mode:'tdm',desc:'Aeropuerto · embarque, cabina y pista',half:{x:30,z:21},seed:73,part:['polvo','#ffffff'],thumb:['#6fb9d8','#17365c'],
 build(W){
  W.ground('hormigon');W.border();
  W.bases=[{x:-26,z:-9},{x:26,z:-9}];
  W.B(0,0,-7,60,.04,28,'blanco',{nc:1,tint:[.65,.7,.75]});
  W.B(0,0,-21,60,7,.4,'metal',{tint:azul});
  W.B(0,0,21,60,2,.4,'hormigon');
  for(const z of [-16,-2])W.B(0,7,z,60,.35,z===-16?10:12,'metal',{techo:1,tint:blanco});
  for(let x=-30;x<=30;x+=6){
    W.B(x,6.6,-7,.35,.4,28,'metal');
    W.B(x,6.52,-8,.2,.08,12,'luz',{nc:1});
    W.B(x,0,5,.65,6.6,.65,'metal',{tint:azul});
    W.B(x,0,16,3,.05,.22,'blanco',{nc:1,tint:naranja});
  }
  for(const s of [-1,1]){
    W.B(30*s,0,-7,.4,7,28,'hormigon');
    W.B(30*s,0,14,.4,2,14,'hormigon');
    W.B(22*s,0,0,1.4,3,7,'metal',{tint:azul});
    W.B(22*s,2.5,0,1.44,.22,7.04,'luz',{tint:naranja,nc:1});
    for(const z of [-15,-7]){
      W.B(13*s,0,z,6,1.2,1.6,'madera');
      W.B(13*s,1.2,z,6.2,.12,1.8,'metal');
      for(const i of [-2,0,2])W.B(13*s+i,1.32,z,.8,.55,.16,'blanco',{tint:tinta});
      W.light(13*s,5,z,'#dffaff',1.6,12,.5);
    }
    W.B(6*s,0,-11,.7,4,7,'metal',{tint:azul});
    W.B(15*s,0,5,6,3.8,.4,'hormigon');
    for(let i=0;i<5;i++){
      const x=s*(7+i);
      W.B(x,0,1,.86,.55,.75,'metal',{tint:tinta});
      W.B(x,.55,1.3,.86,.62,.15,'blanco',{tint:azul});
    }
    W.container(19*s,13,1,azul);
    W.barrel(14.2*s,9);W.barrel(18*s,10);W.crate(13*s,9,1.2);W.crate(13*s,9,1,1.2);
    W.B(7*s,0,18.7,4,1.3,1.3,'metal',{tint:naranja});
    // Control de seguridad con arco y cinta de equipajes.
    W.B(3.5*s,0,-17,2.8,.85,1.15,'metal',{tint:tinta});
    W.B(3.5*s,.85,-17,1.5,.53,.85,'metal',{tint:azul});
    for(const z of [-19.8,-17.8])W.B(3.5*s,0,z,.8,2.6,.2,'metal',{tint:azul});
    W.B(3.5*s,2.6,-18.8,.8,.24,2.2,'luz',{tint:azul});
  }
  // Panel de salidas sobre la isla de información
  W.B(0,0,-4,5,1.2,3,'metal',{tint:azul});
  W.B(0,1.2,-4,1,4,1,'metal');
  W.B(0,3,-4,7,2,.4,'blanco',{tint:tinta});
  for(let i=0;i<5;i++)for(const x of [-2,0,2])W.B(x,3.25+i*.33,-4,1.5,.1,.42,'luz',{tint:x?naranja:blanco,nc:1});
  W.B(0,0,6,5,2.5,1,'metal',{tint:azul});
  avion(W);
  // Avión estacionado tras el muro de pista
  W.G(GEO.sph,0,4,32,'blanco',{s:[21,2.6,2.6]});
  W.G(GEO.box,15,7,32,'blanco',{s:[4,8,.5],rz:-.4,tint:azul});
  W.G(GEO.box,1,3,32,'metal',{s:[5,.4,21],ry:-.25});
  for(let x=-15;x<14;x++)W.G(GEO.sph,x,4.6,32-2.6*Math.sqrt(.95-(x/21)**2),'blanco',{s:[.21,.31,.14],tint:tinta});
  pista(W);
 }
};

// Cúpula: dunas, mástiles de antena y una pista de tierra alrededor del recinto.
function desierto(W){
  for(let r=0;r<4;r++){
    W.push(0,0,r);const d=r%2?21:19,L=r%2?19:21;
    for(let i=-2;i<=2;i++)W.G(GEO.sph,i*14+r*3,-1.2,-d-13-(i&1)*6,'arena',{s:[15,2.4,9],ry:i*.4,tint:[1.05,.92,.74]});
    W.B(0,.01,-d-3.2,2*L+8,.02,3.4,'arena',{nc:1,tint:[.86,.74,.58]});
    for(let x=-L;x<=L;x+=5)W.B(x,2.95,-d,.24,.12,.24,'luz',{nc:1,tint:[1,.75,.35]});
    W.pop();
  }
  // mástil de comunicaciones con parábolas
  W.B(-30,0,-30,.5,22,.5,'metal',{nc:1,tint:[.9,.3,.1]});
  for(let y=3;y<22;y+=3)W.G(GEO.box,-30,y,-30,'metal',{s:[2,.08,.08],ry:y,tint:[.95,.95,.95]});
  W.B(-30,22,-30,.4,.4,.4,'luz',{nc:1,tint:[1,.1,.05]});
  for(const [x,z,a] of [[30,-28,.6],[-32,26,2.2]]){W.B(x,0,z,.5,2.5,.5,'metal',{nc:1,tint:[.7,.7,.72]});W.G(new THREE.SphereGeometry(2.4,16,8,0,PI*2,0,PI/3),x,3.6,z,'blanco',{rx:-.9,ry:a,tint:[.95,.95,.92]});}
  coche(W,27,8,1,[.72,.62,.42]);coche(W,-26,-12,0,[.55,.58,.45]);
  // red de camuflaje sobre el contenedor abierto
  for(const r of [0,2]){W.push(0,0,r);W.B(-13,3.1,-10,7.4,.05,3.6,'blanco',{nc:1,tint:[.42,.4,.26]});for(const a of [-3.4,3.4])for(const b of [-1.6,1.6])W.B(-13+a,0,-10+b,.08,3.1,.08,'madera',{nc:1});W.pop();}
  for(const [x,z,s] of [[5,4,1.2],[-6,-8,1],[11,-3,1.4]])W.G(GEO.cyl,x,.011,z,'blanco',{s:[s,.01,s*.6],tint:[.6,.48,.34]});
}
// Terminal 7: pista con marcas, torre de control, otro avión y carros de equipaje tras el muro.
function pista(W){
  W.B(0,-.01,48,200,.02,40,'asfalto',{nc:1});
  for(let x=-90;x<90;x+=12)W.B(x,.012,52,6,.01,.5,'blanco',{nc:1});
  for(const z of [32,64])W.B(0,.012,z,200,.01,.3,'blanco',{nc:1,tint:[.95,.8,.2]});
  for(let x=-90;x<90;x+=6)for(const z of [30,66])W.B(x,.05,z,.2,.12,.2,'luz',{nc:1,tint:[.4,.7,1]});
  // torre de control
  W.G(GEO.cyl,-46,11,40,'hormigon',{s:[2,22,2]});
  W.G(new THREE.CylinderGeometry(4.2,3.2,3,8),-46,23.5,40,'metal',{tint:cristal});
  W.G(new THREE.CylinderGeometry(4.6,4.6,.5,8),-46,25.2,40,'metal',{tint:[.85,.86,.88]});
  W.B(-46,25.5,40,.2,3,.2,'metal',{nc:1});W.B(-46,28.5,40,.3,.3,.3,'luz',{nc:1,tint:[1,.1,.05]});
  // avión rodando en la pista
  W.G(GEO.sph,40,3,56,'blanco',{s:[16,2.2,2.2]});
  W.G(GEO.box,40,2.6,56,'metal',{s:[4,.3,30],ry:.2,tint:[.9,.92,.94]});
  W.G(GEO.box,53,5.8,56,'blanco',{s:[3.4,6,.4],rz:-.4,tint:naranja});
  for(const z of [52,60])W.G(GEO.cyl,38,1.5,z,'metal',{rz:PI/2,s:[.9,3,.9],tint:[.5,.52,.56]});
  // carros de equipaje y vehículos de pista
  for(let i=0;i<4;i++){const x=-20+i*3.2;W.B(x,.4,26,2.6,.12,1.4,'metal',{nc:1,tint:azul});W.B(x,.52,26,2.2,.7,1.1,'blanco',{nc:1,tint:[[.9,.4,.2],[.3,.4,.7],[.8,.8,.75],[.2,.5,.3]][i]});for(const a of [-1,1])W.G(GEO.cyl,x+a,.22,26.7,'metal',{rx:PI/2,s:[.22,.12,.22],tint:negro});}
  coche(W,-25,25,0,[.95,.75,.1]);coche(W,18,27,1,[.95,.95,.95]);
  if(!filaCiudad(W,-80,80,-52,0,{s:2.1,altos:.6,semilla:13,tint:[.85,.86,.9]}))for(let i=0;i<6;i++)torreFondo(W,-60+i*24,-46-(i%2)*8,10,8,8+(i*7%4)*5,[.45,.5,.58],false);
  // jardineras y bancos dentro del vestíbulo
  for(const s of [-1,1]){maceta(W,s*25,-17,1.2);maceta(W,s*9,-2.5,1);palmera(W,s*27,9,5.5);}
}
// Cabina de embarque. Los dos extremos dan al vestíbulo y la salida
// central conecta el pasillo con el carril de equipajes.
function avion(W){
  W.push(0,14);
  W.B(0,0,0,24,.42,5,'metal',{tint:tinta});
  W.B(0,3.32,0,24,.22,5,'blanco',{techo:1});
  for(const s of [-1,1]){
    const puertas=s<0?[[3,2.4,0,2.55],[21,2.4,0,2.55]]:[[12,2.4,0,2.55]];
    const ventanas=[5.5,7,8.5,15.5,17,18.5].map(x=>[x,.62,1.18,.74]);
    W.wall('x',-12,s*2.4,24,2.9,.2,[...puertas,...ventanas],'blanco',.42,{frame:'metal',ftint:azul});
    W.B(0,3.05,s*2.4,24,.23,.25,'metal',{tint:azul,nc:1});
    W.B(11.9*s,.42,0,.2,2.9,5,'metal',{tint:azul});
    W.B(0,3.26,s*.75,21,.06,.12,'luz',{nc:1});
    for(const x of [-6.5,-5,-3.5,3.5,5,6.5]){
      W.B(x,.42,1.65*s,.8,.46,1.12,'metal',{tint:tinta});
      W.B(x+.35,.88,1.65*s,.15,.78,1.12,'blanco',{tint:azul});
    }
    W.light(6*s,2.95,0,'#e3f6ff',1.8,8,.6);
    W.B(9*s,0,-2.85,2.4,.21,.7,'metal',{tint:naranja});
    W.B(9*s,.42,1.63,1.7,1.95,1.25,'metal',{tint:azul});
  }
  W.B(0,0,2.85,2.4,.21,.7,'metal',{tint:naranja});
  // Morro y cola carenados con volúmenes de colisión escalonados.
  for(const s of [-1,1]){
    W.G(GEO.sph,12*s,1.77,0,'blanco',{s:[4,1.77,2.5]});
    W.B(13.2*s,.12,0,2.4,3.15,4.2,'metal',{nv:1});
    W.B(15*s,.55,0,1.25,2.38,2.6,'metal',{nv:1});
  }
  W.G(GEO.sph,-14.5,2.43,0,'metal',{s:[1.34,.46,1.8],tint:tinta});
  W.G(GEO.box,14,4.35,0,'blanco',{s:[2.5,5.6,.32],rz:-.4,tint:azul});
  W.G(GEO.box,14.7,5.9,0,'blanco',{s:[2.6,.42,.36],rz:-.4,tint:naranja});
  W.pop();
}
