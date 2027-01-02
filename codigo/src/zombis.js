import {refugio,asalto,rutas} from './parkour.js';
import {cristales} from './cristales.js';
import {Astral} from './astral.js';
import {Historia} from './historia.js';
import {Noche} from './noche.js';
import {Horda} from './horda.js';
import {Sangre} from './sangre.js';
// Modo zombis: rondas, tipos de zombi, jefe, barrios que se abren, armas en puestos, mejoras y potenciadores.
// La partida normal vive en game.js; desde alli se llama a Z solo cuando el modo es 'zom' (g.z existe).
import {THREE,clamp,damp,rand,pick,angDiff} from './util.js';
import {WEAPONS,makeWeapon,stats} from './weapons.js';
import {Character} from './character.js';
import {canvasTex,glowTex} from './textures.js';
import {S,save,cfg} from './save.js';
import {gana as ganaPase,PASE,cuenta as retoPase} from './pase.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {Co} from './coop.js';
import {Mu} from './mutila.js';
import {Rar} from './raras.js';
import {Fa} from './faros.js';
import {Tr} from './trampas.js';
import {Ca} from './caido.js';
import {Se,MAX} from './senuelo.js';
import {Ba} from './barricadas.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V(),v2=V(),CERO=V();
export const L=8; // las cortinas de niebla van a 8 m del centro de cada avenida
// ---------- DATOS ----------
export const ZONAS={no:{n:'Oficinas norte',p:1000,x:-1,z:-1},ne:{n:'Iglesia norte',p:1000,x:1,z:-1},se:{n:'Oficinas sur',p:1500,x:1,z:1},so:{n:'Iglesia sur',p:1500,x:-1,z:1},metro:{n:'Metro',p:2000}};
export const BOCAS=[[-29,-24.8,-5.9,-3.3],[12,16.2,-5.9,-3.3],[-16.2,-12,3.3,5.9],[24.8,29,3.3,5.9]];
// puestos: sitio aproximado; al construir el mapa se busca el hueco libre mas cercano
export const PUESTOS=[
 {t:'arma',id:'vibora',p:600,x:-5,z:-13},{t:'arma',id:'trueno',p:900,x:5,z:13},
 {t:'arma',id:'ak47',p:1400,x:-12,z:-27},{t:'mej',id:'vida',p:2000,x:-30,z:-24},
 {t:'arma',id:'m4a1',p:1600,x:12,z:-27},{t:'mej',id:'pies',p:1500,x:22,z:-21},
 {t:'arma',id:'m250',p:2500,x:12,z:27},{t:'mej',id:'manos',p:2000,x:30,z:24},
 {t:'arma',id:'halcon',p:1800,x:-12,z:27},{t:'mej',id:'otra',p:2500,x:-22,z:21},
 {t:'arma',id:'rpg',p:4000,x:13,y:-4.6,z:4.4},
 {t:'mun',id:'mun',p:500,x:5.5,z:-11},{t:'sen',id:'sen',p:900,x:5.5,z:20},
 {t:'mej',id:'doble',p:3000,x:-14,y:-4.6,z:-4.4},{t:'mej',id:'punteria',p:2500,x:34,z:-27},{t:'mej',id:'chispa',p:2000,x:-34,z:27},
 // sitios de la caja misteriosa: empieza en el primero y se va mudando por los barrios abiertos
 {t:'caja',id:'caja',p:950,x:-5.5,z:11},{t:'caja',id:'caja',p:950,x:-22,z:-28},{t:'caja',id:'caja',p:950,x:28,z:-22},{t:'caja',id:'caja',p:950,x:22,z:28},{t:'caja',id:'caja',p:950,x:-28,z:22}];
// lo que puede salir de la caja y lo facil que es
const SUERTE={cobra:1,vibora:.8,px90:1.3,trueno:1,ak47:1.2,halcon:1,m250:.9,rpg:.7,aether:.45,vectra:.55,gemelas:.9,ballesta:.8,dragon:.8,eclipse:.22,ciclon:.2,m4a1:1.2,scar:.6,interv:.4,awp:.7,llanero:.6,pulsar:.45,mandibula:.22,
 centella:.3,vendaval:.35,escarcha:.35,abismo:.3,menguante:.35,vaporera:.4};
// nombre de cada arma cuando pasa por La Forja
const FORJADA={vaporera:'Locomotora',p19:'Última Palabra',cobra:'Basilisco',vibora:'Nido de Víboras',px90:'Avispero',trueno:'Tormenta 12',ak47:'Martillo Rojo',halcon:'Ojo del Cielo',m250:'Cronos',rpg:'Fin del Mundo',aether:'AETHER Ω',vectra:'VECTRA Ω',gemelas:'Juicio Doble',ballesta:'Supernova',dragon:'Infierno',eclipse:'Eclipse Total',ciclon:'Ojo del Huracán',m4a1:'Rompecráneos',scar:'Duna Roja',interv:'Punto Final',awp:'Aurora',llanero:'Forajido',pulsar:'Supernova Violeta',mandibula:'Quijada de Hierro',centella:'Tormenta Perfecta',vendaval:'Huracán',escarcha:'Cero Absoluto',abismo:'Horizonte Final',menguante:'Liliput'};
export const MEJ={vida:{n:'Vida extra',d:'+75 de vida',c:'#ff5a4a'},pies:{n:'Piernas ligeras',d:'corres un 14 % más',c:'#ffd24a'},manos:{n:'Manos rápidas',d:'recargas el doble de rápido',c:'#5ae08a'},otra:{n:'Segunda vida',d:'te levanta una vez',c:'#6db4ff'},doble:{n:'Doble impacto',d:'un 33 % más de daño',c:'#ff9a3a'},punteria:{n:'Puntería mortal',d:'la cabeza duele un 50 % más',c:'#ff6ad0'},chispa:{n:'Recarga eléctrica',d:'al recargar sueltas una descarga',c:'#7ff0ff'}};
// municion de reserva: cargadores que llevas aparte del puesto. Las especiales traen la suya (res)
const CARGAS={pistolas:9,subfusiles:7,escopetas:7,asalto:7,'precisión':8,ligeras:3,fuego:3,lanzadores:20,firma:7};
export const reserva=s=>s.rocket?0:s.res?Math.round(s.res*s.mag/WEAPONS[s.id].mag):Math.max(24,Math.round(s.mag*(CARGAS[s.cls]||6)));
export const POT={oro:{n:'Oro doble',c:'#ffcf5a',s:25},golpe:{n:'Un solo golpe',c:'#ff5a4a',s:20},bomba:{n:'Limpieza',c:'#ffffff'},carga:{n:'Carga completa',c:'#6db4ff'},rapido:{n:'Fuego rápido',c:'#ff9a3a',s:20},rebajas:{n:'Rebajas en la caja',c:'#c78bff',s:30},tablas:{n:'Barricadas nuevas',c:'#d9a05a'}};
const TIPO={normal:{n:'Zombi',tam:1,hp:1,dm:46},corredor:{n:'Corredor',tam:.96,hp:.6,dm:36},bomba:{n:'Explosivo',tam:1.08,hp:.9,dm:0},jefe:{n:'El Coloso',tam:1.46,hp:1,dm:78}};
export const zona=(x,y,z)=>y<-.1?'metro':Math.abs(x)>L&&Math.abs(z)>L?(z<0?'n':'s')+(x<0?'o':'e'):'centro';

// se llama al final de construir(): coloca las peanas donde no estorban
export function colocar(W){W.puestos=[];for(const q of PUESTOS){const y=q.y||0,zn=zona(q.x,y,q.z);let b=null;W.push(0,0,0,y);
  for(let r=0;r<9&&!b;r+=.5)for(let i=0;i<16&&!b;i++){const a=i*PI/8,x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r;if(zona(x,y,z)!==zn||(y>=0&&(Math.abs(Math.abs(x)-L)<2.2||Math.abs(Math.abs(z)-L)<2.2)))continue;if(zn==='centro'&&Math.abs(z)<7.5&&Math.abs(x)>9)continue;if(y<0&&(Math.abs(z)<3.6||Math.abs(z)>5.6))continue;if(W.clear(x,z,q.t==='caja'?3.6:2.4,q.t==='caja'?2.8:y<0?1.6:2.4))b=[x,z];}
  if(b&&q.t==='caja'){W.B(b[0],0,b[1],2,.62,1.05,'madera',{tint:[.55,.5,.5]});for(const s of[-1,1])W.B(b[0]+s*.7,0,b[1],.12,.66,1.1,'metal',{nc:1,tint:[.35,.35,.42]});W.puestos.push({...q,x:b[0],y,z:b[1],zn});W.pop();continue;}
  if(b){const f=.95;W.B(b[0],0,b[1],f,.16,f,'piedra',{tint:[.8,.76,.7]});W.B(b[0],.16,b[1],f*.76,.66,f*.76,'metal',{tint:[.35,.35,.42]});W.B(b[0],.82,b[1],f*.94,.1,f*.94,'laton',{});W.puestos.push({...q,x:b[0],y,z:b[1],zn});}W.pop();}
 W.puestos.push({t:'forja',id:'forja',p:4000,x:-1,y:-4.6,z:-11.35,zn:'metro'});Tr.coloca(W);}

