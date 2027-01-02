import {marcaMira} from './marcas.js';
import {iniciarAyuda,enReanimacion,desangrar} from './reanimacion.js';
import {saquear,municionAutomatica} from './saqueo.js';
import {avionModelo} from './avion-br.js';
// Batalla real: 100 jugadores en Isla Ceniza. Avion, caida, botin, zona, derribos y el ultimo equipo en pie.
// La partida normal (game.js) llama aqui en los puntos clave; los bots de este modo van en brbots.js,
// la zona y los suministros en zona.js, la pantalla en brhud.js y lo de jugar entre dos en brred.js.
import {THREE,clamp,lerp,damp,rand,pick,rng,angDiff} from './util.js';
import {WEAPONS,stats,makeWeapon} from './weapons.js';
import {Character} from './character.js';
import {sfx,listener,bucle} from './audio.js';
import {S,save} from './save.js';
import {gana as ganaPase,PASE,cuenta as retoPase} from './pase.js';
import {Ra} from './rachas.js';
import {Ta} from './tacticas.js';
import {O} from './objetivos.js';
import {F} from './fiesta.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {AGUA} from './isla.js';
import {Vehiculo,TIPOS_V} from './vehiculos.js';
import {Suelo,siembra,invNuevo,OBJ,MUN,CALIBRE,ACC,PROT,MOCHILA,NIVEL,admite,caben,mete,saca,hay,pesoDe,peso,capacidad,armaNueva,esPistola,nombreObjeto,textoObjeto,accNombre,suministro,modeloObjeto,cajaFuerte,esPremio,RAROS} from './botin.js';
import {Zona,cajaSuministro} from './zona.js';
import {Bots} from './brbots.js';
import {BRH} from './brhud.js';
import {Red} from './brred.js';
import {ruido,OIDO} from './brritmo.js';
import {TORRE,sitiosTorres,torreModelo,cajasTorre,pintaTorre,rayo,pasaRayo,junto,activa,apagadas} from './brtorres.js';
import {Puertas,atraviesa} from './aberturas.js';
import {FUERTE,sitiosFuertes,fuerteModelo,cajaChoque as choqueFuerte,pintaFuerte,junto as juntoFuerte,delante} from './brfuertes.js';
import {TIRO,generaTirolinas,cercaDe,punto,velocidad,modelos as modelosTiro} from './brtirolinas.js';
import {generaCoberturas,cajaChoque as choqueCob,coberturaModelo,golpea,astillas} from './brcoberturas.js';
import {RARO,lanzaMuelle,vuelaMuelle,estallaMuelle,escudoModelo,pintaEscudo,minaModelo,pintaMina,pisaMina,generaSaltos,saltoModelo,cajaSalto,encima,bota,pintaSalto} from './brraros.js';
import {Eventos,juntoPuerta} from './breventos.js';
import {lejania,quitaLejania} from './brlejos.js';
import {prepara,caos,pulsa,junto as juntoBoton} from './brcaos.js';
import {Locuras,LOCO} from './brlocuras.js';
import {Tanques,TANQUE} from './brtanque.js';
import {Blindado} from './brblindado.js';
import {Excavadoras} from './brexcavadora.js';
import {Tren} from './brtren.js';
import {mueveRestos,casco,propaga,onda} from './brdanos.js';
import {destinos,pasoDestinos,usaDestino,quitaDestinos,abreBanco} from './brdestinos.js';
import {reparto} from './brespeciales.js';
import {Zombis} from './brzombis.js';
import {Canones} from './brcanon.js';
import {Faro} from './brfaro.js';
import {Ovni} from './brovni.js';
import {Estampida} from './brestampida.js';
import {Volcan} from './brvolcan.js';
import {Guerra,GUERRA} from './guerra.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),OR=V(),v0=V(),v1=V(),v2=V(),UP=V(0,1,0),CERO=V();
export const TOTAL=100,RAPIDA=40;// en la isla de 2 × 2 km (partida rápida) van 40
// tiempos de curas, reanimar y aguantar en el suelo
export const REANIMA=10,DESANGRA=30;
const ALT={8:620,4:430,2:330},VEL_AVION=78;

// nombres de los bots: silabas sorteadas con la semilla de la partida
const SIL=['Ka','Ro','Ve','Ma','Da','Ox','Bra','Nyx','Tor','Hie','Lin','Za','Cor','Ga','Sa','Ony','Ri','Va','Lu','Ter','Ki','Mo','Zu','Fe','Al','Ny','Ju','Pe','So','Ta'];
const FIN=['ra','no','lio','ta','mir','vo','ss','ka','nte','ro','x','th','ne','sa','di','ko'];
function nombres(n,r){const s=new Set();while(s.size<n){let x=SIL[r()*SIL.length|0]+FIN[r()*FIN.length|0];if(r()<.35)x+=(r()*99|0);if(r()<.15)x=x.toUpperCase();s.add(x);}return[...s];}

// ---------- modelos: avion y paracaidas ----------
import {paracaidas} from './paracaidas.js';
import {cajaModelo} from './cajas-br.js';

