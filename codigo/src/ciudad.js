import {andamios} from './parkour.js';
// Ciudad en Ruinas: el mapa grande (104 x 104 m). Dos mitades giradas 180 grados con una estacion de metro debajo.
// Cada mitad tiene dos barrios: A (oficinas, tienda, bloque y solar derruido) y B (iglesia, casa, bloque y aparcamiento).
import {THREE} from './util.js';
import {GEO,hex} from './world.js';
import {colocar} from './zombis.js';
import {GEO_Q,NOMBRES,COLORES,edificio} from './edificios-q.js';
const PI=Math.PI,NEGRO=[.05,.06,.08],H='hormigon',LA='ladrillo';
const HP=3.4,T=.4; // alto de planta y grosor de muro

// huecos de un muro: puertas en los centros dados y ventanas en el resto
function vanos(W,L,puertas=[],prob=.85){
  const o=puertas.map(c=>[c,1.8,0,2.4]);
  for(let c=1.8;c<L-1.3;c+=2.7)if(puertas.every(p=>Math.abs(p-c)>2.2)&&W.rnd()<prob)o.push([c,1.5,1,1.35]);
  return o;}
// muro roto: trozos de altura irregular
function roto(W,ax,x,z,len,y,mat,o,a=.6,b=2.6,hueco=0){
  const n=Math.round(len/1.1),p=len/n;let h=a+W.rnd()*(b-a);
  for(let i=0;i<n;i++){h=Math.min(b,Math.max(a,h+(W.rnd()-.5)*1.5));if(W.rnd()<hueco)continue;const c=p*(i+.5);
    ax==='x'?W.B(x+c,y,z,p,h,T,mat,o):W.B(x,y,z+c,T,h,p,mat,o);}}
// forjado a la altura HP con una escalera pegada al muro sur que sube hacia +x
function planta(W,w,d,mat,tint){
  const w2=w/2,d2=d/2,st=1.6,n=8,run=.5,ld=1.4,zs=d2-T-st,x0=-w2+T+ld,xt=x0+n*run+.1,rest=w2-T-xt,F=[.78,.76,.74],R=[.4,.38,.36];
  W.B(0,HP-.24,-st/2,w-2*T,.24,d-2*T-st,H,{tint:F,seg:1.6});W.B(w2-T-rest/2,HP-.24,d2-T-st/2,rest,.24,st,H,{tint:F});
  W.stairs(x0,d2-T-st/2,0,st,HP,n,run,H,0,{tint:[.9,.88,.86]});
  for(let i=1;i<n;i++){const h=HP*(i+1)/n,x=x0+run*(i+.5);W.B(x,h,zs+.04,run,.9,.07,mat,{nv:1});W.B(x,h,zs+.04,.06,.88,.06,'metal',{nc:1,tint:R});}
  {const l=Math.hypot(n*run,HP*(n-1)/n)*.9;W.G(GEO.box,x0+run*(n/2+.5),HP*(n+2)/n/2+.88,zs+.04,'metal',{s:[l,.07,.08],rz:Math.atan2(HP*(n-1)/n,(n-1)*run),tint:R});}W.light(x0+1.6,2.5,d2-T-st/2,'#ffcf9c',1.3,6,.0);
  const L=xt+w2-T,m=(-w2+T+xt)/2;W.B(m,HP,zs-.03,L,.95,.07,mat,{nv:1});for(let i=0;i<=5;i++)W.B(-w2+T+.05+i*(L-.1)/5,HP,zs-.03,.07,.95,.07,'metal',{nc:1,tint:R});for(const y of[.45,.9])W.B(m,HP+y,zs-.03,L,.06,.06,'metal',{nc:1,tint:R});}
// bloque en ruinas de dos plantas mas azotea. p0: puertas de abajo; p1: huecos a pie de suelo en la primera
// por fuera de un bloque (Quaternius): aparatos de aire bajo algunas ventanas y bajantes en dos esquinas
function fachada(W,w,d,y,V,f,le){
  if(!GEO_Q.AC_Unit)return;const w2=w/2,d2=d/2;const[X0,Z0]=W.tp(0,0);let sem=(Math.abs(X0*131+Z0*71+y*17)|0)%2147483646+1;const R=()=>(sem=sem*16807%2147483647)/2147483647;
  const L={n:[-w2,-d2-.27,PI,'x'],s:[-w2,d2+.27,0,'x'],w:[-w2-.27,-d2+T,-PI/2,'z'],e:[w2+.27,-d2+T,PI/2,'z']};
  for(const k in L){const[a,b,ry,ax]=L[k];for(const q of V[k]){if(q[2]<.5||R()>(f?.3:.2))continue;const c=q[0],n=R()<.75?'AC_Unit':'AC_Unitx4';
    // nada encima del letrero de la tienda
    if(le&&k==='n'&&Math.abs(c-le[0])<GEO_Q[le[1]].dims[0]*(le[2]||.6)/2+1)continue;
    const[x,z]=ax==='x'?[a+c,b]:[a,b+c],yy=y+(n==='AC_Unit'?.38:-.25),[aw,ah,ad]=GEO_Q[n].dims;edificio(W,n,x,z,ry,R()<.5?'light':'grey',{y:yy});
    // choque: se puede subir encima y no se atraviesa
    ax==='x'?W.B(x,yy,z,aw,ah,ad,'metal',{nv:1}):W.B(x,yy,z,ad,ah,aw,'metal',{nv:1});}}
  if(!f)for(const[x,z]of[[w2+.08,d2+.08],[-w2-.08,-d2-.08]]){W.G(GEO.cyl,x,HP,z,'metal',{s:[.07,2*HP,.07],tint:[.42,.43,.45]});for(const h of[1.2,3.6,6])W.B(x,h,z,.18,.06,.18,'metal',{nc:1,tint:[.3,.3,.32]});}}