// ---------- CORTINA DE NIEBLA ----------
const NIEBLA=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{T:{value:0},K:{value:1},D:{value:new THREE.Vector2()}},
 vertexShader:'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
 fragmentShader:`uniform float T,K;uniform vec2 D;varying vec2 u;varying float d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 void main(){vec2 p=u*D;float a=n(p*.45+vec2(T*.12,-T*.3))*.55+n(p*1.1+vec2(-T*.2,-T*.5))*.3+n(p*2.6-T*.4)*.15;float al=D.y>4.?smoothstep(1.,.25,u.y+a*.35-.1):1.;float v=smoothstep(.3,.75,a);vec3 c=mix(vec3(.05,.04,.16),vec3(.3,.32,1.),v*v);c+=vec3(.5,.7,1.)*pow(v,6.)*.5;gl_FragColor=vec4(c,al*(.5+.42*v)*K);}`});
function cortinas(g){const W=g.w,z=g.z;z.cort={};const N=52,box=(b,l)=>{l.push(W.pon(b));};
  for(const[k,q]of Object.entries(ZONAS)){const ms=[],bs=[],mt=NIEBLA();
    if(k==='metro'){mt.uniforms.D.value.set(4.2,2.6);for(const[x0,x1,z0,z1]of BOCAS){box({x0,x1,z0,z1,y0:-.3,y1:-.02},bs);const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-PI/2),mt);m.position.set((x0+x1)/2,.0,(z0+z1)/2);ms.push(m);}}
    else{const w=N-L,c=(N+L)/2,H=8;mt.uniforms.D.value.set(w,H);const a=new THREE.Mesh(new THREE.PlaneGeometry(w,H),mt);a.position.set(q.x*c,H/2,q.z*L);const b=new THREE.Mesh(new THREE.PlaneGeometry(w,H).rotateY(PI/2),mt);b.position.set(q.x*L,H/2,q.z*c);ms.push(a,b);
      const f=(s,a,b)=>s>0?[a,b]:[-b,-a],X=f(q.x,L-.1,N),Zz=f(q.z,L-.1,L+.1),X2=f(q.x,L-.1,L+.1),Z2=f(q.z,L-.1,N);box({x0:X[0],x1:X[1],z0:Zz[0],z1:Zz[1],y0:0,y1:40},bs);box({x0:X2[0],x1:X2[1],z0:Z2[0],z1:Z2[1],y0:0,y1:40},bs);}
    for(const m of ms){m.renderOrder=2;W.scene.add(m);}z.cort[k]={ms,bs,mt};}}
function letrero(a,b,c){const t=canvasTex(512,150,(x,w,h)=>{x.clearRect(0,0,w,h);x.textAlign='center';x.shadowColor='#000';x.shadowBlur=10;x.font='700 60px "Saira Condensed",sans-serif';x.fillStyle='#fff';x.fillText(a,256,62);x.font='600 44px "Saira Condensed",sans-serif';x.fillStyle=c;x.fillText(b,256,122);});const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));s.scale.set(2.3,.674,1);s.renderOrder=5;return s;}
const brillo=(c,s,o=.8)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,opacity:o}));m.scale.setScalar(s);return m;};
function muestra(id,k=1.6){const m=makeWeapon(id,{},true),ce=new THREE.Box3().setFromObject(m).getCenter(V());m.position.sub(ce);const h=new THREE.Group();h.add(m);h.scale.setScalar(k);return h;}
// ---------- CAJA MISTERIOSA Y FORJA ----------
function cajaNueva(g){const z=g.z,o=new THREE.Group(),A=new THREE.MeshStandardMaterial({color:'#c08a42',metalness:1,roughness:.3}),
    t=canvasTex(256,128,(x,w,h)=>{x.fillStyle='#3a2416';x.fillRect(0,0,w,h);for(let i=0;i<7;i++){x.fillStyle=i%2?'#4a2f1c':'#33200f';x.fillRect(0,i*19,w,17);}x.font='bold 104px Palatino Linotype,serif';x.textAlign='center';x.shadowColor='#5aa8ff';x.shadowBlur=26;x.fillStyle='#cfe6ff';for(const a of[70,186]){x.fillText('?',a,100);x.fillText('?',a,100);}}),
    Q=new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:'#ffffff',emissiveIntensity:.75,roughness:.6}),caja=(w,h,d,m,x,y,zz)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,zz);return q;};
  o.add(caja(1.8,.44,.86,Q,0,.22,0));for(const s of[-1,1])o.add(caja(.09,.47,.9,A,s*.6,.225,0));
  const tapa=new THREE.Group();tapa.position.set(0,.45,-.43);tapa.add(caja(1.84,.13,.9,Q,0,.065,.43));for(const s of[-1,1])tapa.add(caja(.1,.16,.94,A,s*.6,.07,.43));o.add(tapa);
  const luz=brillo('#5aa8ff',2.6,0);luz.position.y=.7;const s=letrero('Caja misteriosa','950 ◈','#8fc4ff');s.position.y=1.65;const arm=new THREE.Group();arm.visible=false;arm.position.y=.4;o.add(luz,s,arm);
  const ar={};for(const id in SUERTE){const m=ar[id]=muestra(id,1.5);m.rotation.y=PI/2;m.visible=false;arm.add(m);}
  const cr=new THREE.Group(),hu=new THREE.MeshStandardMaterial({color:'#e8dcc0',roughness:.6}),ne=new THREE.MeshBasicMaterial({color:'#ff3a2a',toneMapped:false}),ca=new THREE.Mesh(new THREE.SphereGeometry(.24,18,14),hu);cr.add(ca,caja(.26,.15,.24,hu,0,-.2,.05));for(const k of[-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),ne);e.position.set(k*.09,0,.2);cr.add(e);}cr.visible=false;arm.add(cr);ar.calavera=cr;
  z.caja={o,tapa,luz,arm,ar,s,st:'quieta',t:0,usos:0,lim:4+Math.random()*4|0,ab:0};g.w.scene.add(o);cajaVa(g,g.w.puestos.find(q=>q.t==='caja'));}
function cajaVa(g,q){const c=g.z.caja;if(c.b)g.w.quita(c.b);c.q=q;c.o.position.set(q.x,q.y+.62,q.z);c.b=g.w.pon({x0:q.x-.92,x1:q.x+.92,y0:q.y+.62,y1:q.y+1.2,z0:q.z-.46,z1:q.z+.46});c.st='quieta';c.usos=0;c.lim=4+Math.random()*4|0;}
const otroSitio=g=>g.w.puestos.filter(q=>q.t==='caja'&&q!==g.z.caja.q&&g.z.abre.has(q.zn));
const saleArma=(z)=>{const L=Object.entries(SUERTE).filter(([k])=>!z.eq.includes(k));let a=Math.random()*L.reduce((s,[,v])=>s+v,0);for(const[k,v]of L)if((a-=v)<=0)return k;return L[0][0];};
function cajaPaso(g,dt){const c=g.z.caja;if(c.sig&&c.st==='quieta'){if(c.sig!==c.q)cajaVa(g,c.sig);c.sig=null;}const ve=k=>{for(const i in c.ar)c.ar[i].visible=i===k;};c.ab=damp(c.ab,c.st==='quieta'?0:1,9,dt);c.tapa.rotation.x=-c.ab*1.75;c.luz.material.opacity=c.ab*.9;c.s.visible=c.st==='quieta';
  if(c.st==='gira'){c.t-=dt;const k=1-c.t/3.3;c.arm.visible=true;c.arm.position.y=.35+.75*Math.min(1,k*1.3);c.cam-=dt;if(c.cam<=0){c.cam=.05+k*k*.34;const L=Object.keys(SUERTE);let i;do i=pick(L);while(i===c.ve);ve(c.ve=i);}
    if(c.t<=0){if(c.id==='calavera'){ve('calavera');c.st='huye';c.t=2.6;sfx.caja(1);if(c.aj)g.ui.toast('La caja se muda');else{g.z.oro+=c.pag;g.ui.toast('La caja se muda · te devuelve los '+c.pag+' de oro');}}else{ve(c.id);c.st='lista';c.t=10;if(WEAPONS[c.id].raro){sfx.charge();g.fx.lamp(v0.copy(c.o.position).setY(c.o.position.y+1.2),WEAPONS[c.id].haz,60);if(!c.aj)g.ui.toast('¡Arma especial! '+WEAPONS[c.id].name+' · '+WEAPONS[c.id].type);}else sfx.buy();if(c.aj)g.ui.toast('A '+g.riv.name+' le ha salido: '+WEAPONS[c.id].name);}}}
  else if(c.st==='lista'){c.t-=dt;c.arm.position.y=.35+.75*clamp(c.t/6,0,1);if(c.t<=0){c.st='quieta';c.arm.visible=false;}}
  else if(c.st==='huye'){c.t-=dt;const k=1-c.t/2.6;c.arm.rotation.y+=dt*7;c.o.position.y=c.q.y+.62+k*k*k*22;if(c.t<=0){c.arm.visible=false;c.arm.rotation.y=0;if(c.aj){cajaVa(g,c.sig||c.q);c.sig=null;return;}const L=otroSitio(g);cajaVa(g,L.length?pick(L):c.q);if(g.net)net.manda({t:'zc',i:g.w.puestos.indexOf(c.q)});}}}
