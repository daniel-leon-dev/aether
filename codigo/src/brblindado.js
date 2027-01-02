// Camión blindado del dinero (Batalla real): cada pocos minutos sale un furgón acorazado que recorre las carreteras de la
// isla solo. Aguanta mucho (las explosiones le hacen poco, como a un tanque). Si lo revientas suelta una caja con armas
// buenas y raras, y quien le ha dado se lleva oro. Sale en el mapa grande (M) como un cuadro dorado con $.
// Solo en partidas de un jugador: en red el otro ordenador no tendría el camión.
import {THREE,rand} from './util.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {TIPOS_V,conduce} from './vehiculos.js';
import {cargaAerea,armaNueva} from './botin.js';

export const BLINDADO={primero:150,cada:240,max:3,hp:5000,vel:17,oro:400};
const BUENAS=['awp','interv','m250','scar','orion'];
const gris=new THREE.MeshStandardMaterial({color:'#4d5359',metalness:.75,roughness:.45});
const oro=new THREE.MeshStandardMaterial({color:'#d6a93a',metalness:.9,roughness:.3,emissive:'#4a3208',emissiveIntensity:.4});
const luz=new THREE.MeshBasicMaterial({color:'#ffb020',toneMapped:false});
const caja=(g,m,x,y,z,w,h,d)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=true;g.add(b);return b;};

// planchas de blindaje, franja dorada y una baliza encima del modelo de la furgoneta
function acoraza(v){const T=v.T,G=new THREE.Group(),L=T.largo,A=T.ancho,C=T.cuerpo;
  // la pintura de la furgoneta pasa a gris acorazado
  const PINTURA=['#f2f0e8','#d9c25a','#4a6f9a','#8a8f94','#b23a30'].map(c=>new THREE.Color(c).getHex());
  v.m.traverse(o=>{const m=o.isMesh&&o.material;if(m?.color&&!Array.isArray(m)&&PINTURA.some(h=>Math.abs(h-m.color.getHex())<3||new THREE.Color(h).convertSRGBToLinear().getHex()===m.color.getHex()))o.material=gris;});
  for(const s of[-1,1]){caja(G,gris,s*(A/2+.04),C*.55,-.2,.08,C*.75,L*.82);caja(G,oro,s*(A/2+.09),C*.5,-.2,.03,.16,L*.8);
    for(let i=0;i<4;i++)caja(G,gris,s*(A/2+.1),C*.55,-L*.32+i*L*.2,.04,.05,.05);}
  caja(G,gris,0,C*.45,L/2+.06,A*.95,C*.45,.12);caja(G,gris,0,C*.45,-L/2-.06,A*.95,C*.6,.12);
  const b=caja(G,luz,0,2.35,.9,.42,.26,.42);caja(G,gris,0,2.16,-.4,A*.7,.12,L*.5);G.userData.baliza=b;G.traverse(o=>{o.userData.keep=1;});v.m.add(G);v.coraza=G;}

