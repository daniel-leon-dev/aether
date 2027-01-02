// Duelo contra un bot: 1 contra 1 por rondas en una arena pequeña. Quien muere pierde la ronda y los dos vuelven a empezar con toda la vida.
import {Ta} from './tacticas.js';
import {sfx} from './audio.js';
import {S,save} from './save.js';
import {stats,makeWeapon} from './weapons.js';
import {NUEVOS} from './mapas2.js';
const AZ=[.26,.36,.56],OR=[.9,.62,.22],GR=[.8,.84,.92];
// armas que puede llevar el rival; 'azar' cambia en cada ronda
export const ARMAS={azar:'Al azar',ak47:'Fusil',px90:'Subfusil',trueno:'Escopeta',halcon:'Precisión',cobra:'Pistola'};
export const RONDAS=[5,10,13];
export const uno=()=>S.uno||(S.uno={map:0,meta:5,arma:'azar',r:{}});
// premio por ganar a 5 rondas segun la dificultad; a mas rondas, en proporcion
const PREMIO=[100,200,400,700,1000];
// a los 25 segundos el rival va a por ti y sale en el radar, para que ninguna ronda se eternice
const BUSCA=25;
// oeste: cuanto tarda el bot en desenfundar tras el «¡Ya!», segun la dificultad
const REACCION=[.95,.72,.52,.38,.27];
function caja(W){const X=W.half.x,Z=W.half.z;W.ground('hormigon');W.border();
  for(const s of[-1,1]){W.B(0,0,s*(Z-.4),X*2,5,.8,'hormigon',{tint:GR,seg:2});W.B(s*(X-.4),0,0,.8,5,Z*2,'hormigon',{tint:GR,seg:2});W.B(0,3.2,s*(Z-.83),X*2-1.6,.12,.06,'blanco',{nc:1,tint:OR});W.B(s*(X-.83),3.2,0,.06,.12,Z*2-1.6,'blanco',{nc:1,tint:OR});
    // el lado de cada uno, marcado en el suelo
    W.B(s*(X-3.4),0,0,.14,.012,Z*2-1.6,'blanco',{nc:1,tint:OR});
    for(let x=-X+4;x<X-2;x+=6)W.B(x,4.4,s*(Z-.86),1.8,.1,.1,'luz',{nc:1,tint:[.7,1.3,2.6]});}}
const muro=(W,x,z,w,d)=>{W.B(x,0,z,w,2.7,d,'blanco',{tint:AZ});W.B(x,1.2,z,w+.03,.1,d+.03,'blanco',{nc:1,tint:OR});W.B(x,2.7,z,w+.08,.09,d+.08,'metal',{nc:1,tint:OR});};
const bajo=(W,x,z,w,d)=>{W.B(x,0,z,w,1.15,d,'blanco',{tint:[.4,.46,.56]});W.B(x,1.15,z,w+.08,.07,d+.08,'madera',{nc:1,tint:[.7,.6,.5]});};
const A=(id,name,desc,x,z,build)=>({id,name,mode:'uno',desc,half:{x,z},seed:7,amb:.5,
  sky:{sun:[.35,.8,.45],top:[70,112,190],hor:[232,214,206],gnd:[130,128,136],sunCol:[255,240,214],cloudCol:[255,246,240],clouds:.6,cover:.5,glow:.8},
  sunI:3,sunC:'#ffecd0',envI:.85,luz:['#e2e8ff','#b8b0a8',.5],fog:['#cfd4e2',.003],exp:1,part:['polvo','#ffffff'],thumb:['#5f86c8','#2b3344'],build:W=>{caja(W);build(W);}});
