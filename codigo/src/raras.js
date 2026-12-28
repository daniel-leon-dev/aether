// Lo que hacen las armas especiales de zombis (los datos y modelos estan en raras-armas.js).
// Los dos ordenadores pintan el efecto; solo el que mueve a los zombis (el anfitrion, o tu si juegas solo) decide a quien le pasa que.
import {THREE,clamp,rand} from './util.js';
import {glowTex} from './textures.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),A3=v=>[+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)],a=V(),b=V();
export const MINI=.38;
const pecho=(e,o=V())=>o.set(e.pos.x,e.pos.y+(e.rastra?.4:1.15)*(e.tam||1),e.pos.z);
const vivos=g=>g.ents.filter(e=>e.z&&e.alive&&!(e.sube>.7));
const manda=g=>!g.net||net.host;
// zombis dentro de un cono delante del cañon, con su distancia
const cono=(g,o,d,largo,cos)=>vivos(g).map(e=>{const p=pecho(e),l=p.distanceTo(o);return{e,l,k:p.sub(o).dot(d)/(l||1)};}).filter(q=>q.l<largo&&(q.k>cos||q.l<1.6&&q.k>.3)&&g.w.los(o,pecho(q.e,a))).sort((x,y)=>x.l-y.l);
const luego=(g,t,f)=>g.raras.cola.push({t,f});
function mata(g,e,by,n){
  if(!manda(g)||!e.alive)return;
  const s={name:n.name,id:n.id};
  g.damage(e,e.jefe?e.max*(n.jefe||.1):e.hp+1,by,false,by.pos.clone(),s,true);
}
const N={rayo:{name:'Centella',id:'centella',jefe:.16},viento:{name:'Vendaval',id:'vendaval',jefe:.1},hielo:{name:'Escarcha',id:'escarcha',jefe:.03},hueco:{name:'Abismo',id:'abismo',jefe:.02},mini:{name:'Menguante',id:'menguante',jefe:.07},vapor:{name:'Caldera',id:'vaporera',jefe:.035},patada:{name:'Patada',id:'menguante'}};
export const Rar={
  empieza(g){for(const h of g.raras?.huecos||[])h.m.removeFromParent();g.raras={cola:[],huecos:[],nubes:[]};},
  // k: que efecto; niv: mejoras de la Forja
  dispara(g,by,k,o,d,mz,niv=0){
    if(g.net&&by===g.p)net.manda({t:'zr',k,o:A3(o),d:A3(d),n:niv});
    sfx.raro(k,by===g.p?null:mz);
    this[k](g,by,o.clone(),d.clone().normalize(),mz.clone(),niv);
  },
  // ---------- CENTELLA: busca al que tengas delante y salta a los de alrededor ----------
  rayo(g,by,o,d,mz,niv){
    const t0=cono(g,o,d,42,.985)[0]?.e;
    if(!t0){const t=g.w.ray(o.x,o.y,o.z,d.x,d.y,d.z,42),p=o.clone().addScaledVector(d,Math.min(42,t));g.fx.bolt(mz,p);g.fx.bolt(mz,p);return;}
    const L=[t0],V2=vivos(g);
    while(L.length<9+niv*3){
      const u=pecho(L.at(-1),b);let m=null,md=7.5;
      for(const e of V2){if(L.includes(e))continue;const l=pecho(e,a).distanceTo(u);if(l<md){md=l;m=e;}}
      if(!m)break;L.push(m);
    }
    let de=mz.clone();
    L.forEach((e,i)=>luego(g,i*.09,()=>{
      const p=pecho(e);
      for(let j=0;j<3;j++)g.fx.bolt(de,p);
      de=p.clone();sfx.arc(p);g.fx.lamp(p,'#7fd0ff',45);
      for(let j=0;j<16;j++)g.fx.spark.add(p.x,p.y,p.z,rand(-4,4),rand(-1,4),rand(-4,4),.5,1.3,3,1,rand(.03,.08),rand(.2,.5),7);
      mata(g,e,by,N.rayo);
    }));
  },
  // ---------- VENDAVAL: todo lo que haya delante sale despedido ----------
  viento(g,by,o,d,mz,niv){
    const R=12+niv*2;
    for(let i=0;i<60;i++){a.set(rand(-1,1),rand(-.7,.7),rand(-1,1)).multiplyScalar(.45).add(d).normalize();const s=rand(14,30);g.fx.smoke.add(mz.x,mz.y,mz.z,a.x*s,a.y*s,a.z*s,.78,.9,.86,.34,rand(.3,.7),rand(.35,.75),0,3);}
    g.fx.lamp(mz,'#bfeee0',60);
    for(const{e,l}of cono(g,o,d,R,.6))luego(g,l/45,()=>{
      if(e.jefe&&e.alive&&manda(g)){e.vel.addScaledVector(d,9);e.at=0;}
      mata(g,e,by,N.viento);
    });
  },
  // ---------- ESCARCHA ----------
  hielo(g,by,o,d,mz,niv){
    for(let i=0;i<34;i++){a.set(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(.2).add(d).normalize();const s=rand(9,17);(i%3?g.fx.smoke:g.fx.spark).add(mz.x,mz.y,mz.z,a.x*s,a.y*s,a.z*s,.7,.92,1.1,.4,rand(.12,.4),rand(.45,.85),0,1.3);}
    if(!manda(g))return;
    for(const{e,l}of cono(g,o,d,10+niv*2,.86))luego(g,l/22,()=>{
      if(!e.alive)return;
      if(e.jefe){e.frio=Math.min(.85,(e.frio||0)+.25);mata(g,e,by,N.hielo);return;}
      e.frio=Math.min(1,(e.frio||0)+.6+niv*.2);
      if(e.frio>=1&&!(e.hielo>0)){e.hielo=5;e.hieloDe=by;e.at=0;}
    });
  },
  // cada fotograma, en quien mueve al zombi. true: esta congelado y no hace nada mas
  frio(g,e,dt){
    if(!e.frio)return false;
    if(e.hielo>0){
      e.hielo-=dt;e.vel.set(0,0,0);
      if(e.hielo<=0)mata(g,e,e.hieloDe?.pos?e.hieloDe:g.p,N.hielo);
      return true;
    }
    e.frio=Math.max(0,e.frio-dt*.09);
    return false;
  },
  // ---------- ABISMO ----------
  hueco(g,by,o,d,mz,niv){
    const t=g.trace(o,d,by,17),p=o.clone().addScaledVector(d,Math.max(1.5,t.d-.8)),h=g.w.ray(p.x,p.y,p.z,0,-1,0,12);
    if(h<1.2)p.y+=1.2-h;else if(h<12)p.y-=Math.min(1.2,h-1.2);
    g.fx.seg(mz,p,.035,'#a05aff',.3,0);g.fx.seg(mz,p,.012,'#ffffff',.2,0);
    const m=new THREE.Group(),n=new THREE.Mesh(new THREE.SphereGeometry(.5,24,18),new THREE.MeshBasicMaterial({color:'#000000'}));
    m.add(n);
    for(const[r,c,x]of[[.72,'#a24dff',1.25],[.95,'#ff8adf',1.45],[1.2,'#5a2cff',1.1]]){const q=new THREE.Mesh(new THREE.TorusGeometry(r,.05,8,48).scale(1,1,.3),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));q.rotation.x=x;m.add(q);}
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:'#8a3aff',blending:THREE.AdditiveBlending,depthWrite:false,opacity:.75}));s.scale.setScalar(4.6);m.add(s);
    m.position.copy(p);g.w.scene.add(m);
    g.raras.huecos.push({p,m,by,t:5+niv,R:8.5+niv,k:0});
  },
  // true: el agujero lo esta arrastrando
  chupa(g,e,dt){
    for(const h of g.raras.huecos){
      const dx=h.p.x-e.pos.x,dz=h.p.z-e.pos.z,l=Math.hypot(dx,dz);
      if(h.t<=0||l>h.R||Math.abs(h.p.y-e.pos.y)>4)continue;
      if(e.jefe){e.pos.x+=dx/(l||1)*1.4*dt;e.pos.z+=dz/(l||1)*1.4*dt;e.hT=(e.hT||0)-dt;if(e.hT<=0){e.hT=.5;mata(g,e,h.by,N.hueco);}return false;}
      const f=Math.min(l,(2.4+(h.R-l)*1.1)*dt);
      e.pos.x+=dx/(l||1)*f;e.pos.z+=dz/(l||1)*f;
      if(l<2.6)e.pos.y+=(h.p.y-.9-e.pos.y)*Math.min(1,dt*3);
      e.vel.set(dx/(l||1)*3,0,dz/(l||1)*3);e.yaw+=dt*(l<2.6?9:2);e.at=0;e.ground=l>2.6;
      if(l<.85)mata(g,e,h.by,N.hueco);
      return true;
    }
    return false;
  },
  // ---------- CALDERA: cada bala calienta la caldera; con 6, el siguiente tiro suelta el vapor ----------
  caldera(g,by,o,d,mz,niv){
    by.cal=(by.cal||0)+1;
    for(let i=0;i<3+by.cal;i++)g.fx.smoke.add(mz.x,mz.y+.02,mz.z,rand(-.4,.4),rand(.6,1.6),rand(-.4,.4),.85,.85,.85,.22,rand(.06,.14),rand(.5,1),0,1);
    if(by.cal===6){if(by===g.p){g.ui.toast('Caldera a presión · el próximo tiro suelta el vapor');sfx.raro('pita');}}
    else if(by.cal>6){by.cal=0;this.dispara(g,by,'vapor',o,d,mz,niv);}
  },
  // revienta donde da la bala: una nube que quema a quien esté dentro o entre en ella
  vapor(g,by,o,d,mz,niv){
    const t=g.trace(o,d,by,40),p=o.clone().addScaledVector(d,Math.max(.6,t.d-.3)),R=4.6+niv*.8;
    for(let i=0;i<70;i++){const w=rand(6.28),s=rand(2,9);g.fx.smoke.add(p.x,p.y,p.z,Math.cos(w)*s,rand(.5,5),Math.sin(w)*s,.95,.93,.9,.42,rand(.5,1.1),rand(1,2.2),0,2);}
    for(let i=0;i<40;i++)g.fx.spark.add(p.x,p.y,p.z,rand(-7,7),rand(0,7),rand(-7,7),2.4,1.1,.35,1,rand(.04,.1),rand(.3,.7),5);
    g.fx.lamp(p,'#ffb36a',70);
    g.raras.nubes.push({p,R,t:4+niv,by,ya:new Set(),q:0});
  },
  mini(g,by,o,d,mz,niv){
    const t=g.trace(o,d,by,45),p=o.clone().addScaledVector(d,t.d);
    g.fx.seg(mz,p,.03,'#ff7ad0',.25,0);
    for(let i=0;i<6;i++){const q=mz.clone().lerp(p,(i+1)/7);g.fx.spark.add(q.x,q.y,q.z,0,0,0,2.4,.7,1.8,.9,.5-i*.06,.3);}
    for(let i=0;i<34;i++){const w=rand(6.28);g.fx.spark.add(p.x,p.y,p.z,Math.cos(w)*rand(2,7),rand(-1,4),Math.sin(w)*rand(2,7),2.4,.6,1.8,1,rand(.05,.14),rand(.3,.7),3);}
    g.fx.lamp(p,'#ff7ad0',45);
    if(!manda(g))return;
    for(const e of vivos(g))if(pecho(e,a).distanceTo(p)<3.4+niv*.6){
      if(e.jefe){mata(g,e,by,N.mini);continue;}
      if(!(e.mini>0)){e.tam0=e.tam;this.talla(e,e.tam*MINI);}
      e.mini=8+niv*2;e.hp=1;e.at=0;
    }
  },
  talla(e,k){e.tam=k;e.hh=(e.rastra?.7:1.8)*k;e.h=e.hh;e.ch.root.scale.setScalar(k);},
  // en quien mueve al zombi: patada del que pase cerca, y al rato vuelve a crecer
  encogido(g,e,dt){
    if(!(e.mini>0))return;
    e.mini-=dt;e.ac=Math.max(e.ac,.5);
    for(const p of g.ents)if((p.player||p.rem)&&p.alive&&Math.hypot(p.pos.x-e.pos.x,p.pos.z-e.pos.z)<1.15&&Math.abs(p.pos.y-e.pos.y)<1.2){mata(g,e,p,N.patada);return;}
    if(e.mini<=0){this.talla(e,e.tam0);e.hp=e.max*.6;}
  },
  // ---------- AL MORIR: lo que se ve segun con que ---------- (en los dos ordenadores)
  muere(g,e,by,s){
    const n=s?.name,p=e.pos;
    if(e.frio>=1&&!e.jefe){g.fx.baja('hielo',p,e.tam);sfx.hielo(p);e.ch.root.visible=false;}
    else if(n==='Abismo'){g.fx.baja('vacio',p,.6);e.ch.root.visible=false;}
    else if((n==='Vendaval'||n==='Patada')&&by?.pos){
      const dx=p.x-by.pos.x,dz=p.z-by.pos.z,l=Math.hypot(dx,dz)||1,f=n==='Patada'?rand(11,15):rand(13,20);
      e.lanza=V(dx/l*f+rand(-2,2),n==='Patada'?rand(7,10):rand(5,9),dz/l*f+rand(-2,2));
      if(n==='Patada')sfx.patada(p);
    }
  },
  // el cuerpo de un muerto que ha salido volando
  vuela(g,e,dt){
    const v=e.lanza,p=e.pos;
    if(!v)return;
    v.y-=16*dt;
    const l=Math.hypot(v.x,v.z);
    if(l>.1&&g.w.ray(p.x,p.y+.5,p.z,v.x/l,0,v.z/l,l*dt+.4)<l*dt+.4){v.x*=-.25;v.z*=-.25;}
    p.x+=v.x*dt;p.z+=v.z*dt;
    const h=g.w.ray(p.x,p.y+.6,p.z,0,-1,0,30)-.6;
    if(v.y<0&&h<-v.y*dt){p.y-=h;e.lanza=null;e.mt=Math.min(e.mt,.6);}else p.y+=v.y*dt;
    e.dy+=dt*4;e.gy=p.y;
  },
  paso(g,dt){
    const R=g.raras;
    // nubes de la Caldera: vapor que sube y quema al que esté dentro
    for(let i=R.nubes.length;i--;){
      const n=R.nubes[i];n.t-=dt;
      if(n.t<=0){R.nubes.splice(i,1);continue;}
      for(let j=0;j<3;j++){const w=rand(6.28),r=Math.sqrt(Math.random())*n.R;g.fx.smoke.add(n.p.x+Math.cos(w)*r,n.p.y-.4+rand(.8),n.p.z+Math.sin(w)*r,rand(-.3,.3),rand(.6,1.8),rand(-.3,.3),.92,.9,.88,.26,rand(.6,1.2),rand(1,1.8),0,1.5);}
      if(!manda(g))continue;
      n.q-=dt;const toca=n.q<=0;if(toca)n.q=.5;
      for(const e of vivos(g)){
        if(Math.hypot(e.pos.x-n.p.x,e.pos.z-n.p.z)>n.R||Math.abs(e.pos.y-n.p.y)>3)continue;
        if(e.jefe){if(toca)mata(g,e,n.by,N.vapor);continue;}
        if(n.ya.has(e))continue;n.ya.add(e);e.ac=Math.max(e.ac||0,.4);
        // se va quemando un rato y cae
        const fin=rand(.7,2);for(let k=0;k<5;k++)luego(g,fin*k/5,()=>{if(!e.alive)return;const q=pecho(e);for(let m=0;m<5;m++)g.fx.spark.add(q.x+rand(-.25,.25),q.y+rand(-.6,.4),q.z+rand(-.25,.25),rand(-.5,.5),rand(1,3),rand(-.5,.5),2.4,.9,.25,1,rand(.04,.09),rand(.25,.5),2);});
        luego(g,fin,()=>mata(g,e,n.by,N.vapor));
      }
    }
    for(let i=R.cola.length;i--;){const q=R.cola[i];q.t-=dt;if(q.t<=0)q.listo=1;}
    const ya=R.cola.filter(q=>q.listo);
    if(ya.length){R.cola=R.cola.filter(q=>!q.listo);for(const q of ya)q.f();}
    for(let i=R.huecos.length;i--;){
      const h=R.huecos[i];
      h.t-=dt;h.k=Math.min(1,h.k+dt*3);
      const s=h.t>0?h.k*(1+Math.sin(g.t*9)*.04):Math.max(0,1+h.t*4);
      h.m.scale.setScalar(Math.max(.001,s));h.m.children.forEach((q,j)=>{if(j&&j<4)q.rotation.z+=dt*(5-j);});
      if(h.t>0){
        for(let j=0;j<2;j++){const w=rand(6.28),r=rand(2,h.R*.8),x=Math.cos(w)*r,z=Math.sin(w)*r,t=rand(.35,.6);g.fx.spark.add(h.p.x+x,h.p.y+rand(-1,.8),h.p.z+z,(-x-z*.5)*1.7/t,0,(-z+x*.5)*1.7/t,1.2,.35,2.8,.9,rand(.04,.1),t);}
        if((h.z=(h.z||0)-dt)<=0){h.z=.5;sfx.raro('zumba',h.p);}
      }else if(h.t<-.25){h.m.removeFromParent();R.huecos.splice(i,1);g.fx.lamp(h.p,'#8a3aff',80);sfx.boom(h.p);for(let j=0;j<40;j++)g.fx.spark.add(h.p.x,h.p.y,h.p.z,rand(-9,9),rand(-5,9),rand(-9,9),1.6,.5,3,1,rand(.05,.12),rand(.3,.7),4);}
    }
  }
};
export const VALE=['rayo','viento','hielo','hueco','mini','vapor'];