// letrero de tienda sobre una puerta de la fachada n: [centro, pieza, escala]
function letrero(W,w,d,[c,n,k=.6]){if(GEO_Q[n])edificio(W,n,-w/2+c,-d/2-.1,PI,'signs',{y:2.5,s:k});}
function bloque(W,w,d,o){if(o.letrero)letrero(W,w,d,o.letrero);
  const w2=w/2,d2=d/2,m=o.mat,q={tint:o.tint,frame:H,ftint:[.7,.68,.64],seg:1.4};
  for(let f=0;f<2;f++){const y=f*HP,P=f?o.p1:o.p0;
    const V={n:vanos(W,w,P.n),s:vanos(W,w,P.s),w:vanos(W,d-2*T,P.w),e:vanos(W,d-2*T,P.e)};
    W.wall('x',-w2,-d2+T/2,w,HP,T,V.n,m,y,q);W.wall('x',-w2,d2-T/2,w,HP,T,V.s,m,y,q);
    W.wall('z',-w2+T/2,-d2+T,d-2*T,HP,T,V.w,m,y,q);W.wall('z',w2-T/2,-d2+T,d-2*T,HP,T,V.e,m,y,q);
    fachada(W,w,d,y,V,f,GEO_Q[o.letrero?.[1]]&&o.letrero);
    for(const s of[-1,1]){W.B(0,y+HP-.2,s*(d2-T/2+.03),w+.12,.22,T+.06,H,{nc:1,tint:[.62,.6,.57],seg:3});W.B(s*(w2-T/2+.03),y+HP-.2,0,T+.06,.22,d-2*T,H,{nc:1,tint:[.62,.6,.57],seg:3});} // cornisa: solo el borde, para no tapar el hueco de la escalera
    
    W.push(0,0,f*2,y);planta(W,w,d,m);W.pop();
    W.light(0,y+2.7,0,f?'#ffd9a8':'#ffb870',2.8,13,.5);W.B(0,y+3.09,0,1.1,.09,.22,'luz',{nc:1,tint:[1.6,1.1,.6]});}
  // suelo, tabique y muebles, solo donde no estorban
  W.B(0,0,0,w-2*T,.03,d-2*T,o.suelo||'madera',{nc:1,tint:[.72,.68,.64]});W.B(0,HP,0,w-2*T-.1,.012,1.8,'blanco',{nc:1,tint:[.2,.07,.06]});
  if(w>16){W.light(5.6,2.6,-1,'#ffcf9c',1.9,9,.4);W.wall('z',2.2,-d2+T,d-2*T,HP-.24,.2,[[3.2,1.7,0,2.4],[9.4,1.7,0,2.4]],'adobe',0,{tint:[.9,.92,.92],frame:'madera',ftint:[.5,.42,.36]});}
  for(let f=0;f<2;f++){W.push(0,0,0,f*HP);let n=0;for(const[x,z]of[[-w2+3,-1],[w2-3,.6],[-1.2,-2.2],[w2-3.4,-d2+3],[-w2+3,-d2+3],[4.4,2.6]])if(n<3&&W.clear(x,z,2.8,2.4)){W.table(x,z);n++;}
    n=0;for(let x=-w2+1.6;x<w2-1.4&&n<3;x+=.7)if(W.clear(x,-d2+T+.26,1.9,.5)&&!f){W.shelf(x,-d2+T+.26);n++;x+=2;}W.pop();}
  // azotea derruida
  const k={tint:o.tint};roto(W,'x',-w2,-d2+T/2,w,2*HP,m,k,.5,2.4);roto(W,'x',-w2,d2-T/2,w,2*HP,m,k,.5,2.2);roto(W,'z',-w2+T/2,-d2+T,d-2*T,2*HP,m,k,.5,2.4);roto(W,'z',w2-T/2,-d2+T,d-2*T,2*HP,m,k,.5,2.4);
  for(const[x,z]of[[w2-2.2,1.2],[-w2+2.4,-1.4]])if(W.clear(x,z,1.4,1.4))W.crate(x,z,1.05);
  W.push(0,0,0,HP);for(const[x,z]of[[-w2+2,-d2+2],[2,1]])if(W.clear(x,z,1.4,1.4))W.crate(x,z,1.05);W.pop();
  W.push(0,0,0,2*HP);W.B(1.4,0,.6,2.2,1.3,1.4,'metal',{tint:[.7,.72,.72]});W.B(-w2+2.6,0,1.2,1.2,1,1.2,H);W.pop();}
const CAB=new THREE.CylinderGeometry(.44,.707,1,4).rotateY(PI/4).toNonIndexed();CAB.computeVertexNormals();
function coche(W,x,z,r,c){W.push(x,z,r);const v={tint:c.map(q=>Math.min(2.4,q*2.3))},g={nc:1,tint:NEGRO};
  W.B(0,.32,0,4.3,.62,1.8,'metal',v);W.B(0,0,0,4.1,.34,1.6,'metal',{nv:1});W.G(CAB,-.25,1.19,0,'blanco',{s:[2.7,.5,1.66],tint:[.09,.11,.14]});W.B(-.25,1.42,0,1.62,.07,1.12,'metal',v);W.B(-.25,.94,0,2.1,.54,1.45,'metal',{nv:1});for(const b of[-.62,.62])W.B(-.25,.94,b,.1,.5,.14,'metal',{...v,nc:1});W.B(0,.3,0,4.42,.16,1.86,'metal',{nc:1,tint:[.35,.35,.36]});
  for(const a of[-1.35,1.35])for(const b of[-.8,.8])W.G(GEO.cyl,a,.33,b,'blanco',{s:[.33,.24,.33],rx:PI/2,tint:[.06,.06,.06]});
  for(const b of[-.6,.6]){W.B(2.16,.6,b,.04,.14,.34,'blanco',{nc:1,tint:[.8,.78,.7]});W.B(-2.16,.6,b,.04,.12,.3,'blanco',{nc:1,tint:[.45,.05,.04]});}W.pop();}
