// La zona: un circulo que se cierra por fases y quema a quien se queda fuera.
// Tambien la zona roja (un bombardeo en un trozo del mapa) y los suministros que caen del cielo.
// En partidas entre dos, lo decide el anfitrion y se lo manda al invitado (brred.js).
import {THREE,clamp,lerp,rand} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {AGUA} from './isla.js';
import {suministro} from './botin.js';
// [espera antes de cerrar, segundos que tarda en cerrar, tamaño del siguiente respecto al actual, daño por segundo fuera]
// Tiempos parecidos a los de PUBG: ~31 min de zona en el mapa grande (~19 min en el de 4 km)
export const FASES=[[120,270,.55,.4],[150,180,.55,.6],[120,150,.5,.8],[120,120,.5,1.5],[100,90,.5,3],[90,60,.5,5],[60,50,.5,8],[60,40,.4,11],[40,40,.01,14]];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const ANTES=60; // segundos desde el salto hasta que se marca el primer circulo

function muro(){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{t:{value:0},dentro:{value:1}},
  vertexShader:`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float t;uniform float dentro;varying vec2 vU;varying vec3 vW;void main(){float r=sin((vW.x+vW.z)*.08+vW.y*.05-t*1.5)*.5+.5;float b=smoothstep(.0,.08,vU.y)*(1.-smoothstep(.75,1.,vU.y));
    float l=pow(abs(sin(vW.y*.35-t*2.)),18.)*.35;vec3 c=mix(vec3(.12,.32,.95),vec3(.45,.7,1.),r*.5+l);float d=distance(cameraPosition.xz,vW.xz);float f=mix(1.,smoothstep(1600.,150.,d),dentro);gl_FragColor=vec4(c,(.2+r*.08+l)*b*f*mix(.6,1.,dentro));}`});
  const g=new THREE.CylinderGeometry(1,1,1,160,1,true);g.translate(0,.5,0);const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;o.userData.keep=1;return o;}
// humo rojo de una bengala o de un suministro
function humo(g,p,col){g.fx.smoke.add(p.x+rand(-.4,.4),p.y+.4,p.z+rand(-.4,.4),rand(-.3,.3),rand(5,7),rand(-.3,.3),col[0],col[1],col[2],.9,rand(2,3),rand(6,8),0,.65);}
function paracaidasCaja(){const g=new THREE.Group(),c=new THREE.Mesh(new THREE.BoxGeometry(1.4,1.1,1.4),new THREE.MeshStandardMaterial({color:'#b8432e',roughness:.7}));c.position.y=.55;g.add(c);
  const f=new THREE.Mesh(new THREE.BoxGeometry(1.45,.18,1.45),new THREE.MeshStandardMaterial({color:'#e8e2d0',roughness:.6}));f.position.y=.85;g.add(f);
  const p=new THREE.Mesh(new THREE.SphereGeometry(3,16,6,0,Math.PI*2,0,1.1),new THREE.MeshStandardMaterial({color:'#e9e4da',roughness:.8,side:THREE.DoubleSide}));p.scale.set(1,.5,1);p.position.y=6;p.name='tela';g.add(p);
  const P=[];for(const[x,z]of[[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])P.push(x,1.1,z,x*3.6,5.3,z*3.6);const l=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(P,3)),new THREE.LineBasicMaterial({color:'#333'}));l.name='tela';g.add(l);
  g.traverse(o=>{o.userData.keep=1;if(o.isMesh)o.castShadow=true;});return g;}

