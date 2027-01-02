import {copaPalmera} from './decorado.js';
import {SEIS} from './seis.js';
import {REFINERIA,ACUEDUCTO} from './clasicos.js';
import {CUPULA,TERMINAL} from './aerodromo.js';
import {ARENAS} from './duelobot.js';
import {THREE} from './util.js';
import {GEO,hex} from './world.js';
import {CAMPO} from './campo.js';
import {NUEVOS} from './mapas2.js';
import {RUINAS,RUINAS_EQ,RUINAS_Z} from './ciudad.js';
import {DISTRITO} from './distrito.js';
import {Isla,preparaIsla,plano} from './isla.js';
const PI=Math.PI;
const cloth=(w,d)=>{const g=new THREE.PlaneGeometry(w,d,6,5);g.rotateX(-PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i)/d+.5,x=p.getX(i)/w;p.setY(i,-z*.7-Math.sin(z*PI)*.16+Math.cos(x*PI*6)*.03);}g.computeVertexNormals();const b=g.clone();const ix=b.index.array;for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}b.computeVertexNormals();b.translate(0,-.02,0);return[g,b];};
const CL=cloth(3.2,2.2);
const GABLE=(()=>{const s=new THREE.Shape();s.moveTo(-3.6,0);s.lineTo(3.6,0);s.lineTo(0,1.6);const g=new THREE.ExtrudeGeometry(s,{depth:11.2,bevelEnabled:false});g.translate(0,0,-5.6);g.rotateY(PI/2);return g;})();
function stall(W,x,z,r,col){W.push(x,z,r);W.B(0,0,0,2.8,.95,1,'madera');for(const a of[-1.5,1.5])for(const b of[-.9,.9]){W.B(a,0,b,.12,b<0?2.7:2.05,.12,'madera',{tint:[.6,.5,.4]});}for(const g of CL)W.G(g,0,2.72,.05,'blanco',{tint:hex(col)});W.tilt(0,2.3,.05,3.2,.1,2.3,.308,8);
  const f=['#d8792b','#a83232','#d6b44a','#6b8f3a'];for(let i=0;i<4;i++){W.B(-1.05+i*.7,.95,0,.6,.14,.8,'madera',{nc:1,tint:[.7,.6,.5]});for(let k=0;k<7;k++)W.G(GEO.sph,-1.22+i*.7+(k%3)*.17,1.12,-.24+(k/3|0)*.24,'blanco',{s:[.095,.095,.095],tint:hex(f[i])});}W.pop();}
function palm(W,x,z,h=6){const lean=.5;for(let i=0;i<8;i++)W.G(GEO.cyl,x+lean*(i/8)**2,h*(i+.5)/8,z,'madera',{s:[.2-.01*i,h/8+.05,.2-.01*i],tint:[.75,.68,.58]});W.B(x,0,z,.4,h,.4,'madera',{nv:1});
  copaPalmera(W,x+lean,h,z);}
function pine(W,x,z,h=6,solid=true){const b=solid?2.15:h*.16,H=h+(solid?1:0)-b;W.G(GEO.cyl,x,b*.5+.4,z,'madera',{s:[.24,b+.8,.24],tint:[.5,.4,.35]});if(solid)W.B(x,0,z,.46,b+.2,.46,'madera',{nv:1});for(let i=0;i<4;i++){const r=h*.26*(1-i*.21),y=b+H*(.19+i*.205),q=H*.38;W.G(GEO.cone,x,y,z,'blanco',{s:[r,q,r],ry:i,tint:[.06,.15,.11]});W.G(GEO.cone,x,y+q*.33,z,'nieve',{s:[r*.6,q*.62,r*.6],ry:i+.3,tint:[.82,.88,.95]});if(solid)W.B(x,y-q*.5+.05,z,r*1.25,q*.6,r*1.25,'madera',{nv:1});}}
const rocks=(W,L,mat='roca',tint)=>{for(const[x,z,s,y=0]of L){W.G(GEO.rock,x,y+s*.35,z,mat,{s:[s,s*.8,s],ry:x*3+z,tint});W.roca(x,z,s,y+s*.35,s*.8,y);}};

// Dovelas de perfil elíptico. El intradós deja libre el paso de la plaza.
function arcoZoco(w){
  const punto=(a,r)=>[Math.cos(a)*(2.15+r),2.72+Math.sin(a)*(1.18+r)];
  for(let i=0;i<17;i++){
    const a=PI*i/17,b=PI*(i+1)/17;
    const perfil=new THREE.Shape();
    perfil.moveTo(...punto(a,0));
    perfil.lineTo(...punto(a,.24));
    perfil.lineTo(...punto(b,.24));
    perfil.lineTo(...punto(b,0));
    const g=new THREE.ExtrudeGeometry(perfil,{depth:1.04,bevelSize:.008,bevelThickness:.012,bevelSegments:1});
    w.G(g,0,0,-9.12,'piedra',{tint:i%2?[1.24,1.14,.96]:[.78,.53,.36]});
  }
  // Relleno entre el arco y el dintel, retranqueado respecto a las dovelas.
  for(const lado of [-1,1]){
    const enjuta=new THREE.Shape();
    enjuta.moveTo(2.15,3.91);
    for(let i=0;i<=16;i++)enjuta.lineTo(...punto(i*PI/32,0));
    const g=new THREE.ExtrudeGeometry(enjuta,{depth:.88,bevelEnabled:false});
    w.G(g,0,0,-8.6-lado*.44,'adobe',{ry:lado<0?PI:0});
  }
  for(const x of [-2.6,2.6]){
    for(const y of [.08,2.57,3.8])w.B(x,y,-8.6,1.09,.15,1.1,'piedra',{nc:1});
    w.B(x,2.46,-8.6,.98,.11,.99,'laton',{nc:1});
  }
  w.B(0,4.59,-8.6,6.52,.14,1.18,'adobe',{nc:1});
  for(const lado of [-1,1]){
    const z=-8.6+lado*.54;
    w.B(0,4.19,z,6.35,.27,.04,'blanco',{nc:1,tint:[.025,.18,.21]});
    for(let i=-9;i<=9;i++)w.G(GEO.box,i*.32,4.325,z+lado*.024,'blanco',
      {rz:PI/4,s:[.14,.14,.026],tint:i%2?[.95,.68,.26]:[.63,.88,.79]});
  }
  for(const y of [3.4,3.77])w.G(GEO.cyl,0,y,-8.6,'laton',{s:[.21,.08,.21]});
  w.G(GEO.cone,0,3.85,-8.6,'laton',{s:[.22,.16,.22]});
}

