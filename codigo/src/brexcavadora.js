// La excavadora de la Batalla real: lenta y dura, de orugas.
// - Sale a las afueras de algunos pueblos (dos en el mapa grande, una en el pequeño). Los bots no la conducen.
// - Al avanzar tira los muros y árboles que tiene delante: se abre camino por dentro de las casas.
// - Clic: golpe con la cuchara. Tira muros y árboles (también altos), hace daño a quien pille y destroza coches.
// En red: los derribos ya viajan solos ('bderribo' en brdanos.js), el daño a gente y coches como siempre;
// el golpe de cuchara se avisa con 'bex' para que el otro vea el brazo moverse.
import {THREE,clamp,lerp,rand} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {Co,dado} from './coop.js';
import {AGUA} from './isla.js';
import {destruye} from './brdanos.js';
import {Red} from './brred.js';

export const EXCAVADORA={golpe:1.3,alcance:3.4,radio:2.7,dano:95,coche:550,frente:1.1};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),CAJAS=[];
// pose del brazo: reposo y golpe (subido, luego abajo)
const REPOSO=[-.55,1.25,.6],ARRIBA=[-1.05,.55,-.3],ABAJO=[.12,.95,1.45];

export const Excavadoras={
  // a las afueras de pueblos normales, en llano (igual en los dos ordenadores: va después de los tanques)
  pon(g,Vehiculo){const br=g.br,w=g.w,G=br.G,r=dado(br.sem+107),n=(br.km===2?1:br.km===4?1:2),L=G.pueblos.filter(p=>!p.mil);let hechos=0;
    for(let k=0;k<240&&hechos<n&&L.length;k++){const p=L[(r()*L.length)|0],a=r()*6.283,d=(p.R||40)*(.7+r()*.5),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=w.h(x,z);
      if(y<AGUA+1||Math.abs(w.suelo(x,y+14,z)-y)>.1||!w.free(x,y+.1,z,4,3.2))continue;
      if([[3,3],[-3,3],[3,-3],[-3,-3],[0,4],[0,-4]].some(([u,v])=>Math.abs(w.h(x+u,z+v)-y)>.5)||br.veh.some(v=>Math.hypot(v.pos.x-x,v.pos.z-z)<12))continue;
      const v=new Vehiculo(g,'excavadora',x,z,r()*6.283,br.veh.length+1);v.gas=100;br.veh.push(v);hechos++;}
    if(g.net)Object.assign(Co.rx,this.rx);},
  // quien conduce: abre paso y da golpes con la cuchara
  conduce(g,v,p,dt,live){if(!live||v.roto)return;const K=g.keys;
    if(Math.abs(v.v)>.4||K.KeyW)this.empuja(g,v,p);
    if(K.M1&&!(v.golpeT>0)){this.golpe(g,v);if(g.net)net.manda({t:'bex',i:v.id});}
    if(v.golpeT>0&&!v.dio&&v.golpeT<EXCAVADORA.golpe*.5){v.dio=1;this.cuchara(g,v,p);}},
  // lo que hay justo delante de la pala (o del tanque, desde br.js) cae al pasar: muros, árboles y piezas del paisaje
  empuja(g,v,p){const atras=v.v<-.2;if(atras&&!v.T.tanque)return;// marcha atrás: la excavadora no tira nada; el tanque, lo de detrás
    const s=Math.sin(v.yaw),c=Math.cos(v.yaw),d=(v.T.largo/2+(v.T.tanque?.9:EXCAVADORA.frente))*(atras?-1:1),x=v.pos.x+s*d,z=v.pos.z+c*d;
    let n=0;for(const b of g.w.near(x,z,2.6,CAJAS)){if(!(b.muro||b.arbol||b.prop)||b.destruido)continue;if(b.y1<v.pos.y+.3||b.y0>v.pos.y+3.6)continue;
      const qx=clamp(x,b.x0,b.x1),qz=clamp(z,b.z0,b.z1);if(Math.hypot(qx-x,qz-z)>1.7)continue;destruye(g,b);n++;}
    if(n){v.v*=v.T.tanque?.9:.7;sfx.impact?.(v0.set(x,v.pos.y+1,z),'metal');sfx.madera?.(v0,1);if(p)p.shake=Math.min(1.4,(p.shake||0)+.5);}},
  // cualquier coche que vaya deprisa rompe las vallas de madera de los campos que tiene delante
  vallas(g,v){const s=Math.sin(v.yaw),c=Math.cos(v.yaw),sg=v.v<0?-1:1,d=(v.T.largo||4)/2+.9,an=(v.T.ancho||2)/2,x=v.pos.x+s*d*sg,z=v.pos.z+c*d*sg;
    let n=0;for(const b of g.w.near(x,z,an+2,CAJAS)){if(!b.prop?.valla||b.prop.roto)continue;if(b.y1<v.pos.y-.2||b.y0>v.pos.y+2.5)continue;
      // distancia de la caja al frontal del coche (de lado a lado)
      let mejor=1e9;for(const k of[-1,-.5,0,.5,1]){const px=x+c*an*k,pz=z-s*an*k;mejor=Math.min(mejor,Math.hypot(clamp(px,b.x0,b.x1)-px,clamp(pz,b.z0,b.z1)-pz));}
      if(mejor>.9)continue;destruye(g,b);n++;}
    if(n){v.v*=.82;sfx.madera?.(v0.set(x,v.pos.y+.8,z),1);this.astillas(g,v0);}},
  astillas(g,o){for(let k=0;k<12;k++)g.fx.trozo?.(2,[o.x+rand(-.6,.6),o.y+rand(-.3,.4),o.z+rand(-.6,.6)],[rand(-3,3),rand(1.5,4.5),rand(-3,3)],rand(.05,.14),rand(1.2,2.2),k%3?'#8a6342':'#c9a27a',o.y-.8);},
  golpe(g,v){v.golpeT=EXCAVADORA.golpe;v.dio=0;sfx.monta?.(v.pos);},
  // la cuchara cae delante: muros, árboles, gente y coches
  cuchara(g,v,p){const s=Math.sin(v.yaw),c=Math.cos(v.yaw),d=v.T.largo/2+EXCAVADORA.alcance,x=v.pos.x+s*d,z=v.pos.z+c*d,y=g.w.suelo(x,v.pos.y+4,z),R=EXCAVADORA.radio,o=V(x,y+.5,z);
    for(const b of g.w.near(x,z,R+2,CAJAS)){if(!(b.muro||b.arbol||b.prop)||b.destruido)continue;if(b.y1<y-.5||b.y0>y+7)continue;const qx=clamp(x,b.x0,b.x1),qz=clamp(z,b.z0,b.z1);if(Math.hypot(qx-x,qz-z)<=R)destruye(g,b);}
    for(const e of g.ents){if(!e.alive||e===p||e.veh===v||e.fase||e.zbr&&g.net&&!net.host)continue;if(Math.hypot(e.pos.x-x,e.pos.z-z)>R||Math.abs(e.pos.y-y)>3)continue;
      if(!e.rem&&!e.aj)e.vel?.set(s*6,5,c*6);g.damage(e,EXCAVADORA.dano,p,false,o,{name:'Excavadora',dmg:EXCAVADORA.dano});}
    for(const q of g.br.veh){if(q===v||q.roto||Math.hypot(q.pos.x-x,q.pos.z-z)>R+(q.T.ancho||2)/2||Math.abs(q.pos.y-y)>4)continue;q.dano(g,EXCAVADORA.coche,p);if(g.net)Red.danoCoche(g,q,EXCAVADORA.coche);sfx.impact?.(q.pos,'metal');}
    sfx.impact?.(o,'metal');sfx.boom?.(o);p.shake=Math.min(2,(p.shake||0)+.9);this.polvo(g,o);},
  polvo(g,o){for(let k=0;k<18;k++)g.fx.smoke.add(o.x+rand(-1.2,1.2),o.y,o.z+rand(-1.2,1.2),rand(-2,2),rand(.8,2.6),rand(-2,2),.55,.48,.38,.8,rand(.8,1.6),rand(1.4,2.6),0,.4);
    for(let k=0;k<10;k++)g.fx.trozo?.(3,[o.x,o.y+.3,o.z],[rand(-4,4),rand(3,7),rand(-4,4)],rand(.1,.25),rand(1,2),k%2?'#6b5a44':'#8a7a62',o.y-.5);},
  // el brazo de todas las excavadoras: reposo, o subir y bajar si están dando un golpe
  paso(g,dt){for(const v of g.br.veh){if(!v.T.excava||!v.m)continue;const u=v.m.userData;let P=REPOSO;
      if(v.golpeT>0){v.golpeT-=dt;const k=1-v.golpeT/EXCAVADORA.golpe;P=k<.4?mezcla(REPOSO,ARRIBA,k/.4):k<.6?mezcla(ARRIBA,ABAJO,(k-.4)/.2):mezcla(ABAJO,REPOSO,(k-.6)/.4);
        if(g.p.veh!==v&&k>=.5&&!v.vio){v.vio=1;const s=Math.sin(v.yaw),c=Math.cos(v.yaw),d=v.T.largo/2+EXCAVADORA.alcance;this.polvo(g,v0.set(v.pos.x+s*d,g.w.suelo(v.pos.x+s*d,v.pos.y+4,v.pos.z+c*d)+.4,v.pos.z+c*d));}
        if(v.golpeT<=0)v.vio=0;}
      u.brazo.rotation.x=lerp(u.brazo.rotation.x,P[0],Math.min(1,dt*14));u.palo.rotation.x=lerp(u.palo.rotation.x,P[1],Math.min(1,dt*14));u.cubo.rotation.x=lerp(u.cubo.rotation.x,P[2],Math.min(1,dt*14));}},
  aviso(g,p){const v=p.veh;if(!v?.T.excava||p.asi!==0)return null;return(v.golpeT>0?'Golpeando…':'<kbd>Clic</kbd> Golpe con la cuchara')+' · Tira muros y árboles al avanzar · <kbd>F</kbd>Bajar';},
  mapa(g,x,P,lw){for(const v of g.br.veh){if(!v.T.excava||v.roto)continue;const[a,c]=P(v.pos.x,v.pos.z),q=lw>1.5?7:5;x.save();x.translate(a,c);x.rotate(-v.yaw+Math.PI);
      x.fillStyle='#e3a51c';x.strokeStyle='#1c1d1e';x.lineWidth=1.4;x.fillRect(-q*.6,-q*.7,q*1.2,q*1.4);x.strokeRect(-q*.6,-q*.7,q*1.2,q*1.4);x.fillRect(-q*.12,q*.7,q*.24,q*.7);x.strokeRect(-q*.12,q*.7,q*.24,q*.7);x.restore();}},
  rx:{bex(g,R,m){const v=g.br?.veh.find(x=>x.id===m.i);if(v?.T.excava&&!(v.golpeT>0))Excavadoras.golpe(g,v);}}
};
const mezcla=(a,b,k)=>{const e=k*k*(3-2*k);return[lerp(a[0],b[0],e),lerp(a[1],b[1],e),lerp(a[2],b[2],e)];};
