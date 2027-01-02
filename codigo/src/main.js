import {marcaMira} from './marcas.js';
import {Astral} from './astral.js';
import {Ra,RACHAS} from './rachas.js';
import {THREE,clamp,lerp} from './util.js';
import {initNoise,pbr,skyTexture,canvasTex,glowTex} from './textures.js';
import {World,glowMat,clearMats,GEO} from './world.js';
import {MAPS,ZOM,TIRO,ARENA,BRM} from './maps.js';
import {BR} from './br.js';
import {Game} from './game.js';
import {FX,weather} from './fx.js';
import {UI} from './ui.js';
import {Portada} from './portada.js';
import {Character,ponBorde} from './character.js';
import {precargaImportados} from './importados.js';
import {makeWeapon,WEAPONS} from './weapons.js';
import {S,save,cfg,aspecto,ASPECTOS} from './save.js';
import {Z} from './zombis.js';
import {C} from './campo.js';
import {uno} from './duelobot.js';
import {mapasPara,mapaPara} from './modos.js';
import {noche,acabado,suelo} from './atmosfera.js';
import {sombrasPersonajes,calientaSombras} from './sombras.js';
import {oclusion} from './oclusion.js';
import {Fa} from './faros.js';
import {Se} from './senuelo.js';
import {net,FUERA,EQ,CAMPOS} from './duelo.js';
import {musica} from './musica.js';
import {initAudio,setVol,suspend,vol,sfx,audioInfo,vigila,nodos} from './audio.js';
const $=q=>document.querySelector(q),canvas=$('#c'),wait=()=>new Promise(r=>{const c=new MessageChannel();requestAnimationFrame(()=>{c.port1.onmessage=r;c.port2.postMessage(0);});setTimeout(r,60);});
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',stencil:false});
R.toneMapping=THREE.ACESFilmicToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.autoClear=false;R.info.autoReset=false;
let gpu='desconocida';{const g=R.getContext(),x=g.getExtension('WEBGL_debug_renderer_info');gpu=(x&&g.getParameter(x.UNMASKED_RENDERER_WEBGL)||g.getParameter(g.RENDERER)||gpu).replace(/^ANGLE \([^,]+, |ANGLE Metal Renderer: |, Unspecified Version\)|\s*\(0x.*$| Direct3D.*$/g,'');}
const pm=new THREE.PMREMGenerator(R);
const app={gpu,thumbs:{},running:false,mi:0,dirty:false};let game,ui,fx,world,studio,scale=1,paused=false,sun;
function setLoad(t,p){$('#lt').textContent=t;$('#lb').style.transform=`scaleX(${p})`;}
const TIPS=['En Dominio naces cerca de las banderas que tienes: tomar una mueve tu salida.','En Capturar la bandera, solo puntúas si la tuya está en su sitio.','En Buscar y destruir, mantén F dentro de A o de B para poner la bomba.','En zombis empiezas con la P-19: la caja misteriosa te da un arma al azar por 950.','La Forja está en el metro: mejora el arma que llevas hasta tres veces.','En zombis, dispara a la cabeza: hace casi el triple de daño y da más oro.','Un zombi explosivo muerto entre los suyos se lleva a varios por delante.','Párate antes de disparar: corriendo, las balas no van donde apuntas.','Saca el cuchillo con el 3 para correr más.','Con Mayúsculas andas sin hacer ruido.','Pulsa V para matar de una cuchillada sin cambiar de arma.','En el campo de tiro puedes probar todas las armas antes de comprarlas.','Un tiro a la cabeza da 100 de oro; una baja normal, 50.','Haz daño con la Aether o la Vectra para cargar el núcleo y pulsa Q.','Pulsa T para ver a tu personaje mientras juegas.','El humo (G) también tapa la vista a los bots, a la torreta y al dron.','Si ves venir una cegadora, date la vuelta: de espaldas apenas deslumbra.','El silenciador evita que salgas en el radar de los rivales.','Pulsa B en cualquier momento: la partida se para mientras compras.'];
const loading=on=>{$('#load').classList.toggle('off',!on);if(on)$('#tip').textContent=TIPS[Math.random()*TIPS.length|0];};
// ---------- tamano y resolucion dinamica ----------
// densidad de dibujo: la de la pantalla (hasta 1,5). En pantallas normales (1x) con grafica dedicada se dibuja a 1,25
// para que se vea tan fino como en un portatil con pantalla retina; si la grafica no llega, la escala automatica lo baja
const DEDICADA=/nvidia|geforce|radeon|rtx|gtx|\barc\b/i.test(gpu),DENS=()=>Math.min(devicePixelRatio<1.25&&DEDICADA?1.25:devicePixelRatio,1.5);
function size(){const w=innerWidth,h=innerHeight;ponBorde(S.set.borde,w/h,h);const base=DENS()*(S.set.res||1);R.setPixelRatio(base*(S.set.res?1:scale));R.setSize(w,h,false);if(game){game.cam.aspect=game.vmCam.aspect=w/h;game.vmCam.updateProjectionMatrix();game.cam.updateProjectionMatrix();}const ph=h*R.getPixelRatio();glowMat().uniforms.h.value=ph*.6;fx?.height(ph*.6);if(world?.wx)world.wx.material.uniforms.h.value=ph*.6;}
addEventListener('resize',size);
let acc=0,fr=0,fpsT=0,fpsN=0,hold=0,last=0;
let skip=0;
// escala automatica: baja la resolucion solo si eso sube los fps. Si tras bajarla el fotograma tarda casi lo mismo,
// lo que frena es el procesador (en la Batalla real: bots, fisica, isla) y emborronar no sirve: vuelve y no prueba en un rato
let prueba=null,bloqueo=0;
function dyn(ms){if(skip-->0)return;acc+=ms;if(++fr<45)return;const a=acc/fr;acc=fr=0;hold--;bloqueo--;if(S.set.res||!app.running||document.hidden){prueba=null;return;}
  if(prueba){const p=prueba;prueba=null;if(a>p.a*.92){scale=p.s;bloqueo=45;hold=9;size();}return;}
  if(a>18.6&&scale>.7&&bloqueo<=0){prueba={a,s:scale};scale=Math.max(.7,scale-(a>26?.15:.08));hold=a>26?14:22;size();}
  else if(a<17.2&&scale<1&&hold<=0){scale=Math.min(1,scale+.07);hold=9;size();}}
// ---------- estudio: menu y armeria ----------
function makeStudio(){
  const sc=new THREE.Scene();const env=canvasTex(512,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#222838');q.addColorStop(.5,'#0d0f17');q.addColorStop(1,'#07070a');g.fillStyle=q;g.fillRect(0,0,w,h);const b=(x,y,W,H,c)=>{g.shadowColor=c;g.shadowBlur=26;g.fillStyle=c;g.fillRect(x,y,W,H);};b(40,40,90,34,'#ffffff');b(230,26,120,20,'#fff0dc');b(410,60,60,60,'#6fa8ff');b(170,100,26,70,'#ffc98a');b(330,110,22,60,'#3f78ff');});env.mapping=THREE.EquirectangularReflectionMapping;sc.environment=pm.fromEquirectangular(env).texture;sc.environmentIntensity=1.5;
  const k=new THREE.DirectionalLight('#ffe6c8',2.6);k.position.set(-2,3,-3);const r1=new THREE.DirectionalLight('#4a86ff',5);r1.position.set(3,2,3);const r2=new THREE.DirectionalLight('#3f6dff',2);r2.position.set(-3,1,3);sc.add(k,r1,r2);
  // en la armeria la camara mira desde el otro lado: esta luz da al arma de frente
  // la armeria usa un plato de foto neutro (paneles blancos sobre gris) para que se vean los materiales de verdad
  const plato=canvasTex(512,256,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#565b63');q.addColorStop(.48,'#2b2e33');q.addColorStop(.55,'#17181a');q.addColorStop(1,'#0c0c0d');g.fillStyle=q;g.fillRect(0,0,w,h);const b=(x,y,W,H,c)=>{g.shadowColor=c;g.shadowBlur=18;g.fillStyle=c;g.fillRect(x,y,W,H);};b(20,24,120,46,'#ffffff');b(200,16,150,30,'#fff8ee');b(400,30,90,60,'#eef4ff');b(158,86,20,70,'#ffe7c8');b(300,92,30,50,'#dfeaff');});plato.mapping=THREE.EquirectangularReflectionMapping;const envM=sc.environment,envA=pm.fromEquirectangular(plato).texture;
  const modo=arm=>{sc.environment=arm?envA:envM;sc.environmentIntensity=arm?1.15:1.5;k.color.set(arm?'#fff3e2':'#ffe6c8');r1.color.set(arm?'#dfe9ff':'#4a86ff');r1.intensity=arm?1.6:5;r2.color.set(arm?'#e8eeff':'#3f6dff');r2.intensity=arm?1.1:2;fr.intensity=arm?2.6:0;};
  const fr=new THREE.DirectionalLight('#fff4e6',0);fr.position.set(1.5,2.5,4);sc.add(fr);
  const st=new THREE.Group(),po=new Portada();st.add(po.g);sc.add(st);
  const ch=new Character(aspecto());st.add(ch.root);const pv=new THREE.Group();sc.add(pv);const cam=new THREE.PerspectiveCamera(30,1,.02,30);
  return{modo,sc,st,po,luces:[r1,r2],ch,pv,cam,fr,yaw:.35,pit:.08,vy:0,drag:false,idle:0};}
// cambia el aspecto: guarda, rehace el personaje del menu con su arma y los brazos para la proxima partida
app.aspecto=k=>{S.aspecto=ASPECTOS.includes(k)?k:'robot';save();const s=studio;if(s&&s.ch.kind!==aspecto()){s.st.remove(s.ch.root);s.ch=new Character(aspecto());s.st.add(s.ch.root);menuGun();}game?.brazos();net.saluda?.();};
app.profile=()=>{studio.yaw=.12;studio.pit=.09;studio.vy=0;};
app.preview=(id,c)=>{const P=studio.pv;
  if(P.userData.id!==id)app.profile();
  P.userData.id=id;
  P.clear();const g=makeWeapon(id,c);const b=new THREE.Box3().setFromObject(g),ce=b.getCenter(new THREE.Vector3());g.position.sub(ce);P.add(g);P.userData.size=b.getSize(new THREE.Vector3());P.userData.g=g;};
function menuGun(){const id=S.principalExtra||S.eq[0];studio.ch.setGun(makeWeapon(id,cfg(id),true));}
app.miniaturas=ids=>{
  const faltan=[...new Set(ids)].filter(id=>WEAPONS[id]&&!app.thumbs[id]);
  if(!faltan.length)return;
  const sc=studio.sc,T=new THREE.Group(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,10),visible=studio.pv.visible;sc.add(T);studio.pv.visible=false;R.setPixelRatio(1);R.setSize(336,124,false);studio.st.visible=false;studio.modo(true);R.setClearColor(0,0);
  const cv=document.createElement('canvas');cv.width=336;cv.height=124;const cx=cv.getContext('2d');for(const id of faltan){T.clear();const g=makeWeapon(id,{});
    if(['duales','claymore','balistico','c4'].includes(id))g.rotation.y=.72;
    if(id==='arco')g.rotation.x=1.1;
    const b=new THREE.Box3().setFromObject(g),c=b.getCenter(new THREE.Vector3());g.position.sub(c);T.add(g);const l=Math.max(b.max.z-b.min.z,(b.max.y-b.min.y)*2.71)*.53;cam.left=-l;cam.right=l;cam.top=l*.369;cam.bottom=-l*.369;cam.position.set(-3,.0,0);cam.lookAt(0,0,0);cam.updateProjectionMatrix();T.rotation.set(0,0,0);R.toneMappingExposure=2.6;R.clear();R.render(sc,cam);cx.clearRect(0,0,336,124);cx.drawImage(canvas,0,0);app.thumbs[id]=cv.toDataURL();}
  T.removeFromParent();studio.pv.visible=visible;R.toneMappingExposure=1;studio.st.visible=true;size();};
function drawStudio(dt){const s=studio,arm=ui.cur==='arm';s.st.visible=!arm;s.pv.visible=arm;R.setClearColor('#0b101e',1);R.clear();const w=innerWidth,h=innerHeight;s.modo(arm);R.toneMappingExposure=arm?1.55:1.05;
  if(!s.drag){s.yaw+=s.vy;s.vy*=.94;}
  if(arm){if(!['armas','especial','cuchillo'].includes(ui.tab))return;const e=$('#arm .visor');if(!e)return;const r=e.getBoundingClientRect();if(!r.width||!r.height)return;R.setViewport(r.left,h-r.bottom,r.width,r.height);R.setScissor(r.left,h-r.bottom,r.width,r.height);R.setScissorTest(true);R.setClearColor('#0b101e',1);R.clear();s.cam.aspect=r.width/r.height;s.cam.clearViewOffset();s.cam.near=.02;s.cam.far=30;s.cam.fov=28;const {x,y,z}=s.pv.userData.size;
    const depth=x+z*Math.abs(Math.sin(s.yaw));
    const height=y+depth*Math.abs(Math.sin(s.pit));
    s.cam.position.set(0,0,Math.max((z*Math.abs(Math.cos(s.yaw))+x*Math.abs(Math.sin(s.yaw)))/s.cam.aspect,height)*2.36+depth*.45);
    s.cam.lookAt(0,0,0);s.cam.updateProjectionMatrix();s.pv.rotation.set(s.pit,s.yaw+Math.PI/2,0,'XYZ');const c=s.pv.userData.g?.userData.charm;if(c)c.rotation.z=Math.sin(performance.now()*.002)*.12-s.vy*6;R.render(s.sc,s.cam);R.setScissorTest(false);R.setViewport(0,0,w,h);}
  else{s.ch.root.rotation.y=0;s.ch.update(dt,{pos:ZV,yaw:s.yaw-.1,pitch:0,vel:ZV,ground:true,menu:true});s.po.update(dt,s.cam,w,h,ui.vista,ui.tono,s.luces);R.render(s.sc,s.cam);}}
const ZV=new THREE.Vector3();
canvas.addEventListener('pointerdown',e=>{if(!app.running||paused)startDrag(e);});addEventListener('pointerdown',e=>{if(ui?.cur&&!e.target.closest('button,input,.li,.cu,.box'))startDrag(e);});
function startDrag(e){if(!studio)return;studio.drag=true;studio.lx=e.clientX;studio.ly=e.clientY;}addEventListener('pointermove',e=>{if(studio?.drag){const d=(e.clientX-studio.lx)*.008;studio.yaw+=d;studio.vy=d*.6;studio.pit=clamp(studio.pit+(e.clientY-studio.ly)*.005,-.9,.9);studio.lx=e.clientX;studio.ly=e.clientY;}});addEventListener('pointerup',()=>{if(studio)studio.drag=false;});
// ---------- cargar mapa ----------
async function loadMap(i){
  app.mi=i;const modo=i<ZOM&&(net.on?net.op.modo:S.tipo),d=app.def=modo?{...MAPS[i],mode:modo}:MAPS[i];loading(true);setLoad('Construyendo '+d.name,.15);await wait();await wait();
  if(world){fx.root.removeFromParent();for(const e of game.ents)e.ch?.root.removeFromParent();world.dispose();sun?.shadow.map?.dispose();world.env?.dispose();world.sky?.dispose();}
  if(d.Mundo){const km=net.on?net.op.km:S.set.brGue?S.set.grKm||2:S.set.brKm;d.km=km===4||km===2&&(net.on?net.op.gue:S.set.brGue)?km:km===2?4:8;}const w=world=d.Mundo?new d.Mundo(d,S.set.q):new World(d,S.set.q);w.build();setLoad('Calculando la luz',.45);await wait();for(const k in w.groups)if(k!=='luz'&&k!=='agua'&&k!=='lejos'){pbr(k);}await wait();w.finish();setLoad('Enseñando el mapa a los rivales',.7);await wait();w.nav();
  const s=w.scene,k=d.sky;w.sky=skyTexture(k);w.env=pm.fromEquirectangular(w.sky);s.background=w.sky;s.environment=w.env.texture;s.environmentIntensity=d.envI;game.vm.environment=w.env.texture;s.fog=new THREE.FogExp2(d.fog[0],d.fog[1]*.8);
  const v=w.sunDir=new THREE.Vector3(...k.sun).normalize();sun=new THREE.DirectionalLight(d.sunC,d.sunI);sun.position.copy(v).multiplyScalar(80);sun.castShadow=true;const c=sun.shadow.camera,H=Math.hypot(d.half.x,d.half.z)+2;c.left=-H;c.right=H;c.top=H;c.bottom=-H;c.near=1;c.far=160;const ms=[1024,2048,4096][S.set.q];sun.shadow.mapSize.set(ms,ms);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;sun.shadow.radius=2;s.add(sun,sun.target);const hemi=d.luz&&new THREE.HemisphereLight(d.luz[0],d.luz[1],d.luz[2]);if(hemi)s.add(hemi);
  // de dia el sol manda: menos relleno de cielo y mas luz directa, para que las sombras tengan peso
  if(d.mode!=='zom'&&!d.halo){sun.intensity*=1.15;if(hemi)hemi.intensity*=.66;s.environmentIntensity*=.86;}if(d.mode==='zom')noche(w,s,hemi);else if(d.id!=='isla'&&w.ray)s.add(suelo(w));
  w.wx=weather(...(d.part??['polvo','#ffffff']));s.add(w.wx);fx.attach(s);
  if(w.core){const au=new THREE.MeshStandardMaterial({color:'#c08a42',metalness:1,roughness:.3}),g=new THREE.Group();g.position.set(...w.core);const rs=[2.1,2.5,2.9].map((r,i)=>{const o=new THREE.Group();o.add(new THREE.Mesh(new THREE.TorusGeometry(r,.07,8,60),au));for(let q=0;q<8;q++){const m=new THREE.Mesh(new THREE.BoxGeometry(.2,.34,.12),q%2?au:new THREE.MeshBasicMaterial({color:'#4f9dff',toneMapped:false}));m.position.set(Math.cos(q*Math.PI/4)*r,Math.sin(q*Math.PI/4)*r,0);m.rotation.z=q*Math.PI/4;o.add(m);}g.add(o);return o;});const orb=new THREE.Mesh(new THREE.SphereGeometry(.85,24,18),new THREE.MeshBasicMaterial({color:'#5fa8ff',toneMapped:false}));g.add(orb);s.add(g);w.anim.push((t)=>{rs[0].rotation.set(t*.5,t*.7,0);rs[1].rotation.set(1+t*.35,-t*.45,0);rs[2].rotation.set(-t*.25,t*.3,.5);orb.scale.setScalar(1+Math.sin(t*2.4)*.05);});}
  if(w.dish){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:'#dfe6ec',metalness:.3,roughness:.5,side:THREE.DoubleSide});const q=new THREE.Mesh(new THREE.SphereGeometry(1.8,24,8,0,6.3,0,.8),m);q.rotation.x=-Math.PI/2-.35+Math.PI;q.position.set(0,.4,-1.4);const a=new THREE.Mesh(new THREE.BoxGeometry(.5,1.1,.5),m);g.add(q,a);g.position.set(...w.dish);s.add(g);w.anim.push(t=>g.rotation.y=t*.4);}
  setLoad('Preparando las armas',.88);await wait();
}
// 1 contra 1: cargar el mapa y esperar a que los dos esten listos
// pantalla completa al empezar; en ella Chrome y Edge dejan que el juego se quede las teclas, asi Ctrl+W (agacharse
// y andar) ya no cierra la pestaña ni saca el aviso de salir. Esc se mantiene pulsado un momento para salir.
let avisoCtrl=false;
const completa=()=>{document.documentElement.requestFullscreen?.().catch(()=>{});};
const TECLAS=['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyR','KeyF','KeyT','KeyN','KeyC','KeyV','KeyB','KeyM','KeyG','KeyZ','KeyX','Tab','Space','Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7'];
// al entrar o salir de pantalla completa el navegador suelta el raton: se vuelve a capturar si se esta jugando
let fsT=-1e9;document.addEventListener('fullscreenchange',()=>{fsT=performance.now();try{if(document.fullscreenElement)navigator.keyboard?.lock?.(TECLAS).catch(()=>{});else navigator.keyboard?.unlock?.();}catch{}
  setTimeout(()=>{if(app.running&&!paused&&!document.pointerLockElement&&!game?.br?.libre)lock();},60);});
app.completa=completa;app.duelo=async i=>{initAudio();app.net=net;completa();await begin(i,false,true);};
app.despausa=()=>{paused=false;};
// el rival se ha ido a mitad de partida, o el anfitrion vuelve a la sala
app.aSala=()=>{if(game.br)BR.limpia(game);if(game.z)Z.cobra(game);app.running=false;paused=false;ui.g=null;game.net=null;net.estado='sala';net.rival&&(net.listo=net.elListo=false);document.exitPointerLock?.();menuGun();ui.duelo();};
app.cortado=()=>{net.motivo='ido';app.aSala();};
let cargando=false;
async function begin(i,keep,duelo){
  if(cargando)return;
  const partida=net.sm;
  cargando=true;
  app.running=false;
  try{
    await loadMap(i);
    if(duelo&&(!net.on||net.sm!==partida))return;
    game.start(world,app.def,keep);
    scale=Math.min(scale,1);size();R.shadowMap.needsUpdate=true;
    game.update(.001);
    setLoad('Preparando los gráficos',.92);await wait();
    // solo adelanta trabajo: si falla o tarda demasiado, los graficos se preparan al dibujar
    // lo oculto tambien se prepara (si no, cada cosa que aparece luego congela la imagen al compilar su shader);
    // en la isla ademas se monta de antemano una zona de cada tipo (pueblo, base, granja, puente)
    world.precalienta?.(game.cam.position);const ocultos=[];for(const r of[world.scene,game.vm])r.traverse(o=>{if(!o.visible){ocultos.push(o);o.visible=true;}});
    await Promise.race([Promise.all([R.compileAsync(world.scene,game.cam),R.compileAsync(game.vm,game.vmCam)]).catch(e=>console.warn('compileAsync',e)),new Promise(r=>setTimeout(r,20000))]);
    // y se dibuja todo una vez, sin recortar por la camara, en una imagen pequena que no se ve: el primer dibujo de cada
    // personaje con huesos tambien cuesta, y en la Batalla real llegaba justo cuando los bots saltaban del avion
    if(world.precalienta){const rt=new THREE.WebGLRenderTarget(64,64),fc=[];world.scene.traverse(o=>{if(o.frustumCulled&&(o.isSkinnedMesh||o.isInstancedMesh)){fc.push(o);o.frustumCulled=false;}});
      try{R.setRenderTarget(rt);R.shadowMap.needsUpdate=true;R.render(world.scene,game.cam);calientaSombras(R,world.scene,game.cam);}catch(e){console.warn('precalienta',e);}finally{R.setRenderTarget(null);for(const o of fc)o.frustumCulled=true;rt.dispose();}}
    for(const o of ocultos)o.visible=false;
    if(duelo&&(!net.on||net.sm!==partida))return;
    setLoad('Dibujando el mapa',.97);await wait();
    drawGame();setLoad('Listo',1);await wait();
    if(duelo&&(!net.on||net.sm!==partida))return;
    R.shadowMap.needsUpdate=true;drawGame();
    app.running=true;paused=false;skip=150;acc=fr=0;
    // segunda pasada de shaders al segundo de empezar, cuando ya existen bots, terreno cercano y hierba: en la Batalla real
    // el avion iba a tirones porque cada cosa nueva compilaba el suyo al aparecer. compileAsync no bloquea con el driver en paralelo
    if(world.precalienta){const w=world,pasa=()=>{if(!app.running||world!==w)return;const o=[];w.scene.traverse(q=>{if(!q.visible){o.push(q);q.visible=true;}});R.compileAsync(w.scene,game.cam).catch(()=>{});for(const q of o)q.visible=false;};for(const t of[250,1500,4000])setTimeout(pasa,t);}
    // Cada zona nueva de la isla sale oculta hasta tener sus shaders listos y sus texturas subidas (una por fotograma):
    // al mirar el mapa desde el avion, cada zona que aparecia congelaba la imagen al compilarse a la vez que se dibujaba
    if(world.precalienta){const w=world,cola=[];
      const sube=()=>{if(world!==w)return;const n=performance.now();while(cola.length&&performance.now()-n<4){const[t,f]=cola[0];if(t){R.initTexture(t);cola.shift();}else{cola.shift();f();}}requestAnimationFrame(sube);};requestAnimationFrame(sube);
      w.alMontar=grp=>{grp.userData.listo=false;grp.visible=true;const p=R.compileAsync(grp,game.cam,w.scene);grp.visible=false;const tex=new Set();grp.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k of['map','normalMap','roughnessMap','aoMap','metalnessMap','emissiveMap','alphaMap'])if(m[k]&&!m[k].__subida){m[k].__subida=1;tex.add(m[k]);}});
        p.catch(()=>{}).then(()=>{for(const t of tex)cola.push([t]);cola.push([null,()=>{grp.userData.listo=true;}]);});};}
    if(!duelo)ui.show(null);
  }catch(error){
    console.error('Error al cargar la partida',error);
    app.running=false;paused=false;ui.g=null;
    if(duelo)throw error;
    ui.menu();
    ui.toast('No se pudo cargar la partida. '+String(error.message||error).slice(0,120));
    return;
  }finally{
    cargando=false;loading(false);
  }
  if(!duelo)lock();
}
function drawGame(){
  const clip=game.killcam.clip;
  R.toneMappingExposure=app.def.exp*Ra.luz();
  R.clear();
  fx.root.visible=!clip||clip.played||clip.final;
  // la escena se dibuja hasta tres veces (sombra de personajes, imagen y rincones): se recoloca una sola vez por fotograma
  const sc=world.scene,au=sc.matrixWorldAutoUpdate;sc.updateMatrixWorld();sc.matrixWorldAutoUpdate=false;
  // desde el avion (o muy alto en la caida) no se ven ni la sombra de los personajes ni la de los rincones: no se calculan
  const alto=game.br&&(game.p.fase==='avion'||game.cam.position.y>260);
  sombrasPersonajes(R,sc,game.cam,alto?null:world.sunDir);
  R.render(sc,game.cam);
  // sombra de rincones en todos los mapas (antes solo en el battle royale); en los pequenos, mas cerrada
  if(!alto)oclusion(R,sc,game.cam,game.br?{radio:1.1,lejos:90}:{radio:.9,lejos:55,fuerza:1.35});
  sc.matrixWorldAutoUpdate=au;
  fx.root.visible=true;
  if(!clip&&game.vmShow&&game.p.alive){
    R.clearDepth();
    R.render(game.vm,game.vmCam);
  }
  if(game.z)acabado(R,game.t);else if(game.br)acabado(R,game.t,1);
}
// ---------- flujo ----------
const lock=()=>{setTimeout(()=>{if(app.running&&!paused&&!document.pointerLockElement&&!game?.br?.libre&&game?.state!=='end'&&!app.test)ui.toast?.('Haz clic para apuntar');},1500);try{const p=canvas.requestPointerLock({unadjustedMovement:true});p?.catch?.(()=>{try{canvas.requestPointerLock()?.catch?.(()=>needClick());}catch{needClick();}});}catch{needClick();}};
// al cerrar la mochila o el mapa el navegador a veces no deja volver a coger el raton (sobre todo si se cierra con Esc):
// entonces no se pausa, se pide un clic y con ese clic se vuelve a apuntar
const reciente=()=>game?.br&&performance.now()-(game.br.cerrado||-1e9)<2500;
const pideClic=()=>{game.keys={};ui.toast?.('Haz clic para volver a apuntar');};
const needClick=()=>{if(app.running&&!document.pointerLockElement&&!paused&&game.state!=='end'&&!app.test&&!game.br?.libre){if(reciente())return pideClic();paused=true;ui.pause();}};
app.play=i=>{if(net.sala)net.sal();if(i<ZOM)i=mapaPara(S.tipo,i);initAudio();completa();begin(i,false);};app.next=()=>app.mi===ZOM?begin(ZOM,false):begin(app.siguiente(),true);app.repite=()=>begin(app.mi,true);app.siguiente=()=>{const L=mapasPara(S.tipo),i=L.findIndex(([j])=>j===app.mi);return L[(i+1)%L.length][0];};
app.resume=()=>{paused=false;ui.show(null);suspend(false);lock();};
// menu del campo de tiro: elegir prueba y ver marcas
app.campo=()=>{paused=true;game.keys={};document.exitPointerLock?.();ui.campo();};app.tiro=()=>app.play(TIRO);app.br=()=>{S.set.brGue=0;app.play(BRM);};app.guerra=()=>{S.set.brGue=1;app.play(BRM);};app.franco=()=>{S.set.brGue=2;app.play(BRM);};app.uno=()=>app.play(ARENA+uno().map);app.prueba=m=>{C.modo(game,m);game.campo.res=null;app.resume();};
app.quit=()=>{if(game.br)BR.limpia(game);if(net.sala)net.sal();if(game.z)Z.cobra(game);app.running=false;paused=false;ui.g=null;menuGun();studio.yaw=.35;ui.menu();document.exitPointerLock?.();};
app.openArmory=()=>{app.from=!app.running?(ui.cur==='duelo'?'duelo':'menu'):game.state==='end'?'end':'game';if(app.running){paused=true;game.keys={};document.exitPointerLock?.();}ui.pr=ui.clase=null;ui.tab='armas';ui.sel=app.running?game.eq()[game.p.slot]||game.eq()[0]:EQ()[0];if(ui.sel==='cuchillo')ui.sel=game.eq()[0];app.profile();ui.armory();};
app.closeArmory=()=>{if(app.dirty&&app.running){game.equip(false);}app.dirty=false;if(app.from==='menu'){menuGun();studio.yaw=.35;ui.menu();}else if(app.from==='duelo'){menuGun();studio.yaw=.35;ui.duelo();}else if(app.from==='uno'){menuGun();studio.yaw=.35;ui.duelobot();}else if(app.from==='end'){ui.show('end');}else app.resume();};
app.applySettings=()=>{setVol(S.set.vol);size();};
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&app.running&&!paused&&game.state!=='end'&&!app.test&&!game.br?.libre){if(performance.now()-fsT<1500){lock();return;}if(reciente())return pideClic();paused=true;game.keys={};ui.pause();}});
// en cualquier modo: si el juego se quedo sin el raton (el navegador no lo dio al empezar, p. ej. al entrar en pantalla completa),
// un clic en la partida lo vuelve a coger
addEventListener('pointerdown',e=>{if(app.running&&!paused&&!game.br?.libre&&!document.pointerLockElement&&!e.target.closest?.('button,#pau,#brfin'))lock();});
addEventListener('blur',()=>{if(game)game.keys={};});
addEventListener('mousemove',e=>{if(document.pointerLockElement&&app.running&&!paused&&Math.abs(e.movementX)<400&&Math.abs(e.movementY)<400)game.look(e.movementX,e.movementY);});
function marcar(){
  if(game.br)return BR.tecla(game,'marcar');
  if(!game.net||!net.juntos||!game.p.alive||game.p.caido||game.state!=='play')return;
  const m=marcaMira(game);
  if(m===undefined)return ui.toast('Apunta al escenario para marcar');
  game.marca=m;
  net.manda({t:'marca',sm:net.sm,p:m?[m.x,m.y,m.z]:null});
  sfx.ui(1);
}
addEventListener('mousedown',e=>{if(!app.running||paused||!document.pointerLockElement)return;if(e.button===1||e.button===3){
  const equipo=game.br||(game.net&&net.juntos);
  if(e.button===3&&!equipo)return;
  e.preventDefault();
  if(equipo&&(e.button===3||!e.shiftKey))marcar();
  else game.habilidad();
  return;
}if(e.button===0)game.keys.M1=true;if(e.button===2)game.keys.M2=true;});addEventListener('mouseup',e=>{if(!game)return;if(e.button===0)game.keys.M1=false;if(e.button===2)game.keys.M2=false;});addEventListener('contextmenu',e=>e.preventDefault());
// un gesto en el panel tactil manda decenas de avisos seguidos: cuenta como un solo cambio de arma
let rueda=-1e9;addEventListener('wheel',e=>{const seguido=e.timeStamp-rueda<150;rueda=e.timeStamp;if(!seguido&&e.deltaY&&app.running&&!paused&&!game.br?.libre)game.swap(game.p.slot===2?game.p.ant||0:game.p.slot===1||game.p.slot===5?0:1);},{passive:true});
// Ctrl + W puede cerrar la pestaña al avanzar agachado en el navegador.
if(FUERA)addEventListener('beforeunload',e=>{
  if(net.on){e.preventDefault();e.returnValue=true;}
});
addEventListener('keydown',e=>{if(['Tab','Space','ArrowUp','ArrowDown'].includes(e.code)&&app.running)e.preventDefault();if(app.running&&e.ctrlKey&&e.code!=='ControlLeft')e.preventDefault();if(app.running&&e.code==='ControlLeft'&&!document.fullscreenElement&&!avisoCtrl){avisoCtrl=true;ui?.toast?.('Agáchate con C: fuera de pantalla completa, Ctrl + W cierra la pestaña');}if(!app.running&&ui&&ui.cur!=='arm')return ui.tecla(e);if(e.repeat)return;
  if(ui?.cur==='arm'){if(e.code==='KeyB'||e.code==='Escape')app.closeArmory();return;}if(!app.running||paused)return;
  // Esc sin el raton cogido (en pantalla completa el navegador no lo usa para soltarlo): abre la pausa igualmente
  if(e.code==='Escape'&&!document.pointerLockElement&&!game.br?.libre&&game.state!=='end'){paused=true;game.keys={};ui.pause();return;}
  if(!game.br?.libre)game.keys[e.code]=true;// con la mochila o el mapa abiertos no se anda
  if(game.br&&BR.tecla(game,e.code))return;
  if(game.z&&/^Digit[4567]$/.test(e.code)){if(!game.p.caido)Astral.tecla(game,+e.code[5]);return;}
  const racha=Object.keys(RACHAS).find(k=>e.code==='Digit'+RACHAS[k].tecla);if(racha)return Ra.usa(game,racha);
  switch(e.code){case'Digit1':game.swap(0);break;case'Digit2':game.swap(1);break;case'Digit3':game.swap(2);break;case'KeyE':game.pideNade();break;case'KeyV':game.melee();break;case'KeyQ':game.overload();break;case'KeyY':game.inspecciona();break;case'KeyT':game.setThird(!game.third);break;case'KeyF':game.usa();break;case'KeyG':if(game.z)Fa.cambia(game);else game.pideNade('humo');break;case'KeyX':if(!game.z)game.pideNade('ciega');break;case'KeyZ':Se.tira(game);break;case'KeyB':if(game.z)ui.toast('En zombis, las armas se compran en los puestos');else if(game.state!=='end')app.openArmory();break;}});
