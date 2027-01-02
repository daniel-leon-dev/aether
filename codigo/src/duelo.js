import {OBUS} from './balistica.js';
import {marcaRecibida} from './marcas.js';
import {replicaEspecial} from './especiales.js';
// 1 contra 1 por wifi. Cada uno mueve a su jugador; el que dispara decide si ha dado y el que recibe lleva su propia vida.
import {THREE,clamp,lerp,angDiff,rand} from './util.js';
import {WEAPONS,stats,makeWeapon,SKINS,OPTICS,PARTS,CHARMS,ESP,fragModel,rocketModel,viroteModel,filoModel} from './weapons.js';
import {CAMOS} from './camos.js';
import {EFECTOS} from './fx.js';
import {Character} from './character.js';
import {S,save,aspecto,ASPECTOS} from './save.js';
import {ARENAS,RONDAS,U} from './duelobot.js';
import {esFiesta} from './fiesta.js';
import {MAPS,ZOM,ARENA,BRM} from './maps.js';
import {TIPOS,mapasPara,porEquipos} from './modos.js';
import {Z} from './zombis.js';
import {sfx} from './audio.js';
import {Co,de} from './coop.js';
import {Mu} from './mutila.js';
import {Ra} from './rachas.js';
import {Ta,TACTICAS,modeloTactica} from './tacticas.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),A3=v=>[+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)],F3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)?V(...a):null,num=(x,d=0)=>Number.isFinite(x)?x:d;
export const PUERTO=8777;
// cuanto se guarda la partida a quien pierde la conexion (lo mismo que en servidor.mjs)
const ESPERA=60000;
// version del juego, la pone compilar.mjs: los dos tienen que llevar la misma
export const VERSION=typeof __VERSION__==='undefined'?'dev':__VERSION__;
// tu juego se abre desde el disco; el del rival, desde la direccion del wifi
export const FUERA=location.protocol.startsWith('http');
export const CAMPOS=MAPS.slice(0,ZOM).map((m,i)=>[i,m]).filter(([,m])=>!m.gente);
// que se puede jugar entre dos, y en que mapas
export const MODOS={zom:'Zombis',...Object.fromEntries(Object.entries(TIPOS).map(([k,v])=>[k,v.n])),duelo:'1 contra 1',uno:'Duelo por rondas',br:'Batalla real'};
export const mapasDe=k=>k==='br'?[[BRM,MAPS[BRM]]]:k==='uno'?ARENAS.map((m,i)=>[ARENA+i,m]):k==='duelo'?CAMPOS:k==='zom'?[[ZOM,MAPS[ZOM]]]:mapasPara(k);
export const net={estado:'off',host:!FUERA,rival:null,dir:'',op:{modo:'zom',meta:5,diff:1,map:ZOM,lim:0,min:5,justo:true,val:false,sep:false,tam:4,km:8,caos:0,rpg:0,gue:0,gt:2},ws:null,ms:0,app:null,
  get sala(){return this.estado==='sala'||this.estado==='juego';},get on(){return this.estado==='juego';},get justo(){return this.sala&&!!this.op.justo&&this.op.modo!=='zom';},get val(){return!!this.op.val&&this.op.modo!=='zom';},get juntos(){return this.op.modo==='zom'||(porEquipos(this.op.modo)||this.op.modo==='br')&&!this.sep;},
  // en los modos por equipos, cada uno en un bando
  get sep(){return!!this.op.sep&&(porEquipos(this.op.modo)||this.op.modo==='br');},
  ctl(o){if(this.ws?.readyState===1)this.ws.send(JSON.stringify(o));},
  // lo que pasa en un mismo instante sale junto en un solo mensaje
  manda(o){if(this.ws?.readyState!==1||!this.rival)return;if(!this.cola){this.cola=[];queueMicrotask(()=>{const c=this.cola;this.cola=null;if(this.ws?.readyState===1)this.ws.send(JSON.stringify(c));});}this.cola.push(o);},
  pausa(){
    if(this.reconectando)return;
    this.reconectando=true;
    this.app.ui().toast('Conexión interrumpida. Reconectando…');
    if(FUERA)this.limite=setTimeout(()=>{
      const w=this.ws;
      this.ws=null;
      w?.close();
      this.ok=false;
      this.motivo='corte';
      this.pierde(true);
    },ESPERA);
  },
  limpiaRed(){
    clearTimeout(this.limite);
    clearTimeout(this.reintento);
    clearTimeout(this.vigia);
    this.reconectando=false;
    this.clave=null;
  },
  vigila(ws){
    clearTimeout(this.vigia);
    // Al cargar un mapa la pagina se congela y los latidos se quedan en cola: el aviso salta aunque la conexion este bien.
    // Antes de cortar se deja un rato para que lleguen; si llega uno, este temporizador se renueva solo.
    this.vigia=setTimeout(()=>{this.vigia=setTimeout(()=>{
      if(this.ws!==ws)return;
      this.ws=null;
      ws.close();
      this.reconecta();
    },4000);},this.reconectando?5000:12000);
  },
  reconecta(){
    this.ok=false;
    this.pausa();
    this.reintento=setTimeout(()=>this.conecta(),750);
  },
  guardaPlaza(clave){
    if(!FUERA)return;
    try{
      if(clave)localStorage.setItem('aether.plaza',clave);
      else if(this.clave===localStorage.getItem('aether.plaza'))localStorage.removeItem('aether.plaza');
    }catch{}
  },
  conecta(){if(this.ws&&this.ws.readyState<2)return;
    let consulta='';
    if(FUERA){
      if(this.clave)consulta='?clave='+this.clave;
      else try{
        const plaza=localStorage.getItem('aether.plaza');
        if(/^[a-f0-9-]{36}$/.test(plaza))consulta='?recarga='+plaza;
      }catch{}
    }
    const ws=this.ws=new WebSocket(FUERA?`ws://${location.host}/rival${consulta}`:`ws://127.0.0.1:${PUERTO}/casa`);
    if(this.clave)this.vigila(ws);
    ws.onopen=()=>{if(this.ws!==ws)return;if(this.clave)return;this.ok=true;if(this.quiere)this.abre();};
    ws.onclose=()=>{if(this.ws!==ws)return;this.ws=null;if(FUERA&&this.clave)return this.reconecta();const v=this.sala;this.ok=false;if(this.motivo!=='lleno')this.motivo=FUERA?'corte':'sinservidor';this.pierde(v);
      // el servidor tarda un momento en arrancar: se insiste un rato
      if(!FUERA&&(this.int=(this.int||0)+1)<40)setTimeout(()=>this.conecta(),1500);};
    ws.onmessage=e=>{if(this.ws!==ws)return;let m;try{m=JSON.parse(e.data);}catch{return;}if(Array.isArray(m)){for(const o of m)if(o&&typeof o==='object')try{this.recibe(o);}catch(x){console.error(x);}}else this.control(m);};},
  abre(){this.quiere=true;this.motivo='';if(this.estado==='off')this.estado='sala';if(!this.ws||this.ws.readyState>1){this.int=0;this.conecta();}else if(this.ws.readyState===1&&!FUERA)this.ctl({s:'abre'});this.pinta();},
  sal(){this.guardaPlaza(null);this.errorCarga="";if(FUERA)this.ctl({s:"salir"});this.limpiaRed();this.quiere=false;this.estado='off';this.rival=null;this.listo=this.elListo=false;if(FUERA){const w=this.ws;this.ws=null;w?.close();}else this.ctl({s:'cierra'});if(this.app.game)this.app.game.net=null;},
  pierde(v){this.guardaPlaza(null);this.limpiaRed();const j=this.estado==='juego',r=this.rival;this.rival=null;if(j){this.estado='sala';this.app.cortado(r?.nom);}else if(v)this.pinta();},
  pinta(){this.app?.ui().cur==='duelo'&&this.app.ui().duelo();},
  control(m){
    if(m.s==='pausa'){
      this.pausa();
      if(FUERA&&this.clave){this.ctl({s:'eco'});this.vigila(this.ws);}
      return;
    }
    if(m.s==='latido'){
      this.ctl({s:'eco'});
      if(!this.reconectando)this.vigila(this.ws);
      return;
    }
    if(m.s==='recarga'){
      if(FUERA)return this.control({...m,s:'entra'});
      this.saluda();
      if(this.on){
        this.elListo=false;this.vuelta=true;// cuando este listo se le cuenta como va la partida
        this.manda({t:'mapa',op:this.op,sm:this.sm});
      }else this.limpiaRed();
      return;
    }
    if(m.s==='reanuda'){
      this.limpiaRed();
      this.ok=true;
      if(FUERA){this.clave=m.clave;this.guardaPlaza(m.clave);this.vigila(this.ws);}
      this.app.ui().toast('Conexión recuperada');
      // El corte pudo llevarse el mapa, el aviso de carga o la orden de empezar.
      if(this.host&&this.on&&!this.elListo)this.manda({t:'mapa',op:this.op,sm:this.sm});
      if(FUERA&&this.on&&this.listo&&this.app.game?.esp)this.manda({t:'listo',sm:this.sm});
      this.arma();
      return;
    }
    if(m.s==='dir'){this.dir=String(m.v);this.motivo='';}if(m.s==='sinred')this.motivo='sinred';if(m.s==='lleno')this.motivo='lleno';
    // un servidor abierto antes de actualizar no da clave ni latidos: vigilarlo cortaria la partida por falta de latidos
    if(m.s==='entra'){if(FUERA&&m.clave){this.clave=m.clave;this.guardaPlaza(m.clave);this.vigila(this.ws);}this.rival={nom:'Rival'};this.motivo='';this.vieja=false;this.saluda();}
    if(m.s==='sale'){this.motivo=FUERA?'cerrada':this.motivo==='vieja'?'vieja':'';if(FUERA){const w=this.ws;this.ws=null;w?.close();}return this.pierde(true);}if(m.s==='lleno'&&FUERA){const w=this.ws;this.ws=null;w?.close();}this.pinta();},
  nombre(){return(S.nom||(this.host?'Anfitrión':'Invitado')).slice(0,14);},
  saluda(){this.manda({t:'hola',v:VERSION,n:this.nombre(),a:aspecto(),op:this.host?this.op:undefined});},
  // Quien se quedo con la pagina abierta de antes de actualizar no conoce los modos nuevos: jugaria a otra cosa.
  // El invitado recarga solo, una vez por version. Al que es tan antiguo que no sabe hacerlo, se le saca y se avisa al anfitrion.
  otraVersion(v){
    if(v===VERSION)return false;
    if(!this.host&&v&&sessionStorage.getItem('version')!==v){
      sessionStorage.setItem('version',v);sessionStorage.setItem('entra','1');
      this.sal();setTimeout(()=>location.reload(),300);return true;
    }
    this.vieja=true;this.motivo=this.host&&!v?'vieja':'distinta';
    if(this.host&&!v)this.ctl({s:'suelta'});
    this.pinta();return true;
  },
  opciones(){this.manda({t:'op',op:this.op});},
  pon(o){if(!o)return;const modo=Object.hasOwn(MODOS,o.modo)?o.modo:'duelo',M=mapasDe(modo);this.op={modo,meta:RONDAS.includes(o.meta)?o.meta:5,diff:clamp(o.diff|0,0,4),map:M.some(([i])=>i===o.map)?o.map:M[0][0],lim:esFiesta(modo)||modo==='uno'?0:clamp(o.lim|0,0,100),min:clamp(o.min|0,1,30)||5,justo:!!o.justo,val:false,sep:!!o.sep,tam:clamp(o.tam|0,1,4)||4,km:o.km===4||o.km===2?o.km:8,caos:o.caos?1:0,rpg:o.rpg?1:0,gue:o.gue===2?2:o.gue?1:0,gt:o.gt===0?0:2};},
  // ---------- partida ----------
  empieza(map){if(!this.host||!this.rival||this.vieja)return;this.op.map=map??this.op.map;const sm=Math.random()*1e6|0;this.manda({t:'mapa',op:this.op,sm});this.carga(sm);},
  async carga(sm){
    if(this.on&&this.sm===sm)return;
    this.errorCarga='';
    this.sm=sm;this.estado='juego';this.listo=this.elListo=false;
    const anterior=this.pendiente;
    if(anterior)await anterior.catch(()=>{});
    if(!this.on||this.sm!==sm)return;
    try{
      this.pendiente=this.app.duelo(this.op.map);
      await this.pendiente;
      if(this.on&&this.sm===sm&&this.rival)this.app.ui().espera();
    }catch(error){
      console.error('Error al cargar la partida',error);
      if(this.on&&this.sm===sm)this.falloCarga(error);
    }finally{this.pendiente=null;}
  },
  falloCarga(error){
    if(!this.on)return;
    if(this.host&&this.reconectando)this.limpiaRed();
    if(error)this.manda({t:'falloCarga',sm:this.sm});
    this.errorCarga=error?'No se pudo cargar la partida. '+String(error.message||error).slice(0,160)
      :'El otro equipo no pudo cargar la partida. Podéis volver a intentarlo.';
    this.app.aSala();
  },
  yoListo(){this.listo=true;this.manda({t:'listo',sm:this.sm});this.arranca();},
  arranca(){if(this.host&&this.listo&&this.elListo){if(this.vuelta){this.vuelta=false;this.alVolver?.();}this.manda({t:'ya',sm:this.sm});this.ya();}},
  ya(){const g=this.app.game;g.esp=false;this.ms=0;this.app.ui().show(null);this.app.despausa();},
  recibe(m){const g=this.app.game,R=g?.net&&g.riv;
    if(m.t==='falloCarga'&&m.sm===this.sm)return this.falloCarga();
    if(m.t==='hola'){if(this.otraVersion(m.v))return;if(this.rival){this.rival.nom=String(m.n||'Rival').slice(0,14);this.rival.asp=ASPECTOS.includes(m.a)?m.a:'robot';const g=window.AETHER?.game;if(g?.riv)g.cuerpo(g.riv,this.rival.asp);}if(!this.host&&m.op)this.pon(m.op);return this.pinta();}
    if(!this.host){if(m.t==='op'){this.pon(m.op);return this.pinta();}if(m.t==='mapa'){this.pon(m.op);return void this.carga(m.sm|0);}if(m.t==='sala'){this.app.aSala();return;}}
    if(m.t==='listo'){
      if(!this.on||m.sm!==this.sm)return;
      if(this.elListo){
        if(this.host&&this.listo)this.manda({t:'ya',sm:this.sm});
        return;
      }
      if(this.host&&this.reconectando)this.limpiaRed();
      this.elListo=true;this.arma();return this.arranca();}
    if(m.t==='p')return this.manda({t:'P',a:m.a});if(m.t==='P'){this.ms=Math.round(lerp(this.ms||performance.now()-m.a,performance.now()-m.a,.3));return;}
    if(m.t==='w'){this.w=m;if(R)viste(R,m);return;}
    if(!R||!this.on)return;
    if(m.t==='marca'){
      if(!g.br&&this.juntos&&m.sm===this.sm){
        g.marcaAliada=marcaRecibida(m.p,true,2200);
        if(g.marcaAliada)sfx.ui(1);
      }
      return;
    }
    if(m.t==='ronda'&&!this.host&&g.uno&&m.n===g.uno.n+1&&Array.isArray(m.sc)){
      g.scores=giro(g,m.sc);return U.ronda(g);
    }
    if(m.t==='clase')return g.recibeClase(m.k,R);
    if(m.t==='especial'){
      replicaEspecial(g,R,m.k,m.id,F3(m.p),F3(m.v),m.h);
      return;
    }
    if(m.t==='ya'){if(!this.host&&g.esp&&m.sm===this.sm)this.ya();}else if(['e','f','g','x','d','m','z','k'].includes(m.t))D[m.t](g,R,m);else if(Object.hasOwn(Co.rx,m.t))Co.rx[m.t](g,R,m);},
  // mi arma, para que el rival la vea
  arma(){const g=this.app.game;if(g?.net&&g.p.id)this.manda({t:'w',id:g.p.id,c:g.cf(g.p.id),ef:S.ef});}
};
// lo que llega de fuera se comprueba contra las tablas del juego
function limpia(id,c){const o={},x=c&&typeof c==='object'?c:{},si=(k,T)=>{if(typeof x[k]==='string'&&Object.hasOwn(T,x[k]))o[k]=x[k];};si('skin',{...SKINS,...CAMOS});si('optic',OPTICS);si('charm',CHARMS);for(const k in PARTS)si(k,PARTS[k]);si('esp',ESP[id]||{});return o;}
function viste(R,m){if(!Object.hasOwn(WEAPONS,m.id))return;const c=limpia(m.id,m.c);R.wid=m.id;R.st=stats(m.id,c,net.val);R.ch.setGun(makeWeapon(m.id,c,true));R.ef=Object.hasOwn(EFECTOS,m.ef)?m.ef:'nada';}
const RET=.045;
// racha del otro jugador: lo que se lee si es tu compañero y si es tu rival
const AVISOS={
  radar:['tiene el radar activo','El rival tiene el radar activo'],
  mortero:['ha pedido un mortero','¡Mortero enemigo! Muévete'],
  blindaje:['tiene blindaje','El rival tiene blindaje'],
  torreta:['ha puesto una torreta','¡Torreta enemiga!'],
  dron:['tiene un dron','¡Dron enemigo!'],
  supernova:['ha lanzado una supernova','¡SUPERNOVA ENEMIGA en 5 segundos!']
};
// Cada ordenador llama 0 a su propio equipo. Si vais en bandos distintos, el invitado da la vuelta a lo que manda el anfitrion
export const giro=(g,s)=>g.gira?[s[1],s[0]]:s.slice(0,2);
export const D={
  rival(g){const R={rem:true,name:net.rival?.nom||'Rival',bi:0,wid:'aether',pos:V(0,-30,0),vel:V(),yaw:0,pitch:0,r:.36,h:1.8,hp:100,max:100,team:-1,st:stats('aether',{},net.val),ch:new Character(net.rival?.asp||'robot'),sn:[],off:Infinity,ret:RET,ef:'nada',dmgBy:new Map(),hist:[],sd:0};R.ch.setGun(makeWeapon('aether',{},true));if(net.w)viste(R,net.w);return R;},
  // los dos nacen en puntas opuestas del mapa, sorteadas con el mismo numero
  nace(g){const a=net.sm%628/100,s=net.host?1:-1,dx=Math.cos(a)*s,dz=Math.sin(a)*s;let b=null,m=-1e9;for(const n of g.w.nodes){if(Math.abs(n.y)>.6)continue;const v=n.x*dx+n.z*dz-Math.abs(n.x*dz-n.z*dx)*.15;if(v>m){m=v;b=n;}}return b;},
  // ---------- enviar ----------
  estado(g,dt){net.ac=(net.ac||0)+dt;net.pt=(net.pt||0)-dt;if(net.pt<0){net.pt=1;net.manda({t:'p',a:performance.now()});}if(net.ac<.0125)return;net.ac=0;const p=g.p,r=x=>+x.toFixed(3);
    net.manda({t:'e',a:r(performance.now()),p:A3(p.pos),v:A3(p.vel),y:r(p.yaw),i:r(p.pitch),f:(p.alive?1:0)|(p.ground?2:0)|(p.crouch?4:0)|(p.sprint?8:0)|(p.prot>0?16:0)|(p.over>0?32:0)|(p.qm>0?64:0)|(p.caido?128:0)|(g.z?.rev>0?256:0)|(g.o&&g.keys.KeyF?512:0)|(p.ads>=.75?1024:0)|(p.melee>0||p.draw>.15||p.toss>0||p.usa||p.slide>0?2048:0)|(p.silencio?4096:0),r:p.reload?r(1-p.reload):0,h:r(p.h),l:Math.ceil(p.hp),m:p.max,...(net.host?{tm:r(g.time)}:{})});},
  disparo(g,o,ds,over,by=g.p){net.manda({t:'f',i:by.ni,o:A3(o),d:ds.map(d=>[+d.x.toFixed(4),+d.y.toFixed(4),+d.z.toFixed(4)]),v:over?1:0});},
  lanza(g,n){n.id=net.nid=(net.nid||0)+1;net.manda({t:'g',obus:n.obus,i:n.by.ni,n:n.id,r:n.k?TACTICAS[n.k].r:n.r||0,p:A3(n.p),v:A3(n.v)});},
  estalla(g,n){net.manda({t:'x',i:(n.by||g.p).ni,n:n.id,r:n.k?TACTICAS[n.k].r:n.r,p:A3(n.p)});},
  dano(g,e,q,by,head,from,s,b){net.manda({t:'d',i:e.ni,u:by.ni,q:+q.toFixed(1),h:head?1:0,o:A3(from),n:s.name,w:s.id,b:b||undefined});},
  muerto(g,e,by,head,from,s,L=[]){net.manda({t:'m',i:e.ni,u:(by||e).ni,h:head?1:0,o:A3(from),n:s.name,w:s.id,b:e.falta||undefined,as:L.length?L.map(x=>x.ni):undefined});},
  racha(k,p){net.manda({t:'k',k,p:p?A3(p):undefined});},
  fin(g){net.manda({t:'z',l:g.ents.map(e=>[e.ni,e.k,e.d,e.hs,e.ob|0,e.as|0,...(g.fi?[e.nivel,e.vidas,e.fueraN,e.infectado]:[])]),fin:g.fi?.fin?.ni??(typeof g.fi?.fin==='string'?g.fi.fin:null),sc:g.scores});},
  // ---------- recibir ----------
  e(g,R,m){const p=F3(m.p),v=F3(m.v);if(!p||!v||!Number.isFinite(m.a))return;const t=performance.now()/1000,a=m.a/1000,d=t-a;R.off=d<R.off?d:lerp(R.off,d,.004);
    const viv=!!(m.f&1);if(viv&&!R.alive&&(g.esp||g.state==='count'||t-(R.tm||0)>.5)){R.alive=true;R.sn.length=0;R.pos.copy(p);R.qm=0;R.ch.root.visible=true;}
    const u=R.sn[R.sn.length-1];if(u&&u.p.distanceTo(p)>4)R.sn.length=0;R.sn.push({a,p,v,y:num(m.y),i:clamp(num(m.i),-1.5,1.5),h:clamp(num(m.h,1.8),1,1.9),f:m.f|0,r:clamp(num(m.r),0,1)});if(R.sn.length>40)R.sn.shift();
    if(R.alive){R.hp=clamp(num(m.l,100),1,200);R.max=clamp(num(m.m,100),1,200);}R.prot=m.f&16?1:0;R.over=m.f&32?1:0;R.caido=!!(m.f&128);R.salva=!!(m.f&256);R.usaF=!!(m.f&512);if(!net.host&&Number.isFinite(m.tm)&&Math.abs(m.tm-g.time)>.15)g.time=m.tm;},
  f(g,R,m){R=de(g,m.i)||R;const o=F3(m.o);if(!o||!Array.isArray(m.d)||!R.alive)return;const s=R.st,mz=g.muzW(R);m.d.slice(0,16).forEach((q,i)=>{const d=F3(q);if(d&&d.lengthSq()>.5)g.shoot(R,o,d.normalize(),s,mz,i<4,!!m.v);});
    if(s.llama)sfx.llama(mz);else if(s.virote&&!s.bengala)sfx.cuerda(mz);else sfx.shot(s.snd,mz,s.sup);if(!s.virote&&!s.llama)g.fx.flash(mz,s.arc,s.sup?.4:1);R.ch.kick=1;if(!s.sup)R.loud=g.t;},
  g(g,R,m){R=de(g,m.i)||R;const p=F3(m.p),v=F3(m.v);if(!p||!v)return;const k=Ta.tipo(m.r),r=m.r===1||m.r===2||m.r===3?m.r:0,o=k?modeloTactica(k):r===3?filoModel():r===1?rocketModel():r===2?viroteModel(R.st?.bengala):fragModel();o.position.copy(p);if(r)o.lookAt(V().copy(p).sub(v));else sfx.click(3600,.6,p);g.w.scene.add(o);const mano=r===3&&R.ch?.gun?g.muzW(R).sub(p):null;if(mano)R.ch.tiro=.74;g.nades.push({m:o,p,v,by:R,mano:mano&&mano.length()<1.5?mano:null,k,t:k?TACTICAS[k].t:r===3?3:m.obus?6:r?5:2.4,r:r||undefined,id:m.n,obus:!!m.obus,s:r===1&&m.obus?OBUS:r?R.st:{dmg:k?0:150,name:k?TACTICAS[k].n:'Granada'}});},
  x(g,R,m){R=de(g,m.i)||R;const i=g.nades.findIndex(n=>n.by===R&&n.id===m.n),p=F3(m.p);if(!p)return;const n=i<0?null:g.nades[i];if(n){if(n.r===3)g.remataFilo(n,p);n.m.removeFromParent();g.nades.splice(i,1);}if(m.r===3||n?.r===3)return;const k=Ta.tipo(m.r);if(k)return void(g.z||Ta.estalla(g,k,p,R));g.explode(p,R,n?n.s:{dmg:150,name:'Granada'},n?.r===2);},
  d(g,R,m){const o=F3(m.o),e=de(g,m.i);if(!o||!e||e.rem||e.aj)return;
    // si quien pega ya no esta (un zombi que ha estallado), sirve uno de pega
    const by=de(g,m.u)||{name:'Zombi',team:1,aj:true,pos:o,k:0,hs:0,gold:0,streak:0},s={name:String(m.n||'').slice(0,40),id:m.w,dmg:0};
    if(e.player&&g.z&&by.jefe&&!(e.prot>0))Z.empuje(e,by,s.name);
    g.miem=[1,2,4,8].includes(m.b)?m.b:0;g.damage(e,clamp(num(m.q),0,e.player?999:1e6),by,!!m.h,o,s,true);},
  m(g,R,m){const o=F3(m.o),e=de(g,m.i),by=de(g,m.u)||e;if(!o||!e?.alive||!(e.rem||e.aj))return;e.tm=performance.now()/1000;if(e.z&&m.b)Mu.corta(g,e,m.b|0);const s=m.w&&Object.hasOwn(WEAPONS,m.w)?m.w:undefined;if(by===g.p){g.ui.hit(!!m.h,true);sfx.hit(!!m.h);}g.kill(e,by,!!m.h,o,{name:String(m.n||'').slice(0,40),id:s,snd:s&&WEAPONS[s].snd,muro:by===g.p&&performance.now()-(e.muro||0)<1500},Array.isArray(m.as)?g.ents.filter(x=>x!==e&&x!==by&&m.as.includes(x.ni)):[]);},
  k(g,R,m){
    if(!Object.hasOwn(AVISOS,m.k))return;
    const [yo,el]=AVISOS[m.k];
    sfx.beep(false);
    g.ui.toast(net.juntos?R.name+' '+yo:el);
    Ra.ajena(g,R,m.k,F3(m.p));
  },
  z(g,R,m){if(net.host||g.state==='end'||!Array.isArray(m.l))return;for(const q of m.l){const e=Array.isArray(q)&&de(g,q[0]);if(e){e.k=q[1]|0;e.d=q[2]|0;e.hs=q[3]|0;e.ob=q[4]|0;e.as=q[5]|0;if(g.fi)Object.assign(e,{nivel:q[6]|0,vidas:q[7]|0,fueraN:q[8]|0,fuera:!!q[8],infectado:!!q[9]});}}if(g.fi)g.fi.fin=de(g,m.fin)||m.fin;if(Array.isArray(m.sc))g.scores=giro(g,m.sc.map(x=>x|0));g.finish();},
  // ---------- mover al rival en pantalla: se le pinta unas centesimas atras para que vaya suave ----------
  mueve(g,e,dt){if(!e.alive){e.ch.update(dt,{pos:e.pos,yaw:e.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df||1});return;}
    const L=e.sn;if(!L.length)return;const u=L[L.length-1],now=performance.now()/1000-e.off;if(now-e.ret>u.a)e.ret=Math.min(.14,e.ret+dt*.35);else e.ret=Math.max(RET,e.ret-dt*.004);const t=now-e.ret;let i=L.length-1;while(i>0&&L[i].a>t)i--;const a=L[i],b=L[i+1];
    if(b){const k=clamp((t-a.a)/Math.max(.001,b.a-a.a),0,1);e.pos.lerpVectors(a.p,b.p,k);e.vel.lerpVectors(a.v,b.v,k);e.yaw=a.y+angDiff(b.y,a.y)*k;e.pitch=lerp(a.i,b.i,k);e.h=lerp(a.h,b.h,k);}else{const k=clamp(t-a.a,0,.1);e.pos.copy(a.p).addScaledVector(a.v,k);if(a.f&2)e.pos.y=a.p.y;e.vel.copy(a.v);e.yaw=a.y;e.pitch=a.i;e.h=a.h;}
    e.silencio=!!(a.f&4096);e.ads=a.f&1024?1:0;e.melee=a.f&2048?1:0;e.sprint=!!(a.f&8);e.ground=!!(a.f&2);e.crouch=!!(a.f&4);e.gy=e.ground?e.pos.y:e.pos.y+.1-Math.min(12,g.w.ray(e.pos.x,e.pos.y+.1,e.pos.z,0,-1,0,12));
    if(a.f&64)g.fx.spark.add(e.pos.x+rand(-.25,.25),e.pos.y+rand(.2,1.5),e.pos.z+rand(-.25,.25),0,rand(1,2.4),0,2.4,.9,.15,.8,rand(.12,.26),rand(.2,.4),0,-.3);
    const hs=Math.hypot(e.vel.x,e.vel.z);if(e.ground&&hs>1){e.sd+=hs*dt;if(e.sd>2.2){e.sd=0;if(!e.silencio&&!e.crouch&&(!g.val||hs>4)&&g.cam.position.distanceTo(e.pos)<20)sfx.step(e.pos,.6,g.def.snow);}}
    e.ch.update(dt,{pos:e.caido?e.pos.clone().setY(e.pos.y-.32):e.pos,yaw:e.yaw,pitch:e.pitch,vel:e.vel,ground:e.ground,crouch:e.crouch,reload:a.r,sprint:e.sprint,guardia:!!e.ads});}
};
const CERO=V();
export const eq1=()=>S.eq1||(S.eq1=[...S.eq]);
// que armas llevas y cuales puedes equipar segun donde estes
// en el campo de tiro tambien se prestan todas
const enCampo=()=>!!(net.app?.running&&net.app.game?.campo);
export const EQ=()=>net.justo||enCampo()?eq1():S.eq;
export const tengo=id=>S.w.includes(id)||net.justo||enCampo();