export const Blindado={
  start(g){const br=g.br;br.blindado={sig:BLINDADO.primero,n:0,v:null};},
  paso(g,dt,live,BR,Vehiculo){const br=g.br,B=br.blindado;if(!B||g.net||!live||br.gue)return;
    if(!B.v){if(B.n<BLINDADO.max&&br.t>=B.sig)this.sale(g,Vehiculo);return;}
    const v=B.v;
    if(v.roto){this.revienta(g,BR);return;}
    if(v.coraza){const k=.5+.5*Math.sin(g.t*9);v.coraza.userData.baliza.scale.setScalar(.8+.4*k);}
    if(v.ard>0)return;
    // por la carretera, de punto en punto; al llegar al final da la vuelta
    const P=B.ruta;let q=P[B.i];if(Math.hypot(q[0]-v.pos.x,q[1]-v.pos.z)<10){B.i+=B.dir;if(B.i<0||B.i>=P.length){B.dir*=-1;B.i+=B.dir*2;}q=P[B.i];}
    const d=this.conduce(g,v,{x:q[0],z:q[1]},dt);
    const I=v.in;I.freno=false;if(d>3&&I.th<.5)I.th=.5;if(Math.abs(v.v)>BLINDADO.vel)I.th=0;
    // si se queda atascado mucho rato, reaparece en otro tramo
    B.vuelco=Math.abs(v.roll||0)>.7||Math.abs(v.pitch||0)>.6?(B.vuelco||0)+dt:0;
    if((v.atascos||0)>=3||B.vuelco>2){v.atascos=0;B.vuelco=0;v.roll=v.pitch=0;this.coloca(g,v,B);}
    if((B.claxon-=dt)<=0){B.claxon=rand(6,10);if(g.p.pos.distanceTo(v.pos)<260)sfx.horn?.(false);}},
  sale(g,Vehiculo){const br=g.br,B=br.blindado;
    const L=br.G.carreteras.filter(c=>c.P.length>12);if(!L.length){B.n=BLINDADO.max;return;}
    const v=new Vehiculo(g,'furgo',0,0,0,br.veh.length+1);v.T={...TIPOS_V.furgo,n:'Camión blindado',hp:BLINDADO.hp,blindado:1,vmax:BLINDADO.vel+3};
    v.hp=v.T.hp;v.gas=1e9;v.blindado=true;acoraza(v);br.veh.push(v);
    // lo lleva un conductor que no se ve ni se puede matar: nadie puede subirse, solo reventarlo
    const chofer={name:'Camión blindado',team:-7,pos:v.pos,k:0,hs:0,gold:0,streak:0,multi:0,lastK:-9,alive:true,blindado:1};
    Object.defineProperty(v,'conductor',{get(){return this.roto?null:chofer;}});v.libre=()=>-1;v.sube=()=>false;
    B.v=v;B.n++;B.claxon=3;B.carr=L;this.coloca(g,v,B);
    g.ui.toast('¡Un camión blindado lleno de dinero recorre la isla! Búscalo en el mapa (M)');sfx.beep(true);},
  // elige una carretera y lo pone en uno de sus puntos, mirando hacia el siguiente
  coloca(g,v,B){const c=B.carr[Math.random()*B.carr.length|0],P=c.P,i=1+(Math.random()*(P.length-2)|0);B.ruta=P;B.i=i;B.dir=Math.random()<.5?1:-1;
    const a=P[i],b=P[i+B.dir]||P[i-B.dir];v.pos.set(a[0],g.w.suelo(a[0],900,a[1])+.2,a[1]);v.yaw=Math.atan2(b[0]-a[0],b[1]-a[1])*(P[i+B.dir]?1:-1);v.v=0;v.vy=0;v.coloca();v.cajasPon(g);},
  // reventado: caja con armas buenas y oro para quien le haya dado o estuviera cerca
  revienta(g,BR){const br=g.br,B=br.blindado,v=B.v,p=g.p;B.v=null;B.sig=br.t+BLINDADO.cada;
    const L=cargaAerea(Math.random);for(let i=0;i<2;i++){const id=BUENAS[Math.random()*BUENAS.length|0];L.push({k:'arma',a:{...armaNueva(id,0),cfg:{optic:id==='awp'||id==='interv'?'x8':'x4'}}});}
    BR.dejaCaja(g,{x:v.pos.x+Math.cos(v.yaw)*3.5,y:v.pos.y+2,z:v.pos.z-Math.sin(v.yaw)*3.5},L,'Camión blindado','#d6a93a',5e6+B.n*64);
    const mio=v.ultimo===p||v.tocoP>br.t-30;
    if(mio){p.gold=(p.gold||0)+BLINDADO.oro;g.ui.toast(`¡Camión blindado reventado! +${BLINDADO.oro} de oro y una caja de armas buenas`);sfx.charge?.();}
    else g.ui.toast('Alguien ha reventado el camión blindado · ha dejado una caja de armas buenas');},
  conduce(g,v,m,dt){return conduce(g,v,m,dt);},
  // los disparos del jugador lo marcan: si revienta en menos de 30 s, el oro es suyo
  toca(g,v,by){if(v.blindado&&by===g.p)v.tocoP=g.br.t;},
  limpia(g){const B=g.br?.blindado;if(B)B.v=null;}
};