function bus(W,x,z,r,c){W.push(x,z,r);W.B(0,.35,0,10,2.55,2.6,'metal',{tint:c.map(q=>q*1.7)});W.B(0,0,0,9.8,.4,2.4,'metal',{nv:1});
  for(let i=-3.9;i<4;i+=1.56)W.B(i,1.5,0,1.3,.95,2.64,'blanco',{nc:1,tint:NEGRO});W.B(0,1.45,0,10.05,1.05,2.2,'blanco',{nc:1,tint:NEGRO});W.B(0,1.2,0,10.04,.14,2.65,'blanco',{nc:1,tint:[.75,.72,.62]});
  for(const a of[-3.3,3.2])for(const b of[-1.2,1.2])W.G(GEO.cyl,a,.48,b,'blanco',{s:[.48,.3,.48],rx:PI/2,tint:[.06,.06,.06]});W.pop();}
function escombro(W,L,tint=[.8,.77,.72]){for(const[x,z,s]of L){W.G(GEO.rock,x,s*.3,z,H,{s:[s,s*.75,s],ry:x*3+z,tint});W.roca(x,z,s,s*.3,s*.75);
  for(let i=0;i<4;i++){const a=i*1.7+x,k=s*(.95+W.rnd()*.4);W.G(GEO.box,x+Math.cos(a)*k,.12,z+Math.sin(a)*k,i%2?LA:H,{s:[.5+W.rnd()*.5,.2,.35+W.rnd()*.3],ry:a*2,rz:.2,tint});}}}
function barrera(W,x,z,r){W.push(x,z,r);W.B(0,0,0,2.4,1.05,.4,H,{tint:[1.05,1.02,.96]});W.B(0,0,0,2.42,.32,.72,H,{nc:1,tint:[1,.97,.9]});for(const a of[-.8,0,.8])W.B(a,.62,0,.4,.2,.42,'blanco',{nc:1,tint:[.62,.14,.08]});W.pop();}
function arbolSeco(W,x,z,h=5){const t=[.42,.36,.32];W.G(GEO.cyl,x,h/2,z,'madera',{s:[.17,h,.17],tint:t});W.B(x,0,z,.42,h,.42,'madera',{nv:1});
  for(let i=0;i<7;i++){const a=i*2.4,l=1.3+(i%3)*.5,y=h*(.55+i*.06),k=.75;W.G(GEO.cyl,x+Math.cos(a)*l*.36,y+l*.32,z-Math.sin(a)*l*.36,'madera',{s:[.055,l,.055],ry:a,rz:-k,tint:t});}}
function bidonFuego(W,x,z){{const[X,Z]=W.tp(x,z);(W.fuegos||(W.fuegos=[])).push([X,.95+W.T[W.T.length-1].y,Z]);}W.barrel(x,z,[.45,.24,.16],0,true);W.G(GEO.sph,x,1.02,z,'luz',{s:[.23,.2,.23],tint:[3,1.2,.3]});W.light(x,1.7,z,'#ff8a3a',2,9,1.2);}
// boca de metro: hueco de 4.2 x 2.6 m; la escalera sube hacia dir (0:+x, 2:-x) y llega a la calle en x
function boca(W,x,z,dir){const s=dir?-1:1,c=x-s*2.1,P={tint:[.9,.88,.84]};
  W.stairs(x-s*5.5,z,dir,2.6,4.6,11,.5,'piedra',-4.6,{tint:[.95,.93,.9]});
  for(const b of[-1.42,1.42]){W.B(c,0,z+b,4.4,1,.24,'piedra',P);W.B(c,1,z+b,4.5,.08,.34,'metal',{nc:1,tint:[.2,.36,.3]});}
  W.B(x-s*4.32,0,z,.24,1,3.08,'piedra',P);W.B(x-s*4.32,1,z,.34,.08,3.18,'metal',{nc:1,tint:[.2,.36,.3]});
  for(const b of[-1.42,1.42])W.B(x-s*.05,0,z+b,.2,3,.2,'metal',{tint:[.2,.36,.3]});W.B(x-s*.05,2.7,z,.16,.5,3,'metal',{tint:[.14,.26,.5]});W.B(x-s*.05,2.8,z,.2,.3,1.6,'luz',{nc:1,tint:[.7,1.1,2]});W.light(x+s*.8,2.6,z,'#8fb8ff',1.1,8,.6);
  W.light(x-s*4.6,-1.6,z,'#ffe2b8',1.4,8,0);}
