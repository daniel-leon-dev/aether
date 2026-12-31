// Modos con objetivo: Dominio (dom), Buscar y destruir (sd), Capturar la bandera (ctf) y Rey de la colina (rey).
// Entre dos por wifi lo decide todo el anfitrión, que manda el estado; el invitado solo lo pinta y dice si mantiene la F.
import {Ta} from './tacticas.js';
import {THREE,clamp,rand,pick,angDiff} from './util.js';
import {S,save} from './save.js';
import {sfx,listener} from './audio.js';
import {glowTex} from './textures.js';
import {bases,puntos,colinas,lado,mira} from './nacer.js';
import {conObjetivo} from './modos.js';
import {net,giro} from './duelo.js';
import {Ra} from './rachas.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),fin=Number.isFinite,r2=x=>+x.toFixed(2);
const hip=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),junto=(e,p,r)=>hip(e.pos,p)<r&&Math.abs(e.pos.y-p.y)<1.8;
const COL=['#4f9dff','#ff5b47'],GRIS='#e6e9f0';
// Dominio
const RADIO=3.6,TOMA=10,CADA=5,META_DOM=200;
// Buscar y destruir
const RONDA=120,MECHA=45,PONE=5,QUITA=7.5,ZONA=3;
// Rey de la colina: una zona que cambia de sitio cada minuto; quien la tenga solo suma un punto por segundo
const RADIO_REY=6.5,MUEVE=60,AVISO=10,META_REY=150,ORO_CADA=10;
// Bandera
const META_CTF=3,VUELVE=30;
export const CASA=0,LLEVA=1,SUELO=2,PUESTA=3,FUERA=4;
const ORO={colina:80,toma:300,neutral:100,roba:150,devuelve:150,captura:600,pone:400,quita:600,portador:200};
// lo que suma cada cosa para las rachas; una baja vale 1
const RACHA={colina:0,toma:1,neutral:1,roba:1,devuelve:1,captura:3,pone:2,quita:3,portador:1};
const nom=e=>e.player?net.nombre():e.name;
const letra=i=>'ABC'[i],de=(g,n)=>g.ents.find(e=>e.ni===n)||null;

// ---------- piezas ----------
function banderin(c){
  const g=new THREE.Group(),m=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,2.6,8),new THREE.MeshStandardMaterial({color:'#c9ced8',metalness:.8,roughness:.35}));
  m.position.y=1.3;g.add(m);
  const t=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.72,10,4).translate(.6,0,0),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
  t.position.y=2.2;g.add(t);g.userData={tela:t,base:t.geometry.attributes.position.array.slice()};return g;
}
function ondea(b,t){const p=b.userData.tela.geometry.attributes.position,q=b.userData.base;for(let i=0;i<p.count;i++){const x=q[i*3];p.setZ(i,Math.sin(x*5-t*6)*.12*x);p.setY(i,q[i*3+1]+Math.sin(x*3-t*4)*.03*x);}p.needsUpdate=true;}
function anillo(r,c){
  const g=new THREE.Group(),o={color:c,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide};
  const a=new THREE.Mesh(new THREE.RingGeometry(r-.13,r,56).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({...o,opacity:.85})),
    b=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.55,56,1,true).translate(0,.27,0),new THREE.MeshBasicMaterial({...o,opacity:.13}));
  a.position.y=.07;g.add(a,b);g.userData.m=[a.material,b.material];return g;
}
// columna de luz para ver la colina desde lejos
function haz(){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,46,20,1,true).translate(0,23,0),new THREE.MeshBasicMaterial({color:GRIS,transparent:true,opacity:.16,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));
  m.userData.m=[m.material];return m;
}
function maletin(){
  const g=new THREE.Group(),n=new THREE.MeshStandardMaterial({color:'#2b3038',metalness:.5,roughness:.5}),y=new THREE.MeshStandardMaterial({color:'#c8954a',metalness:.7,roughness:.35});
  const p=(w,h,d,x,Y,z,m)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,Y,z);g.add(q);};
  p(.56,.2,.38,0,.1,0,n);for(const x of[-.2,.2])p(.05,.22,.4,x,.11,0,y);p(.22,.05,.16,0,.22,0,y);
  const l=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#ff3a20',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));l.position.y=.32;l.scale.setScalar(.5);g.add(l);g.userData.luz=l;return g;
}

