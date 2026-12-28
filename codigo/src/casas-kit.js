// Casas de pueblo del Battle Royale hechas con el kit "Retro Modular House Pack" de ElegantCrow (CC0).
// La misma tabla la usa Blender para montar las piezas (codigo/herramientas/casas-kit.py) y el juego para los choques,
// asi que lo que se ve y lo que choca cuadra. Cada letra es un modulo de 2 m de ancho y 3 m de alto:
// p pared, v ventana, d ventana doble, c ventanuco, u puerta. Delante y detras van de x=-4 a x=4; los lados, de z=-3 a z=3.
// Planta de 8 x 6 m, dos pisos y tejado a dos aguas; la escalera sube pegada al muro de atras, de oeste a este.
export const KIT={w:8,d:6,h:3,esc:{x0:-3.85,x1:-.85,z0:-2.9,z1:-1.9}};
export const CASAS_KIT=[
  {n:'casaKitA',pisos:[{f:'dupv',b:'pcvd',e:'vpv',w:'pvp'},{f:'vdvd',b:'dpvv',e:'pdp',w:'vpv'}],pu:'03',vn:'01',cont:'open'},
  {n:'casaKitB',pisos:[{f:'vdup',b:'ccdv',e:'pvp',w:'pdp'},{f:'vvdv',b:'vpdp',e:'vpv',w:'pvp'}],pu:'06',vn:'02',cont:'open'},
  {n:'casaKitC',pisos:[{f:'dpud',b:'pcpv',e:'dpv',w:'pvp'},{f:'dvvd',b:'pvpd',e:'vdp',w:'pdp'}],pu:'01',vn:'04',cont:null}];
// huecos de cada modulo: [ancho, base, alto] (son los del kit)
export const HUECO={v:[1,.4,2],d:[2,.4,2],c:[1,1.2,1],u:[1,0,2.2]};
// geometrias y textura del kit; las rellena importados.js al arrancar (si faltan, las casas salen como siempre)
export const GEO={};
const BOX_NV={nv:1};
// casa del kit: lo que se ve es una malla; lo que choca, muros invisibles con los mismos huecos
// tonos de la madera (la textura del kit es oscura: se aclara aqui)
const TONOS=[[1.7,1.6,1.5],[1.55,1.55,1.6],[1.8,1.62,1.42],[1.5,1.42,1.36]];
export function casaKit(W,c,tono=0){
  const {w,d,h,esc:E}=KIT,w2=w/2,d2=d/2,sp=[],aMundo=(x,y,z)=>{const[X,Z]=W.tp(x,z);return[X,W.T[W.T.length-1].y+y,Z];};
  W.G(GEO[c.n],0,0,0,'kit',{uv:[1,1],tint:TONOS[tono%TONOS.length]});
  const huecos=s=>[...s].map((t,i)=>HUECO[t]&&[2*i+1,...HUECO[t]]).filter(Boolean);
  c.pisos.forEach((p,f)=>{const y=f*h;
    W.wall('x',-w2,d2,w,h,.2,huecos(p.f),'madera',y,BOX_NV);W.wall('x',-w2,-d2,w,h,.2,huecos(p.b),'madera',y,BOX_NV);
    W.wall('z',w2,-d2,d,h,.2,huecos(p.e),'madera',y,BOX_NV);W.wall('z',-w2,-d2,d,h,.2,huecos(p.w),'madera',y,BOX_NV);
    // mesa y aparador para cubrirse
    W.B(2.6,y+.05,-2.2,1.6,.8,.9,'madera',{tint:[.62,.48,.36]});W.B(3.4,y+.05,1.4,.8,1.1,1.4,'madera',{tint:[.55,.42,.32]});
    for(const[x,yy,z]of[[2.6,.85,-2.2],[1.4,0,1.6],[-2.4,0,1.4],[-.2,0,-1.2]])sp.push(aMundo(x,y+.05+yy,z));});
  // suelos (el del primer piso con el hueco de la escalera), techo, escalera, barandilla y tejado
  W.B(0,0,0,w,.05,d,'madera',BOX_NV);
  W.B((E.x1+w2)/2,h-.1,0,w2-E.x1+.15,.15,d,'madera',BOX_NV);W.B((-w2+E.x1)/2,h-.1,(E.z1+d2)/2,E.x1+w2,.15,d2-E.z1,'madera',BOX_NV);
  W.B(0,2*h-.1,0,w,.15,d,'madera',BOX_NV);
  W.stairs(E.x0,(E.z0+E.z1)/2,0,E.z1-E.z0,h,8,(E.x1-E.x0)/8,'madera',0,BOX_NV);
  W.B((-w2+E.x1)/2,h+.05,E.z1+.05,E.x1+w2,1,.08,'madera',BOX_NV);
  const run=3.75,R=3.1,L=Math.hypot(R,run),an=Math.atan2(R,run);for(const q of[-1,1])W.tilt(0,2*h-.575+R/2,q*run/2,w+.3,.16,L,q*an,6);
  const pu=-w2+1+2*c.pisos[0].f.indexOf('u');
  return{sp,wp:[[pu,0,d2+1.6],[pu,0,d2-1.3],[1,0,0],[-2.9,0,-1.2],[-3.3,.6,-2.4],[-.3,h,-2.4],[1,h,0]],puerta:[pu,0,d2+1.6]};
}