// sala de La Forja, excavada junto al anden norte (solo en zombis)
function forja(W){const O=[.62,.6,.66],VI=[.62,.45,1],N=[.3,.29,.36];W.push(-1,-10,0,-4.6);
  W.B(0,-1,.25,12.5,1,6.5,'piedra',{tint:[.8,.78,.86]});W.B(0,3.7,-.0,12.5,.3,6,H,{techo:1,tint:[.6,.58,.66]});W.B(0,-1,-3.25,13,5,.5,LA,{tint:O});for(const s of[-1,1])W.B(s*6.25,-1,0,.5,5,6,LA,{tint:O});
  for(const x of[-3.9,2.9]){W.B(x,2.9,3.25,3,1.1,.5,LA,{tint:[1.1,1.06,1]});W.B(x,2.82,3.25,3.1,.12,.6,'laton',{nc:1});for(const s of[-1,1])W.B(x+s*1.5,0,3.25,.12,2.9,.6,'laton',{nc:1});}
  // la maquina
  W.B(0,0,-2.35,3.3,2.6,1.2,'metal',{tint:N});W.B(0,.02,-2.33,3.5,.22,1.32,'laton',{nc:1});W.B(0,2.6,-2.35,3.5,.14,1.32,'laton',{nc:1});W.B(0,.98,-1.76,1.9,1.1,.06,'blanco',{nc:1,tint:NEGRO});for(const y of[.9,2.08])W.B(0,y,-1.72,2.1,.08,.1,'laton',{nc:1});for(const s of[-1,1]){W.B(s*1.0,.9,-1.72,.08,1.26,.1,'laton',{nc:1});W.B(s*.8,1.02,-1.73,.05,1,.04,'luz',{nc:1,tint:VI});}
  W.B(0,0,-1.35,1.5,.82,.7,'metal',{tint:[.42,.42,.5]});W.B(0,.82,-1.35,1.75,.1,.8,'laton',{});
  for(const s of[-1,1]){W.G(new THREE.CylinderGeometry(.3,.3,3.7,16),s*2.15,1.85,-2.5,'laton');W.B(s*2.15,0,-2.5,.6,3.7,.6,'metal',{nv:1});for(const y of[.5,1.5,2.5])W.G(new THREE.CylinderGeometry(.36,.36,.1,16),s*2.15,y,-2.5,'metal',{tint:N});W.G(new THREE.CylinderGeometry(.16,.16,1.1,12),s*.9,3.2,-2.4,'laton');
    W.B(s*3.9,0,-2.6,1.7,.85,.75,'madera');W.B(s*3.9,.85,-2.6,.7,.3,.34,'metal',{nc:1,tint:N});W.B(s*5.96,.9,0,.06,.12,4.6,'luz',{nc:1,tint:VI});W.B(s*5.96,2.6,0,.06,.12,4.6,'luz',{nc:1,tint:VI});W.light(s*4.4,2.3,.4,'#a07cff',1.7,8,.5);}
  W.G(new THREE.CylinderGeometry(1.9,1.9,.03,40),0,.015,.6,'laton');W.G(new THREE.CylinderGeometry(1.7,1.7,.04,40),0,.02,.6,'piedra',{tint:[.45,.42,.6]});
  W.light(0,2.7,-.6,'#c9a8ff',2.2,9,0);W.light(0,1.5,-1.2,'#8f6bff',1.6,5,.9);W.pop();}
function metro(W){if(W.def.mode==='zom')forja(W);
  // suelo de la calle con los huecos de las cuatro bocas
  const h=W.half.x+1,g=(x0,x1,z0,z1,t)=>W.B((x0+x1)/2,-.6,(z0+z1)/2,x1-x0,.6,z1-z0,'asfalto',{seg:1.4,techo:t,tint:[1.75,1.68,1.6]});
  g(-h,h,-h,-7,0);g(-h,h,7,h,0);for(const[a,b]of[[-7,-5.9],[-3.3,3.3],[5.9,7]])g(-h,h,a,b,1);
  for(const[a,b,c]of[[-5.9,-3.3,[-29,-24.8,12,16.2]],[3.3,5.9,[-16.2,-12,24.8,29]]]){g(-h,c[0],a,b,1);g(c[1],c[2],a,b,1);g(c[3],h,a,b,1);}
  const Y=-4.6,A=[1.15,1.13,1.06];
  for(const s of[-1,1]){W.B(0,-5.6,s*4.35,68,1,4.3,'piedra',{tint:[.95,.93,.9]});W.B(0,Y,s*2.36,68,.012,.26,'blanco',{nc:1,tint:[.75,.6,.12]});// en zombis, la pared norte tiene dos entradas a la sala de La Forja
    for(const[a,b]of W.def.mode==='zom'&&s<0?[[-34.5,-6.4],[-3.4,.4],[3.4,34.5]]:[[-34.5,34.5]]){W.B((a+b)/2,-5.6,s*6.75,b-a,5,.5,LA,{tint:[1.1,1.06,1]});W.B((a+b)/2,Y+1.1,s*6.48,b-a-(b-a>60?1:0),.9,.05,'blanco',{nc:1,tint:[.13,.27,.3]});}
    
    W.B(s*34.25,-5.6,0,.5,5,14,H);for(let x=-30;x<=30;x+=6){W.B(x,Y,s*2.95,.55,4,.55,'piedra',{tint:A});W.B(x,Y,s*2.95,.68,.3,.68,'piedra',{nc:1,tint:[.6,.6,.6]});}
    for(let x=-27;x<=27;x+=9){W.B(x,-.78,s*3.6,1.8,.08,.24,'luz',{nc:1,tint:[1.5,1.4,1.15]});W.light(x,-1.1,s*3.6,'#ffeccc',1.7,11,0);}
    for(const x of[-9,1.5,20]){W.B(x*s,Y,s*6.1,2,.45,.5,'madera');W.B(x*s,Y+.45,s*6.35,2,.5,.08,'madera',{nc:1});}
    for(const r of[-.72,.72])W.B(0,-5.1,r+s*.0,68,.1,.09,'metal',{nc:1});
    W.push(0,0,0,Y);W.crate(s*8,s*5.2,1.1);W.crate(s*-20.5,s*4.4,1.15);W.crate(s*31.8,s*4.6,1.15);W.barrel(s*-6,s*5.6,[.3,.4,.45]);W.pop();
    W.push(s*31,0,0,-5.1);escombro(W,[[0,0,1.5],[1.8,.9,1.1]]);W.pop();}
  W.B(0,-5.6,0,68,.5,4.4,H,{tint:[.55,.53,.5]});for(let x=-33;x<34;x+=1.1)W.B(x,-5.1,0,.26,.05,2.2,'madera',{nc:1,tint:[.4,.34,.3]});
  // vagon parado con las puertas abiertas
  W.push(0,0,0,Y);const c={tint:[1.5,1.45,1.3]};W.B(0,-.5,0,15,.5,2.7,'metal',{tint:[.3,.3,.32]});
  for(const s of[-1,1]){W.wall('x',-7.5,s*1.29,15,2.4,.12,[[2.3,1.5,0,2.1],[7.5,1.5,0,2.1],[12.7,1.5,0,2.1],[4.9,2,1,.9],[10.1,2,1,.9]],'metal',0,c);W.wall('z',s*7.44,-1.23,2.46,2.4,.12,[[1.23,1.1,0,2.1]],'metal',0,c);W.B(0,.55,s*1.36,15,.16,.03,'blanco',{nc:1,tint:[.5,.12,.08]});}
  W.B(0,2.4,0,15.1,.14,2.8,'metal',{...c,techo:1});for(const x of[-2.6,2.6])for(const s of[-1,1])W.B(x,0,s*1,2,.45,.42,'blanco',{tint:[.12,.24,.36]});for(const x of[-4,4]){W.B(x,2.3,0,2.4,.06,.2,'luz',{nc:1,tint:[1.2,1.4,1.7]});W.light(x,2,0,'#cfe2ff',1.1,6,0);}W.pop();
  for(const s of[0,1]){W.push(0,0,s*2);boca(W,-29,-4.6,2);boca(W,-12,4.6,0);W.pop();}}
