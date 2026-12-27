import {tajoVidrio} from './cristales.js';
import {Astral} from './astral.js';
import {Historia} from './historia.js';
import {Horda} from './horda.js';
import {Noche} from './noche.js';
// Los demas modos entre dos por wifi: zombis y equipos (juntos) y todos contra todos (con bots).
// El anfitrion mueve a los bots y a los zombis y le manda una foto de todos unas 22 veces por segundo.
// Cada uno decide si sus tiros dan; quien lleva la vida del que recibe (el anfitrion, la de bots y zombis) es quien lo mata.
import {THREE,clamp,lerp,rand,angDiff} from './util.js';
import {sfx} from './audio.js';
import {net,D,giro} from './duelo.js';
import {Z} from './zombis.js';
import {Mu} from './mutila.js';
import {Rar,VALE} from './raras.js';
import {Tr} from './trampas.js';
import {Ca} from './caido.js';
import {Se} from './senuelo.js';
import {Ba} from './barricadas.js';
import {WEAPONS} from './weapons.js';
import {O} from './objetivos.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),CERO=V(),fin=Number.isFinite,r2=x=>+x.toFixed(2);
const TZ=['normal','corredor','bomba','jefe'],FOTO=.045,ATRAS=.11;
export const de=(g,n)=>g.ents.find(e=>e.ni===n);
// los dos ordenadores tienen que sortear lo mismo: parten del mismo numero
export const dado=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const baraja=(L,az)=>{L=[...L];for(let i=L.length;i-->1;){const j=az()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]];}return L;};

