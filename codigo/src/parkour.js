import {GEO} from './world.js';
// Cada punto es el centro de aterrizaje. El primero está a nivel de calle.
export const rutas=[
  ['Andamio norte',[5.5,-15],[5.5,-18],[5.5,-21.2],[4.4,-24.4],[5.6,-27.6],[5,-31],[4.9,-34.8]],
  ['Grúa sur',[-5.7,15.4],[-5.7,18.3],[-5.7,21.5],[-4.7,24.8],[-5.6,28],[-3.8,31],[-5.1,34.8]],
  ['Pasarela este',[21.5,0],[24.6,0],[27.9,-.6],[31.3,.5],[34.6,0],[38,1],[42,0]]
].map(([nombre,...puntos])=>({nombre,puntos:puntos.map(([x,z],i)=>({x,z,y:i*.85}))}));

// Las rutas se montan con piezas de la propia ciudad: palés, andamios, una
// caseta de obra, el lastre de una grúa, una furgoneta, una marquesina, un
// quiosco y una valla publicitaria. La única pista es un trapo blanco colgado
// en la cara que mira al salto anterior; la escalera de mano marca el asalto.
const GALV=[.62,.63,.62],OXIDO=[.55,.34,.2],TABLA=[.78,.62,.46],AMARILLO=[1.25,.82,.16],
  CEMENTO=[.86,.84,.8],CRISTAL=[.07,.09,.11],TELA=[.9,.88,.82];

