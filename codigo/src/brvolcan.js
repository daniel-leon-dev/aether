// Evento de la Batalla real: el volcán.
// - En el punto más alto de la zona se abre un cráter: retumba, echa una columna de humo y escupe bolas de lava.
// - Cada bola cae en un sitio de alrededor, revienta y deja un charco de lava que quema un rato.
// - Por la ladera baja un río de lava (siguiendo la pendiente) que quema a quien lo pise y a los coches.
// - Al acabar, la lava se enfría y en la roca quedan cristales de botín (cajas que pone el anfitrión).
// En red: el sitio y la semilla los manda el anfitrión ('bev'); las bolas y el río salen de la semilla y del terreno,
// así que caen igual en los dos. Cada uno se hace el daño a sí mismo y a sus bots; a los coches, el anfitrión.
import {THREE,clamp,lerp,rand} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {dado} from './coop.js';
import {AGUA} from './isla.js';
import {cargaAerea} from './botin.js';
import {Red} from './brred.js';

export const VOLCAN={dura:110,aviso:5,bolas:70,cerca:25,lejos:170,vuelo:[2.6,4.2],dano:150,radio:6,charco:3.2,charcoT:18,quema:14,rio:{largo:260,vel:2.6,ancho:5,quema:24,paso:3},enfria:8,coche:140,cajas:3};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V();
const lavaMat=()=>new THREE.MeshBasicMaterial({color:'#ff5a12',toneMapped:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3});
// brillo de la lava: k=1 al rojo, k=0 roca fría
const tinta=(m,k,pulso=0)=>m.color.setRGB(lerp(.13,1,k),lerp(.11,.33+pulso,k),lerp(.1,.05,k));

// ---------- el río: baja siempre por donde más cae el terreno ----------
function cauce(w,x,z){const P=[[x,z]],R=VOLCAN.rio;let h=w.h(x,z);
  for(let n=0;n*R.paso<R.largo;n++){let mx=null,mh=h+.05;
    for(let k=0;k<16;k++){const a=k/16*6.283,X=x+Math.cos(a)*R.paso,Z=z+Math.sin(a)*R.paso,H=w.h(X,Z);if(H<mh){mh=H;mx=[X,Z];}}
    if(!mx)break;[x,z]=mx;h=mh;P.push([x,z]);if(h<AGUA+.3)break;}
  return P;}
function rioModelo(w,P){const ge=new THREE.BufferGeometry(),pos=[],I=[],n=P.length,A=VOLCAN.rio.ancho/2;
  for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l,nz=dx/l,an=A*(.75+.25*Math.sin(i*.9));
    for(const s of[-1,1]){const x=P[i][0]+nx*an*s,z=P[i][1]+nz*an*s;pos.push(x,Math.max(w.h(x,z),AGUA)+.35,z);}
    if(i){const k=(i-1)*2;I.push(k,k+2,k+1,k+1,k+2,k+3);}}
  ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.setIndex(I);ge.computeVertexNormals();ge.setDrawRange(0,0);
  const m=new THREE.Mesh(ge,lavaMat());m.receiveShadow=true;m.frustumCulled=false;m.userData.keep=1;return m;}
// el cráter: anillo de rocas oscuras con lava brillando en medio
function crater(){const g=new THREE.Group(),roca=new THREE.MeshStandardMaterial({color:'#2a2421',roughness:1,flatShading:true}),r=dado(7);
  for(let i=0;i<14;i++){const a=i/14*6.283,q=new THREE.Mesh(new THREE.DodecahedronGeometry(1.6+r()*1.6,0),roca);q.position.set(Math.cos(a)*8,.6+r()*1.2,Math.sin(a)*8);q.scale.set(1.5,1+r()*1.2,1.5);q.rotation.set(r()*3,r()*3,0);q.castShadow=true;g.add(q);}
  const lava=new THREE.Mesh(new THREE.CircleGeometry(6.5,28),lavaMat());lava.rotation.x=-Math.PI/2;lava.position.y=.25;g.add(lava);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(9,16,10),new THREE.MeshBasicMaterial({color:'#ff7a2a',transparent:true,opacity:.18,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));halo.scale.y=.45;g.add(halo);
  g.userData={lava,halo};g.traverse(o=>{o.userData.keep=1;});return g;}
function bolaModelo(){const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(.9,0),new THREE.MeshStandardMaterial({color:'#3a2418',emissive:'#ff5a12',emissiveIntensity:2,roughness:.9,flatShading:true})));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.5,10,8),new THREE.MeshBasicMaterial({color:'#ffae37',transparent:true,opacity:.3,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false})));g.traverse(o=>{o.userData.keep=1;});return g;}
function charcoModelo(){const m=new THREE.Mesh(new THREE.CircleGeometry(VOLCAN.charco,18),lavaMat());m.rotation.x=-Math.PI/2;m.userData.keep=1;return m;}