function iglesia(W){ // nave de 24 x 12 a lo largo de x, entrada al oeste, sin techo en el centro
  const P='piedra',o={tint:[1.02,.98,.9],seg:1.5,frame:H,ftint:[.75,.72,.66]},v=[];for(let c=11;c<23;c+=3)v.push([c,1.2,2.6,2.8]);
  W.wall('x',-12,-5.75,24,6.6,.5,[...v.filter(q=>Math.abs(q[0]-15.5)>1.8),[15.5,1.8,0,2.5],[2.5,1.2,4.4,1.3]],P,0,o);W.wall('x',-12,5.75,24,6.6,.5,[...v.filter(q=>Math.abs(q[0]-18.5)>1.8),[18.5,1.8,0,2.5],[6.2,2.6,0,2.6],[2.5,1.2,4.4,1.3]],P,0,o);
  W.wall('z',-11.75,-5.5,11,8,.5,[[5.5,2.6,0,2.9],[2,1.3,4.3,1.3],[9,1.3,4.3,1.3]],P,0,o);W.wall('z',11.75,-5.5,11,8,.5,[[5.5,2.2,2.6,3.4]],P,0,o);
  roto(W,'x',-12,-5.75,24,6.6,P,{tint:o.tint},.2,1.7,.12);roto(W,'x',-12,5.75,24,6.6,P,{tint:o.tint},.2,1.7,.12);
  for(const x of[-12.3,-3,.5,9.3,12.3])for(const s of[-1,1])W.B(x,0,s*6.2,.8,5.4,.7,P,{tint:[.86,.82,.76]});
  W.B(0,0,0,23,.035,11,P,{nc:1,tint:[.7,.66,.62]});W.B(1,0,0,20,.05,1.8,'blanco',{nc:1,tint:[.28,.04,.04]});
  // coro sobre la entrada
  W.B(-9.25,3.06,0,4.5,.24,11,'madera');W.stairs(-2.95,-4.7,2,1.5,3.3,8,.5,'madera');for(const z of[-3.6,3.6])W.B(-7.3,0,z,.3,3.06,.3,'madera');
  W.B(-7.05,3.3,.75,.1,.95,9.5,'madera',{nv:1});for(let z=-3.9;z<5.5;z+=.94)W.B(-7.05,3.3,z,.08,.95,.08,'madera',{nc:1});W.B(-7.05,4.2,.75,.12,.09,9.5,'madera',{nc:1});
  // tejado que queda, vigas, bancos y altar
  W.B(8.6,7.9,0,7,.25,12.4,'madera',{tint:[.6,.5,.42]});for(const x of[-9,-4,1])W.B(x,6.2,0,.3,.34,11,'madera',{tint:[.6,.5,.42]});
  for(const x of[-1.6,.6,2.8,5])for(const s of[-1,1])if((x*10+s*3|0)%5){W.B(x,0,s*2.5,.5,.48,2.9,'madera');W.B(x-.27,0,s*2.5,.09,1,2.9,'madera');}
  W.B(9.6,0,0,3.4,.3,6,P);W.B(9.4,.3,0,1,1,2.4,P,{tint:[1.15,1.1,1]});W.B(9.4,1.3,0,1.2,.1,2.6,'laton',{nc:1});for(const s of[-1,1])bidonFuego(W,8.2,s*3.7);
  W.light(-9,2.6,0,'#ffb870',1.5,8,.5);escombro(W,[[-4.4,3,1.1]]);
  // campanario
  W.push(-9.4,-8.5,0);W.B(0,0,0,4.6,15,4.6,P,{tint:[1,.96,.88],seg:2});for(const y of[7,11.6])W.B(0,y,0,4.9,.3,4.9,P,{nc:1,tint:[.75,.72,.66]});for(const r of[0,1]){W.push(0,0,r);W.B(0,12.2,0,1.5,2.2,4.64,'blanco',{nc:1,tint:NEGRO});W.B(0,4,0,.7,1.6,4.64,'blanco',{nc:1,tint:NEGRO});W.pop();}W.G(new THREE.ConeGeometry(3.5,6,4).rotateY(PI/4),0,18,0,'tejas',{tint:[.7,.62,.58]});W.pop();}
