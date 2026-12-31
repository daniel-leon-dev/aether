// El tren de la Batalla real: va y viene por la carretera más larga de la isla, sobre raíles.
// - Locomotora, dos plataformas para subirse (y disparar desde ellas) y un vagón blindado en medio.
// - El vagón blindado se fuerza manteniendo F junto a su cerradura (en la punta que da a la última plataforma).
//   Cuando se abre, el botín (como el de una caja fuerte) cae junto a la vía. Solo una vez por partida.
// - Quien está encima viaja con él; a quien está en la vía lo atropella.
// - Su posición sale solo del reloj de la partida (br.t, que el anfitrión sincroniza cada cuarto de segundo en brred.js), así que va igual en los dos ordenadores.
//   La apertura del vagón viaja con el mensaje 'btv'.
import {THREE,clamp,lerp,rand,angDiff} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {Co} from './coop.js';
import {cajaFuerte} from './botin.js';
import {ruido} from './brritmo.js';
import {Red} from './brred.js';

export const TREN={vel:14,acel:1.4,parada:16,recorte:38,abrir:6,alarma:600,minimo:320};
// vagones en orden desde la locomotora: largo, altura del suelo pisable (encima)
const VAGONES=[{k:'loco',L:10,top:3.75},{k:'plataforma',L:9,top:1.25},{k:'blindado',L:9,top:3.45},{k:'plataforma',L:9,top:1.25}],HUECO=1.1,ANCHO=3;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V();

// ---------- recorrido: la carretera más larga sin puentes, cada 2 m ----------
function recorrido(g){const G=g.br.G,w=g.w;let mejor=null,ml=0;
  for(const c of G.carreteras||[]){if(!c.P||c.P.length<8||(G.puentes||[]).some(b=>b.c===c))continue;let l=0;for(let k=1;k<c.P.length;k++)l+=Math.hypot(c.P[k][0]-c.P[k-1][0],c.P[k][1]-c.P[k-1][1]);if(l>ml){ml=l;mejor=c;}}
  if(!mejor||ml<TREN.minimo)return null;
  const X=[],Z=[];let resto=0;for(let k=1;k<mejor.P.length;k++){const[a,b]=mejor.P[k-1],[c,d]=mejor.P[k],l=Math.hypot(c-a,d-b);let t=resto;for(;t<l;t+=2){X.push(lerp(a,c,t/l));Z.push(lerp(b,d,t/l));}resto=t-l;}
  // quita la punta de cada pueblo (en el centro hay plaza y casas)
  const n=Math.round(TREN.recorte/2);X.splice(0,n);Z.splice(0,n);X.length-=n;Z.length-=n;Z.length=X.length;
  const H=X.map((x,i)=>w.h(x,Z[i])),Y=H.map((_,i)=>{let s=0,q=0;for(let j=-2;j<=2;j++){const k=clamp(i+j,0,H.length-1);s+=H[k];q++;}return Math.max(s/q,H[i])+.07;});
  return {X,Z,Y,L:(X.length-1)*2};}
// punto y rumbo a s metros del principio
function punto(R,s,o){const f=clamp(s/2,0,R.X.length-1.001),i=f|0,t=f-i;o.x=lerp(R.X[i],R.X[i+1],t);o.z=lerp(R.Z[i],R.Z[i+1],t);o.y=lerp(R.Y[i],R.Y[i+1],t);return o;}
function rumbo(R,s){const a=punto(R,s-3,{}),b=punto(R,s+3,{});return Math.atan2(b.x-a.x,b.z-a.z);}

// ---------- horario: parado en un extremo, acelera, va, frena, parado en el otro, y vuelta ----------
function tramo(D,t){const a=TREN.acel,vm=TREN.vel,ta=vm/a,da=vm*ta/2;
  if(D<2*da){const tp=Math.sqrt(D/a);if(t<tp)return[a*t*t/2,a*t];const u=Math.min(t-tp,tp);return[D/2+a*tp*u-a*u*u/2,a*(tp-u)];}
  const tc=(D-2*da)/vm;if(t<ta)return[a*t*t/2,a*t];if(t<ta+tc)return[da+vm*(t-ta),vm];const u=Math.min(t-ta-tc,ta);return[da+vm*tc+vm*u-a*u*u/2,vm-a*u];}
