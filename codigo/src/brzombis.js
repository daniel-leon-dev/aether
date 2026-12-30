// Evento de la Batalla real: la noche de los muertos.
// - Junto a un pueblo de la zona salen zombis de la tierra (30 en 25 s) durante 100 s.
// - Persiguen a quien tengan más cerca: jugadores y bots. Los bots también les disparan.
// - Al acabar el evento, los que quedan se deshacen en polvo. Alguno deja una cajita al morir.
// - En red: el anfitrión mueve a los zombis y manda dónde están ('bzo'); quien les pega se lo dice al anfitrión ('bzd');
//   cuando uno muere, se avisa a todos ('bzm'). Cada uno se hace a sí mismo el daño de los zarpazos que le llegan.
import {THREE,clamp,rand,angDiff,lerp} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {Co,dado} from './coop.js';
import {AGUA} from './isla.js';
import {Character} from './character.js';

export const ZOMBI={n:30,sale:25,dura:100,radio:70,persigue:110,dano:12,vida:110,corre:.2,caja:.25};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),CERO=V();
const tierraMat=new THREE.MeshStandardMaterial({color:'#3b2c1e',roughness:1,metalness:0});
const montonGeo=new THREE.CylinderGeometry(.5,.95,.22,10);

export const Zombis={
  // los dos ordenadores sacan la misma lista de sitios y momentos a partir de la semilla
  empieza(g,d){const br=g.br,w=g.w,r=dado(d.s|0),L=[];
    for(let i=0;i<ZOMBI.n;i++){let x=d.x,z=d.z;for(let k=0;k<20;k++){const a=r()*6.283,q=Math.sqrt(r())*ZOMBI.radio,X=d.x+Math.cos(a)*q,Z=d.z+Math.sin(a)*q;if(w.h(X,Z)>AGUA+.8&&w.free(X,w.suelo(X,w.h(X,Z)+30,Z)+.05,Z,.4,1.8)){x=X;z=Z;break;}}
      L.push({i,x,z,t:br.t+r()*ZOMBI.sale,corre:r()<ZOMBI.corre,ves:r()*4|0});}
    L.sort((a,b)=>a.t-b.t);
    br.zom={x:d.x,z:d.z,fin:br.t+ZOMBI.dura,cola:L,ents:[],montones:[],envT:0};
    const p=g.p,cerca=Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<350;
    g.ui.toast(cerca?'¡Los muertos salen de la tierra! Están aquí al lado':'La noche de los muertos · salen zombis cerca de '+(d.n||'un pueblo')+' (mira el mapa)');sfx.zombi(null,2);sfx.trueno?.(.4);},
  nace(g,q){const br=g.br,w=g.w,y=w.suelo(q.x,w.h(q.x,q.z)+30,q.z),t=q.corre?'corredor':'normal',ch=new Character('zombi',q.corre?0:q.ves,t);w.scene.add(ch.root);ch.root.visible=true;
    const e={zbr:1,zi:q.i,z:null,name:q.corre?'Zombi corredor':'Zombi',ch,pos:V(q.x,y+.05,q.z),vel:V(),yaw:rand(6.283),pitch:0,r:.32,h:1.8,hh:1.8,tam:1,hp:ZOMBI.vida*(q.corre?.6:1),max:ZOMBI.vida,alive:true,team:99,k:0,d:0,s:0,hs:0,streak:0,multi:0,lastK:-9,dmgBy:new Map(),lastHit:-9,
      v:q.corre?rand(5.2,6):rand(2.2,3.4),sube:1.3,at:0,ac:0,gr:rand(2,7),ol:0,tipo:t,quien:null,buscaT:0};
    g.ents.push(e);br.zom.ents.push(e);
    const m=new THREE.Mesh(montonGeo,tierraMat);m.position.set(q.x,y+.06,q.z);m.receiveShadow=true;w.scene.add(m);br.zom.montones.push(m);
    for(let k=0;k<10;k++)g.fx.smoke.add(q.x+rand(-.5,.5),y+.1,q.z+rand(-.5,.5),rand(-1,1),rand(.6,2),rand(-1,1),.3,.24,.17,.7,rand(.4,.8),rand(.8,1.4),0,.6);
    v0.set(q.x,y,q.z);sfx.zombi(v0,0);return e;},
  paso(g,dt,live){const br=g.br,Z=br.zom;if(!Z)return;const manda=!g.net||net.host;
    while(Z.cola.length&&Z.cola[0].t<=br.t&&br.t<Z.fin){const q=Z.cola.shift();this.nace(g,q);}
    if(br.t>=Z.fin&&!Z.acabado){Z.acabado=true;Z.cola.length=0;for(const e of[...Z.ents])this.polvo(g,e);g.ui.toast('Los muertos vuelven a la tierra');}
    for(const e of Z.ents)this.mueve(g,e,dt,live,manda);
    for(let i=Z.ents.length;i--;){const e=Z.ents[i];if(!e.alive&&(e.mt=(e.mt||0)+dt)>3){this.quita(g,e);}}
    if(manda&&g.net&&(Z.envT-=dt)<=0&&Z.ents.length){Z.envT=.1;net.manda({t:'bzo',l:Z.ents.filter(e=>e.alive&&!e.sube).map(e=>[e.zi,Math.round(e.pos.x*10)/10,Math.round(e.pos.y*10)/10,Math.round(e.pos.z*10)/10,Math.round(e.yaw*100)/100,Math.round(e.hp),e.at>0?1:0])});}
    if(Z.acabado&&!Z.ents.length){for(const m of Z.montones)m.removeFromParent();br.zom=null;}},
  mueve(g,e,dt,live,manda){const c=e.ch;
    if(!e.alive){c.update(dt,{pos:v0.set(e.pos.x,e.pos.y-Math.max(0,(e.mt||0)-1.6)*.9,e.pos.z),yaw:e.dy??e.yaw,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||0,zom:e.tipo});return;}
    // sale de la tierra
    if(e.sube>0){e.sube-=dt;const f=clamp(e.sube/1.3,0,1);c.update(dt,{pos:v0.set(e.pos.x,e.pos.y-1.9*f*f,e.pos.z),yaw:e.yaw,pitch:0,vel:CERO,ground:true,zom:e.tipo,sube:f});return;}
    if((e.gr-=dt)<=0){e.gr=rand(3,8);sfx.zombi(e.pos,e.tipo==='corredor'?3:0);}
    e.ac-=dt;
    if(manda){
      if((e.buscaT-=dt)<=0){e.buscaT=.5;let b=null,bd=ZOMBI.persigue;for(const o of g.ents){if(o.zbr||!o.alive||o.fase||o.fuera)continue;const d=Math.hypot(o.pos.x-e.pos.x,o.pos.z-e.pos.z);if(d<bd&&Math.abs(o.pos.y-e.pos.y)<12){bd=d;b=o;}}e.quien=b;}
      const o=e.quien;let sp=0;
      if(o&&o.alive){const dx=o.pos.x-e.pos.x,dz=o.pos.z-e.pos.z,d=Math.hypot(dx,dz)||1;e.yaw+=angDiff(Math.atan2(-dx,-dz)+(e.rodea>0?e.rodeaL*1.4:0),e.yaw)*Math.min(1,dt*6);e.rodea=(e.rodea||0)-dt;
        if(d>1.1){sp=e.v*(e.at>0?.35:1);e.vel.x=lerp(e.vel.x,-Math.sin(e.yaw)*sp,Math.min(1,dt*8));e.vel.z=lerp(e.vel.z,-Math.cos(e.yaw)*sp,Math.min(1,dt*8));}else{e.vel.x*=.8;e.vel.z*=.8;}
        if(d<1.5&&Math.abs(o.pos.y-e.pos.y)<1.7&&e.ac<=0&&!(e.at>0)){e.at=1;e.dio=0;e.ac=rand(.9,1.3);}}
      else{e.vel.x*=.9;e.vel.z*=.9;}
      const ax=e.pos.x,az=e.pos.z;g.w.move(e,dt);
      // atascado contra algo: salta y, si sigue sin avanzar, lo rodea por un lado
      if(sp>1&&Math.hypot(e.pos.x-ax,e.pos.z-az)<sp*dt*.3){if(e.ground)e.vel.y=7;if((e.atasco=(e.atasco||0)+dt)>.8&&!(e.rodea>0)){e.rodea=rand(1.5,2.5);e.rodeaL=Math.random()<.5?-1:1;e.atasco=0;}}else e.atasco=Math.max(0,(e.atasco||0)-dt*.5);}
    else if(e.red){// en el otro ordenador: hacia donde dice el anfitrión
      const k=Math.min(1,dt*10);e.vel.set((e.red[0]-e.pos.x)/Math.max(dt,.016),0,(e.red[2]-e.pos.z)/Math.max(dt,.016));e.pos.x=lerp(e.pos.x,e.red[0],k);e.pos.y=lerp(e.pos.y,e.red[1],k);e.pos.z=lerp(e.pos.z,e.red[2],k);e.yaw+=angDiff(e.red[3],e.yaw)*k;e.ground=true;
      if(e.red[4]&&!(e.at>0)&&e.ac<=0){e.at=1;e.dio=0;e.ac=.9;}}
    // zarpazo: cada uno se hace el daño a sí mismo y a sus bots
    if(e.at>0){e.at-=dt/.62;if(e.at<.45&&!e.dio){e.dio=1;for(const o of g.ents){if(o.zbr||!o.alive||o.rem||o.aj||o.fase||o.veh)continue;const d=Math.hypot(o.pos.x-e.pos.x,o.pos.z-e.pos.z);if(d<1.6&&Math.abs(o.pos.y-e.pos.y)<1.9&&live){g.damage(o,ZOMBI.dano*(e.tipo==='corredor'?.75:1),null,false,e.pos.clone(),{name:'Zombi'});sfx.zombi(e.pos,1);if(o.player)o.shake=Math.min(1.6,(o.shake||0)+.6);}}}}
    e.ol+=dt;e.fr=(e.fr||0)+1;const cd=g.cam.position.distanceTo(e.pos);if(cd>260){c.root.visible=false;return;}c.root.visible=true;
    if(cd<30||e.fr%2===0){c.update(e.ol,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:e.ground!==false,zom:e.tipo,at:e.at>0?1-e.at:0});e.ol=0;}},
  // llamado desde BR.dano: en el otro ordenador, el golpe se lo cuenta al anfitrión
  dano(g,e,q,by){if(g.net&&!net.host){if(by===g.p)net.manda({t:'bzd',i:e.zi,q:Math.round(q)});return 0;}if(by&&!e.quien?.player)e.quien=by;return q;},
  // llamado desde BR.derriba cuando se queda sin vida
  muere(g,e,by,remoto){if(!e.alive)return;e.alive=false;e.hp=0;e.mt=0;e.dy=e.yaw;e.df=Math.random();e.vel.set(0,0,0);sfx.zombi(e.pos,3);
    for(let k=0;k<8;k++)g.fx.smoke.add(e.pos.x+rand(-.4,.4),e.pos.y+rand(.2,1.4),e.pos.z+rand(-.4,.4),rand(-1,1),rand(.5,1.5),rand(-1,1),.4,.12,.1,.6,rand(.3,.6),rand(.5,1),0,.3);
    if(by===g.p){sfx.hit?.(true);g.br.zom&&(g.br.zom.bajas=(g.br.zom.bajas||0)+1);}
    if(remoto)return;
    if(g.net)net.manda({t:'bzm',i:e.zi,u:by?.ni??-1});
    if(Math.random()<ZOMBI.caja)g.brCajaFija?.({x:e.pos.x,y:e.pos.y,z:e.pos.z},[[{k:'venda',n:3}],[{k:'bebida',n:1}],[{k:'granada',n:1}],[{k:'botiquin',n:1}]][Math.random()*4|0],'Zombi',null);},
  polvo(g,e){if(!e.alive)return;for(let k=0;k<14;k++)g.fx.smoke.add(e.pos.x+rand(-.4,.4),e.pos.y+rand(0,1.7),e.pos.z+rand(-.4,.4),rand(-.5,.5),rand(.2,1),rand(-.5,.5),.45,.42,.38,.7,rand(.4,.8),rand(1,1.8),0,.2);this.quita(g,e);},
  quita(g,e){const Z=g.br.zom;e.alive=false;e.ch.root.removeFromParent();const i=g.ents.indexOf(e);if(i>=0)g.ents.splice(i,1);if(Z){const j=Z.ents.indexOf(e);if(j>=0)Z.ents.splice(j,1);}},
  mapa(g,x,P,lw){const Z=g.br.zom;if(!Z)return;const[a,c]=P(Z.x,Z.z),s=Math.abs(P(Z.x+100,Z.z)[0]-a)/100;x.save();x.fillStyle='#6bdc5a26';x.strokeStyle='#6bdc5a';x.lineWidth=lw;x.setLineDash([4,4]);x.beginPath();x.arc(a,c,(ZOMBI.radio+25)*s,0,7);x.fill();x.stroke();x.setLineDash([]);
    x.fillStyle='#6bdc5a';for(const e of Z.ents){if(!e.alive)continue;const[u,v]=P(e.pos.x,e.pos.z);x.fillRect(u-1.5,v-1.5,3,3);}x.restore();},
  rx:{
    bzo(g,R,m){const Z=g.br?.zom;if(!Z||!Array.isArray(m.l))return;for(const q of m.l){if(!Array.isArray(q)||!q.slice(1,5).every(Number.isFinite))continue;const e=Z.ents.find(x=>x.zi===q[0]);if(!e||!e.alive)continue;e.red=[q[1],q[2],q[3],q[4],q[6]];if(Number.isFinite(q[5]))e.hp=q[5];}},
    bzd(g,R,m){const e=g.br?.zom?.ents.find(x=>x.zi===m.i);if(!e||!e.alive||!net.host||!Number.isFinite(m.q))return;e.hp-=clamp(m.q,0,400);e.quien=R;if(e.hp<=0)Zombis.muere(g,e,R,false);},
    bzm(g,R,m){const e=g.br?.zom?.ents.find(x=>x.zi===m.i);if(e)Zombis.muere(g,e,m.u===g.p.ni?g.p:R,true);}
  },
  registra(g){if(g.net)Object.assign(Co.rx,this.rx);},
  limpia(g){const Z=g.br?.zom;if(!Z)return;for(const e of[...Z.ents])this.quita(g,e);for(const m of Z.montones)m.removeFromParent();g.br.zom=null;}
};