function solar(W){ // edificio caido: muros rotos y un trozo de planta que aguanta
  const o={tint:[.8,.88,.88]};for(const s of[-1,1]){roto(W,'x',-8,s*5.8,16,0,LA,o,.7,3,.22);roto(W,'z',s*7.8,-5.4,10.8,0,LA,o,.7,3,.22);}
  W.B(4.1,2.66,-3,6.7,.24,4.8,H,{tint:[.8,.78,.75]});W.stairs(-2.75,-2.2,0,1.6,2.9,7,.5,H);for(const[x,z]of[[7,-.9],[1.2,-5],[7,-5],[1.2,-.95]])W.B(x,0,z,.4,2.66,.4,H);
  escombro(W,[[-5,2.6,1.4],[-3.4,3.6,1],[3.2,3.4,1.5],[-6,-3.6,1.1]]);W.push(0,0,0,2.9);W.sandbags(4.6,-.95,3,0,3);W.pop();bidonFuego(W,5.6,-2.6);}

export function construir(W){
  W.border(34);metro(W);if(['tdm','dom','sd','ctf','rey'].includes(W.def.mode))W.bases=[{x:-46,z:0},{x:46,z:0}];
  // suelos
  W.B(0,0,0,23,.05,27,'piedra',{nc:1,tint:[.95,.92,.86]});
  for(let x=-49;x<50;x+=3.4)if(Math.abs(x)>13)W.B(x,0,0,1.7,.02,.16,'blanco',{nc:1,tint:[.6,.58,.5]});for(let z=-49;z<50;z+=3.4)if(Math.abs(z)>15)W.B(0,0,z,.16,.02,1.7,'blanco',{nc:1,tint:[.6,.58,.5]});
  for(let r=0;r<4;r++){W.push(0,0,r);W.B(-26.8,0,-26.4,38.6,.012,38.2,H,{nc:1,seg:1.6,tint:[1,.97,.92]});W.B(-26.8,0,-7.3,38.6,.016,.22,'piedra',{nc:1,tint:[1.2,1.15,1.05]});W.B(-7.5,0,-26.4,.22,.016,38.2,'piedra',{nc:1,tint:[1.2,1.15,1.05]});W.pop();}
  // fachadas del borde
  const C=[[.72,.86,.9],[.86,.86,.86],[.86,.9,.86],[.62,.74,.8]];
  for(let s=0;s<4;s++){W.push(0,0,s);let x=-53,k=s;while(x<52.9){let w=Math.min(53-x,8+W.rnd()*5);if(53-x-w<4)w=53-x;const c=C[k&3],m=k%3?LA:H,cx=x+w/2,calle=Math.abs(cx)<6.5,h=calle?5:9.5+W.rnd()*9;
      W.B(cx,0,-51.5,w,h,3,m,{tint:c,seg:2.2});W.B(cx,3.5,-51.5,w-.03*(k%2+1),.25,3.2,H,{nc:1,tint:[.7,.68,.66],seg:4});
      for(let i=0;i*1.5<w;i++){const a=W.rnd()*1.7;if(a>.3)W.B(Math.min(x+w-.75,x+.75+i*1.5),h,-51.5,1.5,a,2.6,m,{tint:c,seg:3,nc:1});}
      if(!calle)for(let i=1.5;i<w-1;i+=2.5)for(let y=1.1;y<h-1.8;y+=3.4){if(W.rnd()<.12)continue;W.B(x+i,y,-50,1.25,1.6,.06,'blanco',{nc:1,tint:NEGRO,seg:3});W.B(x+i,y-.12,-49.94,1.5,.12,.2,H,{nc:1,seg:3});}
      x+=w;k++;}
    escombro(W,[[-3,-48.6,1.7],[.4,-48.9,2],[3.4,-48.5,1.5]]);W.pop();}
  // monumento de la plaza
  W.G(new THREE.CylinderGeometry(3.6,3.9,.5,28),0,.25,0,'piedra');W.round(0,0,3.75,.5);W.G(new THREE.CylinderGeometry(2.4,2.6,.6,24),0,.8,0,'piedra',{tint:[1.08,1.04,.96]});W.round(0,0,2.5,1.1);
  W.B(0,1.1,0,1.9,3.4,1.9,'piedra',{tint:[1.08,1.04,.96]});W.B(0,4.5,0,2.3,.3,2.3,'piedra');for(const a of[-.32,.32])W.B(a,4.8,0,.36,1.5,.44,'laton',{tint:[.5,.62,.56]});W.B(0,6.2,0,1.05,.7,.6,'laton',{tint:[.5,.62,.56]});W.G(GEO.rock,2.9,.75,1.6,'laton',{s:[.6,.45,.5],tint:[.5,.62,.56]});W.B(2.9,.5,1.6,.95,.6,.8,'piedra',{nv:1});
  for(let s=0;s<2;s++){W.push(0,0,s*2);const G=s?[.7,.86,.9]:[.8,.86,.84];
    // ===== barrio A (noroeste / sureste) =====
    W.push(-18.5,-16);bloque(W,18,13,{mat:LA,tint:G,letrero:[5,'Sign_Bakery'],p0:{n:[5,14],s:[13.5],w:[4],e:[6]},p1:{n:[],s:[9],w:[],e:[6]}});W.pop();
    W.push(-38,-14);W.house(12,10,{h:3.4,mat:H,tint:[.96,.94,.88],frame:'madera',ftint:[.5,.42,.36],floor:'madera',suelo:'madera',plinth:[.6,.58,.55],rug:[.16,.2,.26],top:'terrace',pergola:[.36,.2,.14],shut:[.24,.32,.36],f1:{s:[[9,2.4,0,2.4]],n:[[4,1.7,0,2.35],[8.5,1.4,1.05,1.1]],e:[[3,1.7,0,2.35]],w:[[4,1.4,1.05,1.1]]},f2:{}});W.crate(3,-3,1.1,3.4);W.pop();
    W.push(-37,-34);bloque(W,14,12,{mat:H,tint:[.9,.9,.92],letrero:[10,'Sign_Pharmacy',.55],p0:{n:[10],s:[10.5],w:[],e:[3.5]},p1:{n:[],s:[],w:[],e:[4]}});W.pop();
    W.push(-18,-36);solar(W);W.pop();
    // pasarela sobre la avenida: del bloque de oficinas a la terraza de enfrente
    W.B(-18.5,3.16,.25,2.2,.24,19.5,'rejilla');for(const a of[-1,1]){W.B(-18.5+a*1.06,3.4,.25,.08,.95,19.5,'metal',{nv:1});for(let z=-9.3;z<10.1;z+=1.6)W.B(-18.5+a*1.06,3.4,z,.07,.98,.07,'metal',{nc:1,tint:[.6,.36,.16]});for(const y of[3.86,4.3])W.B(-18.5+a*1.06,y,.25,.06,.07,19.5,'metal',{nc:1,tint:[.6,.36,.16]});}
    for(const z of[-6.8,7.2])for(const a of[-.9,.9])W.B(-18.5+a,0,z,.26,3.16,.26,'metal',{tint:[.5,.36,.26]});
    // ===== barrio B (noreste / suroeste) =====
    W.push(24,-34);iglesia(W);W.pop();
    W.push(17,-15);W.house(12,10,{h:3.4,mat:LA,tint:[.86,.98,.98],frame:H,ftint:[.75,.72,.68],floor:'madera',suelo:'madera',rug:[.3,.12,.1],top:'terrace',f1:{s:[[9.4,1.7,0,2.35]],n:[[3,1.7,0,2.35],[7.5,1.4,1.05,1.1]],e:[[3,1.7,0,2.35]],w:[[3,1.4,1.05,1.1]]},f2:{s:[[7.5,1.8,0,.95]]}});W.crate(-3.6,-3,1.1,3.4);W.pop();
    W.push(36.5,-15.5);bloque(W,14,12,{mat:LA,tint:[.62,.76,.84],p0:{n:[10],s:[10.5],w:[4],e:[]},p1:{n:[],s:[],w:[4],e:[]}});W.pop();
    // parque quemado entre la iglesia y las casas
    W.B(19.4,0,-24,18.8,.03,6,'arena',{nc:1,tint:[.5,.46,.38]});for(const[x,z,h]of[[11.4,-24.6,5],[18.6,-22.8,5.6],[25,-25.4,5.2],[32.4,-24,4.8]])arbolSeco(W,x,z,h);for(const x of[15,28.6]){W.B(x,.42,-23.6,2,.08,.5,'madera');W.B(x,0,-23.6,1.8,.42,.4,H);}
    // aparcamiento
    bus(W,43.6,-35,1,[.62,.42,.12]);coche(W,39.6,-43.4,0,[.3,.36,.42]);coche(W,40.2,-28.2,1,[.44,.16,.12]);coche(W,46.4,-24.6,1,[.5,.5,.48]);
    // coches y cobertura de las calles
    coche(W,-33.6,2.8,0,[.42,.14,.1]);coche(W,-41.5,-3.4,0,[.2,.28,.36]);coche(W,-22.4,2.6,0,[.55,.53,.48]);coche(W,2.6,-19.4,1,[.2,.3,.26]);coche(W,-2.8,-31.6,1,[.5,.44,.3]);coche(W,-47.2,-24.8,1,[.4,.4,.42]);bus(W,1.6,-41.2,1,[.2,.34,.42]);
    for(const[x,z,r]of[[-9.4,-1.4,1],[-8.6,-9.8,0],[4.2,-11.8,0],[-37,4.4,1],[-30.2,-7.4,0],[-3.2,-24.6,0],[8.4,-29.2,1],[-45.4,5,1]])barrera(W,x,z,r);
    W.sandbags(-7.4,-5.4,3,1);W.sandbags(5.6,8.8,3,0);W.sandbags(-43.6,-1,3,1);W.sandbags(-29.6,-25,3,0);W.sandbags(-4,-15.8,2.6,0);W.sandbags(37.2,-7.6,3,0);
    W.container(-46.8,-39.5,1,[.42,.22,.16]);W.container(8.8,-47.2,0,[.22,.32,.38],0,true);W.container(-27.4,-47.6,0,[.5,.42,.2]);
    for(const[x,z,k,y]of[[-29.8,-12.6,1.2],[-28.9,-31,1.1],[-28.6,-32.2,.9],[-9.2,-25.4,1.2],[-46.6,-13,1.2],[9.4,-19.6,1.1],[26.4,-16.8,1.2],[26.6,-15.5,.9],[-44.2,-47,1.2],[31.4,-46.6,1.2],[31.4,-46.6,.8,1.2]])W.crate(x,z,k,y||0);
    escombro(W,[[-29.4,-20.6,1.3],[-8.4,-41.4,1.6],[-46.8,-31,1.5],[25.4,-9.2,1.1],[29,-20.4,1.3],[8.8,-13.6,1.2],[-38.6,-44.6,1.4],[24.6,-46,1.5]]);
    for(const[x,z]of[[-10,9.6],[-31.2,-24.6],[46.6,-41.6],[-5,-37.2]])bidonFuego(W,x,z);
    for(const[x,z]of[[-24.4,-7.8],[-43.4,-7.6],[-6.8,-21.4],[6.9,-33.2],[8.6,-8],[27,-7.8],[-26.8,-43.6],[37,-26.4]])W.lamp(x,z,'#ffd2a0',4.6,1.3);
    arbolSeco(W,-8.6,-6.6,5.4);arbolSeco(W,-46.8,-44.6,6);W.barrel(-30.6,-8,[.3,.4,.45]);W.barrel(30.2,-22.8,[.6,.3,.16]);
    W.pop();}
  if(W.def.mode==='zom'){colocar(W);andamios(W);}
  // horizonte: dos filas de edificios de ciudad (Quaternius) alrededor y, detras, torres partidas
  const hayCiudad=horizonte(W);
  for(let i=0;i<30;i++)if(!hayCiudad||i%2){const a=i/30*PI*2+.07,R=84+(i*7%4)*17,h=20+(i*11%7)*7,x=Math.cos(a)*R,z=Math.sin(a)*R,w=11+(i%3)*4;W.G(GEO.box,x,h/2-3,z,'fachada',{s:[w,h,w],ry:a,tint:[.78,.78,.8]});W.G(GEO.box,x,h-3,z,H,{s:[w*.55,h*.3,w*.6],ry:a,rz:.12,tint:[.55,.55,.6]});}
}
// fachadas alrededor del mapa, mirando hacia dentro: una fila baja cerca y otra de edificios altos mas lejos
function horizonte(W,mas=0){
  const N=NOMBRES();if(!N.length)return false;
  const bajos=N.filter(n=>/^[23]/.test(n)),altos=N.filter(n=>/^[46]/.test(n));
  let h=77;const r=()=>(h=(h*16807)%2147483647)/2147483647;
  for(const[D,s,lista]of[[66+mas,1.55,bajos.concat(altos)],[92+mas,2.2,altos.concat(['3Story_Balcony','3Story_Small'])]])
    for(let lado=0;lado<4;lado++){let t=-D-8;
      while(t<D+8){const nom=lista[r()*lista.length|0],w=GEO_Q[nom].dims[0]*s,u=t+w/2;
        const[x,z,ry]=lado===0?[u,-D,0]:lado===1?[D,u,-PI/2]:lado===2?[-u,D,PI]:[-D,-u,PI/2];
        edificio(W,nom,x,z,ry,COLORES[r()*COLORES.length|0],{s,tint:[.92,.9,.88],mat:'lejos'});t+=w+.4+r()*1.6;}}
  return true;}