// Barra decorativa entre dos puntos.
function barra(w,[x1,y1,z1],[x2,y2,z2],g,mat,tint){
  const dx=x2-x1,dy=y2-y1,dz=z2-z1,h=Math.hypot(dx,dz);
  w.G(GEO.box,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,mat,{s:[g,g,Math.hypot(h,dy)],rx:-Math.atan2(dy,h),ry:Math.atan2(dx,dz),tint});
}
function pale(w,x,z,a,b){
  w.B(x,0,z,a,.14,b,'madera',{tint:[.62,.5,.38]});
  for(const k of [-1,0,1])w.B(x+k*(a/2-.1),.02,z,.18,.1,b+.01,'madera',{nc:1,tint:[.5,.4,.3]});
}
function flejes(w,x,y,z,a,b,h){
  for(const k of [-.3,.3]){
    w.B(x+k*a,y,z,.04,h+.01,b+.015,'blanco',{nc:1,tint:[.18,.2,.24]});
    w.B(x,y,z+k*b,a+.015,h+.01,.04,'blanco',{nc:1,tint:[.18,.2,.24]});
  }
}
// Pila de ladrillos sobre palé (primer peldaño del andamio).
function ladrillos(w,{x,y,z}){
  pale(w,x,z,2.2,2.2);w.B(x,.14,z,2,y-.14,2,'ladrillo',{tint:[.95,.72,.62],seg:.5});
  flejes(w,x,.14,z,2,2,y-.14);
  for(const [a,b,r] of [[-.5,.4,.3],[.35,-.55,-.5]])w.G(GEO.box,x+a,y+.04,z+b,'ladrillo',{s:[.24,.07,.11],ry:r,tint:[.95,.72,.62]});
  return [1.1,1.1];
}
// Sacos de cemento apilados sobre palé.
function sacos(w,{x,y,z}){
  pale(w,x,z,2.2,2.2);w.B(x,.14,z,2,y-.14,2,'arena',{nv:1});
  for(let f=0;f<3;f++)for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const gira=f%2,u=(i-1)*.65,v=(j-1.5)*.48,a=gira?v:u,b=gira?u:v;
    w.G(GEO.bag,x+a,.14+f*.235+.12,z+b,'arena',{s:[.97,1.12,1],ry:gira?Math.PI/2:0,tint:CEMENTO.map(v=>v*(.92+((i+j+f)%3)*.05))});
  }
  return [1.1,1.1];
}
// Dos palés de bloques de hormigón, uno encima del otro.
function bloques(w,{x,y,z}){
  for(let k=0;k<2;k++){
    w.push(0,0,0,k*.85);pale(w,x,z,2.2,2.2);
    w.B(x,.14,z,2.05,.71,2.05,'hormigon',{tint:[.92,.9,.86],seg:.4});
    for(const h of [.14+.237,.14+.474])for(const s of [-1,1]){
      w.B(x,h,z+s*1.03,2.07,.015,.02,'blanco',{nc:1,tint:[.32,.31,.3]});
      w.B(x+s*1.03,h,z,.02,.015,2.07,'blanco',{nc:1,tint:[.32,.31,.3]});
    }
    flejes(w,x,.14,z,2.05,2.05,.71);w.pop();
  }
  return [1.1,1.1];
}
// Módulo de andamio tubular con tablones. lado: eje del costado exterior (malla).
function andamio(w,{x,y,z},ancho,lado){
  const b=ancho/2-.06;
  w.B(x,y-.06,z,ancho,.06,ancho,'madera',{nv:1});
  for(let i=0;i<5;i++){
    const o=-ancho/2+ancho*(i+.5)/5;
    w.B(x+o,y-.055,z,ancho/5-.03,.055,ancho+.04,'madera',{nc:1,tint:TABLA.map(v=>v*(.88+(i*37%5)*.05))});
  }
  for(const s of [-1,1])w.B(x+s*b,y-.12,z,.05,.06,ancho,'metal',{nc:1,tint:GALV});
  for(const a of [-1,1])for(const c of [-1,1]){
    w.B(x+a*b,0,z+c*b,.06,y-.06,.06,'metal',{tint:GALV});
    w.B(x+a*b,0,z+c*b,.18,.02,.18,'metal',{nc:1,tint:[.4,.4,.4]});
  }
  for(let h=1.7;h<y-.3;h+=1.7)for(const s of [-1,1]){
    w.B(x+s*b,h,z,.045,.045,ancho,'metal',{nc:1,tint:GALV});
    w.B(x,h,z+s*b,ancho,.045,.045,'metal',{nc:1,tint:GALV});
  }
  // Diagonal y malla de obra por el lado de fuera.
  const e=lado*b;
  if(y>1.2){
    barra(w,[x+e,.1,z-b],[x+e,y-.15,z+b],.045,'metal',GALV);
    w.B(x+e+lado*.05,.25,z,.025,y-.5,ancho-.1,'rejilla',{tint:[.5,.62,.52]});
    w.B(x+e,y,z,.03,.16,ancho,'madera',{nc:1,tint:[.7,.56,.4]});
  }
  return [ancho/2,ancho/2];
}
// Caseta de obra prefabricada, a lo largo de x.
function caseta(w,{x,y,z}){
  const L=4.8,D=2.3,C=[.92,.92,.88];
  for(const a of [-1,1])for(const c of [-1,1])w.B(x+a*(L/2-.4),0,z+c*(D/2-.3),.3,.18,.3,'hormigon',{nc:1});
  w.B(x,.18,z,L,y-.36,D,'chapa',{tint:C,seg:.9});
  w.B(x,y-.18,z,L+.08,.18,D+.08,'chapa',{tint:[.75,.76,.74]});
  for(const a of [-1,1])for(const c of [-1,1])w.B(x+a*(L/2-.06),.16,z+c*(D/2-.06),.16,y-.16,.16,'metal',{nc:1,tint:[.32,.34,.36]});
  for(const s of [-1,1]){
    w.B(x-.6,1.05,z+s*(D/2+.01),1.4,.9,.04,'blanco',{nc:1,tint:CRISTAL});
    w.B(x-.6,1.,z+s*(D/2+.02),1.5,.06,.05,'metal',{nc:1,tint:[.4,.4,.42]});
    for(const k of [-1,0,1])w.B(x-.6+k*.36,1.05,z+s*(D/2+.03),.025,.9,.02,'metal',{nc:1,tint:[.3,.3,.32]});
  }
  w.B(x+L/2+.01,.2,z+.3,.04,2,.9,'chapa',{nc:1,tint:[.38,.46,.5]});
  w.B(x+L/2+.02,1.05,z,.03,.06,.1,'metal',{nc:1,tint:[.2,.2,.2]});
  w.B(x+.9,1.7,z-D/2-.01,1.1,.55,.03,'blanco',{nc:1,tint:AMARILLO});
  w.B(x+.9,1.87,z-D/2-.02,.8,.08,.03,'blanco',{nc:1,tint:[.1,.1,.1]});
  // Escalones metálicos frente a la puerta.
  w.B(x+L/2+.4,0,z+.3,.6,.2,1,'rejilla',{tint:GALV});
  return [L/2,D/2];
}
// Bloques de lastre de la grúa, apilados.
function lastre(w,{x,y,z},ancho){
  w.B(x,0,z,ancho,y,ancho,'hormigon',{nv:1});
  for(let k=0;k*.85<y-.01;k++){
    const d=(k%2?.03:-.03);
    w.B(x+d,k*.85,z-d,ancho-.04,.83,ancho-.04,'hormigon',{nc:1,tint:[.86,.84,.8].map(v=>v*(.94+(k%3)*.04)),seg:.8});
    w.B(x+d,k*.85+.83,z-d,ancho-.1,.02,ancho-.1,'hormigon',{nc:1,tint:[.4,.4,.4]});
  }
  for(const s of [-1,1]){
    w.G(GEO.torus,x+s*ancho*.3,y,z,'metal',{s:[.12,.12,.12],tint:OXIDO});
    w.B(x+s*(ancho/2+.005),y-.5,z,.015,.3,ancho*.5,'blanco',{nc:1,tint:[.9,.8,.2]});
  }
  return [ancho/2,ancho/2];
}
// Jardinera de hormigón con tierra seca y un arbusto muerto.
function jardinera(w,{x,y,z}){
  w.B(x,0,z,2.2,y,2.2,'hormigon',{tint:[.8,.78,.74],seg:.7});
  w.B(x,y-.02,z,1.9,.03,1.9,'arena',{nc:1,tint:[.36,.3,.24]});
  for(let i=0;i<6;i++){const a=i*1.1;barra(w,[x+.6,y,z+.55],[x+.6+Math.cos(a)*.4,y+.45+(i%3)*.12,z+.55+Math.sin(a)*.4],.03,'madera',[.4,.34,.28]);}
  return [1.1,1.1];
}
// Furgoneta abandonada, larga en z.
function furgoneta(w,{x,y,z}){
  const L=4.6,A=2.1,C=[.78,.8,.82];
  w.B(x,0,z,A-.1,.38,L-.3,'metal',{nv:1});
  w.B(x,.38,z,A,y-.38,L,'metal',{tint:C});
  w.B(x,.38,z,A+.02,.2,L+.02,'metal',{nc:1,tint:[.34,.35,.37]});
  w.B(x,1.08,z+L/2+.005,A-.24,.5,.03,'blanco',{nc:1,tint:CRISTAL});
  for(const s of [-1,1]){
    w.B(x+s*(A/2+.005),1.08,z+L/2-.7,.03,.45,.8,'blanco',{nc:1,tint:CRISTAL});
    w.B(x+s*(A/2+.008),.6,z-.3,.02,.8,1.2,'blanco',{nc:1,tint:OXIDO});
    for(const k of [-1,1])w.G(GEO.cyl,x+s*(A/2-.15),.36,z+k*(L/2-.85),'blanco',{s:[.36,.26,.36],rz:Math.PI/2,tint:[.06,.06,.06]});
  }
  for(const s of [-1,1])w.B(x+s*.75,.55,z+L/2+.01,.3,.14,.03,'blanco',{nc:1,tint:[.75,.72,.6]});
  return [A/2,L/2];
}
// Marquesina de autobús, larga en z, con el respaldo al este.
function marquesina(w,{x,y,z}){
  const L=4.2,A=2.2,P=[.3,.33,.36];
  w.B(x,y-.14,z,A,.14,L,'metal',{tint:P,techo:1});
  w.B(x+A/2-.2,0,z,.06,y-.14,L-.3,'blanco',{tint:[.16,.2,.22]});
  for(const c of [-1,1]){
    w.B(x+A/2-.2,0,z+c*(L/2-.15),.1,y-.14,.1,'metal',{tint:P});
    w.B(x-A/2+.35,0,z+c*(L/2-.15),.08,y-.14,.08,'metal',{nc:1,tint:P});
  }
  w.B(x+A/2-.5,.45,z,.4,.05,L-.8,'madera',{tint:[.5,.38,.28]});
  w.B(x+A/2-.6,0,z,.08,.45,L-.8,'metal',{nc:1,tint:P});
  // Cartel lateral con un anuncio descolorido.
  w.B(x+.3,.2,z+L/2-.1,1.1,1.8,.1,'metal',{tint:P});
  w.B(x+.3,.35,z+L/2-.04,.95,1.5,.02,'blanco',{nc:1,tint:[.86,.6,.42]});
  w.B(x+.3,.9,z+L/2-.03,.6,.5,.02,'blanco',{nc:1,tint:[.25,.38,.46]});
  return [A/2,L/2];
}
// Quiosco de prensa cerrado con persiana.
function quiosco(w,{x,y,z}){
  const A=1.8,V=[.24,.36,.3];
  w.B(x,0,z,A-.2,y-.5,A-.2,'metal',{tint:V});
  w.B(x,y-.5,z,A,.5,A,'metal',{tint:V.map(v=>v*1.2)});
  w.B(x,y-.5,z,A+.02,.08,A+.02,'metal',{nc:1,tint:[.2,.2,.2]});
  for(const s of [-1,1])w.B(x+s*(A/2-.08),.5,z,.02,1.8,A-.5,'chapa',{nc:1,tint:[.7,.72,.7]});
  w.B(x,y-.4,z-A/2-.01,1.2,.3,.02,'blanco',{nc:1,tint:[.95,.92,.8]});
  w.B(x,y-.34,z-A/2-.02,.9,.08,.02,'blanco',{nc:1,tint:[.5,.12,.1]});
  for(let i=0;i<3;i++)w.B(x-.4+i*.4,.9+i%2*.05,z+A/2-.08,.3,.4,.03,'blanco',{nc:1,tint:[[.7,.66,.5],[.5,.55,.6],[.8,.7,.6]][i]});
  return [A/2,A/2];
}
// Centro de transformación de ladrillo.
function transformador(w,{x,y,z}){
  w.B(x,0,z,2.1,y-.25,2.1,'ladrillo',{tint:[.9,.66,.56],seg:.6});
  w.B(x,y-.25,z,2.3,.25,2.3,'hormigon',{tint:[.72,.7,.68]});
  w.B(x-1.06,0,z,.04,2.1,1,'chapa',{nc:1,tint:[.4,.44,.4]});
  for(const h of [.25,1.6])w.B(x-1.08,h,z,.02,.3,.8,'rejilla',{nc:1,tint:[.3,.32,.3]});
  w.G(GEO.cone,x-1.09,2.45,z,'blanco',{s:[.24,.3,.03],ry:Math.PI/2,tint:AMARILLO});
  barra(w,[x+1.07,0,z+.7],[x+1.07,y+.6,z+.7],.08,'metal',[.12,.12,.12]);
  return [1.15,1.15];
}
// Trapo blanco en la cara que mira al punto anterior.
function trapo(w,p,q,[hx,hz]){
  const dx=q.x-p.x,dz=q.z-p.z,porX=Math.abs(dx)>Math.abs(dz),s=Math.sign(porX?dx:dz),largo=.42+((p.x*7+p.z*3)&1)*.14;
  const x=p.x+(porX?s*(hx+.025):0),z=p.z+(porX?0:s*(hz+.025));
  w.G(GEO.box,x,p.y-largo/2,z,'blanco',{s:porX?[.015,largo,.26]:[.26,largo,.015],rx:porX?0:.06*s,rz:porX?-.06*s:0,tint:TELA});
  w.G(GEO.box,x,p.y-.02,z,'blanco',{s:porX?[.05,.05,.32]:[.32,.05,.05],tint:TELA.map(v=>v*.85)});
}
// Escalera de mano apoyada en el lado de asalto.
function escalera(w,m,dx,dz,b){
  const ox=dz?.28:0,oz=dx?.28:0,T=[.72,.56,.38];
  const pie=k=>[m.x+dx*(b+1.15)+k*ox,0,m.z+dz*(b+1.15)+k*oz],cima=k=>[m.x+dx*(b+.04)+k*ox,m.y+.75,m.z+dz*(b+.04)+k*oz];
  for(const k of [-1,1])barra(w,pie(k),cima(k),.07,'madera',T);
  for(let t=.06;t<.97;t+=.06){
    const a=pie(-1),c=cima(-1),y=a[1]+(c[1]-a[1])*t,xx=a[0]+(c[0]-a[0])*t,zz=a[2]+(c[2]-a[2])*t;
    barra(w,[xx,y,zz],[xx+2*ox,y,zz+2*oz],.045,'madera',T);
  }
}
// Barandilla con colisión en un borde del mirador.
function baranda(w,m,eje,s,b,mat,tint){
  const x=eje==='x'?m.x+s*b:m.x,z=eje==='z'?m.z+s*b:m.z,a=eje==='x'?.06:2*b,c=eje==='x'?2*b:.06;
  w.B(x,m.y,z,a,1.05,c,mat,{nv:1});
  for(const h of [.5,1])w.B(x,m.y+h,z,a+.01,.05,c+.01,mat,{nc:1,tint});
  for(let k=-1;k<=1;k+=.5)w.B(eje==='x'?x:m.x+k*b,m.y,eje==='z'?z:m.z+k*b,.06,1.05,.06,mat,{nc:1,tint});
  w.B(x,m.y,z,a+.01,.15,c+.01,'madera',{nc:1,tint:[.7,.56,.4]});
}
// Mirador del andamio: plataforma ancha con barandillas, malla y polea.
function miradorAndamio(w,m){
  const b=1.94;andamio(w,m,4,1);
  for(const c of [-1,1])w.B(m.x,0,m.z+c*b,.06,m.y-.06,.06,'metal',{tint:GALV});
  baranda(w,m,'x',1,b,'metal',GALV);baranda(w,m,'z',-1,b,'metal',GALV);
  // Polea para subir material.
  barra(w,[m.x+b,m.y+1.05,m.z-1],[m.x+b+1.2,m.y+2.2,m.z-1],.06,'metal',GALV);
  w.G(GEO.cyl,m.x+b+1.2,m.y+2.12,m.z-1,'metal',{s:[.12,.05,.12],rx:Math.PI/2,tint:[.3,.3,.3]});
  barra(w,[m.x+b+1.32,m.y+2.1,m.z-1],[m.x+b+1.32,m.y-1.4,m.z-1],.015,'madera',[.6,.55,.42]);
  w.G(GEO.cyl,m.x+b+1.32,m.y-1.6,m.z-1,'metal',{s:[.17,.32,.17],tint:[.25,.26,.27]});
  // Material acopiado en la esquina de la malla.
  w.B(m.x+1.3,m.y,m.z-1.3,.9,.56,.9,'ladrillo',{tint:[.95,.72,.62],seg:.5});
  w.G(GEO.bag,m.x+.4,m.y+.12,m.z-1.5,'arena',{ry:.3,tint:CEMENTO});
  w.G(GEO.bag,m.x+.15,m.y+.12,m.z-1.1,'arena',{ry:1.4,tint:CEMENTO});
  // Foco de obra en el poste de la esquina.
  w.B(m.x+b,m.y+1.05,m.z-b,.06,.7,.06,'metal',{nc:1,tint:GALV});
  w.B(m.x+b-.12,m.y+1.65,m.z-b+.12,.28,.2,.12,'metal',{nc:1,tint:[.9,.7,.15]});
  w.B(m.x+b-.12,m.y+1.67,m.z-b+.19,.22,.15,.02,'luz',{nc:1,tint:[1.3,1.15,.85]});
  w.light(m.x+b-.4,m.y+1.6,m.z-b+.4,'#ffd4a0',1.4,7,.45);
}
// Plataforma de descanso al pie de la grúa torre, con la torre al oeste.
function miradorGrua(w,m){
  const b=1.95,Y=[.95,.66,.14];
  w.B(m.x,m.y-.12,m.z,4,.12,4,'rejilla',{tint:GALV,techo:1});
  for(const s of [-1,1])w.B(m.x,m.y-.32,m.z+s*b,4,.2,.1,'metal',{nc:1,tint:Y});
  for(const s of [-1,1])w.B(m.x+s*b,m.y-.32,m.z,.1,.2,4,'metal',{nc:1,tint:Y});
  for(const a of [-1,1])for(const c of [-1,1])w.B(m.x+a*(b-.1),0,m.z+c*(b-.1),.18,m.y-.12,.18,'metal',{tint:Y});
  for(const a of [-1,1])for(let h=0;h<m.y-1;h+=1.7){
    barra(w,[m.x+a*(b-.1),h+.2,m.z-b+.1],[m.x+a*(b-.1),h+1.7,m.z+b-.1],.06,'metal',Y);
    barra(w,[m.x-b+.1,h+.2,m.z+a*(b-.1)],[m.x+b-.1,h+1.7,m.z+a*(b-.1)],.06,'metal',Y);
  }
  baranda(w,m,'x',-1,b,'metal',Y);baranda(w,m,'z',1,b,'metal',Y);
  // Torre de celosía, cabina, pluma y contrapluma.
  const tx=m.x-b-1.4,tz=m.z+.8,H=21,l=.8;
  w.B(tx,0,tz,2.6,.5,2.6,'hormigon',{tint:[.8,.78,.74]});
  for(const a of [-1,1])for(const c of [-1,1])w.B(tx+a*l,.5,tz+c*l,.12,H-.5,.12,'metal',{tint:Y});
  for(let h=.5;h<H-.5;h+=1.6){
    for(const s of [-1,1]){
      w.B(tx+s*l,h,tz,.07,.07,2*l,'metal',{nc:1,tint:Y});w.B(tx,h,tz+s*l,2*l,.07,.07,'metal',{nc:1,tint:Y});
      barra(w,[tx+s*l,h,tz-l],[tx+s*l,h+1.6,tz+l],.06,'metal',Y);barra(w,[tx-l,h,tz+s*l],[tx+l,h+1.6,tz+s*l],.06,'metal',Y);
    }
  }
  w.B(tx,H,tz,2.2,.6,2.2,'metal',{nc:1,tint:[.4,.4,.42]});
  w.B(tx+1.3,H+.6,tz,1.4,1.5,1.4,'metal',{nc:1,tint:Y});
  w.B(tx+2.01,H+1.05,tz,.02,.8,1.1,'blanco',{nc:1,tint:CRISTAL});
  for(let i=0;i<2;i++)barra(w,[tx,H+.6,tz+(i?l:-l)],[tx,H+4.4,tz],.1,'metal',Y);
  for(const s of [-1,1]){
    barra(w,[tx,H+.6,tz+s*.55],[tx+26,H+.6,tz+s*.55],.1,'metal',Y);
    barra(w,[tx,H+.6,tz+s*.55],[tx-9,H+.6,tz+s*.55],.1,'metal',Y);
  }
  barra(w,[tx,H+1.6,tz],[tx+26,H+1.6,tz],.1,'metal',Y);
  for(let k=0;k<26;k+=2)barra(w,[tx+k,H+.6,tz],[tx+k+2,H+1.6,tz],.06,'metal',Y);
  for(const d of [26,-9])barra(w,[tx,H+4.4,tz],[tx+d*.7,H+1.6,tz],.04,'metal',[.25,.25,.25]);
  for(let k=0;k<3;k++)w.B(tx-7.6,H-.6+k*.55,tz,1.3,.5,1.3,'hormigon',{nc:1,tint:[.7,.68,.64]});
  w.B(tx+15,H+.4,tz,.8,.25,.8,'metal',{nc:1,tint:[.3,.3,.32]});
  barra(w,[tx+15,H+.4,tz],[tx+15,H-5.2,tz],.03,'metal',[.2,.2,.2]);
  w.B(tx+15,H-5.8,tz,.5,.6,.35,'metal',{nc:1,tint:Y});
  w.B(tx+26,H+.75,tz,.14,.14,.14,'luz',{nc:1,tint:[1.6,.2,.12]});w.light(tx+26,H+.9,tz,'#ff3020',.25,3,.6);
  // Foco de trabajo en la barandilla.
  w.B(m.x-b,m.y+1.05,m.z+b,.3,.2,.14,'metal',{nc:1,tint:[.2,.2,.2]});
  w.light(m.x-b+.4,m.y+1.4,m.z+b-.4,'#ffd4a0',1.4,7,.45);
}
// Pasarela de mantenimiento de una valla publicitaria; la valla cierra el este.
function miradorValla(w,m){
  const b=1.95,G=[.36,.38,.4];
  w.B(m.x,m.y-.12,m.z,4,.12,4,'rejilla',{tint:GALV,techo:1});
  for(const s of [-1,1]){
    w.B(m.x+.6,0,m.z+s*1.3,.36,m.y-.12,.36,'metal',{tint:G});
    barra(w,[m.x-b+.1,m.y-.12,m.z+s*1.3],[m.x+.6,m.y-2.2,m.z+s*1.3],.12,'metal',G);
  }
  barra(w,[m.x+.6,m.y-3,m.z-1.3],[m.x+.6,m.y-.4,m.z+1.3],.1,'metal',G);
  barra(w,[m.x+.6,m.y-3,m.z+1.3],[m.x+.6,m.y-.4,m.z-1.3],.1,'metal',G);
  baranda(w,m,'z',1,b,'metal',G);
  // Valla de 7 x 3,3 m con un anuncio viejo y despegado.
  const vx=m.x+b+.08,L=7,H=3.3;
  w.B(vx,m.y,m.z,.14,H,L,'metal',{tint:G});
  w.B(vx-.08,m.y+.1,m.z,.02,H-.2,L-.2,'blanco',{nc:1,tint:[.82,.74,.6]});
  w.B(vx-.09,m.y+1.4,m.z-.9,.02,1.7,4.3,'blanco',{nc:1,tint:[.6,.2,.16]});
  w.B(vx-.1,m.y+1.75,m.z-.9,.02,.5,3.4,'blanco',{nc:1,tint:[.95,.9,.78]});
  w.B(vx-.1,m.y+.5,m.z+2.2,.02,2.4,1.6,'blanco',{nc:1,tint:[.2,.32,.42]});
  w.G(GEO.box,vx-.12,m.y+.55,m.z-2.6,'blanco',{s:[.02,.9,1.2],rx:.4,tint:[.78,.7,.56]});
  for(const s of [-1,1])barra(w,[vx+.1,m.y+H-.2,m.z+s*3],[vx+.1,m.y,m.z+s*1.3],.08,'metal',G);
  // Focos de la valla; solo uno sigue encendido.
  for(const s of [-1,1]){
    barra(w,[vx,m.y+H,m.z+s*2],[vx-.7,m.y+H+.25,m.z+s*2],.05,'metal',G);
    w.B(vx-.75,m.y+H+.1,m.z+s*2,.3,.22,.3,'metal',{nc:1,tint:[.22,.22,.24]});
  }
  w.B(vx-.75,m.y+H+.08,m.z+2,.24,.02,.24,'luz',{nc:1,tint:[1.3,1.15,.85]});
  w.light(vx-1,m.y+H-.4,m.z+2,'#ffd4a0',1.6,8,.45);
}

