// Campo de tiro: bots de practica que no disparan, pruebas cronometradas y muro para ver la rafaga. No da oro ni bajas.
import {THREE,clamp,damp,rand,pick} from './util.js';
import {S,save} from './save.js';
import {stats,makeWeapon,vidaBase} from './weapons.js';
import {Character} from './character.js';
import {sfx} from './audio.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),CERO=V(),LINEA=20;
// n bots en total; t: segundos que aguanta cada uno a la vista
export const PRUEBAS={
  facil:{n:'Fácil',d:'30 bots, 2 segundos cada uno',tot:30,t:2,min:8,max:20},
  media:{n:'Media',d:'30 bots, 1,3 segundos cada uno',tot:30,t:1.3,min:10,max:28},
  dificil:{n:'Difícil',d:'30 bots, 0,8 segundos cada uno',tot:30,t:.8,min:12,max:34},
  contra:{n:'Contrarreloj',d:'50 bajas lo más rápido que puedas',tot:50,crono:1,a:5,min:8,max:32},
  asoma:{n:'Asomadas',d:'20 bots que cruzan o se asoman entre los muros',tot:20,asoma:1}};
export const OP={mov:['Bots',[[0,'Quietos'],[1,'De lado a lado'],[2,'De todo']]],dist:['Distancia',[[0,'Todas'],[1,'Cerca'],[2,'Media'],[3,'Lejos']]],esc:['Vida',[[1,'Con escudo'],[0,'Sin escudo']]],inf:['Recargar',[[0,'Normal'],[1,'Nunca']]]};
const RAN=[[7,34],[7,13],[14,24],[25,34]],MUROS=[-11,-4,4,11];
export const ops=()=>S.tc||(S.tc={mov:0,dist:0,esc:1,inf:0});
export const recs=()=>S.rec||(S.rec={});
// cuanto vale una marca: en la contrarreloj gana el menor tiempo, en las demas quien mas mata y luego quien da mas a la cabeza
const vale=(k,r)=>PRUEBAS[k].crono?-r.t:r.k*1000+r.cab;

export const CAMPO={id:'campo',name:'Campo de tiro',mode:'campo',gente:1,desc:'Practica · sin límite de tiempo',half:{x:24,z:32},seed:5,amb:.45,
  sky:{sun:[.35,.8,.5],top:[58,116,196],hor:[206,222,236],gnd:[130,132,140],sunCol:[255,246,226],cloudCol:[255,255,255],clouds:.6,cover:.5,glow:.8},
  sunI:3.1,sunC:'#fff0d8',envI:.75,fog:['#c4d4e4',.004],exp:1,part:['polvo','#ffffff'],thumb:['#7aa7d8','#2b3950'],
  build(W){const AZ=[.3,.42,.62],OS=[.42,.46,.54],ORO=[.9,.62,.22];W.ground('hormigon');W.border();
    // zona de los bots: x de -14 a 14, z de 16 a -20
    W.B(-19.5,0,0,10,6.5,66,'hormigon',{tint:[.78,.82,.9],seg:3});W.B(14.6,0,-8,.8,4.2,44,'hormigon',{tint:[.78,.82,.9],seg:2});W.B(4.7,0,-26,38.5,6.5,11,'hormigon',{tint:[.72,.76,.86],seg:3});W.B(4.7,0,32.2,39,5,1,'hormigon',{tint:[.78,.82,.9],seg:3});W.B(24.2,0,6,1,5,54,'hormigon',{tint:[.78,.82,.9],seg:3});
    for(const y of[2.2,2.5])W.B(0,y,-20.46,28,.1,.06,'blanco',{nc:1,tint:y>2.3?ORO:AZ});for(let z=-18;z<15;z+=5.5){W.B(-14.42,0,z,.2,4.2,.5,'metal',{nc:1,tint:OS});W.B(14.14,0,z,.2,4.2,.5,'metal',{nc:1,tint:OS});}
    for(const z of[10,0,-10])W.B(0,0,z,28,.012,.14,'blanco',{nc:1,tint:ORO});
    for(const x of MUROS){W.B(x,0,0,2.7,2.7,.4,'blanco',{tint:[.12,.2,.42]});W.B(x,1.2,0,2.72,.1,.44,'blanco',{nc:1,tint:ORO});W.B(x,2.7,0,2.8,.1,.5,'metal',{nc:1,tint:ORO});}
    // puesto de tiro, abierto por los dos lados
    W.B(0,0,17.3,18,.95,.5,'blanco',{tint:[.1,.13,.2]});W.B(0,.95,17.3,18.2,.07,.7,'madera',{tint:[.7,.6,.5]});W.B(0,0,22.5,27.6,.02,9.6,'madera',{nc:1,tint:[.62,.58,.56]});W.B(0,3.7,22.8,27.6,.2,10,'blanco',{techo:1,tint:[.16,.2,.3]});for(const x of[-13.2,13.2])for(const z of[18.4,27])W.B(x,0,z,.35,3.7,.35,'metal',{tint:OS});
    for(const x of[-8,0,8]){W.B(x,3.58,22.5,2.6,.08,.26,'luz',{nc:1,tint:[1.4,1.4,1.3]});W.light(x,3.3,22.5,'#fff2dc',1.1,10,0);}
    W.crate(-11.6,29.6,1.2);W.crate(-10.2,30,1);W.barrel(-12.6,28.2,[.3,.42,.62]);W.B(-4,0,30.6,3,.45,.6,'madera');
    // muro de la rafaga: diana a 10 y a 20 metros de las dos rayas
    W.B(19.4,0,9.8,8.6,5,.4,'blanco',{tint:[.62,.65,.7]});for(const[r,c]of[[.12,[.85,.12,.08]],[.45,[.12,.16,.24]],[.9,[.12,.16,.24]],[1.4,[.12,.16,.24]]])W.G(new THREE.TorusGeometry(r,.022,6,48),19.4,1.62,10.01,'blanco',{tint:c});W.B(19.4,0,10.02,.03,4.6,.02,'blanco',{nc:1,tint:[.5,.54,.6]});
    for(const z of[20,30])W.B(19.4,0,z,4,.014,.16,'blanco',{nc:1,tint:ORO});}};
