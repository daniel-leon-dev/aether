// Trampas eléctricas de las avenidas: se pagan, sueltan una cortina de rayos un rato y luego se recargan.
// Las bajas las decide el ordenador de quien la ha encendido, igual que con los disparos; el otro solo la ve.
import {THREE,rand,clamp} from './util.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PRECIO=1000,DURA=18,CARGA=32,A=1.9; // A: media anchura entre los postes
const SITIOS=[[0,-26,0],[0,27,0],[27,0,1],[-27,0,1]]; // ultimo numero: 1 si cruza una avenida que va de lado
const s={name:'Trampa eléctrica',trampa:1,sil:1};
const toca=(t,q)=>{const a=t.gz?q.z-t.z:q.x-t.x,b=t.gz?q.x-t.x:q.z-t.z;return Math.abs(a)<A&&Math.abs(b)<.75&&q.y<2;};
export const Tr={
  // al construir el mapa: dos postes en el hueco libre mas cercano, antes de calcular los caminos
  coloca(W){W.trampas=[];for(const[x0,z0,gz]of SITIOS){let b=null;for(let r=0;r<11&&!b;r+=.5)for(let i=0;i<16&&!b;i++){const a=i*Math.PI/8,x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if((gz?Math.abs(z):Math.abs(x))>4.6)continue;if(W.clear(x,z,gz?2.4:6,gz?6:2.4))b=[x,z];}
    if(!b)continue;for(const k of[-1,1]){const x=b[0]+(gz?0:k*(A+.25)),z=b[1]+(gz?k*(A+.25):0);W.B(x,0,z,.6,.22,.6,'hormigon',{tint:[.7,.68,.64]});W.B(x,.22,z,.3,2.5,.3,'metal',{tint:[.4,.42,.5]});for(const y of[.9,1.5,2.1])W.B(x,y,z,.42,.12,.42,'laton',{nc:1});}W.trampas.push({x:b[0],z:b[1],gz});}},
  empieza(g){for(const t of g.w.trampas||[]){t.st='lista';t.t=0;t.mio=false;t.luces=[-1,1].map(k=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),new THREE.MeshBasicMaterial({color:'#4ae08a',toneMapped:false}));m.position.set(t.x+(t.gz?0:k*(A+.25)),2.86,t.z+(t.gz?k*(A+.25):0));g.w.scene.add(m);return m;});}},
  cerca(g){const p=g.p.pos;if(p.y>1.5||p.y<-1)return null;const i=(g.w.trampas||[]).findIndex(t=>[-1,1].some(k=>Math.hypot(p.x-t.x-(t.gz?0:k*(A+.25)),p.z-t.z-(t.gz?k*(A+.25):0))<1.6));return i<0?null:{t:'trampa',i,p:PRECIO};},
  texto(g,b){const t=g.w.trampas[b.i];return t.st==='lista'?['Encender la trampa eléctrica',PRECIO]:[t.st==='viva'?'¡Cuidado, está encendida!':`La trampa se recarga: ${Math.ceil(t.t)} s`,0];},
  enciende(g,i,mio){const t=g.w.trampas?.[i];if(!t||t.st!=='lista')return;t.st='viva';t.t=DURA;t.mio=mio;t.gol=0;sfx.charge();if(mio&&g.net)net.manda({t:'ze',i});},
  paso(g,dt){const p=g.p;for(const t of g.w.trampas||[]){if(t.t>0)t.t-=dt;if(t.t<=0&&t.st!=='lista'){t.st=t.st==='viva'?'carga':'lista';t.t=t.st==='carga'?CARGA:0;}
      const c=t.st==='lista'?'#4ae08a':t.st==='viva'?'#9fd8ff':'#ff5a3a';if(t.c!==c){t.c=c;for(const m of t.luces)m.material.color.set(c);}
      if(t.st!=='viva')continue;
      t.ra=(t.ra||0)-dt;if(t.ra<=0){t.ra=.055;const y=rand(.3,2.6),[a,b]=t.luces;g.fx.bolt(V(a.position.x,y,a.position.z),V(b.position.x,clamp(y+rand(-.5,.5),.2,2.7),b.position.z));if(Math.random()<.35)g.fx.spark.add(t.x+(t.gz?0:rand(-A,A)),.1,t.z+(t.gz?rand(-A,A):0),rand(-1,1),rand(1,3),rand(-1,1),.6,1.1,1.8,1,.06,.4,7);if(Math.random()<.3)sfx.arc(V(t.x,1.2,t.z));if(g.fx.li<14)g.fx.lamp(V(t.x,1.5,t.z),'#7fc4ff',22);}
      t.gol-=dt;if(t.gol>0||g.state!=='play')continue;t.gol=.25;
      if(t.mio)for(const e of[...g.ents])if(e.z&&e.alive&&!(e.sube>.3)&&toca(t,e.pos)){g.fx.bolt(V(e.pos.x,2.4,e.pos.z),V(e.pos.x,.6,e.pos.z));g.damage(e,e.jefe?e.max*.015:e.max*.5+1,p,false,e.pos,s);}
      if(p.alive&&toca(t,p.pos)&&!(t.pe>g.t)){t.pe=g.t+.5;g.damage(p,20,p,false,V(t.x,1,t.z),s);}}},
  // mejora «Recarga eléctrica»: al empezar a recargar, una descarga alrededor
  recarga(g){const p=g.p,z=g.z,r=p.reload>0;if(r&&!z.reA&&z.per.chispa&&p.alive&&!(z.chT>g.t)){z.chT=g.t+3;const y=p.pos.y+1.1;sfx.arc();g.fx.lamp(V(p.pos.x,y,p.pos.z),'#7fc4ff',50);for(let i=0;i<24;i++){const a=i/24*6.283;g.fx.spark.add(p.pos.x+Math.cos(a)*.6,y-.7,p.pos.z+Math.sin(a)*.6,Math.cos(a)*9,rand(0,1.5),Math.sin(a)*9,.5,1.1,2,1,.08,.4,3);}
      for(const e of[...g.ents])if(e.z&&e.alive&&Math.abs(e.pos.y-p.pos.y)<1.8&&e.pos.distanceTo(p.pos)<4.5){g.fx.bolt(V(p.pos.x,y,p.pos.z),V(e.pos.x,e.pos.y+1.1,e.pos.z));g.damage(e,70+z.ronda*28,p,false,p.pos,{name:'Recarga eléctrica',trampa:1,sil:1});}}z.reA=r;}
};