addEventListener('keyup',e=>{if(game)game.keys[e.code]=false;});addEventListener('beforeunload',save);
let ready=false;
function loop(now){requestAnimationFrame(loop);const ms=now-last;last=now;if(!ready||!$('#load').classList.contains('off'))return;const dt=clamp(ms/1000,.001,.05);R.info.reset();
  if(app.running&&(!paused||game.net)){if(!app.test){if(!net.reconectando)tick(dt);if(ui.cur==='arm')drawStudio(dt);else drawGame();}dyn(ms);fpsT+=ms;fpsN++;if(fpsT>500){$('#fps').textContent=Math.round(fpsN*1000/fpsT)+' fps · '+Math.round(R.getPixelRatio()/DENS()*100)+' %'+(game.net?' · red '+net.ms+' ms':'');fpsT=fpsN=0;}}
  else if(ui.cur==='arm'||!app.running)drawStudio(dt);}
function tick(dt){const d=dt*(game.slow||1);game.slow=game.state==='end'&&!game.killcam.clip?Math.max(.12,game.slow-dt*.05):1;game.update(d);world.wx.material.uniforms.T.value=game.t;world.wx.material.uniforms.cam.value.copy(game.cam.position);ui.frame(dt);}
(async()=>{setLoad('Mezclando texturas',.1);loading(true);await Promise.all([precargaImportados(),Promise.all(['600 20px "Saira Condensed"','700 20px "Saira Condensed"','400 20px Saira','600 20px Saira'].map(f=>document.fonts.load(f))).catch(()=>{})]);await wait();initNoise();vol.v=S.set.vol;setLoad('Forjando la Aether',.4);await wait();fx=new FX();studio=makeStudio();ui=new UI(app);game=new Game(R,fx,ui);app.game=game;size();await wait();setLoad('Montando la armería',.7);menuGun();await wait();net.app=app;ui.menu();drawStudio(.016);ready=true;setLoad('Listo',1);await wait();loading(false);if(FUERA){if(sessionStorage.getItem('entra')){sessionStorage.removeItem('entra');net.abre();}ui.duelo();}else net.conecta();})().catch(e=>{setLoad('No ha podido arrancar: '+e.message,0);console.error(e);});
setInterval(()=>{if(app.running&&!paused&&!document.hidden)vigila();},500);
// en una partida en red la pestana escondida no puede pararse: el navegador deja de dar fotogramas, asi que aqui se sigue
// simulando a trozos de 50 ms (sin dibujar) para ir a la par que el otro jugador
let fondo=0;setInterval(()=>{if(!document.hidden||!ready||!app.running||!game?.net||net.reconectando||app.test){fondo=0;return;}const n=performance.now();if(!fondo){fondo=n;return;}
  let t=Math.min(5,(n-fondo)/1000);fondo=n;while(t>1e-3){const d=Math.min(.05,t);tick(d);t-=d;}},250);
// suena en los menus y se apaga al cargar o jugar una partida; con la ventana escondida, tambien
setInterval(()=>musica(ready&&!app.running&&!document.hidden&&$('#load').classList.contains('off'),ui?.tono),200);
requestAnimationFrame(loop);
// acceso para pruebas automaticas
Object.assign(app,{BR,Ra,MAPS,net,lock,Z,sfx,audioInfo,nodos,initAudio,suspend,S,R,begin,tick,drawGame,drawStudio,ui:()=>ui,world:()=>world,studio:()=>studio,setPaused:v=>paused=v});app.mk=(id,c={})=>makeWeapon(id,c,true);window.AETHER=app;
