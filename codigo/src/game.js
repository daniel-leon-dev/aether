import {GRAVEDAD_OBUS,GRAVEDAD_RPG} from './balistica.js';
import {amenaza,lateral,roza,agresor} from './amenaza.js';
import {impacto as impactoIsla} from './brdanos.js';
import {ladoGolpe} from './impacto.js';
import {dirige,salto} from './impulso.js';
import {instinto,recuerda,rodea} from './instinto.js';
import {recoge,suministros,marca,interviene,absorbeClase,cura,naceClase,activo,acredita,activaClase} from './clases.js';
import {paraliza,sector,equipaEspecial,usaEspecial,avanzaEspeciales,animaEspecial} from './especiales.js';
import {rompe,tajoVidrio} from './cristales.js';
import {Puertas} from './aberturas.js';
import {Dinos} from './brdinos.js';
import {Astral} from './astral.js';
import {Horda} from './horda.js';
import {Noche} from './noche.js';
import {Sangre} from './sangre.js';
import {DOMINIO,manejo,cargaTubular,tiempoRecarga,tiempoDesenfunde} from './dominio.js';
import {Killcam} from './killcam.js';
import {Ca} from './caido.js';
import {THREE,clamp,lerp,damp,rand,pick,smooth,angDiff} from './util.js';
import {cubre} from './escudo.js';
import {WEAPONS,stats,vidaBase,danoImpacto,danoExplosion,indicador,makeWeapon,fragModel,rocketModel,viroteModel,filoModel,OPTICS} from './weapons.js';
import {Character} from './character.js';
import {fpArm,doblaDedos,pulgarCuchillo} from './brazos.js';
import {Tacto} from './tacto.js';
import {Mu,pierde} from './mutila.js';
import {Rar} from './raras.js';
import {flashTex} from './fx.js';
import {glowTex} from './textures.js';
import {sfx,listener} from './audio.js';
import {S,save,cfg,mio,aspecto} from './save.js';
import {gana as ganaPase,PASE,cuenta as retoPase} from './pase.js';
import {Z,reserva} from './zombis.js';
import {U} from './duelobot.js';
import {C} from './campo.js';
import {Ra} from './rachas.js';
import {Ta,TACTICAS,modeloTactica} from './tacticas.js';
import {potencia,conserva} from './materiales.js';
import {D,net,eq1} from './duelo.js';
import {Co,dado,baraja} from './coop.js';
import {nace,apunta} from './nacer.js';
import {O} from './objetivos.js';
import {porEquipos,conObjetivo} from './modos.js';
import {F,GENTE_FIESTA,INFECTADO} from './fiesta.js';
import {REPARTO,armaDe,perfil,ideal} from './perfiles.js';
import {BR} from './br.js';
import {armaPartida} from './unarma.js';
import {Bots} from './brbots.js';
import {Red} from './brred.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const NAMES=['Kaelith','Rook','Vórtice','Mara','Dante-7','Oxid','Brasa','Nyx','Tormenta','Hierro','Lince','Zafiro','Corvus','Ágata','Sable','Ónix'];
export const DIFF=[{n:'Recluta',err:.07,react:.62,turn:4.5,dmg:.42,rof:.6},{n:'Regular',err:.043,react:.4,turn:7,dmg:.6,rof:.78},{n:'Veterano',err:.027,react:.25,turn:10,dmg:.82,rof:.92},
  // Elite: el daño es el de Valorant sin rebajar, y al perderte de vista se quedan a ratos apuntando a la esquina (espera = cada cuanto).
  // fija: lo rapido que afinan al verte (los demas 1.6); oye: a cuantos metros oyen correr (agachado, no);
  // guia: cuanto corrigen el retraso al seguir a quien corre de lado (0 nada, 1 todo); ojo: cada cuanto miran;
  // mueve: pasos laterales rapidos entre rafagas, y si les das al cuerpo sin rematarlos se cubren y vuelven apuntando a la cabeza
  {n:'Élite',err:.017,react:.15,turn:15,dmg:1,rof:1,espera:.5,fija:2.8,oye:16,guia:.6,ojo:.5,mueve:1,nade:.5},
  // Leyenda: un escalon por encima de Elite. Apuntan y reaccionan antes, esperan menos al perderte y tiran mas granadas
  {n:'Leyenda',err:.011,react:.1,turn:20,dmg:1.12,rof:1.06,espera:.25,fija:3.6,oye:22,guia:.85,ojo:.4,mueve:1,nade:.7}];
const v0=V(),v1=V(),v2=V(),FW=V(),RT=V(),UP=V(0,1,0);
// bajas que cuentan como habilidad en la tabla final (rachas); las armas especiales llevan s.especial
const RACHAS_N=new Set(['Torreta','Dron','Mortero','Supernova','Perro']);
// cohetes por vida (contando el que ya va cargado)
const COHETES=3;
// jugadores en total, contandote a ti
const GENTE={ffa:6,tdm:8,uno:2};
const BOTW=['ak47','m4a1','vibora','px90','trueno','halcon','m250','ak47','m4a1','vibora','px90','halcon','ak47','trueno','m4a1'];