function letrero(W,t,x,y,z,h,ry=0){const c=document.createElement('canvas'),g=c.getContext('2d');c.height=96;g.font='600 66px "Saira Condensed",sans-serif';c.width=Math.ceil(g.measureText(t).width)+48;g.font='600 66px "Saira Condensed",sans-serif';g.fillStyle='#0b101ee0';g.fillRect(0,0,c.width,96);g.fillStyle='#f0b45a';g.textBaseline='middle';g.fillText(t,24,52);const m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace;const q=new THREE.Mesh(new THREE.PlaneGeometry(h*c.width/96,h),new THREE.MeshBasicMaterial({map:m,transparent:true}));q.position.set(x,y,z);q.rotation.y=ry;W.scene.add(q);}

export const C={
  start(g){const W=g.w;g.campo={modo:'libre'};g.state='play';
    for(const[z,t]of[[10,'10 m'],[0,'20 m'],[-10,'30 m']]){letrero(W,t,-14.1,1.6,z,.7,PI/2);letrero(W,t,13.9,1.6,z,.7,-PI/2);}
    letrero(W,'Muro de la ráfaga',19.4,4.4,10.03,.5);letrero(W,'10 m',22.3,.6,19.9,.4);letrero(W,'20 m',22.3,.6,29.9,.4);letrero(W,'F  elegir prueba',0,3.2,17.5,.42);
    for(let i=0;i<10;i++){const e={tiro:true,name:'Bot',bi:i,wid:'m4a1',pos:V(0,-50,0),vel:V(),yaw:PI,pitch:0,r:.34,h:1.8,hp:150,max:150,team:-1,k:0,d:0,s:0,hs:0,gold:0,alive:false,prot:0,dmgBy:new Map(),st:stats('m4a1'),ch:new Character('sol',i,-1),gy:-50,fin:0};e.ch.setGun(makeWeapon('m4a1',{},true));e.ch.root.visible=false;W.scene.add(e.ch.root);g.ents.push(e);}
    // escaparate: el soldado de antes y el nuevo uno al lado del otro, a la derecha del puesto, para comparar
    g.campo.vitrina=[['sol',20.4,'Antes'],['polaco',22.2,'Polaco'],['bosque',24,'Bosque']].map(([k,z,t])=>{const x=10.6,ch=new Character(k,3,-1),pos=V(x,.02,z);ch.setGun(makeWeapon('m4a1',{},true));W.scene.add(ch.root);W.light(x-1.2,3.2,z,'#fff2dc',.9,6,0);letrero(W,t,x,2.25,z,.32,Math.atan2(-x,LINEA-z));return{ch,pos};});
    // foco de verdad sobre la vitrina (las luces del mapa no alumbran a los personajes): desde delante y arriba, hacia los tres
    {const f=new THREE.SpotLight('#fff4e6',38,14,.62,.5,1.4);f.position.set(6.2,5.4,22.2);f.target.position.set(10.6,1,22.2);W.scene.add(f,f.target);}
    this.modo(g,'libre');},
  nace:()=>({x:0,y:0,z:LINEA+1.5}),
  modo(g,m){const c=g.campo,P=PRUEBAS[m];Object.assign(c,{modo:m,P,fase:P?'cuenta':'va',cd:P?3:0,t:0,k:0,cab:0,tiros:0,dados:0,sale:0,hueco:0,sig:0,suma:0,sh:false});for(const e of g.ents)if(e.tiro)this.quita(e);
    if(P){const p=g.p;p.pos.set(0,.02,LINEA);p.vel.set(0,0,0);p.yaw=p.pitch=0;p.si=p.rv=p.rh=p.rhT=0;p.reload=0;g.ammo(true);g.ui.ammo(p);}},
  quita(e){e.alive=false;e.fin=0;e.ch.root.visible=false;e.pos.y=e.gy=-50;},
  libre(g){return g.ents.find(e=>e.tiro&&!e.alive&&!(e.fin>0))||g.ents.filter(e=>e.tiro&&!e.alive).sort((a,b)=>a.fin-b.fin)[0];},
  // sitio despejado que se vea entero desde el puesto
  sitio(g,a,b){const W=g.w;for(let i=0;i<60;i++){const x=rand(-12.5,12.5),z=LINEA-rand(a,b);if(!W.free(x,.05,z,.5,1.8)||g.ents.some(o=>o.tiro&&o.alive&&Math.hypot(o.pos.x-x,o.pos.z-z)<1.8))continue;
      let ok=true;for(const q of[-3,0,3])for(const y of[.9,1.6])if(!W.los(V(clamp(g.p.pos.x,-8,8)+q,1.62,LINEA),V(x,y,z)))ok=false;if(ok)return V(x,.02,z);}return V(rand(-2,2),.02,LINEA-12);},
  saca(g,pos,mov){const e=this.libre(g);if(!e)return null;const v=vidaBase(g.val);Object.assign(e,{alive:true,hp:v,max:v,fin:0,qm:0,tag:0,nac:g.campo.t,x0:pos.x,mov,dir:pick([-1,1]),cam:rand(.3,.9),vx:rand(3.2,5.2),ruta:null,crouch:false,h:1.8});e.dmgBy.clear();e.pos.copy(pos);e.gy=pos.y;e.vel.set(0,0,0);e.yaw=Math.atan2(pos.x-g.p.pos.x,pos.z-g.p.pos.z);e.ch.root.visible=true;return e;},
  // cruza de un muro a otro, o se asoma, se para y vuelve
  asoma(g){const i=Math.random()*3|0,s=pick([-1,1]),a=MUROS[s>0?i:i+1],b=MUROS[s>0?i+1:i],e=this.saca(g,V(a,.02,-1.1),0);if(!e)return;e.vx=g.val?5.4:5;e.ruta=Math.random()<.5?[[b,0]]:[[a+s*rand(2,2.6),rand(.45,.8)],[a,0]];},
  update(g,dt){const c=g.campo,p=g.p,P=c.P,o=ops();// la vitrina gira despacio sobre si misma (una vuelta cada 10 s) para ver a los soldados por delante y por detras
    c.giro=(c.giro||0)+dt*PI/5;for(const v of c.vitrina||[])v.ch.update(dt,{pos:v.pos,yaw:c.giro,pitch:0,vel:CERO,ground:true});if(!P&&o.inf&&p.alive)for(const[i,id]of g.eq().entries()){const m=i===p.slot?p.st.mag:g.est(id).mag;if(p.am[i]&&p.am[i].n<m&&i===p.slot&&!p.reload){p.am[i].n=m;g.ui.ammo(p);}}p.nades=Math.max(p.nades,2);if(p.tac.humo<1||p.tac.ciega<1){p.tac={humo:1,ciega:1};g.ui.ammo(p);}p.cohetes=3;
    const viv=g.ents.filter(e=>e.tiro&&e.alive);
    if(!P){c.t+=dt;c.sig-=dt;if(viv.length<6&&c.sig<=0){const[a,b]=RAN[o.dist];this.saca(g,this.sitio(g,a,b),o.mov===2?Math.random()<.6?1:0:o.mov);c.sig=.35;}return;}
    // en las pruebas no se puede pasar del mostrador
    if(p.pos.z<LINEA-2){p.pos.z=LINEA-2;p.vel.z=0;}p.pos.x=clamp(p.pos.x,-9,9);
    if(c.fase==='cuenta'){const a=Math.ceil(c.cd);c.cd-=dt;if(Math.ceil(c.cd)!==a&&c.cd>0)sfx.beep(false);if(c.cd<=0){c.fase='va';sfx.beep(true);}return;}
    if(c.fase!=='va')return;c.t+=dt;
    if(P.t)for(const e of viv)if(c.t-e.nac>P.t)this.quita(e);
    const quedan=P.crono?c.k<P.tot:c.sale<P.tot,n=g.ents.filter(e=>e.tiro&&e.alive).length;
    if(P.crono){while(g.ents.filter(e=>e.tiro&&e.alive).length<Math.min(P.a,P.tot-c.k))if(!this.saca(g,this.sitio(g,P.min,P.max),0))break;}
    else if(quedan&&!n){if(!c.hueco){c.hueco=1;if(!p.reload&&p.am[p.slot].n<p.st.mag){p.am[p.slot].n=p.st.mag;g.ui.ammo(p);}c.sig=c.t+(P.asoma?rand(.3,1):rand(.25,.5));}else if(c.t>=c.sig){c.hueco=0;c.sale++;if(P.asoma)this.asoma(g);else this.saca(g,this.sitio(g,P.min,P.max),0);}}
    if(!quedan&&!n)this.acaba(g);},
  mueve(g,e,dt){if(!e.alive){if(e.fin>0){e.fin-=dt;e.ch.update(dt,{pos:e.pos,yaw:e.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||1});if(e.fin<=0)this.quita(e);}return;}
    let vx=0;if(e.ruta){const r=e.ruta[0];if(!r)return this.quita(e);if(e.par>0){e.par-=dt;if(e.par<=0){e.par=0;e.ruta.shift();}}else{const d=r[0]-e.pos.x;if(Math.abs(d)<.12){if(r[1])e.par=r[1];else e.ruta.shift();}else vx=Math.sign(d)*e.vx;}}
    else if(e.mov){e.cam-=dt;if(e.cam<=0||Math.abs(e.pos.x-e.x0)>2.6&&(e.pos.x-e.x0)*e.dir>0){e.dir=Math.abs(e.pos.x-e.x0)>2.4?-Math.sign(e.pos.x-e.x0):pick([-1,1,1,0].map(v=>v*(e.dir||1)*-1));e.cam=rand(.35,1.1);}vx=e.dir*e.vx;}
    if(e.tag>0){e.tag-=dt/.6;vx*=1-.6*Math.max(0,e.tag);}e.vel.x=damp(e.vel.x,vx,14,dt);const x=e.pos.x+e.vel.x*dt;if(e.ruta||Math.abs(x)<13.4&&g.w.free(x,.05,e.pos.z,.4,1.7))e.pos.x=x;else{e.dir*=-1;e.vel.x=0;}
    e.yaw=Math.atan2(e.pos.x-g.p.pos.x,e.pos.z-g.p.pos.z);e.ch.update(dt,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:true});},
  tiro(g){const c=g.campo;if(c.fase!=='va')return;c.tiros++;c.sh=true;},
  // ultimo golpe: donde ha dado, cuanto ha quitado y cuanto le queda. Los perdigones de un mismo tiro se suman
  golpe(g,e,q,parte){const c=g.campo,u=c.gol,s=u&&u.e===e&&u.t===g.t;c.gol={e,t:g.t,q:(s?u.q:0)+q,p:s&&u.p==='head'?u.p:parte,v:Math.max(0,Math.ceil(e.hp))};},
  da(g){const c=g.campo;if(c.fase==='va'&&c.sh){c.sh=false;c.dados++;}},
  muere(g,e,head){const c=g.campo;e.fin=c.P?.45:.9;if(c.fase!=='va')return;c.k++;c.suma+=c.t-e.nac;if(head)c.cab++;sfx.kill();},
  nums:c=>({k:c.k,cab:c.k?Math.round(c.cab/c.k*100):0,pre:c.tiros?Math.min(100,Math.round(c.dados/c.tiros*100)):0,t:+c.t.toFixed(2),med:c.k?+(c.P?.crono?c.t/c.k:c.suma/c.k).toFixed(2):0}),
  acaba(g){const c=g.campo,m=c.modo,r=this.nums(c),R=recs(),q=R[m]||(R[m]={h:[]});r.arma=g.p.st.name;const nuevo=!q.r||vale(m,r)>vale(m,q.r);const antes=q.r;if(nuevo)q.r=r;q.h.push(PRUEBAS[m].crono?r.t:r.k);if(q.h.length>10)q.h.shift();save();sfx.horn(nuevo);c.res={m,r,nuevo,antes};const res=c.res;this.modo(g,'libre');g.campo.res=res;g.ui.app.campo();}
};