function forjaNueva(g,q){const o=q.o=new THREE.Group();o.position.set(q.x,q.y,q.z);const A=new THREE.MeshStandardMaterial({color:'#c08a42',metalness:1,roughness:.3}),m=q.m=new THREE.Group();q.orbe=new THREE.Mesh(new THREE.OctahedronGeometry(.2),new THREE.MeshBasicMaterial({color:'#a98bff',toneMapped:false}));m.add(q.orbe);m.position.y=1.4;q.br=brillo('#a98bff',2);q.br.position.y=1.4;const s=letrero('La Forja','mejora tu arma','#c4adff');s.position.y=2.98;o.add(m,q.br,s);
  q.ru=[];for(const k of[-1,1]){const r=new THREE.Group();r.add(new THREE.Mesh(new THREE.TorusGeometry(.42,.07,8,28),A));for(let i=0;i<10;i++){const d=new THREE.Mesh(new THREE.BoxGeometry(.13,.16,.12),A),a=i*PI/5;d.position.set(Math.cos(a)*.52,Math.sin(a)*.52,0);d.rotation.z=a+PI/2;r.add(d);}for(let i=0;i<3;i++){const d=new THREE.Mesh(new THREE.BoxGeometry(.8,.06,.05),A);d.rotation.z=i*PI/3;r.add(d);}r.position.set(k*1.32,2.05,-.34);o.add(r);q.ru.push(r);}g.w.scene.add(o);
  // carteles: encima de las dos entradas del anden y en las cuatro bocas de metro
  const tx=canvasTex(512,128,(x,w,h)=>{x.fillStyle='#120c26';x.fillRect(0,0,w,h);x.strokeStyle='#c08a42';x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.font='74px Palatino Linotype,serif';x.textAlign='center';x.shadowColor='#8f6bff';x.shadowBlur=24;x.fillStyle='#e2d6ff';x.fillText('LA FORJA',w/2,90);}),M=new THREE.MeshBasicMaterial({map:tx});for(const x of[-4.9,1.9]){const p=new THREE.Mesh(new THREE.PlaneGeometry(2.6,.65),M);p.position.set(x,-1.2,-6.44);g.w.scene.add(p);}
  for(const[a,b,c,d]of BOCAS){const p=letrero('La Forja','baja al metro','#c4adff');p.position.set((a+b)/2,3.5,(c+d)/2);g.w.scene.add(p);}}
function forjaPaso(g,q,dt){const f=g.z.forja;for(const[i,r]of q.ru.entries())r.rotation.z+=dt*(i?-1:1)*(f?7:.5);q.orbe.visible=!f;q.br.scale.setScalar(f?2.6+Math.sin(g.t*26)*.5:2);if(!f)return;const a=Math.ceil(f.t/.55);f.t-=dt;if(Math.ceil(f.t/.55)!==a&&f.t>0){sfx.martillo(v0.set(q.x,q.y+1.2,q.z));for(let i=0;i<16;i++)g.fx.spark.add(q.x,q.y+1.35,q.z,rand(-3,3),rand(1,4.5),rand(.5,4),1.6,1,2.4,1,.1,.5,2);}
  if(f.t<=0){f.m.removeFromParent();g.z.forja=null;if(!f.aj)Z.forjada(g,f.id);}}

// caja de municion abierta, con las balas asomando
function municion(){
  const o=new THREE.Group(),V=new THREE.MeshStandardMaterial({color:'#4d5a34',roughness:.7}),L=new THREE.MeshStandardMaterial({color:'#d9a24a',metalness:.9,roughness:.3}),pon=(g,m,x,y,z)=>{const q=new THREE.Mesh(g,m);q.position.set(x,y,z);o.add(q);return q;};
  pon(new THREE.BoxGeometry(.52,.26,.3),V,0,-.1,0);
  const t=pon(new THREE.BoxGeometry(.52,.03,.3),V,0,.15,-.2);t.rotation.x=-1.1;
  const b=new THREE.CylinderGeometry(.018,.018,.13,8),p=new THREE.ConeGeometry(.018,.05,8);
  for(let i=0;i<7;i++)for(const z of[-.07,.07]){pon(b,L,-.2+i*.067,.06,z);pon(p,L,-.2+i*.067,.15,z);}
  return o;
}
function puestos(g){for(const q of g.w.puestos){if(q.t==='caja')continue;if(q.t==='forja'){forjaNueva(g,q);continue;}const o=q.o=new THREE.Group();o.position.set(q.x,q.y,q.z);let c='#ffcf6b',m;
    if(q.t==='arma'){m=makeWeapon(q.id,{},true);const b=new THREE.Box3().setFromObject(m),ce=b.getCenter(V());m.position.sub(ce);const h=new THREE.Group();h.add(m);h.scale.setScalar(1.6);h.rotation.z=.12;m=new THREE.Group();m.add(h);}
    else if(q.t==='mun'){c='#8fd16a';m=municion();}
    else if(q.t==='sen'){c='#ff8a6a';m=new THREE.Group();const r=Se.modelo();r.scale.setScalar(1.7);r.position.y=-.2;m.add(r);}
    else{c=q.t==='forja'?'#a98bff':MEJ[q.id].c;const M=new THREE.MeshBasicMaterial({color:c,toneMapped:false});m=new THREE.Group();m.add(new THREE.Mesh(q.t==='forja'?new THREE.OctahedronGeometry(.26):new THREE.IcosahedronGeometry(.19),M));for(let i=0;i<2;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.32+i*.08,.014,6,32),new THREE.MeshStandardMaterial({color:'#c08a42',metalness:1,roughness:.3}));r.rotation.x=1+i;m.add(r);}}
    m.position.y=1.35;q.m=m;const s=letrero(q.t==='arma'?WEAPONS[q.id].name:q.t==='mun'?'Munición':q.t==='sen'?'Radios trampa':MEJ[q.id].n,q.p+' ◈',c);s.position.y=2.2;
    const h=new THREE.Mesh(new THREE.CylinderGeometry(.36,.46,q.y<0?3.6:7,16,1,true).translate(0,q.y<0?2.6:4.3,0),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'varying float y;void main(){y=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying float y;void main(){gl_FragColor=vec4(c,.12*pow(1.-y,1.6));}'}));
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}));gl.scale.setScalar(2.1);gl.position.y=1.35;o.add(m,s,h,gl);g.w.scene.add(o);}}

const saca=(g,t)=>{const P=g.zPool||(g.zPool={}),l=P[t]||(P[t]=[]);let c=l.pop();if(!c){P.n=(P.n||0)+1;c=new Character('zombi',t==='normal'?P.n%4:0,t);c.zt=t;}if(c.root.parent!==g.w.scene)g.w.scene.add(c.root);return c;};
const guarda=(g,c)=>{c.root.visible=false;g.zPool[c.zt].push(c);};