function duracion(D){const a=TREN.acel,vm=TREN.vel,ta=vm/a,da=vm*ta/2;return D<2*da?2*Math.sqrt(D/a):2*ta+(D-2*da)/vm;}
// devuelve [s de la cabeza, velocidad con signo]
function horario(T,t){const D=T.D,M=T.M,P=TREN.parada,ciclo=2*(P+M),u=((t%ciclo)+ciclo)%ciclo;
  if(u<P)return[0,0];if(u<P+M){const[s,v]=tramo(D,u-P);return[s,v];}if(u<2*P+M)return[D,0];const[s,v]=tramo(D,u-2*P-M);return[D-s,-v];}

// ---------- modelos ----------
const MAT={};const mt=(c,o={})=>MAT[c+JSON.stringify(o)]||(MAT[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.7,metalness:.3,...o}));
function caja(p,w,h,d,x,y,z,m){const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;p.add(q);return q;}
function bogies(g,L){const osc=mt('#26282a',{metalness:.6,roughness:.5}),r=mt('#3c3f42',{metalness:.8,roughness:.35});
  for(const z of[-L/2+1.8,L/2-1.8]){caja(g,2.2,.35,2.6,0,.55,z,osc);for(const s of[-1,1])for(const dz of[-.75,.75]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.16,14),r);w.rotation.z=Math.PI/2;w.position.set(s*.72,.42,z+dz);g.add(w);}}
  caja(g,ANCHO-.1,.3,L-.2,0,.9,0,osc);}
function locoModelo(L){const g=new THREE.Group(),rojo=mt('#b8322a'),am=mt('#e3b02b'),gris=mt('#3a3d40'),vid=mt('#1c2a33',{metalness:.9,roughness:.15});bogies(g,L);
  caja(g,2.5,2.2,L-3.4,0,2.15,-1.3,rojo);caja(g,2.6,.12,L-3.2,0,3.3,-1.3,gris);// capó largo
  caja(g,ANCHO,2.75,2.8,0,2.42,L/2-1.5,rojo);caja(g,ANCHO+.1,.14,3,0,3.86,L/2-1.5,gris);// cabina
  for(const s of[-1,1])caja(g,.04,.8,1.7,s*(ANCHO/2+.01),2.95,L/2-1.5,vid);caja(g,2.4,.8,.04,0,2.95,L/2-.09,vid);
  for(let i=0;i<5;i++){const f=caja(g,ANCHO+.02,.18,.06,0,1.3+i*.36,L/2-.06,i%2?gris:am);f.rotation.z=i%2?.0:0;}// franjas del morro
  const faro=new THREE.Mesh(new THREE.CircleGeometry(.2,14),new THREE.MeshBasicMaterial({color:'#fff3c4',toneMapped:false}));faro.position.set(0,3.55,L/2+.01);g.add(faro);
  const esc=new THREE.Mesh(new THREE.CylinderGeometry(.18,.22,.6,10),gris);esc.position.set(0,3.6,-L/2+2.6);g.add(esc);
  for(let i=0;i<4;i++)caja(g,2.3,.05,.5,0,3.37,-L/2+2+i*1.3,gris);// rejillas del capó
  const humo=new THREE.Object3D();humo.position.set(0,3.95,-L/2+2.6);g.add(humo);g.userData.humo=humo;return g;}
function plataformaModelo(L){const g=new THREE.Group(),mad=mt('#7a5a3a',{metalness:0,roughness:.9}),az=mt('#2e4a6b');bogies(g,L);
  caja(g,ANCHO,.22,L,0,1.14,0,mad);for(let i=0;i<L/1.1;i++)caja(g,ANCHO+.02,.02,.06,0,1.26,-L/2+.55+i*1.1,mt('#5a4028',{metalness:0,roughness:.95}));
  for(const s of[-1,1])for(let i=0;i<4;i++)caja(g,.12,.7,.12,s*(ANCHO/2-.06),1.6,-L/2+.8+i*(L-1.6)/3,az);
  for(const s of[-1,1])caja(g,.06,.06,L-1.4,s*(ANCHO/2-.06),1.9,0,az);return g;}
