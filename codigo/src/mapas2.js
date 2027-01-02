// Tres mapas propios: El Faro (pequeño, dando vueltas a una torre), El Acuario (interior de dos plantas) y La Estacion (pasillos, anden y tren)
import {THREE} from './util.js';
import {anilloCiudad} from './edificios-q.js';
import {GEO,hex} from './world.js';
const PI=Math.PI,H='hormigon',N=[.05,.06,.08];
const cil=(r0,r1,h,n=28)=>new THREE.CylinderGeometry(r0,r1,h,n);
// barandilla: choque de 95 cm y barras a la vista
function baranda(W,ax,x,z,len,y=0,tint=[.3,.33,.38]){if(len<.2)return;const X=ax==='x',B=(a,yy,l,h,o)=>X?W.B(x+a,y+yy,z,l,h,.07,'metal',o):W.B(x,y+yy,z+a,.07,h,l,'metal',o);
  B(len/2,0,len,.95,{nv:1});for(const yy of[.45,.88])B(len/2,yy,len,.07,{nc:1,tint});const n=Math.max(1,Math.round(len/1.3));for(let i=0;i<=n;i++)B(.04+i*(len-.08)/n,0,.07,.93,{nc:1,tint});}
function banco(W,x,z,r,tint=[.62,.46,.32]){W.push(x,z,r);W.B(0,.4,0,2.2,.1,.55,'madera',{tint});W.B(0,.5,-.24,2.2,.45,.08,'madera',{tint});W.B(0,0,0,2,.4,.45,'metal',{tint:[.25,.27,.3]});W.pop();}
function maceta(W,x,z){W.B(x,0,z,1.3,.75,1.3,H,{tint:[1.05,1.05,1.05]});for(let i=0;i<9;i++)W.G(GEO.cone,x+Math.cos(i*2.4)*.32,1.2+(i%3)*.16,z+Math.sin(i*2.4)*.32,'blanco',{s:[.16,1.1,.16],rx:Math.cos(i)*.35,rz:Math.sin(i*2)*.35,tint:i%2?[.12,.3,.12]:[.2,.42,.16]});}
const farola=(W,x,y,z,c='#ffe0b0',i=1.3,r=11)=>{W.light(x,y-.25,z,c,i,r,.5);W.B(x,y-.1,z,1.7,.1,.3,'luz',{nc:1,tint:hex(c)});};

