// Sangre de todos los modos: gotas que vuelan y manchan donde caen, salpicaduras en paredes y suelo, charcos que crecen,
// heridas en el cuerpo, miembros que saltan, huellas, regueros y salpicones en la pantalla.
// Todo va en lotes de tamaño fijo: por larga que sea la partida, la memoria y las llamadas de dibujo no crecen.
import {THREE,rand,clamp} from './util.js';
import {canvasTex} from './textures.js';
import {sfx} from './audio.js';
import {S} from './save.js';
import {Mu,CORTES,CABEZA} from './mutila.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),PI=Math.PI;
const ARRIBA=V(0,1,0),ABAJO=V(0,-1,0),EJE=V(0,0,1);
const a0=V(),a1=V(),a2=V(),n0=V(),t0=V(),b0=V(),c0=V(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),m0=new THREE.Matrix4();
// ---------- MANCHAS ----------
export const SALPICA=0,ESTALLA=1,PARED=2,CHARCO=3,FINA=4,RASTRO=5,HUELLA=6;
const LIMITE=[170,170,170,60,300,200,120];
const ROJO=['#a00606','#8a0404','#760303','#b00a08'];
function pinta(tipo){
  return (c,w)=>{
    const u=w/256;c.scale(u,u);c.translate(128,128);
    const color=()=>ROJO[Math.random()*4|0];
    const gota=(x,y,r,k=1,f=color(),g=0)=>{c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,r*k,g,0,6.29);c.fill();};
    // contorno irregular pero liso, como un liquido
    const borron=(x,y,r,f,irr=.22)=>{
      const n=14,R=Array.from({length:n},()=>r*rand(1-irr,1+irr)),P=R.map((q,i)=>[x+Math.cos(i/n*6.283)*q,y+Math.sin(i/n*6.283)*q]);
      c.fillStyle=f;c.beginPath();
      P.forEach((p,i)=>{const s=P[(i+1)%n],mx=(p[0]+s[0])/2,my=(p[1]+s[1])/2;if(i)c.quadraticCurveTo(...p,mx,my);else c.moveTo(mx,my);});
      const s=P[1];c.quadraticCurveTo(...P[0],(P[0][0]+s[0])/2,(P[0][1]+s[1])/2);c.fill();
    };
    // coagulo: mas oscuro hacia el centro, sin borde
    const fondo=(x,y,r)=>{const q=c.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(52,0,2,.95)');q.addColorStop(.55,'rgba(66,1,3,.7)');q.addColorStop(1,'rgba(90,2,3,0)');c.fillStyle=q;c.globalCompositeOperation='source-atop';c.fillRect(x-r,y-r,r*2,r*2);c.globalCompositeOperation='source-over';};
    // hilo que sale del centro, se afina y acaba en gota
    const hilo=(a,d,l,g)=>{
      const f=color(),x=Math.cos(a),y=Math.sin(a);
      c.fillStyle=f;c.beginPath();c.moveTo(x*d-y*g,y*d+x*g);c.lineTo(x*l,y*l);c.lineTo(x*d+y*g,y*d-x*g);c.fill();
      gota(x*l,y*l,rand(2,g*.75+2),.65,f,a);
    };
    if(tipo===SALPICA||tipo===ESTALLA){
      const g=tipo===ESTALLA?52:36;
      for(let i=0;i<(tipo===ESTALLA?30:18);i++)hilo(rand(6.28),g*.6,rand(g*1.2,118),rand(3,9));
      for(let i=0;i<70;i++){const a=rand(6.28),d=rand(g,122);gota(Math.cos(a)*d,Math.sin(a)*d,rand(.8,5)*(1.25-d/150),rand(.45,1),color(),a);}
      borron(0,0,g,ROJO[1],.3);for(let i=0;i<5;i++)borron(rand(-g,g)*.6,rand(-g,g)*.6,g*rand(.35,.6),ROJO[1],.3);fondo(rand(-8,8),rand(-8,8),g*1.35);
    }else if(tipo===PARED){
      for(let i=0;i<20;i++){const a=rand(6.28);c.save();c.translate(0,-46);hilo(a,18,rand(40,74),rand(3,8));c.restore();}
      for(let i=0;i<60;i++){const a=rand(6.28),d=rand(20,78);gota(Math.cos(a)*d,-46+Math.sin(a)*d,rand(.8,4.5),rand(.5,1),color(),a);}
      borron(0,-46,34,ROJO[1],.3);
      // chorretones que resbalan
      for(let i=0;i<11;i++){const x=rand(-44,44),l=rand(20,150)*(1-Math.abs(x)/90),g=rand(1.6,4.4),f=color(),y=-46+rand(-8,14);c.fillStyle=f;c.fillRect(x-g/2,y,g,l);gota(x,y+l,g*.95,1.5,f);}
      fondo(0,-46,52);
    }else if(tipo===CHARCO){
      for(let i=0;i<9;i++){const a=rand(6.28),d=rand(30,66);borron(Math.cos(a)*d,Math.sin(a)*d,rand(24,44),'#780303',.15);}
      borron(0,0,84,'#780303',.14);fondo(0,0,112);
      for(let i=0;i<16;i++){const a=rand(6.28),d=rand(98,122);gota(Math.cos(a)*d,Math.sin(a)*d,rand(1.5,4.5));}
    }else if(tipo===FINA){
      for(let i=0;i<44;i++){const a=rand(6.28),d=rand()**1.4*116;gota(Math.cos(a)*d,Math.sin(a)*d,rand(3,17)*(1.1-d/135),rand(.55,1),color(),a);}
    }else if(tipo===RASTRO){
      for(let i=0;i<26;i++){const x=rand(-34,34),l=rand(50,112);c.fillStyle=color();c.globalAlpha=rand(.6,1);c.beginPath();c.ellipse(x,rand(-10,10),rand(3,11),l,0,0,6.29);c.fill();}
      c.globalAlpha=1;for(let i=0;i<16;i++)gota(rand(-62,62),rand(-110,110),rand(1,4));
    }else{ // suela de bota: puntera y tacon con dibujo
      c.fillStyle=ROJO[2];c.beginPath();c.ellipse(0,-34,31,56,0,0,6.29);c.fill();c.beginPath();c.ellipse(0,64,24,31,0,0,6.29);c.fill();
      c.globalCompositeOperation='destination-out';for(let y=-84;y<96;y+=15)c.fillRect(-40,y,80,rand(4,6));
      for(let i=0;i<34;i++){c.beginPath();c.arc(rand(-34,34),rand(-90,94),rand(1,6),0,7);c.fill();}
    }
  };
}
const mats=[],lienzos=[];
const lienzo=t=>lienzos[t]||(lienzos[t]=canvasTex(256,256,pinta(t)));
const material=t=>mats[t]||(mats[t]=new THREE.MeshPhysicalMaterial({map:lienzo(t),roughness:t===CHARCO?.22:.45,specularIntensity:t===CHARCO?.3:.2,transparent:true,alphaTest:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
// ---------- GOTAS Y MANCHAS ----------
const N=2400;
export class Gore{
  constructor(){
    this.t=0;this.w=null;this.i=0;this.lleno=0;this.vivas=0;this.crecen=[];this.charcos=[];
    // las manchas cuelgan de la escena y no de los demas efectos, para que no desaparezcan en la repeticion
    this.suelo=new THREE.Group();
    this.lotes=LIMITE.map((n,t)=>{
      const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(),material(t),n);
      m.count=0;m.cur=0;m.frustumCulled=false;m.receiveShadow=true;m.userData.keep=1;m.renderOrder=t===CHARCO?1:2;this.suelo.add(m);return m;
    });
    const g=this.g=new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    const at=(k,n)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(N*n),n);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a;};
    this.P=at('gp',3);this.W=at('gv',3);this.Z=at('gs',1);this.vida=new Float32Array(N);this.mancha=new Uint8Array(N);
    // cada gota se estira hacia donde vuela y lleva un brillo de liquido
    this.gotas=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{luz:{value:1}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:'attribute vec3 gp,gv;attribute float gs;varying vec2 u;void main(){u=position.xy;vec4 c=viewMatrix*vec4(gp,1.);vec2 d=(viewMatrix*vec4(gv,0.)).xy;float l=length(d);d=l>.01?d/l:vec2(0.,1.);c.xy+=d*(position.y+.25)*gs*(1.+min(l*.34,3.2))+vec2(-d.y,d.x)*position.x*gs*(.78+.22*position.y);gl_Position=projectionMatrix*c;}',
      fragmentShader:'uniform float luz;varying vec2 u;void main(){float r=dot(u,u);if(r>1.)discard;vec3 c=mix(vec3(.52,.02,.02),vec3(.24,.0,.005),r);c+=vec3(.5,.2,.18)*smoothstep(.2,.0,length(u-vec2(-.3,.35)));gl_FragColor=vec4(c*luz,smoothstep(1.,.7,r));}'}));
    this.gotas.frustumCulled=false;this.gotas.userData.keep=1;
  }
  clear(){
    this.crecen.length=this.charcos.length=0;this.w=null;this.vida.fill(0);this.Z.array.fill(0);this.Z.needsUpdate=true;this.vivas=0;
    for(const m of this.lotes)m.count=m.cur=0;
    limpiaPantalla();
  }
  gota(x,y,z,vx,vy,vz,s,l,mancha){
    const i=this.i=(this.i+1)%N;
    this.P.setXYZ(i,x,y,z);this.W.setXYZ(i,vx,vy,vz);this.Z.setX(i,s);this.vida[i]=l;this.mancha[i]=mancha?1:0;this.vivas=1;
  }
  // abanico de gotas hacia d. abre: 0 un chorro recto, 1 en todas direcciones
  chorro(p,d,n,vel,abre,tam=1,marca=.25){
    n=Math.ceil(n*1.7*(S.set.q>0?1:.5)/(1+this.lleno*.3));
    for(let i=0;i<n;i++){
      const v=vel*rand(.3,1.15),e=abre*vel*.8;
      this.gota(p.x+rand(-.04,.04),p.y+rand(-.04,.04),p.z+rand(-.04,.04),d.x*v+rand(-e,e),d.y*v+rand(-e*.5,e)+vel*.12,d.z*v+rand(-e,e),(.005+.017*rand()**2.2)*tam,rand(.7,1.5),Math.random()<marca);
    }
  }
  // impacto en carne: sale casi todo por detras, algo vuelve hacia quien dispara
  golpe(p,d,k=1){
    this.lleno++;
    this.chorro(p,d,20*k,6.5,.32,1.1);
    a0.copy(d).negate();this.chorro(p,a0,9*k,2.8,.5,.9,.15);
    if(this.lleno>4)return;
    this.marca(PARED,p,d,4.5,rand(.7,1.15)*Math.sqrt(k));
    a0.copy(p).addScaledVector(d,rand(.3,1.1));this.marca(Math.random()<.5?SALPICA:FINA,a0,ABAJO,3,rand(.5,.9)*Math.sqrt(k));
  }
  // explosion de sangre en todas direcciones, con manchas en todo lo que haya alrededor
  revienta(p,k=1){
    this.chorro(p,ARRIBA,75*k,6,.75,1.7,.3);
    for(let i=0;i<Math.round(5+4*k);i++){a0.set(rand(-1,1),rand(-.55,.35),rand(-1,1)).normalize();this.marca(ESTALLA,p,a0,3.6,rand(.8,1.7)*Math.sqrt(k));}
    this.marca(ESTALLA,p,ABAJO,4,rand(1.7,2.3)*Math.sqrt(k));
  }
  // pega una mancha en lo primero que haya desde p hacia d. Devuelve su sitio en el lote o -1
  marca(t,p,d,max,size,giro){
    const w=this.w;if(!w)return -1;
    const l=w.ray(p.x,p.y,p.z,d.x,d.y,d.z,max);
    if(!Number.isFinite(l))return -1;
    n0.fromArray(w.hn);
    c0.copy(p).addScaledVector(d,l);
    const plano=Math.abs(n0.y)>.7;
    if(t===PARED&&plano)t=ESTALLA;else if(!plano&&(t===ESTALLA||t===SALPICA))t=PARED;
    if(plano){q0.setFromUnitVectors(EJE,n0);q0.multiply(q1.setFromAxisAngle(EJE,giro??rand(6.28)));}
    else{b0.copy(ARRIBA).addScaledVector(n0,-n0.y).normalize();t0.crossVectors(b0,n0);m0.makeBasis(t0,b0,n0);q0.setFromRotationMatrix(m0);}
    // si no cabe entera (un canto, una esquina) se encoge hasta que quepa
    if(size>.3)for(let i=0;i<4&&size>.12;i++){
      const s=size*.36;let cabe=true;
      for(let j=0;j<4&&cabe;j++){
        a2.set(j<2?j*2-1:0,j<2?0:j*2-5,0).multiplyScalar(s).applyQuaternion(q0).add(c0).addScaledVector(n0,.12);
        cabe=w.ray(a2.x,a2.y,a2.z,-n0.x,-n0.y,-n0.z,.2)<.2;
      }
      if(cabe)break;size*=.6;
    }
    // hay alfombras y tarimas pintadas unos centimetros por encima del suelo que se pisa
    c0.addScaledVector(n0,n0.y>.7?.05:.014);
    const m=this.lotes[t],i=m.cur;
    // una mancha nueva en el sitio de un charco que aun crecia: ese charco se da por perdido
    if(t===CHARCO){this.crecen=this.crecen.filter(q=>q.i!==i);this.charcos=this.charcos.filter(q=>q.i!==i);}
    m.setMatrixAt(i,m0.compose(c0,q0,a2.set(size,size*(plano&&t!==HUELLA&&t!==RASTRO?rand(.75,1):1),1)));
    m.instanceMatrix.needsUpdate=true;m.cur=(i+1)%LIMITE[t];m.count=Math.max(m.count,i+1);
    return i;
  }
  // charco que va creciendo unos segundos
  charco(p,size){
    a1.copy(p);a1.y+=.4;const i=this.marca(CHARCO,a1,ABAJO,2.6,size);if(i<0)return;
    const m=new THREE.Matrix4(),P=V(),Q=new THREE.Quaternion(),E=V();
    this.lotes[CHARCO].getMatrixAt(i,m);m.decompose(P,Q,E);
    const c={i,p:P,q:Q,e:E,r:0,t:0,T:rand(4,6.5)};
    this.crecen.push(c);this.charcos.push(c);this.crece(c);
  }
  crece(c){
    const k=.12+.88*Math.sqrt(Math.min(1,c.t/c.T));c.r=c.e.x*k*.36;
    const m=this.lotes[CHARCO];m.setMatrixAt(c.i,m0.compose(c.p,c.q,a2.copy(c.e).multiplyScalar(k)));m.instanceMatrix.needsUpdate=true;
  }
  pisado(p){return this.charcos.some(c=>Math.abs(c.p.y-p.y)<.4&&(c.p.x-p.x)**2+(c.p.z-p.z)**2<c.r*c.r);}
  update(dt){
    this.t+=dt;this.lleno=0;
    if(this.crecen.length){for(const c of this.crecen){c.t+=dt;this.crece(c);}this.crecen=this.crecen.filter(c=>c.t<c.T);}
    if(!this.vivas)return;
    // un salto grande de tiempo (al empezar la repeticion) borra las gotas que estuvieran en el aire
    if(dt>1){this.vida.fill(0);this.Z.array.fill(0);this.Z.needsUpdate=true;this.vivas=0;return;}
    const P=this.P.array,W=this.W.array;let vivas=0;
    for(let i=0;i<N;i++){
      if(this.vida[i]<=0)continue;
      const j=i*3;this.vida[i]-=dt;
      W[j+1]-=11*dt;
      const f=1-dt*.7;W[j]*=f;W[j+2]*=f;
      const x=W[j]*dt,y=W[j+1]*dt,z=W[j+2]*dt;
      if(this.mancha[i]&&this.w){
        const l=Math.hypot(x,y,z);
        if(l>1e-4){
          a0.set(P[j],P[j+1],P[j+2]);a1.set(x/l,y/l,z/l);
          if(this.marca(this.Z.array[i]>.022?SALPICA:FINA,a0,a1,l+.03,rand(9,20)*this.Z.array[i]+.06)>=0)this.vida[i]=0;
        }
      }
      if(this.vida[i]<=0){this.Z.array[i]=0;continue;}
      P[j]+=x;P[j+1]+=y;P[j+2]+=z;vivas++;
    }
    this.vivas=vivas;
    this.P.needsUpdate=this.W.needsUpdate=this.Z.needsUpdate=true;
  }
}
// ---------- PANTALLA ----------
let caja;const fotos=[];
function limpiaPantalla(){caja?.replaceChildren();}
// salpicones en el cristal: siempre por los bordes, para que nunca tapen la mira
export function pantalla(n){
  if(typeof document==='undefined')return;
  if(!caja){const h=document.querySelector('#hud');if(!h)return;caja=document.createElement('div');caja.style.cssText='position:absolute;inset:0;overflow:hidden';h.prepend(caja);}
  while(caja.childElementCount>8)caja.firstChild.remove();
  for(let i=0;i<n;i++){
    const t=[SALPICA,ESTALLA,PARED,FINA][Math.random()*4|0],foto=fotos[t]||(fotos[t]=`url(${lienzo(t).image.toDataURL()})`);
    const e=document.createElement('i'),a=rand(6.28),s=rand(16,46),g=t===PARED?0:rand(360);
    e.style.cssText=`position:absolute;width:${s}vmin;height:${s}vmin;left:${50+Math.cos(a)*rand(37,52)}%;top:${50+Math.sin(a)*rand(38,54)}%;margin:${-s/2}vmin;background:${foto} center/contain no-repeat;opacity:0`;
    caja.append(e);
    const ani=e.animate([{opacity:.85,transform:`rotate(${g}deg) scale(.75)`},{opacity:.8,transform:`rotate(${g}deg) scale(1)`,offset:.04},{opacity:.6,offset:.45},{opacity:0,transform:`translateY(${rand(2,6)}vh) rotate(${g}deg) scale(1.02)`}],{duration:rand(2200,4200)});
    ani.onfinish=()=>e.remove();
  }
}
// ---------- CUERPOS ----------
const HERIDAS=8,HUESOS=['head','neck','chest','spine','hips','uaR','faR','uaL','faL','thR','shR','thL','shL'];
let hg,hm;
function herida(ch,p,k){
  if(!ch?.bones||!ch.root.visible)return;
  if(!hg){
    hg=new THREE.IcosahedronGeometry(1,2);const a=hg.attributes.position;
    for(let i=0;i<a.count;i++){a0.fromBufferAttribute(a,i);const r=1+.28*Math.sin(a0.x*5+1)*Math.sin(a0.y*6)*Math.cos(a0.z*5);a.setXYZ(i,a0.x*r,a0.y*r,a0.z*r);}
    hg.computeVertexNormals();hm=new THREE.MeshStandardMaterial({color:'#520304',roughness:.16});
  }
  let h=null,b=1e9;
  for(const n of HUESOS){const q=ch.bones[n],d=q.getWorldPosition(a1).distanceToSquared(p);if(d<b&&q.scale.x>.5){b=d;h=q;}}
  if(!h)return;
  const L=ch.heridas??=[],i=ch.hi=((ch.hi??-1)+1)%HERIDAS;
  const m=L[i]??=Object.assign(new THREE.Mesh(hg,hm),{userData:{keep:1}});
  h.add(m);m.visible=true;m.position.copy(h.worldToLocal(a1.copy(p)));m.rotation.set(rand(6),rand(6),rand(6));m.scale.set(rand(.04,.07)*k,rand(.05,.1)*k,rand(.04,.07)*k);
}
// que pierde una persona al morir (los zombis tienen sus reglas en mutila.js)
export function despieza(head,s,parte){
  let m=0;
  if(explota(s)){for(const b of [1,2,4,8,CABEZA])if(Math.random()<.6)m|=b;return m;}
  if(quema(s))return 0;
  if(s.name==='Cuchillo')return Math.random()<.5?CABEZA:0;
  if(head)return Math.random()<.7?CABEZA:0;
  if(Math.random()<(s.pel?.7:.3))m=parte==='leg'?(Math.random()<.5?4:8):(Math.random()<.5?1:2);
  return m;
}
const explota=s=>!!s.rocket||['Granada','Explosión','Mortero','Supernova','Mina explosiva'].includes(s.name);
const quema=s=>!!(s.llama||s.trampa)||/fuego|Llamas|Ácido|eléctrica/.test(s.name||'');
const entero=ch=>{for(const m of ch.heridas||[])m.visible=false;};
export const Sangre={
  // una bala entra en alguien: la salpicadura general la pone fx.hitBody; aqui, la herida y lo propio de cada uno
  impacto(g,e,p,d,q,parte){
    const G=g.fx.gore;if(!G||e.sube>.2)return;
    const k=clamp(q/60,.5,1.8);e.sangra=G.t+7;
    if(!(e.sangro>G.t)){
      e.sangro=G.t+.05;
      G.chorro(p,d,16*k,8,.25,1.3);
      for(let i=0;i<3;i++)g.fx.smoke.add(p.x,p.y,p.z,d.x*rand(.5,2.4)+rand(-.5,.5),rand(0,.7),d.z*rand(.5,2.4)+rand(-.5,.5),.34*G.luz,.012,.012,.5,rand(.12,.26)*k,rand(.25,.5),0,.8);
      if(e.z&&!e.aj&&!e.jefe){e.vel.addScaledVector(d,k*1.6);if(parte==='leg')e.tropiezo=g.t+.38;}
    }
    if(!e.player||g.third)herida(e.ch,a2.copy(p).addScaledVector(d,.05).clone(),parte==='head'?.8:1);
  },
  muerte(g,e,by,head,from,s){
    const G=g.fx.gore;if(!G||e.frio>=1&&!e.jefe)return;
    G.w=g.w;e.sangra=0;e.murio=1;
    const K=e.tam||1,boom=explota(s),p=V(e.pos.x,e.pos.y+(head?1.55:1.1)*K,e.pos.z),d=p.clone().sub(from).setY(0);
    if(d.lengthSq()<.01)d.set(0,1,0);d.normalize();
    if(!quema(s)){
      if(boom)G.revienta(p,e.jefe?2.4:1.6);
      else{G.golpe(p,d,1.6);if(head)G.revienta(p,.75);}
      for(let i=0;i<(boom?9:4);i++)g.fx.smoke.add(p.x,p.y,p.z,rand(-1.4,1.4),rand(0,1.4),rand(-1.4,1.4),.32*G.luz,.012,.012,.55,rand(.3,.6),rand(.4,.8),0,1);
      for(let i=0;i<(boom?16:head?8:0);i++)g.fx.trozo(1,[p.x,p.y,p.z],[rand(-4,4),rand(1,6),rand(-4,4)],rand(.02,boom?.08:.05),rand(1.6,3),i%4?'#5a0808':'#c9b79c',e.pos.y);
      if(!e.z&&e.ch){e.corte=despieza(head,s,g.parte);this.corta(g,e,e.corte);}
      if(boom||head)sfx.carne(p,true);
      const l=g.cam.position.distanceTo(p);
      if(!e.player&&g.p.alive&&l<(boom?6:3.4))pantalla(s.name==='Cuchillo'?6:boom?5:3);
    }
    (g.cuerpos??=[]).push({e,ch:e.ch,t:0,late:0,seco:quema(s)});
    if(g.cuerpos.length>24)g.cuerpos.shift();
  },
  // miembros de una persona: muñon y trozo que sale volando
  corta(g,e,mask){
    if(!mask)return;
    for(const b in CORTES)if(mask&b){
      const h=e.ch.bones[CORTES[b]];h.updateWorldMatrix(true,false);
      const p=h.getWorldPosition(V()),q=h.getWorldQuaternion(new THREE.Quaternion());
      Mu.salta(g,e,+b,p,q);g.fx.gore.chorro(p,ARRIBA,22,4.5,.5,1.4,.3);
    }
    e.ch.corta(mask);e.ch.roto=1;
  },
  // la repeticion final empieza con los cuerpos enteros y los rompe al llegar el disparo
  recompone(L){for(const e of L)if(e.ch){if(e.ch.roto){e.ch.corta(0);e.ch.roto=0;}entero(e.ch);}},
  repite(g,e,p,d,boom){const G=g.fx.gore;if(!G)return;if(boom)G.revienta(p,1.6);else G.golpe(p,d,1.8);if(e.corte&CABEZA)G.revienta(p,.7);this.corta(g,e,e.corte|0);},
  // reguero de los zombis que se arrastran, y el que muere congelado se hace añicos
  paso(g,e){
    const G=g.fx.gore;if(!G)return;
    if(!e.alive&&!e.anicos&&e.hielo>g.t){
      e.anicos=true;
      for(let i=0;i<18;i++)g.fx.trozo(1,[e.pos.x,e.pos.y+rand(.4,1.7),e.pos.z],[rand(-3,3),rand(1,4),rand(-3,3)],rand(.06,.17),1.8,'#94ecff',e.pos.y);
      e.ch.root.visible=false;return;
    }
    if(e.alive&&e.rastra&&(!e.rastro||e.rastro.distanceToSquared(e.pos)>.2)){
      const a=e.rastro?Math.atan2(-(e.pos.x-e.rastro.x),-(e.pos.z-e.rastro.z)):e.yaw;
      e.rastro=e.pos.clone();a0.copy(e.pos);a0.y+=.3;G.marca(RASTRO,a0,ABAJO,1,.8,a);
    }
  },
  update(g,dt){
    const G=g.fx.gore;if(!G)return;
    if(G.w!==g.w){G.w=g.w;g.cuerpos=[];this.vida=null;for(const e of g.ents)e.pasos=0;}
    G.luz=g.z?.62:1;G.gotas.material.uniforms.luz.value=G.luz;
    if(!g.z)Mu.paso(g,dt);
    const cam=g.cam.position,p=g.p;
    if(p.alive&&this.vida-p.hp>4)pantalla(Math.min(6,1+(this.vida-p.hp)/14|0));
    this.vida=p.alive?p.hp:null;
    for(const e of g.ents){
      const ch=e.ch;
      // personaje nuevo en un cuerpo reutilizado, o alguien que reaparece: limpio y de una pieza
      if(ch&&e.alive&&(e.murio||ch.dueno!==e)){ch.dueno=e;e.murio=0;e.sangra=0;entero(ch);if(ch.roto){ch.corta(0);ch.roto=0;}}
      if(!e.alive||e.sube>0||!e.pos||e.pos.distanceToSquared(cam)>900)continue;
      const u=e.pisada??=e.pos.clone(),l=Math.hypot(e.pos.x-u.x,e.pos.z-u.z);
      if(l>3){u.copy(e.pos);continue;}
      if(G.charcos.length&&G.pisado(e.pos))e.pasos=12;
      if(l<.72)continue;
      const dx=(e.pos.x-u.x)/l,dz=(e.pos.z-u.z)/l;u.copy(e.pos);
      a1.copy(e.pos);a1.y+=.3;
      if(e.pasos>0&&!e.rastra){e.lp=-(e.lp||1);a1.x+=-dz*.11*e.lp;a1.z+=dx*.11*e.lp;e.pasos--;G.marca(HUELLA,a1,ABAJO,.6,.34,Math.atan2(-dx,-dz));}
      // herido: va dejando gotas
      if(e.sangra>G.t){a1.set(e.pos.x+rand(-.15,.15),e.pos.y+.3,e.pos.z+rand(-.15,.15));G.marca(FINA,a1,ABAJO,.8,rand(.25,.5));}
    }
    // los muertos: chorros al ritmo del corazon y charco debajo cuando ya estan en el suelo
    const L=g.cuerpos??=[];
    for(let i=L.length;i--;){
      const c=L[i],e=c.e;c.t+=dt;
      if(e.alive||c.t>2.3||!c.ch?.root.visible){L.splice(i,1);continue;}
      const f=e.falta|e.corte;
      if(!c.seco&&c.t<2&&(c.late-=dt)<=0){
        c.late=(c.t*2.6%1)<.45?.03:.09;
        const n=f&CABEZA?'neck':'chest';c.ch.bones[n].getWorldPosition(a2);
        c.ch.bones[n].getWorldQuaternion(q1);n0.copy(ARRIBA).applyQuaternion(q1);
        const p=a2.clone(),d=n0.clone(),k=1-c.t/2;
        G.chorro(p,d,f&CABEZA?5:2,(f&CABEZA?4.6:2)*k+.4,.16,1.2,.22);
      }
      if(!c.charco&&c.t>.65&&!e.lanza){c.charco=1;c.ch.bones.chest.getWorldPosition(a2);G.charco(a2.clone().setY(e.pos.y),rand(2.1,3)*(e.tam||1)*(c.seco?.5:1));}
    }
  }
};