export const Z={
  // ---------- PARTIDA ----------
  start(g){g.trozos=[];Rar.empieza(g);for(const e of g.zvivos||[])if(e.ch)guarda(g,e.ch);g.zvivos=[];
    const z=g.z={ronda:0,por:0,total:0,pausa:1.2,cad:0,oro:500,tot:0,pag:0,abre:new Set(['centro']),per:{},niv:{},pot:{},suelta:[],eq:['p19'],t:0,cabeza:0,desde:0,campoT:0,id:0};
    g.w.nodes.forEach(n=>{n.zn=zona(n.x,n.y,n.z);n.fq=0;});this.principal(g);cortinas(g);puestos(g);cajaNueva(g);Tr.empieza(g);Ba.empieza(g);Se.empieza(g);Ca.limpia(g);Fa.empieza(g);
    z.sue=g.w.nodes.filter(n=>Math.abs(n.y)<.5||n.y<-4.3);
    const cs=[];for(const[t,k]of[['normal',14],['corredor',5],['bomba',3],['jefe',1]])for(let i=0;i<k;i++)cs.push(saca(g,t));for(const c of cs)guarda(g,c);
    g.p.team=0;if(g.riv)g.riv.team=0;g.p.slot=0;g.p.pot=null;cristales(g.w);Astral.start(g);Historia.start(g);},
  nace(g){const p=g.p,n=g.w.nodeAt(V(p.ni===2?1.6:0,0,9));p.pos.set(n.x,n.y+.05,n.z);p.yaw=0;p.max=100+(S.gear.includes('chaleco')?25:0);p.hp=p.max;},
  // caracteristicas de un arma con lo mejorado en la partida
  arma(g,s,id){const z=g.z,n=z.niv[id]||0;if(n){s.dmg*=1+n*1.1;if(s.fuego)s.fuego*=1+n*1.1;s.mag=s.rocket?1:Math.ceil(s.mag*(1+n*.25));s.name=FORJADA[id]+' '+'★'.repeat(n);}if(z.per.manos)s.rel*=.5;if(z.pot.rapido)s.rof*=1.35;return Astral.arma(g,s,id);},
  // al recargar, las balas salen de la reserva
  mete(am,s){const n=Math.min(s.mag-am.n,am.r);am.n+=n;am.r-=n;},
  llena(g,i,cargador){const p=g.p,id=g.en(i),a=p.am[i];if(!a||!id)return;const s=g.est(id);a.r=reserva(s);if(cargador)a.n=s.mag;},
  falta(g){const p=g.p,a=p.am[p.slot],s=p.st;return s.rocket?p.cohetes<4:a.r<reserva(s);},
  vida(r){const k=[.8,1,1.2,1.4,1.6][S.set.diff];return k*(r<10?75+r*28:355*Math.pow(1.1,r-10));},
  // ---------- BUCLE ----------
  update(g,dt){const z=g.z,W=g.w,p=g.p,live=g.state==='play';z.t+=live?dt:0;
    for(const k in z.cort){const c=z.cort[k],u=c.mt.uniforms;u.T.value=g.t;if(c.fin){u.K.value-=dt*1.1;if(u.K.value<=0){for(const m of c.ms)m.removeFromParent();c.mt.dispose();delete z.cort[k];}}}
    for(const q of W.puestos){if(q.t==='caja')continue;q.m.rotation.y+=dt*(q.t==='forja'&&z.forja?5:.9);q.m.position.y=1.35+Math.sin(g.t*1.7+q.x)*.05;if(q.t==='forja')forjaPaso(g,q,dt);}cajaPaso(g,dt);Tr.paso(g,dt);Tr.recarga(g);Se.paso(g,dt);Ca.paso(g,dt);Ba.paso(g,dt);Fa.paso(g,dt);
    // cadaveres: se hunden y vuelven a la reserva
    for(let i=g.ents.length;i--;){const e=g.ents[i];if(e.z&&!e.alive&&e.mt>3.4){guarda(g,e.ch);g.ents.splice(i,1);}}
    Mu.paso(g,dt);Rar.paso(g,dt);g.zvivos=g.ents.filter(e=>e.z);const viv=z.vivos=g.zvivos.filter(e=>e.alive);z.jefe=viv.find(e=>e.jefe)||null;
    for(let i=z.suelta.length;i--;)this.potencia(g,z.suelta[i],i,dt);for(const k in z.pot){z.pot[k]-=dt;if(z.pot[k]<=0){delete z.pot[k];if(k==='rapido')p.st=g.est(p.id);}}
    if(!live)return;
    if(Historia.update(g,dt)||Noche.update(g,dt))return;
    const ruta=rutas.find(r=>r.puntos.some(q=>Math.abs(p.pos.y-q.y)<.15&&Math.hypot(p.pos.x-q.x,p.pos.z-q.z)<1.3));
    if(ruta&&p.ground&&p.alive){
      const texto=ruta.nombre+(refugio(W,p.pos)?' · Vigila la escalera, por ahí suben': ' · Sigue los trapos blancos y salta con Espacio');
      if(z.avisoRuta!==texto){g.ui.toast(texto);z.avisoRuta=texto;}
    }else if(p.ground&&p.pos.y<.2)z.avisoRuta=null;
    Horda.paso(g,dt);Astral.paso(g,dt);
    if(g.net){
      if(!net.host){if(!z.historia?.arena)this.mira(g);Co.ayuda(g,dt);return;}
      if(!Co.gente(g).length){if(p.d&&g.riv.d&&(z.caidos=(z.caidos||0)+dt)>1){net.manda({t:'zf'});this.fin(g);}return;}
      z.caidos=0;
    }else if(!p.alive){if(p.resp<3)this.fin(g);return;}
    // rondas
    if(z.historia?.arena){if(g.net)Co.ayuda(g,dt);return;}
    if(z.pausa>0){z.pausa-=dt;if(z.pausa<=0)this.ronda(g);}
    else if(!z.por&&!viv.length){z.pausa=8;this.superada(g);}
    else if(z.por){z.cad-=dt;if(z.cad<=0&&viv.length<Math.min(g.net?30:24,(g.net?11:8)+z.ronda*2)){z.cad=Math.max(.3,1.7-z.ronda*.12)*rand(.6,1.4)*(g.net?.7:1);if(this.sale(g))z.por--;}}
    // campo de rutas hacia el jugador: uno para todos
    z.campoT-=dt;if(z.campoT<=0){z.campoT=.3;this.campo(g);}
    this.mira(g);if(g.net)Co.ayuda(g,dt);},
  // ronda acabada: paga, reposicion y, entre dos, vuelve el que hubiera caido
  superada(g){const z=g.z,p=g.p,b=100+z.ronda*50;this.paga(g,b);p.nades=S.gear.includes('granadas4')?4:2;p.cohetes=Math.max(p.cohetes,3);sfx.ui(3);g.ui.ammo(p);g.ui.toast(`Ronda ${z.ronda} superada · +${b} ◈`);this.cobra(g);if(g.net&&!p.alive)this.levanta(g,true);else if(p.caido)Ca.sube(g,true);Ba.ronda(g);},
  // vuelve a ponerte en pie: donde caiste o, al acabar la ronda, junto a tu compañero
  levanta(g,junto){const p=g.p,n=junto&&g.riv.alive&&this.cerca(g,g.riv.pos);if(n)p.pos.set(n.x,n.y+.05,n.z);Object.assign(p,{alive:true,hp:junto?p.max:p.max*.5,prot:2.5,h:1.8,eye:1.62,ads:0,melee:0,toss:0,nq:0,reload:0,slide:0,tag:0,qm:0,draw:1,lastHit:g.t});p.vel.set(0,0,0);p.dmgBy=new Map();g.setThird(g.third);g.ui.spawned();g.ui.ammo(p);sfx.charge();g.ui.toast(junto?'Vuelves a la partida':'Tu compañero te ha levantado');},
  ronda(g){const z=g.z;z.ronda++;const r=z.ronda;z.jefeR=r%5===0;z.por=Math.min(g.net?110:80,Math.round((5+r*2.6)*(z.jefeR?.6:1)*(g.net?1.5:1)))+(z.jefeR?1:0);z.total=z.por;z.falta=z.jefeR;z.cad=.4;sfx.ronda(z.jefeR);g.ui.ronda(r,z.jefeR);},
  tipo(z){const r=z.ronda,a=Math.random();if(z.falta){z.falta=false;return'jefe';}if(r>=4&&a<Math.min(.16,.05+r*.01))return'bomba';if(r>=3&&a<Math.min(.55,.14+r*.03))return'corredor';return'normal';},
  sale(g,sitio){const z=g.z,H=Co.gente(g),p=H.length?pick(H):g.p,t=this.tipo(z),T=TIPO[t],N=z.sue;let n=sitio,bs=-1e9;
    if(!n){const pm=p.pos.y<-2;for(let i=0;i<40;i++){const q=N[Math.random()*N.length|0];if(!z.abre.has(q.zn)||q.fq!==z.id)continue;const d=Math.hypot(q.x-p.pos.x,q.z-p.pos.z);if(d<11||d>60||H.some(o=>o!==p&&Math.hypot(q.x-o.pos.x,q.z-o.pos.z)<11))continue;let s=rand(8)-Math.abs(d-20)*.5-Math.max(0,q.fd-34)*.4+Horda.flanco(g,p,q);if((q.y<-2)!==pm)s-=6;if(d<30&&g.w.los(v0.set(q.x,q.y+1.4,q.z),v1.set(p.pos.x,p.pos.y+1.5,p.pos.z)))s-=9;if(t==='jefe'&&q.y<-2)s-=30;if(s>bs){bs=s;n=q;}}}
    if(!n){if(t==='jefe')z.falta=true;return false;}
    const r=z.ronda,k=T.tam*(t==='jefe'?1:rand(.95,1.05));
    const hp=t==='jefe'?(1700+r*190)*(r/5)*[.8,1,1.2,1.4,1.6][S.set.diff]*(g.net?1.6:1):this.vida(r)*T.hp;
    this.crea(g,t,V(n.x,n.y+.02,n.z),k,hp,rand(6.28),z.nz=(z.nz||99)+1);return true;},
  crea(g,t,pos,k,hp,yaw,ni){const T=TIPO[t],r=g.z.ronda,n=pos,ch=saca(g,t);ch.corta(0);if(ch.herida)ch.herida.visible=false;ch.capa(0);ch.root.scale.setScalar(k);ch.root.visible=true;ch.dead=0;
    let v=t==='corredor'?rand(5.3,6.1):t==='jefe'?3.1:t==='bomba'?rand(3.2,4):rand(1.5,2.2)+Math.min(2.9,r*.27)*rand(.6,1);
    const e={ni,aj:!!g.net&&!net.host,z:t,jefe:t==='jefe',name:T.n,ch,tam:k,pos,vel:V(),yaw,pitch:0,r:t==='jefe'?.34:.32,h:1.8,hh:1.8*k,hp,max:hp,alive:true,team:1,k:0,d:0,s:0,hs:0,gold:0,streak:0,multi:0,lastK:-9,dmgBy:new Map(),seenT:0,lastHit:-9,v,dm:T.dm*(1+Math.min(.6,r*.03)),sube:t==='jefe'?1.8:1.15,mt:0,nx:rand(.3),nz:rand(9),at:0,ac:0,gr:rand(1,6),ol:0,golpeT:3};g.ents.push(e);Horda.crea(g,e);
    v0.set(n.x,n.y,n.z);for(let i=0;i<(t==='jefe'?16:6);i++)g.fx.smoke.add(n.x+rand(-.4,.4),n.y+.1,n.z+rand(-.4,.4),rand(-.8,.8),rand(.4,1.4),rand(-.8,.8),.28,.26,.3,.5,rand(.4,.8),rand(.7,1.3),0,.6);if(t==='jefe')sfx.zombi(v0,2);
    return e;},
  quita(g,e){guarda(g,e.ch);g.ents.splice(g.ents.indexOf(e),1);},
  // distancia de cada nodo al jugador (se recorre al reves desde sus pies)
  // La meta es el nodo mas cercano a ti dentro de la zona principal: si te metes en un rincon aislado, van igualmente a por ti
  principal(g){const z=g.z,W=g.w,s=W.nodeAt(V(0,0,9)),id=z.mz=(z.mz||0)+1,Q=[s];for(const n of W.nodes)n.mz=0;s.mz=id;for(let i=0;i<Q.length;i++)for(const b of Q[i].r)if(b.ok&&b.mz!==id&&z.abre.has(b.zn)){b.mz=id;Q.push(b);}},
  cerca(g,p,R=7){const W=g.w,h=W.half,id=g.z.mz,i=Math.floor(p.x+h.x),j=Math.floor(p.z+h.z);let b=null,bd=1e9;for(let r=0;r<=R&&!(b&&r>bd);r++)for(let y=j-r;y<=j+r;y++)for(let x=i-r;x<=i+r;x++){if(Math.max(Math.abs(x-i),Math.abs(y-j))!==r||x<0||y<0||x>=W.W||y>=W.D)continue;for(const n of W.cols[y*W.W+x]){if(n.mz!==id)continue;const d=Math.hypot(n.x-p.x,n.z-p.z)+Math.abs(n.y-p.y)*3;if(d<bd){bd=d;b=n;}}}return b;},
  // entre dos sale a la vez de los pies de ambos: cada zombi va a por el que tenga mas a mano (ob)
  campo(g){const z=g.z,cb=Se.cebo(g),H=cb&&this.cerca(g,cb.pos)?[cb]:Co.gente(g),Q=[];for(const o of H.length?H:[g.p]){const n=this.cerca(g,refugio(g.w,o.pos)?.entrada||o.pos);if(n)o.meta=n;}const id=++z.id;for(const o of H.length?H:[g.p]){const s=o.meta;if(!s||s.fq===id)continue;s.fq=id;s.fd=0;s.nx=null;s.ob=o;Q.push(s);}if(!Q.length)return;for(let i=0;i<Q.length;i++){const a=Q[i];a.en=0;for(const b of a.r){if(!b.ok||!z.abre.has(b.zn))continue;const d=a.fd+Math.hypot(a.x-b.x,a.z-b.z)+Math.abs(a.y-b.y);if(b.fq!==id){b.fq=id;b.fd=d;b.nx=a;b.ob=a.ob;b.en=1;Q.push(b);}else if(d<b.fd-1e-4){b.fd=d;b.nx=a;b.ob=a.ob;if(!b.en){b.en=1;Q.push(b);}}}}},
  // ---------- UN ZOMBI ----------
  presa(g,e){const cb=Se.cebo(g);if(cb)return cb;if(!g.net)return g.p;const H=Co.gente(g).filter(p=>!(p.espectro>g.t));if(H.length<2)return H[0]||g.p;const o=e.nd?.fq===g.z.id&&e.nd.ob;if(o&&H.includes(o))return o;return H.sort((a,b)=>a.pos.distanceTo(e.pos)-b.pos.distanceTo(e.pos))[0];},
  empuje(p,e,golpe){const dx=p.pos.x-e.pos.x,dz=p.pos.z-e.pos.z,d=Math.hypot(dx,dz)||1;if(golpe==='Zarpazo'){p.vel.x+=dx/d*9;p.vel.z+=dz/d*9;}else{p.vel.y=5;p.ground=false;p.jumped=true;}},
  mueve(g,e,dt,live){const W=g.w,p=e.aj?g.p:this.presa(g,e),z=g.z,c=e.ch;
    Sangre.paso(g,e);if(!e.alive){e.mt+=dt;Mu.gotea(g,e,dt);Rar.vuela(g,e,dt);c.update(dt,{pos:v2.set(e.pos.x,e.pos.y-Math.max(0,e.mt-2.4)*.9,e.pos.z),yaw:e.dy,pitch:0,vel:CERO,ground:true,dead:true,deadF:e.df,zom:e.z,rastra:e.rastra});return;}
    if(e.aj)return Co.zombi(g,e,dt);if(e.historia&&e.sube<=0)return Historia.mueve(g,e,dt,live);Mu.gotea(g,e,dt);if(Rar.frio(g,e,dt)||!e.alive){c.capa(2);return;}c.capa(e.frio>.1?1:0);if(Rar.chupa(g,e,dt)){if(e.alive)c.update(dt,{pos:e.pos,yaw:e.yaw,pitch:0,vel:e.vel,ground:true,zom:e.z,rastra:e.rastra});return;}Rar.encogido(g,e,dt);if(!e.alive)return;
    if(e.sube>0){const T=e.jefe?1.8:1.15;e.sube-=dt;const f=clamp(e.sube/T,0,1);c.update(dt,{pos:v2.set(e.pos.x,e.pos.y-1.9*e.tam*f*f,e.pos.z),yaw:e.yaw,pitch:0,vel:CERO,ground:true,zom:e.z,sube:f});return;}
    const dx=p.pos.x-e.pos.x,dz=p.pos.z-e.pos.z,dy=p.pos.y-e.pos.y,d=Math.hypot(dx,dz)||.01,al=(e.nd&&e.nd.fd<2&&e.nd.fq===z.id&&!e.dir?1.95:1.35)*(e.jefe?1.55:1);let mx=0,mz=0,sp=0,want=e.yaw;
    if(live&&p.alive&&!(p.espectro>g.t)&&!(e.congelado>g.t)){
      e.nx-=dt;if(e.nx<=0){e.nx=rand(.16,.26);this.piensa(g,e,d,dy);}
      const q=e.go;if(q){const a=q.x-e.pos.x,b=q.z-e.pos.z,l=Math.hypot(a,b);if(l>.12){mx=a/l;mz=b/l;sp=e.v*(1-(e.frio||0)*.75);}else if(!e.dir)e.nx=0;if(l<.5&&!e.dir)e.nx=0;}
      if(d<al&&Math.abs(dy)<1.7)sp=0;want=d<3&&Math.abs(dy)<2?Math.atan2(-dx,-dz):sp?Math.atan2(-mx,-mz):e.yaw;
      if(sp>0&&!e.vuela&&Ba.frena(g,e,mx,mz,dt)){want=Math.atan2(-mx,-mz);sp=0;e.stT=0;}
      // zarpazo: primero avisa con el brazo y despues pega si sigues cerca
      e.ac-=dt;if(e.at>0){e.at-=dt/(e.jefe?.95:.62);sp*=.35;if(e.at<.45&&!e.dio){e.dio=1;if(d<al+.45&&Math.abs(dy)<1.9&&g.t-(p.ulti??-9)>.3){p.ulti=g.t;g.damage(p,e.dm,e,false,e.pos,{name:'Zarpazo'});sfx.zombi(e.pos,1);if(e.jefe&&!p.rem)this.empuje(p,e,'Zarpazo');}}}
      else if(d<al&&Math.abs(dy)<1.7&&e.ac<=0){if(e.z==='bomba'){g.damage(e,e.hp+1,e,false,e.pos,{name:'Explosivo'});return;}e.at=1;e.dio=0;e.ac=e.jefe?1.5:rand(.75,1.1);}
      if(e.jefe&&e.horda===8)this.jefe(g,e,dt,d,dy);
      // si estas subido a algo sin camino, saltan a por ti
      const mirador=refugio(W,p.pos);const espera=mirador&&asalto(g,e,mirador);
      e.sa=(e.sa||0)-dt;if(!espera&&e.ground&&!e.rastra&&e.sa<=0&&dy<7&&d<4.6&&(dy>.75?(!e.nd||e.nd.fd<5||!e.nd.nx):(Math.abs(dy)<1&&d>al&&e.stN>0&&e.nd&&e.nd.fd<2))){e.sa=2;const h=Math.max(dy,.95)+.55,vy=Math.sqrt(40*h),t=vy/20+Math.sqrt(Math.max(0,.55*2/20));e.vel.set(dx/t,vy,dz/t);e.ground=false;e.jumped=true;e.vuela=1;}
      e.gr-=dt;if(e.gr<=0){e.gr=rand(3.5,9);if(d<26)sfx.zombi(e.pos,e.jefe?2:0);}
      // atascado: un salto; si sigue igual y no lo ves, vuelve a salir en otro lado
      if(espera&&mirador&&Math.hypot(e.pos.x-mirador.entrada.x,e.pos.z-mirador.entrada.z)<1){e.stT=e.stN=0;}else if(sp>0){e.stT=(e.stT||0)+dt;if(e.stT>.9){if(e.stP&&Math.hypot(e.pos.x-e.stP.x,e.pos.z-e.stP.z)<.3){e.stN=(e.stN||0)+1;if(e.stN>2&&e.ground){e.vel.y=6.2;e.jumped=true;}e.nx=0;}else e.stN=0;(e.stP=e.stP||V()).copy(e.pos);e.stT=0;}}
      e.lej=(e.stN>4||d>58||!e.nd||e.nd.fq!==z.id)?(e.lej||0)+dt:0;if(e.lej>2.5&&!e.jefe||e.lej>5){z.fuera=(z.fuera||0)+1;this.muda(g,e);return;}}
    for(const o of z.vivos||[])if(o!==e&&o.alive&&!(o.sube>0)){const a=e.pos.x-o.pos.x,b=e.pos.z-o.pos.z,q=a*a+b*b,m=o.jefe||e.jefe?1.3:.62;if(q<m&&q>1e-4&&Math.abs(e.pos.y-o.pos.y)<1.4){const l=Math.sqrt(q),f=(1-q/m)*1.1;mx+=a/l*f;mz+=b/l*f;if(!sp)sp=1;}}
    {const m=e.jefe?1.15:.8;if(d<m&&Math.abs(dy)<1.6&&p.alive){const f=(1-d/m)*5+1;mx=-dx/d;mz=-dz/d;sp=f;e.vel.x=mx*f;e.vel.z=mz*f;}}
    if(g.t-e.lastHit<.18&&!e.jefe)sp*=.45;
    if(!e.trepa&&e.vuela&&live&&p.alive&&d>.7&&!(e.impulso>g.t)){const q=Math.min(5.5,d*2.2+1.5);e.vel.x=dx/d*q;e.vel.z=dz/d*q;}
    if(live&&p.alive&&!(p.espectro>g.t)&&!(e.congelado>g.t)&&!p.cebo)sp=Horda.mueve(g,e,p,dt,sp);
    if(e.hielo>g.t||z.estasis>g.t)sp*=e.jefe?.65:.18;
    if(e.tropiezo>g.t)sp*=.2;if(!e.vuela&&!e.hCarga){e.vel.x=damp(e.vel.x,mx*sp,8,dt);e.vel.z=damp(e.vel.z,mz*sp,8,dt);}W.move(e,dt);Ba.sujeta(g,e);if(e.ground){e.vuela=0;e.jumped=false;}e.stepUp=damp(e.stepUp||0,0,12,dt);e.gy=e.pos.y;e.yaw+=angDiff(want,e.yaw)*(1-Math.exp(-7*dt));
    e.ol+=dt;e.fr=(e.fr||0)+1;const cd=g.cam.position.distanceTo(e.pos);if(cd<22||e.fr%2===0){c.update(e.ol,{pos:v2.set(e.pos.x,e.pos.y-e.stepUp,e.pos.z),yaw:e.yaw,pitch:0,vel:e.vel,ground:e.ground,zom:e.z,rastra:e.rastra,at:e.at>0?1-e.at:0,sl:e.slam>0?1-e.slam:0});e.ol=0;}
    const hs=Math.hypot(e.vel.x,e.vel.z);e.sd=(e.sd||0)+hs*dt;if(e.sd>(e.jefe?1.7:2.1)&&e.ground){e.sd=0;if(cd<16||e.jefe)sfx.step(e.pos,e.jefe?1.6:.4);if(e.jefe&&cd<12)g.p.shake=Math.max(g.p.shake,.35*(1-cd/12));}},
  piensa(g,e,d,dy){const W=g.w,p=this.presa(g,e),n=e.nd=this.cerca(g,e.pos,3);e.dir=false;v0.set(e.pos.x,e.pos.y+.55,e.pos.z);
    if(d<7&&Math.abs(dy)<.5&&this.recto(W,v0,p.pos,d)){e.go={x:p.pos.x,z:p.pos.z};e.dir=true;return;}
    // enganchado en una esquina: busca el sitio libre mas cercano al que pueda ir en linea recta
    if(e.stN>0){let b=null,bd=1e9;for(const q of W.nodes){if(q.fq!==g.z.id||Math.abs(q.y-e.pos.y)>.6)continue;const l=Math.hypot(q.x-e.pos.x,q.z-e.pos.z);if(l<.5||l>3.2)continue;const c=q.fd+l*.6;if(c<bd&&this.recto(W,v0,q,l)){bd=c;b=q;}}if(b){e.go={x:b.x,z:b.z};e.dir=false;return;}}
    if(!n||n.fq!==g.z.id){if(!n||!n.nx)return;}
    let q=n.nx||n,b=q;for(let i=0;i<5&&q.nx;i++){q=q.nx;if(Math.abs(q.y-e.pos.y)>.12)break;const l=Math.hypot(q.x-e.pos.x,q.z-e.pos.z);if(!this.recto(W,v0,q,l))break;b=q;}
    e.go={x:b.x+Math.sin(e.nz+g.t*.4)*.16,z:b.z+Math.cos(e.nz*2+g.t*.3)*.16};if(!n.nx){
      const m=refugio(W,p.pos);
      if(m&&dy>1)e.go=m.entrada;
      else if(d<4)e.go={x:p.pos.x,z:p.pos.z};
    }},
  recto(W,o,b,l){if(l<.1)return true;const x=(b.x-o.x)/l,z=(b.z-o.z)/l;for(const s of[-.32,.32])if(W.ray(o.x-z*s,o.y,o.z+x*s,x,0,z,l)<l)return false;return true;},
  muda(g,e){const z=g.z;guarda(g,e.ch);g.ents.splice(g.ents.indexOf(e),1);if(e.jefe)z.falta=true;z.por++;z.cad=Math.min(z.cad,.2);},
  // el jefe golpea el suelo: hay que alejarse o saltar
  jefe(g,e,dt,d,dy){e.golpeT-=dt;if(e.slam>0){e.slam-=dt/1.15;e.vel.x=e.vel.z=0;if(e.slam<=.3&&!e.cae){e.cae=1;this.temblor(g,e);for(const p of Co.gente(g)){const d=Math.hypot(p.pos.x-e.pos.x,p.pos.z-e.pos.z);if(d<7&&p.ground&&Math.abs(p.pos.y-e.pos.y)<1.2){g.damage(p,64*(1-d/11),e,false,e.pos,{name:'Golpe del Coloso'});if(!p.rem)this.empuje(p,e,'');}}}}
    else if(e.golpeT<=0&&d<6.5&&Math.abs(dy)<2){e.golpeT=rand(6,8.5);e.slam=1;e.cae=0;e.at=0;sfx.zombi(e.pos,2);}},
  temblor(g,e){const p=g.p,d=p.pos.distanceTo(e.pos);v0.copy(e.pos);sfx.boom(v0);g.fx.lamp(v1.copy(e.pos).setY(e.pos.y+1),'#ff5a30',70);for(let i=0;i<34;i++){const a=i/34*PI*2;g.fx.smoke.add(e.pos.x+Math.cos(a),e.pos.y+.2,e.pos.z+Math.sin(a),Math.cos(a)*9,.7,Math.sin(a)*9,.42,.36,.32,.6,rand(.7,1.1),.8,0,1);if(i%2)g.fx.spark.add(e.pos.x+Math.cos(a),e.pos.y+.2,e.pos.z+Math.sin(a),Math.cos(a)*12,1,Math.sin(a)*12,2.4,.7,.2,1,.1,.5,3);}
        p.shake=Math.min(2.2,p.shake+Math.max(0,1.8-d*.12));},
  // ---------- DAÑO Y ORO ----------
  golpe(g,e,q,by,s,head){const z=g.z;if(e.frio>=1&&!e.jefe)return e.hp+1;if(by!==g.p)return q;if(!s.trampa){if(!s.llama&&!(z.golT>g.t)){z.golT=g.t+.06;this.paga(g,10);}if(z.per.doble)q*=1.33;if(head&&z.per.punteria)q*=1.5;}if(s.fuego)q*=1+z.ronda*.06;if(s.rocket||s.virote||s.name==='Granada'||s.name==='Explosión')q*=1.6+z.ronda*.22;if(s.name==='Guantelete')q=Math.max(q,e.jefe?200:q*(1+z.ronda*.06));if(z.pot.golpe&&!e.jefe)q=Math.max(q,e.hp+1);return q;},
  paga(g,n){const z=g.z;if(z.pot.oro)n*=2;n=Math.round(n);z.oro+=n;z.tot+=n;g.p.gold+=n;return n;},
  // a tu cuenta pasa la decima parte de lo ganado en la partida
  cobra(g){const z=g.z;if(!z)return;const n=Math.round(z.tot*.1);if(n===z.pag)return;S.gold+=n-z.pag;z.pag=n;save();},
  muere(g,e,by,head,s){const z=g.z,p=g.p;Historia.muerte(g,e);if(by===p)Astral.baja(g,e,head,s?.id||p.id);e.mt=0;Rar.muere(g,e,by,s);g.zfue.add(e.ni);if(by?.rem)by.k++;sfx.zombi(e.pos,3);
    if(by===p){p.k++;S.st.k++;ganaPase(PASE.baja*.3);retoPase('zombi');p.multi=g.t-p.lastK<3?p.multi+1:1;p.lastK=g.t;if(head){p.hs++;S.st.h++;}const n=this.paga(g,e.jefe?1500:head?100:60);g.ui.killed(e,head,n,{multi:e.jefe?1:p.multi>4&&p.multi%5===0?9:1,streak:0});if(e.jefe){save();sfx.horn(true);}}
    if(e.z==='bomba')g.nades.push({z:1,m:new THREE.Group(),p:V(e.pos.x,e.pos.y+.9,e.pos.z),v:V(),by:by===p||by?.rem?by:e,t:.18,s:{dmg:by===p?120:115,name:by===p?'Explosión':'Zombi explosivo'}});
    if(e.aj)return;z.sin=(z.sin||0)+1;if(e.jefe||((by===p||by?.rem)&&Math.random()<.028)||z.sin>38){z.sin=0;this.suelta(g,e.pos,e.jefe?'carga':pick(Object.keys(POT)));}},
  salva(g,p){const z=g.z;if(!p.player)return false;if(!z.per.otra)return Ca.cae(g,p);delete z.per.otra;p.hp=p.max*.6;p.prot=2.5;sfx.charge();g.fx.lamp(g.cam.position,'#3f86ff',60);g.ui.toast('Segunda vida · te levantas');if(g.net&&!net.host)net.manda({t:'zv'});else this.aparta(g,p);return true;},
  aparta(g,p){for(const e of g.ents)if(e.z&&e.alive&&e.pos.distanceTo(p.pos)<7){const d=e.pos.distanceTo(p.pos)||1;if(!e.jefe){e.vel.set((e.pos.x-p.pos.x)/d*9,4,(e.pos.z-p.pos.z)/d*9);e.vuela=1;e.ground=false;e.jumped=true;}e.at=0;e.ac=1.6;}},
  // ---------- POTENCIADORES ----------
  suelta(g,pos,k,n){if(!POT[k])return;if(n===undefined){n=g.z.ns=(g.z.ns||0)+1;if(g.net)net.manda({t:'zs',k,n,x:pos.x,y:pos.y,z:pos.z});}const c=POT[k].c,m=new THREE.Group();m.add(new THREE.Mesh(new THREE.OctahedronGeometry(.24),new THREE.MeshBasicMaterial({color:c,toneMapped:false})));const h=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:c,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.75}));h.scale.setScalar(2);const s=letrero(POT[k].n,'',c);s.position.y=.62;m.add(h,s);m.position.set(pos.x,pos.y+.95,pos.z);g.w.scene.add(m);g.z.suelta.push({m,k,n,t:24});sfx.ui(3);},
  potencia(g,o,i,dt){const z=g.z,p=g.p;o.t-=dt;o.m.children[0].rotation.y+=dt*2.4;o.m.visible=o.t>5||Math.sin(o.t*14)>-.3;const co=p.alive&&Math.hypot(o.m.position.x-p.pos.x,o.m.position.z-p.pos.z)<1.5&&Math.abs(o.m.position.y-p.pos.y-.9)<1.8;if(!co&&o.t>0)return;if(!co){o.m.removeFromParent();z.suelta.splice(i,1);return;}if(g.net)net.manda({t:'zp',n:o.n});this.recoge(g,i,p);},
  // el premio vale para los dos, lo coja quien lo coja
  recoge(g,i,quien){const z=g.z,p=g.p,o=z.suelta[i];o.m.removeFromParent();z.suelta.splice(i,1);
    sfx.buy();g.ui.toast(POT[o.k].n);if(POT[o.k].s)z.pot[o.k]=POT[o.k].s;if(o.k==='rapido')p.st=g.est(p.id);
    if(o.k==='tablas'){Ba.todas(g);this.paga(g,200);}
    if(o.k==='carga'){p.nades=S.gear.includes('granadas4')?4:2;p.cohetes=Math.max(p.cohetes,4);p.charge=100;if(p.alive)p.hp=p.max;p.am.forEach((a,i)=>this.llena(g,i,true));p.reload=0;g.ui.ammo(p);}
    if(o.k==='bomba'){
      const targets=g.ents.filter(e=>e.z&&e.alive);
      const last=targets.at(-1);
      if(last&&!g.net&&!z.por&&!targets.some(e=>e.jefe))g.killcam.start(g,last,p,'Bomba','boom');
      sfx.boom(null);g.fx.lamp(g.cam.position,'#ffffff',90);p.shake=1.2;
      for(const e of targets){
        if(e.jefe){e.hp=Math.max(1,e.hp-e.max*.25);continue;}g.zfue.add(e.ni);
        e.alive=false;e.df=1;e.dy=e.yaw;e.mt=e.sube>0?9:0;e.vel.set(0,0,0);quien.k++;if(quien===p)S.st.k++;
      }
      this.paga(g,300);
    }
  },
  // ---------- COMPRAS ----------
  mira(g){const z=g.z,p=g.p;if(p.caido){z.cerca=null;z.txt=Ca.texto(g);return;}let b=null,bd=2.3;for(const q of g.w.puestos){if(q.t==='caja'&&z.caja.q!==q)continue;const d=Math.hypot(q.x-p.pos.x,q.z-p.pos.z);if(d<bd&&Math.abs(q.y-p.pos.y)<1.5){bd=d;b=q;}}
    if(!b)b=Tr.cerca(g)||Ba.cerca(g);
    if(!b)for(const[k,q]of Object.entries(ZONAS)){if(z.abre.has(k)||p.pos.y<-1)continue;if(k==='metro'){if(p.pos.y<1.2&&BOCAS.some(([a,c,e,f])=>p.pos.x>a-1.6&&p.pos.x<c+1.6&&p.pos.z>e-1.4&&p.pos.z<f+1.4))b={t:'zona',id:k,p:q.p};}
      else{const x=p.pos.x*q.x,y=p.pos.z*q.z;if(x>L-2.3&&y>L-2.3&&Math.min(Math.abs(x-L),Math.abs(y-L))<2.4)b={t:'zona',id:k,p:q.p};}}
    z.cerca=b;z.txt=b?this.texto(g,b):null;},
  precio(g,b){const z=g.z;if(b.t==='caja')return z.pot.rebajas?10:b.p;const n=z.niv[b.t==='arma'?b.id:g.p.id]||0;if(b.t==='arma'&&z.eq.includes(b.id))return Math.round(b.p/20)*10*(1+n);if(b.t==='mun')return b.p*(1+n)*(g.p.st.raro||g.p.st.rocket?3:1);return b.t==='forja'?b.p*(1+n):b.p;},
  texto(g,b){const z=g.z,p=g.p;if(b.t==='trampa')return Tr.texto(g,b);if(b.t==='tab')return Ba.texto(g);if(b.t==='sen')return p.sen>=MAX?['Llevas todas las radios',0]:[`Radios trampa: ${MAX} · se tiran con la Z`,b.p];if(b.t==='zona')return['Abrir '+ZONAS[b.id].n,b.p];const coger=id=>`Coger ${g.est(id).name}`+(z.eq.length<2?'':` (cambia tu ${WEAPONS[z.eq[p.slot<2?p.slot:0]].name})`);if(b.t==='mun')return this.falta(g)?['Munición para '+WEAPONS[p.id].name,this.precio(g,b)]:['Tienes toda la munición de '+WEAPONS[p.id].name,0];
    if(b.t==='arma'){if(!z.eq.includes(b.id))return[coger(b.id),b.p];if(p.id!==b.id)return['Saca '+WEAPONS[b.id].name+' para comprarle munición',0];return this.falta(g)?['Munición para '+WEAPONS[b.id].name,this.precio(g,b)]:['Tienes toda la munición de '+WEAPONS[b.id].name,0];}
    if(b.t==='caja'){const c=z.caja;return c.st==='quieta'?['Abrir la caja misteriosa',this.precio(g,b)]:c.st==='lista'?z.eq.includes(c.id)?['Ya llevas '+WEAPONS[c.id].name,0]:[coger(c.id),0,1]:[c.st==='gira'?'A ver qué te toca…':'¡Se la lleva la calavera!',0];}
    if(b.t==='mej')return z.per[b.id]?['Ya tienes '+MEJ[b.id].n,0]:[MEJ[b.id].n+': '+MEJ[b.id].d,b.p];if(z.forja)return['La Forja está trabajando…',0];const n=z.niv[p.id]||0;return n>=3?['Tu arma ya está al máximo',0]:[`Mejorar ${WEAPONS[p.id].name} a nivel ${n+1}: más daño y cargador`,this.precio(g,b)];},
  usa(g){const z=g.z,p=g.p,b=z.cerca;if(!b||!p.alive||g.state!=='play')return;const[,c,li]=this.texto(g,b);if(!c&&!li)return;if(z.oro<c){sfx.ui(2);g.ui.toast(`Te faltan ${c-z.oro} de oro`);return;}z.oro-=c;if(b.t!=='caja')sfx.buy();
    if(b.t==='sen'){p.sen=MAX;g.ui.ammo(p);g.ui.toast('Radios listas · se tiran con la Z');}
    else if(b.t==='trampa')Tr.enciende(g,b.i,true);
    else if(b.t==='zona'){this.abre(g,b.id);if(g.net)net.manda({t:'za',k:b.id});}
    else if(b.t==='mun'||b.t==='arma'&&z.eq.includes(b.id)){this.llena(g,p.slot);p.cohetes=Math.max(p.cohetes,4);g.ui.toast('Munición llena');}
    else if(b.t==='arma')this.coge(g,b.id);
    else if(b.t==='caja'){const k=z.caja;if(k.st==='lista'){this.vacia(g);if(g.net)net.manda({t:'zt'});sfx.buy();this.coge(g,k.id);}else{k.usos++;k.pag=c;const premio=S.brecha&&!z.recompensa&&!z.eq.includes('eclipse');
      if(premio)z.recompensa=true;
      this.gira(g,premio?'eclipse':k.usos>k.lim&&otroSitio(g).length?'calavera':saleArma(z),false);if(g.net)net.manda({t:'zq',id:k.id});}}
    else if(b.t==='mej'){z.per[b.id]=1;if(b.id==='vida'){p.max+=75;p.hp=p.max;}if(b.id==='manos')g.equip();g.ui.toast(MEJ[b.id].n);}
    else{this.funde(g,p.id,false);if(g.net)net.manda({t:'zw',id:p.id});}
    g.ui.weapon(p);this.mira(g);},
  // la caja y la forja son las mismas para los dos: aj, si las ha usado el compañero
  gira(g,id,aj){const c=g.z.caja;c.id=id;c.aj=aj;c.st='gira';c.t=3.3;c.cam=0;sfx.caja();},
  vacia(g){const c=g.z.caja;c.st='quieta';c.arm.visible=false;},
  funde(g,id,aj){const m=muestra(id,2.1);m.rotation.y=PI/2;g.w.puestos.find(q=>q.t==='forja').m.add(m);g.z.forja={id,m,t:3.3,aj};},
  deCaja(id){return id==='calavera'||Object.hasOwn(SUERTE,id);},
  // llevas dos armas como mucho: con una, la nueva se suma; con dos, cambia la que tienes en la mano
  coge(g,id){const z=g.z,p=g.p;let s=0;if(z.eq.length<2){z.eq.unshift(id);p.am.unshift({n:0,r:0});}else{s=p.slot<2?p.slot:0;z.eq[s]=id;p.am[s]={n:0,r:0};}p.slot=s;this.llena(g,s,true);if(id==='rpg')p.cohetes=3;g.equip();g.ui.toast(p.st.name);},
  forjada(g,id){const z=g.z,p=g.p;z.niv[id]=(z.niv[id]||0)+1;const i=z.eq.indexOf(id);if(i>=0)this.llena(g,i,true);if(p.id===id)g.equip();sfx.charge();g.fx.lamp(g.cam.position,'#8f6bff',50);g.ui.toast('Lista: '+g.est(id).name);g.ui.weapon(p);},
  abre(g,k){if(!ZONAS[k])return;const z=g.z,c=z.cort[k];z.abre.add(k);if(c){c.fin=1;for(const b of c.bs)g.w.quita(b);}this.principal(g);z.campoT=0;sfx.charge();g.ui.toast(ZONAS[k].n+' · abierto');g.ui.miniMap();},
  // ---------- FIN ----------
  fin(g){if(g.state==='end')return;const z=g.z;Astral.fin(g);g.state='end';g.slow=.25;this.cobra(g);const nuevo=z.ronda>(S.st.rz||0);if(nuevo)S.st.rz=z.ronda;S.st.g++;save();ganaPase(PASE.partida+z.ronda*PASE.zombiRonda);retoPase('partida');sfx.horn(!!z.victoria);g.ui.endZ({victoria:z.victoria,xp:z.astral.xp,ronda:z.ronda,k:g.p.k,hs:g.p.hs,oro:z.tot,cuenta:z.pag,t:z.t,nuevo,riv:g.riv});}
};