// ---------- EL FARO ----------
// barca de pesca: casco de tracas en V, regala, cabina con cristales, mastil con cabos, defensas, redes, cajas y motor
const POPA=-2.9,PROA=3.3;
const contorno=(()=>{const P=[[POPA,-.9],[1.4,-1]],q=(a,c,b)=>{for(let i=1;i<=6;i++){const t=i/6,u=1-t;P.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]]);}};q([1.4,-1],[2.6,-.7],[PROA,0]);q([PROA,0],[2.6,.7],[1.4,1]);P.push([POPA,.9]);return P;})();
function forma(kz,kx=1){const f=([x,y])=>[(x-.2)*kx+.2,y*kz],s=new THREE.Shape(contorno.map(v=>new THREE.Vector2(...f(v))));return s;}
function capa(W,kz,kx,y,h,mat,tint,hueco){const s=forma(kz,kx);if(hueco)s.holes.push(new THREE.Path(contorno.map(([x,z])=>new THREE.Vector2((x-.2)*kx*hueco+.2,z*kz*hueco)).reverse()));const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:6});g.rotateX(-PI/2);W.G(g,0,y,0,mat,{tint});}
const vara=(W,a,b,r=.025,mat='metal',tint=[.2,.2,.22])=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L=Math.hypot(...d);W.G(GEO.box,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,mat,{s:[L,r,r],ry:-Math.atan2(d[2],d[0]),rz:Math.atan2(d[1],Math.hypot(d[0],d[2])),tint});};
function barca(W,x,z,r,c){W.push(x,z,r);
  // casco: cinco tracas de la quilla a la borda, cada una algo mas ancha (forma de V) y de un tono un poco distinto
  [[.5,.84,.45,.2],[.66,.89,.65,.2],[.8,.93,.85,.2],[.9,.97,1.05,.2],[.97,1,1.25,.16]].forEach(([k,kx,y,h],i)=>capa(W,k,kx,y,h,'madera',c.map(v=>v*(i%2?.9:1.05))));
  W.G(GEO.box,.2,.4,0,'madera',{s:[5.6,.14,.16],tint:[.3,.22,.16]});
  // franja blanca, cubierta de tablas y regala hueca alrededor
  capa(W,.985,1,1.41,.07,'blanco',[.94,.92,.86]);capa(W,.93,.96,1.42,.08,'madera',[.86,.72,.52]);capa(W,1.02,1.01,1.48,.14,'madera',[.34,.25,.18],.9);
  W.B(-.6,.45,0,4.6,1.06,1.9,'madera',{nv:1});W.B(2.2,.45,0,1.2,1.06,1.1,'madera',{nv:1});
  // matricula a los dos lados de la proa
  for(const k of[-1,1])W.B(1.3,1.12,k*.905,1.1,.2,.02,'blanco',{nc:1,tint:[.08,.08,.1]});
  // cabina: paredes blancas, cristales oscuros con marco, puerta atras y tejadillo del color del casco
  const cx=-1.4,cy=1.5,cw=1.7,ch=1.25,cd=1.4,BL=[.9,.9,.86];W.B(cx,cy,0,cw,ch,cd,'blanco',{tint:BL});
  W.B(cx+cw/2+.01,cy+.55,0,.03,.5,1.1,'metal',{nc:1,tint:[.1,.16,.2]});W.B(cx+cw/2+.02,cy+.78,0,.04,.05,cd+.02,'blanco',{nc:1,tint:c});W.B(cx+cw/2+.02,cy+.55,0,.04,.5,.06,'blanco',{nc:1,tint:BL});
  for(const k of[-1,1]){W.B(cx+.25,cy+.58,k*(cd/2+.01),.8,.42,.03,'metal',{nc:1,tint:[.1,.16,.2]});W.B(cx+.25,cy+.55,k*(cd/2+.02),.9,.05,.04,'blanco',{nc:1,tint:c});
    W.G(GEO.torus,cx-.55,cy+.62,k*(cd/2+.05),'blanco',{s:[.22,.22,1.6],tint:[1.2,.42,.12]});}
  W.B(cx-cw/2-.01,cy,0,.03,1.05,.6,'madera',{nc:1,tint:[.4,.28,.2]});W.B(cx-cw/2-.02,cy+.5,.2,.05,.06,.06,'metal',{nc:1,tint:[.7,.6,.3]});
  W.B(cx,cy+ch,0,cw+.35,.09,cd+.3,'madera',{nc:1,tint:c});W.B(cx,cy+ch+.09,0,cw+.2,.04,cd+.15,'blanco',{nc:1,tint:[.8,.8,.78]});
  for(const[a,b]of[[-1,-1],[-1,1],[1,-1],[1,1]])W.G(GEO.pole,cx+a*.75,cy+ch+.3,b*.6,'metal',{s:[.35,.4,.35],tint:[.7,.72,.74]});for(const k of[-1,1])W.B(cx,cy+ch+.48,k*.6,1.55,.04,.04,'metal',{nc:1,tint:[.7,.72,.74]});
  W.G(GEO.cyl,cx+.5,cy+ch+.22,0,'metal',{s:[.12,.18,.12],tint:[.25,.25,.28]});W.G(GEO.sph,cx+.6,cy+ch+.3,0,'luz',{s:[.09,.09,.09],tint:[2,1.8,1.3]});
  W.G(GEO.pole,cx-.4,cy+ch+1.1,-.3,'metal',{s:[.3,2,.3],tint:[.75,.75,.78]});W.G(GEO.box,cx-.4,cy+ch+.35,.25,'metal',{s:[.7,.05,.12],ry:.5,tint:[.85,.85,.88]});
  // mastil con su verga, luces arriba y cabos a proa y a la cabina
  const mx=.9,top=4.7;W.G(GEO.pole,mx,(1.56+top)/2,0,'madera',{s:[1.4,top-1.56,1.4],tint:[.55,.42,.3]});W.G(GEO.box,mx,top-.9,0,'madera',{s:[.08,.08,1.9],tint:[.5,.38,.28]});
  W.G(GEO.sph,mx,top+.05,0,'luz',{s:[.08,.08,.08],tint:[2.4,2.2,1.6]});W.G(GEO.sph,mx,top-.9,-.95,'luz',{s:[.07,.07,.07],tint:[2.4,.3,.2]});W.G(GEO.sph,mx,top-.9,.95,'luz',{s:[.07,.07,.07],tint:[.3,2.2,.5]});
  vara(W,[mx,top,0],[PROA-.15,1.62,0],.018,'madera',[.75,.68,.52]);vara(W,[mx,top-.9,-.95],[cx+.8,cy+ch,-.6],.015,'madera',[.75,.68,.52]);vara(W,[mx,top-.9,.95],[cx+.8,cy+ch,.6],.015,'madera',[.75,.68,.52]);
  for(const k of[-1,1])vara(W,[mx,top-.3,0],[mx-.2,1.6,k*.95],.014,'madera',[.75,.68,.52]);
  // defensas de neumatico colgando de la borda
  for(const k of[-1,1])for(const a of[-1.9,-.4,1.1]){W.G(GEO.torus,a,1.02,k*(a>1?.98:1.02),'metal',{s:[.2,.2,2.6],tint:[.12,.12,.13]});W.G(GEO.box,a,1.38,k*1.0,'madera',{s:[.02,.3,.02],tint:[.75,.68,.52]});}
  // redes amontonadas con sus boyas naranjas, cajas de pescado y una nasa en proa
  W.G(GEO.sph,-2.35,1.55,-.15,'blanco',{s:[.55,.22,.55],tint:[.25,.42,.38]});W.G(GEO.sph,-2.2,1.66,.2,'blanco',{s:[.35,.16,.4],tint:[.3,.5,.44]});for(let i=0;i<6;i++)W.G(GEO.sph,-2.35+Math.cos(i*1.3)*.4,1.68+(i%2)*.06,-.1+Math.sin(i*1.3)*.4,'blanco',{s:[.07,.07,.07],tint:[1.3,.5,.12]});
  for(const[a,b,y,t]of[[1.75,-.42,0,[.15,.4,.75]],[1.75,.3,0,[.9,.9,.92]],[1.75,-.1,.24,[.15,.4,.75]]]){W.B(a,1.5+y,b,.6,.24,.42,'blanco',{nc:1,tint:t});W.B(a,1.5+y+.2,b,.52,.03,.34,'blanco',{nc:1,tint:[.75,.8,.85]});}
  W.B(2.5,1.5,0,.55,.42,.5,'metal',{nc:1,tint:[.35,.3,.24]});W.B(2.5,1.92,0,.58,.03,.53,'madera',{nc:1,tint:[.6,.45,.3]});
  // rollo de cabo y cornamusas en proa; ancla colgada a un lado
  W.G(GEO.torus,2.95,1.64,0,'madera',{s:[.18,.18,2.2],rx:PI/2,tint:[.8,.72,.55]});W.G(GEO.torus,2.95,1.67,0,'madera',{s:[.12,.12,2.2],rx:PI/2,tint:[.8,.72,.55]});
  for(const k of[-1,1])W.G(GEO.box,.2,1.66,k*.86,'metal',{s:[.26,.05,.05],tint:[.6,.62,.64]});
  W.G(GEO.box,2.6,1.15,.82,'metal',{s:[.05,.55,.05],tint:[.3,.3,.32]});W.G(GEO.torus,2.6,.9,.84,'metal',{s:[.18,.18,1.5],rx:0,tint:[.3,.3,.32]});
  // motor fueraborda y timon en popa
  W.B(POPA-.18,.95,0,.36,.55,.5,'metal',{nc:1,tint:[.12,.13,.15]});W.B(POPA-.18,1.45,0,.32,.26,.36,'blanco',{nc:1,tint:[.85,.85,.82]});W.B(POPA-.2,.35,0,.12,.6,.14,'metal',{nc:1,tint:[.2,.2,.22]});
  W.B(POPA-.05,.5,.5,.06,.6,.3,'madera',{nc:1,tint:[.4,.3,.22]});
  // varada en tierra: dos caballetes de madera con calzos bajo la quilla
  for(const a of[-1.7,1.3]){W.B(a,0,0,.3,.42,2.1,'madera',{tint:[.5,.4,.32]});for(const k of[-1,1]){W.G(GEO.box,a,.55,k*.62,'madera',{s:[.14,.7,.14],rx:k*.5,tint:[.46,.36,.28]});}W.B(a,.42,0,.34,.06,.5,'madera',{nc:1,tint:[.36,.28,.2]});}
  W.pop();}