// ---------- duelo del oeste: una calle de pueblo, cada uno en una punta; a la de tres se desenfunda ----------
const MAD=[[.62,.42,.28],[.5,.33,.22],[.7,.52,.36],[.44,.3,.2],[.66,.5,.4]];
function oeste(W){const X=W.half.x,Z=W.half.z;W.ground('arena');W.border();
  // fachadas de madera a los dos lados, con porche, postes y frontón
  for(const s of[-1,1]){let i=s<0?0:2;for(let x=-X+3.2;x<X-2;x+=6.6,i++){const t=MAD[i%MAD.length],h=4.2+((i*7)%3)*.8,z=s*(Z-2.1);
      W.B(x,0,z,6.2,h,3.4,'madera',{tint:t,seg:1});W.B(x,h,z+s*1.55,6.2,1.1,.25,'madera',{nc:1,tint:t.map(c=>c*.85)});
      W.B(x,2.7,z-s*2.35,6.4,.14,1.5,'madera',{nc:1,tint:[.38,.26,.18]});for(const q of[-1,1])W.B(x+q*2.95,0,z-s*3,.18,2.7,.18,'madera',{nc:1,tint:[.35,.24,.16]});
      W.B(x,1.15,z-s*1.72,1.3,2.2,.06,'madera',{nc:1,tint:[.22,.15,.1]});for(const q of[-1,1])W.B(x+q*1.9,1.7,z-s*1.72,1,1,.05,'blanco',{nc:1,tint:[.9,.75,.45]});
      W.B(x,0,z-s*2.35,6.4,.22,1.5,'madera',{tint:[.4,.28,.2]});}}
  // cierres de las dos puntas: empalizada
  for(const s of[-1,1])W.B(s*(X-.4),0,0,.6,3.2,Z*2,'madera',{tint:[.46,.32,.22],seg:1});
  // barriles, cajas y un abrevadero junto a los porches (el centro de la calle queda libre)
  for(const[x,z]of[[-12,-5.4],[-11.2,-5.6],[6,-5.5],[14,5.4],[-4,5.5],[15,-5.4]])W.barrel(x,z,[.45,.3,.2]);
  for(const[x,z]of[[-16,5.2],[9.5,5.3],[-7,-5.3]])W.crate(x,z,1);
  W.B(2,0,5.6,2.6,.75,.8,'madera',{tint:[.4,.28,.2]});W.B(2,.62,5.6,2.4,.1,.6,'blanco',{nc:1,tint:[.35,.55,.7]});}
export const ARENAS=[
  A('patio','El Patio','Duelo · cruces a media distancia',15,10,W=>{muro(W,0,0,3.4,3.4);for(const a of[-1,1])for(const b of[-1,1])muro(W,a*6.5,b*4.8,.6,4);for(const s of[-1,1]){bajo(W,0,s*6.4,4,.5);W.crate(s*9.8,s*3.2,1.2);}}),
  A('pasillos','Los Pasillos','Duelo · esquinas y distancias cortas',16,10,W=>{for(const s of[-1,1]){for(const q of[-1,1]){muro(W,q*5.5,s*3.2,7,.5);muro(W,q*5.5,s*7.9,.6,2.6);}W.crate(0,s*7,1.2);}muro(W,0,0,1.2,3);}),
  A('larga','La Larga','Duelo · tiros de lejos',22,7,W=>{muro(W,0,0,1,4.4);muro(W,-7,3.9,.6,4.2);muro(W,7,-3.9,.6,4.2);for(const s of[-1,1]){bajo(W,s*14,s*-1.5,.5,3);W.crate(s*11,s*4.6,1.2);}}),
  // los mapas nuevos enteros, para uno contra uno. ini: donde nace cada uno [x, z del de la izquierda, z del de la derecha]
  {...A('oeste','Calle del Oeste','Duelo del oeste · a la de tres, desenfunda',21,9,oeste),build:oeste,ini:[11,0,0],
    sky:{sun:[.75,.32,.2],top:[96,128,186],hor:[252,196,140],gnd:[150,120,90],sunCol:[255,196,130],cloudCol:[255,226,200],clouds:.35,cover:.3,glow:1},
    sunI:3.2,sunC:'#ffc98a',envI:.8,fog:['#e6c39a',.006],part:['polvo','#e8c9a0'],thumb:['#d08a4a','#4a2e20']},
  ...NUEVOS.map((m,i)=>({...m,id:m.id+'1',mode:'uno',bases:0,desc:'Duelo · '+['vueltas alrededor de la torre','grande, con dos plantas','grande, con tren y pasarela'][i],ini:[[16.6,.6,-.6],[22.4,0,0],[29.5,-1.6,-1.6]][i]}))];