export class Zona{
  constructor(g){this.g=g;const br=g.br,S=br.G.S,k=br.km===4?.6:1;this.k=k;this.S=S;
    this.fase=-1;this.modo='antes';this.t=ANTES+(br.avion?br.avion.dur*.35:40);this.T=this.t;
    this.c={x:0,z:0,r:S*.75};this.a={...this.c};this.n=null;this.dps=0;this.tick=0;this.rojas=[];this.cajas=[];this.rojaT=rand(110,170);this.cajaT=rand(35,55)*k;
    this.m=muro();g.w.scene.add(this.m);this.pinta();this.r=br.r;this.manda=!g.net||net.host;}
  // un punto de tierra dentro de un circulo
  tierra(cx,cz,r){const w=this.g.w;for(let i=0;i<60;i++){const a=this.r()*6.283,d=Math.sqrt(this.r())*r,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;if(Math.abs(x)<this.S/2-80&&Math.abs(z)<this.S/2-80&&w.h(x,z)>AGUA+1)return{x,z};}return{x:cx,z:cz};}
  siguiente(){const c=this.c,f=FASES[this.fase],nr=this.fase<0?this.S*(this.k<1?.3:.27):c.r*f[2],p=this.tierra(c.x,c.z,Math.max(0,c.r-nr)*.9);return{x:p.x,z:p.z,r:nr};}
  // empieza la fase i: marca el siguiente circulo y espera
  fija(i,n,t){this.fase=i;this.modo='espera';this.n=n;this.a={...this.c};this.T=this.t=t??FASES[i][0]*this.k;this.dps=i>0?FASES[i-1][3]:0;
    const g=this.g;if(i===0)g.ui.toast('Se ha marcado la zona segura · mira el mapa (M)');else g.ui.toast('Nueva zona segura · cierra en '+Math.round(this.t)+' s');sfx.beep(true);}
  cierra(){this.modo='cierre';this.T=this.t=FASES[this.fase][1]*this.k;this.a={...this.c};this.dps=FASES[this.fase][3];this.g.ui.toast('¡La zona se está cerrando!');sfx.beep(false);}
  dentro(x,z,m=0){return Math.hypot(x-this.c.x,z-this.c.z)<this.c.r-m;}
  // a cuanto queda de la zona segura (la siguiente si ya se ha marcado)
  meta(){return this.n||this.c;}
  update(dt){const g=this.g;this.t-=dt;
    if(this.manda){
      if(this.modo==='antes'&&this.t<=0){this.fija(0,this.siguiente());this.envia();}
      else if(this.modo==='espera'&&this.t<=0){this.cierra();this.envia();}
      else if(this.modo==='cierre'){if(this.t<=0){this.c={...this.n};if(this.fase+1<FASES.length){this.fija(this.fase+1,null);this.n=this.siguiente();}else{this.modo='fin';this.n=null;}this.envia();}}
      // zona roja y suministros
      if(this.fase>=0&&this.fase<7&&(this.rojaT-=dt)<=0){this.rojaT=rand(140,220)*this.k;const R=this.k<1?120:180,p=this.tierra(this.c.x,this.c.z,this.c.r*.8);this.roja(p.x,p.z,R);g.net&&this.envia({t:'bzr',x:Math.round(p.x),z:Math.round(p.z),r:R});}
      if(this.fase>=0&&this.fase<7&&(this.cajaT-=dt)<=0){this.cajaT=rand(115,155)*this.k;const n=this.meta(),p=this.tierra(n.x,n.z,n.r*.8);this.suministro(p.x,p.z);}}
    if(this.modo==='cierre'){const f=1-clamp(this.t/this.T,0,1);this.c.x=lerp(this.a.x,this.n.x,f);this.c.z=lerp(this.a.z,this.n.z,f);this.c.r=lerp(this.a.r,this.n.r,f);}
    this.pinta();
    // quema a quien este fuera: cada ordenador a los suyos
    if((this.tick-=dt)<=0){this.tick=1;const d=this.modo==='antes'?0:this.dps||FASES[0][3]*.5;if(d>0&&this.fase>=0)for(const e of g.ents){if(!e.alive||e.fase||e.rem||e.aj)continue;if(!this.dentro(e.pos.x,e.pos.z)){const q=e.cae?d*.6:d;g.damage(e,q,null,false,e.pos.clone(),{name:'Zona',sil:1});if(e.player)g.ui.toast('¡Estás fuera de la zona!');}}}
    this.rojasPaso(dt);this.cajasPaso(dt);}
  pinta(){const c=this.c,m=this.m,p=this.g.cam.position;m.position.set(c.x,-60,c.z);m.scale.set(Math.max(1,c.r),1400,Math.max(1,c.r));m.material.uniforms.t.value=this.g.t;m.material.uniforms.dentro.value=this.dentro(p.x,p.z)?1:0;m.visible=this.modo!=='antes'&&c.r<this.S*.7;}
  // ---------- zona roja ----------
  roja(x,z,r){const g=this.g;this.rojas.push({x,z,r,t:-8,fin:26,sig:0});const p=g.p;if(Math.hypot(p.pos.x-x,p.pos.z-z)<r+150)g.ui.toast('¡Zona roja! Ponte a cubierto o sal de ella');else g.ui.toast('Zona roja en el mapa');sfx.beep(false);}
  rojasPaso(dt){const g=this.g;for(let i=this.rojas.length;i--;){const R=this.rojas[i];R.t+=dt;if(R.t>R.fin){this.rojas.splice(i,1);continue;}if(R.t<0)continue;
      if((R.sig-=dt)<=0){R.sig=rand(.12,.32);const a=rand(6.283),d=Math.sqrt(Math.random())*R.r,x=R.x+Math.cos(a)*d,z=R.z+Math.sin(a)*d,y=g.w.suelo(x,600,z);this.proyectil(V(x,y+.2,z));}}}
  // cae un obus: hace daño a los de este ordenador
  proyectil(p){const g=this.g,d=g.cam.position.distanceTo(p);if(d<700){g.fx.boom(p,false,null);if(d<380)sfx.boom(p);g.p.shake=Math.min(2,g.p.shake+Math.max(0,(30-d)*.05));}
    for(const e of g.ents){if(!e.alive||e.fase||e.rem||e.aj)continue;const q=Math.hypot(e.pos.x-p.x,e.pos.z-p.z),dy=Math.abs(e.pos.y-p.y);if(q>8||dy>6)continue;
      // bajo techo no llega
      if(g.w.ray(e.pos.x,e.pos.y+1.6,e.pos.z,0,1,0,40)<40)continue;g.damage(e,clamp(260*(1-q/8),15,200),null,false,p,{name:'Zona roja'});}}
  // ---------- suministros ----------
  suministro(x,z,L,id){const g=this.g,y=g.w.suelo(x,900,z),m=paracaidasCaja();const c={x,z,y,alto:y+380,m,L:L||suministro(Math.random),id:id??(Math.random()*1e9|0),humo:0};m.position.set(x,c.alto,z);g.w.scene.add(m);this.cajas.push(c);
    if(this.manda&&g.net)this.envia({t:'bzs',x:Math.round(x),z:Math.round(z),L:c.L,id:c.id});const p=g.p;g.ui.toast(Math.hypot(p.pos.x-x,p.pos.z-z)<900?'¡Un suministro cae cerca!':'Suministro aéreo en camino');sfx.beep(true);return c;}
  cajasPaso(dt){const g=this.g;for(let i=this.cajas.length;i--;){const c=this.cajas[i];if(!c.suelo){c.alto=Math.max(c.y,c.alto-dt*10);c.m.position.y=c.alto;c.m.rotation.y+=dt*.2;if(c.alto<=c.y){c.suelo=true;c.m.traverse(o=>{if(o.name==='tela')o.visible=false;});
          // el contenido va a la caja: lo deja quien manda
          const L=c.L.map(o=>({...o}));c.caja=g.brCaja?.(c,L);c.m.removeFromParent();c.t=120;}}
      else{c.t-=dt;if(c.t<=0){this.cajas.splice(i,1);continue;}}
      if((c.humo-=dt)<=0){c.humo=.12;const d=g.cam.position.distanceTo(c.m.position);if(d<1500)humo(g,{x:c.x,y:c.suelo?c.y:c.alto,z:c.z},[1,.045,.02]);}}}
  // al invitado le llega todo hecho
  envia(o){if(!this.g.net||!net.host)return;net.manda(o||{t:'bz',f:this.fase,m:this.modo,t2:Math.round(this.t*10)/10,c:[Math.round(this.c.x),Math.round(this.c.z),Math.round(this.c.r)],n:this.n?[Math.round(this.n.x),Math.round(this.n.z),Math.round(this.n.r)]:null,a:[Math.round(this.a.x),Math.round(this.a.z),Math.round(this.a.r)]});}
  recibe(m){const F=(a)=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)?{x:a[0],z:a[1],r:a[2]}:null;
    if(m.t==='bz'){const c=F(m.c);if(!c)return;const nueva=m.f!==this.fase,cierra=m.m==='cierre'&&this.modo!=='cierre';this.fase=m.f|0;this.modo=['antes','espera','cierre','fin'].includes(m.m)?m.m:'espera';this.c=c;this.n=F(m.n);this.a=F(m.a)||{...c};this.t=+m.t2||0;
      this.T=this.modo==='cierre'?FASES[this.fase][1]*this.k:FASES[clamp(this.fase,0,8)][0]*this.k;this.dps=this.modo==='cierre'?FASES[this.fase][3]:this.fase>0?FASES[this.fase-1][3]:0;
      if(nueva&&this.modo==='espera'){this.g.ui.toast(this.fase===0?'Se ha marcado la zona segura · mira el mapa (M)':'Nueva zona segura');sfx.beep(true);}if(cierra){this.g.ui.toast('¡La zona se está cerrando!');sfx.beep(false);}}
    if(m.t==='bzr'&&[m.x,m.z,m.r].every(Number.isFinite))this.roja(m.x,m.z,clamp(m.r,50,300));
    if(m.t==='bzs'&&[m.x,m.z].every(Number.isFinite)&&Array.isArray(m.L))this.suministro(m.x,m.z,m.L.slice(0,12),m.id);}
  quita(){this.m.removeFromParent();for(const c of this.cajas)c.m.removeFromParent();}
}