const FARO={id:'faro',name:'El Faro',mode:'ffa',desc:'Isla rocosa · vueltas alrededor del faro',half:{x:21,z:21},alto:.4,seed:41,amb:.42,
 sky:{sun:[.6,.5,.45],top:[58,104,168],hor:[250,206,170],gnd:[90,110,126],sunCol:[255,222,176],cloudCol:[255,226,206],clouds:.9,cover:.5,glow:1.2},
 sunI:3.3,sunC:'#ffdcae',envI:.72,luz:['#dfeaff','#a89c90',.8],fog:['#dcc8c0',.005],exp:1,part:['polvo','#ffffff'],thumb:['#e8a07a','#2f6f86'],
 build(W){
  W.ground('roca',0,[1.12,1.08,1]);W.border();const PI2=PI*2,AZ=[.12,.4,.46],BL=[.95,.94,.9];
  W.B(0,0,0,16,.05,16,'piedra',{nc:1});W.B(0,0,0,40,.055,3.2,'piedra',{nc:1,tint:[.95,.93,.9]});W.B(0,0,0,3.2,.055,40,'piedra',{nc:1,tint:[.95,.93,.9]});
  // el mar y los acantilados
  W.G(new THREE.PlaneGeometry(600,600).rotateX(-PI/2),0,-3.2,0,'agua',{uv:[70,70]});for(let i=0;i<44;i++){const a=i/44*PI2,k=1/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),R=(22.6+(i%3)*.7)*Math.min(k,1.28);W.G(GEO.rock,Math.cos(a)*R,-1.9,Math.sin(a)*R,'roca',{s:[2.6,2.4+(i%4)*.35,2.6],ry:i});}
  for(let i=0;i<9;i++){const a=i*2.1+.4,R=60+(i%4)*26;W.G(GEO.rock,Math.cos(a)*R,-2,Math.sin(a)*R,'roca',{s:[9+(i%3)*5,6+(i%4)*4,8],ry:i,tint:[.8,.85,.95]});}
  // base del faro: sala cuadrada con cuatro puertas y terraza encima
  const o={tint:BL,frame:'madera',ftint:AZ,plinth:[.7,.7,.7]},q=5.2,h=3.3;
  for(let r=0;r<4;r++){W.push(0,0,r);W.wall('x',-q,-q+.2,2*q-.4,h,.4,[[3,1.8,0,2.4],[7.6,1.5,1,1.2]],'adobe',0,o);
    W.B(-4.1,h,-q+.2,2.2,.95,.4,'adobe',{tint:BL});if(r%2)W.B(1.1,h,-q+.2,8.2,.95,.4,'adobe',{tint:BL});else W.B(-.75,h,-q+.2,4.5,.95,.4,'adobe',{tint:BL});
    W.light(3.4,2.5,-3.4,'#ffcf96',1.1,8,.3);W.pop();}
  // esos dos huecos del pretil son la llegada de las escaleras
  for(const r of[0,2]){W.push(0,0,r);W.B(4.5,h,-q+.2,1.4,.95,.4,'adobe',{tint:BL});W.stairs(7.35,-6.25,2,1.7,h,8,.5,'piedra',0,{tint:[1.05,1.02,.96]});W.B(2.65,0,-6.25,1.42,h,1.7,'piedra',{tint:[1.05,1.02,.96]});baranda(W,'x',1.95,-7.05,1.4,h,AZ);baranda(W,'z',1.95,-7.05,1.6,h,AZ);W.pop();}
  W.B(0,h-.24,0,2*q-.8,.24,2*q-.8,'madera',{techo:1});W.B(0,0,0,2.8,h,2.8,'piedra',{tint:BL});W.B(0,.03,0,2*q-.8,.04,2*q-.8,'madera',{nc:1});W.crate(-3.7,3.6,1.1);W.crate(3.7,-3.7,1.1);W.barrel(3.9,3.9,AZ);
  // torre
  W.round(0,0,2.55,14,h);for(let i=0;i<7;i++){const r=2.6-i*.12;W.G(cil(r-.12,r,2),0,h+1+i*2,0,'blanco',{tint:i%2?AZ:BL});}for(let i=0;i<3;i++)for(let k=0;k<4;k++){W.push(0,0,k);W.B(0,h+2.6+i*4,-2.42+i*.24,.6,1,.2,'blanco',{nc:1,tint:N});W.pop();}
  W.G(cil(2.7,2.2,.4),0,h+14.2,0,'metal',{tint:[.3,.34,.38]});W.G(cil(1.2,1.2,2),0,h+15.4,0,'luz',{tint:[2.4,1.9,1]});for(let i=0;i<8;i++)W.G(GEO.box,Math.cos(i*PI/4)*1.35,h+15.4,Math.sin(i*PI/4)*1.35,'metal',{s:[.09,2,.09],tint:[.2,.2,.22]});W.G(GEO.cone,0,h+17.1,0,'metal',{s:[1.9,1.4,1.9],tint:AZ});
  {const g=new THREE.Group();g.position.y=h+15.4;const M=new THREE.MeshBasicMaterial({color:'#ffe2a0',transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false});for(const s of[-1,1]){const c=new THREE.ConeGeometry(4,46,20,1,true);c.rotateZ(s*PI/2);c.translate(s*24,0,0);g.add(new THREE.Mesh(c,M));}W.scene.add(g);W.anim.push(t=>g.rotation.y=t*.5);}
  for(let s=0;s<2;s++){W.push(0,0,s*2);const c=s?[.62,.24,.18]:AZ;
   // caseta del farero
   W.push(-13.5,-12.5,0);const w=8,d=6.4,f={tint:s?[1,.9,.78]:[.86,.94,.98],frame:'madera',ftint:[.4,.3,.24],plinth:[.7,.68,.66],shut:c};W.wall('x',-w/2,-d/2+.15,w,2.9,.3,[[5.6,1.4,1.05,1.1]],'adobe',0,{...f,out:-1});W.wall('x',-w/2,d/2-.15,w,2.9,.3,[[2.2,1.7,0,2.35],[5.9,1.4,1.05,1.1]],'adobe',0,{...f,out:1});W.wall('z',-w/2+.15,-d/2+.3,d-.6,2.9,.3,[[2.9,1.4,1.05,1.1]],'adobe',0,{...f,out:-1});W.wall('z',w/2-.15,-d/2+.3,d-.6,2.9,.3,[[1.9,1.7,0,2.35]],'adobe',0,{...f,out:1});
   W.B(0,2.9,0,w+.5,.2,d+.5,'madera',{techo:1});const R=1.5,hd=d/2+.4,an=Math.atan2(R,hd),L=Math.hypot(R,hd);for(const k of[-1,1]){W.G(GEO.box,0,3.1+R/2,k*hd/2,'tejas',{s:[w+.9,.15,L+.08],rx:k*an,tint:s?[1,.9,.85]:[.55,.75,.85]});W.tilt(0,3.1+R/2,k*hd/2,w+.9,.15,L+.08,k*an);}for(const k of[-1,1])W.B(k*(w/2-.15),3.1,0,.3,.75,d*.6,'adobe',{tint:f.tint});for(const k of[-1,1])W.B(k*(w/2-.15),3.85,0,.3,.6,d*.24,'adobe',{tint:f.tint});W.B(-w/2-.05,3.1,0,.9,2.3,.9,'ladrillo');
   W.B(0,0,0,w-.6,.03,d-.6,'madera',{nc:1});if(W.clear(-1,-1.2,2.6,2))W.table(-1,-1.2);W.shelf(-2.4,-2.65);W.crate(3,2.2,1);W.light(0,2.4,0,'#ffcf96',1.5,9,.5);W.pop();
   barca(W,-14,8.4,1,c);barca(W,-6.2,15.6,s?2:0,s?AZ:[.7,.52,.2]);
   // muretes, rocas y cosas del puerto
   for(const[x,z,a,b]of[[-9.4,-3.6,.6,4],[-11.6,2.6,3.4,.6],[4.6,-11.4,4,.6],[-4,-10.6,.6,3.2]]){W.B(x,0,z,a,1.15,b,'piedra',{tint:[1.05,1.02,.96]});W.B(x,1.15,z,a+.12,.1,b+.12,'piedra',{nc:1,tint:[.85,.84,.8]});}
   for(const[x,z,k]of[[-18.4,-3.6,1.5],[-18.8,-1.4,1],[.6,-16.6,1.6],[2.6,-18,1.1],[-18.6,18.4,1.8],[-10.4,18.8,1.1]]){W.G(GEO.rock,x,k*.35,z,'roca',{s:[k,k*.9,k],ry:x*3+z});W.roca(x,z,k,k*.35,k*.9);}
   for(const[x,z,k,y]of[[-9.2,8.4,1.2],[-9.2,9.6,.95],[-9,8.4,.9,1.2],[7.4,-16.4,1.2],[-17.8,4.4,1.1],[8.8,-9.2,1.2]])W.crate(x,z,k,y||0);for(const[x,z]of[[-8,-14.6],[-8,-13.8],[-16.8,12.8],[10.2,-9]])W.barrel(x,z,s?[.6,.3,.2]:[.3,.5,.55]);
   for(const[x,z]of[[-9.6,-8.4],[-15.4,2]])W.lamp(x,z,'#ffd9a0',4,1.1);W.pop();}
  for(let r=0;r<4;r++){W.push(0,0,r);baranda(W,'x',-20.6,-20.7,41.2,0,[.75,.74,.7]);W.pop();}
 }};