function blindadoModelo(L){const g=new THREE.Group(),ver=mt('#4d5a3c'),osc=mt('#2c3226',{metalness:.6}),am=mt('#e3b02b');bogies(g,L);
  caja(g,ANCHO,2.4,L,0,2.25,0,ver);caja(g,ANCHO+.12,.1,L+.1,0,3.5,0,osc);
  for(const s of[-1,1]){caja(g,.06,2,2.4,s*(ANCHO/2+.02),2.2,0,osc);for(let i=0;i<7;i++)for(const y of[1.25,3.25])caja(g,.06,.08,.08,s*(ANCHO/2+.04),y,-L/2+.6+i*1.3,osc);}
  // cerradura en la punta de delante (da a la plataforma)
  const cer=new THREE.Group();cer.position.set(0,2.2,-L/2-.06);g.add(cer);caja(cer,1.2,1.5,.12,0,0,0,osc);caja(cer,.5,.5,.1,0,0,-.08,am);
  const luz=new THREE.Mesh(new THREE.CircleGeometry(.09,10),new THREE.MeshBasicMaterial({color:'#ff3b2a',toneMapped:false}));luz.position.set(0,.45,-.14);luz.rotation.y=Math.PI;cer.add(luz);
  g.userData.luz=luz;return g;}
const MODELO={loco:locoModelo,plataforma:plataformaModelo,blindado:blindadoModelo};

// ---------- vía: balasto, traviesas y dos raíles ----------
function viaModelo(R){const g=new THREE.Group(),n=R.X.length;
  const cinta=(off,ancho,dy,m)=>{const P=[],I=[];for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=R.X[b]-R.X[a],dz=R.Z[b]-R.Z[a],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l;
      for(const s of[-1,1]){const o=off+s*ancho/2;P.push(R.X[i]+nx*o,R.Y[i]+dy,R.Z[i]+nz*o);}if(i){const k=(i-1)*2;I.push(k,k+2,k+1,k+1,k+2,k+3);}}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3));ge.setIndex(I);ge.computeVertexNormals();const q=new THREE.Mesh(ge,m);q.receiveShadow=true;g.add(q);};
  cinta(0,2.8,.03,mt('#5d5952',{metalness:0,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,side:THREE.DoubleSide}));
  for(const o of[-.72,.72])cinta(o,.1,.2,mt('#8d9094',{metalness:.85,roughness:.3,side:THREE.DoubleSide}));
  const k=Math.floor(R.L/1.3),tr=new THREE.InstancedMesh(new THREE.BoxGeometry(2.3,.12,.24),mt('#4a3826',{metalness:0,roughness:1}),k),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),S=V(1,1,1),o={};
  for(let i=0;i<k;i++){punto(R,i*1.3,o);Q.setFromAxisAngle(V(0,1,0),rumbo(R,i*1.3));M.compose(V(o.x,o.y+.1,o.z),Q,S);tr.setMatrixAt(i,M);}tr.receiveShadow=true;g.add(tr);return g;}