function mosaicoFuente(w){
  for(let i=0;i<48;i++){
    const a=i*PI/24;
    w.G(GEO.box,2.65*Math.sin(a),.48,2.65*Math.cos(a),'blanco',
      {ry:a,s:[.339,.24,.055],tint:i%2?[.025,.31,.32]:[.035,.13,.26]});
  }
  for(const y of [.34,.62]){
    const aro=new THREE.TorusGeometry(2.65,.042,6,48);
    w.G(aro,0,y,0,'laton',{rx:PI/2});
  }
}

// ---------- detalles del Puerto: el buque de carga y las gruas de muelle (solo se ven, no se pisan) ----------
const viga=(W,a,b,r,mat,tint)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);W.G(GEO.box,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,mat,{s:[L,r,r],ry:-Math.atan2(d[2],d[0]),rz:Math.atan2(d[1],Math.hypot(d[0],d[2])),tint});};
function buque(W,x,z,rojo){
  // casco con proa afilada hacia el oeste y popa recta, en tres franjas: fondo oscuro, linea de flotacion y costado
  const P=[[37,-7.5],[-20,-7.5],[-27,-5],[-30,0],[-27,5],[-20,7.5],[37,7.5]],capa=(k,y,h,tint,mat='metal')=>{const s=new THREE.Shape(P.map(([a,b])=>new THREE.Vector2(a*(k<1?.995:1),b*k)));const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);W.G(g,x,y,z,mat,{tint});};
  capa(.96,-3,1.6,[.12,.12,.14]);capa(.985,-1.4,.5,[.85,.85,.82],'blanco');capa(1,-.9,6.9,[.5,.12,.1]);capa(1.005,6,.35,[.75,.74,.7],'blanco');
  // franja de pintura en el costado y escotillas
  for(const k of[-1,1]){W.G(GEO.box,x+4,5.2,z+k*7.55,'blanco',{s:[62,.3,.05],tint:[.85,.85,.82]});for(let i=0;i<7;i++)W.G(GEO.box,x-18+i*7.2,2.2,z+k*7.55,'metal',{s:[.9,.9,.05],tint:[.25,.08,.06]});}
  // barandilla en la cubierta
  for(const k of[-1,1]){W.G(GEO.box,x+4,7.35,z+k*7.3,'metal',{s:[66,.06,.06],tint:[.85,.85,.82]});for(let i=0;i<34;i++)W.G(GEO.box,x-28.5+i*2,6.85,z+k*7.3,'metal',{s:[.06,1,.06],tint:[.85,.85,.82]});}
  // castillo de proa con molinete y ancla
  W.G(GEO.box,x-24,7,z,'metal',{s:[6,2,11],tint:[.5,.12,.1]});for(const k of[-1,1]){W.G(GEO.cyl,x-24,8.3,z+k*2.5,'metal',{s:[.7,.9,.7],tint:[.2,.5,.25]});W.G(GEO.torus,x-26.5,3.8,z+k*5.6,'metal',{s:[.6,.6,3],rx:PI/2,tint:[.15,.15,.16]});}
  W.G(GEO.box,x-27,9.5,z,'metal',{s:[.3,5,.3],tint:[.85,.85,.82]});
  // castillo de popa: cinco cubiertas que se estrechan, filas de ventanas, alerones del puente, chimenea y mastil de radar
  const bx=x+31;for(let i=0;i<5;i++){const w=10-i*.6,d=13-i*(i>3?1.5:0),y=6.35+i*2.5;W.G(GEO.box,bx,y+1.25,z,'blanco',{s:[w,2.5,d],tint:[.78,.77,.73]});W.G(GEO.box,bx,y+2.52,z,'blanco',{s:[w+.2,.08,d+.2],tint:[.6,.6,.58]});
    for(const k of[-1,1]){W.G(GEO.box,bx,y+1.45,z+k*(d/2+.01),'metal',{s:[w-1,.8,.04],tint:[.08,.12,.18]});for(let j=0;j<5;j++)W.G(GEO.box,bx-w/2+1+j*(w-2)/4,y+1.45,z+k*(d/2+.02),'blanco',{s:[.12,.85,.04],tint:[.78,.77,.73]});}
    W.G(GEO.box,bx-w/2-.01,y+1.45,z,'metal',{s:[.04,.8,d-1.5],tint:[.08,.12,.18]});}
  const py=6.35+5*2.5;W.G(GEO.box,bx-1,py-1.1,z,'blanco',{s:[3,.25,19],tint:[.78,.77,.73]});for(const k of[-1,1])W.G(GEO.box,bx-1,py-.4,z+k*9.2,'metal',{s:[2.6,1.2,.6],tint:[.08,.12,.18]});
  W.G(GEO.box,bx+.5,py+.2,z,'blanco',{s:[1.2,.6,1.2],tint:[.6,.6,.6]});W.G(GEO.box,bx+.5,py+2.4,z,'metal',{s:[.25,4,.25],tint:[.85,.85,.82]});W.G(GEO.box,bx+.5,py+3.8,z,'metal',{s:[.2,.15,3.2],tint:[.2,.2,.22]});
  W.G(GEO.cyl,bx+4.5,py+1.5,z,'metal',{s:[1.8,8,2.4],tint:[.18,.2,.24]});W.G(GEO.cyl,bx+4.5,py+3.6,z,'metal',{s:[1.85,1.2,2.45],tint:[rojo[0],rojo[1],rojo[2]]});W.G(GEO.cyl,bx+4.5,py+5.55,z,'metal',{s:[1.6,.1,2.2],tint:[.05,.05,.05]});
  // botes salvavidas naranjas colgados en los costados del castillo
  for(const k of[-1,1]){W.G(GEO.sph,bx-2,10.4,z+k*7.4,'blanco',{s:[3.2,.9,1.1],tint:[1.3,.45,.1]});W.G(GEO.box,bx-2,11.2,z+k*7.4,'blanco',{s:[3,.5,1],tint:[.9,.9,.88]});for(const a of[-1.4,1.4])viga(W,[bx-2+a,11.3,z+k*7.4],[bx-2+a,12.6,z+k*6.4],.15,'metal',[.6,.6,.6]);}
  // cabos de amarre hasta el muelle
  for(const a of[-22,30])viga(W,[x+a,6.4,z-7.6],[x+a+4,.3,24.2],.08,'madera',[.75,.68,.52]);}