// ---------- EL ACUARIO ----------
// pez: cuerpo y cola, nadando en circulos dentro de un tanque
function peces(W,n,x,y,z,r,h,cols){const g=new THREE.SphereGeometry(1,10,8).scale(.3,.15,.08),c=new THREE.ConeGeometry(.13,.22,4).rotateZ(-PI/2).translate(-.36,0,0),L=[];for(let i=0;i<n;i++){const M=new THREE.MeshStandardMaterial({color:cols[i%cols.length],emissive:cols[i%cols.length],emissiveIntensity:.35,roughness:.5}),o=new THREE.Group();o.add(new THREE.Mesh(g,M),new THREE.Mesh(c,M));const k=.8+(i*7%5)*.22;o.scale.setScalar(k);W.scene.add(o);L.push([o,i*2.4,r*(.5+(i*3%5)*.1),y+h*((i*5%n)+.5)/n,(i%2?1:-1)*(.25+(i%4)*.07)]);}
  W.anim.push(t=>{for(const[o,a,q,yy,v]of L){const b=a+t*v;o.position.set(x+Math.cos(b)*q,yy+Math.sin(t*.7+a)*.2,z+Math.sin(b)*q);o.rotation.y=-b-(v>0?PI/2:-PI/2);}});}
function vidrio(W,g,x,y,z,op=.3,c='#4fc3e0'){const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.35,transparent:true,opacity:op,roughness:.08,metalness:.1,depthWrite:false}));m.position.set(x,y,z);W.scene.add(m);}
const ACUARIO={id:'acuario',name:'El Acuario',mode:'ffa',desc:'Interior de dos plantas · tiros de arriba abajo',half:{x:25,z:19},bots:10,seed:52,amb:.5,
 sky:{sun:[.3,.86,.34],top:[74,128,196],hor:[214,232,240],gnd:[96,120,132],sunCol:[255,246,226],cloudCol:[255,255,255],clouds:.7,cover:.42,glow:.8},
 sunI:2.7,sunC:'#fff2dc',envI:.85,luz:['#e4f2ff','#93a8b0',.95],fog:['#bcd8e2',.004],exp:1,part:['polvo','#d8f4ff'],thumb:['#3fb6d6','#123a5a'],
 build(W){
  const X=25,Z=19,ax=12,az=7.4,P=3.6,BL=[.92,.95,.96],TU=[.1,.42,.5],CO=[.95,.42,.26],AR=[.86,.78,.62],col=['#ff8a3c','#ffd34a','#ff5a6e','#e8f4ff','#7a5cff'];
  W.ground('piedra',0,[.95,1,1.04]);W.border();
  // paredes de fuera con ventanales arriba
  for(let r=0;r<4;r++){W.push(0,0,r);const l=r%2?Z:X,d=r%2?X:Z;W.B(0,0,-d+.3,2*l,8.6,.6,'blanco',{tint:BL,seg:2});W.B(0,P-.1,-d+.64,2*l-1.2,.22,.08,'blanco',{nc:1,tint:CO});W.B(0,8.4,-d+.5,2*l,.5,1,'metal',{nc:1,tint:TU});
    // peceras empotradas en las dos plantas
    for(let x=-l+4.4,i=0;x<l-3;x+=6.2,i++)for(const y of[.7,P+.9]){W.B(x,y,-d+.62,3.6,1.7,.12,'luz',{nc:1,tint:i%2?[.12,.55,.8]:[.1,.68,.72]});W.B(x,y-.14,-d+.66,3.9,.14,.3,'metal',{nc:1,tint:TU});W.B(x,y+1.7,-d+.66,3.9,.14,.3,'metal',{nc:1,tint:TU});for(let k=0;k<4;k++){W.G(GEO.sph,x-1.3+k*.85,y+.4+(k*7+i*3)%5*.22,-d+.72,'blanco',{s:[.2,.1,.03],tint:hex(col[(k+i)%5])});W.G(GEO.cone,x-1.4+k*.9,y+.22,-d+.71,'blanco',{s:[.07,.5+(k%3)*.2,.03],tint:[.08,.4,.2]});}W.light(x,y+.9,-d+1.4,'#5fd0ee',.75,6.5,0);}W.pop();}
  // galeria de arriba, en anillo
  const F={tint:[.9,.93,.96],seg:1.6,techo:1};for(const s of[-1,1]){W.B(0,P-.26,s*(az+Z-.6)/2,2*X-1.2,.26,Z-.6-az,'piedra',F);W.B(s*(ax+X-.6)/2,P-.26,0,X-.6-ax,.26,2*az,'piedra',F);}
  // tanque central, del suelo hasta arriba
  W.round(0,0,3.3,8);W.G(cil(3.5,3.6,.7),0,.35,0,'piedra',{tint:TU});W.G(cil(3.5,3.4,.4),0,8,0,'metal',{tint:TU});W.G(cil(3.4,3.4,.3),0,P-.1,0,'metal',{tint:TU});W.G(cil(1.5,2.6,1.2),0,1.2,0,'roca',{tint:[1,.9,.8]});for(let i=0;i<14;i++)W.G(GEO.cone,Math.cos(i*2.4)*(1+i%3*.6),1.6+(i%4)*.35,Math.sin(i*2.4)*(1+i%3*.6),'blanco',{s:[.18,1.4+(i%4)*.6,.18],tint:i%3?[.08,.42,.24]:hex('#ff6a5a')});
  W.G(cil(1.2,1.2,7.2,12),0,4.2,0,'luz',{tint:[.06,.3,.46]});vidrio(W,cil(3.25,3.25,7.2,40),0,4.3,0,.42);peces(W,26,0,1.5,0,3.3,6,col);for(const a of[0,1,2,3])W.light(Math.cos(a*PI/2)*4.2,3,Math.sin(a*PI/2)*4.2,'#5fd0ee',1.4,9,0);
  for(let s=0;s<2;s++){W.push(0,0,s*2);
   // puente pegado al tanque
   W.B(-4.6,P-.24,0,2.2,.24,2*az,'metal',{tint:[.75,.82,.86],techo:1});baranda(W,'z',-5.66,-az,2*az,P,TU);baranda(W,'z',-3.54,-az,2*az,P,TU);
   // cuatro escaleras del patio a la galeria
   for(const k of[-1,1]){W.stairs(-7.4,k*(az-1.05),2,1.9,P,9,.51,'piedra',0,{tint:[1,1,1]});for(let i=1;i<9;i++)W.B(-7.4-.51*(i+.5),P*(i+1)/9,k*(az-2.03),.51,.9,.07,'metal',{nv:1});const l=Math.hypot(4,P*.88);W.G(GEO.box,-7.4-2.55,P/2+1.15,k*(az-2.03),'metal',{s:[l,.08,.08],rz:-Math.atan2(P*.88,4),tint:TU});for(let i=1;i<9;i+=2)W.B(-7.4-.51*(i+.5),P*(i+1)/9,k*(az-2.03),.06,.9,.06,'metal',{nc:1,tint:TU});}
   baranda(W,'z',-ax,-az+2.05,2*az-4.1,P,TU);
   // borde norte de la galeria: sin barandilla donde llegan los puentes
   baranda(W,'x',-ax,-az,ax-5.7,P,TU);baranda(W,'x',-3.5,-az,7,P,TU);baranda(W,'x',5.7,-az,ax-5.7,P,TU);
   // planta baja: salas de los lados
   const o={tint:[.8,.88,.92],plinth:TU};W.wall('x',-ax,-az-.15,2*ax,P-.26,.3,[[4.2,2.6,0,2.6],[12,4.4,0,2.8],[19.8,2.6,0,2.6]],'blanco',0,o);W.wall('z',-ax,-Z+.6,Z-.75-az,P-.26,.3,[[5.6,2.4,0,2.6]],'blanco',0,o);W.wall('z',ax,-Z+.6,Z-.75-az,P-.26,.3,[[5.6,2.4,0,2.6]],'blanco',0,o);W.wall('z',-ax-.15,-az,2*az,P-.26,.3,[[7.4,5,0,2.8]],'blanco',0,o);
   // planta alta: tabiques con paso, para que no sea todo un pasillo
   W.wall('z',-ax,-Z+.6,7.2,3,.3,[[3.4,2.4,0,2.5]],'blanco',P,{tint:[.95,.72,.6]});W.wall('z',ax,-Z+.6,7.2,3,.3,[[3.4,2.4,0,2.5]],'blanco',P,{tint:[.7,.86,.88]});
   // columnas con medusas
   for(const[x,z,y]of[[-7,-13,0],[7,-13,0],[0,-13.4,P],[-18.4,0,0]]){W.G(cil(.9,1,.5,20),x,y+.25,z,'metal',{tint:TU});W.G(cil(.85,.85,2.2,20),x,y+1.6,z,'luz',{tint:[.28,.24,.75]});W.G(cil(.95,.9,.35,20),x,y+2.85,z,'metal',{tint:TU});W.round(x,z,.92,3,y);for(let i=0;i<6;i++)W.G(GEO.sph,x+Math.cos(i*1.05)*.83,y+.9+(i%3)*.6,z+Math.sin(i*1.05)*.83,'luz',{s:[.14,.1,.14],tint:[.9,.6,1]});W.light(x,y+1.7,z+1.5,'#a08cff',1,7,0);W.light(x,y+1.7,z-1.5,'#a08cff',1,7,0);}
   // taquilla abajo y cafeteria arriba
   W.B(-19.6,0,-9.6,5,1.1,.7,'madera',{tint:TU.map(v=>v*1.6)});W.B(-19.6,1.1,-9.6,5.2,.08,.9,'piedra',{nc:1});W.push(0,0,0,P);W.B(-18,0,-8.4,.8,1.1,5,'madera',{tint:CO});W.B(-18,1.1,-8.4,1,.08,5.2,'piedra',{nc:1});W.table(-21.6,-4);W.table(-21.4,3.6);W.crate(-15,5.6,1.1);banco(W,6.8,-11.4,0);banco(W,-6.8,-15.6,2);W.crate(9.6,-9,1.1);maceta(W,-15,-1.4);maceta(W,-20,-14.6);W.B(-16.4,0,2.6,.35,2.4,3,'blanco',{tint:CO});W.B(-16.4,2.4,2.6,.5,.1,3.15,'metal',{nc:1,tint:TU});W.B(4.4,0,-13.6,.35,2.4,3,'blanco',{tint:TU.map(v=>v*1.8)});W.B(4.4,2.4,-13.6,.5,.1,3.15,'metal',{nc:1,tint:CO});W.crate(-21.8,8.4,1.2);W.pop();
   banco(W,-9.2,0,1);banco(W,-2.4,-16.4,2);maceta(W,-9.6,3.4);maceta(W,-3,-10.2);W.crate(-15.2,-4.6,1.2);W.crate(-15.2,-3.3,.95);W.crate(9.8,-16.8,1.2);W.crate(-10.4,-9.4,1.2);W.crate(-22.6,-16.4,1.2);W.barrel(-22.8,7.6,TU);
   for(const[x,z]of[[-18.5,-13],[-18.5,-4.5],[-18.5,4.5],[-7,-10.2],[0,-15.6],[7,-10.2],[-7,-16.4],[7,-16.4],[18.5,-13]])farola(W,x,P-.26,z,'#eaf6ff',1.15,9);
   // vigas del techo de cristal
   for(let x=-22;x<0;x+=5.5)W.G(GEO.box,x,8.75,0,'metal',{s:[.16,.3,2*Z],tint:[.8,.88,.9]});W.G(GEO.box,0,8.75,-9,'metal',{s:[2*X,.2,.14],tint:[.8,.88,.9]});W.pop();}
  W.B(0,0,0,11,.03,11,'blanco',{nc:1,tint:[.16,.5,.58]});W.B(0,0,0,10,.036,10,'piedra',{nc:1,tint:AR});
  // manta raya gigante colgada sobre el patio
  {const s=new THREE.Shape();s.moveTo(0,2.2);s.quadraticCurveTo(1.6,1.2,4.6,-.4);s.quadraticCurveTo(2,-.7,.4,-2);s.lineTo(-.4,-2);s.quadraticCurveTo(-2,-.7,-4.6,-.4);s.quadraticCurveTo(-1.6,1.2,0,2.2);const g=new THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:true,bevelSize:.1,bevelThickness:.12,bevelSegments:2,steps:1});g.rotateX(-PI/2);for(const q of[-1,1]){W.G(g,q*8.6,7.1,0,'blanco',{tint:[.2,.32,.42],ry:q*PI/2,rz:.08});W.G(GEO.cyl,q*8.6-q*3.6,7.2,0,'blanco',{s:[.05,3.4,.05],rz:PI/2,tint:[.2,.32,.42]});for(const k of[-2,2])W.G(GEO.box,q*8.6,8,k,'metal',{s:[.03,1.5,.03],tint:[.3,.3,.3]});}}
 }};

