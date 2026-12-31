// Casas de pueblo del Battle Royale hechas con el kit "Retro Modular House Pack" de ElegantCrow (CC0).
// La misma tabla la usa Blender para montar las piezas (codigo/herramientas/casas-kit.py) y el juego para los choques,
// asi que lo que se ve y lo que choca cuadra. Cada letra es un modulo de 2 m de ancho y 3 m de alto:
// p pared, v ventana, d ventana doble, c ventanuco, u puerta. Delante y detras van de x=-4 a x=4; los lados, de z=-3 a z=3.
// Planta de 8 x 6 m, dos pisos y tejado a dos aguas; la escalera sube pegada al muro de atras, de oeste a este.
import {GEO_Q,edificio} from './edificios-q.js';
import {GEO as GEO_W} from './world.js';
import {pisoKit} from './casas-muebles.js';
export const KIT={w:8,d:6,h:3,esc:{x0:-3.85,x1:-.85,z0:-2.9,z1:-1.9}};
export const CASAS_KIT=[
  {n:'casaKitA',pisos:[{f:'dupv',b:'pcvd',e:'vpv',w:'pvp'},{f:'vdvd',b:'dpvv',e:'pdp',w:'vpv'}],pu:'03',vn:'01',cont:null},
  {n:'casaKitB',pisos:[{f:'vdup',b:'ccdv',e:'pvp',w:'pdp'},{f:'vvdv',b:'vpdp',e:'vpv',w:'pvp'}],pu:'06',vn:'02',cont:null},
  {n:'casaKitC',pisos:[{f:'dpud',b:'pcpv',e:'dpv',w:'pvp'},{f:'dvvd',b:'pvpd',e:'vdp',w:'pdp'}],pu:'01',vn:'04',cont:null}];