const base={name:'Ciudad en Ruinas',half:{x:52,z:52},seed:77,amb:.36,build:construir,
  sky:{sun:[-.55,.5,.5],top:[74,96,128],hor:[226,196,160],gnd:[92,86,80],sunCol:[255,214,160],cloudCol:[222,206,192],clouds:.9,cover:.44,glow:1.1},
  sunI:3.4,sunC:'#ffd9a8',envI:.62,luz:['#e6e4ea','#a08c78',2],fog:['#c8b196',.0072],exp:1.05,part:['polvo','#ffe2c0'],thumb:['#c99a6c','#4a4d57']};
export const RUINAS={...base,id:'ruinas',mode:'ffa',gente:14,tope:20,desc:'Ciudad grande · metro, iglesia y azoteas'};
export const RUINAS_EQ={...base,id:'ruinas2',mode:'tdm',gente:16,tope:60,desc:'Ciudad grande · batalla de ocho contra ocho'};
// de noche y con niebla, para el modo zombis (va fuera de la rotacion normal)
export const RUINAS_Z={...base,id:'ruinasz',mode:'zom',gente:1,desc:'Ciudad de noche · aguanta las rondas que puedas',amb:.42,
  sky:{sun:[.5,.55,-.45],top:[18,24,52],hor:[88,88,126],gnd:[30,30,40],sunCol:[190,205,255],cloudCol:[70,74,104],clouds:.9,cover:.5,glow:.7},
  sunI:2.3,sunC:'#b4c6ff',envI:1.15,luz:['#aebcf0','#7d7468',1.5],lamp:1.2,fog:['#3a3d5c',.0095],exp:1.24,part:['polvo','#9fb0ff'],thumb:['#4b4f86','#12131f']};
// piezas que tambien usa el Distrito Quemado (distrito.js)
export {bloque,solar,coche,bus,barrera,escombro,bidonFuego,arbolSeco,iglesia,horizonte,roto,HP,NEGRO};