export const BR={
  red:()=>Red,// para las pruebas de volver a la partida
  // ---------- empezar ----------
  start(g){
    // modo Guerra (guerra.js): dos bandos de 20 en la isla, sin avion ni zona
    const gue=g.net?!!net.op.gue:!!S.set.brGue,op=g.net?net.op:{tam:S.set.brTam||4,km:gue?S.set.grKm||2:S.set.brKm||8},km=op.km===4||op.km===2?op.km:8,fr=gue&&(g.net?net.op.gue:S.set.brGue)===2,tam=gue?(fr?GUERRA.fr.tam:GUERRA.tam):clamp(op.tam|0||4,1,4),TOT=gue?(fr?GUERRA.fr.tam:GUERRA.tam)*2:km===2?RAPIDA:TOTAL,sem=g.net?net.sm:Math.random()*1e6|0,r=dado(sem+7);
    const w=g.w,G=w.gen,br=g.br={km,tam,sem,G,t:0,fin:false,fuera:false,vivosEq:0,puesto:0,muertos:0,cajas:[],marca:null,dist:{pie:0,veh:0},dano:0,cura:0,ultimoPos:null,
      suelo:new Suelo(w.scene),veh:[],equipos:[],avion:null,flota:[],aviso:[],r};
    // la camara ve lejos y la niebla deja ver el horizonte
    g.cam.far=6000;g.cam.updateProjectionMatrix();
    // modo Todos con RPG: cada arma del suelo es un lanzacohetes y cada caja de balas, cohetes
    br.rpg=(g.net?net.op.rpg:S.set.brRpg)?1:0;const aRpg=o=>!br.rpg?o:o.k==='arma'?{...o,a:armaNueva('rpg',1)}:o.k==='mun'?{...o,m:'cohete',n:2}:o;
    for(const o of siembra(w.botinSitios,G.seed))br.suelo.pon(aRpg(o));br.semilla=new Set(br.suelo.todos.keys());// lo del principio: para contar a quien vuelve que falta y que sobra
    G.vehiculos.forEach((v,i)=>br.veh.push(new Vehiculo(g,v.t,v.x,v.z,v.yaw,i+1)));this.helis(g);Tanques.pon(g,Vehiculo);Excavadoras.pon(g,Vehiculo);Blindado.start(g);
    br.gue=null;br.fr=fr;if(gue)Guerra.prepara(g,Vehiculo,km>2&&(g.net?net.op.gt:S.set.grTam??2)===2);
    // jugadores: tu, tu hermano (si jugais por wifi) y bots hasta 100, por escuadras
    const nEq=Math.ceil(TOT/tam),N=nombres(TOT,r),p=g.p;g.ents=[p];
    p.ni=!g.net||net.host?1:2;if(g.riv){g.riv.ni=3-p.ni;g.ents.push(g.riv);}
    const humanos=[{e:net.host||!g.net?p:g.riv,eq:0},...(g.net?[{e:net.host?g.riv:p,eq:net.sep?1:0}]:[])];
    for(const h of humanos){h.e.team=h.eq;}
    const plazas=Array.from({length:nEq},(_,i)=>tam-humanos.filter(h=>h.eq===i).length);let bi=0;
    for(let q=0;q<nEq;q++)for(let k=0;k<plazas[q]&&g.ents.length<TOT;k++){const e=Bots.crea(g,bi,N[bi],q);bi++;g.ents.push(e);}
    for(let q=0;q<nEq;q++)br.equipos.push({id:q,m:g.ents.filter(e=>e.team===q),fuera:false,puesto:0});
    br.vivosEq=br.equipos.filter(q=>q.m.length).length;
    // tu y los tuyos
    for(const e of g.ents)e.inv=null;
    for(const e of g.ents){Object.assign(e,{k:0,d:0,s:0,hs:0,as:0,ob:0,kg:0,kh:0,gold:0,streak:0,multi:0,lastK:-9,dmg:0,inv:e.inv||invNuevo(),cae:0,caeN:0,fase:'avion',fuera:false,veh:null,asi:-1,resp:Infinity,alive:true,hp:100,max:100,lastHit:-9,dmgBy:new Map(),prot:0,qm:0});}
    g.val=false;g.brDif=g.net?net.op.diff|0:S.set.brDif??1;p.inv=invNuevo();g.spawn(p,true);p.fase='avion';p.slot=2;p.hp=p.max=100;p.caido=0;p.brVel=1;p.principal=0;p.secundaria=1;p.especial=p.especial2=null;p.nades=0;p.tac={humo:0,ciega:0};p.cohetes=0;p.rol='libre';p.paraca=null;p.alive=true;p.pos.set(0,500,0);p.vel.set(0,0,0);p.dt=0;
    if(g.riv)Object.assign(g.riv,{inv:invNuevo(),fase:'avion'});
    // y todos saltan con uno y cuatro cohetes
    if(br.rpg)for(const e of g.ents){if(e.rem)continue;e.inv.armas[0]=armaNueva('rpg',1);mete(e.inv,'cohete',4);if(e.brb)e.rpg=true;}
    this.avion(g);
    // muestras ocultas de lo que aparece mas tarde (paracaidas, cajas de botin y de suministro) para que sus shaders
    // se preparen en la carga y no congelen la imagen la primera vez que salen
    if(!g.w.scene.getObjectByName('muestrasBR')){const m=new THREE.Group();m.name='muestrasBR';m.add(paracaidas('#c0392b'),cajaModelo(),cajaSuministro());m.position.set(0,-500,0);m.visible=false;g.w.scene.add(m);}
    g.brCaja=(c,L)=>this.dejaCaja(g,c,L,'Suministro','#b8432e',3e6+(c.id%1e5)*32);
    // cajas de los eventos (el búnker): el mismo id en los dos ordenadores, sin avisar
    g.brCajaFija=(pos,L,n,base,fuerte)=>{const c=this.dejaCaja(g,pos,L,n,'#4b5a3a',base);if(fuerte)c.fuerte=1;return c;};g.brVisteBot=e=>Bots.viste(e);
    g.reanimaHospital=e=>this.levanta(g,e,g.p);destinos(g);Bots.start(g);
    // lo que la partida normal pone en marcha, sin rachas ni objetivos
    Ra.start(g);Ta.start(g);O.start(g);F.start(g);
    g.blob();for(const e of g.ents)if(e.brb&&e.ch)e.ch.enemigo(g.enemies(p,e));
    g.equip(true);g.setThird(false);g.ui.newMatch(g);BRH.start(g);if(g.net)Red.start(g);
    // la luz del sol: su sombra sigue al jugador
    w.scene.traverse(o=>{if(o.isDirectionalLight&&o.castShadow)br.sol=o;});if(br.sol){const c=br.sol.shadow.camera;c.left=c.bottom=-95;c.right=c.top=95;c.near=1;c.far=600;c.updateProjectionMatrix();}
    br.redTunel=G.edificios.filter(e=>e.boca);
    br.zona=new Zona(g);sfx.beep(true);br.ruidos=[];this.torres(g);this.extras(g);Eventos.start(g);Zombis.registra(g);Locuras.start(g);Canones.start(g);Faro.start(g);Tren.start(g);prepara(g,g.net?net.op.caos:S.set.brCaos);
    Puertas.limpia();if(g.net){Puertas.avisa=d=>Red.puerta(g,d);Puertas.avisaRotura=d=>Red.puertaRota(g,d);}
    g.BR=this;g.BRH=BRH;this.Eventos=Eventos;if(br.gue)Guerra.empieza(g);
  },
  // ruta del avion: una linea que cruza la isla
  avion(g){const br=g.br,S2=br.G.S,r=br.r,a=r()*Math.PI*2,off=(r()-.5)*S2*.5,dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx,L=S2*.62;
    const A=V(-dx*L+px*off,ALT[br.km],-dz*L+pz*off),B=V(dx*L+px*off,ALT[br.km],dz*L+pz*off);const m=avionModelo();m.position.copy(A);m.lookAt(B);g.w.scene.add(m);
    g.p.yaw=Math.atan2(-dx,-dz)+2.45;g.p.pitch=-.22;
    br.avion={A,B,dir:V().subVectors(B,A).normalize(),dur:A.distanceTo(B)/VEL_AVION,t:0,m,pos:A.clone(),son:null};},
  // tiempo de vuelo en el que el avion pasa mas cerca de un punto
  cuandoPasa(g,x,z){const a=g.br.avion;const t=clamp(((x-a.A.x)*a.dir.x+(z-a.A.z)*a.dir.z)/VEL_AVION,0,a.dur);return t;},
  sobreMapa(g,p){const h=g.br.G.half;return Math.abs(p.x)<h-40&&Math.abs(p.z)<h-40;},
  // ---------- cada fotograma ----------
  update(g,dt){const br=g.br;if(!br)return;const p=g.p,live=g.state==='play';
    if(live){
      br.t+=dt;mueveRestos(g,dt);propaga(g);pasoDestinos(g,dt);caos(g);lejania(g,dt);reparto(g);
      br.entrada=juntoPuerta(br.bunker,p);br.mando=Eventos.mandoCerca(g,p);br.acceso=null;
      if(p.alive&&!p.cae&&!p.veh&&!p.fase&&!p.tiro&&!br.libre&&br.redTunel.length>1){
        const i=br.redTunel.findIndex(({boca:[x,y,z]})=>Math.hypot(p.pos.x-x,p.pos.y-y,p.pos.z-z)<2);
        if(i>=0){
          const destino=br.redTunel[(i+1)%br.redTunel.length];
          br.acceso=destino.local+' · '+br.G.pueblos[destino.pueblo].n;
          if(g.keys.KeyF&&p.lastHit<g.t-.5){
            br.viaje=(br.viaje||0)+dt;
            if(br.viaje>=4){
              p.pos.set(...destino.boca);p.vel.set(0,0,0);br.viaje=0;
              g.keys.KeyF=false;sfx.charge();g.ui.toast('Salida · '+br.acceso);
            }
          }else br.viaje=0;
        }
      }
      if(!br.acceso)br.viaje=0;
    }
    // avion
    const a=br.avion;if(a&&a.m){if(live)a.t+=dt;a.pos.lerpVectors(a.A,a.B,clamp(a.t/a.dur,0,1));a.m.position.copy(a.pos);for(const h of a.m.userData.helices)h.rotation.z+=dt*40;
      const dentro=g.ents.some(e=>e.fase==='avion'&&(e.player||e.rem));if(!a.son)a.son=bucle('avion');a.son.set(.5,dentro?.9:1,dentro?null:a.pos);
      if(a.t>=a.dur){for(const e of g.ents)if(e.fase==='avion'&&!e.rem&&!e.aj)this.salta(g,e);if(a.t>a.dur+25){a.m.removeFromParent();a.son?.stop();a.m=null;}}}
    if(live&&br.zona&&!br.gue)br.zona.update(dt);if(br.gue)Guerra.paso(g,dt,live);
    // los vehiculos lejanos no se dibujan (eran miles de piezas por toda la isla); el que lleva alguien se ve siempre
    {const c=g.cam.position;for(const v of br.veh){if(!v.m)continue;const dx=v.pos.x-c.x,dz=v.pos.z-c.z,dy=v.pos.y-c.y;if(v.T.aire)v.vistaPiloto(p.veh===v&&p.asi===0&&p.alive&&!br.exterior);v.m.visible=!!v.conductor||dx*dx+dz*dz+dy*dy<320*320;}}
    for(const v of br.veh){v.aviso(g,dt);v.sombra(g,dt);if(v.remoto>g.t||v.red&&(v.conductor?.rem||v.conductor?.aj)){v.avanzaRemoto(g,dt);v.animaRuedas(dt);continue;}if(live&&!v.roto&&!v.T.aire&&!v.T.agua&&Math.abs(v.v)>4)Excavadoras.vallas(g,v);// antes de moverlo, para que no choque con la valla que rompe
      if(v.conductor||v.frenando||Math.abs(v.v)>.05||v.vy||v.ard>0||v.T.aire&&v.rpm>.01)v.update(g,dt);if(v.roto&&!v.avisado){v.avisado=1;if(g.net)Red.explota(g,v);}}
    if(live){this.fuegos(g,dt);Bots.paso(g,dt);this.oyeTiros(g);}Bots.ajusta(g);this.pasoTorres(g,dt,live);this.pasoFuertes(g,dt,live);this.pasoCob(g,dt);this.raros(g,dt,live);Eventos.paso(g,dt,live);Blindado.paso(g,dt,live,this,Vehiculo);Locuras.paso(g,dt,live);Tanques.paso(g,dt);Excavadoras.paso(g,dt);Tren.paso(g,dt,live);Faro.paso(g,dt,live,this);Ovni.paso(g,dt,live,this);Estampida.paso(g,dt,live);Volcan.paso(g,dt,live);
    // Antes del desangrado para proteger incluso el último instante de vida.
    const objetivo=live&&p.alive&&!p.cae&&!p.veh&&!p.fase&&!br.libre&&g.keys.KeyF?this.compaCaido(g,p):null;
    iniciarAyuda(br,p,objetivo,dt);
    if(objetivo&&br.reanima>=REANIMA){
      this.levanta(g,objetivo,p);
      iniciarAyuda(br,p,null,0);
    }
    // curas, impulso, caidas, derribados
    for(const e of g.ents){if(!e.alive)continue;this.estado(g,e,dt,live);}
    if(p.alive&&live)this.jugador(g,dt);
    br.suelo.pinta(g.cam.position,dt);this.cajas(g,dt);
    // puertas que se mueven y cristales que se rompen al pasar (solo cerca de la cámara)
    Puertas.update(dt);if(live)for(const e of g.ents)if(e.alive&&!e.fase&&!e.veh&&(e===p||e.pos.distanceToSquared(g.cam.position)<6400))atraviesa(g,e);
    // el mundo: terreno cercano, edificios que se montan al acercarse y la sombra del sol
    // en el avion no se montan los edificios de cerca (desde ahi arriba basta con las siluetas): montar una zona para el juego un momento
    g.w.lento=br.t<1||p.fase==='avion';g.w.actualiza(g.cam.position,g.cam);this.sol(g,dt);
    if(g.net)Red.update(g,dt);
    BRH.update(g,dt);},
  // ---------- ruidos: los disparos sin silenciador se oyen de lejos y atraen a los bots (brritmo.js) ----------
  oyeTiros(g){const br=g.br;for(const e of g.ents){if(!e.alive||e.fase||e.st?.sup)continue;const l=e.loud??-9;if(g.t-l<.4&&l>(e.ruidoT??-9)){e.ruidoT=l+1.5;ruido(br.ruidos,e.pos.x,e.pos.z,g.t,e.brb&&e.lejos?OIDO.pelea:OIDO.tiro,e.team);}}},
  // ---------- torres de radio: la segunda oportunidad (brtorres.js) ----------
  torres(g){const br=g.br,r=dado(br.sem+31);br.rayos=[];br.torreT=0;br.torreQ=null;
    br.torres=sitiosTorres(br.G,r,(br.km===2?2:br.km===4?5:8),(br.km===2?600:br.km===4?900:1500)).map(t=>{t.m=torreModelo(t);g.w.scene.add(t.m);t.cajas=cajasTorre(t);for(const b of t.cajas)g.w.pon(b);return t;});},
  torreCerca(g,e){for(const t of g.br.torres||[])if(junto(t,e.pos))return t;return null;},
  pasoTorres(g,dt,live){const br=g.br,p=g.p,z=br.zona;
    if(apagadas(z)&&!br.torresOff){br.torresOff=true;if(br.torres.some(t=>!t.usada)||p.regreso)g.ui.toast(p.regreso?'Las torres de radio se han apagado · pierdes el regreso':'Las torres de radio se han apagado');p.regreso=false;}
    for(const t of br.torres)pintaTorre(t,activa(t,z),g.t);
    for(let i=br.rayos.length;i--;)if(!pasaRayo(br.rayos[i],br.rayos[i].torre,dt))br.rayos.splice(i,1);
    // activar: mantener F junto a la consola
    const t=live&&p.alive&&!p.cae&&!p.veh&&!p.fase&&!br.libre&&g.keys.KeyF?this.torreCerca(g,p):null;
    if(t&&activa(t,z)){if(br.torreQ!==t){if(br.torreQ)br.torreQ.cargando=false;br.torreQ=t;br.torreT=0;br.torrePit=0;}br.torreT+=dt;t.cargando=true;p.cura=null;
      if((br.torrePit-=dt)<=0){br.torrePit=.5;sfx.beep(br.torreT>TORRE.activar*.66);}
      if(br.torreT>=TORRE.activar){br.torreQ=null;br.torreT=0;this.activaTorre(g,t,p);}}
    else if(br.torreQ){br.torreQ.cargando=false;br.torreQ=null;br.torreT=0;}
    // quien tenia un regreso guardado vuelve cerca del centro de la zona
    for(const e of g.ents){if(!e.vuelve)continue;if(e.alive){e.vuelve=0;continue;}if(!live||br.t<e.vuelve)continue;
      // el otro jugador vuelve en su ordenador; si no llega a volver, deja de contar
      if(br.gue&&(e.player||e.brb&&!e.aj)){Guerra.reaparece(g,e);continue;}
      if(e.player||e.brb&&!e.aj){const m=z.meta(),a=Math.random()*6.283,d=Math.sqrt(Math.random())*m.r*.5;this.regresa(g,e,m.x+Math.cos(a)*d,m.z+Math.sin(a)*d);}else{e.vuelve=0;this.recuenta(g);}}},
  // la torre lanza el rayo: vuelven los caidos de la escuadra; si no hay, quien la activa se guarda un regreso
  activaTorre(g,t,quien,remoto){const br=g.br,p=g.p;if(t.usada)return;t.usada=true;t.cargando=false;
    const R=rayo(g.w.scene,t);R.torre=t;br.rayos.push(R);v0.set(t.x,t.y+30,t.z);sfx.boom(v0);sfx.arc(v0);
    ruido(br.ruidos,t.x,t.z,g.t,OIDO.torre,quien?.team??-1);
    const team=quien?.team;let vuelven=0;
    for(const e of br.equipos[team]?.m||[]){if(e.alive)continue;vuelven++;if(e.player||e.brb&&!e.aj){const a=Math.random()*6.283;this.regresa(g,e,t.x+Math.cos(a)*rand(8,22),t.z+Math.sin(a)*rand(8,22));}}
    if(quien===p){if(vuelven)g.ui.toast(vuelven>1?'¡Señal enviada! Tu escuadra vuelve en paracaídas':'¡Señal enviada! Tu compañero vuelve en paracaídas');else{p.regreso=true;g.ui.toast('Regreso listo · si te eliminan, vuelves en paracaídas');}sfx.charge();}
    else if(team===p.team&&p.alive)g.ui.toast(quien.name+' ha activado una torre de radio');
    else if(team!==p.team&&Math.hypot(t.x-p.pos.x,t.z-p.pos.z)<1800)g.ui.toast('Alguien ha activado una torre de radio');
    if(g.net&&!remoto)Red.torre(g,t.i,quien);},
  // ---------- cajas fuertes, tirolinas y coberturas que se rompen (brfuertes.js, brtirolinas.js, brcoberturas.js) ----------
  // el orden importa: cada cosa busca sitio libre teniendo en cuenta lo anterior, igual en los dos ordenadores
  extras(g){const br=g.br,w=g.w,G=br.G;
    br.fuertes=sitiosFuertes(w,G,dado(br.sem+41),(br.km===2?3:br.km===4?7:14),(br.km===2?180:br.km===4?260:420)).map(f=>{f.m=fuerteModelo(f);w.scene.add(f.m);f.caja=choqueFuerte(f);w.pon(f.caja);return f;});br.fuerteQ=null;br.fuerteT=0;
    br.tiros=generaTirolinas(w,G,dado(br.sem+47),br.km);const M=modelosTiro(br.tiros);br.tiroM=M.grupo;w.scene.add(M.grupo);br.tiroC=M.choques;for(const b of M.choques)w.pon(b);
    br.cobs=generaCoberturas(w,G,dado(br.sem+53)).map(c=>{c.m=coberturaModelo(c);c.m.visible=false;w.scene.add(c.m);c.caja=choqueCob(c);c.caja.cob=c;w.pon(c.caja);return c;});br.cobT=0;
    br.saltos=generaSaltos(w,G,dado(br.sem+59)).map(s=>{s.m=saltoModelo(s);w.scene.add(s.m);s.caja=cajaSalto(s);w.pon(s.caja);return s;});br.muelles=[];br.minas=[];},
  // helicópteros: en las bases militares y algún pueblo, en un claro llano (igual en los dos ordenadores)
  helis(g){const br=g.br,w=g.w,G=br.G,r=dado(br.sem+61),n=(br.km===2?1:br.km===4?2:3),L=[...G.pueblos].sort((a,b)=>(b.mil?1:0)-(a.mil?1:0));let hechos=0;
    for(const p of L){if(hechos>=n)break;if(!p.mil&&r()<.5)continue;
      for(let k=0;k<50;k++){const a=r()*6.283,d=p.R*(.2+r()*.7),x=p.x+Math.cos(a)*d,z=p.z+Math.sin(a)*d,y=w.h(x,z);
        if(y<AGUA+1||Math.abs(w.suelo(x,y+14,z)-y)>.1||!w.free(x,y+.1,z,6.5,4))continue;
        if([[5,5],[-5,5],[5,-5],[-5,-5],[0,6],[0,-6]].some(([u,v])=>Math.abs(w.h(x+u,z+v)-y)>.5)||br.veh.some(v=>Math.hypot(v.pos.x-x,v.pos.z-z)<12))continue;
        br.veh.push(new Vehiculo(g,'heli',x,z,r()*6.283,br.veh.length+1));hechos++;break;}}},
  // ---------- objetos raros y trampolines (brraros.js) ----------
  raros(g,dt,live){const br=g.br,p=g.p;
    for(let i=br.muelles.length;i--;){const n=br.muelles[i],q=vuelaMuelle(g,n,dt);if(q){br.muelles.splice(i,1);estallaMuelle(g,q);if(g.net&&n.mio)Red.muelle(g,q);}}
    for(const s of br.saltos)if(s.bote!=null&&g.t-s.bote<.5)pintaSalto(s,g.t);
    for(let i=br.cobs.length;i--;){const c=br.cobs[i];if(c.tipo!=='escudo')continue;if(c.rota){br.cobs.splice(i,1);continue;}pintaEscudo(c,g.t);if(br.t>c.fin)this.rompeCob(g,c,true);}
    for(let i=br.minas.length;i--;){const m=br.minas[i];pintaMina(m,g.t);if(m.mia&&live&&g.t>m.arma&&pisaMina(g,m))this.estallaMina(g,m);}
    // trampolines: cada ordenador hace botar a los suyos
    if(live&&br.saltos.length)for(const e of g.ents){if(!e.alive||e.fase||e.veh||e.rem||e.aj||!e.ground||e.vel.y>1)continue;for(const s of br.saltos)if(Math.abs(e.pos.x-s.x)<2&&Math.abs(e.pos.z-s.z)<2&&encima(s,e)){bota(s,e,g.t);if(e===p&&!br.saltoAviso){br.saltoAviso=1;g.ui.toast('¡Trampolín! Al caer no te haces daño');}break;}}},
  // Z (o Usar en la mochila): lanzar, plantar o dejar el objeto raro
  usaRaro(g,k){const p=g.p,br=g.br;if(!k||!hay(p.inv,k)){g.ui.toast('No llevas objetos raros · salen en el avión de carga y en el búnker');return;}
    if(p.fase||p.veh||p.cae||p.tiro||p.cura)return;
    if(k==='muelle'){if(p.thr>g.t)return;p.thr=g.t+.7;saca(p.inv,k,1);const n=lanzaMuelle(g,p,g.dirFrom(p.yaw,p.pitch+.12,0,V()));n.mio=true;br.muelles.push(n);p.toss=1;sfx.whiz(null);}
    else if(k==='escudo'){const f=v0.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw)),x=p.pos.x+f.x*2.2,z=p.pos.z+f.z*2.2,y=g.w.suelo(x,p.pos.y+1.5,z);if(Math.abs(y-p.pos.y)>1.5){g.ui.toast('Ahí no cabe el escudo');return;}
      saca(p.inv,k,1);const c=this.ponEscudo(g,'e'+Red.id(g),x,y,z,Math.abs(f.x)>Math.abs(f.z)?1:0);if(g.net)Red.escudo(g,c);g.ui.toast('Escudo desplegado · aguanta 25 s');}
    else if(k==='arbusto'){saca(p.inv,k,1);Locuras.ponArbusto(g,p,LOCO.arbusto.dura);}
    else if(k==='mina'){saca(p.inv,k,1);const m=this.ponMina(g,Red.id(g),p.pos.x,g.w.suelo(p.pos.x,p.pos.y+.5,p.pos.z),p.pos.z,p.team,p);m.mia=true;if(g.net)Red.mina(g,m);g.ui.toast('Mina puesta · se arma en 1,5 s');sfx.click(600,.8);}
    this.sincroniza(g);},
  ponEscudo(g,i,x,y,z,giro){const br=g.br,c={i,tipo:'escudo',x,y,z,giro,hp:RARO.escudo.hp,rota:false,fin:br.t+RARO.escudo.dura};c.m=escudoModelo(c);g.w.scene.add(c.m);c.caja=choqueCob(c);c.caja.cob=c;g.w.pon(c.caja);br.cobs.push(c);v0.set(x,y+1,z);sfx.click(1400,.8,v0);return c;},
  ponMina(g,i,x,y,z,team,by){const m={i,x,y,z,team,by,arma:g.t+RARO.mina.arma};m.m=minaModelo(m);g.w.scene.add(m.m);g.br.minas.push(m);return m;},
  // estalla: quien la puso hace el daño; al otro le llega solo la explosión
  estallaMina(g,m,remoto){const br=g.br,i=br.minas.indexOf(m);if(i<0)return;br.minas.splice(i,1);m.m.removeFromParent();const q=V(m.x,m.y+.2,m.z);
    if(remoto){g.fx.boom(q,false,null);sfx.boom(q);}else{g.explode(q,m.by||g.p,{name:'Mina',dmg:RARO.mina.dmg,rad:RARO.mina.rad});if(g.net)Red.minaBoom(g,m.i);}},
  fuerteCerca(g,e){for(const f of g.br.fuertes||[])if(juntoFuerte(f,e.pos))return f;return null;},
  // forzar la caja: mantener F; la alarma suena desde el primer momento y se oye lejos
  pasoFuertes(g,dt,live){const br=g.br,p=g.p;for(const f of br.fuertes||[])pintaFuerte(f,dt);
    const f=live&&p.alive&&!p.cae&&!p.veh&&!p.fase&&!p.tiro&&!br.libre&&g.keys.KeyF?this.fuerteCerca(g,p):null;
    if(f&&!f.abierta){if(br.fuerteQ!==f){if(br.fuerteQ)br.fuerteQ.cargando=false;br.fuerteQ=f;br.fuerteT=0;br.fuertePit=0;ruido(br.ruidos,f.x,f.z,g.t,FUERTE.alarma,p.team);}
      br.fuerteT+=dt;f.cargando=true;p.cura=null;
      if((br.fuertePit-=dt)<=0){br.fuertePit=.3;br.fuerteTono=!br.fuerteTono;sfx.beep(br.fuerteTono);}
      if(br.fuerteT>=FUERTE.abrir){br.fuerteQ=null;br.fuerteT=0;this.abreFuerte(g,f,p);}}
    else if(br.fuerteQ){br.fuerteQ.cargando=false;br.fuerteQ=null;br.fuerteT=0;}},
  // se abre: quien la abre deja el botin delante (y se lo cuenta al otro con la caja, como las de los caidos)
  abreFuerte(g,f,quien,remoto){const br=g.br,p=g.p;if(f.abierta)return;f.abierta=true;f.cargando=false;v0.set(f.x,f.y+.6,f.z);sfx.click(260,1,v0);sfx.click(140,1,v0);
    if(!remoto){const d=delante(f),L=cajaFuerte(Math.random),c=this.dejaCaja(g,{x:d.x,y:f.y+.3,z:d.z},L,'Caja fuerte');c.fuerte=1;
      if(quien===p){g.ui.toast('¡Caja fuerte abierta! Dentro: '+WEAPONS[L[0].a.id].name+' · pulsa F para cogerlo');sfx.charge();}}
    else if(quien?.team===p.team&&quien!==p)g.ui.toast(quien.name+' ha abierto una caja fuerte');
    else if(Math.hypot(f.x-p.pos.x,f.z-p.pos.z)<500)g.ui.toast('Alguien ha abierto una caja fuerte cerca');
    if(g.net&&!remoto)Red.fuerte(g,f.i,quien);},
  // ---------- tirolinas ----------
  tiroCerca(g,p){if(!g.br.tiros?.length)return null;const f=v0.set(0,0,-1).applyQuaternion(g.cam.quaternion);return cercaDe(g.br.tiros,p.pos,f,!p.ground);},
  cuelgaDe:T=>T.tipo==='cuerda'?1.25:TIRO.cuelga,
  engancha(g,h){const p=g.p;p.tiro={T:h.T,s:clamp(h.s,.02,h.T.L-.02),dir:h.dir,v:h.T.tipo==='cuerda'?3:7,son:null};p.cura=null;p.slide=0;sfx.click(900,.7);
    if(!g.br.tiroAviso){g.br.tiroAviso=1;g.ui.toast('Puedes disparar colgado · Espacio para soltarte');}},
  // colgado: avanza por el cable; luego la partida normal mueve la camara y deja disparar (los pies no tocan nada)
  cuelga(g,dt,live){const p=g.p,c=p.tiro,T=c.T;if(p.cae||!p.alive){this.sueltaTiro(g);return;}
    punto(T,c.s,v1,v2);if(live){const sp=velocidad(T,c.dir,v2);c.v+=(sp-c.v)*Math.min(1,dt*2.2);c.s+=c.dir*c.v*dt;}
    if(c.s<=0||c.s>=T.L){this.llega(g);return;}
    punto(T,c.s,v1,v2);p.pos.set(v1.x,v1.y-this.cuelgaDe(T),v1.z);p.vel.set(0,0,0);p.ground=false;p.brVel=0;p.sprint=false;p.slide=0;
    if(!c.son)c.son=bucle('viento');c.son.set(clamp(c.v/32,.12,.55),1.5,null);},
  para(c){c.son?.stop();c.son=null;},
  // al final del cable te deja de pie junto al poste (o dentro de la azotea si era una cuerda)
  llega(g){const p=g.p,c=p.tiro;if(!c)return;const T=c.T,pie=c.dir>0?T.pieB:T.pieA;this.para(c);p.tiro=null;
    punto(T,c.dir>0?T.L:0,v1,v2);p.pos.set(pie.x,g.w.suelo(pie.x,pie.y+1.2,pie.z)+.02,pie.z);
    if(T.tipo==='tiro')p.vel.set(v2.x*c.dir*3,0,v2.z*c.dir*3);else p.vel.set(0,0,0);p.ground=true;sfx.step(null,.6);},
  // soltarse en marcha: sales con el impulso que llevabas
  sueltaTiro(g){const p=g.p,c=p.tiro;if(!c)return;this.para(c);p.tiro=null;if(!p.alive)return;punto(c.T,c.s,v1,v2);
    if(c.T.tipo==='cuerda')p.vel.set(0,c.dir>0?2:-2,0);else{p.vel.copy(v2).multiplyScalar(c.dir*c.v*.85);p.vel.y=Math.max(p.vel.y,1.5);p.inercia=g.t+1.4;}},
  // ---------- coberturas ----------
  pasoCob(g,dt){const br=g.br;if((br.cobT-=dt)>0)return;br.cobT=.3;const c0=g.cam.position;for(const c of br.cobs||[])if(!c.rota)c.m.visible=(c.x-c0.x)**2+(c.z-c0.z)**2<250*250;},
  // cada uno cuenta sus tiros (y los de sus bots) y avisa al romperla
  tiroCob(g,c,s,by,pt){if(c.rota||!by||by.rem||by.aj)return;const q=(s.dmg||20)*(s.pel?s.pel*.6:1);
    for(let k=0;k<2;k++)g.fx.trozo(1,[pt.x,pt.y,pt.z],[rand(-1.5,1.5),rand(.5,2.5),rand(-1.5,1.5)],rand(.03,.07),.8,c.tipo==='sacos'?'#b3a982':'#a57a50',c.y);
    if(golpea(c,q,false))this.rompeCob(g,c);},
  rompeCob(g,c,remoto){if(c.rota)return;c.rota=true;c.hp=0;c.m.removeFromParent();g.w.quita(c.caja);astillas(g,c);v0.set(c.x,c.y+.6,c.z);if(c.tipo==='escudo')sfx.impact(v0,'metal');else if(c.tipo==='sacos')sfx.impact(v0,'piedra');else sfx.madera(v0,1);
    if(g.net&&!remoto)Red.cob(g,c.i);},
  // vuelve a la partida cayendo del cielo, con una pistola y unas vendas
  regresa(g,e,x,z){const br=g.br,p=g.p,inv=invNuevo();inv.pistola=armaNueva('p19',17);mete(inv,'9mm',34);mete(inv,'venda',3);
    if(e.player){p.inv=inv;g.spawn(p,true);Object.assign(p,{slot:6,caido:0,brVel:1,principal:0,secundaria:1,especial:null,especial2:null,nades:0,tac:{humo:0,ciega:0},cohetes:0,rol:'libre',paraca:null,killer:null,dt:0});
      br.fuera=false;br.puesto=0;br.tVivo=null;br.mira=null;BRH.vuelve(g);g.ui.toast('¡Vuelves a la partida! Pulsa F para abrir el paracaídas');sfx.charge();}
    Object.assign(e,{inv,alive:true,fuera:false,vuelve:0,cae:0,caido:0,hp:100,max:100,cura:null,derriba:null,salva:null,prot:0,quieto2:0,veh:null,asi:-1,dmgBy:new Map(),fase:'caida',caidaT:0,dir:{x:0,z:0}});
    e.pos.set(x,Math.max(g.w.h(x,z),AGUA)+TORRE.alto,z);e.vel.set(0,-10,0);
    if(e.ch){e.ch.root.visible=true;e.ch.root.rotation.order='YXZ';}
    if(e.brb){Object.assign(e,{dest:{x,z},sigue:null,meta:null,acude:null,target:null,see:false,manoI:null,lejos:true,ruta:null,item:null});Bots.arma(g,e);}
    if(e.player){g.ammo();g.equip(true);this.sincroniza(g);}
    const q=br.equipos[e.team];if(q)q.fuera=false;this.recuenta(g);},
  // repeticion final: se graba cuando quedan dos escuadras y cuenta solo la ultima baja de verdad
  grabar(g){return !g.br.gue&&g.br.vivosEq<=2&&!g.br.fin;},
  repite(g,e,by,s){if(g.br.vivosEq>2||!by||by===e||['Sin equipo','Desangrado','Zona','Caída'].includes(s?.name))return false;g.killcam.last=null;return true;},
  sol(g,dt){const s=g.br.sol;if(!s)return;const c=g.cam.position,d=g.w.sunDir;const q=g.br.solP||(g.br.solP=V(1e9,0,0));if(q.distanceTo(c)>22||(g.br.solT=(g.br.solT||0)+dt)>1.2){g.br.solT=0;q.copy(c);s.target.position.set(Math.round(c.x/4)*4,Math.round(c.y),Math.round(c.z/4)*4);s.position.copy(s.target.position).addScaledVector(d,300);s.target.updateMatrixWorld();s.updateMatrixWorld();g.R.shadowMap.needsUpdate=true;}},
  // ---------- salto, caida libre y paracaidas (sirve para todos) ----------
  salta(g,e){if(e.fase!=='avion')return;const a=g.br.avion;e.fase='caida';e.alive=true;e.pos.copy(a.pos).addScaledVector(a.dir,-12).add(v0.set(rand(-2,2),-4,rand(-2,2)));e.vel.copy(a.dir).multiplyScalar(VEL_AVION*.35);e.vel.y=-8;e.caidaT=0;if(!e.dir)e.dir={x:0,z:0};
    if(e.ch){e.ch.root.visible=true;e.ch.root.rotation.order='YXZ';}if(e.player){sfx.whiz(null);g.ui.toast('Pulsa F para abrir el paracaídas');}
    // los bots de tu escuadra saltan detras de ti y te siguen
    if(e.player||e.rem)for(const x of g.br.equipos[e.team]?.m||[])if(x.brb&&x.fase==='avion'){x.salto=a.t+rand(.4,1.8);x.sigue=e;}if(g.net&&(e.player||!e.aj))Red.salta(g,e);},
  abre(g,e){if(e.fase!=='caida')return;e.fase='para';e.paraT=0;e.paraR=0;const m=e.paraca=paracaidas(e.team===g.p.team?'#4f9dff':['#d8412d','#e0a030','#6a8a4a','#8a5ab0','#e8e6e0'][e.team%5]);g.w.scene.add(m);if(e.player)sfx.click(900,.8);},
  cae(g,e,dt,mando){// mando: {x,z dir deseada horizontal (0..1), w,s} o null para bots (se les da e.meta)
    const W=g.w,suelo=W.suelo(e.pos.x,e.pos.y,e.pos.z),agl=e.pos.y-Math.max(suelo,AGUA-1.25);e.caidaT=(e.caidaT||0)+dt;let hx=0,hz=0,vy;
    if(e.fase==='caida'){const k=mando?mando.dive:e.dive||0,vmax=mando?(mando.w?lerp(34,16,k):mando.s?3:7):e.hv??30;vy=-lerp(44,66,k);hx=mando?mando.x*vmax:e.dir.x*vmax;hz=mando?mando.z*vmax:e.dir.z*vmax;
      if(agl<(e.player?135:150+(e.alto||0)))this.abre(g,e);}
    else{const v=mando?(mando.w?17:mando.s?5:11):e.hv??14;vy=-(mando?(mando.w?7.5:mando.s?4:5.5):e.vy??6);hx=(mando?mando.x:e.dir.x)*v;hz=(mando?mando.z:e.dir.z)*v;}
    e.vel.x=damp(e.vel.x,hx,e.fase==='caida'?1.2:1.8,dt);e.vel.z=damp(e.vel.z,hz,e.fase==='caida'?1.2:1.8,dt);e.vel.y=damp(e.vel.y,vy,1.5,dt);
    e.pos.addScaledVector(e.vel,dt);const h=g.br.G.half-5;e.pos.x=clamp(e.pos.x,-h,h);e.pos.z=clamp(e.pos.z,-h,h);
    const s2=W.suelo(e.pos.x,e.pos.y+.5,e.pos.z);if(e.pos.y<=Math.max(s2,AGUA-1.25)+.02){e.pos.y=Math.max(s2,AGUA-1.25);this.aterriza(g,e);}
    if(e.ch&&e.ch.root.visible!==false){const hy=Math.hypot(e.vel.x,e.vel.z)>1?Math.atan2(-e.vel.x,-e.vel.z):(e.cy??e.yaw);
      // el jugador mira donde quiere con el raton: el rumbo del cuerpo va aparte (antes se le giraba la camara sola)
      if(e.player)e.cy=hy;else e.yaw=hy;}if(mando)e.diveV=mando.dive;},
  aterriza(g,e){if(e.fase==='caida'&&e.vel.y<-20&&e.player){}e.fase=null;e.vel.set(e.vel.x*.2,0,e.vel.z*.2);e.ground=true;if(e.paraca){e.paraca.removeFromParent();e.paraca=null;}if(e.ch){e.ch.root.rotation.x=0;e.ch.root.rotation.z=0;}e.cy=null;e.ban=0;if(e.player){sfx.step(null,.7);g.ui.toast('¡A por botín!');}if(e.brb)Bots.aterriza(g,e);},
  // postura en el aire
  pinta(g,e,dt){const c=e.ch;if(!c)return;c.root.visible=(!(e.player&&!g.third&&e.fase!=='caida'&&e.fase!=='para')||e.fase==='caida'||e.fase==='para')&&!(e.ojos&&!g.p.alive);
    const cy=e.cy??e.yaw,giro=Math.atan2(Math.sin(cy-(e.cyA??cy)),Math.cos(cy-(e.cyA??cy)))/Math.max(dt,1e-3);e.cyA=cy;e.ban=damp(e.ban||0,clamp(-giro*.35,-.55,.55),3,dt);
    if(e.fase==='caida'){// caida libre: mas en picado cuanto mas mira abajo, se ladea al girar y se mece un poco con el aire
      const k=e.diveV??clamp((-e.vel.y-44)/22,0,1),t=performance.now()/1000+(e.ph||0);c.update(dt,{pos:e.pos,yaw:cy,pitch:0,vel:CERO,ground:false});
      c.root.rotation.x=-lerp(1.2,1.5,k)+Math.sin(t*5.3)*.03;c.root.rotation.z=e.ban+Math.sin(t*3.7)*.04;}
    else if(e.fase==='para'){e.paraT=(e.paraT||0)+dt;const t=e.paraT,inf=t<.9?1-Math.pow(1-t/.9,3):1,ins=Math.min(1,t/.35),q=performance.now()/1000+(e.ph||0);
      c.update(dt,{pos:e.pos,yaw:cy,pitch:0,vel:CERO,ground:false});const pend=Math.sin(q*1.6)*.05*(1-Math.min(1,Math.abs(e.ban)*2));c.root.rotation.x=pend*.5;c.root.rotation.z=e.ban*.6+pend;
      if(e.paraca){const P=e.paraca,v=P.getObjectByName('vela'),av=Math.hypot(e.vel.x,e.vel.z);P.position.copy(e.pos);P.rotation.set(0,cy,0,'YXZ');
        // se infla desde un fardo estrecho, con un tiron al abrirse, se inclina hacia el giro y cabecea con la velocidad
        if(v){v.scale.set(lerp(.12,1,inf),lerp(.5,1,ins),lerp(.25,1,inf));v.position.y=lerp(-1.8,0,ins)+(t<1.2?Math.sin(t*9)*.25*(1-t/1.2):0);v.rotation.z=e.ban*.9;v.rotation.x=clamp((av-11)*.025,-.18,.15)+pend*.4;}}}},
  // ---------- el jugador en fases especiales: devuelve true si se encarga del fotograma ----------
  controla(g,dt,live){const p=g.p,br=g.br;g.vmShow=false;
    // Límite cercano de la cámara: desde el avión (a 39 m) y cayendo no hace falta ver a 10 cm, y apartarlo da mucha más
    // precisión de profundidad a lo lejos; con 10 cm, a 600 m de altura el agua y la arena de la playa se pisaban y parpadeaban.
    {const n=p.alive&&p.fase==='avion'?3:p.alive&&(p.fase==='caida'||p.fase==='para')?.4:.1;if(g.cam.near!==n){g.cam.near=n;g.cam.updateProjectionMatrix();}}
    if(!p.alive)return this.espectador(g,dt);
    if(p.fase==='avion'){p.pos.copy(br.avion.pos);p.ch.root.visible=false;this.orbita(g,br.avion.pos,39,dt,8);
      if(!this.sobreMapa(g,br.avion.pos))br.aviso='El avión aún no está sobre la isla';else br.aviso='';return true;}
    if(p.fase==='caida'||p.fase==='para'){const K=g.keys,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),ix=(K.KeyD?1:0)-(K.KeyA?1:0),fw=K.KeyW?1:K.KeyS?-.2:0;let x=-sy*Math.max(0,fw)-cy*-ix*.35,z=-cy*Math.max(0,fw)+sy*-ix*.35;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}
      if(live)this.cae(g,p,dt,{x,z,w:!!K.KeyW,s:!!K.KeyS,dive:clamp(-(p.pitch+.2)/1.1,0,1)});this.pinta(g,p,dt);
      if(!br.viento)br.viento=bucle('viento');br.viento.set(p.fase==='caida'?Math.min(1,-p.vel.y/60):.25,p.fase==='caida'?.8:.35,null);
      if(p.fase){this.orbita(g,v0.copy(p.pos).setY(p.pos.y+1),p.fase==='para'?9:5.5,dt,p.fase==='para'?2.5:0);
        // mas campo de vision cuanto mas rapido cae (sensacion de velocidad) y un temblor leve en picado
        const k=p.fase==='caida'?clamp((-p.vel.y-40)/26,0,1):0;br.fovC=damp(br.fovC||0,k*14,2,dt);if(br.fovC>.05){const c=g.cam;c.fov+=br.fovC;if(k>.3){const tt=performance.now()/1000;c.rotation.z+=Math.sin(tt*31)*.004*k;}c.updateProjectionMatrix();}}else{br.viento?.stop();br.viento=null;p.yaw=Math.atan2(-p.vel.x||-Math.sin(p.yaw),-p.vel.z||-Math.cos(p.yaw));p.pitch=0;g.equip();}
      return !!p.fase;}
    if(br.viento){br.viento.stop();br.viento=null;}
    if(p.abd&&Ovni.controla(g,dt,this))return true;// subiendo al OVNI (brovni.js)
    if(p.canon&&Canones.controla(g,dt,this))return true;// dentro o volando del cañón humano (brcanon.js)
    if(br.montado){p.ch.root.visible=true;p.ch.update(dt,{pos:p.pos,yaw:p.yaw,pitch:0,vel:CERO,ground:true,crouch:true});this.orbita(g,v0.copy(p.pos).setY(p.pos.y+1.4),6,dt,.85);return true;}
    if(p.globo){this.orbita(g,v0.copy(p.pos).setY(p.pos.y+1.4),8,dt,1.5);return true;}// subiendo en globo (brlocuras.js)
    if(p.veh){this.enCoche(g,dt,live);return true;}
    if(p.toro!=null)Estampida.lleva(g,p,dt);// montado en un toro de la estampida (brestampida.js)
    if(p.tiro)this.cuelga(g,dt,live);
    return false;},
  // camara en tercera persona alrededor de un punto
  orbita(g,o0,dist,dt,alto=0){const o=OR.copy(o0),p=g.p,c=g.cam,pit=clamp(p.pitch,-1.35,.6),d=v1.set(Math.sin(p.yaw)*Math.cos(pit),-Math.sin(pit),Math.cos(p.yaw)*Math.cos(pit));
    const t=v2.copy(o).addScaledVector(d,dist).add(v0.set(0,alto,0));const h=g.w.ray(o.x,o.y,o.z,d.x,d.y,d.z,dist,p.veh);if(h<dist)t.copy(o).addScaledVector(d,h-.4);const s=g.w.suelo(t.x,t.y+50,t.z);if(t.y<s+.5)t.y=s+.5;
    c.position.copy(t);c.lookAt(o.x,o.y+alto*.4,o.z);c.fov=S.set.fov||80;c.updateProjectionMatrix();c.updateMatrixWorld();listener(c.position,p.yaw,g.w);g.view={x:c.position.x,y:c.position.y,z:c.position.z};g.scoped=false;},
  // ---------- vehiculos ----------
  enCoche(g,dt,live){const p=g.p,v=p.veh,K=g.keys;
    if(p.asi===0&&g.state==='play'){v.in.th=(K.KeyW?1:0)-(K.KeyS?1:0);v.in.st=(K.KeyD?1:0)-(K.KeyA?1:0);v.in.turbo=!!(K.ShiftLeft||K.ShiftRight);v.in.freno=!!K.Space;if(v.T.aire||g.br.regla==='vuelo'){v.in.alt=(K.Space?1:0)-((K.KeyC||K.ControlLeft)?1:0);v.in.freno=false;}if(v.in.th&&v.gas<=0&&!g.br.sinGasT){g.br.sinGasT=1;g.ui.toast('Sin gasolina · usa un bidón desde el inventario');}if(v.gas>0)g.br.sinGasT=0;}
    const apunta=p.asi===1&&live&&K.M2&&!p.reload;
    p.salida=p.asi===1?clamp((p.salida||0)+(apunta?1:-1)*dt/.42,0,1):0;
    p.asoma=p.salida*p.salida*(3-2*p.salida);
    v.colocaOcupante(p);g.br.dist.veh+=Math.abs(v.v)*dt;
    p.ch.root.visible=true;
    const velocidad=clamp(Math.abs(v.v)/v.T.vmax,0,1);
    if(p.asi===0){
      // Mantener el ángulo elegido con el ratón al tomar una curva. Alt libera la cámara.
      if(!K.AltLeft&&v.camYaw!=null)p.yaw+=angDiff(v.yaw,v.camYaw);
      v.camYaw=v.yaw;
    }else v.camYaw=null;
    const piloto=v.T.aire&&p.asi===0&&!g.br.exterior;
    if(v.T.aire)v.vistaPiloto(piloto);
    if(piloto){
      p.ch.root.visible=false;p.ads=0;
      const c=g.cam;
      c.position.set(-.32,1.88,1.28).applyQuaternion(v.m.quaternion).add(v.pos);
      c.rotation.set(clamp(p.pitch,-1.25,.65),p.yaw,0,'YXZ');
      if(v.t==='avioneta'){
        // La cámara sigue la cabina sin impedir mirar alrededor.
        c.rotation.set(clamp(p.pitch,-1.25,.65),p.yaw-v.yaw,0,'YXZ');
        c.quaternion.premultiply(v.m.quaternion);
      }
      c.fov=S.set.fov||80;c.updateProjectionMatrix();c.updateMatrixWorld();
      listener(c.position,p.yaw,g.w);g.view={...c.position};g.scoped=false;return;
    }
    v.postura(p,dt);
    if(v.T.moto&&p.asi===0)p.ch.body.rotation.z=-v.roll;
    if(p.asi===0&&v.T.tanque){
      p.ads=0;
      v0.copy(v.pos);v0.y+=3.2;
      this.orbita(g,v0,11,dt);
      if(K.M2){g.cam.fov*=.55;g.cam.updateProjectionMatrix();}
      Tanques.apunta(g,v,p,dt,live);
      if(live&&!v.roto&&(Math.abs(v.v)>.4||K.KeyW||K.KeyS))Excavadoras.empuja(g,v,p);// el tanque arrolla vallas, árboles y lo que tenga delante
      return;
    }
    if(p.asi===0&&v.T.excava)Excavadoras.conduce(g,v,p,dt,live);// abre paso y golpea con la cuchara (brexcavadora.js)
    const k=p.asoma,dist=v.T.largo*1.25+3+velocidad*1.25;
    // Cámara sobre el hombro, con el tirador a un lado de la retícula.
    v0.copy(v.pos);v0.y+=v.T.aire?3.4:1.6;
    v1.copy(p.pos);v1.y+=1.55;v1.x+=Math.cos(v.yaw)*.55;v1.z-=Math.sin(v.yaw)*.55;
    v0.lerp(v1,k);
    this.orbita(g,v0,lerp(dist,1.95,k),dt,lerp(.85+velocidad*.65,.22,k));
    if(p.asi!==1){p.ads=0;return;}
    if(!this.armaEn(g,p.slot)){
      const slot=[0,1,6].find(i=>this.armaEn(g,i));
      if(slot==null)return;
      g.swap(slot);
    }
    // La cámara elige el blanco. El proyectil parte del copiloto.
    p.sprint=false;p.slide=0;p.melee=0;
    p.ads=damp(p.ads,K.M2&&!p.reload?1:0,12,dt);
    g.cam.fov*=1-.32*p.ads;g.cam.updateProjectionMatrix();
    g.view={x:p.pos.x,y:p.pos.y+1.5,z:p.pos.z};
    g.controlArma(dt,live&&!g.br.libre,K);
    g.aimInfo();
  },
  vehiculoCerca(g,e,r=3.6){let b=null,bd=r;for(const v of g.br.veh){if(v.roto)continue;const d=Math.hypot(v.pos.x-e.pos.x,v.pos.z-e.pos.z);if(d<bd+v.T.largo*.3&&Math.abs(v.pos.y-e.pos.y)<2.5&&v.libre()>=0){bd=d;b=v;}}return b;},
  monta(g,e,v,i){if(i==null){i=v.libre();if(i<0)return false;}if(!v.sube(e,i))return false;e.vel.set(0,0,0);if(e.player){e.asoma=e.salida=0;e.cura=null;if(i===0){e.yaw=v.yaw+Math.PI;e.pitch=v.T.tanque?-.045:-.13;v.camYaw=v.yaw;}g.ui.toast(i===0?(v.T.tanque?'Tanque · W/S avanzar, A/D girar, la torreta sigue a la cámara, clic dispara el cañón, F bajar':v.T.aire?v.T.n+' · Espacio subir, C bajar, W/S avanzar, A/D girar, Mayús turbo, F saltar (en paracaídas)':`${v.T.n} · W/S acelerar, A/D girar, Mayús turbo, Espacio freno, F bajar`):i===1?'Copiloto · Clic disparar · R recargar · F bajar':'De pasajero · F bajar · 1-4 cambiar de asiento');}if(g.net)Red.coche(g,e,v,i);return true;},
  desmonta(g,e){const v=e.veh;if(!v)return;v.baja(g,e);if(v.asientos[0]==null)v.in={th:0,st:0,turbo:false,freno:true,alt:0};
    // saltar del helicóptero en vuelo: caída libre y paracaídas, como desde el avión
    if(v.T.aire&&!e.rem&&!e.aj&&e.alive&&!e.cae&&e.pos.y-g.w.suelo(e.pos.x,e.pos.y,e.pos.z)>12){e.fase='caida';e.caidaT=2;e.dir=e.dir||{x:0,z:0};e.vel.set(Math.sin(v.yaw)*v.v*.6,-4,Math.cos(v.yaw)*v.v*.6);if(e.ch){e.ch.root.visible=true;e.ch.root.rotation.order='YXZ';}if(e.player){sfx.whiz(null);g.ui.toast('Pulsa F para abrir el paracaídas');}}if(e.player){g.equip();}if(g.net)Red.coche(g,e,v,-1);},
  // ---------- el jugador a pie ----------
  recogeMunicion(g){
    const {p,br}=g,inv=p.inv;
    if(p.fase||p.veh||p.cae||br.libre||p.cura||p.reload)return;
    const cerca=br.suelo.cerca(p.pos.x,p.pos.z,1.45,o=>
      o.k==='mun'&&!o.caja&&o.id<1e6&&Math.abs(o.y-p.pos.y)<1.1);
    const actual=CALIBRE[p.id];
    cerca.sort((a,b)=>Number(b.m===actual)-Number(a.m===actual));
    for(const o of cerca){
      if(!municionAutomatica(inv,o,actual))continue;
      const d=v0.set(o.x-p.pos.x,o.y+.15-p.pos.y-1,o.z-p.pos.z),l=d.length();
      d.normalize();
      if(g.w.ray(p.pos.x,p.pos.y+1,p.pos.z,d.x,d.y,d.z,l)<l)continue;
      if(this.coge(g,p,o))break;
    }
  },
  jugador(g,dt){const p=g.p,br=g.br,K=g.keys;
    if(br.t>=(br.proximaMunicion||0)){
      br.proximaMunicion=br.t+.25;
      this.recogeMunicion(g);
    }
    if(!p.veh&&p.ground&&!p.fase){const s=Math.hypot(p.vel.x,p.vel.z);br.dist.pie+=s*dt;}
    // curarse lleva tiempo; disparar o subir a un coche lo corta
    const c=p.cura;if(c){c.t+=dt;p.draw=Math.max(p.draw,.9);p.cool=Math.max(p.cool,.1);if(K.M1&&p.slot!==2){p.cura=null;g.ui.toast('Cura cancelada');}else if(c.t>=c.dur){p.cura=null;this.aplica(g,p,c.k);}}
    // en el agua se nada: despacio, sin correr ni saltar y con el arma bajada (antes se andaba por el fondo a la velocidad de tierra)
    if(p.nada&&!p.veh){p.draw=Math.max(p.draw,.9);p.cool=Math.max(p.cool,.1);p.sprint=false;}
    p.brVel=p.nada&&!p.veh?.5:c?.45:p.cae?1:(p.inv.imp>=60?1.06:1)*(br.regla==='rapido'?5:br.mutacion>br.t?2:1);
    // municion de reserva del arma en la mano
    const am=p.am[p.slot],a=this.armaEn(g,p.slot);if(am&&a){const cal=CALIBRE[a.id];am.r=cal?hay(p.inv,cal):0;if(p.st?.rocket)p.cohetes=(am.n|0)+am.r;}
    if(p.cae&&am)am.r=0;
    // la pistola de bengalas pide un suministro donde se dispara
    if(p.id==='bengala'&&am){if(br.beng!=null&&am.n<br.beng){const f=v0.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw)),x=p.pos.x+f.x*25,z=p.pos.z+f.z*25;if(!g.net||net.host)br.zona.suministro(x,z);else Red.pideCaja(g,x,z);g.ui.toast('¡Suministro pedido!');}br.beng=am.n;}else br.beng=null;
  },
  // ---------- estado de cada uno: impulso, caidas, desangrarse ----------
  estado(g,e,dt,live){const br=g.br,inv=e.inv;
    if(!live)return;
    if(e.fase==='caida'||e.fase==='para'){if(!e.player&&!e.rem&&!e.aj)this.cae(g,e,dt,null);if(!e.player)this.pinta(g,e,dt);return;}
    if(e.fase==='avion')return;
    if(e.golpeCaida){const v=e.golpeCaida;e.golpeCaida=0;if(v>13.5&&!e.veh&&!e.rem&&!e.aj&&!(e.amortigua>g.t))g.damage(e,(v-13.5)*(v-13.5)*.9,null,false,e.pos.clone(),{name:'Caída'});}
    if(inv&&inv.imp>0){inv.imp=Math.max(0,inv.imp-dt*100/170);const t=inv.imp<20?.125:inv.imp<60?.25:inv.imp<90?.375:.5;if(!e.cae&&e.hp<e.max){e.hp=Math.min(e.max,e.hp+t*dt);}}
    if(e.cae)e.salva=enReanimacion(g,e);
    if(e.cae&&!e.rem&&!e.aj){desangrar(e,dt,DESANGRA);if(e.hp<=0){e.hp=0;e.cae=0;e.prot=0;const by=e.derriba||null;g.kill(e,by&&by.alive!==undefined?by:e,false,e.pos.clone(),{name:'Desangrado'});}}},
  // ---------- curas ----------
  cura(g,e,k){const inv=e.inv,o=OBJ[k];if(!o||!hay(inv,k))return false;if(e.cae||e.fase||e.veh&&e.asi===0)return false;
    if(o.t==='cura'&&e.hp>=o.hasta){if(e.player)g.ui.toast(o.hasta<100?'Con vendas y botiquines solo se llega a 75':'Ya tienes toda la vida');return false;}
    if(e.player){if(e.cura?.k===k)return false;e.cura={k,t:0,dur:o.dura};sfx.click(1200,.5);}else e.cura={k,t:0,dur:o.dura};return true;},
  aplica(g,e,k){const inv=e.inv,o=OBJ[k];if(!saca(inv,k,1))return;if(o.t==='cura'){e.hp=Math.min(e.max,o.pone?Math.max(e.hp,o.pone):Math.min(o.hasta,e.hp+o.suma));if(e.hp>=e.max)e.dmgBy.clear();}if(o.t==='impulso')inv.imp=Math.min(100,inv.imp+o.imp);if(e.player){sfx.coin();this.sincroniza(g);}if(g.net&&e.player)Red.vida(g);},
  // ---------- protecciones ----------
  // daño recibido con casco y chaleco
  dano(g,e,q,by,head,s){if(e.zbr)return Zombis.dano(g,e,q,by);const inv=e.inv;if(!inv||e.fase==='avion')return 0;if(e.veh&&s?.name==='Atropello')return 0;
    const parte=g.parte;let pr=null;if(head&&inv.casco)pr=inv.casco;else if(!head&&parte!=='leg'&&inv.chaleco)pr=inv.chaleco;
    if(pr&&s?.name!=='Zona'&&s?.name!=='Caída'&&s?.name!=='Desangrado'){const k=pr===inv.casco?'casco':'chaleco',red=PROT[k][pr.lv-1][0];pr.dur-=q*(1-red*.5);q*=1-red;if(pr.dur<=0){if(k==='casco')casco(g,e,pr.lv);inv[k]=null;if(e.player){g.ui.toast((k==='casco'?'Casco':'Chaleco')+' roto');sfx.click(500,.8);}}}
    if(by?.player&&e!==by)g.br.dano+=Math.min(q,e.hp);
    if(e.cura&&!e.player&&q>0)e.cura=null;
    return q;},
  // ---------- derribos ----------
  // true si en vez de morir se queda en el suelo
  derribaYo(){},
  derriba(g,e,by,head,from,s){if(e.zbr){Zombis.muere(g,e,by);return true;}if(e.cae||g.br.tam<2||g.br.gue||e.fase)return false;const eq=g.br.equipos[e.team];if(!eq||!eq.m.some(x=>x!==e&&x.alive&&!x.cae))return false;
    if(e.rem||e.aj)return true;
    e.cae=1;e.caeN=(e.caeN||0)+1;e.hp=100;e.max=100;e.derriba=by;e.cura=null;e.salva=null;e.ayudaLejana=false;e.reviveT=0;e.prot=0;e.reload=0;e.vel.set(0,0,0);
    if(e.veh)this.desmonta(g,e);
    if(e.player){Object.assign(e,{caido:1,sprint:false,ads:0,slide:0,melee:0,toss:0,nq:0,cu:null});if(g.br.libre)BRH.cierra(g);e.slotPrevio=e.slot;e.slot=6;e.ultima=armaNueva('p19',8);e.am[6]=e.ultima;g.equip();
      sfx.hurt();g.ui.toast('Última oportunidad · 8 disparos sin recarga');g.setThird(g.third);}
    g.ui.feed(by,e,{name:(s?.name||'')+' · derribo'},head);if(by?.player&&by!==e){g.ui.punto('Derribo · '+e.name,0,1,0);sfx.hit(true);}
    if(g.net)Red.derribo(g,e,by,head,s);return true;},
  compaCaido(g,p){for(const e of g.ents)if(e!==p&&e.alive&&e.cae&&e.team===p.team&&Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)<2.2&&Math.abs(e.pos.y-p.pos.y)<1.6)return e;return null;},
  levanta(g,e,quien,remoto){e.cae=0;e.caido=0;e.hp=12;e.max=100;e.salva=null;e.ayudaLejana=false;e.reviveT=0;e.prot=1;e.derriba=null;if(e.player){e.slot=e.slotPrevio??2;e.ultima=null;g.equip(true);g.ui.toast('Te han levantado');}if(quien?.player)g.ui.toast('Has levantado a '+e.name);sfx.charge();if(g.net&&!remoto)Red.levanta(g,e);},
  // ---------- muerte: caja con todo y fuera de la partida ----------
  muere(g,e,by){const br=g.br;
    // en la Guerra se reaparece a los pocos segundos (guerra.js), sin dejar caja
    if(br.gue){if(e.player)this.sueltaTiro(g);e.fuera=true;e.resp=Infinity;e.cae=0;e.caido=0;e.cura=null;if(e.veh)this.desmonta(g,e);br.muertos++;Guerra.baja(g,e);
      if(e.player)BRH.regreso(g,by);return;}
    if(e.player)this.sueltaTiro(g);e.fuera=true;e.resp=Infinity;e.cae=0;e.caido=0;e.cura=null;if(e.veh)this.desmonta(g,e);if(e.paraca){e.paraca.removeFromParent();e.paraca=null;}
    // con un regreso guardado (torre de radio) vuelve en unos segundos
    if((e.player||e.rem)&&e.regreso&&!apagadas(br.zona)){e.regreso=false;e.vuelve=br.t+(e.player?5:30);}
    br.muertos++;
    if(!e.rem&&!e.aj)this.cajaMuerte(g,e);
    // si cae el ultimo en pie de un equipo, los derribados mueren
    const eq=br.equipos[e.team];if(eq&&!eq.fuera&&!eq.m.some(x=>x.alive&&!x.cae||x.vuelve)){for(const x of eq.m)if(x.alive&&x.cae&&!x.rem&&!x.aj){x.cae=0;g.kill(x,x.derriba||by||x,false,x.pos.clone(),{name:'Sin equipo'});}}
    this.recuenta(g);
    if(e.player&&e.vuelve)BRH.regreso(g,by);
    else if(e.player){br.fuera=true;br.tVivo=br.t;br.puesto=br.puesto||this.puestoDe(g,e.team);BRH.muerto(g,by);}
  },
  recuenta(g){const br=g.br;if(br.gue){br.vivosEq=2;return;}let vivos=0;for(const q of br.equipos){if(!q.m.length)continue;const v=q.m.some(x=>x.alive||x.vuelve);if(!v&&!q.fuera){q.fuera=true;q.puesto=br.equipos.filter(o=>o.m.length&&!o.fuera).length+1;}if(v)vivos++;}br.vivosEq=vivos;
    const gente=br.equipos.some(q=>!q.fuera&&q.m.some(x=>(x.player||x.rem)));
    if((vivos<=1||!gente)&&!br.fin&&g.state==='play'&&(!g.net||net.host))this.fin(g);},
  puestoDe(g,t){const q=g.br.equipos[t];return q?.puesto||g.br.equipos.filter(o=>o.m.length&&!o.fuera).length;},
  cajaMuerte(g,e){const inv=e.inv;if(!inv)return;const L=[],add=o=>L.push({n:1,...o});
    for(const a of[...inv.armas,inv.pistola])if(a)add({k:'arma',a});if(inv.casco)add({k:'casco',lv:inv.casco.lv,dur:inv.casco.dur});if(inv.chaleco)add({k:'chaleco',lv:inv.chaleco.lv,dur:inv.chaleco.dur});if(inv.mochila)add({k:'mochila',lv:inv.mochila});
    for(const k in inv.b){const n=inv.b[k];if(n<=0)continue;if(MUN[k])add({k:'mun',m:k,n});else add({k,n});}
    e.inv=invNuevo();if(!L.length)return;this.dejaCaja(g,e.pos,L,e.name);},
  dejaCaja(g,pos,L,nombre,col,base){const br=g.br,y=g.w.suelo(pos.x,pos.y+1,pos.z),c={x:pos.x,y,z:pos.z,ids:[],m:nombre==='Suministro'?cajaSuministro():nombre==='Caja fuerte'?new THREE.Group():cajaModelo(col),n:nombre};c.m.position.set(c.x,c.y,c.z);g.w.scene.add(c.m);
    L.forEach((o,i)=>{const it=br.suelo.pon({...o,id:base!=null?base+i:Red.id(g),x:c.x,y:c.y+.62,z:c.z,caja:1});c.ids.push(it.id);});br.cajas.push(c);if(g.net&&base==null)Red.caja(g,c,L);return c;},
  cajaRemota(g,pos,L,nombre){const br=g.br,fuerte=nombre==='Caja fuerte',c={x:pos.x,y:pos.y,z:pos.z,ids:[],m:fuerte?new THREE.Group():nombre==='Suministro'?cajaSuministro():cajaModelo(),n:nombre,fuerte};c.m.position.set(c.x,c.y,c.z);g.w.scene.add(c.m);for(const o of L){br.suelo.pon(o);c.ids.push(o.id);}br.cajas.push(c);},
  cajas(g){const br=g.br;for(let i=br.cajas.length;i--;){const c=br.cajas[i];if(!c.ids.some(id=>br.suelo.todos.has(id))){c.m.removeFromParent();br.cajas.splice(i,1);}}},
  // ---------- final ----------
  fin(g,w){const br=g.br;if(br.fin)return;br.fin=true;const p=g.p,vivos=br.equipos.filter(q=>q.m.length&&!q.fuera),gana=w!=null?br.equipos[w]||null:vivos.length===1?vivos[0]:null,win=!!gana&&gana.id===p.team;
    br.ganador=gana;br.puesto=win?1:br.puesto||this.puestoDe(g,p.team);
    if(g.net&&net.host)Red.fin(g,gana?gana.id:-1);br.tVivo=br.tVivo??br.t;
    g.state='end';const bonus=Math.round(win?2500:Math.max(150,1600-br.puesto*60));S.gold+=bonus;p.gold+=bonus;if(win)S.st.win++;S.st.g++;save();ganaPase(PASE.partida+(win?PASE.victoria*2:Math.max(0,PASE.brPuesto-(br.puesto|0)*12)));retoPase('partida');retoPase('br');if(win)retoPase('victoria');
    // la ultima baja se repite a camara lenta antes del resumen
    const cierra=()=>{sfx.horn(win);BRH.fin(g,{win,bonus});};if(!g.killcam.final(g,cierra)){g.slow=.4;cierra();}},
  // ---------- inventario del jugador (desde las teclas y la pantalla de inventario) ----------
  armaEn(g,i){if(i===6&&g.p.cae&&g.p.ultima)return g.p.ultima;const v=g.p.inv;return i===0||i===1?v.armas[i]:i===6?v.pistola:null;},
  en(g,i){const a=this.armaEn(g,i);return a?a.id:'cuchillo';},
  eq(g){const v=g.p.inv;return[v.armas[0]?.id||'cuchillo',v.armas[1]?.id||'cuchillo'];},
  // la mira y los accesorios son los del botin; la pintura, el colgante y la forma del cuchillo, los tuyos de la Armeria
  cf(g,id){const a=this.armaEn(g,g.p.slot);let c=a&&a.id===id?a.cfg:null;if(!c)for(const x of[...g.p.inv.armas,g.p.inv.pistola])if(x&&x.id===id){c=x.cfg;break;}
    const m=S.cfg?.[id]||{},o={...(c||{})};for(const k of['skin','charm','forma'])if(m[k])o[k]=m[k];return o;},
  ammo(g){const p=g.p,v=p.inv;p.am=[v.armas[0]||{n:0},v.armas[1]||{n:0},{n:1},{n:1},{n:1},{n:1},v.pistola||{n:0}];p.principal=0;p.secundaria=1;p.especial=p.especial2=null;p.cargasEspeciales=new Map();},
  // mete en el cargador lo que haya en la mochila (hasta n)
  mete(g,am,st,n){if(g.p.cae)return;const a=am,cal=CALIBRE[st.id],inv=g.p.inv;if(!cal){a.n=Math.max(a.n,n);return;}const q=saca(inv,cal,Math.max(0,n-a.n));a.n+=q;a.r=hay(inv,cal);this.sincroniza(g);},
  guarda(g,am,n){const id=am.id,cal=CALIBRE[id];if(cal&&n>0)mete(g.p.inv,cal,n);},
  // granadas de la mochila a las teclas
  sincroniza(g){const p=g.p,b=p.inv.b;p.nades=b.granada|0;p.tac={humo:b.humo|0,ciega:b.cegadora|0};g.ui.ammo(p);BRH.inv(g);},
  // la E lanza granadas y, si no quedan, el coctel incendiario (asi no hay que ir al 5)
  molotovE(g){const p=g.p;if(p.fase||p.cae||p.veh||!hay(p.inv,'molotov'))return false;if(p.thr>g.t)return true;p.thr=g.t+.7;this.molotov(g,p);return true;},
  gasta(g,k){const inv=g.p.inv,m={humo:'humo',ciega:'cegadora'}[k]||'granada';saca(inv,m,1);this.sincroniza(g);},
  // coger un objeto del suelo
  coge(g,e,o,plan){const br=g.br,inv=e.inv;if(!br.suelo.todos.has(o.id))return false;let ok=false;const suelta=[];
    if(o.k==='arma'){const a=o.a,pis=esPistola(a.id);
      if(pis){if(inv.pistola)suelta.push({k:'arma',a:inv.pistola});inv.pistola=a;ok=true;}
      else{let i=plan?.slot??(inv.armas[0]?inv.armas[1]?-1:1:0);if(i<0)i=e.player&&g.p.slot<2?g.p.slot:0;if(inv.armas[i])suelta.push({k:'arma',a:inv.armas[i]});inv.armas[i]=a;ok=true;if(e.player&&(!plan||e.slot===2)){g.p.slot=i;}}
      // accesorios de la mochila que le valen
      for(const k of Object.keys(inv.b))if(ACC[k]&&admite(a.id,k)&&!a.cfg[ACC[k]]){a.cfg[ACC[k]]=k;saca(inv,k,1);}}
    else if(o.k==='casco'||o.k==='chaleco'){if(inv[o.k])suelta.push({k:o.k,lv:inv[o.k].lv,dur:inv[o.k].dur});inv[o.k]={lv:o.lv,dur:o.dur};ok=true;}
    else if(o.k==='mochila'){if(inv.mochila)suelta.push({k:'mochila',lv:inv.mochila});inv.mochila=o.lv;ok=true;}
    else if(ACC[o.k]){// directo al arma si tiene el hueco libre
      const L=[...inv.armas,inv.pistola].filter(Boolean),a=L.find(x=>admite(x.id,o.k)&&!x.cfg[ACC[o.k]]);if(a){a.cfg[ACC[o.k]]=o.k;ok=true;}
      else if(caben(inv,o.k,1)){mete(inv,o.k,1);ok=true;}}
    else{const k=o.k==='mun'?o.m:o.k,n=caben(inv,k,plan?.n??o.n);if(n>0){mete(inv,k,n);if(n<o.n){o.n-=n;if(e.player&&!plan)g.ui.toast('Mochila llena · coges '+n);if(g.net)Red.cuenta(g,o);if(e.player&&!plan)this.sincroniza(g);return true;}ok=true;}else if(e.player)g.ui.toast('No cabe en la mochila');}
    if(!ok)return false;
    br.suelo.quita(o.id);if(g.net)Red.quita(g,o.id);
    for(const s of suelta)this.suelta(g,e,s);
    if(e.player&&!plan){sfx.click(2200,.6);if(o.k==='arma'||ACC[o.k]){g.ammo();g.equip();}this.sincroniza(g);}
    if(e.player&&OBJ[o.k]?.t==='raro'){g.p.raro=o.k;if(!plan)g.ui.toast(OBJ[o.k].n+' · pulsa Z para usarlo');}
    return true;},
  // tirar algo al suelo a los pies
  suelta(g,e,o){const br=g.br,a=rand(6.28),it={n:1,...o,id:Red.id(g),x:e.pos.x+Math.cos(a)*.5,y:g.w.suelo(e.pos.x,e.pos.y+.5,e.pos.z)+.02,z:e.pos.z+Math.sin(a)*.5};br.suelo.pon(it);if(g.net)Red.pon(g,it);return it;},
  // acciones desde la pantalla de inventario
  accion(g,que,arg){const p=g.p,inv=p.inv;if(!p.alive||p.fase||p.cae)return;
    if(que==='coge'){const o=g.br.suelo.todos.get(+arg);if(o&&Math.abs(o.y-p.pos.y)<1.8&&Math.hypot(o.x-p.pos.x,o.z-p.pos.z)<3.2)this.coge(g,p,o);}
    else if(que==='usa'){const k=arg;if(OBJ[k]?.t==='cura'||OBJ[k]?.t==='impulso')this.cura(g,p,k);else if(OBJ[k]?.t==='raro'){BRH.cierra(g);this.usaRaro(g,k);}else if(k==='gasolina')this.reposta(g);}
    else if(que==='tira'){const[k,n]=String(arg).split(':'),q=saca(inv,k,n==='todo'?1e9:Math.max(1,+n||1));if(q){this.suelta(g,p,MUN[k]?{k:'mun',m:k,n:q}:{k,n:q});this.sincroniza(g);}}
    else if(que==='arma'){const i=+arg,a=i===6?inv.pistola:inv.armas[i];if(!a)return;if(i===6)inv.pistola=null;else inv.armas[i]=null;this.suelta(g,p,{k:'arma',a});if(p.slot===i)p.slot=inv.armas[0]?0:inv.armas[1]?1:inv.pistola?6:2;g.ammo();g.equip();}
    else if(que==='prot'){const k=arg;if(k==='mochila'){if(!inv.mochila)return;const lv=inv.mochila;inv.mochila=0;this.suelta(g,p,{k:'mochila',lv});}else if(inv[k]){this.suelta(g,p,{k,lv:inv[k].lv,dur:inv[k].dur});inv[k]=null;}}
    else if(que==='quita'){const[i,h]=String(arg).split(':'),a=+i===6?inv.pistola:inv.armas[+i];if(!a||!a.cfg[h])return;const k=a.cfg[h];delete a.cfg[h];if(caben(inv,k,1))mete(inv,k,1);else this.suelta(g,p,{k,n:1});g.ammo();g.equip();}
    else if(que==='pon'){const[k,i]=String(arg).split(':'),a=+i===6?inv.pistola:inv.armas[+i];if(!a||!hay(inv,k)||!admite(a.id,k))return;const h=ACC[k];saca(inv,k,1);if(a.cfg[h])mete(inv,a.cfg[h],1);a.cfg[h]=k;g.ammo();g.equip();}
    this.sincroniza(g);},
  reposta(g){const p=g.p,v=p.veh||this.vehiculoCercaAny(g,p);if(!v){g.ui.toast('Acércate a un vehículo para echarle gasolina');return;}if(!saca(p.inv,'gasolina',1))return;v.gas=Math.min(100,v.gas+60);sfx.click(700,.8);g.ui.toast('Depósito: '+Math.round(v.gas)+' %');this.sincroniza(g);if(g.net)Red.gas(g,v);},
  vehiculoCercaAny(g,e){for(const v of g.br.veh)if(!v.roto&&Math.hypot(v.pos.x-e.pos.x,v.pos.z-e.pos.z)<4.5)return v;return null;},
  // lo que hay alrededor (para la pantalla de inventario)
  saquea(g,caja){
    const p=g.p,lista=caja.ids.map(id=>g.br.suelo.todos.get(id)).filter(Boolean);
    let equipo=false;
    // de una caja fuerte, el arma especial se coge siempre (deja en el suelo la que lleves en la mano)
    if(caja.fuerte)for(const o of lista)if(o.k==='arma'&&esPremio(o.a.id)&&this.coge(g,p,o)){equipo=true;g.ui.toast(WEAPONS[o.a.id].name+' en la mano');}
    const total=saquear(p.inv,lista,(o,plan)=>{
      const ok=this.coge(g,p,o,plan);
      if(ok&&(o.k==='arma'||ACC[o.k]))equipo=true;
      return ok;
    });
    if(equipo){g.ammo();g.equip();}
    if(total){this.sincroniza(g);sfx.click(2200,.6);}
    g.ui.toast(total?'Recogido · '+total:'Sin mejoras · Tab para revisar');
  },
  cajaCerca(g){
    const p=g.p.pos;
    let mejor=null,dist=2.6;
    for(const c of g.br.cajas){
      const d=Math.hypot(c.x-p.x,c.z-p.z);
      if(d<dist&&Math.abs(c.y-p.y)<1.5&&c.ids.some(id=>g.br.suelo.todos.has(id))){
        mejor=c;dist=d;
      }
    }
    return mejor;
  },
  objetos(g){const p=g.p;return g.br.suelo.cerca(p.pos.x,p.pos.z,3,o=>Math.abs(o.y-p.pos.y)<1.8);},
  // el objeto que se mira para cogerlo con F
  mirado(g){const p=g.p,c=g.cam,f=v0.set(0,0,-1).applyQuaternion(c.quaternion);let b=null,bs=1e9;
    for(const o of g.br.suelo.cerca(p.pos.x,p.pos.z,2.6,o=>Math.abs(o.y-p.pos.y)<1.9)){v1.set(o.x-c.position.x,o.y+.12-c.position.y,o.z-c.position.z);const d=v1.length();v1.divideScalar(d);const a=Math.acos(clamp(v1.dot(f),-1,1));const s=a*3+d*.25;if(a<.55&&s<bs){bs=s;b=o;}}
    if(!b){// lo mas cerca de los pies
      let bd=1.2;for(const o of g.br.suelo.cerca(p.pos.x,p.pos.z,1.2,o=>Math.abs(o.y-p.pos.y)<1.2)){const d=Math.hypot(o.x-p.pos.x,o.z-p.pos.z);if(d<bd){bd=d;b=o;}}}
    return b;},
  // ---------- teclas propias del modo: true si la tecla ya esta usada ----------
  tecla(g,code){const p=g.p,br=g.br;if(!br)return false;
    if(code==='Escape'&&br.libre){BRH.cierra(g);return true;}
    if(code==='Tab'){if(!p.cae)BRH.inventario(g);return true;}
    if(code==='KeyM'){BRH.mapa(g);return true;}
    if(code==='KeyB'){g.ui.toast('En Batalla real solo vale lo que encuentres');return true;}
    if(!p.alive){if(code==='Space'||code==='KeyF'){BRH.siguiente(g);return true;}if(code==='KeyT'){br.tercera=!br.tercera;g.ui.toast(br.tercera?'Viendo en tercera persona':'Viendo en primera persona');}return true;}
    if(g.state!=='play')return true;
    // colgado: Espacio suelta; F, curas y cocteles no (las armas si se cambian)
    if(br.montado){if(code==='Space'||code==='KeyF')usaDestino(g);return true;}
    if(p.globo){if(code==='Space'||code==='KeyF')Locuras.saltaGlobo(g);return true;}
    if(p.canon)return Canones.tecla(g,p,code);
    if(p.abd)return true;
    if(Estampida.tecla(g,p,code))return true;
    if(p.tiro){if(code==='Space'){this.sueltaTiro(g);return true;}if(code==='KeyF'||/^Digit[5-90]$/.test(code))return true;}
    if(code==='marcar'){
      if(br.libre||p.cae)return true;
      const marca=marcaMira(g);
      if(marca===undefined){g.ui.toast('Apunta al terreno para marcar');return true;}
      br.marca=marca;
      sfx.ui(1);
      g.ui.toast(marca?'Marca a '+Math.round(p.pos.distanceTo(marca))+' m':'Marca retirada');
      return true;
    }
    if(code==='KeyF'){
      if(p.fase==='avion'){if(this.sobreMapa(g,br.avion.pos)){this.salta(g,p);p.fase='caida';}else g.ui.toast('Espera a estar sobre la isla');return true;}
      if(p.fase==='caida'){if(p.caidaT>1.5)this.abre(g,p);return true;}
      if(p.fase)return true;
      if(p.veh){this.desmonta(g,p);return true;}
      if(p.cae)return true;
      if(juntoPuerta(br.bunker,p)){Eventos.abreBunker(g,p);return true;}
      if(usaDestino(g))return true;
      if(juntoBoton(g,p)){pulsa(g,p);return true;}
      if(br.mando){Eventos.libera(g,p);return true;}
      if(br.acceso)return true;
      if(Canones.tecla(g,p,code))return true; // cañón humano
      if(Tren.tecla(g,p))return true; // subir al tren
      if(Locuras.tecla(g,p))return true; // globos y ruletas
      if(this.compaCaido(g,p))return true; // se mantiene pulsada
      const torre=this.torreCerca(g,p);if(torre&&activa(torre,br.zona))return true; // tambien
      const fu=this.fuerteCerca(g,p);if(fu&&!fu.abierta)return true; // tambien
      const ti=this.tiroCerca(g,p);if(ti){this.engancha(g,ti);return true;}
      const caja=this.cajaCerca(g);
      if(caja){this.saquea(g,caja);return true;}
      const o=this.mirado(g),v=this.vehiculoCerca(g,p),pu=Puertas.mirada(g);
      if(pu&&!v&&(!o||pu.dm<Math.hypot(o.x-p.pos.x,o.z-p.pos.z))){Puertas.alterna(g,pu,p);return true;}
      if(v&&(!o||Math.hypot(o.x-p.pos.x,o.z-p.pos.z)>1.4)){this.monta(g,p,v);return true;}
      if(o){this.coge(g,p,o);return true;}
      if(v){this.monta(g,p,v);return true;}
      return true;}
    if(p.veh){const i={Digit1:0,Digit2:1,Digit3:2,Digit4:3}[code];if(i!=null&&i<p.veh.asientos.length&&!p.veh.asientos[i]){const v=p.veh;v.asientos[p.asi]=null;v.asientos[i]=p;p.asi=i;if(i===0){v.ultimoConductor=p;p.yaw=v.yaw+Math.PI;v.camYaw=v.yaw;}else if(!v.asientos[0])v.in={th:0,st:0,turbo:false,freno:true};if(g.net)Red.coche(g,p,v,i);}
      if(code==='KeyT'&&p.veh.T.aire&&p.asi===0){
        br.exterior=!br.exterior;p.pitch=-.17;p.yaw=p.veh.yaw+Math.PI;
        g.ui.toast(br.exterior?'Cámara exterior':'Cabina');return true;
      }
      if(code==='KeyH'&&p.asi===0){
        const v=p.veh;
        if(v.t==='policia'){v.sirena=!v.sirena;if(g.net)net.manda({t:'bsirena',i:v.id,on:v.sirena});}
        else sfx.claxon(v.pos);
      }return true;}
    if(p.fase)return true;
    if(code==='KeyZ'){const k=[p.raro,...RAROS].find(x=>x&&hay(p.inv,x));if(!k)return false;this.usaRaro(g,k);return true;}
    if(code==='Digit1'||code==='Digit2'){const i=code==='Digit1'?0:1;if(p.inv.armas[i]&&!p.cae){p.cura=null;g.swap(i);}return true;}
    if(code==='Digit3'){if(p.inv.pistola&&!p.cae){p.cura=null;g.swap(6);}return true;}
    if(code==='Digit4'){if(!p.cae){p.cura=null;g.swap(2);}return true;}
    if(code==='Digit5'){if(hay(p.inv,'molotov'))this.molotov(g,p);else g.ui.toast('No llevas cócteles incendiarios');return true;}
    if(code==='Digit6'){
      if(p.cura)return true;
      const orden=p.hp<50?['kit','botiquin','venda']:p.hp<65?['botiquin','venda','kit']:['venda','botiquin','kit'];
      const k=orden.find(k=>hay(p.inv,k)&&p.hp<OBJ[k].hasta);
      if(k)this.cura(g,p,k);
      else{// sin nada que curar: un potenciador (la bebida primero), asi no hace falta abrir la mochila
        const b=p.inv.imp<100?['bebida','analgesico','adrenalina'].find(x=>hay(p.inv,x)):null;
        if(b)this.cura(g,p,b);else g.ui.toast(p.hp>=100?(p.inv.imp>=100?'Salud y potenciador al máximo':'Salud completa · no llevas bebidas'):'Sin curas disponibles para tu nivel de salud');}
      return true;
    }
    const cura={Digit7:'venda',Digit8:'botiquin',Digit9:'kit',Digit0:null}[code];
    if(code in{Digit7:1,Digit8:1,Digit9:1,Digit0:1}){let k=cura;if(code==='Digit0')k=['adrenalina','analgesico','bebida'].find(x=>hay(p.inv,x))||null;if(!k||!hay(p.inv,k)){g.ui.toast('No llevas '+(k?OBJ[k].n.toLowerCase():'potenciadores'));return true;}this.cura(g,p,k);return true;}
    if(code==='KeyR'&&p.cura)return true;
    return false;},
  // ---------- coctel incendiario ----------
  molotov(g,e){if(!saca(e.inv,'molotov',1))return;if(e.player)this.sincroniza(g);const o=v0.set(e.pos.x,e.pos.y+(e.player?e.eye:1.5),e.pos.z).clone(),d=g.dirFrom(e.yaw,e.pitch+.15,0,V());
    const m=modeloObjeto('molotov');m.position.copy(o);g.w.scene.add(m);
    (g.br.fuegosV||(g.br.fuegosV=[])).push({m,p:o,v:d.multiplyScalar(15).add(v1.set(e.vel.x*.5,2,e.vel.z*.5)),by:e,t:0});if(e.player)e.toss=1;sfx.whiz(null);},
  fuegos(g,dt){const br=g.br;for(let i=(br.fuegosV||[]).length;i--;){const n=br.fuegosV[i];n.t+=dt;n.v.y-=15*dt;const sp=n.v.length(),d=v0.copy(n.v).divideScalar(sp),h=g.w.ray(n.p.x,n.p.y,n.p.z,d.x,d.y,d.z,sp*dt+.1);
      if(h<sp*dt+.1||n.t>4){n.p.addScaledVector(d,Math.min(h,sp*dt));n.m.removeFromParent();br.fuegosV.splice(i,1);(br.fuegos||(br.fuegos=[])).push({p:n.p.clone(),t:9,by:n.by,tick:0});sfx.boom(n.p);continue;}n.p.addScaledVector(n.v,dt);n.m.position.copy(n.p);n.m.rotation.x+=dt*8;}
    for(let i=(br.fuegos||[]).length;i--;){const f=br.fuegos[i];f.t-=dt;for(let k=0;k<5;k++)g.fx.spark.add(f.p.x+rand(-2.6,2.6),f.p.y+rand(0,.4),f.p.z+rand(-2.6,2.6),rand(-.3,.3),rand(1.5,3.5),rand(-.3,.3),3,1.1,.2,1,rand(.2,.45),rand(.25,.5),0,-.4);if(Math.random()<.4)g.fx.smoke.add(f.p.x+rand(-2,2),f.p.y+1,f.p.z+rand(-2,2),0,1.4,0,1.6,.2,.18,.16,.8,1.4,0,.3);
      if((f.tick-=dt)<=0){f.tick=.5;for(const e of g.ents)if(e.alive&&!e.fase&&Math.hypot(e.pos.x-f.p.x,e.pos.z-f.p.z)<3.2&&Math.abs(e.pos.y-f.p.y)<2)g.damage(e,6,f.by,false,f.p.clone(),{name:'Fuego'});}
      if(f.t<=0)br.fuegos.splice(i,1);}},
  // explosiones que tocan vehiculos
  explosion(g,p,s){
    // explosion junto al camion blindado con el jugador cerca: cuenta como suya para el oro
    const bv=g.br.blindado?.v;if(bv&&bv.pos.distanceTo(p)<(s.rad||6)+6&&g.p.alive&&g.p.pos.distanceTo(p)<150)Blindado.toca(g,bv,g.p);
    onda(g,p,s);
    const banco=g.br.G?.destinos?.find(d=>d.id===2);
    if(banco?.puerta&&Math.hypot(p.x-banco.x,p.y-banco.y-1,p.z-banco.z+4)<5)abreBanco(g);
    ruido(g.br.ruidos,p.x,p.z,g.t,OIDO.explosion,-1);
    for(const c of g.br.cobs||[]){if(c.rota)continue;const d=Math.hypot(c.x-p.x,c.y+.6-p.y,c.z-p.z),R=(s.rad||6.2)+1.2;if(d<R&&golpea(c,(s.dmg||150)*(1-d/R)*3,true))this.rompeCob(g,c);}},
  // disparos a un coche: cada uno cuenta los suyos y se lo dice al otro
  tiroCoche(g,v,s,by,p,rpg=false){
    if(!by||by.rem||by.aj||v.roto)return;
    const base=(s.dmg||20)*(s.pel?s.pel*.6:1)*(v.T.tanque?TANQUE.blindaje:1);
    // Mismo daño entero en el tirador y en los demás clientes.
    const q=v.t==='heli'?(rpg?v.T.hp:Math.round(base*2.5)):base;
    const parte=v.impacto(p);Blindado.toca(g,v,by);v.danoArma(g,q,by);g.fx.spark.add(p.x,p.y,p.z,0,1.5,0,3,1.6,.5,1,.12,.2);sfx.impact?.(p,'metal');if(g.net)Red.danoCoche(g,v,q,parte);},
  // al salir de la partida: sonidos, modelos y pantalla
  limpia(g){const br=g.br;if(!br)return;br.avion?.son?.stop();br.avion?.m?.removeFromParent();br.viento?.stop();for(const v of br.veh){v.so?.stop();v.so=null;}br.zona?.quita();br.suelo.limpia();for(const c of br.cajas)c.m.removeFromParent();for(const t of br.torres||[]){t.m.removeFromParent();for(const b of t.cajas)g.w.quita(b);}for(const f of br.fuertes||[]){f.m.removeFromParent();g.w.quita(f.caja);}br.tiroM?.removeFromParent();for(const b of br.tiroC||[])g.w.quita(b);for(const c of br.cobs||[]){c.m.removeFromParent();if(!c.rota)g.w.quita(c.caja);}if(g.p.tiro){this.para(g.p.tiro);g.p.tiro=null;}for(const R of br.rayos||[])for(const m of[R.nucleo,R.halo,R.chispas])m.removeFromParent();
    for(const e of g.ents){if(e.paraca){e.paraca.removeFromParent();e.paraca=null;}e.veh=null;e.cae=0;e.fase=null;e.caido=0;if(e.ch)e.ch.root.rotation.x=0;}
    for(const f of br.fuegosV||[])f.m.removeFromParent();for(const s of br.saltos||[]){s.m.removeFromParent();g.w.quita(s.caja);}for(const n of br.muelles||[])n.m.removeFromParent();for(const m of br.minas||[])m.m.removeFromParent();mueveRestos(g,Infinity);quitaDestinos(g);br.marcasSuelo?.removeFromParent();if(br.boton){br.boton.m.removeFromParent();g.w.quita(br.boton.caja);}g.p.escalaBR=1;g.p.ch.root.scale.setScalar(1);g.w.lunar=false;quitaLejania(g);Locuras.limpia(g);Canones.limpia(g);Faro.limpia(g);Tren.limpia(g);Eventos.limpia(g);BRH.limpia();Puertas.limpia();g.p.brVel=1;g.p.inv=null;g.brCaja=null;g.br=null;},
  // ---------- espectador ----------
  espectador(g,dt){const p=g.p,br=g.br;p.ch.root.visible=true;p.ch.update(dt,{pos:p.pos,yaw:p.dy||0,pitch:0,vel:CERO,ground:true,dead:true,deadF:p.df||1});const L=g.ents.filter(e=>e.alive&&e.team===p.team&&e!==p);let t=L.find(e=>e===br.mira)||L[0];
    if(!t&&g.riv?.alive)t=g.riv;if(!t&&p.killer?.alive)t=p.killer;if(!t){p.dt=(p.dt||0)+dt;g.deathCam(dt);return true;}br.mira=t;
    // primera persona (por defecto): la camara en sus ojos y mirando a donde mira; con T, por detras como antes
    for(const e of L)if(e!==t)e.ojos=false;t.ojos=!br.tercera;
    if(!br.tercera){const c=g.cam,ojo=t.player?(t.eye||1.6):(t.cr||t.crouch?1.05:1.55)+(t.cae?-1.1:0);c.position.set(t.pos.x-Math.sin(t.yaw)*.2,t.pos.y+ojo,t.pos.z-Math.cos(t.yaw)*.2);// un poco por delante de la cara
      p.yaw=t.yaw;p.pitch=clamp(t.pitch||0,-1.3,1.3);c.rotation.set(p.pitch,p.yaw,0,'YXZ');c.fov=S.set.fov||80;c.updateProjectionMatrix();c.updateMatrixWorld();
      listener(c.position,p.yaw,g.w);g.view={x:c.position.x,y:c.position.y,z:c.position.z};g.scoped=false;if(t.ch)t.ch.root.visible=false;return true;}
    const yaw=t.player?t.yaw:t.yaw;p.yaw=damp(p.yaw,yaw,3,dt);this.orbita(g,v0.set(t.pos.x,t.pos.y+1.5,t.pos.z),4.5,dt,.4);return true;}
};