// Piezas de cada ruta, del punto 1 al mirador, y lado de asalto del mirador.
const PIEZAS=[
  {asalto:[-1,0],piezas:[ladrillos,(w,p)=>andamio(w,p,2.2,1),(w,p)=>andamio(w,p,2.2,1),(w,p)=>andamio(w,p,1.8,1),(w,p)=>andamio(w,p,2.2,1)],mirador:miradorAndamio},
  {asalto:[1,0],piezas:[sacos,bloques,caseta,(w,p)=>lastre(w,p,1.8),(w,p)=>lastre(w,p,2.2)],mirador:miradorGrua},
  {asalto:[0,-1],piezas:[jardinera,furgoneta,marquesina,quiosco,transformador],mirador:miradorValla}
];

export function andamios(w){
  w.miradores=[];
  for(const [j,r] of rutas.entries()){
    const {asalto:[dx,dz],piezas,mirador}=PIEZAS[j],fin=r.puntos.at(-1);
    w.miradores.push({...fin,entrada:{x:fin.x+3.3*dx,y:0,z:fin.z+3.3*dz},turno:0});
    for(const [i,p] of r.puntos.entries()){
      if(!i)continue;
      const pieza=piezas[i-1],q=r.puntos[i-1];
      if(pieza)trapo(w,p,q,pieza(w,p));
      else{
        mirador(w,p);trapo(w,p,q,[2,2]);escalera(w,p,dx,dz,2);
      }
    }
  }
}