export const Tren={
  start(g){const br=g.br,R=recorrido(g);br.tren=null;if(!R)return;
    const largo=VAGONES.reduce((a,v)=>a+v.L,0)+HUECO*(VAGONES.length-1),D=R.L-largo-2;if(D<60)return;
    const T={R,D,M:duracion(D),largo,s:0,v:0,abierto:false,via:viaModelo(R),vag:[]};g.w.scene.add(T.via);
    let off=0;for(const d of VAGONES){const m=MODELO[d.k](d.L);m.rotation.order='YXZ';g.w.scene.add(m);const c={...d,m,off:off+d.L/2,cajas:[0,1,2].map(()=>({x0:0,x1:0,y0:0,y1:0,z0:0,z1:0,m:'metal'})),pos:V(),yaw:0};T.vag.push(c);off+=d.L+HUECO;}
    T.blindado=T.vag.find(c=>c.k==='blindado');br.tren=T;br.trenQ=null;br.trenT=0;this.coloca(g,T,true);
    if(g.net)Object.assign(Co.rx,this.rx);},
  // la locomotora va delante: su centro está a (largo - off) del final que mira al destino
  coloca(g,T,primera){const R=T.R,w=g.w;
    for(const c of T.vag){const s=T.s+T.largo-c.off,o=punto(R,s,{}),y=rumbo(R,s),a=punto(R,s-c.L/2+1,{}),b=punto(R,s+c.L/2-1,{});
      c.prev=primera?null:{x:c.pos.x,y:c.pos.y,z:c.pos.z,yaw:c.yaw};c.pos.set(o.x,Math.max(o.y,a.y,b.y)-.02,o.z);c.yaw=y;
      c.m.position.copy(c.pos);c.m.rotation.y=y;c.m.rotation.x=-Math.atan2(b.y-a.y,c.L-2);
      // choque: tres cajas a lo largo del vagón (alineadas a los ejes, así que algo más anchas en curva)
      const sx=Math.sin(y),cz=Math.cos(y),hx=Math.abs(sx)*c.L/6+Math.abs(cz)*ANCHO/2,hz=Math.abs(cz)*c.L/6+Math.abs(sx)*ANCHO/2;
      c.cajas.forEach((q,i)=>{if(!primera)w.quita(q);const d=(i-1)*c.L/3,x=c.pos.x+sx*d,z=c.pos.z+cz*d;q.x0=x-hx;q.x1=x+hx;q.z0=z-hz;q.z1=z+hz;q.y0=c.pos.y+.35;q.y1=c.pos.y+c.top;w.pon(q);});}},
  // posición local (x lateral, z a lo largo) de un punto respecto a un vagón
  local(c,x,z,yaw=c.yaw,px=c.pos.x,pz=c.pos.z){const dx=x-px,dz=z-pz,s=Math.sin(yaw),k=Math.cos(yaw);return[dx*k-dz*s,dx*s+dz*k];},
  paso(g,dt,live){const T=g.br.tren;if(!T)return;const br=g.br,[s,v]=horario(T,br.t);const parado=T.v===0;T.s=s;T.v=v;
    if(parado&&v!==0){const q=T.vag[0].pos;sfx.claxon(q);setTimeout(()=>sfx.claxon(q),380);}
    this.coloca(g,T,false);this.lleva(g,T,dt,live);
    const h=T.vag[0].m.userData.humo;if(h&&(T.humoT=(T.humoT||0)-dt)<=0){T.humoT=Math.abs(v)>1?.08:.35;h.getWorldPosition(v0);g.fx.smoke.add(v0.x,v0.y,v0.z,rand(-.3,.3),rand(1.5,2.6),rand(-.3,.3),.3,.3,.3,.6,rand(.8,1.4),rand(1.6,2.6),0,.4);}
    const u=T.blindado.m.userData.luz;if(u)u.material.color.set(T.abierto?'#4cff6a':(br.trenQ&&(br.t*6|0)%2)?'#ffd23a':'#ff3b2a');
    this.cerradura(g,T,dt,live);},
  // quien va encima viaja con el vagón; a quien está en la vía lo atropella
  lleva(g,T,dt,live){const vel=Math.abs(T.v);
    // los rivales de la red y los bots del otro ordenador ya llegan movidos por su dueño
    for(const e of g.ents){if(!e.alive||e.veh||e.fase||!e.pos||e.rem||e.aj)continue;
      for(const c of T.vag){if(!c.prev)continue;const[lx,lz]=this.local(c,e.pos.x,e.pos.z,c.prev.yaw,c.prev.x,c.prev.z);if(Math.abs(lx)>ANCHO/2+(e.r||.4)||Math.abs(lz)>c.L/2+(e.r||.4))continue;
        const top=c.prev.y+c.top;
        if(e.pos.y>top-.4&&e.pos.y<top+.9&&Math.abs(lx)<ANCHO/2+.1&&Math.abs(lz)<c.L/2+.1){// encima
          const s=Math.sin(c.yaw),k=Math.cos(c.yaw);e.pos.x=c.pos.x+lx*k+lz*s;e.pos.z=c.pos.z-lx*s+lz*k;e.pos.y+=c.pos.y-c.prev.y;
          if(e.yaw!=null)e.yaw+=angDiff(c.yaw,c.prev.yaw);break;}
        if(e.pos.y+1.7<c.prev.y+.3||e.pos.y>top-.4)continue;
        // en la vía: lo aparta hacia un lado y, si el tren va rápido, le hace daño
        const lado=lx>=0?1:-1,s=Math.sin(c.yaw),k=Math.cos(c.yaw),fuera=ANCHO/2+(e.r||.4)+.15;
        e.pos.x=c.pos.x+lado*fuera*k+lz*s;e.pos.z=c.pos.z-lado*fuera*s+lz*k;
        if(vel>2.5&&live&&(e.trenGolpe||0)<g.t){e.trenGolpe=g.t+.8;e.vel?.set(lado*k*7,5,-lado*s*7);g.damage(e,clamp(vel*9,30,180),null,false,e.pos.clone(),{name:'Tren'});sfx.impact?.(e.pos,'metal');if(e.player)e.shake=Math.min(2.5,(e.shake||0)+1.5);}
        break;}}
    // coches en la vía: los aparta y, si va rápido, los destroza (el daño lo pone el anfitrión)
    for(const v of g.br.veh){if(v.roto||v.T.aire)continue;for(const c of T.vag){const[lx,lz]=this.local(c,v.pos.x,v.pos.z);const an=(v.T.ancho||2)/2;if(Math.abs(lx)>ANCHO/2+an||Math.abs(lz)>c.L/2+an||Math.abs(v.pos.y-c.pos.y)>3)continue;
      const lado=lx>=0?1:-1,s=Math.sin(c.yaw),k=Math.cos(c.yaw),fuera=ANCHO/2+an+.2;v.pos.x=c.pos.x+lado*fuera*k+lz*s;v.pos.z=c.pos.z-lado*fuera*s+lz*k;v.v=0;
      if(vel>2.5&&live&&(!g.net||net.host)&&(v.trenGolpe||0)<g.t){v.trenGolpe=g.t+1;v.dano(g,vel*60,null);if(g.net)Red.danoCoche(g,v,vel*60);sfx.impact?.(v.pos,'metal');}break;}}},
  cerraduraPos(T,o){const c=T.blindado,s=Math.sin(c.yaw),k=Math.cos(c.yaw),d=-c.L/2-.4;return o.set(c.pos.x+s*d,c.pos.y+1.25,c.pos.z+k*d);},
  cerca(g,p){const T=g.br.tren;if(!T||T.abierto||!p.alive||p.veh||p.fase||p.cae)return false;this.cerraduraPos(T,v1);return Math.hypot(p.pos.x-v1.x,p.pos.z-v1.z)<2.3&&Math.abs(p.pos.y-v1.y)<1.6;},
  // mantener F junto a la cerradura; la alarma se oye lejos
  cerradura(g,T,dt,live){const br=g.br,p=g.p,quiere=live&&!br.libre&&g.keys.KeyF&&this.cerca(g,p);
    if(!quiere){br.trenQ=null;br.trenT=0;return;}
    if(!br.trenQ){br.trenQ=T;br.trenT=0;br.trenPit=0;ruido(br.ruidos,T.blindado.pos.x,T.blindado.pos.z,g.t,TREN.alarma,p.team);}
    br.trenT+=dt;p.cura=null;if((br.trenPit-=dt)<=0){br.trenPit=.3;sfx.beep((br.trenT*3|0)%2===0);}
    if(br.trenT>=TREN.abrir){br.trenQ=null;br.trenT=0;this.abre(g,p,false);}},
  // el botín cae al lado de la vía (el de quien lo abre se reparte por la red con la caja)
  abre(g,p,remoto){const T=g.br.tren;if(!T||T.abierto)return;T.abierto=true;const c=T.blindado;
    sfx.boom(c.pos);g.fx.flash?.(v0.copy(c.pos).setY(c.pos.y+2),false,1.5);
    if(remoto){g.ui.toast('Alguien ha forzado el vagón blindado del tren');return;}
    const s=Math.sin(c.yaw),k=Math.cos(c.yaw),lado=this.local(c,p.pos.x,p.pos.z)[0]>=0?1:-1,x=c.pos.x+lado*4.2*k,z=c.pos.z-lado*4.2*s,y=g.w.suelo(x,c.pos.y+6,z);
    g.brCajaFija?.({x,y,z},[...cajaFuerte(Math.random),{k:'kit',n:1}],'Vagón blindado',null,true);
    for(let i=0;i<20;i++)g.fx.smoke.add(x+rand(-.5,.5),y+.5,z+rand(-.5,.5),rand(-.6,.6),rand(1,3),rand(-.6,.6),.95,.8,.3,.8,rand(.8,1.4),rand(1.5,3),0,.3);
    g.ui.toast('¡Vagón abierto! El botín ha caído junto a la vía');if(g.net)net.manda({t:'btv'});},
  aviso(g,p){const T=g.br.tren;if(!T||!this.cerca(g,p))return null;return g.br.trenQ?'':'Mantén <kbd>F</kbd> para forzar el vagón blindado · suena una alarma';},
  progreso(g){const br=g.br;return br.trenQ?[`Forzando el vagón blindado · ${Math.max(0,TREN.abrir-br.trenT).toFixed(1).replace('.',',')} s`,clamp(br.trenT/TREN.abrir,0,1)]:null;},
  // F junto a una plataforma: subes de un salto
  tecla(g,p){const T=g.br.tren;if(!T||p.veh||p.fase||!p.alive||p.cae)return false;
    for(const c of T.vag){if(c.k!=='plataforma')continue;const[lx,lz]=this.local(c,p.pos.x,p.pos.z);if(Math.abs(lx)>ANCHO/2+2.2||Math.abs(lz)>c.L/2-.5||p.pos.y>c.pos.y+c.top-.3||p.pos.y<c.pos.y-1.5)continue;
      const s=Math.sin(c.yaw),k=Math.cos(c.yaw),nx=clamp(lx,-.9,.9);p.pos.set(c.pos.x+nx*k+lz*s,c.pos.y+c.top+.05,c.pos.z-nx*s+lz*k);p.vel.set(0,0,0);sfx.step?.(null,.5);return true;}
    return false;},
  avisoSubir(g,p){const T=g.br.tren;if(!T||p.veh||p.fase)return null;for(const c of T.vag){if(c.k!=='plataforma')continue;const[lx,lz]=this.local(c,p.pos.x,p.pos.z);if(Math.abs(lx)<=ANCHO/2+2.2&&Math.abs(lz)<=c.L/2-.5&&p.pos.y<c.pos.y+c.top-.3&&p.pos.y>c.pos.y-1.5)return'<kbd>F</kbd>Subir al tren';}return null;},
  mapa(g,x,P,lw){const T=g.br.tren;if(!T)return;const R=T.R;x.save();x.strokeStyle='#3a3226';x.lineWidth=lw*2.6;x.beginPath();for(let i=0;i<R.X.length;i+=4){const[a,c]=P(R.X[i],R.Z[i]);i?x.lineTo(a,c):x.moveTo(a,c);}x.stroke();
    x.strokeStyle='#c9c2b0';x.lineWidth=lw;x.setLineDash([3,3]);x.stroke();x.setLineDash([]);
    for(const c of T.vag){const[a,b]=P(c.pos.x,c.pos.z),q=lw>1.5?5:3.5;x.save();x.translate(a,b);x.rotate(-c.yaw+Math.PI);x.fillStyle=c.k==='loco'?'#b8322a':c.k==='blindado'?(T.abierto?'#6b7a5a':'#e3b02b'):'#7a5a3a';x.strokeStyle='#fff';x.lineWidth=1;x.fillRect(-q*.55,-q,q*1.1,q*2);x.strokeRect(-q*.55,-q,q*1.1,q*2);x.restore();}
    x.restore();},
  rx:{btv(g,R){Tren.abre(g,R,true);}},
  limpia(g){const T=g.br?.tren;if(!T)return;T.via.removeFromParent();for(const c of T.vag){c.m.removeFromParent();for(const q of c.cajas)g.w.quita(q);}g.br.tren=null;}
};