// ---------- LA ESTACION ----------
// vagon de 12 m con suelo a 45 cm, puertas a los dos lados y paso al siguiente por las puntas
function vagon(W,x,z,c,punta=0){const L=12.4,w=3.3,y=.45,CR=[.86,.84,.78];W.push(x,z);W.B(0,0,0,L,y,w-.5,'metal',{tint:[.16,.17,.19]});W.B(0,y-.12,0,L,.12,w,'metal',{tint:[.3,.32,.35]});
  for(const s of[-1,1]){W.push(0,s*(w/2-.08),0,y);const D=[[2.6,1.7,0,2.15],[9.8,1.7,0,2.15],[4.95,1.6,.95,.85],[7.45,1.6,.95,.85],[.9,.9,.95,.85],[11.5,.9,.95,.85]];W.wall('x',-L/2,0,L,2.6,.14,D,'blanco',0,{tint:c});W.B(0,.62,s*.075,L,.16,.03,'blanco',{nc:1,tint:CR});for(const k of[-3.6,3.6]){for(const q of[-1,1])W.B(k+q*.9,0,0,.1,2.2,.2,'metal',{nc:1,tint:CR});W.B(k,2.15,0,1.9,.1,.2,'metal',{nc:1,tint:CR});}W.pop();}
  for(const s of[-1,1]){W.push(s*(L/2-.07),0,0,y);if(s===punta){W.B(0,0,0,.14,2.6,w-.3,'blanco',{tint:c});W.B(s*.08,1.1,0,.04,.95,w-.9,'blanco',{nc:1,tint:N});for(const k of[-1.1,1.1])W.B(s*.1,.5,k,.05,.22,.34,'luz',{nc:1,tint:[1.6,1.4,1]});}else W.wall('z',0,-w/2+.15,w-.3,2.6,.14,[[1.5,1.5,0,2.15]],'blanco',0,{tint:c});W.pop();}
  W.B(0,y+2.6,0,L,.16,w,'metal',{tint:CR.map(v=>v*.8),techo:1});W.B(0,y,0,L-.3,.02,w-.4,'madera',{nc:1,tint:[.6,.5,.42]});W.B(0,y,0,L-.3,.026,.9,'blanco',{nc:1,tint:[.16,.24,.3]});
  for(const[a,b]of[[-1.2,-1],[1.3,-1],[0,1]]){W.B(a,y,b*1.15,1,.5,.75,'madera',{tint:[.3,.5,.52]});W.B(a+.45,y,b*1.15,.12,1.1,.75,'madera',{tint:[.3,.5,.52]});}for(const a of[-3.6,0,3.6]){W.light(a,y+2.2,0,'#ffe2b0',1.1,5.5,0);W.B(a,y+2.54,0,1.4,.06,.24,'luz',{nc:1,tint:[1,.88,.68]});}
  for(const a of[-4.4,-3,3,4.4])for(const b of[-1.1,1.1])W.G(GEO.cyl,a,.36,b,'blanco',{s:[.36,.16,.36],rx:PI/2,tint:[.08,.08,.09]});W.pop();}