export const Co={
  // jugadores de verdad que siguen en pie
  gente:g=>g.ents.filter(e=>(e.player||e.rem)&&e.alive&&!e.caido),
  // ---------- el anfitrion manda ----------
  foto(g,dt){
    net.fo=(net.fo||0)+dt;
    if(net.fo<FOTO)return;
    net.fo=0;
    const l=[],z=g.z;
    for(const e of g.ents){
      if(e.player||e.rem||!e.alive)continue;
      const q=[e.ni,r2(e.pos.x),r2(e.pos.y-(e.stepUp||0)),r2(e.pos.z),r2(e.yaw),Math.ceil(e.hp)];
      if(e.z)q.push(TZ.indexOf(e.z),r2(e.tam),Math.ceil(e.max),r2(Math.max(0,e.at)),r2(Math.max(0,e.slam||0)),r2(Math.max(0,e.sube)),e.falta|0,r2(e.frio||0));
      else q.push(r2(e.pitch),(e.ground?1:0)|(e.crouch?2:0)|(e.prot>0?4:0),e.reload?r2(1-e.reload):0);
      l.push(q);
    }
    net.manda({t:'b',a:Math.round(performance.now()),l,sc:g.scores,vu:g.vuelta|0,...(z?{z:{r:z.ronda,p:z.por,u:r2(Math.max(0,z.pausa)),ab:[...z.abre]}}:{})});
  },
  // un bot dispara: que se vea y se oiga tambien en la otra pantalla
  tiro(g,o,ds,e){D.disparo(g,o,ds,false,e);},
  // ---------- el invitado pinta ----------
  // donde estaba cada uno hace una decima, para que se muevan suaves
  sitio(g,e){
    const L=e.sn,t=performance.now()/1000-(fin(g.riv.off)?g.riv.off:0)-ATRAS;
    if(!L?.length)return null;
    let i=L.length-1;
    while(i>0&&L[i].a>t)i--;
    const a=L[i],b=L[i+1]||a,d=b.a-a.a,k=d>0?clamp((t-a.a)/d,0,1):0;
    e.pos.lerpVectors(a.p,b.p,k);
    if(d>0)e.vel.subVectors(b.p,a.p).divideScalar(d);else e.vel.set(0,0,0);
    e.yaw=a.y+angDiff(b.y,a.y)*k;
    e.gy=e.pos.y;
    return{a,b,k};
  },
  mueve(g,e,dt){
    if(!e.alive){e.ch.update(dt,{pos:e.pos,yaw:e.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||1});return;}
    const s=this.sitio(g,e);
    if(!s)return;
    const{a,b,k}=s;
    e.pitch=lerp(a.i,b.i,k);
    e.ground=!!(a.f&1);e.crouch=!!(a.f&2);e.prot=a.f&4?1:0;e.h=e.crouch?1.35:1.8;
    const hs=Math.hypot(e.vel.x,e.vel.z);
    e.sd=(e.sd||0)+hs*dt;
    if(e.sd>2.2&&e.ground){e.sd=0;if(g.cam.position.distanceTo(e.pos)<20)sfx.step(e.pos,g.enemies(e,g.p)?.6:.22,g.def.snow);}
    e.ch.update(dt,{pos:e.pos,yaw:e.yaw,pitch:e.pitch,vel:e.vel,ground:e.ground,crouch:e.crouch,reload:a.r,sprint:hs>5.2});
  },
  zombi(g,e,dt){
    const s=this.sitio(g,e);
    if(!s)return;
    const{a}=s,c=e.ch,d=g.cam.position.distanceTo(e.pos),sube=e.sube=a.su;
    e.ground=true;c.capa(e.frio>=1?2:e.frio>.1?1:0);
    if(e.frio>=1){c.root.position.copy(e.pos);return;}
    if(sube>0){const f=clamp(sube/(e.jefe?1.8:1.15),0,1);c.update(dt,{pos:V(e.pos.x,e.pos.y-1.9*e.tam*f*f,e.pos.z),yaw:e.yaw,pitch:0,vel:CERO,ground:true,zom:e.z,sube:f});return;}
    c.update(dt,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:true,zom:e.z,rastra:e.rastra,at:a.at>0?1-a.at:0,sl:a.sl>0?1-a.sl:0});
    if(a.at>.45)e.dio=0;else if(a.at>0&&!e.dio){e.dio=1;sfx.zombi(e.pos,1);}
    if(a.sl>.3)e.cae=0;else if(a.sl>0&&!e.cae){e.cae=1;Z.temblor(g,e);}
    Mu.gotea(g,e,dt);
    e.gr-=dt;if(e.gr<=0){e.gr=rand(3.5,9);if(d<26)sfx.zombi(e.pos,e.jefe?2:0);}
    e.sd=(e.sd||0)+Math.hypot(e.vel.x,e.vel.z)*dt;
    if(e.sd>(e.jefe?1.7:2.1)){e.sd=0;if(d<16||e.jefe)sfx.step(e.pos,e.jefe?1.6:.4);if(e.jefe&&d<12)g.p.shake=Math.max(g.p.shake,.35*(1-d/12));}
  },
  // ---------- zombis entre dos: levantar al compañero ----------
  ayuda(g,dt){
    const z=g.z,p=g.p,R=g.riv,cerca=p.alive&&!p.caido&&R.alive&&R.caido&&Math.hypot(p.pos.x-R.pos.x,p.pos.z-R.pos.z)<2.2&&Math.abs(p.pos.y-R.pos.y)<2;
    if(!cerca){z.rev=0;return;}
    z.cerca=null;
    if(g.keys.KeyF&&!(z.revT>g.t)){z.rev=(z.rev||0)+dt/3;if(z.rev>=1){z.rev=0;z.revT=g.t+2;net.manda({t:'zl'});sfx.charge();}}else z.rev=0;
    z.txt=[z.rev>0?`Levantando a tu compañero… ${Math.floor(z.rev*10)*10} %`:'Mantén F para levantar a tu compañero',0];
  },
  // ---------- mensajes ----------
  rx:{
    vid(g,r,m){
      const triple=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
      if(!(g.br||g.z)||!triple(m.o)||!triple(m.d)||!(m.l>0&&m.l<=2.4))return;
      const o=new THREE.Vector3().fromArray(m.o),d=new THREE.Vector3().fromArray(m.d);
      if(o.distanceToSquared(r.pos)<25&&Math.abs(d.lengthSq()-1)<.01)tajoVidrio(g,o,d,m.l);
    },
    o:(g,r,m)=>O.rx(g,m),oe:(g,r,m)=>O.evento(g,m),
    zi:(g,r,m)=>Historia.rx(g,r,m),zh:(g,r,m)=>Horda.rx(g,r,m),
    zn:(g,r,m)=>Noche.rx(g,r,m),zy:(g,r,m)=>Astral.rx(g,r,m),
    b(g,R,m){
      if(net.host||!Array.isArray(m.l)||!fin(m.a)||g.state==='end')return;
      const a=m.a/1000,vistos=new Set();
      for(const q of m.l.slice(0,g.br?128:64)){
        if(!Array.isArray(q)||!q.every(fin))continue;
        let e=de(g,q[0]);
        const p=V(q[1],q[2],q[3]),t=TZ[q[6]];
        if(g.z){
          if(!t||g.zfue.has(q[0]))continue;
          if(!e)e=Z.crea(g,t,p,q[7],q[8],q[4],q[0]);
          e.max=q[8];
        }else{
          if(!e?.aj)continue;
          if(!e.alive){e.alive=true;e.qm=0;e.sn=[];e.pos.copy(p);e.ch.root.visible=true;}
        }
        if(!e.alive)continue;
        if(g.z){if(q[12])Mu.corta(g,e,q[12]|0);e.frio=q[13]||0;if(Math.abs(q[7]-e.tam)>.02)Rar.talla(e,clamp(q[7],.2,2));}
        vistos.add(q[0]);e.hp=Math.max(1,q[5]);
        const L=e.sn||(e.sn=[]),u=L[L.length-1];
        if(u&&u.p.distanceTo(p)>5)L.length=0;
        L.push(g.z?{a,p,y:q[4],at:q[9],sl:q[10],su:q[11]}:{a,p,y:q[4],i:clamp(q[6],-1.5,1.5),f:q[7]|0,r:clamp(q[8],0,1)});
        if(L.length>12)L.shift();
      }
      if(Array.isArray(m.sc)&&m.sc.every(fin))g.scores=giro(g,m.sc);
      g.vuelta=m.vu&1;
      const z=g.z,k=m.z;
      if(!z||!k)return;
      // el que ya no sale en la foto se ha ido a otro sitio
      for(const e of g.ents.filter(e=>e.z&&e.alive&&!vistos.has(e.ni)))Z.quita(g,e);
      if(Array.isArray(k.ab))for(const n of k.ab)if(!z.abre.has(n))Z.abre(g,n);
      const u=+k.u||0;
      z.por=k.p|0;
      if(u>0&&!(z.pausa>0)&&z.ronda)Z.superada(g);
      z.pausa=u;
      if((k.r|0)>z.ronda){z.ronda=k.r|0;z.jefeR=z.ronda%5===0;sfx.ronda(z.jefeR);g.ui.ronda(z.ronda,z.jefeR);}
    },
    zl(g){if(!g.z||g.state!=='play')return;if(!g.p.alive)Z.levanta(g);else Ca.sube(g);},
    zk(g,R,m){if(g.z&&[m.p,m.v].every(v=>Array.isArray(v)&&v.length===3&&v.every(fin)))Se.pon(g,V(...m.p),V(...m.v),R);},
    zx(g,R,m){if(g.z)Ba.pon(g,m.i|0,m.n,false);},
    za(g,R,m){if(g.z&&!g.z.abre.has(m.k))Z.abre(g,m.k);},
    zc(g,R,m){const q=g.w.puestos[m.i|0];if(g.z&&q?.t==='caja')g.z.caja.sig=q;},
    // el compañero abre la caja: aqui sale lo mismo. Si la habeis abierto a la vez, vale la del anfitrion y al otro se le devuelve
    zq(g,R,m){
      const c=g.z?.caja;
      if(!c||!Z.deCaja(m.id))return;
      if(c.st!=='quieta'&&!c.aj){if(net.host)return;g.z.oro+=c.pag??c.q.p;}
      c.usos++;Z.gira(g,m.id,true);
    },
    // el compañero dispara un arma especial
    zr(g,R,m){
      if(!g.z||!VALE.includes(m.k)||![m.o,m.d].every(v=>Array.isArray(v)&&v.length===3&&v.every(fin)))return;
      const o=V(...m.o),d=V(...m.d);
      if(d.lengthSq()>.5)Rar.dispara(g,R,m.k,o,d,g.muzW(R),clamp(m.n|0,0,3));
    },
    ze(g,R,m){if(g.z)Tr.enciende(g,m.i|0,false);},
    zt(g){if(g.z)Z.vacia(g);},
    zw(g,R,m){if(g.z&&!g.z.forja&&Object.hasOwn(WEAPONS,m.id))Z.funde(g,m.id,true);},
    zs(g,R,m){if(!g.z||net.host||![m.x,m.y,m.z].every(fin))return;Z.suelta(g,V(m.x,m.y,m.z),m.k,m.n);},
    zp(g,R,m){const i=g.z?g.z.suelta.findIndex(o=>o.n===m.n):-1;if(i>=0)Z.recoge(g,i,R);},
    zv(g,R){if(g.z&&net.host)Z.aparta(g,R);},
    zf(g){if(g.z&&!net.host&&g.state!=='end')Z.fin(g);}
  }
};