export function refugio(w,p){
  return w.miradores?.find(m=>p.y>=m.y-.12&&p.y<m.y+2&&Math.abs(m.x-p.x)<2.4&&Math.abs(m.z-p.z)<2.4);
}
// Una única vía de asalto por mirador. El atacante despega fuera del
// voladizo y solo avanza hacia la plataforma cuando supera el borde.
export function asalto(g,e,m){
  if(e.pos.y>=m.y-.12&&!e.trepa)return false;
  if(e.trepa){
    if(e.ground||g.t>e.trepa){e.trepa=0;return true;}
    if(e.pos.y>=m.y+.03){
      e.vel.x=(m.x-e.pos.x)*3.6;e.vel.z=(m.z-e.pos.z)*3.6;
    }
    return true;
  }
  const a=m.entrada;
  if(e.rastra||!e.ground||Math.hypot(a.x-e.pos.x,a.z-e.pos.z)>.72||e.pos.y>.5)return true;
  if(m.alerta===undefined||g.t-m.alerta>2)m.turno=Math.max(m.turno,g.t+3);
  m.alerta=g.t;
  if(g.t>=m.turno){
    m.turno=g.t+(e.jefe?3:5);e.trepa=g.t+2;e.jumped=true;e.ground=false;e.vuela=1;
    e.vel.set(0,Math.sqrt(40*(m.y-e.pos.y+1)),0);
  }
  return true;
}