const ESTACION={id:'estacion',name:'La Estación',mode:'tdm',desc:'Vestíbulo y andenes · tren abierto y pasarela',half:{x:33,z:22},alto:.25,seed:63,amb:.44,
 sky:{sun:[-.45,.62,.62],top:[70,112,178],hor:[236,214,190],gnd:[120,116,110],sunCol:[255,232,196],cloudCol:[255,242,230],clouds:.8,cover:.48,glow:1},
 sunI:3.2,sunC:'#ffe4bc',envI:.7,luz:['#e6ecff','#b4a898',.85],fog:['#d8cabc',.0055],exp:1,part:['polvo','#fff0d8'],thumb:['#d8a860','#2c4a44'],
 build(W){
  W.ground(H,0,[1.05,1.03,1]);W.border();W.bases=[{x:-29.5,z:2},{x:29.5,z:2}];const VE=[.12,.32,.27],CR=[.96,.9,.78],LA=[1.1,1,.95],zt=9,zf=-1.5;
  // anden: baldosa, linea amarilla y vias
  W.B(0,0,2.6,65,.03,8.2,'piedra',{nc:1});W.B(0,0,16.6,65,.03,10,'piedra',{nc:1});W.B(0,0,zt,65,.035,4.4,'roca',{nc:1,tint:[.62,.6,.58]});for(const s of[-1,1]){W.B(0,.03,zt+s*2.5,65,.02,.3,'blanco',{nc:1,tint:[.85,.62,.1]});W.B(0,.03,zt+s*.75,65,.12,.1,'metal',{nc:1,tint:[.6,.55,.5]});}for(let x=-32;x<=32;x+=1.1)W.B(x,.02,zt,.3,.07,2.5,'madera',{nc:1,tint:[.45,.36,.3]});
  vagon(W,-12.7,zt,VE.map(v=>v*1.7),-1);vagon(W,0,zt,VE.map(v=>v*1.7));vagon(W,12.7,zt,VE.map(v=>v*1.7),1);for(const x of[-6.35,6.35]){W.B(x,0,zt,.4,.45,1.9,'metal',{tint:[.2,.2,.22]});for(const s of[-1,1])W.B(x,.45,zt+s*.85,.4,2.2,.1,'blanco',{tint:[.12,.12,.13]});W.B(x,2.65,zt,.4,.1,1.8,'blanco',{tint:[.12,.12,.13]});}
  // fachada del vestibulo hacia el anden, con arcos
  W.wall('x',-15,zf,30,7.4,.5,[[3,2.6,0,3],[9,2.8,0,3],[15,4,0,3.4],[21,2.8,0,3],[27,2.6,0,3],[5.9,1.6,4.2,1.8],[11.9,1.6,4.2,1.8],[18.1,1.6,4.2,1.8],[24.1,1.6,4.2,1.8]],'ladrillo',0,{tint:LA,plinth:CR,frame:'piedra',ftint:CR});W.B(0,7.4,zf,30.6,.5,.8,'piedra',{tint:CR});
  // reloj
  for(const s of[-1,1]){W.G(cil(.95,.95,.16,28),0,5.4,zf+s*.33,'metal',{rx:PI/2,tint:VE});W.G(cil(.8,.8,.06,28),0,5.4,zf+s*.43,'luz',{rx:PI/2,tint:[1,.95,.82]});W.B(.02,5.4,zf+s*.48,.07,.6,.03,'blanco',{nc:1,tint:N});W.B(.2,5.38,zf+s*.48,.42,.07,.03,'blanco',{nc:1,tint:N});}
  W.B(0,0,-21.6,66,7.4,.8,'ladrillo',{tint:LA,seg:2});W.B(0,0,-11.5,29.4,.035,19,'piedra',{nc:1,tint:[1.05,.98,.88]});W.B(0,0,-11.5,4,.042,19,'piedra',{nc:1,tint:[.5,.66,.62]});W.B(0,0,-7.5,29.4,.042,3,'piedra',{nc:1,tint:[.5,.66,.62]});
  // altillo del fondo con dos escaleras
  const P=3.5;W.B(0,P-.26,-18.4,29.4,.26,5.6,'madera',{techo:1});
  // kiosco redondo de informacion en el centro
  W.G(cil(1.7,1.8,1.15,24),0,.57,-8.4,'madera',{tint:[.55,.62,.5]});W.G(cil(1.95,1.95,.1,24),0,1.18,-8.4,'piedra',{tint:CR});W.round(0,-8.4,1.8,1.2);W.B(0,1.2,-8.4,.5,2.5,.5,'metal',{tint:VE});W.B(0,3.1,-8.4,2.4,1.1,.6,'metal',{tint:N});for(const s of[-1,1])for(let i=0;i<4;i++)W.B(-.1+(i%2)*.1,3.25+i*.22,-8.4+s*.32,1.9-(i%3)*.3,.1,.03,'luz',{nc:1,tint:i%2?[1,.7,.2]:[.9,.9,.8]});
  for(const s of[-1,1]){const T=(a,b)=>s<0?a:b;
   // paredes de los lados del vestibulo; detras, el ala
   W.wall('z',s*15,-21.2,19.5,7.4,.4,[[2.6,1.8,P,2.4],[8.6,2.6,0,2.8],[15.6,2.6,0,2.8]],'ladrillo',0,{tint:LA,plinth:CR});
   W.stairs(s*5.25,-14.5,T(2,0),2,P,9,.52,'piedra',0,{tint:CR});W.B(s*11.005,P-.26,-14.5,2.15,.26,2.2,'madera',{techo:1});for(let i=1;i<9;i++)W.B(s*(5.25+.52*(i+.5)),P*(i+1)/9,-13.52,.52,.9,.07,'metal',{nv:1});for(let i=1;i<9;i+=2)W.B(s*(5.25+.52*(i+.5)),P*(i+1)/9,-13.52,.06,.9,.06,'metal',{nc:1,tint:VE});W.G(GEO.box,s*7.8,P/2+1.12,-13.52,'metal',{s:[5,.08,.08],rz:s*Math.atan2(P*.88,4.16),tint:VE});baranda(W,'x',s<0?-12.08:10.08,-13.45,2,P,VE);baranda(W,'z',s*12.08,-15.5,2.1,P,VE);baranda(W,'x',s<0?-14.8:12.1,-15.6,2.7,P,VE);baranda(W,'x',s<0?-10.05:0,-15.6,10.05,P,VE);
   for(const x of[4,14])W.B(s*x,0,-15.9,.4,P-.26,.4,'piedra',{tint:CR});W.B(s*10.8,0,-20.4,5,1.1,.7,'madera',{tint:[.5,.6,.5]});W.B(s*10.8,1.1,-20.4,5.2,.08,.9,'piedra',{nc:1});
   // taquillas y bancos
   banco(W,s*5.6,-5.2,0);banco(W,s*5.6,-6.4,2);banco(W,s*10.8,-10.4,1);maceta(W,s*12.8,-3.6);W.crate(s*9,-17.6,1.1,0);W.push(0,0,0,P);W.crate(s*3,-19.6,1.1);banco(W,s*9,-20.6,0);W.table(s*6,-18.4);W.pop();
   for(const x of[4,11]){farola(W,s*x,P-.26,-18.6,'#ffdca8',1.3,9);W.light(s*x,5.8,-8,'#ffdca8',2,13,.8);W.G(GEO.sph,s*x,5.8,-8,'luz',{s:[.35,.35,.35],tint:[1,.86,.62]});W.G(GEO.box,s*x,6.8,-8,'metal',{s:[.05,1.7,.05],tint:N});W.light(s*x,5.8,-14,'#ffdca8',1.5,11,0);}
   // techo del vestibulo: franjas de cristal entre vigas
   for(let x=1.6;x<15;x+=4.4){W.B(s*x,7.4,-11.5,2.2,.25,20.4,'metal',{tint:VE,techo:1,seg:2});}
   // alas: cafe a un lado y consigna al otro
   const o={tint:CR,plinth:VE};W.wall('x',s<0?-32.6:15.2,zf-1.5,17.4,3.5,.35,[[3.4,2.6,0,2.6],[8.7,2.4,1,1.4],[14,2.6,0,2.6]],'adobe',0,o);W.B(s*23.9,3.5,-12.1,17.6,.25,18.6,'metal',{tint:VE.map(v=>v*1.3),techo:1,seg:2});W.B(s*23.9,3.75,-2.9,17.8,.3,.5,'piedra',{nc:1,tint:CR});W.B(s*23.9,0,-12.1,17.2,.035,18,'madera',{nc:1,tint:s<0?[.9,.75,.6]:[.7,.72,.74]});
   W.wall('z',s*24.4,-21.2,18,3.5,.3,[[4,2.6,0,2.6],[12.6,3,0,2.6]],'adobe',0,o);
   if(s<0){W.B(-20,0,-16.4,.8,1.1,5,'madera',{tint:[.62,.36,.2]});W.B(-20,1.1,-16.4,1,.08,5.2,'piedra',{nc:1});W.shelf(-18,-20.8);W.table(-19.4,-8.6);W.table(-27.4,-6.6);W.table(-28.6,-12.6);W.table(-27.6,-18.4);}
   else{for(const z of[-17.4,-12])W.B(20,0,z,5,.8,1.3,'metal',{tint:[.3,.32,.35]});for(const[a,b,c]of[[18.6,-17.4,[.5,.16,.12]],[20.2,-17.4,[.2,.34,.5]],[21.5,-12,[.62,.48,.2]],[19.2,-12,[.24,.4,.3]]]){W.B(a,.8,b,.9,.6,.55,'blanco',{tint:c});W.B(a,1.4,b,.3,.07,.08,'blanco',{nc:1,tint:N});}for(const[x,z]of[[28.4,-7],[28.4,-12.4],[28.4,-17.8]])W.B(x,0,z,4.4,2.2,.8,'metal',{tint:[.28,.46,.5]});}
   W.crate(s*31.4,-9.6,1.2);W.crate(s*17,-4.6,1.1);for(const[x,z]of[[20,-7],[20,-16],[28.6,-7],[28.6,-16]])farola(W,s*x,3.45,z,s<0?'#ffcf94':'#dcecff',1.3,10);
   // anden norte
   W.crate(s*20,1.4,1.2);W.crate(s*20,2.7,.95);banco(W,s*11.4,1,0);banco(W,s*25,-1.6,0);W.B(s*16.4,0,3.4,1.6,2.3,.7,'metal',{tint:s<0?[.6,.16,.12]:[.14,.3,.52]});W.B(s*16.4,.9,3.77,1.2,1.1,.04,'luz',{nc:1,tint:[.9,.95,1]});W.sandbags(s*25.6,3.6,2.8,1);maceta(W,s*28.4,6);
   // topes y muros de los extremos, con paso por las vias
   W.B(s*32.7,0,0,.6,4.2,44,'ladrillo',{tint:LA,seg:2});W.container(s*25.2,zt+.2,0,s<0?[.62,.2,.12]:[.14,.3,.46]);W.crate(s*20.7,zt,1.1);
   // anden sur
   W.B(s*10,0,17.6,5.4,2.8,3,'madera',{tint:VE.map(v=>v*2.4)});W.B(s*10,2.8,17.6,6,.2,3.8,'metal',{tint:VE});W.B(s*10,1.1,16.06,4,1.1,.06,'luz',{nc:1,tint:[1,.84,.6]});W.light(s*10,1.8,15,'#ffd9a0',1.2,7,0);banco(W,s*16.4,19,2);banco(W,s*4.2,19.6,2);W.crate(s*19.8,15.6,1.2);W.crate(s*21,15.8,1);W.crate(s*19.8,15.6,.9,1.2);W.B(s*25.6,0,16.4,.6,1.2,4.4,'ladrillo',{tint:LA});W.B(s*29,0,13.4,3.4,1.2,.6,'ladrillo',{tint:LA});W.barrel(s*14.6,14.4,VE);W.barrel(s*30.6,19.6,VE);W.crate(s*13.8,20.4,1.1);maceta(W,s*22.6,20);
   for(const x of[9,22])W.lamp(s*x,12.6,'#ffe0b0',4.2,1);W.lamp(s*22.6,4.4,'#ffe0b0',4.2,1);
   // marquesina del anden norte
   W.B(s*9.2,4.1,1,11.4,.18,4.4,'metal',{tint:VE,techo:1});for(const x of[4.6,13.6])W.B(s*x,0,2.6,.24,4.1,.24,'metal',{tint:VE});farola(W,s*9.2,4.1,1,'#ffe0b0',1.2,9);}
  // pasarela sobre el tren
  const Q=3.9;W.B(0,Q-.24,8.6,2.4,.24,12.2,'metal',{tint:VE.map(v=>v*1.6),techo:1});for(const s of[0,2]){W.push(0,8.6,s);baranda(W,'z',-1.17,-4.1,10.2,Q,CR);W.stairs(-6.3,-5.1,0,2,Q,10,.51,'metal',0,{tint:[.6,.66,.64]});for(let i=1;i<10;i++)for(const k of[-1,1])W.B(-6.3+.51*(i+.5),Q*(i+1)/10,-5.1+k*.97,.51,.9,.06,'metal',{nv:1});for(const k of[-1,1])W.G(GEO.box,-3.75,Q/2+1.1,-5.1+k*.97,'metal',{s:[5.8,.08,.08],rz:Math.atan2(Q*.9,4.6),tint:CR});baranda(W,'x',-1.2,-6.07,2.4,Q,CR);W.pop();}
  // cables, edificios del fondo
  for(const x of[-24,-8,8,24]){W.G(GEO.box,x,5.6,12.2,'metal',{s:[.16,.16,7],tint:N});}const ciu=anilloCiudad(W,{R:66,s:1.9,altos:.35,semilla:31})&&anilloCiudad(W,{R:92,s:2.5,altos:.8,semilla:57});for(let i=0;i<22;i++){if(ciu&&i%3)continue;const a=i/22*PI*2,R=(ciu?110:64)+(i%3)*16,h=12+(i*7%6)*5;W.G(GEO.box,Math.cos(a)*R,h/2-2,Math.sin(a)*R,i%2?'ladrillo':H,{s:[13,h,13],ry:a,tint:[.8,.78,.8]});}
  W.B(0,0,21.7,66,2.6,.5,'ladrillo',{tint:LA,seg:2});W.B(0,2.6,21.7,66,.14,.7,'piedra',{nc:1,tint:CR});
 }};
export const NUEVOS=[FARO,ACUARIO,ESTACION];