export const O={
  start(g){
    g.o=null;if(!conObjetivo(g.mode))return;
    const q=puntos(g.w),o=g.o={m:g.mode,ronda:1,cam:0,fin:0,q,P:[],B:[],b:null,Z:[],t:0,ac:0,grupo:new THREE.Group()};
    g.w.scene.add(o.grupo);
    g.limit=o.m==='rey'?META_REY:o.m==='dom'?META_DOM:o.m==='ctf'?META_CTF:g.net?4:S.set.rondas||4;
    o.total=g.time;
    if(o.m==='dom')o.P=q.dominio.map((n,i)=>{const p={n,p:V(n.x,n.y,n.z),id:letra(i),due:-1,q:0,eq:-1,an:anillo(RADIO,GRIS),ba:banderin(GRIS)};for(const x of[p.an,p.ba]){x.position.copy(p.p);o.grupo.add(x);}return p;});
    if(o.m==='rey'){o.S=colinas(g.w);o.h={i:0,sig:1,t:MUEVE,due:-1,lucha:false,an:anillo(RADIO_REY,GRIS),otra:anillo(RADIO_REY,GRIS),haz:haz()};o.grupo.add(o.h.an,o.h.otra,o.h.haz);}
    if(o.m==='ctf')o.B=[0,1].map(t=>{const f={t,est:CASA,q:null,p:V(),base:V(),t0:0,an:anillo(1.7,COL[t]),ba:banderin(COL[t])};o.grupo.add(f.an,f.ba);return f;});
    if(o.m==='sd'){o.Z=q.zonas.map((n,i)=>{const z={n,p:V(n.x,n.y,n.z),id:letra(i),an:anillo(ZONA,GRIS)};z.an.position.copy(z.p);o.grupo.add(z.an);return z;});o.b={est:SUELO,q:null,p:V(),t:0,ma:maletin()};o.grupo.add(o.b.ma);}
    this.pon(g);
  },
  // todo a su sitio al empezar una ronda o la segunda parte
  pon(g){
    const o=g.o;o.t=0;o.fin=0;o.art=null;
    if(o.m==='sd')g.time=RONDA;else if(o.ronda===2)g.time=o.total/2;
    for(const p of o.P){p.due=-1;p.q=0;p.eq=-1;}
    if(o.h)Object.assign(o.h,{i:0,sig:1%o.S.length,t:MUEVE,due:-1,lucha:false,tic:0,oro:0,aviso:0});
    for(const f of o.B){const n=o.q.banderas[lado(g,f.t)];f.base.set(n.x,n.y,n.z);f.p.copy(f.base);f.est=CASA;f.q=null;f.t0=0;f.an.position.copy(f.base);}
    if(o.b){const n=o.q.bomba;Object.assign(o.b,{est:SUELO,q:null,t:0});o.b.p.set(n.x,n.y,n.z);o.plan=Math.random()*2|0;}
    for(const e of g.ents)Object.assign(e,{us:0,usa:'',quiere:false,quieto:0,obQ:0,obi:-1,obP:null,obT:0});
  },
  ronda(g,n){
    const o=g.o;o.ronda=n;o.cam=(n-1)&1;
    for(const q of g.nades)q.m.removeFromParent();g.nades.length=0;Ta.limpia(g);g.caidos=[];
    this.pon(g);
    for(const e of g.ents){e.alive=false;if(e.rem)e.sn.length=0;}
    for(const e of g.ents)if(e.aj)e.ch.root.visible=false;else if(!e.rem){g.spawn(e,true);if(!e.player)Object.assign(e,{see:false,espera:0,burst:0,cool:0,lastT:-99,alert:-99,loud:-9,visto:-9,ng:g.t+8});}
    const p=g.p;p.reload=0;p.cool=0;p.cu=null;g.ui.weapon(p);g.ui.banda('');g.state='count';g.count=o.m==='sd'?4.99:3.99;
    if(g.net&&net.host)this.foto(g);
  },
  ataca:g=>g.o.cam^(g.gira|0),
  papel(g){const o=g.o;return o.m==='sd'?this.ataca(g)===0?'Atacas: pon la bomba en A o en B':'Defiendes: que no pongan la bomba':o.m==='dom'?'Toma y conserva las banderas':o.m==='rey'?'Quedaos en la colina y echad al rival':'Roba su bandera y tráela a tu base';},
  titulo(g){const o=g.o;return o.m==='sd'?`Ronda ${o.ronda} · ${g.scores.join(' a ')}`:o.ronda===2?`Segunda parte · ${g.scores.join(' a ')}`:'';},

  // ---------- cada fotograma ----------
  update(g,dt){
    const o=g.o,h=!g.net||net.host;
    if(g.state==='play'){
      if(o.fin>0){o.fin-=dt;for(const e of g.ents)e.us=0,e.usa='';if(o.fin<=0){if(!h)o.fin=.01;else if(o.acaba){o.fin=9;g.finish();return;}else this.ronda(g,o.ronda+1);}}
      else{
        o.t+=dt;g.time=Math.max(0,g.time-dt);
        const s=Math.ceil(g.time);if(s!==o.seg){o.seg=s;if(s<=10&&s>0&&o.b?.est!==PUESTA)sfx.beep(false);}
        for(const e of g.ents)if(!g.net||net.host||e.player)this.manos(g,e,dt);
        if(h)this[o.m](g,dt);
        else if(o.b?.est===PUESTA)g.time=o.b.t=Math.max(0,o.b.t-dt);
        for(const e of g.ents)if(e.obT&&g.t>e.obT){e.obT=0;if(!e.player&&!e.rem){e.path=null;e.quieto=0;}}
      }
      if(g.net&&h&&g.state==='play'&&(o.ac+=dt)>.1)this.foto(g);
    }
    this.pinta(g,dt);
  },
  // poner o quitar la bomba: hay que mantener la F (los bots tienen su propio criterio)
  manos(g,e,dt){
    const o=g.o,b=o.b;if(!b||!e.alive){e.us=0;e.usa='';return;}
    const a=b.est===LLEVA&&b.q===e&&o.Z.some(z=>junto(e,z.p,ZONA))?'pone':b.est===PUESTA&&e.team===1-this.ataca(g)&&junto(e,b.p,1.9)?'quita':'';
    e.puede=a;
    if(e.player)e.quiere=!!g.keys.KeyF;else if(e.rem)e.quiere=!!e.usaF;
    else e.quiere=a==='pone'?o.Z.some(z=>junto(e,z.p,ZONA*.8))&&(!e.see||g.time<9):a==='quita'&&o.art===e&&(!e.see||b.t<11);
    if(!a||!e.quiere||e.ground===false){e.us=0;e.usa='';return;}
    if(!e.us&&g.cam.position.distanceTo(e.pos)<14)sfx.click(1600,.5,e.player?null:e.pos);
    // Si ambos plazos vencen en este fotograma, solo vale terminar antes de la explosión.
    if(a==='quita'&&(1-e.us)*QUITA>=b.t-1e-9&&b.t<=dt+1e-9)return;
    e.usa=a;e.us=Math.min(1,e.us+dt/(a==='pone'?PONE:QUITA));
  },
  // ---------- Buscar y destruir ----------
  sd(g,dt){
    const o=g.o,b=o.b,A=this.ataca(g),vivos=t=>g.ents.filter(e=>e.team===t&&e.alive),at=vivos(A),df=vivos(1-A);
    if(b.est===LLEVA){if(!b.q.alive){b.p.copy(this.suelo(g,b.q.pos));b.est=SUELO;b.q=null;this.avisa(g,y=>y===A?'Se ha caído la bomba':'El rival ha perdido la bomba');this.cambia(g);}else b.p.copy(b.q.pos);}
    if(b.est===SUELO){const h=at.some(e=>e.player||e.rem),e=at.filter(e=>junto(e,b.p,1.7)&&(e.player||e.rem||!h||o.t>5)).sort((p,q)=>(q.player||q.rem?1:0)-(p.player||p.rem?1:0))[0];if(e){b.est=LLEVA;b.q=e;this.avisa(g,(y,yo)=>y===A&&(e===yo?'Llevas':nom(e)+' lleva')+' la bomba');this.cambia(g);}}
    if(b.est===LLEVA&&(b.q.player||b.q.rem)){const i=o.Z.findIndex(z=>hip(z.p,b.q.pos)<20);if(i>=0&&i!==o.plan){o.plan=i;this.cambia(g);}}
    const u=g.ents.find(e=>e.us>=1);
    if(u?.usa==='pone'){b.est=PUESTA;b.q=null;b.p.copy(u.pos);b.t=g.time=MECHA;u.us=0;this.premio(g,u,'pone','Bomba puesta');this.avisa(g,y=>y===A?'Bomba puesta: defiéndela':'¡Han puesto la bomba! Quítala');sfx.charge();this.cambia(g);}
    else if(u?.usa==='quita'){b.est=FUERA;u.us=0;this.premio(g,u,'quita','Bomba desactivada');return this.gana(g,1-A,'Bomba desactivada');}
    if(b.est===PUESTA){
      if(u?.usa!=='pone'){
        b.t-=dt;
        if(b.t<1e-9)b.t=0;
        g.time=b.t;
      }
      o.art=df.filter(e=>!e.player&&!e.rem).sort((p,q)=>hip(p.pos,b.p)-hip(q.pos,b.p))[0]||null;
      if(b.t<=0){b.est=FUERA;this.revienta(g);return this.gana(g,A,'La bomba ha explotado');}
      if(!df.length)return this.gana(g,A,'Defensores eliminados');
    }else if(!at.length)this.gana(g,1-A,'Atacantes eliminados');
    else if(!df.length)this.gana(g,A,'Defensores eliminados');
    else if(g.time<=0)this.gana(g,1-A,'Se ha acabado el tiempo');
  },
  // la explosion alcanza a los dos equipos
  revienta(g){
    const p=g.o.b.p.clone().setY(g.o.b.p.y+.4);if(g.net)net.manda({t:'oe',k:'boom'});
    g.explode(p,{team:-1,name:'La bomba',alive:false,pos:p,ni:-1,k:0,hs:0,gold:0,streak:0,multi:0,lastK:-9},{dmg:420,rad:9,name:'Bomba'});
  },
  // ---------- Dominio ----------
  dom(g,dt){
    const o=g.o;
    for(const p of o.P){
      const D=[[],[]];for(const e of g.ents)if(e.alive&&e.team>=0&&junto(e,p.p,RADIO))D[e.team].push(e);
      p.lucha=D[0].length>0&&D[1].length>0;
      if(p.lucha)continue;
      const t=D[0].length?0:D[1].length?1:-1;
      if(t<0||t===p.due||(p.eq!==t&&p.q>0)){p.q=Math.max(0,p.q-dt/(t<0?6:3));if(!p.q)p.eq=-1;continue;}
      if(p.eq!==t){p.eq=t;if(p.due>=0)this.avisa(g,y=>y===p.due&&`Están tomando ${p.id}`);}
      p.q+=dt/TOMA*Math.min(2,1+.5*(D[t].length-1));
      if(p.q>=.5&&p.due===1-t){p.due=-1;this.avisa(g,y=>y===t?`${p.id} neutralizada`:`Hemos perdido ${p.id}`);for(const e of D[t])this.premio(g,e,'neutral','Bandera neutralizada',true);this.cambia(g);}
      if(p.q>=1){p.q=0;p.eq=-1;p.due=t;this.avisa(g,y=>y===t?`Tenemos ${p.id}`:`El rival tiene ${p.id}`);if(!t)sfx.beep(true);for(const e of D[t])this.premio(g,e,'toma',`Bandera ${p.id} tomada`);this.cambia(g);}
    }
    if((o.tic=(o.tic||0)+dt)>=CADA){o.tic-=CADA;for(const p of o.P)if(p.due>=0)g.scores[p.due]=Math.min(META_DOM,g.scores[p.due]+1);}
    this.partes(g,Math.max(...g.scores)>=META_DOM,Math.max(...g.scores)>=META_DOM/2);
  },
  // ---------- Rey de la colina ----------
  rey(g,dt){
    const o=g.o,h=o.h;
    h.t-=dt;
    if(h.t<=AVISO&&!h.aviso){h.aviso=1;this.avisa(g,()=>'La colina cambia de sitio en 10 s');}
    if(h.t<=0){h.i=h.sig;h.sig=(h.sig+1)%o.S.length;h.t=MUEVE;h.aviso=0;h.due=-1;h.tic=h.oro=0;this.avisa(g,()=>'¡La colina se ha movido!');sfx.beep(true);this.cambia(g);}
    const c=o.S[h.i],D=[[],[]];for(const e of g.ents)if(e.alive&&e.team>=0&&junto(e,c,RADIO_REY))D[e.team].push(e);
    h.lucha=D[0].length>0&&D[1].length>0;
    const t=h.lucha?-1:D[0].length?0:D[1].length?1:-1;
    if(t>=0&&t!==h.due){h.tic=h.oro=0;this.avisa(g,y=>y===t?'Tenéis la colina':'El rival tiene la colina');if(!t)sfx.beep(true);}
    if(!h.lucha)h.due=t;
    if(t>=0){
      if((h.tic+=dt)>=1){h.tic-=1;g.scores[t]=Math.min(META_REY,g.scores[t]+1);}
      if((h.oro+=dt)>=ORO_CADA){h.oro=0;for(const e of D[t])this.premio(g,e,'colina','Colina defendida',true);}
    }
    this.partes(g,Math.max(...g.scores)>=META_REY,Math.max(...g.scores)>=META_REY/2);
  },
  // ---------- Capturar la bandera ----------
  ctf(g,dt){
    const o=g.o;
    for(const f of o.B){
      const r=1-f.t;
      if(f.est===LLEVA&&!f.q.alive){f.p.copy(this.suelo(g,f.q.pos));f.est=SUELO;f.t0=VUELVE;f.q=null;this.avisa(g,y=>y===f.t?'Nuestra bandera está en el suelo':'Se ha caído su bandera');this.cambia(g);}
      if(f.est===SUELO){
        f.t0-=dt;const e=g.ents.find(e=>e.alive&&e.team===f.t&&junto(e,f.p,1.7));
        if(e||f.t0<=0){f.est=CASA;f.p.copy(f.base);if(e)this.premio(g,e,'devuelve','Bandera devuelta');this.avisa(g,y=>y===f.t?'Nuestra bandera ha vuelto':'Su bandera ha vuelto a su base');this.cambia(g);continue;}
      }
      if(f.est!==LLEVA){
        const e=g.ents.find(e=>e.alive&&e.team===r&&junto(e,f.p,1.7));
        if(e){if(f.est===CASA)this.premio(g,e,'roba','Bandera robada');f.est=LLEVA;f.q=e;e.prot=0;this.avisa(g,(y,yo)=>y===f.t?'¡Nos han robado la bandera!':(e===yo?'Tienes':nom(e)+' tiene')+' su bandera');this.cambia(g);}
      }
      if(f.est===LLEVA){
        f.p.copy(f.q.pos);const m=o.B[r];
        if(junto(f.q,m.base,1.9)&&m.est===CASA){
          const e=f.q;f.est=CASA;f.q=null;f.p.copy(f.base);g.scores[r]++;this.premio(g,e,'captura','¡Bandera capturada!');this.avisa(g,y=>y===f.t?'El rival ha capturado nuestra bandera':'¡Punto! Bandera capturada');sfx.horn(!r);this.cambia(g);
        }
      }
    }
    this.partes(g,Math.max(...g.scores)>=META_CTF,false);
  },
  // descanso a mitad de partida y final
  partes(g,meta,mitad){
    const o=g.o,sc=g.scores;
    if(meta||o.ronda===2&&g.time<=0)return this.cierra(g,y=>[sc[0]===sc[1]?'Empate':sc[y]>sc[1-y]?'Victoria':'Derrota',meta?'Se ha llegado a la puntuación':'Fin del tiempo'],true);
    if(o.ronda===1&&(g.time<=o.total/2||mitad))this.cierra(g,y=>['Descanso',`${sc[y]} a ${sc[1-y]} · cambiáis de lado`],false);
  },
  gana(g,t,por){const o=g.o;g.scores[t]++;const ya=g.scores[t]>=g.limit;this.cierra(g,y=>[y===t?'Ronda ganada':'Ronda perdida',por],ya);sfx.horn(!t);},
  // f recibe el equipo de quien lo va a leer: en bandos distintos, a cada uno le sale lo suyo
  cierra(g,f,ya){const o=g.o;o.fin=ya?2.2:4;o.acaba=ya;g.ui.banda(...f(0));if(g.net){const[x,s]=f(g.riv.team);net.manda({t:'oe',k:'banda',x,s});this.foto(g);}},

  // ---------- avisos y premios ----------
  avisa(g,f){const a=f(0,g.p),b=g.net&&net.host&&f(g.riv.team,g.riv);if(a){g.ui.toast(a);sfx.ui(3);}if(b)net.manda({t:'oe',k:'x',x:b});},
  premio(g,e,k,x,menor){
    const n=ORO[k],r=RACHA[k];
    if(!menor)e.ob=(e.ob||0)+1;e.gold+=n;
    if(e.player){S.gold+=n;save();sfx.coin();g.ui.punto(x,n,r);Ra.suma(g,r);}else if(e.rem)net.manda({t:'oe',k:'oro',n,x,r,m:menor?1:0});
  },
  // al que cae con la bandera o la bomba
  muere(g,e,by){
    const o=g.o;e.us=0;e.usa='';
    e.resp=o.m==='sd'?1e9:e.player?o.m==='ctf'?5:3.5:o.m==='ctf'?rand(5,6):rand(3.5,4.5);
    if((!g.net||net.host)&&by&&by!==e&&g.enemies(by,e)&&by.ni>0&&(o.b?.q===e||o.B.some(f=>f.q===e)))this.premio(g,by,'portador','Portador eliminado');
  },
  suelo(g,p){const n=g.w.nodeAt(p);return n&&(hip(n,p)>1.3||Math.abs(n.y-p.y)>1)?V(n.x,n.y,n.z):p;},
  // ha cambiado algo: los bots se lo replantean, no todos en el mismo instante
  cambia(g){for(const e of g.ents)if(!e.player&&!e.rem&&!e.aj)Object.assign(e,{obT:g.t+rand(.05,.8),meta:null,obQ:0,obi:-1});},

  // ---------- adonde va cada bot ----------
  // firme: no se distrae persiguiendo a nadie. espera: cuanto se queda al llegar
  destino(g,e){
    const o=g.o,W=g.w,T=e.team,eq=g.ents.filter(x=>x.team===T),i=eq.indexOf(e),R=(p,a,b)=>{for(let k=0;k<10;k++){const q=rand(Math.PI*2),r=rand(a,b),n=W.nodeAt(V(p.x+Math.cos(q)*r,p.y,p.z+Math.sin(q)*r));if(n&&hip(n,p)<b+1&&Math.abs(n.y-p.y)<4)return n;}return W.nodeAt(p);};
    if(o.m==='dom'){
      const den=o.P.find(p=>p.due!==T&&junto(e,p.p,RADIO));if(den)return{p:R(den.p,0,2.4),espera:[1.2,2.4]};
      let b=null,m=1e9;
      for(const p of o.P){const j=o.P.indexOf(p),n=eq.filter(x=>x!==e&&x.alive&&(x.player||x.rem?hip(x.pos,p.p)<9:x.obi===j)).length,v=hip(e.pos,p.p)*.7+(p.due===T?p.q>0?-8:32:0)+n*15+rand(9);if(v<m){m=v;b=p;e.obi=j;}}
      return b.due===T?{p:R(b.p,2,10),espera:[2.5,6]}:{p:R(b.p,0,2.2),firme:i%3!==0,espera:[1,2]};
    }
    if(o.m==='rey'){
      // casi todos a la colina; unos pocos se adelantan a la siguiente cuando falta poco
      const h=o.h,dentro=junto(e,o.S[h.i],RADIO_REY),c=o.S[h.t<9&&i%3===0?h.sig:h.i];
      return{p:R(c,0,RADIO_REY-1.6),firme:!dentro&&i%4!==0,espera:dentro?[3,6]:[1,2.5]};
    }
    if(o.m==='ctf'){
      const mia=o.B[T],suya=o.B[1-T];
      if(suya.q===e)return mia.est===CASA?{p:mia.base,firme:1}:{p:R(mia.base,3,9),firme:1,espera:[2,4]};
      const def=i%5===2||i%5===4&&eq.length>4;
      if(mia.est===SUELO&&(def||hip(e.pos,mia.p)<25))return{p:mia.p,firme:1};
      if(mia.est===LLEVA&&(def||suya.est===LLEVA&&i%2===0))return{p:mia.q.pos,firme:1,movil:1};
      if(def)return{p:R(mia.base,2,9),espera:[4,9]};
      if(suya.est===LLEVA)return{p:R(suya.q.pos,1,6),movil:1};
      return{p:suya.p,firme:i%3!==1};
    }
    const b=o.b,A=this.ataca(g),z=o.Z[o.plan];
    if(T===A){
      if(b.est===PUESTA)return{p:R(b.p,3,9),espera:[4,9]};
      if(b.q===e)return{p:z.p,firme:1};
      if(b.est===SUELO){
        const h=eq.some(x=>x.alive&&(x.player||x.rem)),c=eq.filter(x=>x.alive&&!x.player&&!x.rem).sort((p,q)=>hip(p.pos,b.p)-hip(q.pos,b.p));
        // al empezar te dejan cogerla a ti; si no la quieres, va uno
        if(c[0]===e){if(!h||o.t>5)return{p:b.p,firme:1};e.obT=g.t+1;return{p:R(b.p,3,6),espera:[1,1.5]};}
        if(o.t>8)return{p:R(b.p,2,8),espera:[1,3]};
      }
      return{p:R(z.p,2,9),firme:g.time<30,espera:[2,5]};
    }
    if(b.est===PUESTA)return o.art===e?{p:b.p,firme:1}:{p:R(b.p,2,8),espera:[1.5,4]};
    return{p:R(o.Z[(i+o.ronda)%2].p,1,10),espera:[5,12]};
  },
  // la llama route() de los bots; devuelve true si ya ha decidido
  ruta(g,e){
    const c=e.caza,o=g.o;
    if(e.obP&&!e.obQ&&e.obE&&hip(e.pos,e.obP)<1.6){e.obQ=1;e.quieto=g.t+rand(...e.obE);e.path=[];e.meta=null;
      const l=lado(g,e.team),n=g.w.nodeAt(e.pos);e.miraY=n?mira(g.w,n,o.b?.est===PUESTA?bases(g.w)[l]:bases(g.w)[1-l])+rand(-.5,.5):e.yaw;return true;}
    const d=this.destino(g,e);
    if(!d.firme&&(c&&c.alive&&g.t<e.cazaT||e.last&&g.t-e.lastT<5)){e.obP=null;return false;}
    const p=d.p;e.obQ=0;e.obP={x:p.x,y:p.y,z:p.z};e.obE=d.espera||null;e.caza=e.last=null;
    e.meta=d.firme?e.obP:null;e.metaT=g.t+25;if(d.movil)e.obT=g.t+1.4;
    e.run=true;e.path=g.w.path(e.pos,p)||[];e.pi=1;
    // si ya esta encima, no se recalcula el camino en cada fotograma
    if(e.path.length<2)e.quieto=g.t+.5,e.miraY=e.yaw;
    return true;
  },

  // ---------- con otra persona ----------
  foto(g){
    const o=g.o,n=e=>e?e.ni:0;o.ac=0;
    net.manda({t:'o',r:o.ronda,f:r2(Math.max(0,o.fin)),s:g.scores,P:o.P.map(p=>[p.due,r2(p.q),p.eq,p.lucha?1:0]),B:o.B.map(f=>[f.est,n(f.q),r2(f.p.x),r2(f.p.y),r2(f.p.z)]),b:o.b&&[o.b.est,n(o.b.q),r2(o.b.p.x),r2(o.b.p.y),r2(o.b.p.z),r2(o.b.t)],h:o.h&&[o.h.i,o.h.sig,r2(o.h.t),o.h.due,o.h.lucha?1:0]});
  },
  rx(g,m){
    const o=g.o,k=g.gira|0,eq=t=>t<0?-1:Math.min(t,1)^k;if(!o||net.host||g.state==='end')return;
    if((m.r|0)>o.ronda&&m.r<60)this.ronda(g,m.r|0);if((m.r|0)!==o.ronda)return;
    const ok=q=>Array.isArray(q)&&q.every(fin);
    o.fin=clamp(+m.f||0,0,9);if(ok(m.s))g.scores=giro(g,m.s.map(x=>x|0));
    o.P.forEach((p,i)=>{const q=m.P?.[i];if(ok(q)){p.due=eq(q[0]|0);p.q=clamp(q[1],0,1);p.eq=eq(q[2]|0);p.lucha=!!q[3];}});
    const pon=(f,q)=>{if(!ok(q))return;f.est=clamp(q[0]|0,0,4);f.q=q[1]?de(g,q[1]):null;if(f.est===LLEVA&&!f.q)f.est=SUELO;f.p.set(q[2],q[3],q[4]);};
    if(o.h&&ok(m.h)){const h=o.h,n=o.S.length;h.i=clamp(m.h[0]|0,0,n-1);h.sig=clamp(m.h[1]|0,0,n-1);h.t=clamp(m.h[2],0,MUEVE);h.due=eq(m.h[3]|0);h.lucha=!!m.h[4];}
    o.B.forEach((f,i)=>pon(f,m.B?.[i^k]));if(o.b){pon(o.b,m.b);if(fin(m.b?.[5]))o.b.t=m.b[5];}
  },
  evento(g,m){
    if(!g.o||net.host)return;const x=String(m.x||'').slice(0,60);
    if(m.k==='x'){g.ui.toast(x);sfx.ui(3);}
    else if(m.k==='banda'){g.ui.banda(x,String(m.s||'').slice(0,80));sfx.horn(!/perdida|Derrota/.test(x));}
    else if(m.k==='oro'){const n=clamp(m.n|0,0,1000);if(!m.m)g.p.ob=(g.p.ob||0)+1;g.p.gold+=n;S.gold+=n;save();sfx.coin();const r=clamp(m.r|0,0,3);g.ui.punto(x,n,r);Ra.suma(g,r);}
    else if(m.k==='boom'){const p=g.o.b.p.clone();g.fx.boom(p.setY(p.y+.4),false,g.mancha(p));sfx.boom(p);}
  },

  // ---------- en pantalla ----------
  pinta(g,dt){
    const o=g.o,tinta=(a,c)=>{for(const m of a.userData.m)m.color.set(c);};
    for(const p of o.P){const c=p.due<0?GRIS:COL[p.due];if(p.c!==c){p.c=c;tinta(p.an,c);p.ba.userData.tela.material.color.set(c);}ondea(p.ba,g.t+p.p.x);}
    if(o.h){
      const h=o.h,c=o.S[h.i],s=o.S[h.sig],col=h.lucha?(g.t*3%1<.5?'#ffcc33':GRIS):h.due<0?GRIS:COL[h.due];
      h.an.position.set(c.x,c.y,c.z);h.haz.position.set(c.x,c.y,c.z);
      if(h.c!==col){h.c=col;tinta(h.an,col);tinta(h.haz,col);}
      h.haz.material.opacity=.12+Math.sin(g.t*2.5)*.05;
      h.otra.visible=h.t<AVISO;h.otra.position.set(s.x,s.y,s.z);
    }
    for(const f of o.B){
      const q=f.est===LLEVA?f.q:null;ondea(f.ba,g.t+f.t);
      if(q){f.ba.visible=!(q.player&&!g.third);f.ba.position.set(q.pos.x+Math.sin(q.yaw)*.3,q.pos.y+.25,q.pos.z+Math.cos(q.yaw)*.3);f.ba.rotation.set(0,q.yaw+Math.PI/2,0);}
      else{f.ba.visible=true;f.ba.position.copy(f.p);f.ba.rotation.set(0,0,f.est===SUELO?.35:0);}
    }
    const b=o.b;if(!b)return;
    const c=COL[1-this.ataca(g)];for(const z of o.Z)if(z.c!==c){z.c=c;tinta(z.an,c);}
    b.ma.visible=b.est===SUELO||b.est===PUESTA;b.ma.position.copy(b.p);
    const l=b.ma.userData.luz;l.visible=b.est===PUESTA?b.t%1>.5:true;l.material.color.set(b.est===PUESTA?'#ff3a20':'#ffc060');
    // el pitido se acelera segun se acaba la mecha
    if(b.est===PUESTA&&g.state==='play'&&!(o.fin>0)&&(b.pi=(b.pi||0)-dt)<=0){b.pi=b.t<5?.18:b.t<15?.45:.9;sfx.click(b.t<10?3000:2300,1.4,b.p);}
  },
  // lo que se señala en pantalla: letra, sitio, de quien es (0 tuyo, 1 rival, -1 nadie) y cuanto lleva
  marcas(g){
    const o=g.o,L=[],p=g.p,m=(id,x,s,due,t,q=0,eq=-1)=>L.push({id,p:x,s,due,t,q,eq});
    if(o.h){const h=o.h;m('colina',o.S[h.i],'♛',h.lucha?-1:h.due,h.lucha?'En disputa':h.due===0?'Defiende':h.due===1?'Échalos':'Captura');if(h.t<AVISO)m('sig',o.S[h.sig],'♛',-1,'Próxima · '+Math.ceil(h.t)+' s');}
    for(const x of o.P)m(x.id,x.p,x.id,x.due,x.lucha?'En disputa':x.q>0?x.eq===0?'Tomando':'La toman':x.due===0?'Defiende':'Captura',x.q,x.eq);
    if(o.B.length){
      const mia=o.B[0],su=o.B[1],yo=su.q===p;
      if(yo)m('casa',mia.base,'⌂',0,mia.est===CASA?'Tráela aquí':'Falta la tuya');
      if(!yo||mia.est!==CASA)m('mia',mia.p,'⚑',mia.est===LLEVA?1:0,mia.est===CASA?'Defiende':mia.est===LLEVA?'Mátalo':'Devuélvela');
      if(!yo)m('suya',su.p,'⚑',su.est===LLEVA?0:1,su.est===LLEVA?'Escolta':'Captura');
    }
    if(o.b){
      const b=o.b,at=this.ataca(g)===0;
      if(b.est===PUESTA)m('bomba',b.p,'✹',at?0:1,at?'Defiende':'Desactiva');
      else if(b.est!==FUERA){
        for(const z of o.Z)m(z.id,z.p,z.id,at?1:0,at?'Objetivo':'Defiende');
        if(at&&b.q!==p)m('bomba',b.p,'✹',b.est===SUELO?-1:0,b.est===SUELO?'Coge la bomba':'Escolta');
      }
    }
    return L;
  },
  // la linea de abajo del marcador
  estado(g){
    const o=g.o,p=g.p;
    if(o.m==='dom'){const n=t=>o.P.filter(x=>x.due===t).length;return`Banderas: nosotros ${n(0)} · rival ${n(1)}`;}
    if(o.m==='rey'){const h=o.h;return`Colina ${h.lucha?'en disputa':h.due===0?'vuestra':h.due===1?'del rival':'libre'} · cambia en ${Math.ceil(h.t)} s`;}
    if(o.m==='ctf')return o.B[1].q===p?o.B[0].est===CASA?'Llevas la bandera: vuelve a tu base':'Llevas la bandera, pero falta la tuya':'';
    const b=o.b,n=t=>g.ents.filter(e=>e.team===t&&e.alive).length,v=`${n(0)} contra ${n(1)}`;
    return v+(b.est===PUESTA?' · Bomba puesta':b.q===p?' · Llevas la bomba':this.ataca(g)===0?' · Atacas':' · Defiendes');
  },
  accion(g){const p=g.p;if(!p.alive||g.state!=='play'||g.o.fin>0)return null;return p.usa?{t:p.usa==='pone'?'Poniendo la bomba…':'Quitando la bomba…',q:p.us}:p.puede?{t:p.puede==='pone'?'Mantén F para poner la bomba':'Mantén F para quitar la bomba',q:0}:null;},
  // sin reaparicion se mira a los compañeros que quedan
  mirando(g,dt){
    const o=g.o,p=g.p;if(o.m!=='sd'||p.dt<2.4)return false;
    const L=g.ents.filter(e=>e.team===p.team&&e.alive&&e!==p);if(!L.length){o.ve=null;return false;}
    const toca=g.keys.M1&&!o.m1;o.m1=g.keys.M1;
    if(!L.includes(o.ve)||toca){o.ve=L[(L.indexOf(o.ve)+1)%L.length];o.vy=o.ve.yaw;}
    const e=o.ve,c=g.cam;o.vy+=angDiff(e.yaw,o.vy)*(1-Math.exp(-7*dt));
    const x=Math.sin(o.vy),z=Math.cos(o.vy),y=e.pos.y+(e.crouch?1.35:1.85),d=g.w.ray(e.pos.x,y,e.pos.z,x,.12,z,2.9);
    const k=Math.max(.3,Math.min(2.6,d-.25));c.position.set(e.pos.x+x*k+z*.35*Math.min(1,k),y+k*.12,e.pos.z+z*k-x*.35*Math.min(1,k));
    c.rotation.set(clamp((e.pitch||0)*.7,-.6,.6)-.05,o.vy,0,'YXZ');c.fov=74;c.updateProjectionMatrix();c.updateMatrixWorld();listener(c.position,o.vy,g.w);g.scoped=false;return true;
  }
};