function grua(W,x,azul){
  const N=[.75,.35,.1],o=(a,b)=>viga(W,a,b,.35,'metal',N);
  // cuatro patas con travesanos y cruces de San Andres entre cada pareja
  for(const a of[-4,4])for(const z of[-31,-26])W.G(GEO.box,x+a,13,z,'metal',{s:[.8,26,.8],tint:N});
  for(const y of[1.2,12,22]){for(const a of[-4,4])o([x+a,y,-31],[x+a,y,-26]);for(const z of[-31,-26])o([x-4,y,z],[x+4,y,z]);}
  for(const[y0,y1]of[[1.2,12],[12,22]]){for(const a of[-4,4]){o([x+a,y0,-31],[x+a,y1,-26]);o([x+a,y0,-26],[x+a,y1,-31]);}}
  for(const a of[-4,4])for(const z of[-31,-26])W.G(GEO.box,x+a,.4,z,'metal',{s:[1.6,.8,2.2],tint:[.25,.25,.27]});
  // pluma de celosia: cordones arriba y abajo y diagonales en zigzag, tirantes hasta el castillete
  for(const k of[-1,1]){W.G(GEO.box,x+k*.9,26.2,-10,'metal',{s:[.35,.35,52],tint:N});W.G(GEO.box,x+k*.9,24.8,-10,'metal',{s:[.35,.35,52],tint:N});for(let i=0;i<13;i++)o([x+k*.9,24.8,-36+i*4],[x+k*.9,26.2,-34+i*4]);}
  for(let i=0;i<14;i++)W.G(GEO.box,x,24.8,-36+i*4,'metal',{s:[1.9,.25,.25],tint:N});
  for(const k of[-1,1])o([x+k*3.5,26,-28.5],[x,33,-28.5]);W.G(GEO.box,x,33,-28.5,'metal',{s:[1,1,1],tint:N});for(const z of[14,-4,-40])viga(W,[x,33,-28.5],[x,26.3,z],.12,'metal',[.2,.2,.22]);
  // sala de maquinas arriba, cabina de cristal bajo la pluma, carro, cables y el contenedor colgando
  W.G(GEO.box,x,28,-33,'metal',{s:[5,3.5,6],tint:[.72,.72,.7]});W.G(GEO.box,x,28,-29.98,'metal',{s:[4,1,.05],tint:[.15,.15,.18]});
  W.G(GEO.box,x,23.3,2,'metal',{s:[2.4,2.2,2.6],tint:[.72,.72,.7]});W.G(GEO.box,x,23.3,3.31,'metal',{s:[2,1.4,.05],tint:[.1,.16,.22]});W.G(GEO.box,x,24.3,6,'metal',{s:[2.6,.8,2],tint:[.3,.3,.32]});
  for(const k of[-1,1])W.G(GEO.box,x+k*.7,19.6,6,'metal',{s:[.06,8.6,.06],tint:[.1,.1,.1]});W.G(GEO.box,x,16.9,6,'metal',{s:[6.4,.35,2.8],tint:[.85,.7,.15]});
  W.G(GEO.box,x,15.4,6,'chapa',{s:[6.2,2.6,2.6],tint:azul});
  W.G(GEO.sph,x,34,-28.5,'luz',{s:[.3,.3,.3],tint:[2.4,.4,.3]});}