export const Volcan={
  // quien manda: el punto más alto (en tierra) de la zona que viene
  sitio(g,m){const w=g.w;let b=null,bh=-1e9;
    for(let i=0;i<500;i++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*m.r*.85,x=m.x+Math.cos(a)*d,z=m.z+Math.sin(a)*d,h=w.h(x,z);if(h>bh&&h>AGUA+3){bh=h;b={x,z};}}
    if(!b)return null;
    // afina subiendo un poco más
    for(let k=0;k<40;k++){let mejor=null;for(let j=0;j<8;j++){const a=j/8*6.283,x=b.x+Math.cos(a)*4,z=b.z+Math.sin(a)*4,h=w.h(x,z);if(h>bh){bh=h;mejor={x,z};}}if(!mejor)break;b=mejor;}
    return{x:Math.round(b.x),z:Math.round(b.z)};},
  empieza(g,d){const br=g.br,w=g.w;this.limpia(g);if(![d.x,d.z,d.s].every(Number.isFinite))return;
    const r=dado(d.s|0),y=w.h(d.x,d.z),B=[],t0=Number.isFinite(d.t0)?d.t0:br.t;
    for(let i=0;i<VOLCAN.bolas;i++){const t=VOLCAN.aviso+(i/VOLCAN.bolas)*(VOLCAN.dura-VOLCAN.aviso-10)+r()*1.2,a=r()*6.283,q=lerp(VOLCAN.cerca,VOLCAN.lejos,Math.pow(r(),.8)),x=d.x+Math.cos(a)*q,z=d.z+Math.sin(a)*q;
      B.push({t,x,z,vuelo:lerp(VOLCAN.vuelo[0],VOLCAN.vuelo[1],q/VOLCAN.lejos)});}
    const c=crater();c.position.set(d.x,y,d.z);w.scene.add(c);
    const P=cauce(w,d.x,d.z),rio=rioModelo(w,P);w.scene.add(rio);
    br.volcan={x:d.x,z:d.z,y,t0,B,i:0,vuelan:[],charcos:[],c,rio,P,vis:0,humoT:0,retumbaT:0,golpeT:0,acabado:false,enfria:0};
    const p=g.p,dd=Math.hypot(p.pos.x-d.x,p.pos.z-d.z);
    g.ui.toast(dd<400?'¡El volcán va a entrar en erupción! Aléjate de la cima y de la lava':'Un volcán despierta en la zona · al enfriarse la lava deja cristales de botín (mira el mapa)');sfx.trueno?.(1);},
  paso(g,dt,live){const br=g.br,Vl=br.volcan;if(!Vl)return;const tt=br.t-Vl.t0,p=g.p,w=g.w,cam=g.cam.position,dc=Math.hypot(cam.x-Vl.x,cam.z-Vl.z),activo=tt<VOLCAN.dura;
    const u=Vl.c.userData;tinta(u.lava.material,activo?1:clamp(1-Vl.enfria/VOLCAN.enfria,0,1),activo?Math.sin(g.t*3)*.08:0);u.halo.material.opacity=activo?.18+Math.sin(g.t*5)*.05:0;
    // humo y retumbar
    if(activo&&dc<2500&&(Vl.humoT-=dt)<=0){Vl.humoT=tt<VOLCAN.aviso?.2:.05;for(let k=0;k<4;k++){const hy=rand(0,1);g.fx.smoke.add(Vl.x+rand(-5,5),Vl.y+2+hy*30,Vl.z+rand(-5,5),rand(-2,2),rand(9,16),rand(-2,2),.2,.18,.17,.95,rand(8,14)+hy*8,rand(7,11),0,-.5);}
      if(tt>VOLCAN.aviso)g.fx.spark.add(Vl.x+rand(-3,3),Vl.y+1,Vl.z+rand(-3,3),rand(-4,4),rand(10,18),rand(-4,4),3,1.2,.3,1,rand(.3,.6),rand(.8,1.6),0,-9);}
    if(activo&&(Vl.retumbaT-=dt)<=0){Vl.retumbaT=rand(3,6);if(dc<900)sfx.trueno?.(clamp(1-dc/900,.3,1));if(dc<350&&p.alive)p.shake=Math.min(1.6,(p.shake||0)+(1-dc/350)*.9);}
    // las bolas que tocan
    while(Vl.i<Vl.B.length&&Vl.B[Vl.i].t<=tt){const q=Vl.B[Vl.i++];if(tt-q.t>q.vuelo)continue;const m=bolaModelo();w.scene.add(m);Vl.vuelan.push({...q,m,o:V(Vl.x,Vl.y+2,Vl.z),f:V(q.x,Math.max(w.suelo(q.x,500,q.z),AGUA),q.z)});if(dc<600)sfx.boom?.(v0.set(Vl.x,Vl.y+2,Vl.z));}
    for(let i=Vl.vuelan.length;i--;){const b=Vl.vuelan[i],k=clamp((tt-b.t)/b.vuelo,0,1),alto=20+Math.hypot(b.f.x-b.o.x,b.f.z-b.o.z)*.45;
      b.m.position.set(lerp(b.o.x,b.f.x,k),lerp(b.o.y,b.f.y,k)+alto*4*k*(1-k),lerp(b.o.z,b.f.z,k));b.m.rotation.x+=dt*4;
      if(g.cam.position.distanceTo(b.m.position)<700&&Math.random()<.7){const q=b.m.position;g.fx.smoke.add(q.x,q.y,q.z,0,0,0,.3,.26,.24,.8,rand(1.4,2.4),1.4,0,.6);g.fx.spark.add(q.x,q.y,q.z,rand(-2,2),rand(-1,2),rand(-2,2),3,1.3,.3,1,rand(.3,.5),rand(.3,.6),0,-4);}
      if(k>=1){Vl.vuelan.splice(i,1);b.m.removeFromParent();this.cae(g,Vl,b.f,live);}}
    // charcos que se enfrían
    for(let i=Vl.charcos.length;i--;){const c=Vl.charcos[i];c.t-=dt;const k=clamp(c.t/4,0,1);tinta(c.m.material,k);if(c.t<=-6){c.m.removeFromParent();c.m.material.dispose();Vl.charcos.splice(i,1);}}
    // el río crece mientras dura y luego se enfría
    const largo=clamp((tt-VOLCAN.aviso-3)*VOLCAN.rio.vel,0,VOLCAN.rio.largo),n=Math.min(Vl.P.length,Math.floor(largo/VOLCAN.rio.paso)+1);if(n!==Vl.vis){Vl.vis=n;Vl.rio.geometry.setDrawRange(0,Math.max(0,n-1)*6);}
    if(activo){tinta(Vl.rio.material,1,Math.sin(g.t*2.3)*.07);if(dc<500&&Math.random()<.5&&n>1){const j=Math.random()*n|0,[x,z]=Vl.P[j];g.fx.smoke.add(x+rand(-2,2),w.h(x,z)+.4,z+rand(-2,2),0,rand(1,2.5),0,.4,.34,.3,.4,rand(1,2),rand(1.5,2.5),0,.2);}}
    else{Vl.enfria+=dt;const k=clamp(1-Vl.enfria/VOLCAN.enfria,0,1);tinta(Vl.rio.material,k);
      if(!Vl.acabado&&Vl.enfria>=VOLCAN.enfria)this.acaba(g,Vl);}
    if(live&&activo&&(Vl.golpeT-=dt)<=0){Vl.golpeT=.25;this.quema(g,Vl,n);}},
  // revienta una bola: daño a los míos alrededor y deja un charco
  cae(g,Vl,f,live){const d0=g.cam.position.distanceTo(f);if(d0<900){g.fx.boom(f.clone(),false,null);if(d0<500)sfx.boom(f);g.p.shake=Math.min(2.2,g.p.shake+Math.max(0,(30-d0)*.05));}
    for(let k=0;k<10;k++)g.fx.trozo?.(1,[f.x,f.y+.5,f.z],[rand(-6,6),rand(4,10),rand(-6,6)],rand(.12,.3),rand(1.5,2.5),k%2?'#3a2418':'#ff7a2a',f.y);
    if(live)for(const e of g.ents){if(!e.alive||e.fase||e.rem||e.aj)continue;const q=Math.hypot(e.pos.x-f.x,e.pos.z-f.z);if(q>VOLCAN.radio||Math.abs(e.pos.y-f.y)>5)continue;
      if(g.w.ray(e.pos.x,e.pos.y+1.6,e.pos.z,0,1,0,40)<40)continue;// bajo techo no llega
      g.damage(e,clamp(VOLCAN.dano*(1-q/VOLCAN.radio),15,VOLCAN.dano),null,false,f.clone(),{name:'Volcán'});}
    if(Vl.charcos.length<40){const m=charcoModelo();m.position.set(f.x,Math.max(g.w.h(f.x,f.z),AGUA)+.1,f.z);g.w.scene.add(m);Vl.charcos.push({m,x:f.x,y:m.position.y,z:f.z,t:VOLCAN.charcoT});}},
  // quien pisa lava se quema (cada cuarto de segundo); los coches, el anfitrión
  quema(g,Vl,n){const R=VOLCAN.rio,a2=R.ancho/2+.3;
    const enLava=(x,y,z)=>{for(const c of Vl.charcos)if(c.t>0&&Math.hypot(x-c.x,z-c.z)<VOLCAN.charco&&Math.abs(y-c.y)<1.6)return VOLCAN.quema;
      for(let i=0;i<n;i++){const[px,pz]=Vl.P[i];if(Math.abs(px-x)>a2||Math.abs(pz-z)>a2)continue;if(Math.hypot(px-x,pz-z)<a2&&Math.abs(y-g.w.h(px,pz))<1.6)return R.quema;}return 0;};
    for(const e of g.ents){if(!e.alive||e.fase||e.rem||e.aj||e.veh)continue;const q=enLava(e.pos.x,e.pos.y,e.pos.z);if(!q)continue;
      g.damage(e,q*.25,null,false,e.pos.clone(),{name:'Lava'});if(Math.random()<.6)g.fx.smoke.add(e.pos.x,e.pos.y+.3,e.pos.z,0,1.5,0,.3,.28,.26,.7,.6,1,0,.3);
      if(e.player&&!Vl.avisado){Vl.avisado=1;g.ui.toast('¡Estás pisando lava!');}}
    if(g.net&&!net.host)return;
    for(const v of g.br.veh){if(v.roto||v.T.aire)continue;if(!enLava(v.pos.x,v.pos.y,v.pos.z))continue;const q=VOLCAN.coche*.25;v.dano(g,q,null);if(g.net)Red.danoCoche(g,v,q);}},
  // la lava enfriada deja cristales de botín (los pone quien manda, viajan con la caja)
  acaba(g,Vl){Vl.acabado=true;if(g.state==='play')g.ui.toast('La lava se ha enfriado · hay cristales de botín en la roca del volcán');
    if(g.net&&!net.host)return;const n=Vl.vis,S=[[Vl.x+3,Vl.z+3]];for(let k=1;k<=VOLCAN.cajas;k++){const j=Math.floor(n*k/(VOLCAN.cajas+1));if(j>2&&Vl.P[j])S.push(Vl.P[j]);}
    for(const[x,z]of S)g.brCajaFija?.({x,y:Math.max(g.w.h(x,z),AGUA)+1,z},cargaAerea(Math.random).slice(0,6),'Cristal volcánico',null);},
  mapa(g,x,P,lw){const Vl=g.br.volcan;if(!Vl)return;const[a,b]=P(Vl.x,Vl.z),s=Math.abs(P(Vl.x+100,Vl.z)[0]-a)/100,on=g.br.t-Vl.t0<VOLCAN.dura;x.save();
    if(on){x.fillStyle='#ff5a1222';x.strokeStyle='#ff7a2a';x.lineWidth=lw;x.setLineDash([4,4]);x.beginPath();x.arc(a,b,VOLCAN.lejos*s,0,7);x.fill();x.stroke();x.setLineDash([]);}
    if(Vl.vis>1){x.strokeStyle=on?'#ff7a2a':'#5a4a40';x.lineWidth=lw*2;x.beginPath();for(let i=0;i<Vl.vis;i++){const[u,v]=P(Vl.P[i][0],Vl.P[i][1]);i?x.lineTo(u,v):x.moveTo(u,v);}x.stroke();}
    const r=lw>1.5?8:5.5;x.fillStyle='#3a2418';x.strokeStyle=on?'#ff7a2a':'#9a8a80';x.lineWidth=1.5;x.beginPath();x.moveTo(a-r,b+r*.7);x.lineTo(a-r*.3,b-r*.7);x.lineTo(a+r*.3,b-r*.7);x.lineTo(a+r,b+r*.7);x.closePath();x.fill();x.stroke();
    if(on){x.fillStyle='#ffae37';x.beginPath();x.arc(a,b-r*.7,r*.3,0,7);x.fill();}x.restore();},
  limpia(g){const Vl=g.br?.volcan;if(!Vl)return;Vl.c.removeFromParent();Vl.rio.removeFromParent();Vl.rio.geometry.dispose();for(const b of Vl.vuelan)b.m.removeFromParent();for(const c of Vl.charcos)c.m.removeFromParent();g.br.volcan=null;}
};