// segundos desde el clic hasta que el cuchillo arrojadizo sale de la mano
const SUELTA=.13;
// tajo de los bots que van a cuchillo (cuchilleros, infectados y quien se queda sin balas)
const TAJO={name:'Cuchillo'};
// el cuchillo arrojadizo mata siempre: cubre toda la vida, el blindaje de las rachas y las corazas de los zombis
export const danoFilo=(s,e,parte)=>Math.ceil(Math.max(danoImpacto(s,0,parte,!!e.z),e.hp||0,e.max||0)*(e.z?2.5:1)+(e.z?0:300));
export class Game{
  constructor(R,fx,ui){this.R=R;this.fx=fx;this.ui=ui;this.keys={};this.ents=[];this.nades=[];this.state='menu';this.t=0;this.slow=1;
    this.cam=new THREE.PerspectiveCamera(80,1,.1,420);this.vmCam=new THREE.PerspectiveCamera(62,1,.012,6);this.vm=new THREE.Scene();this.vmL=new THREE.DirectionalLight('#fff',2);this.vmF=new THREE.PointLight('#ffb060',0,3,1.5);this.vmL.position.set(.4,1,.5);this.vm.add(this.vmL,this.vmL.target,this.vmF);
    // luces del arma pegadas a la camara: principal desde arriba a la izquierda, relleno y contraluz
    this.vmK=[['#fff2e0',1.5,-.55,1.1,.9],['#cfe0ff',.55,1.2,.15,.8],['#e4eeff',1.25,.7,.9,-1.3]].map(([c,i,x,y,z])=>{const l=new THREE.DirectionalLight(c,i);l.userData.i=i;l.position.set(x,y,z);this.vm.add(l);return l;});
    this.hold=new THREE.Group();this.vm.add(this.hold);this.brazos();
    this.vf=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:flashTex(),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));this.vf.visible=false;this.vm.add(this.vf);
    this.tacto=new Tacto(this.vm);
    const lz=new THREE.Mesh(new THREE.CylinderGeometry(.0009,.0009,1,5).rotateX(PI/2).translate(0,0,-.5),new THREE.MeshBasicMaterial({color:'#ff2a1a',transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));this.lz=lz;this.vm.add(lz);this.lzDot=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#ff3020',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));this.lzDot.userData.keep=1;
    this.initPlayer();}
  initPlayer(){this.p={player:true,name:'Tú',pos:V(),vel:V(),yaw:0,pitch:0,r:.36,h:1.8,hp:100,max:100,k:0,d:0,s:0,hs:0,gold:0,team:-1,slot:0,am:[],eye:1.62,streak:0,charge:0,over:0,nades:2,sway:V(),bob:0,rec:V(),ads:0,kick:0,lastHit:-9,alive:true,cool:0,stepD:0,spread:0,view:V(),shake:0};this.p.ch=new Character(aspecto());}
  // ---------- PARTIDA ----------
  // brazos en primera persona segun el aspecto elegido; se rehacen solo si cambia
  // cambia el cuerpo de un jugador (tu propio cuerpo o el del rival por red) sin perder su sitio en la escena ni su arma
  cuerpo(e,kind){if(!e?.ch||e.ch.kind===kind)return;const v=e.ch,par=v.root.parent,n=new Character(kind);if(par){par.remove(v.root);par.add(n.root);}n.root.position.copy(v.root.position);n.root.rotation.copy(v.root.rotation);n.root.visible=v.root.visible;if(v.gun)n.setGun(v.gun);e.ch=n;}
  brazos(){this.cuerpo(this.p,aspecto());const op=aspecto()!=='nomad';if(this.aOp===op)return;for(const a of[this.aR,this.aL])if(a)this.vm.remove(a.hand,a.arm);this.aOp=op;this.aR=fpArm(true,op);this.aL=fpArm(false,op);for(const a of[this.aR,this.aL])this.vm.add(a.hand,a.arm);}
  start(world,def,keep){this.brazos();if(this.br)BR.limpia(this);this.cam.far=420;this.cam.near=.1;this.cam.updateProjectionMatrix();this.cajas=[];this.corte=null;this.dispositivos=[];this.hachas=[];this.vuelos=[];this.w=world;this.def=def;world.chapotea=(e,q,f)=>{// salpicadura: gotas que suben y caen, un velo de espuma y el sonido
      const x=e.pos.x,z=e.pos.z,y=q.y,k=Math.min(1,f/9),n=f?10+k*22|0:4;for(let i=0;i<n;i++){const a=rand(6.28),r=rand(.4,1.6+k*2.4);this.fx.spark.add(x+Math.cos(a)*.25,y,z+Math.sin(a)*.25,Math.cos(a)*r+e.vel.x*.3,rand(1.2,2.4+k*4),Math.sin(a)*r+e.vel.z*.3,.78,.9,1,.8,rand(.05,.11),rand(.35,.7),-9.8);}
      for(let i=0;i<(f?4:1);i++)this.fx.smoke.add(x+rand(-.3,.3),y+.05,z+rand(-.3,.3),rand(-.3,.3),.25,rand(-.3,.3),.85,.92,.95,f?.35:.18,rand(.5,.9),rand(.6,1),0,1.4);
      if(f||e.player)sfx.chapoteo(v0.set(x,y,z),f?.5+k*.6:.25);};this.net=net.on;this.esp=this.net;this.ajeno=this.net&&!net.host;this.gira=0;this.riv=null;this.mode=this.net?net.op.modo:def.mode;this.una=null;this.eqs=porEquipos(this.mode);this.o=null;this.vuelta=this.vueltaT=0;this.caidos=[];this.zfue=new Set();this.val=this.mode!=='zom'&&!!(this.net?net.val:S.set.tiro);this.t=0;this.nades=[];this.quitaFilos();this.state='count';this.count=3.99;this.time=this.net?(net.op.lim?600:net.op.min*60):S.set.min*60;this.scores=[0,0];this.feed=[];this.slow=1;this.killcam=new Killcam();
    // batalla real: lo prepara todo br.js
    if(this.mode==='br'){this.val=false;this.riv=this.net?D.rival(this):null;this.limit=Infinity;this.z=this.campo=this.uno=null;this.w.scene.add(this.p.ch.root,this.lzDot);if(this.riv)this.w.scene.add(this.riv.ch.root);this.p.ven=null;BR.start(this);return;}
    // los rivales se mantienen de un mapa a otro, pero juegan solo los que caben segun el modo
    // en Elite y Leyenda no hay cuchilleros: a esos niveles solo regalan bajas
    // modo un arma: la misma para todos (solo jugando por tu cuenta)
    this.una=this.net?null:armaPartida(this.mode);
    const az=this.net?dado(net.sm):Math.random;if(!keep||!this.plantilla||this.plantillaDif!==S.set.diff){this.plantillaDif=S.set.diff;const nm=baraja(NAMES,az);this.plantilla=[];for(let i=0;i<BOTW.length;i++){const k=(this.net||S.set.diff>=3)&&REPARTO[i]==='cuchillero'?'soldado':REPARTO[i];this.plantilla.push({name:nm[i],bi:i,perfil:k,wid:armaDe(k,BOTW[i],az)});}}
    const gente=this.gente||(conObjetivo(this.mode)&&(def.gente?16:Math.min(def.half.x,def.half.z)<20||def.half.x<23?8:10))||def.gente||(this.mode==='uno'?0:def.bots)||GENTE[this.mode]||GENTE_FIESTA[this.mode]||GENTE.ffa;this.ents=this.net?[this.p,this.riv=D.rival(this),...(this.mode==='duelo'||this.mode==='uno'?[]:this.plantilla.slice(0,Math.max(0,gente-2)))]:[this.p,...this.plantilla.slice(0,gente-1)];
    this.p.slot=0;this.p.ant=0;this.p.lost=0;this.p.ni=!this.net||net.host?1:2;if(this.riv)this.riv.ni=3-this.p.ni;const order=baraja(this.ents.slice(this.net?2:1),az);this.ents.forEach(e=>{e.team=-1;});if(this.eqs){const sep=this.net&&net.sep;this.gira=sep&&!net.host?1:0;this.p.team=0;if(this.riv)this.riv.team=sep?1:0;order.forEach((e,i)=>e.team=(i<gente/2-(this.net&&!sep?2:1)?0:1)^this.gira);}
    // sin limite de bajas se juega todo el tiempo y gana quien mas lleve
    this.limit=this.net?net.op.lim||Infinity:!S.set.gana?Infinity:def.tope?Math.round(S.set.min*def.tope/5):this.mode==='tdm'?Math.round(S.set.min*8):Math.round(S.set.min*3);
    for(const e of this.plantilla){if(e.widPropia===undefined)e.widPropia=e.wid;e.wid=this.una||e.widPropia;}
    for(const e of this.ents){Object.assign(e,{emboscada:null,lastHit:-9,thr:0,fireT:-9,loud:-9,lastT:-99,alert:-99,atacante:null,atacadoT:-99,k:0,d:0,s:0,hs:0,as:0,ob:0,kg:0,kh:0,gold:0,streak:0,multi:0,lastK:-9,nacio:null,us:0,usa:'',puede:'',cuerpo:e.wid==='cuchillo',quieto:0,apostado:0});if(e.rem)this.w.scene.add(e.ch.root);else if(!e.player){if(e.ch)e.ch.root.removeFromParent();Object.assign(e,{ni:e.bi+3,aj:this.net&&!net.host,sn:[],prot:0,qm:0,dmgBy:new Map(),alive:false,pos:V(),vel:V(),yaw:0,pitch:0,r:.34,h:1.8,max:100,skill:rand(.8,1.25),ch:new Character(this.br?'sol':e.bi%2?'bosque':'polaco',e.bi,e.team),st:stats(e.wid,{},this.val),aim:V(),stT:0,std:0,cr:false,see:false,lastT:-99,ng:0,loud:-9,cool:0,burst:0,sk:0,nz:rand(99),next:rand(.3)});e.ch.setGun(makeWeapon(e.wid,{},true));this.w.scene.add(e.ch.root);}}
    this.w.scene.add(this.p.ch.root,this.lzDot);this.z=this.campo=this.uno=null;if(this.mode==='zom')Z.start(this);if(this.mode==='campo')C.start(this);if(this.mode==='uno')U.start(this,net.op.meta);Ra.start(this);Ta.start(this);O.start(this);F.start(this,this.net?dado(net.sm):Math.random);this.p.ven=null;this.blob();for(const e of this.ents)if(!e.player&&!e.z&&e.ch)e.ch.enemigo(this.enemies(this.p,e));for(const e of this.ents)if(e.rem||e.tiro)e.alive=false;else if(e.aj)e.ch.root.visible=false;else this.spawn(e,true);this.equip(true);this.setThird(false);this.ui.newMatch(this);}
  // armas que llevas: en zombis pueden ser las compradas durante la partida
  eq(){if(this.br)return BR.eq(this);return this.z?this.z.eq:this.fi?.eq||(this.una?[this.una,this.una]:null)||(this.campo||this.net&&net.justo?eq1():S.eq);}
  // el equipamiento comprado no cuenta en un 1 contra 1 igualado
  gear(k){return!(this.net&&net.justo)&&this.mode!=='uno'&&S.gear.includes(k);}
  est(id){const s=stats(id,this.cf(id),this.val);return this.z?Z.arma(this,s,id):s;}
  cf(id){if(this.br)return BR.cf(this,id);const c=cfg(id);if(this.net&&net.justo){const{skin,optic,charm,forma}=c;return{skin,optic,charm,forma};}const piel=this.z&&Astral.piel(this.z,id);if(piel)Astral.apunta(id,piel);return piel?{...c,skin:piel,legendaria:['eclipse','mandibula','ciclon'].includes(id)}:c;}
  blob(){const g=new THREE.PlaneGeometry(1.15,1.15).rotateX(-PI/2),m=new THREE.MeshBasicMaterial({map:glowTex(),color:'#000',transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});this.bl=new THREE.InstancedMesh(g,m,Math.max(this.ents.length,this.z?64:0));this.bl.frustumCulled=false;this.w.scene.add(this.bl);}
  enviaRonda(){net.manda({t:'ronda',n:this.uno.n+1,sc:this.scores});}
  enemies(a,b){return a!==b&&(a.team<0||a.team!==b.team);}
  spawn(e,first){e.marca=0;e.impulso=e.inmune=e.paralisis=0;if(this.z&&!first)return;const fijo=(first&&this.mode==='duelo'&&D.nace(this))||(this.campo&&C.nace())||(this.uno&&U.nace(this,e)),best=fijo||(this.br?{x:0,y:500,z:0,yaw:0}:this.z?pick(this.w.nodes):nace(this,e,first));
    e.pos.set(best.x,best.y+.02,best.z);e.vel.set(0,0,0);e.alive=true;e.lateral=0;e.tag=0;e.caza=e.meta=null;e.hp=e.max=vidaBase(this.val)+(e.player&&this.gear('chaleco')?25:0);e.prot=first?0:e.player||e.rem||!this.val?1.8:.6;e.qm=0;if(!e.player)e.ch.root.visible=true;e.yaw=best.yaw??Math.atan2(best.x,best.z);e.pitch=0;e.path=null;e.target=null;e.seenT=0;e.reload=0;e.crouch=false;e.h=1.8;e.last=null;e.hist=[];e.dmgBy=new Map();e.streak=0;
    if(e.player){e.fireT=-9;if(this.z)Z.nace(this);naceClase(this);e.eye=1.62;e.stepUp=0;e.nades=this.gear('granadas4')?4:2;e.tac=Ta.lleva(this);e.ciega=0;e.ads=0;e.melee=0;e.filo=null;e.toss=0;e.thr=0;e.nq=0;e.cohetes=COHETES;e.runT=0;e.pedido=e.borde=e.inercia=e.aterriza=-1;e.apoyo=e.jl=false;e.slide=0;e.rec.set(0,0,0);e.si=e.rv=e.rh=e.rhT=0;this.ammo(true);
      if(!this.z){e.slot=e.principal;e.ant=0;if(!first)this.equip();}
      else if(e.slot>=2&&!first){e.slot=e.ant||0;this.equip();}this.setThird(this.third);this.ui.spawned();}else{e.cub=null;e.cuT=0;e.ciega=0;e.ammo=e.st.mag;e.next=this.t+rand(.2);}if(this.fi)F.nace(this,e);}
  // lo que hay en cada hueco: 0 y 1 las armas, 2 el cuchillo, 3 Bastión, 4 y 5 las especiales de la principal y de la secundaria
  en(i){if(this.br)return BR.en(this,i);if(this.uno?.oeste)return i===2?'cuchillo':'matador';if(i===4&&!this.z)return this.p.especial||'arco';if(i===5&&!this.z)return this.p.especial2||'duales';return i===3&&!this.z?'bastion':i===2?'cuchillo':this.eq()[i];}
  ammo(){if(this.br)return BR.ammo(this);const p=this.p;p.am=this.eq().map(id=>{const s=this.est(id);return{n:s.mag,r:this.z?reserva(s):0};});if(this.fi?.eq)return F.municion(this);if(this.una){p.principal=0;p.secundaria=1;p.especial=p.especial2=null;p.am.push({n:1},{n:1});return;}if(!this.z){p.am.push({n:1},{n:1});p.cargasEspeciales=new Map();equipaEspecial(this,S.principalExtra||null,1);equipaEspecial(this,S.secundariaExtra||null,2);}}
  // monta el arma equipada en las manos
  equip(refill){const p=this.p;if(p.slot>=3&&this.z)p.slot=0;const id=this.en(p.slot);p.tension=0;p.seco=false;p.id=id;p.cu=null;p.trk=id==='cuchillo'&&p.slot===2?{k:trucosDe(this.cf(id).forma).saca[0],t:-.22,fin:trucosDe(this.cf(id).forma).saca[1],corto:1}:null;p.ads=0;p.melee=0;this.rapido=false;p.st=this.est(id);if(refill||!p.am[p.slot])this.ammo();p.am.forEach((a,i)=>{const m=this.est(this.en(i)).mag;if(a&&!this.z&&!this.br&&!this.fi){const w=this.en(i);if(a.w&&a.w!==w)a.n=m;a.w=w;} // si en ese hueco hay otra arma (cambiada en la armeria), sale con el cargador lleno
    if(a.n>m){if(this.z)a.r+=a.n-m;a.n=m;}});
    if(this.gun)this.hold.remove(this.gun);this.gun=makeWeapon(id,this.cf(id));this.hold.add(this.gun);p.ch.setGun(makeWeapon(id,this.cf(id),true));p.reload=0;p.draw=1;this.tacto.limpia();p.cool=Math.max(p.cool,.05);p.gir=0;this.charmV=V();this.charmA=V();sfx.mecanismo(0,p.st.snd);this.ui.weapon(p);if(this.net)net.arma();}
  swap(i){if(this.killcam.clip||this.p.caido)return;const p=this.p;if(i>2&&!(this.br&&i===6))return;if(this.z?.eq&&i<2&&this.z.eq.length<2)i=0;
    if(this.fi&&!F.cambia(this,i))return;
    // con un arma solo se cambia entre ella y el cuchillo
    if(this.una&&i!==0&&i!==2)return;
    if(i===0&&!this.z)i=p.principal;
    if(i===1&&!this.z)i=p.secundaria||1;
    if(i===p.slot||!p.alive)return;if(!this.en(i))return;if(p.slot!==2)p.ant=p.slot===1||p.slot===5?1:0;p.slot=i;this.equip();}
  setThird(b){this.third=b;}
  // ---------- BUCLE ----------
  update(dt){
    Ra.ve(!this.killcam.clip);Ta.ve(this,!this.killcam.clip);
    if(this.killcam.clip){this.killcam.update(this,dt);return;}
    if(this.state==='play'&&!this.campo&&(!this.br||BR.grabar(this))&&(!this.net||!this.z))this.killcam.record(this);
    if(this.state==='count'&&!this.esp){const c=this.count|0;this.count-=dt;if((this.count|0)!==c&&this.count>0)sfx.beep(false);if(this.count<=1){this.state='play';sfx.beep(true);this.ui.go();}this.ui.countdown(this.count);}
    if(this.uno)U.update(this,dt);else if(this.o)O.update(this,dt);else if(this.state==='play'&&!this.z&&!this.campo&&!this.br){const s0=Math.ceil(this.time);this.time-=dt;if(this.limit===Infinity&&Math.ceil(this.time)<s0){if(s0===61)this.ui.toast('Último minuto');if(s0<=11&&s0>1)sfx.beep(false);}if((!this.net||net.host)&&(this.time<=0||(this.eqs?Math.max(...this.scores)>=this.limit:this.ents.some(e=>e.k>=this.limit))))this.finish();}
    if(this.fi)F.update(this,dt);
    const live=this.state==='play';this.t+=dt;
    this.player(dt,live);if(this.br)BR.update(this,dt);if(this.killcam.clip)return;if(live)for(const e of[...this.ents])if(e.qm>0&&e.alive){const a=Math.ceil(e.qm/.3);e.qm-=dt;if(!e.player)this.fx.spark.add(e.pos.x+rand(-.25,.25),e.pos.y+rand(.2,1.5),e.pos.z+rand(-.25,.25),0,rand(1,2.4),0,2.4,.9,.15,.8,rand(.12,.26),rand(.2,.4),0,-.3);if(Math.ceil(e.qm/.3)!==a)this.damage(e,e.qs.fuego*.3,e.qb,false,e.pos,e.qs);}if(this.killcam.clip)return;if(this.z)Z.update(this,dt);if(this.killcam.clip)return;if(this.campo)C.update(this,dt);for(const e of[...this.ents])if(e.z)Z.mueve(this,e,dt,live);else if(e.rem)this.br?Red.mueveRival(this,e,dt):D.mueve(this,e,dt);else if(e.aj)this.br?Red.mueveBot(this,e,dt):Co.mueve(this,e,dt);else if(e.tiro&&!e.player)C.mueve(this,e,dt);else if(e.brb){try{Bots.update(this,e,dt,live);}catch(er){this.fallaBot(e,er);}}else if(!e.player&&!e.zbr){this.w.veto=e.veto;this.w.vt=this.t;try{this.bot(e,dt,live&&!(this.o?.fin>0));}catch(er){this.fallaBot(e,er);}this.w.veto=null;}if(this.net){D.estado(this,dt);if(net.host&&this.mode!=='duelo')Co.foto(this,dt);}
    if(this.killcam.clip)return;
    recoge(this);avanzaEspeciales(this,dt);this.projectiles(dt);Ta.update(this,dt);Ra.update(this,dt);if(this.killcam.clip)return;Sangre.update(this,dt);this.fx.update(dt);
    let i=0;this.bl.count=Math.min(this.ents.length,this.bl.instanceMatrix.count);for(const e of this.ents){if(i>=this.bl.count)break;const vis=!(e.player&&!this.third&&e.alive);const k=e.alive?1:.6;v0.set(e.pos.x,(e.gy??e.pos.y)+.03,e.pos.z);M4.makeScale(k,1,k).setPosition(v0);if(!vis)M4.makeScale(.8,1,.8).setPosition(v0);this.bl.setMatrixAt(i++,M4);}this.bl.instanceMatrix.needsUpdate=true;
    for(const c of this.w.anim)c(this.t,dt);}
  finish(){this.state='end';const p=this.p;let win;if(this.net&&net.host)D.fin(this);const orden=this.fi?F.orden(this):(a,b)=>b.k-a.k||a.d-b.d;const rank=[...this.ents].sort((a,b)=>orden(a,b)||(this.net?a.ni-b.ni:0));if(this.eqs)win=this.scores[0]===this.scores[1]?0:this.scores[0]>this.scores[1]?1:-1;else if(this.uno)win=this.scores[0]>this.scores[1]?1:-1;else if(this.fi)win=F.gana(this,rank);else win=this.mode==='duelo'&&p.k===this.riv.k?0:rank[0]===p?1:-1;if(win>0){S.st.win++;}const bonus=this.uno&&!this.net?U.fin(this):win>0?1000:rank.indexOf(p)<3?500:250;S.gold+=bonus;p.gold+=bonus;S.st.g++;save();ganaPase(PASE.partida+(win>0?PASE.victoria:0));retoPase('partida');if(win>0)retoPase('victoria');
    // primero la repetición de la última baja y luego el resultado; con un menú abierto no se repite nada
    const cierra=ya=>{sfx.horn(win>0);this.slow=.25;this.ui.end({win,rank,bonus,scores:this.scores,mode:this.mode,p,ya});};if(this.ui.cur!==null||!this.killcam.final(this,()=>cierra(true)))cierra(false);}
  // ---------- JUGADOR ----------
  look(dx,dy){if(this.killcam.clip)return;const p=this.p;if(!p.alive||this.state==='end')return;if(S.set.invx)dx=-dx;if(S.set.invy)dy=-dy;const op=p.st.op,z=lerp(1,(op.scope?S.set.lupa:S.set.apunta)/(op.scope||p.st.v?op.zoom:1.25),p.ads),k=.07*PI/180*S.set.sv*z;p.yaw-=dx*k;p.pitch=clamp(p.pitch-dy*k,-1.5,1.5);p.sway.x=clamp(p.sway.x+dx*.00016,-.05,.05);p.sway.y=clamp(p.sway.y+dy*.00016,-.05,.05);}
  player(dt,live){
    if(this.br&&BR.controla(this,dt,live))return;
    const p=this.p,K0=p.paralisis>this.t?{}:p.caido?Ca.teclas(this.keys):this.keys,g=this.R;
    // duelo del oeste: cada uno se queda en su sitio (se puede mirar y disparar, no andar ni saltar)
    const K=this.uno?.oeste?{...K0,KeyW:0,KeyA:0,KeyS:0,KeyD:0,Space:0,KeyC:0,ControlLeft:0,ShiftLeft:0}:K0;
    if(!p.alive){p.resp-=dt;if(!(this.o&&O.mirando(this,dt)))this.deathCam(dt);p.ch.root.visible=true;p.ch.update(dt,{pos:p.pos,yaw:p.dy,pitch:0,vel:v0.set(0,0,0),ground:true,dead:true,deadF:p.df});if(p.resp<=0&&live&&!p.fuera)this.spawn(p);return;}
    if(p.prot>0)p.prot-=dt;
    const fz=this.state==='count'||this.state==='end'||this.o?.fin>0||!!p.usa,mv=fz?0:1,ix=((K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0))*mv,iz=((K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0))*mv;
    p.runT=p.sprint?1:Math.max(0,(p.runT||0)-dt*4.2);const wantAds=!['balistico','c4','duales','katana'].includes(p.id)&&K.M2&&p.slot!==2&&p.runT<.35&&!p.reload&&p.draw<.4&&!(p.melee>0)&&!fz,ats=p.st.ads*(this.gear('manos')?.75:1);p.ads=clamp(p.ads+(wantAds?dt:-dt)/ats,0,1);
    let cr=K.ControlLeft||K.KeyC;const libre=!!mv&&!p.caido&&!(p.paralisis>this.t)&&!this.z?.director?.atrapado;
    if(cr&&!p.cr&&!p.ground&&p.vel.y<0&&libre)p.aterriza=this.t+.18;
    const enlace=p.aterriza>=this.t&&Math.hypot(p.vel.x,p.vel.z)>4;
    if(p.ground||!libre)p.aterriza=-1;
    if(libre&&p.ground&&((cr&&!p.cr&&p.sprint)||enlace)&&!(p.slide>0)){p.slide=.75;p.sv=V(p.vel.x,0,p.vel.z).normalize().multiplyScalar(9.6);sfx.slide(this.def.snow);}p.cr=cr;if(p.slide>0){p.slide-=dt;if(!p.ground&&p.slide<.4)p.slide=0;}
    const low=cr||p.slide>0;if(low)p.h=1.25;else if(p.h<1.8&&this.w.free(p.pos.x,p.pos.y+.1,p.pos.z,p.r,1.7))p.h=1.8;p.crouch=p.h<1.5;
    const shift=K.ShiftLeft||K.ShiftRight;
    p.sprint=!!(shift&&iz>0&&!p.crouch&&!K.M2&&p.ads<.2&&!(K.M1&&p.cool>0&&!p.reload));
    p.silencio=activo(this,'infiltrado');
    const sig=p.silencio||this.val&&p.crouch;p.tag=Math.max(0,(p.tag||0)-dt/.6);
    const base=(this.val?this.vmax()*(p.crouch?.5:p.sprint?(p.slot===2?1.1:1.3):1)*(1-.6*p.tag):(p.crouch?2.7:p.sprint?7.3:5)*p.st.mv)*(this.gear('botas')?1.08:1)*(this.z&&this.z.per.pies?1.14:1)*(p.rol==='juggernaut'&&p.coraza>0?.85:1)*(p.infectado?INFECTADO.corre:1)*(activo(this,'asalto')?1.22:1)*(p.caido?.38:1)*(p.brVel??1)*lerp(1,p.slot===3?.52:this.val?.95:.62,p.ads);
    const sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),l=Math.hypot(ix,iz)||1;let tx=(ix*cy-iz*sy)/l*base,tz=(-ix*sy-iz*cy)/l*base;
    if(p.slide>0){dirige(p.sv,ix,dt);const f=.35+p.slide*.9;tx=p.sv.x*Math.min(1,f);tz=p.sv.z*Math.min(1,f);}
    const ac=p.ground?(ix||iz?13:15):p.inercia>this.t?.65:2.2;p.vel.x=damp(p.vel.x,tx,ac,dt);p.vel.z=damp(p.vel.z,tz,ac,dt);
    p.jumped=salto(p,this.w,this.t,!!K.Space&&!(p.nada&&this.br),libre,iz,ix,sy,cy);
    if(p.jumped)sfx.step(null,.4,this.def.snow);
    p.snap=!p.jumped;
    if(p.impulso>this.t&&!fz&&!(p.paralisis>this.t)){
      p.vel.x=p.rumbo.x*14;p.vel.z=p.rumbo.z*14;
    }
    const wasG=p.ground;if(this.z?.director?.atrapado)p.vel.x=p.vel.z=0;this.w.move(p,dt);p.gy=p.pos.y;if(!p.ground){const d=this.w.ray(p.pos.x,p.pos.y+.1,p.pos.z,0,-1,0,12);p.gy=p.pos.y+.1-(d===Infinity?50:d);}
    p.stepUp=damp(p.stepUp||0,0,14,dt);if(p.land&&!wasG){p.dip=Math.min(.16,p.land*.013);if(p.land>4)sfx.step(null,.7,this.def.snow);}p.land=0;p.dip=damp(p.dip||0,0,8,dt);
    const hs=Math.hypot(p.vel.x,p.vel.z);if(p.ground&&hs>1&&!(p.slide>0)){p.stepD+=hs*dt;p.bob+=hs*dt*(p.sprint?1.25:1.5);if(p.stepD>(p.sprint?2.5:2)){p.stepD=0;if(!sig)sfx.step(null,p.crouch?.1:p.sprint?.42:.26,this.def.snow);}}p.bobA=damp(p.bobA||0,p.ground&&!(p.slide>0)?clamp(hs/5,0,1.4):0,9,dt);
    p.eye=damp(p.eye,(p.caido?.55:p.nada&&this.br?1.42:p.crouch?1.02:1.62)*(p.escalaBR||1),p.caido?6:p.nada?3:12,dt);
    // vida
    if(!this.br&&this.t-p.lastHit>4&&p.hp<p.max&&(!this.val||this.gear('botiquin'))){p.hp=Math.min(p.max,p.hp+dt*(this.gear('botiquin')&&!this.val?52:26));if(p.hp>=p.max)p.dmgBy.clear();}
    this.controlArma(dt,live,K);
    // camara
    p.shake=damp(p.shake,0,7,dt);const c=this.cam,b=this.val?0:p.bobA*(1-p.ads*.85);// la vista nunca pasa del techo que haya encima (al agacharse en el aire o bajar un escalon quedaba por encima de la cabeza)
    let techo=1e9;for(const q of this.w.near(p.pos.x,p.pos.z,p.r,[]))if(q.y0>=p.pos.y+p.h-.06&&q.y0<techo&&q.x1>p.pos.x-p.r&&q.x0<p.pos.x+p.r&&q.z1>p.pos.z-p.r&&q.z0<p.pos.z+p.r)techo=q.y0;
    const ey=Math.min(techo-.21,p.pos.y+p.eye-p.stepUp-p.dip+Math.sin(p.bob*2)*.022*b);
    c.rotation.set(clamp(p.pitch+p.rv,-1.55,1.55)+rand(-1,1)*p.shake*.02-p.dip*(this.val?0:.12),p.yaw+p.rh+rand(-1,1)*p.shake*.02,Math.sin(p.bob)*.004*b-ix*.008+(p.slide>0?.05:0),'YXZ');if(p.ads>.3&&p.bobA>.05&&!this.val){const q=p.bobA*p.ads*(p.st.op.scope?.0042:.0034);c.rotation.y+=Math.sin(p.bob)*q;c.rotation.x+=Math.sin(p.bob*2)*q*.8;}c.position.set(p.pos.x+Math.cos(p.yaw)*Math.sin(p.bob)*.02*b,ey,p.pos.z-Math.sin(p.yaw)*Math.sin(p.bob)*.02*b);
    const op=p.st.op,z=op.scope?op.zoom:op.zoom,ad=smooth(p.ads);this.scoped=op.scope&&p.ads>.88&&!this.third;const fv=this.val?FOVV:S.set.fov,fz2=op.scope?(this.scoped?2*Math.atan(Math.tan(fv*PI/360)/z)*180/PI:fv*lerp(1,.86,ad)):2*Math.atan(Math.tan(fv*PI/360)/lerp(1,z,ad))*180/PI;c.fov=fz2+(p.sprint?3:0)*(1-ad);
    this.view={x:c.position.x,y:Math.min(techo-.21,p.pos.y+p.eye-p.stepUp),z:c.position.z};
    if(this.third){this.tpCam(c,2.7-ad*1.3);}
    c.updateProjectionMatrix();c.updateMatrixWorld();listener(c.position,p.yaw,this.w);
    p.ch.root.visible=this.third;if(this.third)p.ch.update(dt,{pos:v2.copy(p.pos).setY(p.pos.y-p.stepUp),yaw:p.yaw,pitch:p.pitch,vel:p.vel,ground:p.ground,crouch:p.crouch,reload:p.reload?1-p.reload:0,sprint:p.sprint,guardia:p.ads>=.75});
    this.viewmodel(dt,ix);this.aimInfo();
  }
  controlArma(dt,live,K){
    const p=this.p;
    // arma
    p.cool-=dt;p.draw=Math.max(0,p.draw-dt/tiempoDesenfunde(p.st)/(p.st.v?p.st.v.eq/.85*(this.gear('manos')?.7:1):this.gear('manos')?.28:.4));p.spread=damp(p.spread,0,7,dt);if(p.over>0){p.over-=dt;if(p.over<=0)p.charge=0;}if(p.st.giro){const w=live&&(K.M1||K.M2)&&!p.reload;p.gir=clamp((p.gir||0)+(w?dt*p.st.giro/.65:-dt/1.1),0,1);}
    const am=p.am[p.slot];
    if(p.reload>0){
      const tubular=p.st.pump,inicio=p.inicioRecarga;
      const duracion=tubular?cargaTubular(p.st,inicio,0).duracion:tiempoRecarga(p.st,am.n);
      p.reload=Math.max(0,p.reload-dt/duracion);
      const f=1-p.reload;
      if(tubular){
        const {n}=cargaTubular(p.st,inicio,f);
        if(n>am.n){
          if(this.br)BR.mete(this,am,p.st,n);else if(this.z)Z.mete(am,{mag:n});else am.n=n;
          if((this.z||this.br)&&!am.r)p.reload=0;
          sfx.mecanismo(1,p.st.snd);this.ui.ammo(p);
        }
      }else for(const [fase,a] of [.2,.55,.72,.86].entries()){
        if(f>=a&&p.rs<a){p.rs=a;sfx.mecanismo(fase,p.st.snd);}
      }
      if(!p.reload){
        if(!tubular){if(this.br)BR.mete(this,am,p.st,p.st.mag);else if(this.z&&!p.st.rocket)Z.mete(am,p.st);else am.n=p.st.mag;}
        am.serie=0;this.ui.ammo(p);
      }
    }
    if(p.nq>0){p.nq-=dt;this.throwNade(p,undefined,p.nk);}
    if(p.filo&&(p.filo.t-=dt)<=0){const q=p.filo;p.filo=null;if(p.alive&&this.state==='play')this.sueltaFilo(q);}
    if(p.melee>0){
      const antes=p.melee;
      p.melee=Math.max(0,antes-dt*2.6);
      if(live&&antes>.66&&p.melee<=.66)this.corta();
    }
    if(p.usa){p.tr=true;p.ads=0;}else if(p.slot===2)this.cuchillo(dt,K,live);else if(p.slot>=4&&p.slot!==6){if(live)usaEspecial(this,K,dt);}else if(p.slot===3){if(live&&K.M1)this.melee();}else if(live){if(K.KeyR){this.doReload();}
      const trig=K.M1&&(p.st.auto||!p.tr);if(trig&&p.draw<=.15&&!(p.melee>.3)&&p.slideOk!==0){if(am.n>0){if(p.reload>0&&p.st.pump)p.reload=0;if(p.cool<=0&&!p.reload&&(!p.st.giro||p.gir>.5)){p.sprint=false;this.playerFire(am);p.tr=true;}}else if(!p.tr&&!p.reload){sfx.dry();p.tr=true;this.doReload();}}if(!K.M1)p.tr=false;}
    // recuperacion del retroceso
    const rx=p.rec.x*Math.min(1,dt*9),ry=p.rec.y*Math.min(1,dt*9);p.rec.x-=rx;p.rec.y-=ry;p.pitch-=rx*.55;p.yaw-=ry*.3;
    this.retro(dt);
  }
  tpCam(c,d){FW.set(0,0,-1).applyQuaternion(c.quaternion);RT.set(1,0,0).applyQuaternion(c.quaternion);const o=v0.copy(c.position).addScaledVector(UP,.12),t=v1.copy(o).addScaledVector(RT,.55).addScaledVector(FW,-d),D=v2.copy(t).sub(o),L=D.length();D.divideScalar(L);const h=this.w.ray(o.x,o.y,o.z,D.x,D.y,D.z,L+.2);c.position.copy(o).addScaledVector(D,Math.min(L,h-.2));}
  deathCam(dt){const p=this.p,c=this.cam;p.dt+=dt;const a=p.dyc+p.dt*.25,k=p.killer;const o=v0.set(p.pos.x,p.pos.y+.9,p.pos.z),d=v1.set(Math.sin(a)*3,1.5,Math.cos(a)*3),L=d.length();d.divideScalar(L);const h=this.w.ray(o.x,o.y,o.z,d.x,d.y,d.z,L+.2);v2.copy(o).addScaledVector(d,Math.max(.4,Math.min(L,h-.2)));if(p.dt<dt*1.5)c.position.copy(v2);c.position.lerp(v2,1-Math.exp(-8*dt));if(k&&k!==p&&p.dt>1.6&&k.pos){p.lk=(p.lk||V().copy(o));p.lk.lerp(v2.set(k.pos.x,k.pos.y+1.2,k.pos.z),1-Math.exp(-4*dt));c.lookAt(p.lk);}else{p.lk=null;c.lookAt(o.x,o.y-.4,o.z);}c.fov=70;c.updateProjectionMatrix();c.updateMatrixWorld();listener(c.position,c.rotation.y,this.w);this.scoped=false;}
  doReload(){const p=this.p,a=p.am[p.slot];if(this.fi?.sinRecarga&&p.slot<2){if(!a.n&&this.t-(p.avC??-9)>1.5){p.avC=this.t;this.ui.toast('Sin balas · consigue otra con una baja o usa el cuchillo (V)');}return;}if(p.reload||a.n>=p.st.mag||p.draw>.3)return;if(p.st.rocket&&p.cohetes<=0){if(this.t-(p.avC??-9)>1.5){p.avC=this.t;this.ui.toast(''+(this.z?'Sin cohetes · se reponen en cada ronda':'Sin cohetes · se reponen al reaparecer')+'');}return;}if((this.z||this.br)&&!p.st.rocket&&!(a.r>0)){if(!a.n&&this.t-(p.avC??-9)>1.5){p.avC=this.t;this.ui.toast(this.br?'Sin munición para esta arma':'Sin munición · cómprala o cambia de arma');}return;}p.inicioRecarga=a.n;p.reload=1;p.rs=0;}
  dirFrom(yaw,pitch,sp,o){const a=rand(PI*2),r=Math.sqrt(Math.random())*sp;return o.set(0,0,-1).applyAxisAngle(v2.set(1,0,0),pitch+Math.sin(a)*r).applyAxisAngle(UP,yaw+Math.cos(a)*r);}
  // dispersion real del jugador ahora mismo (radianes). La mira en pantalla usa este mismo numero
  vmax(){const s=this.p.st;return 6.75*(s.v?s.v.run*s.k.mv:s.mv*.8);}
  aimSpread(){const p=this.p,s=p.st;if(s.v){const v=s.v,f=Math.hypot(p.vel.x,p.vel.z)/this.vmax(),e=v.e;
      // quieto (menos del 30 % de tu velocidad) la bala va donde apuntas; andando, corriendo o saltando se abre
      const mov=!p.ground?e[3]:f<.3?0:p.crouch&&!(p.slide>0)?e[1]:lerp(e[0],e[2],clamp((f-.6)/.3,0,1));return(lerp(v.fb[0],v.fb[1],smooth(p.ads))*s.k.sp*(p.crouch?.85:1)+v.gr*Math.min(1,p.si/8)*(p.crouch?.85:1)+mov)*PI/180;}
    const mv=clamp(Math.hypot(p.vel.x,p.vel.z)/5,0,1.6),air=p.ground?0:1,coh=s.rocket?air*.045+mv*.014:0,light=s.slot===2||s.cls==='subfusiles'?.65:1;
    const hip=s.sp*.5*(s.cad??1)*(p.crouch?.7:1)*(1+mv*.42+air*.9)+(s.cadMov||0)*Math.min(1,mv)+(s.cad?air*.03:0)+p.spread*.5*(s.cad?.35:1)+(p.runT||0)*.022+coh,ads=.0005+coh+mv*.036*light*(s.op.scope?1.25:1)+air*.035+p.spread*.2+(p.runT||0)*.03;return lerp(hip,ads,smooth(p.ads));}
  // retroceso de Valorant: la rafaga sube y luego se va a los lados; al soltar, la mira vuelve sola a donde estaba
  retro(dt){const p=this.p,s=p.st;p.si=p.si||0;p.rv=p.rv||0;p.rh=p.rh||0;p.rhT=p.rhT||0;const v=s.v;if(this.t-(p.fireT??-9)>Math.max(.11,75/s.rof)){p.si=Math.max(0,p.si-dt*(8+p.si*6));p.rhT=damp(p.rhT,0,10,dt);}
    const up=v?v.up*s.k.rec*Math.pow(Math.min(1,p.si/v.n),1.3)*(p.rm||1)*PI/180:0;p.rv=damp(p.rv,up,p.rv<up?30:14,dt);p.rh=damp(p.rh,p.rhT,24,dt);}
  patea(factor=1){const p=this.p,s=p.st,v=s.v,c=s.k.rec*factor*(p.crouch?.85:1);if(p.si<1){p.rd=Math.random()<.5?-1:1;p.rn=0;}p.si=Math.min(p.si+1,v.n+3);p.rm=factor*(p.crouch?.85:1)*(Math.hypot(p.vel.x,p.vel.z)>this.vmax()*.7?1.5:1);
    const L=v.sd*c*PI/180;p.rhT+=rand(-1,1)*L*.06;if(p.si>v.n*.6){p.rhT+=p.rd*L*.3;p.rn++;if(p.rhT*p.rd>L||p.rn>4&&Math.random()<.14){p.rd*=-1;p.rn=0;}}}
  playerFire(am){this.p.prot=0;const p=this.p,s=p.st,over=p.over>0&&s.arc;const ajuste=manejo(s,p,am,this.t);
    am.ultimo=this.t;am.serie=ajuste.serie;
    if(this.campo)C.tiro(this);const rapido=this.z?.rapido>this.t;am.n-=over||rapido?0:1;p.cool=(s.v?Math.max(p.cool,-1/60):0)+60/(s.rof*(over||rapido?1.45:1)*(s.v?lerp(1,s.v.ar,p.ads):1)*(s.giro?p.gir:1));if(this.z&&p.id==='ciclon'){const a=this.z.astral;if((a.calor+=3)>=100){a.calor=100;p.cool=2.8;this.ui.toast('Tempestad · sobrecalentada');}}if(this.gun?.userData.a.par){p.lado=!p.lado;this.gun.userData.muzzle.x=p.lado?this.gun.userData.a.par:0;}
    const hs=Math.hypot(p.vel.x,p.vel.z),sp=this.aimSpread()*ajuste.preciso*(over?.3:1);const n=s.pel||1;
    const o=v1.set(this.view.x,this.view.y,this.view.z).clone(),mz=p.veh?o.clone():this.third?this.muzW(p):this.muzV();let yaw=p.yaw+p.rh,pit=p.pitch+p.rv;
    if(this.third||p.veh){const c=this.cam;FW.set(0,0,-1).applyQuaternion(c.quaternion);const t=this.trace(c.position,FW,p,p.veh?700:200);v0.copy(c.position).addScaledVector(FW,Math.max(3.4,t.d)).sub(o).normalize();yaw=Math.atan2(-v0.x,-v0.z);pit=Math.asin(v0.y);}
    const ds=[];
    if(s.hoja){
      // primero se arma el brazo: el cuchillo sale de la mano un instante despues
      p.filo={t:SUELTA,s,k:ajuste.preciso};p.ch.tiro=1;
    }else if(s.raro&&!s.mixto)Rar.dispara(this,p,s.raro,o,this.dirFrom(yaw,pit,0,V()),mz,this.z?.niv[s.id]||0);else if(s.rocket){p.cohetes--;this.rocket(p,mz,this.dirFrom(yaw,pit,sp,V()));}else if(s.virote)this.virote(p,mz,this.dirFrom(yaw,pit,sp,V()));else for(let i=0;i<n;i++){const d=this.dirFrom(yaw,pit,s.pel&&!s.v?s.sp*ajuste.preciso*(1-p.ads*.35):sp,V());ds.push(d);this.shoot(p,o,d,am.n===0&&s.mag>1?{...s,ultima:true}:s,mz,i<4,over);}if(s.mixto&&ds[0])Rar.caldera(this,p,o,ds[0],mz,this.z?.niv[s.id]||0);if(this.net&&!s.hoja&&(!s.raro||s.mixto))D.disparo(this,o,ds,over);
    if(s.llama)sfx.llama();else if(s.virote&&!s.bengala)sfx.cuerda();else if(s.hoja);else sfx.shot(s.snd,null,s.sup,this.w.ray(o.x,o.y,o.z,0,1,0,6)<6);if(over)sfx.arc(null);if(s.hoja);else if(s.v)this.patea(ajuste.retro);else{const r=s.rec*ajuste.retro*(over?.25:1)*(1-p.ads*.25)*(p.crouch?.8:1);p.pitch+=r*.0125;const ry=rand(-1,1)*r*.0065;p.yaw+=ry;p.rec.x+=r*.0095;p.rec.y+=ry*.6;p.spread=Math.min(.05,p.spread+s.rec*.0055);}if(!s.hoja)p.kick=Math.min(1.6,p.kick+.6+s.rec*.2);if(!s.v&&!s.hoja)p.shake=Math.min(1,p.shake+s.rec*.05);p.kr=rand(-1,1);p.fireT=this.t;if(!s.hoja)this.tacto.dispara(s,p.ads,p.crouch);p.ch.kick=1;p.loud=s.sup?-9:this.t;
    if(!s.rocket&&!s.bolt&&!s.virote&&!s.hoja&&!s.llama&&!s.haz){RT.set(1,0,0).applyQuaternion(this.cam.quaternion);if(!s.arc)this.fx.eject(v0.copy(this.cam.position).addScaledVector(FW.set(0,0,-1).applyQuaternion(this.cam.quaternion),.4).addScaledVector(RT,.13).addScaledVector(UP,-.09),RT,p.vel);}
    if((!s.virote||s.bengala)&&!s.hoja)this.fx.lamp(mz,s.haz||(s.arc?'#4a92ff':'#ffbe70'),s.sup?3:this.z?3.5:13);if((this.third||p.veh)&&!s.hoja)this.fx.flash(mz,s.arc,s.sup?.4:1);else if(!s.virote&&!s.hoja){this.vfT=s.sup?.02:.045;this.vf.material.color.set(s.haz||(s.arc?'#5aa2ff':s.llama?'#ff8a30':'#ffd08a'));this.vf.scale.setScalar((s.sup?.08:rand(.17,.27))*(s.pel||s.bolt?1.5:1));this.vf.rotation.z=rand(6);}this.ui.ammo(p);this.ui.shot();if(!am.n)setTimeout(()=>{if(this.state==='play'&&this.p.am[this.p.slot]===am&&am.n===0)this.doReload();},s.hoja?420:260);}
  muzW(e){const g=e.ch.gun,o=V();if(!g)return o.copy(e.pos).setY(e.pos.y+1.4);g.updateWorldMatrix(true,false);return o.copy(g.userData.muzzle).applyMatrix4(g.matrixWorld);}
  muzV(){const g=this.gun,o=g.userData.muzzle.clone();g.updateWorldMatrix(true,false);o.applyMatrix4(g.matrixWorld);const k=Math.tan(this.cam.fov*PI/360)/Math.tan(this.vmCam.fov*PI/360);o.x*=k;o.y*=k;if(this.scoped)o.set(.03,-.06,-1);return o.applyMatrix4(this.cam.matrixWorld);}
  // ---------- DISPAROS ----------
  trace(o,d,by,max,sal){let t=this.w.ray(o.x,o.y,o.z,d.x,d.y,d.z,max,by?.veh),e=null,part='',m=0;const wall=t,box=this.w.hitBox;for(const q of this.ents){if(q===by||q===sal||!q.alive||(by&&!this.enemies(by,q)))continue;const dx=q.pos.x-o.x,H=(q.hh||q.h)*(q.escalaBR||1),K=q.escalaBR||q.tam||1,dy=q.pos.y+H/2-o.y,dz=q.pos.z-o.z,b=dx*d.x+dy*d.y+dz*d.z;if(q.sube>.7||b<-1||dx*dx+dy*dy+dz*dz-b*b>1.3*K*K)continue;
      const fx=-Math.sin(q.yaw)*.05,fz=-Math.cos(q.yaw)*.05;let h;if(by&&by.player&&q.ch){q.ch.bones.head.getWorldPosition(HP);h=sph(o,d,HP.x-Math.sin(q.yaw)*.01,HP.y+.1*K,HP.z-Math.cos(q.yaw)*.01,.165*K);}else h=sph(o,d,q.pos.x+fx,q.pos.y+H-.15,q.pos.z+fz,.155);if(h>0&&h<t){t=h;e=q;part='head';m=0;}if(by&&by.player&&q.ch&&(!q.z||q.rastra)){const r=zonas(o,d,q,e===q?0:t);if(r){t=r.t;e=q;part=r.p;m=q.z?miembro(o,d,q)?.m||0:0;}continue;}h=caps(o,d,q.pos.x,q.pos.z,q.pos.y+H*.5,q.pos.y+H-.42*K,.25*K);if(h>0&&h<t){t=h;e=q;part='body';m=0;}h=caps(o,d,q.pos.x,q.pos.z,q.pos.y+.16,q.pos.y+H*.46,.2*K);if(h>0&&h<t){t=h;e=q;part='leg';m=0;}
      // de un zombi cuenta ademas que brazo o pierna se le ha tocado: asoman por fuera del cuerpo o quedan justo detras
      if(q.z&&!q.jefe&&by&&by.player&&q.ch&&!(e===q&&part==='head')){const r=miembro(o,d,q);if(r&&r.t<t){t=r.t;e=q;part=r.m<4?'body':'leg';}if(r&&e===q&&r.t<t+.35)m=r.m;}}
    return{d:t===Infinity?max:t,e,part,m,box,hit:t<Infinity};}
  shoot(by,o,d,s,mz,fx=true,over=false,nv=0,sal){const n=this.w.hn||(this.w.hn=[0,1,0]);const t=this.trace(o,d,by,this.br?700:260,sal);if(s.llama&&t.d>s.rng*1.25){t.e=null;t.hit=false;t.d=s.rng;}const e=V().copy(o).addScaledVector(d,t.d),L=t.d+(s.lleva||0),de=s.desde||o;if((this.z||this.br)&&!s.llama)rompe(this,o,d,t.d);if(fx&&!nv)this.killcam?.shot(this,by,e,s);if(s.llama)this.fx.llama(mz,v0.copy(e).sub(mz).normalize(),by.vel,s.rng/9);else if(fx){if(s.haz){this.fx.seg(mz,e,.03,s.haz,.22,0);this.fx.seg(mz,e,.01,'#ffffff',.14,0);}else this.fx.tracer(mz,e,s.arc,over);}
    if((by.player||by.rem)&&!this.z&&!s.llama&&!nv&&this.state==='play'){
      for(const bot of this.ents){
        if(bot.player||bot.rem||bot.aj||!bot.alive||bot.cae||bot.fase||!this.enemies(by,bot))continue;
        if(this.t-(bot.atacadoT??-99)<.6||!roza(bot,o,d,t.d))continue;
        if(bot.brb)Bots.herido(this,bot,by);
        else this.alertaBot(bot,by);
      }
    }
    if(t.e&&!s.llama&&cubre(t.e,de,t.part)){
      const p=t.e;
      if(p.player){p.shake=Math.min(.65,p.shake+.16);p.rebote=1;}
      if(this.t-(p.tintineo??-1)>.075){sfx.click(rand(660,970),.9,p.player?null:e);p.tintineo=this.t;}
      for(let i=0;i<5;i++)this.fx.spark.add(e.x-d.x*.4,e.y-d.y*.4,e.z-d.z*.4,rand(-2,2),rand(0,3),rand(-2,2),3,1.6,.4,1,.1,.17);
      return;
    }
    if(this.br&&t.hit&&!t.e)impactoIsla(this,t.box,s,e,by);
    if(this.br?.regla==='bala'&&t.hit&&!s.llama&&!s.rocket&&!by.rem&&!by.aj)this.explode(e.clone(),by,{name:'Bala explosiva',rad:2.6,dmg:24});
    if(t.e){const q=danoImpacto(s,L,t.part,by.player&&t.e.z)*(s.queda||1);if(!s.llama&&!(t.e.prot>0))this.fx.hitBody(e,d,s.arc);if(!s.llama&&!(t.e.prot>0))Sangre.impacto(this,t.e,e,d,q,t.part);this.parte=t.part;this.miem=t.m;if(s.fuego&&(!by.rem||t.e.player)&&!(t.e.prot>0)){t.e.qm=2.4;t.e.qb=by;t.e.qs={...s,name:s.name+' · fuego',sil:1};}this.damage(t.e,q,by,t.part==='head'&&!s.llama,de,s);if(t.e.z&&by.player&&s.elemento!==undefined)Astral.impacto(this,t.e,q,s);if((s.perf||0)>nv)this.shoot(by,V().copy(e).addScaledVector(d,.3),d,{...s,dmg:s.dmg*.85,k:s.k&&{...s.k,d:s.k.d*.85},lleva:L+.3,desde:de},e.clone(),fx,over,nv+1,t.e);if(over&&by.player){let c=0;for(const x of this.ents)if(x!==t.e&&x.alive&&this.enemies(by,x)&&x.pos.distanceTo(t.e.pos)<7&&c<2){c++;this.fx.bolt(e,v0.set(x.pos.x,x.pos.y+1.2,x.pos.z));sfx.arc(x.pos);this.damage(x,q*.55,by,false,de,s);}}}
    else if(t.hit&&t.box?.dino&&this.br)Dinos.tiro(this,t.box.dino,s,by,e,d);
    else if(t.hit&&t.box?.veh&&this.br)BR.tiroCoche(this,t.box.veh,s,by,e);
    else if(t.hit&&t.box?.drum)this.w.ignite(t.box,p=>this.barril(p,by));
    else if(t.hit&&s.llama){if(Math.random()<.4)this.fx.spark.add(e.x,e.y,e.z,rand(-.5,.5),rand(.5,1.6),rand(-.5,.5),2.2,.8,.14,.7,.25,.35);}else if(t.hit){this.fx.hitWall(e,n.slice(),s.arc,this.def.snow);if(this.z&&by.player)Noche.impacto(this,e);if(t.box?.puerta&&this.br)Puertas.tiro(this,t.box.puerta,e,d,s,this.mando(by));if(t.box?.cob&&this.br)BR.tiroCob(this,t.box.cob,s,by,e);if(!s.pel||Math.random()<2/s.pel)sfx.impact(e,t.box?.m);this.cala(by,o,d,s,t.d,fx,over,nv,sal);}
    if(!by.player&&this.p.alive&&this.enemies(by,this.p)&&t.e!==this.p){v0.set(this.view.x,this.view.y,this.view.z).sub(o);const b=v0.dot(d);if(b>2&&b<t.d&&v0.addScaledVector(d,-b).length()<1.3)sfx.whiz(v0.add(this.cam.position));}}
  // la bala ha dado en una pared: si el arma puede con ese material, sigue por el otro lado con menos daño
  cala(by,o,d,s,t,fx,over,nv,sal){
    const base=potencia(s);
    const f=s.fuerza??(this.br&&this.w.hitBox?.m==='madera'&&base>0?Math.max(.34,base):base);if(!f)return;const c=this.w.cruza(o,d,t,f);if(!c)return;const p=V().copy(o).addScaledVector(d,c.t);
    this.fx.hitWall(p,c.n,s.arc,this.def.snow);this.shoot(by,p,d,{...s,fuerza:f-c.gasto,queda:(s.queda||1)*conserva(c.gasto,f),lleva:(s.lleva||0)+c.t,desde:s.desde||o.clone(),muro:1},p,fx,over,nv,sal);}
  damage(e,q,by,head,from,s,red){const miem=this.miem|0;this.miem=0;if(this.uno?.oeste&&by&&by!==e)q=Math.max(q,999);if(!e.alive||e.prot>0||this.state!=='play'||this.campo&&e.player||this.o?.fin>0)return;if(this.campo)C.da(this);
    // 1 contra 1: al rival se le avisa del golpe y es su juego el que le quita la vida; lo que dispara el solo cuenta si llega avisado
    if(by&&(by.rem||by.aj)&&!red)return;
    if(s.id==='taser'&&!e.rem&&!e.aj&&paraliza(e,this.t)&&e.player)this.ui.toast('Pulso · inmovilizado');
    // con 150 de vida, lo que no viene de Valorant (explosiones, fuego) pega en la misma proporcion que antes
    if(this.fi)q=F.dano(this,e,q,by,s);if(this.val&&!red&&!s.v&&s.name!=='Guantelete')q*=1.5;if(this.val&&q>4&&(red||s.v))e.tag=1;if(by&&!by.player&&!by.rem&&!red)q*=e.player||e.rem?(this.br?this.brD||DIFF[this.brDif|0]:DIFF[S.set.diff]).dmg:.8;if(e.z){if(by===this.p)q=Horda.dano(this,e,q,head,miem);q=Z.golpe(this,e,q,by,s,head);}if(e.rem||e.aj){if(!by||by!==this.p&&!net.host)return;e.muro=s.muro?performance.now():0;D.dano(this,e,q,by,head,from,s,miem);}if(this.br&&!e.rem&&!e.aj)q=BR.dano(this,e,q,by,head,s);if(e.player)q=Ra.absorbe(this,absorbeClase(e,q));if(e.rem||e.aj)e.hp=Math.max(1,e.hp-q);else e.hp-=q;e.lastHit=this.t;if(by===this.p&&!e.player&&from)e.lateral=ladoGolpe(e,from);if(this.campo&&by===this.p&&s.v)C.golpe(this,e,q,this.parte);Ra.hiere(e,by,q,s);
    if(by&&by.player&&e!==by){if(!s.sil||e.hp<=0&&!e.rem){this.ui.hit(head,e.hp<=0,s.muro);sfx.hit(head,s.muro);}if(s.arc&&by.over<=0&&by.charge<100){const c=by.charge;by.charge=Math.min(100,c+q*.36*(s.carga||1));if(by.charge>=100&&c<100){sfx.ui(3);this.ui.toast('Núcleo cargado · pulsa Q');}}}
    if(e.player){sfx.hurt();e.shake=Math.min(1.6,e.shake+q*.03);this.ui.hurt(from,q);}else if(e.brb){if(by&&by!==e&&by.alive!==false)Bots.herido(this,e,by);}else if(!e.zbr&&by&&by.alive!==false&&by!==e)this.alertaBot(e,by);
    if(e.z&&!e.aj&&!(e.frio>=1))Mu.corta(this,e,pierde(e,q,miem,head,s));
    if(e.hp<=0&&this.z&&Z.salva(this,e))return;if(e.hp<=0&&this.br&&BR.derriba(this,e,by,head,from,s))return;if(e.hp<=0)this.kill(e,by,head,from,s);else if(!head&&!e.player&&!e.z&&!e.zbr&&!e.rem&&!e.aj&&!e.tiro&&!e.brb&&by&&by!==e&&by.alive&&DIFF[S.set.diff].mueve)this.cubre(e,by);}
  // le han dado al cuerpo y sigue vivo: si tiene donde taparse cerca, se tapa
  cubre(e,by){if(e.cub||Ta.ciego(this,e)||this.t<(e.cuT||0))return;e.cuT=this.t+2.5;e.std=-(e.std||1);e.stT=this.t+.5;e.cr=false;if(Math.random()<.25)return;
    const W=this.w,o=V(by.pos.x,by.pos.y+by.h-.18,by.pos.z),N=[];for(const n of W.nodes){if(!n.ok||Math.abs(n.y-e.pos.y)>.6)continue;const d=Math.hypot(n.x-e.pos.x,n.z-e.pos.z);if(d>.6&&d<5.5)N.push([d,n]);}N.sort((a,b)=>a[0]-b[0]);
    for(const[d,n]of N){if(W.los(o,v0.set(n.x,n.y+1.6,n.z))||W.los(o,v0.setY(n.y+.9)))continue;const p=W.path(e.pos,n);if(!p||p.length>d*1.5+3)continue;e.target=by;e.cub={p,i:Math.min(1,p.length-1),t:this.t+2,de:by};return;}}
  // ayudan: quienes asisten. Lo decide quien lleva la vida del que cae; al otro ordenador le llega ya hecho
  kill(e,by,head,from,s,ayudan=Ra.ayudan(this,e,by)){
    if(Number.isInteger(e.bi)&&by&&by!==e&&by.pos)recuerda(e,by,this.t);
    if(by===this.p&&by!==e)acredita(this);
    // la baja que decide el duelo se repite al final, a cámara lenta
    const finalDuel=!this.net&&this.uno&&!this.uno.fin&&this.scores[e.player?1:0]+1<this.uno.meta;
    const explosive=s.rocket||s.name==='Barril'||s.name==='Granada'||s.name==='Explosión'||s.name==='Mortero';
    const firearm=s.snd&&!s.virote&&!s.hoja&&!s.llama;
    const effect=explosive?'boom':firearm?'shot':'';
    // en Zombis no se repite la ultima baja de la ronda: solo al final de un duelo
    if(finalDuel)this.killcam.start(this,e,by,s.name,effect);
    if(this.state==='play'&&!this.z&&!this.campo&&(!this.br||BR.repite(this,e,by,s))&&(this.uno?!this.uno.fin:by&&by!==e))this.killcam.remember(this,e,by,s.name,effect,from,s,head);
    if(this.val&&by&&by.player&&by!==e&&by.alive)by.hp=by.max;apunta(this,e);e.alive=false;e.hp=0;e.d++;e.qm=0;if(this.net&&!e.rem&&!e.aj)D.muerto(this,e,by,head,from,s,ayudan);e.resp=e.player?(this.net?3:4):rand(3,4.6);const dx=e.pos.x-from.x,dz=e.pos.z-from.z,fr=-Math.sin(e.yaw)*dx-Math.cos(e.yaw)*dz;e.df=fr>0?-1:1;e.caidaLateral=ladoGolpe(e,from);e.dy=e.yaw;e.vel.set(0,0,0);if(this.w){const d=this.w.ray(e.pos.x,e.pos.y+.3,e.pos.z,0,-1,0,20);if(d<20)e.pos.y+=.3-d;}e.gy=e.pos.y;Sangre.muerte(this,e,by,head,from,s);if(by&&by.player&&e!==by){if(s.id&&!this.campo){
      const bajas=++mio(s.id).k;
      const pieza=DOMINIO[s.id]?.extras.find(x=>x.baj===bajas);
      if(pieza){save();this.ui.toast(WEAPONS[s.id].name+' · Desbloqueado '+pieza.name);}
    }if(e.ch&&this.fx.baja(S.ef,e.pos,e.tam||1))e.ch.root.visible=false;}if(e.player&&by?.rem)this.fx.baja(by.ef,e.pos);if(this.uno)U.muere(this,e);if(this.o)O.muere(this,e,by);if(this.fi)F.muere(this,e,by,s);if(e.tiro&&!e.player)return C.muere(this,e,head);if(e.z){Z.muere(this,e,by,head,s);if(by&&by.player){sfx.kill(by.multi,head,s.snd&&e.pos.distanceTo(from)>28,s.ultima);sfx.coin();}return;}
    if(by&&by!==e){const suma=by.alive&&!this.fi&&Ra.cuenta(s);by.k++;if(suma)by.streak++;if(head)by.hs++;if(s.name==='Granada')by.kg=(by.kg|0)+1;else if(s.especial||RACHAS_N.has(s.name))by.kh=(by.kh|0)+1;const g=head?500:200;by.gold+=g;by.multi=this.t-by.lastK<4?by.multi+1:1;by.lastK=this.t;if(this.mode==='tdm')this.scores[by.team]++;if(by.player){S.gold+=g;S.st.k++;if(head)S.st.h++;save();ganaPase(PASE.baja+(head?PASE.cabeza:0));retoPase('baja');if(head)retoPase('cabeza');sfx.kill(by.multi,head,s.snd&&e.pos.distanceTo(from)>28,s.ultima);sfx.coin();this.ui.killed(e,head,g,suma?by:{multi:by.multi,streak:0},this.medallas(e,from,s));if(suma)Ra.suma(this);}}e.streak=0;
    if(e.player){Ra.muerte(this);S.st.d++;save();e.killer=by;if(by&&by!==e)e.ven=by;e.dt=0;e.dyc=e.yaw;e.over=0;e.lk=null;this.ui.died(by,s,head);}this.ui.feed(by,e,s,head);this.asisten(e,ayudan);if(this.br)BR.muere(this,e,by);}
  // una asistencia vale lo mismo que una baja para la racha y la mitad de oro
  asisten(e,L){for(const x of L){x.as=(x.as||0)+1;x.gold+=100;if(x.alive)x.streak++;if(x.player){S.gold+=100;save();sfx.coin();this.ui.punto('Asistencia · '+e.name,100,x.alive?1:0,x.alive&&x.streak);if(!this.fi)Ra.suma(this);}}}
  medallas(e,from,s){const p=this.p,m=[];if(this.ents.reduce((n,x)=>n+x.k,0)===1)m.push('Primera baja');if(p.ven===e){m.push('Venganza');p.ven=null;}if(e.streak>=3)m.push('Racha cortada');if(s.ultima&&!s.sil)m.push('Última bala');if(s.muro)m.push('A través de la pared');if(s.snd&&Ta.tapa(this,v0.copy(from),v1.set(e.pos.x,e.pos.y+1.2,e.pos.z)))m.push('A través del humo');if(s.snd&&e.pos.distanceTo(from)>28)m.push('Tiro lejano');return m;}
  // donde cae la mancha de una explosion: el suelo de debajo, encogida hasta que quepa entera
  mancha(p){const W=this.w,b=(x,z)=>p.y+.25-W.ray(x,p.y+.25,z,0,-1,0,2.2),y=b(p.x,p.z);if(!isFinite(y))return null;for(const s of[3.4,2.3,1.4,.8]){let ok=true;for(let i=0;i<8&&ok;i++){const a=i*PI/4,x=Math.cos(a)*s*.42,z=Math.sin(a)*s*.42;if(!(Math.abs(b(p.x+x,p.z+z)-y)<.05)||W.ray(p.x,y+.12,p.z,Math.cos(a),0,Math.sin(a),s*.42)<s*.42)ok=false;}if(ok)return{y,s};}return null;}
  avisaEspecial(k,o,id,v,h){net.manda({t:'especial',k,p:o.toArray(),id,v:v?.toArray(),h});}
  barril(p,by){this.explode(p,by,{name:'Barril',dmg:165,rad:5});}
  // este ordenador decide lo que hace quien dispara: su jugador y sus bots (en solitario, todo)
  mando(by){return!this.net||!!by&&(!!by.player||!by.rem&&!by.aj);}
  explode(p,by,s,arc){if(this.z||this.br)rompe(this,p);if(this.br){Puertas.explota(this,p,this.mando(by));Dinos.explota(this,p,s,by);}this.fx.boom(p,arc,this.mancha(p),s.rad);sfx.boom(p);const d0=this.cam.position.distanceTo(p);this.p.shake=Math.min(2.4,this.p.shake+Math.max(0,(16-d0)*.13));for(const e of[...this.ents]){if(!e.alive||(e!==by&&!this.enemies(by,e)))continue;v0.set(e.pos.x,e.pos.y+.9,e.pos.z);const d=v0.distanceTo(p),RR=s.rad||6.2;if(d>RR||s.cono&&!sector(p,s.cono,e.pos))continue;
      if(this.br&&!e.veh&&!e.rem&&!e.aj&&!(s.rocket&&e===by)){
        const impulso=Math.min(14,(s.dmg||100)*.08)*Math.max(0,1-d/RR);
        e.vel.addScaledVector(v1.copy(e.pos).sub(p).normalize(),impulso);e.vel.y+=impulso*.6;
        if(impulso>1)e.ground=false;
      }
      // salto con cohete: tu propia explosion te lanza lejos de ella a cambio de algo de vida
      if(s.rocket&&e===by&&e.player&&d<4.5){const f=14*(1-d/6);v1.copy(v0).sub(p).normalize();e.vel.x+=v1.x*f*.8;e.vel.z+=v1.z*f*.8;e.vel.y=Math.max(e.vel.y*.5,0)+Math.max(.55,v1.y)*f;e.ground=false;e.jumped=true;e.slide=0;}v1.copy(p).setY(p.y+.35);if(d>1.4&&!this.w.los(v1,v0)&&!this.w.los(v1,v0.setY(e.pos.y+1.55)))continue;const dano=danoExplosion(s,d,e===by);if(s.fuego&&e!==by&&!(e.prot>0)&&(!by.rem||e.player)){e.qm=2.4;e.qb=by;e.qs={...s,name:s.name+' · fuego',sil:1,rad:0};}this.damage(e,dano,by,false,p.clone(),s);
      if(e.z&&by.player&&s.elemento!==undefined)Astral.impacto(this,e,dano,s);}
    this.w.chain?.(p,Math.min(4,s.rad||6.2),q=>this.barril(q,by));if(this.br)BR.explosion(this,p,s);
  }
  alertaBot(e,by){
    if(e.z){
      if(!e.target||Math.random()<.4){
        if(!Ta.oculto(this,e,by)){e.target=by;e.seenT=0;}
        e.last=by.pos.clone();e.lastT=this.t;e.alert=this.t;
      }
      return;
    }
    if(Ta.oculto(this,e,by))return;
    if(e.target!==by){e.target=by;e.seenT=0;e.see=false;}
    e.atacante=by;e.atacadoT=this.t;e.next=this.t;
    e.last=by.pos.clone();e.lastT=this.t;e.alert=this.t;
  }
  rocket(by,o,d){const m=rocketModel();m.position.copy(o);m.lookAt(v0.copy(o).sub(d));this.w.scene.add(m);this.lanza({m,p:o.clone(),v:d.clone().multiplyScalar(42*(by.st.vel||1)),by,t:5,r:1,rpg:by.st.id==='rpg',s:by.st});}
  lanza(n){this.nades.push(n);if(this.net)D.lanza(this,n);}
  virote(by,o,d){const m=viroteModel(by.st.bengala);m.position.copy(o);m.lookAt(v0.copy(o).sub(d));this.w.scene.add(m);this.lanza({m,p:o.clone(),v:d.clone().multiplyScalar(52*(by.st.vel||1)),by,t:5,r:2,s:by.st});}
  // la tecla de granada: si aun no se puede (acabas de tirar otra), se guarda la pulsacion un momento en vez de perderse
  pideNade(k){const p=this.p;if(this.uno?.oeste||this.killcam.clip||!p.alive||p.caido||p.usa||this.state!=='play'||k&&this.z)return;if(k&&!(p.tac[k]>0)){sfx.dry();this.ui.toast(TACTICAS[k].n+': no te quedan · se reponen al reaparecer');return;}if(!k&&p.nades<=0&&this.br&&BR.molotovE(this))return;if(!k&&p.nades<=0){sfx.dry();this.ui.toast(''+(this.z?'Sin granadas · se reponen en cada ronda':'Sin granadas · se reponen al reaparecer')+'');return;}p.nq=.9;p.nk=k;this.throwNade(p,undefined,k);}
  // hacia donde tiene que lanzar un bot para que la granada caiga en P (sale a 16 m/s, +1.5 hacia arriba, gravedad 15):
  // busca la parabola alta que llega a esa distancia, asi pasa por encima de coberturas y no rueda lejos
  lob(by,P){const dx=P.x-by.pos.x,dz=P.z-by.pos.z,d=Math.hypot(dx,dz)||1,h=P.y-(by.pos.y+1.5);let best=.8,be=1e9;
    for(let a=1.25;a>-.2;a-=.015){const vx=16*Math.cos(a),vy=16*Math.sin(a)+1.5,q=vy*vy-30*h;if(q<0)continue;const t=(vy+Math.sqrt(q))/15,r=vx*t+.4*Math.cos(a),er=Math.abs(r-(d-.6));if(er<be-.05){be=er;best=a;}if(er<.4)break;}
    const c=Math.cos(best);return V(dx/d*c,Math.sin(best),dz/d*c);}
  throwNade(by=this.p,dir,k){if(by.player){if((k?by.tac[k]:by.nades)<=0||!by.alive||this.state!=='play'||by.thr>this.t)return;if(k)by.tac[k]--;else by.nades--;if(this.br)BR.gasta(this,k);by.nq=0;by.thr=this.t+.7;by.toss=1;this.ui.ammo(by);}const o=V(by.pos.x,by.pos.y+(by.player?by.eye:1.5),by.pos.z),d=dir||this.dirFrom(by.yaw,by.pitch+.12,0,V());const m=k?modeloTactica(k):fragModel();m.position.copy(o);this.w.scene.add(m);sfx.click(3600,.6,by.player?null:o);this.lanza({m,p:o.addScaledVector(d,.4),v:d.clone().multiplyScalar(16).add(v0.set(by.vel.x*.6,1.5,by.vel.z*.6)),by,k,t:k?TACTICAS[k].t:2.4,s:k?{dmg:0,name:TACTICAS[k].n}:{dmg:150,name:'Granada'}});}
  avanzaFilo(n,dt){
    const tramo=n.v.length()*dt,dir=n.v.clone().normalize();
    const t=this.trace(n.p,dir,n.by,tramo+.01);
    const impacto=t.hit&&t.d<=tramo+.01;
    n.p.addScaledVector(dir,impacto?t.d:tramo);
    if(impacto)this.clavaFilo(n,dir,t);
    n.v.y-=12*dt;
    this.giraFilo(n);
    if(impacto&&t.e&&!n.by.rem&&!n.by.aj){
      this.parte=t.part;
      this.fx.hitBody(n.p,dir,false);
      this.damage(t.e,danoFilo(n.s,t.e,t.part),n.by,t.part==='head',n.p.clone(),n.s);
    }
    return impacto||n.t<=0;
  }
  // sale de la mano, no del centro de la pantalla: la diferencia se va cerrando por el camino
  sueltaFilo({s,k}){
    const p=this.p,o=V(this.view.x,this.view.y,this.view.z);let yaw=p.yaw,pit=p.pitch;
    const mano=this.third?this.muzW(p):V(.13,-.03,-.55).applyQuaternion(this.cam.quaternion).add(this.cam.position);
    if(this.third||p.veh){const c=this.cam;FW.set(0,0,-1).applyQuaternion(c.quaternion);const t=this.trace(c.position,FW,p,p.veh?700:200);v0.copy(c.position).addScaledVector(FW,Math.max(3.4,t.d)).sub(o).normalize();yaw=Math.atan2(-v0.x,-v0.z);pit=Math.asin(v0.y);}
    const v=this.dirFrom(yaw,pit,this.aimSpread()*k,V()).multiplyScalar(36*(s.vel||1)),n={m:filoModel(),p:o,v,by:p,t:3,r:3,s,mano:mano.sub(o)};
    this.giraFilo(n);this.w.scene.add(n.m);sfx.whiz(null,1.5);this.lanza(n);
  }
  // da vueltas de punta a mango, como un cuchillo lanzado por encima del hombro
  giraFilo(n){
    const t=3-n.t;n.m.position.copy(n.p);
    if(n.mano&&t<.2)n.m.position.addScaledVector(n.mano,(1-t/.2)**2);
    n.m.lookAt(v1.copy(n.m.position).sub(n.v));n.m.rotateZ(-.85);n.m.rotateX(1.1-t*24);
  }
  // se queda clavado de punta donde da; en un cuerpo, cae con el
  clavaFilo(n,dir,t){
    const L=this.filos||(this.filos=[]),e=t.e,d=dir.clone(),h=e?null:this.w?.hn;
    if(e?(!e.ch||e.player):!h)return;
    if(h)d.lerp(v1.set(-h[0],-h[1],-h[2]),.3).normalize();
    const m=n.m.clone();m.position.copy(n.p).addScaledVector(d,e?-.17:-.24);m.lookAt(v1.copy(m.position).sub(d));m.rotateZ(-.85);if(!e)m.rotateX(.16);this.w.scene.add(m);
    if(e){m.updateMatrixWorld(true);e.ch.bones[t.part==='head'?'head':t.part==='leg'?'hips':'chest'].attach(m);}
    else{this.fx.hitWall(n.p,h.slice(),false,this.def.snow);sfx.impact(n.p);sfx.click(3100,.5,n.p);}
    L.push({m,e,t:0,q:m.quaternion.clone(),caido:false});if(L.length>16)L.shift().m.removeFromParent();
  }
  // el juego del rival dice donde ha dado el suyo
  remataFilo(n,p){const d=n.v.clone().normalize();n.p.copy(p).addScaledVector(d,-.4);const t=this.trace(n.p,d,n.by,.8);if(t.hit&&t.d<.8){n.p.addScaledVector(d,t.d);this.clavaFilo(n,d,t);}}
  filosClavados(dt){const L=this.filos;if(L)for(let i=L.length;i--;){const f=L[i];f.t+=dt;if(f.e&&!f.e.alive)f.caido=true;
    if(f.t>10||f.e&&(f.caido&&f.e.alive||!f.caido&&f.t>2)){f.m.removeFromParent();L.splice(i,1);}
    else if(!f.e&&f.t<.6)f.m.quaternion.copy(f.q).multiply(Q1.setFromAxisAngle(EJX,f.t>.5?0:Math.sin(f.t*85)*.11*Math.exp(-f.t*9)));}}
  quitaFilos(){for(const f of this.filos||[])f.m.removeFromParent();this.filos=[];}
  projectiles(dt){this.filosClavados(dt);for(let i=this.nades.length;i--;){const n=this.nades[i];n.t-=dt;
      if(n.r===3){
        if(this.avanzaFilo(n,dt)){
          if(this.net&&!n.by.rem&&!n.by.aj)D.estalla(this,n);
          n.m.removeFromParent();this.nades.splice(i,1);
        }
        continue;
      }
      // Dos medios pasos: el barrido de colisión usa la velocidad media del intervalo.
      const mitad=this.br&&n.r===1&&!n.q?(n.obus?GRAVEDAD_OBUS:GRAVEDAD_RPG)*dt*.5:0;
      n.v.y-=mitad;
      let boom=n.t<=0;const sp=n.v.length(),st=sp*dt;if(sp>.05){const d=v0.copy(n.v).divideScalar(sp);if(n.r){const t=this.trace(n.p,d,n.by,st+.2);if(t.d<st+.15&&t.hit){n.p.addScaledVector(d,Math.max(0,t.d-.15));boom=true;
          // La caja del fondo también se devuelve cuando hay un jugador delante.
          const veh=t.e?t.e.veh:t.box?.veh;
          if(this.br&&n.rpg&&veh?.t==='heli')BR.tiroCoche(this,veh,n.s,n.by,n.p,true);
          if(t.e&&!veh?.roto){this.fx.hitBody(n.p,d,false);this.damage(t.e,n.r===2?n.s.dmg*(t.part==='head'?1.8:1):t.e.jefe?n.s.dmg*1.5:t.e.hp+400,n.by,n.r===2&&t.part==='head',n.p.clone(),n.s);}}else n.p.addScaledVector(d,st);if(n.r===2){n.v.y-=7*dt;n.m.lookAt(v1.copy(n.p).sub(n.v));this.fx.spark.add(n.p.x,n.p.y,n.p.z,0,0,0,.5,1.4,2.6,.8,.12,.18);}else this.fx.smoke.add(n.p.x,n.p.y,n.p.z,rand(-.3,.3),.3,rand(-.3,.3),.7,.68,.66,.5,.25,.9,0,.9);if(n.r!==2)this.fx.spark.add(n.p.x,n.p.y,n.p.z,0,0,0,2.4,1.1,.3,1,.4,.06);}
        else{const h=this.w.ray(n.p.x,n.p.y,n.p.z,d.x,d.y,d.z,st+.07);if(h<st+.07){n.p.addScaledVector(d,Math.max(0,h-.07));const q=this.w.hn,k=n.v.x*q[0]+n.v.y*q[1]+n.v.z*q[2];n.v.x-=q[0]*k*1.42;n.v.y-=q[1]*k*1.42;n.v.z-=q[2]*k*1.42;n.v.multiplyScalar(q[1]?.68:.8);if(Math.abs(k)>1.2)sfx.click(1300,.5,n.p);}else n.p.addScaledVector(d,st);n.v.y-=15*dt;n.m.rotation.x+=sp*dt*1.4;n.m.rotation.z+=sp*dt*.7;}}
      if(mitad){n.v.y-=mitad;n.m.position.copy(n.p);n.m.lookAt(v1.copy(n.p).sub(n.v));}
      n.m.position.copy(n.p);
      // las del rival estallan cuando y donde diga su juego
      if(boom&&(n.by.rem||n.by.aj)&&!n.z){n.v.set(0,0,0);if(n.t<-1||n.r&&(n.q=(n.q||0)+dt)>1){n.m.removeFromParent();this.nades.splice(i,1);}continue;}
      if(boom){if(this.net&&!n.z)D.estalla(this,n);n.m.removeFromParent();this.nades.splice(i,1);if(n.k)Ta.estalla(this,n.k,n.p,n.by);else this.explode(n.p,n.by,n.s,n.r===2);}}}
  melee(){const p=this.p;if(this.killcam.clip||!p.alive||p.caido||p.usa||p.melee>0||p.cu||this.state!=='play')return;
    p.reload=0;
    if(p.slot===2){this.cuchillo(0,{M1:true},true);return;}
    if(p.slot===3){
      if(p.draw>.15||p.cool>0||p.sprint||p.toss>0||p.slide>0)return;
      p.cool=.7;p.prot=0;p.ch.kick=1;
    }
    p.melee=1;this.rapido=p.slot!==3;p.trk=null;sfx.whiz(null,.54);}
  // Y: con el cuchillo en la mano hace un truco (girarlo en la anilla, mirarlo, lanzarlo y cogerlo); con otra arma, la inspeccion de siempre
  inspecciona(){const p=this.p;if(!p.alive)return;if(p.slot===2){if(!p.cu&&!(p.melee>0)&&!p.trk){this.nTruco=((this.nTruco??-1)+1)%3;const[kk,fin]=trucosDe(this.cf('cuchillo').forma).y[this.nTruco];p.trk={k:kk,t:0,fin};}return;}this.tacto.inspecciona();}
  cuchillo(dt,K,live){const p=this.p,c=p.cu;if(p.trk){p.trk.t+=dt;if(p.trk.t>=p.trk.fin)p.trk=null;}if(c){const a=c.t;c.t+=dt;if(a<c.da&&c.t>=c.da&&live)this.corta();if(c.t>=c.fin)p.cu=null;}
    if(live&&!p.cu&&p.draw<=.15&&!(p.melee>0)&&(K.M1||K.M2)){const f=!K.M1;p.lado=!p.lado;p.trk=null;p.cu=f?{f,t:0,da:.26,fin:.95}:{f,t:0,da:.12,fin:.5,l:p.lado?1:-1};sfx.whiz(null);p.ch.kick=1;}}
  corta(){const p=this.p;const escudo=p.slot===3;let b=null,bd=escudo?1.95:2.4;FW.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw));const o=V(this.view.x,this.view.y,this.view.z);for(const e of this.ents){if(!e.alive||!this.enemies(p,e))continue;v0.set(e.pos.x-p.pos.x,0,e.pos.z-p.pos.z);const d=v0.length();if(d<bd&&Math.abs(e.pos.y-p.pos.y)<1.6&&(d<.5||v0.normalize().dot(FW)>.6)&&this.w.los(o,v1.set(e.pos.x,e.pos.y+e.h*.65,e.pos.z))){b=e;bd=d;}}
    if(!escudo&&(this.br||this.z)){
      const origen=V(p.pos.x,o.y,p.pos.z),dir=this.cam.getWorldDirection(V());
      if(tajoVidrio(this,origen,dir,bd)&&this.net)net.manda({t:'vid',o:origen.toArray(),d:dir.toArray(),l:bd});
    }
    if(!b)return;v1.set(b.pos.x-FW.x*.2,b.pos.y+b.h*.65,b.pos.z-FW.z*.2);this.parte='body';if(!(b.prot>0))this.fx.hitBody(v1,FW,false);p.shake=Math.min(1,p.shake+.25);
    if(escudo){
      sfx.click(390,1);
      if(!b.rem&&!b.aj)b.cool=Math.max(b.cool||0,.38);
      this.damage(b,p.st.dmg,p,false,p.pos.clone(),p.st);return;
    }
    const dmg=Math.ceil(Math.max(WEAPONS.cuchillo.dmg,b.hp,b.max||0));
    this.damage(b,dmg,p,false,p.pos.clone(),{name:'Cuchillo',id:'cuchillo',dmg,v:this.val?1:0});}
  levanta(){Ca.sube(this,false);}
  enviaClase(k){net.manda({t:'clase',k});}
  recibeClase(k,r){
    if(this.state!=='play'||!r.alive)return;
    if(k==='apoyo'&&!this.enemies(this.p,r))suministros(this,r);
    if(k==='recon'&&!this.enemies(this.p,r))marca(this,r);
    if(k==='ingeniero')interviene(this,r);
    if(k==='medico'&&!this.enemies(this.p,r))cura(this,r);
  }
  habilidad(){activaClase(this);}
  usa(){if(this.o&&this.state==='play')return;if(this.killcam.clip){this.killcam.skip(this);return;}if(this.campo)this.ui.app.campo();if(this.z)Z.usa(this);}
  overload(){const p=this.p;if(this.killcam.clip||!p.alive||p.charge<100||p.over>0||this.state!=='play')return;if(!p.st.arc){this.ui.toast('La sobrecarga necesita la Aether o la Vectra');return;}p.over=6;p.am[p.slot].n=p.st.mag;p.reload=0;sfx.charge();this.fx.lamp(this.cam.position,'#3f86ff',30);this.ui.toast('¡SOBRECARGA!');this.ui.ammo(p);}
  aimInfo(){this.aimT=(this.aimT||0)+1;if(this.aimT%4)return;const c=this.cam;FW.set(0,0,-1).applyQuaternion(c.quaternion);const t=this.trace(c.position,FW,null,90);this.aimE=t.e&&t.e!==this.p&&!(this.p.alive&&Ta.blanco(this.p)>.5)&&!Ta.tapa(this,c.position,v0.copy(c.position).addScaledVector(FW,t.d))?t.e:null;}
  // ---------- ARMA EN PANTALLA ----------
  viewmodel(dt,ix){
    const p=this.p,g=this.gun,u=g.userData,a=u.a,ad=p.st.hoja?0:smooth(p.ads),t=this.t;const show=!this.third&&!this.scoped&&this.state!=='end';this.vmShow=show;indicador(g,p.over>0?1:p.am[p.slot].n/p.st.mag);if(u.reticulo)u.reticulo.visible=p.ads<=.88;p.sway.multiplyScalar(Math.exp(-9*dt));p.kick=damp(p.kick,0,13,dt);p.toss=Math.max(0,(p.toss||0)-dt*2.2);
    const sp=this.spr=damp(this.spr||0,(p.sprint||p.usa)&&!p.reload?1:0,10,dt),b=p.bobA*(1-ad*.72),pist=p.st.slot===2,H=this.hold,rl=p.reload?1-p.reload:0,rw=rl&&!p.st.hoja?smooth(rl/.16)*smooth((1-rl)/.16):0,big=a.muzzle[0]>.6;
    const hx=.118,hy=-.204-(pist?-.022:0),hz=pist?-.42:-.345,ax=a.par?-a.par/2:0,ay=-u.sightY-(a.par?.03:0),az=pist?-.4:p.st.op.scope?-.3:-.285;const sway=Math.sin(t*1.3)*.0022,sw2=Math.sin(t*.9)*.0018;
    H.position.set(lerp(hx,ax,ad)+p.sway.x*(1-ad*.75)+Math.sin(p.bob)*.011*b+sw2*(1-ad*.8)-ix*.004*(1-ad),lerp(hy,ay,ad)-p.sway.y*(1-ad*.75)-Math.abs(Math.cos(p.bob))*.012*b+sway*(1-ad*.8)-clamp(p.vel.y*.0035,-.03,.03)*(1-ad)-p.dip*.2,lerp(hz,az,ad)+p.kick*(.01+p.st.rec*.003)*(1-ad*.35));
    H.rotation.set(p.kick*(.008+p.st.rec*.005)*(1-ad*.72)-p.sway.y*1.4*(1-ad*.8),lerp(.035,0,ad)-p.sway.x*2*(1-ad*.8)+p.kick*(p.kr||0)*.007,-p.sway.x*1.8*(1-ad*.6)+p.kick*(p.kr||0)*.016-ix*.02*(1-ad)+(p.slide>0?-.18:0),'YXZ');
    H.position.x-=sp*.03;H.position.y-=sp*.035-(sp*Math.sin(p.bob*2)*.012);H.position.x+=sp*Math.sin(p.bob)*.02;H.rotation.y+=sp*.62;H.rotation.x-=sp*.28;H.rotation.z+=sp*.12;
    if(rw){
      const s=p.st,golpe=Math.sin(rl*PI*2)*rw;
      if(s.pump){
        const pasos=s.mag-p.inicioRecarga;
        H.rotation.z+=rw*.85;H.position.y+=rw*.015*Math.sin(rl*pasos*2*PI);
      }else if(s.pel){H.rotation.x-=rw*.45;H.rotation.y-=rw*.3;}
      else if(s.rocket||s.giro||s.llama||s.cls==='ligeras'){H.position.y-=rw*.055;H.rotation.z+=golpe*.16;}
      else if(s.cls==='precisión'){H.rotation.z-=rw*.22;H.position.z+=golpe*.035;}
      else if(s.slot===2){H.rotation.z-=rw*.35;H.rotation.x+=golpe*.12;}
      else if(s.cls==='subfusiles'){H.position.x+=golpe*.032;H.rotation.y-=rw*.3;}
      else{H.rotation.y+=golpe*.14;H.position.z+=golpe*.022;}
    }
    H.rotation.x+=rw*(pist?.42:.2);H.rotation.z+=rw*(pist?-.12:-.38);H.rotation.y+=rw*.16;H.position.y+=rw*(pist?.045:.0);H.position.x-=rw*.02;if(rl>.68&&rl<.8)H.position.y+=Math.sin((rl-.68)/.12*PI)*.012;
    const dr=smooth(p.draw);H.position.y-=dr*.26;H.rotation.x-=dr*.75;if(p.melee>0&&this.rapido){const k=1-clamp(p.melee,0,1),o=smooth(k/.16)*(1-smooth((k-.72)/.28));H.position.y-=o*.32;H.position.x+=o*.1;H.rotation.x-=o*.7;H.rotation.z-=o*.25;}else if(p.melee>0){const m=Math.sin(clamp(p.melee,0,1)*PI);H.rotation.y+=m*.95;H.rotation.z-=m*.5;H.position.z-=m*.16;H.position.x-=m*.06;}if(p.slot===2){H.position.x+=.045;H.position.y+=.02;H.position.z-=.05;H.rotation.x-=.62;H.rotation.z+=.3;const c=p.cu;this.cuMano=null;if(c){const k=c.t/c.fin;if(c.f)this.fuerte(H,u,c,animaDe(this.cf('cuchillo').forma));else{const a=Math.sin(clamp(c.t/.3,0,1)*PI),b=1-2*smooth(clamp((c.t-.03)/.2,0,1));H.position.x+=-a*.1+a*b*.13*c.l;H.position.z-=a*.14;H.position.y+=a*.05;H.rotation.x-=a*.35;H.rotation.z-=a*b*1.1*c.l;H.rotation.y-=a*b*.5*c.l;}}}
    if(p.st.hoja){
      // armar el brazo, soltar, acompañar hacia abajo y sacar otro cuchillo de la funda
      const f=t-(p.fireT??-9),n=p.am[p.slot].n;
      const arma=Math.max(smooth(f/.1)*(1-smooth((f-.1)/.06)),smooth(p.ads)*.5*smooth((f-.4)/.15)),suelta=smooth((f-.1)/.07)*(1-smooth((f-.26)/.2));
      const abajo=rl?1-smooth((rl-.66)/.3):smooth((f-.2)/.12)*(n>0?1-smooth((f-.36)/.16):1);
      H.position.x+=.03+arma*.05-suelta*.13;H.position.y+=.03+arma*.13-suelta*.03-abajo*.34;H.position.z+=arma*.1-suelta*.2+abajo*.05;
      H.rotation.x+=-.45+arma*1.05-suelta*1.05-abajo*.5;H.rotation.y+=.12+suelta*.35;H.rotation.z+=.22-arma*.3+suelta*.45;
      g.visible=f<SUELTA||(rl?rl>.6:n>0&&f>.34);
    }
    this.aL.hand.visible=this.aL.arm.visible=(!p.st.hoja&&p.slot!==2&&!['tomahawk','balistico'].includes(p.id))||p.toss>0;if(p.toss>0){const m=Math.sin(p.toss*PI);H.rotation.z-=m*.3;H.position.y-=m*.05;}
    // si el ultimo disparo es de una partida anterior (el reloj vuelve a 0 al empezar), se olvida: si no, la corredera
    // oscilaba sin parar como disparando, hasta que el reloj llegaba a la hora de aquel disparo
    if(p.fireT>t)p.fireT=-9;const ft=t-(p.fireT??-9);if(u.slide&&p.st.giro){u.slide.rotation.z+=p.gir*dt*30;this.slz=0;}else if(u.slide){let z=0,r=0;if(p.st.bolt){const k=clamp((ft-.25)/.85,0,1);z=Math.sin(smooth(k)*PI)*.09;r=Math.sin(Math.min(1,k*1.15)*PI)>0?Math.min(1,Math.sin(k*PI)*2.4)*.75:0;u.slide.rotation.z=0;if(k>0&&k<1){H.rotation.z+=Math.sin(k*PI)*.16;H.rotation.x+=Math.sin(k*PI)*.05;}if(k>.2&&!p.bs&&k<1){p.bs=1;sfx.bolt(p.st.snd,false);}if(k>.65&&p.bs===1){p.bs=2;sfx.bolt(p.st.snd,true);}if(k>=1||k<=0)p.bs=0;}else if(p.st.pump){const k=clamp((ft-.18)/.42,0,1);z=Math.sin(k*PI)*.085;if(k>.1&&k<.6&&!p.bs){p.bs=1;sfx.click(1500,.7);}if(k>.65&&p.bs===1){p.bs=2;sfx.click(2100,.7);}if(k>=1||k<=0)p.bs=0;}else{z=ft<.09?Math.sin(ft/.09*PI)*.03:p.am[p.slot].n===0?.028:0;}u.slide.position.z=z;this.slz=z;}else this.slz=0;
    // cargador
    let mo=0;if(u.mag){const m=u.mag;m.visible=!(p.st.virote&&p.am[p.slot]?.n<=0&&!(rl>.42));m.position.set(0,0,0);m.rotation.set(0,0,0);if(rl){if(rl<.36){mo=smooth((rl-.18)/.18);if(p.st.rocket)mo=1;}else if(rl<.6)mo=1-smooth((rl-.4)/.2);m.position.y=-mo*.24;m.position.z=mo*.03;m.position.x=-mo*.05;m.rotation.x=mo*.3;if(mo>.97)m.visible=false;}if(p.st.rocket){m.visible=p.am[p.slot]?.n>0&&!rl||rl>.42;if(rl>.42){const q=1-smooth((rl-.42)/.24);m.position.set(-q*.05,-q*.1,-q*.16);}}}
    // amuleto colgando
    if(u.charm){const v=this.charmV,A=this.charmA;const tx=clamp(-p.sway.y*8-p.kick*.5+Math.cos(p.bob*2)*.12*b,-1,1),tz=clamp(p.sway.x*12+ix*.12+Math.sin(p.bob)*.2*b,-1,1);v.x+=((tx-A.x)*90-v.x*5)*dt;v.z+=((tz-A.z)*90-v.z*5)*dt;A.x+=v.x*dt;A.z+=v.z*dt;u.charm.rotation.set(-H.rotation.x+A.x,0,-H.rotation.z+A.z);}
    this.tacto.aplica(dt,H,ad,ad>.05||rl>0||p.sprint||p.melee>0||p.toss>0||p.draw>.1||p.slot===2);
    if(u.halos)for(const h of u.halos){h.material.opacity=.4+Math.sin(t*3)*.1+(p.over>0?.55:0)+p.kick*.3;h.scale.setScalar(p.over>0?1.7+Math.sin(t*22)*.12:1);}
    if(p.slot===3){
      const golpe=Math.sin((p.melee||0)*PI),impacto=p.rebote||0;
      p.rebote=Math.max(0,impacto-dt*6);
      H.position.set(.03*(1-ad)+sw2,-.455+.225*ad-.29*dr-.07*sp+.007*b*Math.sin(p.bob)+.09*golpe,-.49-.16*golpe+.035*impacto);
      H.rotation.set(-.1*(1-ad)-.32*dr+.05*impacto,.32*sp-.09*golpe,-.05*(1-ad)-ix*.015,'YXZ');
    }
    // los dedos de la mano derecha vuelven a cerrarse cada fotograma; los trucos del cuchillo los abren
    // la postura del golpe fuerte del cuchillo solo vale con el cuchillo en la mano: si se cambiaba de arma a mitad del golpe,
    // la mano derecha se quedaba flotando donde acabo, cerrada sobre un cuchillo invisible, hasta volver a sacar el cuchillo
    if(p.slot!==2)this.cuMano=null;this.manoK=this.cuMano||null;doblaDedos(this.aR?.hand,1);pulgarCuchillo(this.aR?.hand,p.slot===2||(p.melee>0&&this.rapido));if(p.slot===2)this.mariposa(this.gun?.userData,0,0);if(p.slot===2&&p.trk)this.truco(H,u,p.trk);this.cuchilloRapido(p,show);
    if(p.slot>=4)animaEspecial(this,H,u);
    H.updateMatrixWorld(true);
    // manos
    const R=this.aR,L=this.aL,Hq=H.quaternion;const gp=v0.copy(u.grip).applyMatrix4(H.matrixWorld);R.hand.position.copy(gp);// el mango del cuchillo es recto: la mano no se inclina como en la culata de un arma (si no, el pulgar lo atraviesa)
    const qg=p.slot===2||(p.melee>0&&this.rapido)?QK:QG;R.hand.quaternion.copy(Hq).multiply(qg);if(this.manoK){R.hand.position.copy(this.manoK.p);R.hand.quaternion.copy(this.manoK.q).multiply(qg);}const boltK=p.st.bolt&&this.slz>.004;if(boltK){R.hand.position.add(v1.set(.05,.1,-.03+this.slz).applyQuaternion(Hq));}
    this.fore(R,v1.set(.041,-.002,.05),v2.set(lerp(.27,.2,ad),-.42,.17));
    const vert=pist||a.vert||u.id==='px90'||u.id==='rpg';let f=v0.copy(u.fore);f.y+=vert?0:.02;if(p.st.pump)f.z+=this.slz;if(rl){const k=smooth(rl/.14)*smooth((1-rl)/.18),mg=v1.set(a.par||-.012,(p.st.rocket?.02:a.mag[1]-.03)-mo*.24,-a.mag[0]+mo*.03);if(p.st.rocket)mg.set(-.03,.06-mo*.1,-.5);f.lerp(mg,k);this.lk=k;}else this.lk=0;if(p.toss>0){f.y+=Math.sin(p.toss*PI)*.16;f.z-=Math.sin(p.toss*PI)*.2;f.x-=.12*Math.sin(p.toss*PI);}
    f.applyMatrix4(H.matrixWorld);L.hand.position.copy(f);L.hand.quaternion.copy(Hq);Q1.identity();if(vert)Q1.copy(QV);else Q1.copy(QH);if(this.lk)Q1.slerp(QV,this.lk);L.hand.quaternion.multiply(Q1);this.fore(L,v1.set(.044,-.002,.05),v2.set(lerp(-.2,-.17,ad),-.4,.02));
    // fogonazo y laser
    if(this.vfT>0){this.vfT-=dt;this.vf.visible=true;this.vf.position.copy(u.muzzle).applyMatrix4(H.matrixWorld);this.vmF.position.copy(this.vf.position);this.vmF.color.copy(this.vf.material.color);this.vmF.intensity=5;}else{this.vf.visible=false;this.vmF.intensity=p.over>0?.35+Math.sin(t*30)*.1:0;if(p.over>0){this.vmF.color.set('#3f86ff');this.vmF.position.copy(H.position);}}
    this.tacto.humea(dt,v0.copy(u.muzzle).applyMatrix4(H.matrixWorld),t-(p.fireT??-9),this.sh??1);
    const ls=a.laser&&show;this.lz.visible=!!ls;this.lzDot.visible=!!a.laser&&!rl&&sp<.3;if(a.laser){FW.set(0,0,-1).applyQuaternion(this.cam.quaternion);const d=this.trace(this.cam.position,FW,p,60).d;this.lzDot.position.copy(this.cam.position).addScaledVector(FW,d-.05);this.lzDot.scale.setScalar(.03+d*.006);if(ls){this.lz.position.set(0,a.laser[1],-a.laser[0]).applyMatrix4(H.matrixWorld);v1.set(0,0,-Math.min(6,d)).sub(this.lz.position);this.lz.scale.z=v1.length();this.lz.quaternion.setFromUnitVectors(v2.set(0,0,-1),v1.normalize());}}
    // luz del arma segun este al sol o a la sombra
    this.shT=(this.shT||0)-dt;if(this.shT<0){this.shT=.12;const s=this.w.sunDir,c=this.cam.position;this.lit=this.w.ray(c.x,c.y,c.z,s.x,s.y,s.z,60)===Infinity?1:.12;}this.sh=damp(this.sh??1,this.lit,7,dt);this.vmL.intensity=this.w.def.sunI*this.sh*.8;this.vmL.color.set(this.w.def.sunC);this.vmL.position.copy(this.w.sunDir).applyQuaternion(Q1.copy(this.cam.quaternion).invert()).multiplyScalar(5);this.vm.environmentIntensity=this.w.def.envI*lerp(1.25,1.9,this.sh);for(const l of this.vmK)l.intensity=l.userData.i*lerp(.5,1,this.sh)/(this.w.def.exp||1);this.vm.environmentRotation.y=-p.yaw;
  }
  // gira el grupo H un angulo alrededor del eje x del arma, por un punto suyo (la anilla, el centro de la hoja...)
  // lo mismo con cualquier eje del arma (EJX, EJY, EJZ)
  giraEje(H,piv,eje,ang){KP.copy(piv).applyQuaternion(H.quaternion);H.position.add(KP);H.quaternion.multiply(KQ.setFromAxisAngle(eje,ang));KP.copy(piv).applyQuaternion(H.quaternion);H.position.sub(KP);}
  // clic derecho con el cuchillo: cada forma da su golpe. El dano llega a los .26 s; t en segundos, dura .95
  fuerte(H,u,c,forma){const t=c.t,sg=(a,b)=>smooth(clamp((t-a)/(b-a),0,1)),bu=(a,b)=>Math.sin(clamp((t-a)/(b-a),0,1)*PI);
    const lis=sg(0,.17)*(1-sg(.5,.9)),g=sg(.19,.29)*(1-sg(.42,.85)),pre=lis*(1-g);let rev=0,gira=0;
    if(forma==='bayoneta'){
      // punalada de pelicula: la coge con la punta hacia abajo, la sube por encima y la clava de arriba abajo
      rev=lis;H.position.y+=lis*.11+pre*.04-g*.09;H.position.z-=lis*.1+g*.1;H.position.x-=lis*.06;H.quaternion.premultiply(KQ.setFromAxisAngle(EJX,lis*1.2+pre*.2-g*.25));gira=-lis*PI*.45;}
    else if(forma==='machete'){
      // tajo grande: lo lleva por encima del hombro derecho y baja en diagonal hacia la izquierda
      H.position.y+=pre*.09-g*.03;H.position.x+=pre*.05-g*.13;H.position.z-=g*.08;H.rotation.x+=pre*.45-g*.75;H.rotation.z-=pre*.6-g*.85;H.rotation.y+=g*.25;}
    else if(forma==='mariposa'){
      // estocada al frente girando la hoja media vuelta como un sacacorchos
      H.position.z+=pre*.06-g*.27;H.position.x-=g*.09;H.position.y+=g*.03;H.rotation.x-=lis*.9;H.rotation.y+=pre*.25;gira=g*PI;}
    else if(forma==='daga'){
      // punalada de abajo arriba: la baja con la punta al frente y la clava subiendo
      H.position.y-=pre*.09-g*.07;H.position.z+=pre*.04-g*.26;H.position.x-=g*.07;H.rotation.x-=lis*1.15-g*.35;}
    else{
      // karambit: le da la vuelta (hoja abajo, como se lleva de verdad), lo pone de lado y raja de derecha a izquierda
      rev=lis;H.position.x+=pre*.1-g*.2;H.position.z-=lis*.04+g*.08;H.position.y+=lis*.11;H.rotation.z-=lis*1.35;H.rotation.y+=pre*.45-g*.9;}
    // la mano se queda con su giro y el cuchillo da la vuelta dentro (sobre el mango): asi no se tuerce la muneca
    const qm=H.quaternion.clone();if(rev)this.giraEn(H,KA.set(0,-.01,0),rev*PI);if(gira)this.giraEje(H,KA.set(0,.06,0),EJY,gira);
    this.cuMano={p:u.grip.clone().applyQuaternion(H.quaternion).add(H.position),q:qm};}
  // donde queda (en la mano) la ultima articulacion del indice: ahi se mete la anilla del karambit
  punta(hd){const d=hd?.userData?.dedos?.[0];if(!d)return V(0,0,0);hd.updateMatrixWorld(true);return V(0,0,-.009).applyMatrix4(d.j[2].matrixWorld).applyMatrix4(M4.copy(hd.matrixWorld).invert());}
  giraEn(H,piv,ang){KP.copy(piv).applyQuaternion(H.quaternion);H.position.add(KP);H.quaternion.multiply(KQ.setFromAxisAngle(EJX,ang));KP.copy(piv).applyQuaternion(H.quaternion);H.position.sub(KP);}
  // la mariposa: la hoja (con el mango B) gira b en el pasador de arriba y el mango B gira ademas m. El mango A no se mueve
  mariposa(u,b,m){const G=u?.grps;if(!G?.mangoB)return;const y=.046,pon=(o,a)=>{o.quaternion.setFromAxisAngle(EJX,a);o.position.set(0,y-y*Math.cos(a),-y*Math.sin(a));};pon(G.body,b);pon(G.mangoB,b+m);}
  // trucos del cuchillo (cual toca a cada forma: TRUCOS, abajo): 0 girarlo en el dedo por la anilla, 1 acercarlo y mirarlo por las dos caras, 2 lanzarlo dando una vuelta y cogerlo
  truco(H,u,c){const k=clamp(c.t/c.fin,0,1);if(c.t<0)return;const e=smooth(k/.14)*smooth((1-k)/.16);
    H.position.x-=e*.07;H.position.y+=e*.06;H.position.z+=e*.02;H.rotation.x+=e*.3;H.rotation.z-=e*.2;
    const mano={p:u.grip.clone().applyQuaternion(H.quaternion).add(H.position),q:H.quaternion.clone()};
    // al girarlo en la anilla la hoja da la vuelta entera: se sube y se aleja un poco para que se vea toda
    if(c.k===0){H.position.y+=e*.13;H.position.x-=e*.02;H.position.z-=e*.05;}
    if(c.k===0){const a=smooth((k-.14)/.72),w=smooth((k-.08)/.08)*(1-smooth((k-.86)/.08)),anilla=KA.set(0,-.097,0);
      const pa=anilla.clone().applyQuaternion(H.quaternion).add(H.position);this.giraEn(H,anilla,-a*PI*2*(c.corto?1:2));
      // como de verdad: la mano se pone de lado, el indice casi estirado entra en la anilla y el cuchillo gira delante
      // del dedo, lejos de la palma; los otros dedos se quedan cerrados
      const hd=this.aR?.hand;doblaDedos(hd,[1-.9*w,1,1,1,1]);const ix=this.punta(hd);mano.q.multiply(KQ.setFromAxisAngle(EJY,w*PI/2));
      mano.p.lerp(pa.sub(ix.applyQuaternion(mano.q)),w);this.manoK=mano;}
    else if(c.k>=3){
      // trucos de cada forma. sg: va de 0 a 1 entre a y b; bu: sube y baja entre a y b. Al final la mano sigue al mango
      const sg=(a,b)=>smooth((k-a)/(b-a)),bu=(a,b)=>Math.sin(clamp((k-a)/(b-a),0,1)*PI),U=this.gun?.userData;
      // qm: la mano se queda con este giro aunque el cuchillo de vueltas entre los dedos (si no, se le doblaria la muneca)
      // dd: como van los dedos (indice, corazon, anular, menique, pulgar; 1 cerrado, 0 estirado). pm: la mano se queda en este sitio
      let qm=null,pm=null,dd=null;const dedos=(a)=>{qm=H.quaternion.clone();this.giraEje(H,KA.set(0,.06,0),EJY,a);},suelta=o=>{dd=[1-.15*o,1-.4*o,1-.45*o,1-.45*o,1-.5*o];};
      if(c.k===3){
        // mariposa: suelta el mango B, que sube y tapa la hoja; hoja y mango dan media vuelta y se cierra; y al reves. Dos veces
        const f=(a,d=.08)=>smooth((k-a)/d),V=[[.12,.22,.34,.44],[.52,.6,.72,.82]];let b=0,m=0;
        for(const[a1,a2,a3,a4]of V){m+=PI*f(a1);b+=PI*f(a2);b-=PI*f(a3);m-=PI*f(a4);}
        this.mariposa(U,b,m);H.rotation.y+=e*.6;H.rotation.z+=e*(.16*Math.sin(m)+.1*Math.sin(b));H.position.y+=e*.03+.012*Math.abs(Math.sin(m));
        const lo=Math.max(Math.abs(Math.sin(m)),Math.abs(Math.sin(b)));dd=[1-.15*lo,1-.6*lo,1-.85*lo,1-.9*lo,1-.6*lo];}
      else if(c.k===7){
        // mariposa al sacarla: sale cerrada y se abre de un golpe de muneca
        const b=PI*(1-sg(.12,.48)),m=PI*(1-sg(.5,.84));this.mariposa(U,b,m);const lo=Math.max(bu(.1,.5),bu(.48,.86));dd=[1-.2*lo,1-.7*lo,1-.85*lo,1-.9*lo,1-.6*lo];H.rotation.z+=bu(.12,.48)*.3-bu(.5,.84)*.22;H.rotation.y+=bu(.1,.9)*.3;}
      else if(c.k===8){
        // mariposa entre los dedos: se cierra, da dos vueltas alrededor del indice (que hace de eje) mientras los otros dedos
        // se abren para dejarla pasar, la mano la recoge y se vuelve a abrir
        const m=PI*(sg(.08,.17)-sg(.86,.95)),b=PI*(sg(.15,.25)-sg(.78,.87));this.mariposa(U,b,m);H.rotation.y+=e*.5;H.position.y+=e*.02;
        pm=u.grip.clone().applyQuaternion(H.quaternion).add(H.position);qm=H.quaternion.clone();
        this.giraEn(H,KA.set(0,.015,0),-sg(.3,.72)*PI*4);
        const o=sg(.25,.31)-sg(.71,.77);dd=[1-.3*o,1-.9*o,1-.95*o,1-.95*o,1-.8*o];}
      else if(c.k===4){
        // bayoneta: la tumba para verle la cara, la hace girar entre los dedos (dos vueltas) y apunta al frente
        const pu=bu(.66,.94);H.rotation.z-=e*.45;H.rotation.y+=e*.3;H.rotation.x-=pu*.6;H.position.z-=pu*.07;H.position.y+=bu(.15,.62)*.03+pu*.02;dedos(sg(.15,.62)*PI*4);suelta(sg(.1,.18)-sg(.6,.68));}
      else if(c.k===9){
        // bayoneta al sacarla: una vuelta entre los dedos
        H.rotation.z+=bu(0,.75)*.2;dedos(sg(.04,.75)*PI*2);suelta(bu(.02,.78));}
      else if(c.k===10){
        // bayoneta: la pone de lado y pasa la sierra del lomo adelante y atras
        const w=sg(.12,.26)-sg(.8,.94);H.rotation.y+=w*1.1;H.rotation.z+=w*.55;H.position.z-=w*.1;H.position.x-=w*.02;
        const sa=k>.3&&k<.78?Math.sin((k-.3)/.48*PI*6)*.028*bu(.3,.78):0;KP.set(0,1,0).applyQuaternion(H.quaternion).multiplyScalar(sa);H.position.add(KP);}
      else if(c.k===5){
        // machete: pesa. Lo gira despacio para ver las dos caras y da dos tajos de lado (derecha a izquierda y vuelta), cogiendo impulso
        const g=sg(.1,.34)-sg(.38,.5);H.rotation.y+=e*g*PI*.95;H.rotation.z+=e*g*.22;H.position.y+=e*.02;
        for(const[a,l]of[[.54,1],[.74,-1]]){const an=bu(a,a+.07),ch=bu(a+.07,a+.17);H.rotation.z+=l*(ch*1-an*.35);H.position.x-=l*(ch*.07-an*.02);H.position.z-=ch*.05;H.rotation.y-=l*ch*.25;}}
      else if(c.k===11){
        // machete al sacarlo: entra por la derecha tumbado y se pone recto con su peso
        const v=1-sg(0,.5);H.rotation.z-=v*1.1-bu(.45,.8)*.15;H.position.x+=v*.08;H.position.y-=v*.04;}
      else if(c.k===12){
        // machete: lo tumba delante y lo sopesa en la mano, tres botes, y vuelve
        const w=sg(.1,.28)-sg(.78,.94),b=Math.abs(Math.sin(clamp((k-.32)/.42,0,1)*PI*3))*bu(.3,.76);H.rotation.z+=w*1.25;H.position.x-=w*.03;H.position.z-=w*.04;H.position.y+=b*.025;H.rotation.z+=b*.08;}
      else if(c.k===6){
        // daga: la voltea hacia delante (punta abajo), da dos punaladas hacia delante y abajo y la vuelve a voltear
        const v=sg(.1,.24)-sg(.78,.9),st=bu(.32,.46)+bu(.5,.64);this.giraEn(H,KA.set(0,-.01,0),-v*PI);H.rotation.z+=v*.2;H.position.y+=v*.03;
        H.position.z-=st*.13;H.position.y-=st*.05;H.rotation.x+=st*.25;}
      else if(c.k===13){
        // daga al sacarla: sale punta abajo y la voltea hacia delante a su sitio
        this.giraEn(H,KA.set(0,-.01,0),-(1-sg(.25,.65))*PI);H.rotation.z+=bu(.25,.65)*.25;}
      else if(c.k===14){
        // daga: la hace girar entre los dedos tres vueltas, la suelta un poco hacia arriba y la coge
        H.rotation.z-=e*.35;H.rotation.y+=e*.25;const sa=bu(.68,.86);H.position.y+=sa*.05;dedos(sg(.12,.62)*PI*6+sg(.68,.86)*PI*2);suelta(Math.max(sg(.08,.16)-sg(.6,.66),bu(.66,.88)));}
      if(dd)doblaDedos(this.aR?.hand,dd);this.manoK={p:pm||u.grip.clone().applyQuaternion(H.quaternion).add(H.position),q:qm||H.quaternion.clone()};}
    else if(c.k===1){const g=smooth((k-.3)/.3),b=smooth((k-.62)/.2);H.rotation.y+=e*(.9-g*2.2+b*.6);H.rotation.z+=e*(-.3+g*.7);H.rotation.x+=e*Math.sin(k*7)*.04;H.position.x+=e*g*.03;}
    else{const s=clamp((k-.22)/.42,0,1),vuela=s>0&&s<1,alto=4*s*(1-s)*.17;
      if(vuela){H.position.y+=alto;H.position.z-=alto*.2;this.giraEn(H,KA.set(0,.06,0),-smooth(s)*PI*2);}
      const baja=Math.sin(clamp((k-.6)/.12,0,1)*PI)*.025;H.position.y-=baja;mano.p.y-=baja-(vuela?.015:0);this.manoK=mano;
      // mientras vuela la mano se abre y al cogerlo se vuelve a cerrar
      const ab=clamp((k-.18)/.06,0,1)*clamp((.68-k)/.06,0,1);doblaDedos(this.aR?.hand,1-.85*ab);}}
  // V con un arma: el arma baja, la mano saca el cuchillo, tajo de derecha a izquierda y vuelve. Dura lo mismo que el golpe de antes
  cuchilloRapido(p,show){const on=p.melee>0&&this.rapido&&p.slot!==2;const cc=on?this.cf('cuchillo'):null,kk=cc&&cc.forma+'|'+cc.skin;if(cc&&this.vk&&this.vk.userData.kk!==kk){this.vm.remove(this.vk);this.vk=null;}if(!this.vk){if(!on)return;this.vk=makeWeapon('cuchillo',cc);this.vk.userData.kk=kk;this.vm.add(this.vk);}
    const K=this.vk;K.visible=on&&show;if(!on)return;const k=1-clamp(p.melee,0,1),a=1-smooth(k/.2),b=smooth((k-.14)/.36),c=smooth((k-.68)/.32),m=Math.sin(b*PI);
    K.position.set(.22-b*.34,-.095-a*.34-c*.36+m*.06,-.43-m*.12);K.rotation.set(-.75-m*.25+c*.5,.4-b*.9,.7-b*1.5,'YXZ');
    this.manoK={p:K.userData.grip.clone().applyQuaternion(K.quaternion).add(K.position),q:K.quaternion.clone()};}
  fore(A,w,el){const h=A.hand;v0.copy(w);if(h.scale.x<0)v0.x*=-1;v0.applyQuaternion(h.quaternion).add(h.position);A.arm.position.copy(v0);A.arm.quaternion.setFromUnitVectors(v0.set(0,0,1),el.sub(A.arm.position).normalize());}
  // ---------- BOTS ----------
  // si la IA de un bot falla, ese bot olvida su camino y la partida sigue (antes el error cortaba el fotograma y se paraban todos)
  fallaBot(e,er){e.path=null;e.cub=null;e.meta=null;if(!e.__err){e.__err=1;console.error('IA del bot',e.name,er);}}
  bot(e,dt,live){
    const W=this.w,D=DIFF[S.set.diff];if(!e.alive){e.espera=0;e.resp-=dt;if(e.resp<=0&&live&&!e.fuera)this.spawn(e);e.ch.update(dt,{pos:e.pos,yaw:e.dy,pitch:0,vel:ZERO,ground:true,dead:true,deadF:e.df,lateral:e.caidaLateral});return;}
    if(e.paralisis>this.t){
      e.vel.x=e.vel.z=0;W.move(e,dt);
      e.ch.update(dt,{pos:e.pos,yaw:e.yaw,pitch:-.42,vel:e.vel,ground:e.ground,crouch:true});return;
    }
    if(e.prot>0)e.prot-=dt;const eye=e.eyeV||(e.eyeV=V());eye.set(e.pos.x,e.pos.y+e.h-.18,e.pos.z);
    if(live&&this.t>=e.next){e.next=this.t+rand(.14,.24)*(D.ojo||1);this.think(e,eye,D);}
    if(!this.val&&this.t-e.lastHit>5&&e.hp<e.max){e.hp=Math.min(e.max,e.hp+dt*20);if(e.hp>=e.max)e.dmgBy.clear();}
    const T=e.target,see=T&&T.alive&&e.see;let mx=0,mz=0,spd=0,wantY=e.yaw,wantP=0;e.crouch=false;
    if(live){
      if(e.usa){e.path=null;e.quieto=0;const q=this.o.b.p;if(e.usa==='quita')wantY=Math.atan2(e.pos.x-q.x,e.pos.z-q.z);wantP=-.5;
      }else if(see){e.quieto=0;e.seenT+=dt;const dx=T.pos.x-e.pos.x,dz=T.pos.z-e.pos.z,d=Math.hypot(dx,dz);e.nz+=dt;const er=(this.uno?.oeste?.3:1)*D.err*.89*e.skill*(d>20?perfil(e).punteria||1:1)*(1+2.2*Math.exp(-e.seenT*(D.fija||1.6))+(T.vel?Math.hypot(T.vel.x,T.vel.z)*.09:0));const ty=T.pos.y+T.h*(e.aimH?.92:.66),nx=Math.sin(e.nz*2.3)+Math.sin(e.nz*5.1+2)*.6,ny=Math.sin(e.nz*2.9+1)+Math.sin(e.nz*4.3)*.5;
        const gu=(D.guia||0)/(D.turn*1.5),gv=T.vel;wantY=(gu&&gv?Math.atan2(-dx-gv.x*gu,-dz-gv.z*gu):Math.atan2(-dx,-dz))+nx*er*.75;wantP=Math.atan2(ty-eye.y,d)+ny*er*.55;
        if(this.t>e.stT){e.stT=this.t+rand(.45,1.3);e.std=lateral(W,e,dx/Math.max(.01,d),dz/Math.max(.01,d),pick([-1,1]));e.cr=!e.cuerpo&&Math.random()<(perfil(e).agacha||.18)&&d>9;}
        const id=T.cuerpo&&!e.cuerpo?Math.max(ideal(e,e.st),11):ideal(e,e.st)*instinto(e).distancia,fwd=e.cuerpo?(d>1.1?1:0):e.reload||e.hp<30?-.7:d>id*1.35?1:d<id*.5?-.7:0,ld=e.cuerpo?e.std*.3:e.std;const nX=dx/d,nZ=dz/d;mx=nX*fwd-nZ*ld;mz=nZ*fwd+nX*ld;const l=Math.hypot(mx,mz);if(l>.1){mx/=l;mz/=l;spd=e.cuerpo?5.5:e.cr?0:D.mueve?5.2:3.5;const n=W.nodeAt(v0.set(e.pos.x+mx*1.1,e.pos.y,e.pos.z+mz*1.1));if(!n||Math.hypot(n.x-e.pos.x-mx*1.1,n.z-e.pos.z-mz*1.1)>.9||Math.abs(n.y-e.pos.y)>1.25){spd=0;e.stT=0;}}// frenan al disparar; los que tiran de uno en uno (escopeta, pistola, franco) solo el instante del tiro
        // a cuchillo no va en linea recta contra paredes, puertas o desniveles: sigue el camino de verdad. Si no lo hay, te deja y se va a otra parte
        e.sigue=false;if(e.cuerpo&&d>1.4){if(!e.cp||this.t>e.cpT||e.cpi>=e.cp.length){e.cpT=this.t+.45;e.cp=W.path(e.pos,T.pos);e.cpi=1;if(!e.cp){e.inal=T;e.inalT=this.t+6;e.see=false;}}
          const P=e.cp,n=P?.[Math.min(e.cpi,P.length-1)];if(n&&(P.length>2||Math.abs(T.pos.y-e.pos.y)>1)){const x=n.x-e.pos.x,z=n.z-e.pos.z,q=Math.hypot(x,z);if(q<.55&&Math.abs(n.y-e.pos.y)<1.2)e.cpi++;if(q>.05){mx=x/q;mz=z/q;spd=5.5;e.sigue=true;}}}else e.cp=null;
        if(!e.cuerpo&&this.val&&(e.burst>0&&e.seenT>D.react||!e.st.auto&&!e.reload&&e.seenT>D.react*.4&&(e.cool<.24||this.t-e.loud<.2)))spd*=!e.st.auto?.12:D.mueve?.1:.25;e.crouch=e.cr&&e.seenT>.3;
        // si iba de camino al metro o a una azotea, no se queda a pelear en la calle: dispara sin dejar de avanzar
        if(e.meta&&this.t<e.metaT&&d>5){if(!e.path||e.pi>=e.path.length)this.route(e);const n=e.path?.[e.pi];if(n){const x=n.x-e.pos.x,z=n.z-e.pos.z,q=Math.hypot(x,z);if(q<.55&&Math.abs(n.y-e.pos.y)<1.2)e.pi++;if(q>.01){mx=x/q;mz=z/q;spd=e.burst>0?3.2:5;}e.crouch=false;}}else e.path=null;
      }else if(e.quieto>this.t){e.seenT=0;e.crouch=perfil(e).agacha?true:e.bi%3===0;wantY=e.miraY+Math.sin(this.t*.9+e.nz)*.5;
      }else if(e.espera>this.t&&e.last){e.seenT=0;e.crouch=e.cr;wantY=Math.atan2(-(e.last.x-e.pos.x),-(e.last.z-e.pos.z));
      }else{e.seenT=0;if(!e.path||e.pi>=e.path.length)this.route(e);const P=e.path;if(P&&e.pi<P.length){let n=P[e.pi],dx=n.x-e.pos.x,dz=n.z-e.pos.z,d=Math.hypot(dx,dz);if(d<.55&&Math.abs(n.y-e.pos.y)<1.2){e.pi++;}if(d>.01){mx=dx/d;mz=dz/d;spd=e.last&&this.t-e.lastT<3?4.2:this.val?5.4:e.run?5.7:4.6;}const q=P[Math.min(P.length-1,e.pi+3)];wantY=Math.atan2(-(q.x-e.pos.x),-(q.z-e.pos.z));if(e.last&&this.t-e.lastT<2.2){wantY=Math.atan2(-(e.last.x-e.pos.x),-(e.last.z-e.pos.z));}else wantY+=Math.sin(this.t*1.4+e.nz)*.25;
          e.skT=(e.skT||0)+dt;if(e.skT>.7){if(e.skP&&Math.hypot(e.pos.x-e.skP.x,e.pos.z-e.skP.z)<.35){e.sk=(e.sk||0)+1;if(e.ground){e.vel.y=6.4;e.ground=false;}if(e.sk>1){this.veta(e,P,e.pi);e.path=null;e.sk=0;e.stT=0;}}else e.sk=0;e.skP=e.pos.clone();e.skT=0;}}}
      // a cubierto: corre sin disparar hasta donde no le ves, recarga si le hace falta y espera a que asomes
      if(e.cub){const c=e.cub,n=c.p[c.i];if(n){const x=n.x-e.pos.x,z=n.z-e.pos.z,q=Math.hypot(x,z);if(q<.45)c.i++;if(q>.01){mx=x/q;mz=z/q;}spd=5.4;e.crouch=false;}
        if(!n||this.t>c.t){e.cub=null;e.path=null;if(!Ta.oculto(this,e,c.de)){e.last=c.de.pos.clone();e.lastT=this.t;e.caza=c.de;e.cazaT=this.t+6;}e.espera=this.t+instinto(e).pausa*rand(.8,1.2);if(!e.reload&&!e.cuerpo&&!this.fi?.sinRecarga&&e.ammo<e.st.mag*.6)e.reload=1;}}
      if(e.reload>0){e.reload-=dt/(e.st.rel*1.15);if(e.reload<=0){e.reload=0;e.ammo=e.st.mag;}}else if(!e.cuerpo&&!this.fi?.sinRecarga)if(e.ammo<=0||(!see&&e.ammo<e.st.mag*.4&&this.t-(e.lastT||0)>2))e.reload=1;
    }
    if(e.usa){e.crouch=true;e.cub=null;mx=mz=spd=0;}if(this.uno?.oeste){e.crouch=false;e.cub=null;mx=mz=spd=0;}e.h=e.crouch?1.35:1.8;for(const o of this.ents)if(o!==e&&o.alive){const dx=e.pos.x-o.pos.x,dz=e.pos.z-o.pos.z,d=dx*dx+dz*dz;if(d<.6&&d>1e-4&&Math.abs(e.pos.y-o.pos.y)<1.5){const q=Math.sqrt(d);mx+=dx/q*.9;mz+=dz/q*.9;spd=Math.max(spd,2);}}
    spd*=(perfil(e).corre||1)*(e.infectado?INFECTADO.corre:1);if(e.tag>0){e.tag-=dt/.6;spd*=1-.6*Math.max(0,e.tag);}const fr=D.mueve&&see?14:9;e.vel.x=damp(e.vel.x,mx*spd,fr,dt);e.vel.z=damp(e.vel.z,mz*spd,fr,dt);W.move(e,dt);e.stepUp=damp(e.stepUp||0,0,12,dt);e.gy=e.pos.y;
    if(live&&(e.sigue&&see||e.cub)){const P=e.cub?e.cub.p:e.cp,i=e.cub?e.cub.i:e.cpi;e.s2T=(e.s2T||0)+dt;if(e.s2T>.7){if(e.s2P&&Math.hypot(e.pos.x-e.s2P.x,e.pos.z-e.s2P.z)<.35){e.s2=(e.s2||0)+1;if(e.ground){e.vel.y=6.4;e.ground=false;}if(e.s2>1){this.veta(e,P,i);if(e.cub)e.cub=null;else{e.cp=null;e.cpT=0;}e.s2=0;}}else e.s2=0;e.s2P=e.pos.clone();e.s2T=0;}}else e.s2T=0;
    const tn=D.turn*(see?1:.8);const dy=angDiff(wantY,e.yaw);e.yaw+=clamp(dy*(1-Math.exp(-tn*dt*1.5)),-tn*dt,tn*dt);e.pitch=damp(e.pitch,wantP,tn*1.4,dt);
    e.cool=(e.cool||0)-dt;if(e.cuerpo){if(see&&live&&!e.usa&&e.cool<=0&&e.seenT>D.react&&!(T.prot>0)&&Math.abs(T.pos.y-e.pos.y)<1.6&&Math.hypot(T.pos.x-e.pos.x,T.pos.z-e.pos.z)<1.7){e.cool=.85;e.prot=0;e.ch.kick=1;sfx.patada(e.pos);this.damage(T,999,e,false,e.pos,TAJO);}}else if(see&&live&&!e.usa&&!e.cub&&!e.reload&&e.seenT>D.react*.88*e.skill&&Math.abs(dy)<.12&&e.cool<=0&&e.ammo>0&&!(T.prot>0)){const d=e.pos.distanceTo(T.pos);if(e.burst===undefined||e.burst<=0){e.burst=e.st.auto?(d<8?14:d<18?rand(4,8):rand(2,5))|0:1;}
      e.prot=0;e.burst--;e.ammo--;if(D.mueve&&e.burst<=0){e.std=Math.random()<.65?-(e.std||1):e.std||1;e.stT=this.t+rand(.45,.8);e.cr=false;}e.cool=60/(e.st.rof*(e.st.auto?1:D.rof))+(e.burst<=0?(e.st.auto?D.mueve?rand(.3,.55):rand(.16,.42)/D.rof:rand(.1,.3)):0);const m=this.muzW(e),ds=[];for(let i=0;i<(e.st.pel||1);i++){const d=this.dirFrom(e.yaw,e.pitch,e.st.pel?.055:.011+.012*e.skill,V());ds.push(d);this.shoot(e,eye.clone(),d,e.st,m,i<3);}if(this.net)Co.tiro(this,eye,ds,e);sfx.shot(e.st.snd,m,e.st.sup);this.fx.flash(m,false,1);e.ch.kick=1;e.loud=this.t;}
    if(see&&e.seenT>1.2&&(e.ng||0)<this.t&&live&&!this.fi&&!e.cuerpo&&!this.uno?.oeste){e.ng=this.t+rand(9,24);const d=e.pos.distanceTo(T.pos);if(d>9&&d<26&&Math.random()<(D.nade||.4))this.throwNade(e,this.lob(e,T.pos),this.z?undefined:pick([undefined,undefined,undefined,'ciega','humo']));}
    const hs=Math.hypot(e.vel.x,e.vel.z);e.sd=(e.sd||0)+hs*dt;if(e.sd>2.2&&e.ground){e.sd=0;const d=this.cam.position.distanceTo(e.pos);if(d<20)sfx.step(e.pos,(this.enemies(e,this.p)?.6:.22),this.def.snow);}
    const cd=this.cam.position.distanceTo(e.pos);e.lod=(e.lod||0)+dt;e.fr=(e.fr||0)+1;if(cd<30||e.fr%2===0){e.ch.update(e.lod,{pos:v2.copy(e.pos).setY(e.pos.y-e.stepUp).clone(),yaw:e.yaw,pitch:e.pitch,vel:e.vel,ground:e.ground,crouch:e.crouch,reload:e.reload?1-e.reload:0,sprint:!see&&hs>5.2,golpe:(e.lateral||0)*Math.max(0,1-(this.t-e.lastHit)/.16)});e.lod=0;}
  }
  // apunta que el tramo del camino P en el que esta (de P[i-1] a P[i]) no se puede pasar, en los dos sentidos, durante 25 s
  veta(e,P,i){const a=P?.[Math.max(0,i-1)],b=P?.[Math.min(P.length-1,i)];if(!a||!b||a===b)return;const V=e.veto||(e.veto=new Map()),t=this.t+25;V.set(a.i*65536+b.i,t);V.set(b.i*65536+a.i,t);}
  think(e,eye,D){if(Ta.ciego(this,e)){e.see=false;return;}let best=null,bs=1e9;for(const o of this.ents){if(!o.alive||!this.enemies(e,o)||o.prot>.2||e.cuerpo&&e.inal===o&&this.t<e.inalT)continue;const dx=o.pos.x-e.pos.x,dz=o.pos.z-e.pos.z,d=Math.hypot(dx,dz);if(d>(agresor(e,o,this.t)?95:62))continue;const a=Math.abs(angDiff(Math.atan2(-dx,-dz),e.yaw)),known=e.target===o&&e.see;if(a>(known?2.6:1.05)&&d>3.5&&!(e.alert&&this.t-e.alert<1&&e.target===o))continue;
      if(!this.w.los(eye,v0.set(o.pos.x,o.pos.y+o.h*.66,o.pos.z))&&!this.w.los(eye,v0.setY(o.pos.y+o.h-.12))||Ta.tapa(this,eye,v0.set(o.pos.x,o.pos.y+o.h*.66,o.pos.z)))continue;const s=amenaza(o,e,this.t,d,a,known);if(s<bs){bs=s;best=o;}}
    if(best){if(e.target!==best){e.seenT=0;e.aimH=Math.random()<[.05,.13,.26,.45,.6][S.set.diff];}e.target=best;e.see=true;e.last=(e.last||V()).copy(best.pos);e.lastT=this.t;return;}
    // si te pierden de vista te siguen un rato, y bastante mas si has cambiado de altura (metro, escaleras, azoteas)
    // al perderte de vista detras de algo, a veces tiran una granada justo ahi
    if(e.see&&!e.cuerpo&&!this.fi&&!this.z&&e.target&&e.seenT>.6&&(e.ng||0)<this.t&&e.last){const L=e.last,d=Math.hypot(L.x-e.pos.x,L.z-e.pos.z);e.ng=this.t+rand(7,16);if(d>7&&d<26&&Math.random()<(D.nade||.4)*.9)this.throwNade(e,this.lob(e,L));}
    if(e.see){e.see=false;e.path=null;e.caza=e.target;e.cazaT=this.t+instinto(e).caza+(e.target&&Math.abs(e.target.pos.y-e.pos.y)>1.5?12:0);if(D.espera&&!e.meta&&Math.random()<D.espera){e.espera=this.t+rand(1.2,3);e.cazaT+=3;}}
    if(!(e.meta&&this.t<e.metaT)&&!(e.caza&&this.t<e.cazaT)&&(!e.last||this.t-e.lastT>3))for(const o of this.ents)if(o.alive&&this.enemies(e,o)&&this.t-(o.loud??-9)<.4){const d=o.pos.distanceTo(e.pos);if(d<24&&Math.random()<.3){e.last=o.pos.clone();e.lastT=this.t;e.path=null;break;}}
    // oyen pasos: se giran hacia ellos y, a veces, esperan apuntando a que aparezcas
    if(D.oye&&!e.see&&!(e.meta&&this.t<e.metaT)&&this.t>(e.oT||0))for(const o of this.ents)if(o.alive&&!(o.prot>0)&&this.enemies(e,o)&&!o.silencio&&o.ground&&!o.crouch&&Math.hypot(o.vel.x,o.vel.z)>4&&Math.abs(o.pos.y-e.pos.y)<3&&o.pos.distanceTo(e.pos)<D.oye){e.oT=this.t+rand(1.5,3);if(Math.random()<.65){e.last=o.pos.clone();e.lastT=this.t;e.path=null;if(Math.random()<.45)e.espera=this.t+rand(.8,1.8);}break;}}
  // francotiradores y camperos: al llegar a su sitio se quedan vigilando hacia donde más se ve
  aposta(e){const P=perfil(e);if(!P.aposta||e.cuerpo||this.t<(e.apostado||0))return false;
    // el campero, al perderte de vista, se queda agachado vigilando la esquina por la que te fuiste
    if(P.agacha&&!e.path&&e.last&&this.t-e.lastT<3){e.miraY=Math.atan2(-(e.last.x-e.pos.x),-(e.last.z-e.pos.z));e.quieto=this.t+rand(3,6);e.apostado=e.quieto+rand(3,6);return true;}
    if(!e.path?.length||e.pi<e.path.length)return false;
    let best=e.yaw,bd=-1;for(let i=0;i<8;i++){const a=i*PI/4,d=this.w.ray(e.pos.x,e.pos.y+1.5,e.pos.z,-Math.sin(a),0,-Math.cos(a),60);if(d>bd){bd=d;best=a;}}
    if(bd<6)return false;e.miraY=best;e.quieto=this.t+rand(...P.aposta);e.apostado=e.quieto+rand(4,8);return true;}
  // con humo por medio no saben por dónde sigues: van a donde te vieron por última vez
  route(e){if(this.o&&O.ruta(this,e))return;if(this.aposta(e))return;let g=null;const c=e.caza;if(c&&(!c.alive||Ta.oculto(this,e,c)||c.prot>0||this.t>e.cazaT+(Math.abs(c.pos.y-e.pos.y)>1.5?8:0)))e.caza=null;
    if(e.caza&&!e.meta){const ruta=rodea(e,this.w,this.t);if(ruta){e.path=ruta;e.pi=1;e.run=true;return;}}
    // si iba hacia un sitio del metro o de arriba y una pelea le corto el camino, lo retoma
    if(e.meta&&(this.t>e.metaT||Math.hypot(e.meta.x-e.pos.x,e.meta.z-e.pos.z)<2.5&&Math.abs(e.meta.y-e.pos.y)<1))e.meta=null;
    if(e.caza&&!(e.meta&&Math.abs(e.caza.pos.y-e.pos.y)<1.5)){g=e.caza.pos;e.last=null;}else if(e.meta)g=e.meta;else if(e.last&&this.t-e.lastT<6){g=e.last;e.last=null;}else{const f=this.ents.filter(o=>o.alive&&this.enemies(e,o)&&!Ta.oculto(this,e,o));
    // en el mapa grande, a veces van a proposito al metro, a las plantas de arriba o a las azoteas
    if(this.def.gente&&Math.random()<.4){const N=this.w.altos||(this.w.altos=this.w.nodes.filter(n=>n.y<-1||n.y>2.5)),M=this.w.metro||(this.w.metro=N.filter(n=>n.y<-1)),Q=Math.random()<.55?M:N;g=pick(Q);for(let i=0;i<10&&Math.hypot(g.x-e.pos.x,g.z-e.pos.z)>38;i++)g=pick(Q);e.meta=g;e.metaT=this.t+40;}
    else if(f.length&&Math.random()<(perfil(e).caza??.62)){f.sort((a,b)=>a.pos.distanceToSquared(e.pos)-b.pos.distanceToSquared(e.pos));const o=f[Math.random()*Math.min(f.length,5)|0];g=this.w.nodeAt(o.pos)||o.pos;for(let i=0;i<10;i++){const n=this.w.nodeAt(v0.set(o.pos.x+rand(-9,9),o.pos.y,o.pos.z+rand(-9,9)));if(n&&Math.abs(n.y-o.pos.y)<1.2){g=n;break;}}}else{g=pick(this.w.nodes);for(let i=0;i<8&&Math.hypot(g.x-e.pos.x,g.z-e.pos.z)>45;i++)g=pick(this.w.nodes);for(let i=0;i<6&&g.y<2.5&&e.bi%3===0;i++)g=pick(this.w.nodes);const alto=Math.max(this.def.alto||0,perfil(e).alto||0);if(alto&&Math.random()<alto){const N=this.w.altos||(this.w.altos=this.w.nodes.filter(n=>n.y>2.5));if(N.length){g=e.meta=pick(N);e.metaT=this.t+20;}}}}e.run=Math.random()<.55;e.path=this.w.path(e.pos,g);e.pi=1;if(!e.path)e.path=[];if(!e.path.length)e.last=null;}
}
// 103 grados a lo ancho en 16:9, el campo de vision fijo de Valorant
const FOVV=2*Math.atan(Math.tan(51.5*PI/180)*9/16)*180/PI;
// el primer truco de la Y, propio de cada forma de cuchillo: [numero de truco, segundos]. El karambit usa el 0 (girarlo en la anilla)
// trucos de cada forma de cuchillo: saca, al sacarlo; y, los tres de la Y en orden. [numero de truco, segundos]
// 0 girar en la anilla, 1 mirarlo por las dos caras (comun), 2 lanzarlo y cogerlo; del 3 en adelante, propios
const TRUCOS={karambit:{saca:[0,1],y:[[0,1.7],[1,2.2],[2,1.55]]},mariposa:{saca:[7,1.1],y:[[3,2.6],[1,2.2],[8,2.6]]},bayoneta:{saca:[9,.95],y:[[4,2.2],[1,2.2],[10,2.4]]},machete:{saca:[11,1.1],y:[[5,2.7],[1,2.2],[12,2.6]]},daga:{saca:[13,1],y:[[6,2.3],[1,2.2],[14,1.7]]}};
// el cuchillo recto de base se mueve como la bayoneta (también es de hoja recta)
const animaDe=f=>!f||f==='recto'?'bayoneta':f,trucosDe=f=>TRUCOS[animaDe(f)]||TRUCOS.karambit;
const EJY=new THREE.Vector3(0,1,0),EJZ=new THREE.Vector3(0,0,1);
const KP=V(),KA=V(),KQ=new THREE.Quaternion(),EJX=V(1,0,0),HP=V(),M4=new THREE.Matrix4(),ZERO=V(),Q1=new THREE.Quaternion(),QG=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.28,0,0)),QK=new THREE.Quaternion(),QV=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.2,0,0)),QH=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,1,0),V(0,0,-1),V(-1,0,0)));
function sph(o,d,x,y,z,r){const a=x-o.x,b=y-o.y,c=z-o.z,t=a*d.x+b*d.y+c*d.z,q=a*a+b*b+c*c-t*t;return q>r*r||t<0?-1:t-Math.sqrt(r*r-q);}
// zonas del muñeco para lo que dispara el jugador: siguen a los huesos, asi que lo que se ve es lo que cuenta (brazos y piernas en movimiento incluidos).
// Devuelve el primer golpe antes de max; los brazos cuentan como cuerpo
const ZN=[['hips','chest',.2,'body'],['chest','neck',.17,'body'],['uaR','uaL',.09,'body'],['uaR','faR',.075,'body'],['faR','haR',.065,'body'],['uaL','faL',.075,'body'],['faL','haL',.065,'body'],['thR','shR',.1,'leg'],['shR','ftR',.08,'leg'],['thL','shL',.1,'leg'],['shL','ftL',.08,'leg'],['ftR','ftR',.1,'leg'],['ftL','ftL',.1,'leg']],ZA=V(),ZB=V();
function zonas(o,d,q,max){let t=max,p='';const B=q.ch.bones;for(const[a,b,r,n]of ZN){ZA.setFromMatrixPosition(B[a].matrixWorld);ZB.setFromMatrixPosition(B[b].matrixWorld);const h=segm(o,d,ZA,ZB,r*(q.escalaBR||1));if(h>0&&h<t){t=h;p=n;}}return p?{t,p}:null;}
// brazo o pierna de un zombi que toca el rayo (bit de mutila.js)
const ZM=[['uaR','faR',.07,1],['faR','haR',.07,1],['uaL','faL',.07,2],['faL','haL',.07,2],['thR','shR',.1,4],['shR','ftR',.085,4],['thL','shL',.1,8],['shL','ftL',.085,8]];
function miembro(o,d,q){let t=1e9,m=0;const B=q.ch.bones,K=q.tam||1,f=q.falta|0;for(const[a,b,r,n]of ZM){if(f&n&&(a[0]==='f'||a[0]==='s'))continue;ZA.setFromMatrixPosition(B[a].matrixWorld);ZB.setFromMatrixPosition(B[b].matrixWorld);const h=segm(o,d,ZA,ZB,r*K);if(h>0&&h<t){t=h;m=n;}}return m?{t,m}:null;}
// rayo contra un segmento con grosor r
function segm(o,d,a,b,r){const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,wx=o.x-a.x,wy=o.y-a.y,wz=o.z-a.z,uu=ux*ux+uy*uy+uz*uz,ud=ux*d.x+uy*d.y+uz*d.z,uw=ux*wx+uy*wy+uz*wz,dw=d.x*wx+d.y*wy+d.z*wz,ww=wx*wx+wy*wy+wz*wz,A=uu-ud*ud,B=uu*dw-uw*ud,C=uu*ww-uw*uw-r*r*uu,k=B*B-A*C;
  if(A>1e-6&&k>=0){const t=(-B-Math.sqrt(k))/A,y=uw+t*ud;if(t>0&&y>=0&&y<=uu)return t;}const p=sph(o,d,a.x,a.y,a.z,r),q=sph(o,d,b.x,b.y,b.z,r);return p>0&&q>0?Math.min(p,q):Math.max(p,q);}
function caps(o,d,x,z,y0,y1,r){const a=o.x-x,c=o.z-z,A=d.x*d.x+d.z*d.z,B=a*d.x+c*d.z,C=a*a+c*c-r*r,k=B*B-A*C;if(A>1e-6&&k>=0){const t=(-B-Math.sqrt(k))/A,y=o.y+d.y*t;if(t>0&&y>=y0&&y<=y1)return t;}const p=sph(o,d,x,y0,z,r),q=sph(o,d,x,y1,z,r);return p>0&&q>0?Math.min(p,q):Math.max(p,q);}