const M=[
{id:'zoco',name:'Zoco Dorado',mode:'ffa',desc:'Mercado del desierto · terrazas y callejones',half:{x:27,z:27},seed:3,amb:.36,
 sky:{sun:[.55,.72,.42],top:[62,118,190],hor:[226,206,176],gnd:[150,124,92],sunCol:[255,232,190],cloudCol:[255,248,236],clouds:.7,cover:.52,glow:1},
 sunI:3.6,sunC:'#ffe2b4',envI:.62,luz:['#dfe6ff','#c9a878',.7],fog:['#dcc5a2',.0085],exp:1.0,part:['polvo','#ffe6bf'],thumb:['#d9a55e','#6b4526'],
 build(W){
  W.ground('arena');W.border();W.B(0,0,0,17,.05,17,'piedra',{nc:1,tint:[1.05,1,.9]});W.B(0,0,0,5,.06,52,'piedra',{nc:1,tint:[.98,.92,.82]});W.B(0,0,0,52,.055,5,'piedra',{nc:1,tint:[.98,.92,.82]});
  // fachadas del perimetro
  const cols=[[1,.96,.9],[1.02,.9,.76],[.96,.84,.72],[1.05,1,.94]];
  for(let s=0;s<4;s++){W.push(0,0,s);let x=-27;let k=0;while(x<27){const w=Math.min(27-x,5+W.rnd()*5),h=4.6+W.rnd()*4.6,c=cols[(k+s)&3],d=2.4;W.B(x+w/2,0,-27+d/2-.4,w,h,d,'adobe',{tint:c});W.B(x+w/2,h,-27+d/2-.4,w+.16,.24,d+.3,'adobe',{nc:1,tint:c.map(v=>v*.82)});
      for(let i=1.4;i<w-1;i+=2.3)for(let y=2.7;y<h-1;y+=2.5){const zz=-27+d-.4;W.B(x+i,y,zz,.9,1.25,.12,'madera',{nc:1,tint:[.34,.5,.52]});W.B(x+i,y-.12,zz+.06,1.15,.12,.28,'piedra',{nc:1});W.B(x+i,y+1.25,zz+.02,1.1,.14,.2,'piedra',{nc:1});W.B(x+i,y,zz+.07,.06,1.25,.04,'madera',{nc:1,tint:[.2,.3,.32]});}
      if(k%2)W.B(x+w/2,0,-27+d-.38,1.3,2.3,.14,'madera',{nc:1,tint:[.6,.36,.22]});x+=w;k++;}W.pop();}
  const cm={mat:'adobe',frame:'madera',ftint:[.55,.42,.32],floor:'madera',suelo:'piedra',plinth:[.86,.78,.68],corn:[1,.94,.84]};
  W.push(-14,-14,0);W.house(12,10,{...cm,tint:[1.02,.94,.82],shut:[.3,.5,.52],top:'room',roof:'tejas',f1:{s:[[8.6,1.7,0,2.35]],e:[[3,1.7,0,2.35]],n:[[4,1.4,1.05,1.1],[8,1.4,1.05,1.1]],w:[[3.5,1.4,1.05,1.1]]},f2:{e:[[3,1.6,0,2.2],[6.6,1.3,.95,1.2]],n:[[6,1.6,.95,1.2]],s:[[5,1.5,.95,1.2],[9,1.5,.95,1.2]],w:[[4,1.4,.95,1.2]]}});W.crate(-3.5,-3,1.1);W.crate(3.6,1.2,1,3.3);W.pop();
  W.push(14,-14,2);W.house(12,10,{...cm,tint:[1.05,1,.94],shut:[.5,.26,.2],rug:[.1,.2,.34],pergola:[.62,.2,.15],top:'terrace',f1:{n:[[3.5,1.7,0,2.35],[8.5,1.4,1.05,1.1]],w:[[3,1.4,1.05,1.1]],e:[[4,1.7,0,2.35]],s:[[9,1.4,1.05,1.1]]},f2:{e:[[6.3,1.6,0,.95]]}});W.crate(2,-3,1.1,3.3);W.crate(-4,-3.2,1.2);W.pop();
  // pasarela entre las dos casas del norte
  W.B(0,3.08,-15.9,16.2,.22,2,'madera');for(const a of[-1,1]){W.B(0,3.3,-15.9+a*.95,15.6,.12,.08,'madera',{tint:[.6,.5,.4],nc:1});W.B(0,4.15,-15.9+a*.95,15.6,.1,.1,'madera',{tint:[.6,.5,.4],nc:1});W.B(0,3.3,-15.9+a*.95,15.6,.9,.08,'madera',{nv:1});for(let i=-7;i<=7;i+=1.75)W.B(i,3.3,-15.9+a*.95,.09,.9,.09,'madera',{nc:1,tint:[.6,.5,.4]});}
  for(const a of[-3.4,3.4])for(const b of[-16.7,-15.1])W.B(a,0,b,.28,3.1,.28,'madera',{tint:[.6,.5,.4]});
  W.push(14,14,2);W.house(12,10,{...cm,tint:[.98,.86,.72],shut:[.42,.46,.24],rug:[.34,.24,.08],top:'room',roof:'tejas',f1:{s:[[8.6,1.7,0,2.35]],e:[[3,1.7,0,2.35]],w:[[5,1.4,1.05,1.1]],n:[[6,1.6,1.05,1.1]]},f2:{e:[[4,1.5,.95,1.2]],n:[[3,1.5,.95,1.2],[8,1.5,.95,1.2]],s:[[7,1.6,.95,1.2]],w:[[3.5,1.5,.95,1.2]]}});W.crate(1.9,-3.9,1);W.crate(.8,-4,.8);W.crate(-3,-3,1,3.3);W.pop();
  W.push(-14,14,0);W.house(12,10,{...cm,tint:[1.06,.98,.86],shut:[.22,.38,.56],rug:[.12,.28,.2],pergola:[.16,.34,.46],top:'terrace',f1:{n:[[8.5,1.7,0,2.35],[3.5,1.4,1.05,1.1]],e:[[4,1.7,0,2.35]],w:[[4,1.4,1.05,1.1]],s:[[9,1.4,1.05,1.1]]},f2:{}});W.crate(3,-3,1.1,3.3);W.crate(-4,-3.2,1.1);W.crate(-4,-3.2,.8,1.1);W.pop();
  // fuente
  W.G(new THREE.CylinderGeometry(2.6,2.7,.75,24),0,.375,0,'piedra',{tint:[1.1,1.05,.95]});W.round(0,0,2.68,.75);W.G(new THREE.CylinderGeometry(2.3,2.3,.05,24),0,.76,0,'agua');W.G(GEO.cyl,0,1.3,0,'piedra',{s:[.35,1.6,.35]});W.B(0,.7,0,.9,2.3,.9,'piedra',{nv:1});W.G(new THREE.CylinderGeometry(1.2,.4,.4,20),0,2.1,0,'piedra',{tint:[1.1,1.05,.95]});W.G(new THREE.CylinderGeometry(1.08,1.08,.04,20),0,2.31,0,'agua');W.G(GEO.sph,0,2.75,0,'laton',{s:[.3,.42,.3]});
  mosaicoFuente(W);
  // arcos de la plaza
  for(let r=0;r<4;r++){W.push(0,0,r);for(const a of[-2.6,2.6])W.B(a,0,-8.6,.9,3.9,.9,'piedra');W.B(0,3.9,-8.6,6.4,.9,1.05,'piedra',{tint:[1.05,.98,.86]});arcoZoco(W);W.light(0,3.4,-8.6,'#ffb45e',.8,7,.6);W.B(0,3.45,-8.6,.22,.32,.22,'luz',{nc:1,tint:hex('#ffc06a')});W.pop();}
  stall(W,5.2,-5.6,0,'#b23a2e');stall(W,-5.4,5.6,2,'#2f6f8f');stall(W,-6,-4.6,1,'#d59a35');stall(W,6,4.8,3,'#3f7a4a');stall(W,-20.5,0,1,'#b23a2e');stall(W,20.5,.4,3,'#d59a35');stall(W,.3,21,2,'#7b3f7a');
  for(const[x,z,s,y]of[[10,2.6,1.2],[10.2,-2.5,1],[-10,-2.4,1.2],[-10.2,2.8,1],[3.2,14,1.2],[3.4,15.3,.9],[-3,-12.6,1.1],[2.9,-21,1.2],[-21,-3.5,1.1],[22,5,1.2],[-3.2,19,1.1],[-3.2,19,.8,1.1],[22,-6.5,1.1]])W.crate(x,z,s,y||0);
  for(const[x,z]of[[9,8.2],[-8.8,-8.2],[8.4,-8],[-8.2,8.4],[22.6,-21.5],[-22.5,21.5]])W.barrel(x,z,[.3,.42,.45]);
  for(const[x,z,s]of[[8,1,1],[-7.7,-1.2,1.1],[3.9,-9.8,1],[-4,9.7,.9],[21.8,1.6,1],[-21.8,2,1.1],[-22,-2,.8]]){W.G(GEO.pot,x,0,z,'tejas',{s:[s,s,s],tint:[1.1,.9,.75]});W.B(x,0,z,.55*s,.8*s,.55*s,'arena',{nv:1});}
  palm(W,6.9,8.3,6.6);palm(W,-7,-8,6);palm(W,-22,-22,7);palm(W,22,22,7);palm(W,22,-1.6,6.2);
  // banderines
  for(const[x0,z0,x1,z1]of[[-8,-3,8,-3],[-8,4,8,3],[-2,8,-3,22]])for(let i=1;i<12;i++){const t=i/12;W.G(GEO.box,x0+(x1-x0)*t,5.2-Math.sin(t*PI)*1,z0+(z1-z0)*t,'blanco',{s:[.3,.36,.02],ry:z1-z0>9?PI/2:0,tint:hex(['#b23a2e','#d59a35','#2f6f8f'][i%3])});}
  for(let i=0;i<14;i++){const a=i/14*PI*2;W.G(GEO.rock,Math.cos(a)*120,4,Math.sin(a)*120,'roca',{s:[34,16+(i*7%5)*5,24],ry:a,tint:[1.3,1,.72]});}
 }},
{id:'puerto',name:'Puerto Óxido',mode:'tdm',desc:'Muelle de carga · contenedores y almacén',half:{x:32,z:23},seed:9,amb:.32,
 sky:{sun:[-.62,.34,.5],top:[58,78,122],hor:[242,170,118],gnd:[80,78,88],sunCol:[255,176,104],cloudCol:[255,196,158],clouds:.85,cover:.46,glow:1.3},
 sunI:3.4,sunC:'#ffbd85',envI:.62,luz:['#ffe0cc','#b08a70',1.5],fog:['#c99a80',.0085],exp:1.05,part:['polvo','#ffd2ae'],thumb:['#d07a4c','#27405a'],
 build(W){
  W.ground('hormigon');W.border();const R=[.62,.16,.11],Bl=[.12,.27,.46],G=[.16,.36,.24],Y=[.74,.5,.13],Gr=[.5,.52,.55],Wh=[.8,.8,.78];
  for(const z of[-11,11])for(let x=-30;x<31;x+=3)W.B(x,0,z*1.03,1.6,.012,.14,'blanco',{nc:1,tint:[.75,.6,.15]});
  W.bases=[{x:-28,z:0},{x:28,z:0}];
  for(let s=0;s<2;s++){W.push(0,0,s*2);
   // base
   W.container(-24,-13,1,s?R:Bl);W.container(-24,-13,1,Gr,2.7);W.container(-22,8.5,0,s?Y:G);W.container(-23.5,17,0,s?R:Bl);W.container(-23.5,17,0,Wh,2.7);W.container(-24.4,-2.6,1,Gr,0);
   W.container(-15.4,14.6,1,R,0,true);W.container(-9,19.6,0,Bl);W.container(-9,19.6,0,Y,2.7);W.container(-14,-7,0,G,0,true);W.container(-14.4,-19.6,0,Bl);W.container(-5.5,-16.6,1,R);W.container(-17.6,1.6,1,Y);
   W.container(-1.8,18.4,1,Gr);
   W.crate(-20.4,-7.2,1.2);W.crate(-20.2,-5.8,.9);W.crate(-19,3.2,1.2);W.crate(-11.2,9.8,1.2);W.crate(-11.4,11.1,1);W.crate(-9.7,-12.4,1.2);W.crate(-9.7,-12.4,.9,1.2);W.crate(-18.6,-12.2,1.2);W.crate(-6.2,12.2,1.1);W.crate(-27.8,-6.5,1.2);
   for(const[x,z,c]of[[-12.4,-3.6,[.2,.4,.6]],[-12.4,-2.8,[.7,.3,.15]],[-19.3,10.8,[.7,.3,.15]],[-3.3,-12.4,[.2,.4,.6]],[-28.6,6.5,[.7,.3,.15]],[-28.6,7.3,[.6,.6,.2]]])W.barrel(x,z,c);
   W.sandbags(-24.2,2.6,3,1);W.sandbags(-10.6,-9.4,2.6,0);W.lamp(-20.4,-16.4,'#ffd9a0',5,1.4);W.lamp(-12.4,6.2,'#ffd9a0',5,1.4);W.lamp(-26,12.6,s?'#ff8a7a':'#7ab8ff',4.6,1.4);
   // subida a contenedores
   W.crate(-20.4,-14.4,1.0);
   // almacen central: media nave
   const wm='chapa',wt=[.42,.5,.55];W.wall('z',-9,-7,14,5.6,.3,[[4,2.6,0,2.8],[10.6,2.2,0,2.6],[7.2,1.8,3.75,1.3]],wm,0,{tint:wt});W.wall('x',-9.15,-7.15,18.3,5.6,.3,[[5,3.2,0,3.1],[13.6,2.2,1.1,1.3],[9.4,2.2,3.75,1.3]],wm,0,{tint:wt});
   W.B(-4.6,5.6,0,9.3,.22,15,'chapa',{tint:[.36,.4,.44]});
   // altillo
   W.B(-7.4,2.8,1,2.9,.18,11.6,'rejilla');W.B(-5.98,2.98,-.4,.06,.9,8.6,'metal',{tint:[.8,.6,.15],nv:1});for(let i=-4.6;i<=3.8;i+=1.4)W.B(-5.98,2.98,i,.07,.95,.07,'metal',{nc:1,tint:[.85,.62,.12]});for(const y of[3.4,3.9])W.B(-5.98,y,-.4,.06,.07,8.5,'metal',{nc:1,tint:[.85,.62,.12]});
   W.stairs(-2.2,5.95,2,1.3,2.98,8,.48,'metal',0,{tint:[.8,.62,.2]});for(const z of[-3.5,1])W.B(-6.1,0,z,.2,2.8,.2,'metal',{tint:[.6,.5,.2]});
   W.crate(-3.6,-4.4,1.2);W.crate(-2.4,-4.6,1);W.crate(-3.4,-4.4,.9,1.2);W.crate(-4.2,1.4,1.2);W.crate(-7.8,-2.6,1,2.98);W.barrel(-1.6,3.6,[.6,.6,.2]);
   W.light(-4,4.9,-3,'#ffdca8',1.7,10,1);W.B(-4,5.2,-3,1.6,.1,.3,'luz',{nc:1,tint:[1,.85,.62]});W.light(-4,4.9,3.6,'#ffdca8',1.5,10,1);W.B(-4,5.2,3.6,1.6,.1,.3,'luz',{nc:1,tint:[1,.85,.62]});W.light(-7.6,2.3,3,'#ffb070',1,6,.4);
   // vallas del borde
   W.B(-32,0,0,.5,3.2,48,'hormigon');
   W.pop();}
  W.container(0,0,0,R,0);W.crate(3.9,.3,1.2);W.crate(-3.9,-.3,1.2);
  W.B(0,0,-23,64,3.4,.6,'hormigon');for(let x=-30;x<=30;x+=4)W.B(x,0,-22.6,.5,3.8,.4,'hormigon',{nc:1,tint:[.8,.8,.8]});
  for(let x=-31;x<=31;x+=2.6)W.B(x,0,22.7,.14,1.1,.14,'metal',{nc:1,tint:[.8,.6,.15]});for(const y of[.5,1])W.B(0,y,22.7,64,.08,.08,'metal',{nc:1,tint:[.8,.6,.15]});W.B(0,0,22.7,64,1.1,.16,'metal',{nv:1});
  // mar, barco y gruas
  W.G(new THREE.PlaneGeometry(400,190,1,1).rotateX(-PI/2),0,-1.6,119,'agua',{uv:[40,20]});W.B(0,-1.9,23.6,66,1.9,.8,'hormigon',{nc:1});
  buque(W,8,44,R);
  for(let i=0;i<9;i++)for(let k=0;k<1+(i*7%3);k++)W.G(GEO.box,-22+i*6.6,7.4+k*2.7,41+(i%2)*4,'chapa',{s:[6.2,2.6,5.4],tint:[R,Bl,G,Y,Wh][(i+k*2)%5]});
  for(const x of[-24,14])grua(W,x,Bl);
  for(let i=0;i<14;i++)W.G(GEO.box,-90+i*14,6+(i*5%4)*2,-62-(i%3)*8,'hormigon',{s:[12,12+(i*5%4)*5,14],tint:[.5,.5,.58]});
 }},
{id:'ciudadela',name:'Ciudadela Astral',mode:'ffa',desc:'Forja arcana de noche · el núcleo de energía',halo:true,half:{x:26,z:26},seed:21,amb:.55,
 sky:{sun:[-.4,.66,-.5],top:[14,20,52],hor:[52,66,122],gnd:[10,10,22],sunCol:[150,180,255],cloudCol:[70,86,140],clouds:.7,cover:.5,glow:.7,stars:1},
 sunI:3.4,sunC:'#a9c2ff',envI:3.6,luz:['#c9d4ff','#8a80a0',.8],fog:['#1d2750',.010],exp:1.75,part:['chispa','#4f9dff'],thumb:['#2b6bff','#1a1420'],
 build(W){
  W.ground('oscura');W.border();const L='laton',O='oscura',BL='#5f9cff',OR='#ffb070';
  W.B(0,0,0,13,.05,13,'laton',{nc:1,tint:[.55,.55,.6]});
  // nucleo central
  W.G(new THREE.CylinderGeometry(3,3.4,1,24),0,.5,0,O);W.round(0,0,3.2,1);W.G(new THREE.TorusGeometry(3.05,.16,8,40).rotateX(PI/2),0,1,0,L);W.G(new THREE.CylinderGeometry(1.1,1.7,1.2,16),0,1.6,0,L);W.B(0,1,0,2.4,8,2.4,O,{nv:1});W.G(new THREE.CylinderGeometry(1.7,1,1.4,16),0,8.2,0,L);W.G(GEO.cyl,0,5,0,'luz',{s:[.22,6,.22],tint:[.7,1.6,4]});
  W.light(0,4.6,0,BL,3.4,20,7);W.light(0,1.3,3.6,BL,1,8,0);W.light(0,1.3,-3.6,BL,1,8,0);W.light(3.6,1.3,0,BL,1,8,0);W.light(-3.6,1.3,0,BL,1,8,0);
  W.core=[0,4.6,0];
  for(let r=0;r<4;r++){W.push(0,0,r);
   // muralla
   W.B(0,0,-25.6,54,7.5,1.6,O);for(let x=-24;x<=24;x+=6){W.B(x,0,-24.7,1.1,8.6,.9,O,{tint:[.8,.8,.9]});W.B(x,7.4,-24.65,1.25,.3,1.1,L,{nc:1});W.B(x,2.6,-24.2,.16,1.6,.08,'luz',{nc:1,tint:[.35,1,3]});if(x%12===0)W.light(x,3.2,-23.7,BL,1.2,9,.9);}
   W.G(GEO.gear,9,4.6,-24.7,L,{s:[1.9,1.9,1.5]});W.G(GEO.gear,-9,4.9,-24.7,L,{s:[1.5,1.5,1.5],rz:.2});W.G(GEO.gear,-6.6,3.6,-24.65,L,{s:[1,1,1.2]});
   // anillo elevado con pasarelas
   W.B(0,2.85,-13.5,9,.25,4.2,'rejilla');for(const a of[-4.3,4.3]){W.B(a,0,-13,.7,2.85,.7,L);W.B(a,2.5,-13,1,.35,1,L,{nc:1});}
   for(const z of[-15.55,-11.45]){W.B(0,3.1,z,z<-13?9:4.6,.95,.08,L,{nv:1});const n=z<-13?4.4:2.2;for(let i=-n;i<=n+.01;i+=n/3)W.B(i,3.1,z,.09,1,.09,L,{nc:1});for(const y of[3.55,4.02])W.B(0,y,z,n*2,.07,.07,L,{nc:1});}
   W.stairs(9.0-.05,-13,2,2.4,3.1,8,.56,O,0,{tint:[1.2,1.2,1.3]});
   // pasarela diagonal hasta la torre
   W.B(-8.75,2.85,-14.6,8.5,.25,2,'rejilla');for(const z of[-15.55,-13.65]){W.B(-8.6,3.1,z,8.1,.95,.08,L,{nv:1});for(let i=-12.4;i<-4.4;i+=1.55)W.B(i,3.1,z,.08,1,.08,L,{nc:1});for(const y of[3.55,4.02])W.B(-8.6,y,z,8.1,.07,.07,L,{nc:1});}for(const[x,z,l]of[[-4.46,-12.5,2.2],[4.46,-14.95,1.3]]){W.B(x,3.1,z,.08,.95,l,L,{nv:1});for(const q of[-.5,0,.5])W.B(x,3.1,z+q*l,.09,1,.09,L,{nc:1});for(const y of[3.55,4.02])W.B(x,y,z,.07,.07,l,L,{nc:1});}for(const x of[-7.2,-10.6]){W.B(x,0,-14.6,.5,2.85,.5,L);W.B(x,2.5,-14.6,.8,.35,.8,L,{nc:1});}
   // torre de esquina
   W.push(-17,-17,0);const w=[[4,2,0,2.6]],t={tint:[1.15,1.12,1.2],frame:L};W.wall('x',-4,-4,8,6.6,.5,[[4,1.6,4.3,1.2]],O,0,t);W.wall('x',-4,4,8,3.1,.5,w,O,0,t);W.wall('z',-4,-3.75,7.5,6.6,.5,[[3.75,1.5,1.1,1.1]],O,0,t);W.wall('z',4,-3.75,7.5,2.85,.5,[[3.75,2,0,2.5]],O,0,t);
   W.B(0,2.85,.95,8.4,.25,6.3,O);W.B(-2.88,2.85,-3.2,2.64,.25,2,O);W.stairs(2.6,-2.97,2,1.5,3.1,8,.52,O,0,{tint:[1.2,1.2,1.3]});W.B(1.1,3.1,-2.16,5.3,.95,.08,L,{nv:1});for(let i=-1.5;i<=3.7;i+=1.04)W.B(i,3.1,-2.16,.09,1,.09,L,{nc:1});for(const y of[3.55,4.02])W.B(1.1,y,-2.16,5.3,.07,.07,L,{nc:1});for(let i=0;i<8;i++)W.B(2.6-.52*(i+.5),3.1*(i+1)/8-.05,-2.97,.56,.055,1.54,L,{nc:1,tint:[.7,.66,.7]});W.B(-2.7,0,2.7,1.5,.9,1,O,{tint:[1.2,1.2,1.3]});W.B(-2.7,.9,2.7,1.6,.09,1.1,L,{nc:1});W.B(-3.4,3.1,3.2,.9,.9,.9,'madera',{tint:[.6,.5,.5]});
   W.wall('x',-4,4,8,.95,.5,[],O,3.1,t);W.wall('z',4,-3.75,7.5,1,.5,[[6.15,1.9,0,1]],O,3.1,t);
   for(const[a,b]of[[4,4],[4,-4],[-4,4],[-4,-4]]){W.B(a,0,b,.8,6.9,.8,O,{tint:[.9,.9,1]});W.B(a,6.8,b,1,.3,1,L,{nc:1});}W.B(0,6.6,0,9,.3,9,O);W.G(new THREE.ConeGeometry(6.2,4,4).rotateY(PI/4),0,8.9,0,L,{tint:[.6,.6,.7]});
   W.light(0,2.2,0,OR,2.4,9,.7);W.light(0,5.8,0,BL,1.8,9,.9);W.B(0,6.2,0,.5,.3,.5,'luz',{nc:1,tint:[.4,1.2,3.4]});W.B(0,2.5,0,.4,.3,.4,'luz',{tint:[2.6,1.1,.35]});W.pop();
   // cobertura
   W.B(-6.6,0,-6.6,2.6,1.25,1,O,{tint:[1.2,1.2,1.3]});W.B(-7.4,0,-5.6,1,1.25,1.1,O,{tint:[1.2,1.2,1.3]});W.B(-6.6,1.25,-6.6,2.7,.1,1.1,L,{nc:1});
   W.B(7.2,0,-7.6,1.4,2.6,1.4,O);W.B(7.2,2.6,-7.6,1.6,.2,1.6,L);W.B(7.2,1.1,-6.87,.7,.7,.06,'luz',{nc:1,tint:[.3,.9,2.8]});W.light(7.2,1.5,-6.4,BL,.9,6,.6);
   W.crate(1.6,-18.4,1.2,0,{tint:[.6,.5,.5]});W.crate(.3,-18.6,1,0,{tint:[.6,.5,.5]});W.crate(-10.6,-9.4,1.2,0,{tint:[.6,.5,.5]});W.crate(17.5,-10.4,1.1,0,{tint:[.6,.5,.5]});
   W.barrel(4.9,-18.6,[1.1,.75,.35]);W.barrel(5.6,-18.2,[1.1,.75,.35]);W.barrel(-3.8,-17.6,[1.1,.75,.35]);
   W.B(0,0,-22,3,1.2,.9,O,{tint:[1.2,1.2,1.3]});W.B(0,1.2,-22,3.1,.1,1,L,{nc:1});
   for(const y of[1,1.6]){W.G(GEO.cyl,12,y,-23.9,L,{s:[.18,7,.18],rz:PI/2});}W.G(GEO.cyl,15.4,3.6,-23.9,L,{s:[.2,5.4,.2]});W.B(12,.8,-24,7,1,.55,L,{nv:1});W.B(15.4,.9,-24,.42,5.4,.55,L,{nv:1});
   W.light(12.5,2,-20,OR,2.2,11,.8);W.B(12.5,0,-20.5,.3,1.9,.3,L);W.B(12.5,1.9,-20.5,.45,.45,.45,'luz',{nc:1,tint:[2.4,1.1,.4]});
   W.pop();}
  for(let i=0;i<20;i++){const a=i/20*PI*2+.1,R=62+(i%3)*16,h=22+(i*7%6)*8,x=Math.cos(a)*R,z=Math.sin(a)*R;W.G(GEO.box,x,h/2-4,z,O,{s:[9,h,9],ry:a,tint:[.7,.7,.9]});W.G(GEO.cone,x,h+1,z,O,{s:[7,11,7],tint:[.6,.6,.8]});for(let k=0;k<5;k++)W.G(GEO.box,x*(1-4.7/R),4+k*h/6,z*(1-4.7/R),'luz',{s:[.5,1.3,.5],ry:a,tint:k%2?[1.8,.9,.3]:[.3,.8,2.2]});}
 }},
{id:'nieve',name:'Frontera Helada',mode:'tdm',desc:'Puesto de montaña · búnkeres y bosque nevado',half:{x:32,z:24},seed:31,amb:.42,
 sky:{sun:[.5,.42,-.6],top:[92,136,190],hor:[214,226,238],gnd:[190,202,218],sunCol:[255,240,214],cloudCol:[250,252,255],clouds:.9,cover:.42,glow:.9},
 sunI:2.7,sunC:'#fff0d8',envI:.68,luz:['#e6eeff','#c8ccd8',.7],fog:['#ccd8e6',.0125],exp:.92,part:['nieve','#ffffff'],thumb:['#dfeaf5','#4a6886'],snow:true,
 build(W){
  W.ground('nieve');W.border();W.bases=[{x:-28.5,z:0},{x:28.5,z:0}];
  W.B(0,0,0,62,.03,4.4,'asfalto',{nc:1,tint:[.95,1,1.1]});
  for(let s=0;s<2;s++){W.push(0,0,s*2);const H='hormigon',o={tint:[.86,.9,.95]};
   // muro fronterizo
   W.B(-32,0,0,.8,4.4,50,H,o);W.B(0,0,-24,66,3.6,.8,H,o);W.B(0,3.6,-24,66,.16,1,'nieve',{nc:1});for(let x=-30;x<31;x+=6)W.B(x,0,-23.5,.7,4,.5,H,{nc:1,...o});
   // bunker de base
   W.push(-22,-13.5,1);W.house(11,9,{mat:H,tint:[.82,.86,.9],floor:H,suelo:H,rail:'metal',railTint:[.8,.65,.2],rug:[.16,.2,.18],plinth:[.6,.64,.68],top:'terrace',lc:'#cfe4ff',f1:{n:[[3,1.7,0,2.3],[7.5,2.2,1.05,.75]],e:[[4,2.2,1.05,.75]],w:[[3,1.7,0,2.3]],s:[[8.6,1.7,0,2.3]]},f2:{n:[[5.5,3,.6,.35]]}});W.crate(3,-2.4,1.1);W.crate(1,-3,1,3.3);W.pop();
   // barracon de madera
   W.push(-20,13.2,0);W.wall('x',-5.5,-3.5,11,3,.3,[[2.6,1.7,0,2.3],[7.5,1.6,1,1.1]],'madera',0,{frame:'madera',ftint:[.5,.42,.36]});W.wall('x',-5.5,3.5,11,3,.3,[[8,1.7,0,2.3],[3.4,1.6,1,1.1]],'madera',0,{frame:'madera',ftint:[.5,.42,.36]});W.wall('z',-5.35,-3.35,6.7,3,.3,[[3.3,1.5,1,1.1]],'madera');W.wall('z',5.35,-3.35,6.7,3,.3,[[3.3,1.7,0,2.3]],'madera');
   W.B(0,3,0,11.4,.2,7.4,'madera');for(const a of[-1,1]){W.G(GEO.box,0,4,a*2.05,'nieve',{s:[12.2,.3,4.7],rx:a*.42});W.tilt(0,4,a*2.05,12.2,.3,4.7,a*.42);}W.G(GABLE,0,3.15,0,'madera');W.light(0,2.5,0,'#ffb060',1.9,9,.8);W.B(0,0,0,10.5,.035,6.5,'madera',{nc:1,tint:[.8,.76,.72]});W.crate(-.2,-2.7,1);W.crate(.2,2.75,.9);W.crate(.2,2.75,.6,.9);for(const z of[2.75,.2]){W.B(-4.1,0,z,2.1,.42,.95,'madera');W.B(-4.1,.42,z,2,.16,.86,'blanco',{nc:1,tint:[.25,.32,.25]});W.B(-4.85,.56,z,.42,.12,.6,'blanco',{nc:1,tint:[.85,.85,.8]});}W.shelf(4.2,-3.05);W.table(1.2,0);for(let x=-4.4;x<5;x+=1.9){W.B(x,2.8,0,.2,.2,6.7,'madera',{nc:1,tint:[.6,.5,.42]});W.B(x,2.8,0,.2,.2,6.7,'madera',{nv:1});}W.pop();
   // torre de vigilancia
   W.push(-11,3.2,0);for(const a of[-1.6,1.6])for(const b of[-1.6,1.6])W.B(a,0,b,.26,6,.26,'madera',{tint:[.6,.52,.46]});W.B(0,3,0,4,.2,4,'madera');W.B(0,3.2,1.95,4,.95,.12,'madera');W.B(-1.95,3.2,0,.12,.95,4,'madera');W.B(1.95,3.2,.75,.12,.95,2.5,'madera');W.B(-1.2,3.2,-1.95,1.6,.95,.12,'madera');W.B(0,6,0,4.8,.18,4.8,'madera');W.B(0,6.18,0,4.9,.2,4.9,'nieve',{nc:1});W.push(1.2,-5.9,3);W.stairs(0,0,0,1.4,3.2,8,.5,'madera');W.pop();W.light(0,5.5,0,'#ffd9a0',1.1,7,.7);W.pop();
   // trinchera / cobertura
   W.sandbags(-25,-3.6,3,1);W.sandbags(-25,4,3,1);W.sandbags(-14.4,-3.4,3,0);W.sandbags(-6.8,8.8,3.1,0);W.sandbags(-7.6,-8.6,3.1,1);W.sandbags(-3.3,3.6,2.5,0);W.sandbags(-15.6,8,2.4,1);
   for(const[x,z]of[[-9.4,-4.6],[-4.8,-1.7],[-17,-6.8]]){W.B(x,0,z,2.4,1.05,.7,H,o);W.B(x,0,z,2.5,.3,1,H,{...o,nc:1});W.B(x,1.05,z,2.4,.09,.7,'nieve',{nc:1});}
   rocks(W,[[-12,-13,2],[-10.4,-14.4,1.4],[-5,15.2,2.2],[-6.8,17,1.5],[-13.2,19.6,1.8],[-3.2,-19.5,1.9]]);for(const[x,z,q]of[[-12,-13,1.6],[-5,15.2,1.8]])W.G(GEO.sph,x,1.55*q/1.6,z,'nieve',{s:[q*.75,.3,q*.7]});
   for(const[x,z,h]of[[-14,-17.5,7],[-9.4,-18.6,8],[-7.6,-12.2,6],[-2.2,-14.6,7.5],[-9.6,12.8,7],[-11.4,16.2,8],[-2.6,19.4,7],[-8.6,20.6,6.4],[-29.4,20.4,8],[-29.4,-21,7],[-12.8,11.2,5.6]])pine(W,x,z,h);
   W.container(-1.4,-9.4,1,[.3,.4,.34],0,true);W.crate(-4.2,-6,1.1);W.crate(-20.6,19,1.1);W.crate(-14,-9.8,1.2);W.crate(-26.6,8,1.2);W.crate(-26.6,8,.9,1.2);W.barrel(-15.6,-5.4,[.3,.42,.3]);W.barrel(-20.6,-5.8,[.7,.3,.15]);W.barrel(-24.8,7,[.3,.42,.3]);
   W.lamp(-18.4,3.4,s?'#ff8a7a':'#7ab8ff',4.4,1.2);W.lamp(-6.4,-3.6,'#ffd9a0',4.4,1.1);W.pop();}
  // radar central
  W.B(0,0,0,4.4,1.1,3.2,'hormigon');W.B(0,1.1,0,1.3,2.8,1.3,'metal',{tint:[.7,.75,.8]});W.B(0,1.1,0,4.5,.08,3.3,'nieve',{nc:1});W.dish=[0,4.6,0];
  for(let i=0;i<60;i++){const a=i/60*PI*2,R=44+(i*13%24);pine(W,Math.cos(a)*R*1.12,Math.sin(a)*R*.9,8+(i%4)*2,false);}
  for(let i=0;i<16;i++){const a=i/16*PI*2,h=36+(i*7%5)*13;W.G(GEO.rock,Math.cos(a)*150,-4,Math.sin(a)*150,'nieve',{s:[40,h,34],ry:a*2,tint:[.72,.8,.92]});}
 }},
];
// orden de la rotacion: alterna siempre todos contra todos y equipos
const m=id=>M.find(q=>q.id===id);
// Batalla real: la isla se genera con su semilla al cargar (isla.js); km lo pone main.js segun lo elegido
let fotoIsla=null;
export const ISLA={id:'isla',name:'Isla Ceniza',mode:'br',desc:'Isla de 8 × 8 km · pueblos, base militar, río y carreteras',Mundo:Isla,semilla:4207,km:8,half:{x:4096,z:4096},
 // luz de media tarde: sol más bajo y cálido (sombras largas) y niebla del mismo color que el horizonte del cielo, para que no se vea una franja
 sky:{sun:[.66,.31,.5],top:[62,118,190],hor:[226,210,186],gnd:[110,112,96],sunCol:[255,214,162],cloudCol:[255,242,224],clouds:.75,cover:.45,glow:1.2},
 sunI:5,sunC:'#ffd8a6',envI:.7,luz:['#dfe8ff','#9aa07a',.75],fog:['#e2d2ba',.0011],exp:1.0,part:['polvo','#ffffff'],thumb:['#7a9a5a','#2f4a5a'],
 img(){return fotoIsla||(fotoIsla=plano(preparaIsla(this.semilla,8),640).toDataURL('image/webp',.85));}};
export const MAPS=[m('zoco'),m('puerto'),RUINAS,m('nieve'),m('ciudadela'),...NUEVOS,RUINAS_EQ,CUPULA,TERMINAL,REFINERIA,ACUEDUCTO,...SEIS,DISTRITO,RUINAS_Z,CAMPO,...ARENAS,ISLA];
export const BRM=MAPS.indexOf(ISLA);
// de zombis en adelante (zombis, campo de tiro y arenas del duelo) no entran en la rotacion
export const ZOM=MAPS.indexOf(RUINAS_Z),TIRO=ZOM+1,ARENA=ZOM+2;