export const U={
  start(g,meta){const b=g.ents[1];g.uno={n:1,lado:g.ajeno?-1:1,t:0,fin:0,sig:0,meta:g.net?meta:uno().meta,b,oeste:g.def.id==='oeste',ya:0};if(g.net){g.gira=g.ajeno?1:0;return;}b.skill=1;this.arma(g);},
  arma(g){const b=g.uno.b,k=uno().arma,L=Object.keys(ARMAS).slice(1),id=g.uno.oeste?'matador':ARMAS[k]&&k!=='azar'?k:L[Math.random()*L.length|0];b.wid=id;b.st=stats(id,{},g.val);if(g.uno.oeste)b.st={...b.st,sp:b.st.sp*.35};b.ch.setGun(makeWeapon(id,{},true));},
  nace(g,e){const s=(e.player?-1:1)*g.uno.lado,q=g.def.ini;return{x:s*(q?q[0]:g.w.half.x-2.2),y:0,z:q?q[s<0?1:2]:0};},
  ronda(g){const u=g.uno,b=u.b;u.n++;u.lado*=-1;u.t=u.fin=u.sig=u.ya=0;for(const n of g.nades)n.m.removeFromParent();g.nades.length=0;Ta.limpia(g);for(const e of g.ents)e.alive=false;
    if(g.net){g.spawn(g.p,true);b.sn=[];b.tm=0;}else{this.arma(g);for(const e of g.ents)g.spawn(e,true);}Object.assign(b,{see:false,espera:0,burst:0,cool:0,lastT:-99,alert:-99,loud:-9,visto:-9,ng:g.t+6});const p=g.p;p.reload=0;p.cool=0;g.ui.weapon(p);g.state='count';g.count=2.99;},
  // la primera muerte decide la ronda; si luego cae el otro, ya no cuenta
  muere(g,e){const u=g.uno;e.resp=99;if(u.fin||g.ajeno)return;const i=e.player?1:0;g.scores[i]++;u.fin=g.net?1.5:.12;if(g.scores[i]<u.meta)g.ui.toast(i?`Ronda para ${u.b.name}`:'Ronda para ti');},
  update(g,dt){const u=g.uno,b=u.b;
    // oeste: sin granadas (solo el revolver)
    if(u.oeste){const p=g.p;if(p.nades||p.tac?.humo||p.tac?.ciega){p.nades=0;if(p.tac)p.tac.humo=p.tac.ciega=0;g.ui.weapon?.(p);}}
    if(g.state!=='play')return;
    if(u.oeste&&!u.ya){u.ya=1;g.ui.toast('¡Ya!');sfx.beep(true);if(!g.net){b.cool=REACCION[S.set.diff]*(.85+Math.random()*.35);b.seenT=1;const p=g.p;b.yaw=Math.atan2(-(p.pos.x-b.pos.x),-(p.pos.z-b.pos.z));b.pitch=0;}}if(u.fin){u.fin-=dt;if(u.fin<=0){if(Math.max(...g.scores)>=u.meta){u.fin=9;g.finish();}else{if(g.net)g.enviaRonda();this.ronda(g);}}return;}
    u.t+=dt;if(g.net){if(u.t>BUSCA)b.visto=g.t;return;}if(u.t>BUSCA&&g.t>u.sig){if(!u.sig)g.ui.toast(`${b.name} viene a por ti`);u.sig=g.t+1.2;b.visto=g.t;b.espera=0;if(!b.see){b.path=g.w.path(b.pos,g.p.pos)||[];b.pi=1;}}},
  // apunta el resultado de cada dificultad y dice cuanto oro toca
  fin(g){const win=g.scores[0]>g.scores[1],r=uno().r,q=r[S.set.diff]||(r[S.set.diff]={g:0,p:0});q[win?'g':'p']++;save();return Math.round((win?PREMIO[S.set.diff]:50)*g.uno.meta/5/10)*10;}
};