// huecos de cada modulo: [ancho, base, alto] (son los del kit)
export const HUECO={v:[1,.4,2],d:[2,.4,2],c:[1,1.2,1],u:[1,0,2.2]};
// geometrias y textura del kit; las rellena importados.js al arrancar (si faltan, las casas salen como siempre)
export const GEO={};
const BOX_NV={nv:1},MURO={nv:1,vidrio:1}; // MURO: las ventanas del kit llevan cristal que se rompe (aunque empiecen a 40 cm)
// casa del kit: lo que se ve es una malla; lo que choca, muros invisibles con los mismos huecos
// tonos de la madera (la textura del kit es oscura: se aclara aqui)
const TONOS=[[1.7,1.6,1.5],[1.55,1.55,1.6],[1.8,1.62,1.42],[1.5,1.42,1.36]];
export function casaKit(W,c,tono=0){
  const {w,d,h,esc:E}=KIT,w2=w/2,d2=d/2,sp=[],aMundo=(x,y,z)=>{const[X,Z]=W.tp(x,z);return[X,W.T[W.T.length-1].y+y,Z];};
  W.G(GEO[c.n],0,0,0,'kit',{uv:[1,1],tint:TONOS[tono%TONOS.length]});
  const huecos=s=>[...s].map((t,i)=>HUECO[t]&&[2*i+1,...HUECO[t]]).filter(Boolean);
  c.pisos.forEach((p,f)=>{const y=f*h;
    W.wall('x',-w2,d2,w,h,.2,huecos(p.f),'madera',y,MURO);W.wall('x',-w2,-d2,w,h,.2,huecos(p.b),'madera',y,MURO);
    W.wall('z',w2,-d2,d,h,.2,huecos(p.e),'madera',y,MURO);W.wall('z',-w2,-d2,d,h,.2,huecos(p.w),'madera',y,MURO);
    // mesa y aparador para cubrirse
    W.B(2.6,y+.05,-2.2,1.6,.8,.9,'madera',{tint:[.62,.48,.36]});W.B(3.4,y+.05,1.4,.8,1.1,1.4,'madera',{tint:[.55,.42,.32]});
    for(const[x,yy,z]of[[2.6,.85,-2.2],[1.4,0,1.6],f?[-2.6,.5,1.4]:[-2.4,0,1.4],[-.2,0,-1.2]])sp.push(aMundo(x,y+.05+yy,z));
    pisoKit(W,{f,y:y+.05,id:W.idE|0});
    // alfombra, cuadro en un tramo de pared ciega y lampara de techo; abajo ademas un sofa contra la pared w
    const AL=[[.3,.1,.08],[.2,.12,.1],[.26,.2,.1]][(tono+f)%3];W.B(.3,y+.05,.3,2.6,.012,1.8,'blanco',{nc:1,tint:AL});W.B(.3,y+.05,.3,2.3,.016,1.5,'blanco',{nc:1,tint:AL.map(v=>v*1.25)});
    {const i=[...p.b].lastIndexOf('p');if(i>0){const x=-w2+2*i+1;W.B(x,y+1.3,-d2+.13,.9,.65,.04,'madera',{nc:1,tint:[.25,.18,.12]});W.B(x,y+1.34,-d2+.16,.8,.32,.03,'blanco',{nc:1,tint:[.3,.42,.28]});W.B(x,y+1.66,-d2+.16,.8,.25,.03,'blanco',{nc:1,tint:[.55,.66,.78]});}}
    W.G(GEO_W.cyl,0,y+h-.3,.3,'metal',{s:[.01,.3,.01],tint:[.2,.2,.2]});W.B(0,y+h-.55,.3,.3,.14,.3,'blanco',{nc:1,tint:[1.6,1.35,.9]});
    if(!f&&'pc'.includes(p.w[1])){const x=-w2+.55,T=[[.36,.42,.5],[.5,.36,.28],[.4,.44,.34]][tono%3];W.B(x,.05,0,.8,.45,2,'madera',BOX_NV);W.B(x,.17,0,.78,.3,2,'blanco',{nc:1,tint:T.map(v=>v*.8)});for(const q of[-.48,.48])W.B(x+.04,.47,q,.64,.13,.92,'blanco',{nc:1,tint:T});W.B(-w2+.22,.17,0,.2,.75,2,'blanco',{nc:1,tint:T.map(v=>v*.9)});for(const q of[-1,1])W.B(x,.17,q*.95,.8,.48,.14,'blanco',{nc:1,tint:T.map(v=>v*.85)});}});
  // suelos (el del primer piso con el hueco de la escalera), techo, escalera, barandilla y tejado
  W.B(0,0,0,w,.05,d,'madera',BOX_NV);
  W.B((E.x1+w2)/2,h-.1,0,w2-E.x1+.15,.15,d,'madera',BOX_NV);W.B((-w2+E.x1)/2,h-.1,(E.z1+d2)/2,E.x1+w2,.15,d2-E.z1,'madera',BOX_NV);
  W.B(0,2*h-.1,0,w,.15,d,'madera',BOX_NV);
  W.stairs(E.x0,(E.z0+E.z1)/2,0,E.z1-E.z0,h,8,(E.x1-E.x0)/8,'madera',0,BOX_NV);
  W.B((-w2+E.x1)/2,h+.05,E.z1+.05,E.x1+w2,1,.08,'madera',BOX_NV);
  const run=3.75,R=3.1,L=Math.hypot(R,run),an=Math.atan2(R,run);for(const q of[-1,1])W.tilt(0,2*h-.575+R/2,q*run/2,w+.3,.16,L,q*an,6);
  // por fuera: aparato de aire al pie de un tramo de pared ciega del lado e y bajante en una esquina (piezas de Quaternius)
  {const i=[...c.pisos[0].e].indexOf('p');if(i>=0&&GEO_Q.AC_Unit){const z=-d2+2*i+1;edificio(W,'AC_Unit',w2+.37,z,Math.PI/2,(tono%2)?'light':'grey',{mat:'blanco',y:.05});W.B(w2+.37,0,z,.5,.55,.75,'metal',BOX_NV);}
   W.G(GEO_W.cyl,w2+.12,h,d2+.12,'metal',{s:[.06,2*h,.06],tint:[.5,.5,.52]});}
  const pu=-w2+1+2*c.pisos[0].f.indexOf('u');
  // Marquesina con listones, ménsulas y aplique en el módulo ciego junto a la entrada.
  const acabado=[[.16,.33,.31],[.32,.37,.45],[.49,.22,.14]][tono%3];
  const pieza=(x,y,z,a,b,l,mat,tint)=>W.B(pu+x,y,d2+z,a,b,l,mat,{nc:1,tint});
  const hierro=[.18,.19,.2],roble=[.49,.32,.19];
  pieza(0,2.52,.62,1.88,.085,1.16,'metal',acabado);
  pieza(0,2.42,1.16,1.92,.12,.09,'madera',roble);
  for(const lado of [-1,1]){
    pieza(lado*.67,2.41,.63,.1,.11,1.1,'madera',roble);
    pieza(lado*.67,2.06,.16,.11,.36,.15,'madera',roble);
  }
  for(let i=-2;i<=2;i++)pieza(i*.4,2.605,.62,.032,.035,1.16,'metal',acabado);
  const x=c.pisos[0].f.indexOf('p')*2+1-w2-pu;
  pieza(x,1.52,.15,.23,.43,.13,'metal',hierro);
  pieza(x,1.58,.26,.18,.28,.14,'blanco',[1.55,1.16,.67]);
  for(const y of [1.54,1.86])pieza(x,y,.25,.26,.045,.24,'metal',hierro);
  pieza(0,.052,.55,1.14,.015,.66,'madera',[.29,.21,.15]);
  return{sp,wp:[[pu,0,d2+1.6],[pu,0,d2-1.3],[1,0,0],[-2.9,0,-1.2],[-3.3,.6,-2.4],[-.3,h,-2.4],[1,h,0]],puerta:[pu,0,d2+1.6]};
}
