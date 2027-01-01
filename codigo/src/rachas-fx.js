// Todo lo que se ve de las rachas: el aviso al ganarlas y lo que pasa en el mapa al usarlas.
// Aquí no se hace daño a nadie ni se decide nada; eso está en rachas.js.
import {THREE,rand,clamp} from './util.js';
import {glowTex} from './textures.js';

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const $ = q => document.querySelector(q);
const LISTA = [];
let grupo = null;

// color de cada racha y dibujo de su emblema, en una caja de 48 x 48
export const ESTILO = {
  radar:{c:'#8cbcff',i:'<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="9"/><path d="M24 24 36 12"/><circle cx="31" cy="30" r="2" fill="currentColor"/>'},
  perro:{c:'#e0a35c',i:'<path d="M9 30c2-6 7-9 13-9h9l4-7 3 1 1 5 5 3-2 5h-6l-3 3v9h-4l-1-7H18l-2 7h-4l1-8c-2-1-4-1-4-2z" fill="currentColor"/><path d="M9 30c-3-1-4-4-3-7"/>'},
  paquete:{c:'#ffcf6b',i:'<path d="M7 20a17 14 0 0 1 34 0M7 20l12 11M41 20 29 31M24 6v25"/><path d="M17 31h14v11H17z" fill="currentColor"/>'},
  mortero:{c:'#ff9a4a',i:'<path d="M24 5c6 6 7 13 5 22H19C17 18 18 11 24 5z" fill="currentColor"/><path d="M19 27l-5 7M29 27l5 7M8 42h32M16 37l-3 5M32 37l3 5"/>'},
  torreta:{c:'#ff7a5e',i:'<path d="M12 15h17v11H12z" fill="currentColor"/><path d="M29 18h14M29 23h14M20 26v6M20 32 10 43M20 32l10 11M20 32v11"/>'},
  dron:{c:'#6fe3e0',i:'<path d="M18 20h12v9H18z" fill="currentColor"/><path d="M18 21 10 14M30 21l8-7M18 28l-8 7M30 28l8 7M4 14h12M32 14h12M4 35h12M32 35h12M24 29v6"/>'},
  supernova:{c:'#c9a4ff',i:'<path d="M24 3l4 16 17 5-17 5-4 16-4-16-17-5 17-5z" fill="currentColor"/><path d="M10 10l5 5M38 10l-5 5M10 38l5-5M38 38l-5-5"/>'}
};
export const emblema = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${ESTILO[k].i}</svg>`;

// ---------- piezas ----------
const brillo = (color,extra) => new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,fog:false,toneMapped:false,
  blending:THREE.AdditiveBlending,side:THREE.DoubleSide,...extra});
const halo = color => new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color,transparent:true,depthWrite:false,fog:false,
  toneMapped:false,blending:THREE.AdditiveBlending}));
// muro de luz sin tapas que se apaga hacia arriba; mide 1 de radio y 1 de alto
function muro(color) {
  const g = new THREE.CylinderGeometry(1,1,1,72,1,true).translate(0,.5,0), y = g.attributes.position, c = [];
  for(let i=0;i<y.count;i++) {const v = y.getY(i)>.5 ? 0 : 1;c.push(v,v,v);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  return new THREE.Mesh(g,brillo(color,{vertexColors:true}));
}
function libera(o) {
  o.removeFromParent();
  o.traverse(x=>{x.isSprite || x.geometry?.dispose();x.material?.dispose();});
}
// f recibe de 0 a 1 lo que lleva hecho; si devuelve false, se acaba antes
function mete(g, o, dura, f) {
  if(!grupo) {grupo = new THREE.Group();grupo.userData.keep = 1;}
  if(grupo.parent !== g.w.scene)g.w.scene.add(grupo);
  grupo.add(o);
  LISTA.push({o,dura,f,t:0});
  f(0,0);
}
function onda(g, p, color, radio, dura, alto=2.5, espera=0) {
  const m = muro(color);
  m.position.copy(p);
  mete(g,m,dura+espera,k=>{
    const u = (k*(dura+espera)-espera)/dura;
    m.visible = u >= 0;
    const r = Math.max(.1,radio*(1-(1-u)**2));
    m.scale.set(r,alto*(1-u*.5),r);
    m.material.opacity = (1-u)*.8;
  });
}
function avion() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({color:'#56627a',metalness:.5,roughness:.5});
  const caja = (x,y,z,px,py,pz) => {const o = new THREE.Mesh(new THREE.BoxGeometry(x,y,z),m);o.position.set(px,py,pz);g.add(o);};
  const casco = new THREE.Mesh(new THREE.CapsuleGeometry(1.1,9,6,14).rotateX(Math.PI/2),m);
  g.add(casco);
  caja(17,.22,2.2,0,.7,-.6);
  caja(6,.16,1.2,0,.8,5.2);
  caja(.2,2.4,1.5,0,1.9,5.2);
  for(const x of [-5,-2.7,2.7,5]) {
    caja(.6,.6,2,x,.4,-1.2);
    const h = halo('#8fc4ff');
    h.scale.setScalar(1.8);
    h.position.set(x,.4,.4);
    g.add(h);
  }
  return g;
}

// ---------- avisos en pantalla ----------
const cola = [];
let puesto = null, reloj = 0;
function siguiente() {
  clearTimeout(reloj);
  puesto?.remove();
  puesto = null;
  // la cuenta atrás de la supernova va en el mismo sitio: los avisos esperan
  if(cola.length && $('#nova')) {reloj = setTimeout(siguiente,400);return;}
  const a = cola.shift(), hud = $('#hud');
  hud.classList.toggle('conracha',!!a);
  if(!a)return;
  const d = puesto = document.createElement('div');
  d.dataset.k = a.k;
  d.className = 'racha-av'+(a.k==='supernova'?' max':'');
  d.style.setProperty('--c',ESTILO[a.k].c);
  d.innerHTML = `<i>${emblema(a.k)}</i><div><small>Racha de ${a.n}</small><b>${a.nombre}</b></div><kbd>${a.tecla}</kbd>`;
  hud.append(d);
  // con varias seguidas, cada una dura menos
  reloj = setTimeout(siguiente,cola.length?1300:2800);
}

let ex = 1; // cuanta luz queda en el mapa: baja con la supernova y se dispara al estallar
export const Fx = {
  start() {
    for(const e of LISTA)libera(e.o);
    LISTA.length = cola.length = 0;
    clearTimeout(reloj);
    puesto?.remove();
    puesto = null;
    ex = 1;
    $('#hud').classList.remove('conracha');
    $('#nova')?.remove();
  },

  gana(k, r) {
    cola.push({k,n:r.bajas,nombre:r.n,tecla:r.tecla});
    if(!puesto)siguiente();
  },

  // al usarla, su aviso ya sobra
  usada(k) {
    const i = cola.findIndex(a=>a.k===k);
    if(i >= 0)cola.splice(i,1);
    if(puesto && (puesto.dataset.k===k || $('#nova')))siguiente();
  },

  // en las repeticiones no se ve nada de esto
  ve(si) {if(grupo)grupo.visible = si;},
  luz:() => ex,

  update(g, dt) {
    ex += (1-ex)*(1-Math.exp(-2.2*dt));
    for(const e of [...LISTA]) {
      e.t += dt;
      if(e.t < e.dura && e.f(e.t/e.dura,dt) !== false)continue;
      libera(e.o);
      LISTA.splice(LISTA.indexOf(e),1);
    }
  },

  // tres ondas que recorren el mapa y una columna de luz donde pillan a un rival
  radar(g) {
    const p = g.p.pos.clone(), R = 70, T = 1.8;
    for(let i=0;i<3;i++)onda(g,p,'#4f9dff',R,T,3.2,i*.3);
    for(const e of g.ents) {
      if(!e.alive || !g.enemies(g.p,e))continue;
      const d = Math.hypot(e.pos.x-p.x,e.pos.z-p.z), llega = T*(1-Math.sqrt(Math.max(0,1-d/R)));
      const m = muro('#ff5b47');
      mete(g,m,llega+1.6,k=>{
        const u = (k*(llega+1.6)-llega)/1.6;
        m.visible = u >= 0 && e.alive;
        m.position.copy(e.pos);
        m.scale.set(.45*(1-u*.6),9,.45*(1-u*.6));
        m.material.opacity = (1-u)*.8;
      });
    }
  },

  // cruza por delante de ti y pasa por encima del sitio al cabo de "tarda" segundos
  avion(g, p, yaw, tarda) {
    const m = avion(), dx = Math.cos(yaw), dz = -Math.sin(yaw), v = 44, dura = tarda+2.6;
    m.rotation.y = Math.atan2(-dx,-dz);
    mete(g,m,dura,k=>{
      const d = (k*dura-tarda)*v;
      m.position.set(p.x+dx*d,p.y+19+Math.max(0,d)*.08,p.z+dz*d);
      m.rotation.z = Math.sin(k*3)*.12;
    });
  },
  paracaidas(m) {
    const g = new THREE.Group(), tela = new THREE.Mesh(new THREE.SphereGeometry(1.7,14,6,0,Math.PI*2,0,1.25),
      new THREE.MeshStandardMaterial({color:'#e8d9b8',roughness:.9,side:THREE.DoubleSide}));
    tela.position.y = 1.9;
    g.add(tela);
    const c = new THREE.MeshBasicMaterial({color:'#2a2f3a'});
    for(let i=0;i<6;i++) {
      const a = i*Math.PI/3, s = new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,4).translate(0,.5,0),c), h = V(Math.cos(a)*1.55,1.75,Math.sin(a)*1.55);
      s.position.y = .7;
      s.scale.y = h.length();
      s.quaternion.setFromUnitVectors(V(0,1,0),h.normalize());
      g.add(s);
    }
    m.add(g);
    return g;
  },
  polvo(g, p, color='#ffcf6b') {
    onda(g,p,color,4.5,.6,.9);
    for(let i=0;i<18;i++) {
      const a = i/18*Math.PI*2;
      g.fx.smoke.add(p.x+Math.cos(a)*.5,p.y+.15,p.z+Math.sin(a)*.5,Math.cos(a)*3.2,rand(.2,.7),Math.sin(a)*3.2,.6,.56,.5,.45,.6,rand(.6,1),0,1.4);
    }
  },

  // marca en el suelo y proyectil que baja; f son los segundos que faltan
  obus(g, n) {
    const falta = n.t-g.t, cae = .75, alto = Math.min(34,g.w.ray(n.p.x,n.p.y+.2,n.p.z,0,1,0,34));
    const o = new THREE.Group(), anillo = new THREE.Mesh(new THREE.RingGeometry(.86,1,40).rotateX(-Math.PI/2),brillo('#ff4a2a'));
    const bala = new THREE.Mesh(new THREE.ConeGeometry(.16,.9,10).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:'#ffd9a0',toneMapped:false}));
    const cola = halo('#ff8a3a');
    cola.scale.setScalar(2.2);
    bala.add(cola);
    o.add(anillo,bala);
    o.position.copy(n.p);
    anillo.position.y = -.48;
    mete(g,o,falta,k=>{
      const f = falta*(1-k);
      anillo.scale.setScalar(.6+2.4*(1-k));
      anillo.material.opacity = .35+.5*Math.abs(Math.sin(f*14));
      bala.visible = f < cae;
      bala.position.y = alto*f/cae;
      if(bala.visible)for(let i=0;i<3;i++)g.fx.spark.add(n.p.x+rand(-.1,.1),n.p.y+bala.position.y+rand(.3,2.2),n.p.z+rand(-.1,.1),rand(-.4,.4),rand(0,2),rand(-.4,.4),2.6,1,.25,.9,rand(.15,.4),rand(.2,.45));
    });
  },
  impacto(g, p) {
    onda(g,p.clone().setY(p.y-.4),'#ff8a3a',8,.5,1.8);
    for(let i=0;i<16;i++) {
      const a = rand(Math.PI*2), s = rand(1,4);
      g.fx.spark.add(p.x,p.y+.3,p.z,Math.cos(a)*s,rand(8,15),Math.sin(a)*s,2.6,rand(.6,1.1),.2,1,rand(.08,.18),rand(.9,1.7),11);
    }
  },

  // haz de la torreta: llega hasta la primera pared
  laser(cabeza) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,6,1,true).rotateX(Math.PI/2).translate(0,0,-.5),brillo('#ff3a28',{opacity:.55}));
    m.position.set(0,.09,-.28);
    cabeza.add(m);
    return m;
  },
  despliega(g, p, color) {
    onda(g,p,color,3.4,.55,1.6);
    for(let i=0;i<22;i++) {
      const a = rand(Math.PI*2), s = rand(1.5,4);
      g.fx.spark.add(p.x,p.y+.3,p.z,Math.cos(a)*s,rand(1,4),Math.sin(a)*s,2.4,1.6,.7,1,rand(.04,.08),rand(.3,.7),8);
    }
  },
  estela(g, p) {
    if(Math.random() < .5)g.fx.spark.add(p.x+rand(-.3,.3),p.y+.05,p.z+rand(-.3,.3),0,-.7,0,.3,1.4,2.2,.6,rand(.06,.12),.45);
  },
  adios(g, p, arc) {
    g.fx.boom(p,arc,g.mancha(p));
    onda(g,p,arc?'#5aa2ff':'#ff8a3a',5,.5,1);
  },

  // la estrella crece delante de quien la lanza mientras el mapa se queda a oscuras
  estrella(g, o, dura) {
    const s = new THREE.Group(), y = o.by.yaw;
    s.position.set(o.by.pos.x-Math.sin(y)*34,o.by.pos.y+27,o.by.pos.z-Math.cos(y)*34);
    o.estrella = s.position.clone();
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(1,28,18),new THREE.MeshBasicMaterial({color:'#fff4dc',fog:false,toneMapped:false}));
    const fuera = halo('#8a5aff'), dentro = halo('#ffc878');
    const aros = [1.7,2.2,2.8].map(r=>new THREE.Mesh(new THREE.TorusGeometry(r,.035,6,80),brillo('#c9a4ff')));
    s.add(fuera,dentro,nucleo,...aros);
    const n = document.createElement('div');
    n.id = 'nova';
    $('#nova')?.remove();
    n.innerHTML = `<div><small>Supernova</small><b></b></div>`;
    if(!g.p.alive || o.by===g.p || !g.enemies(g.p,o.by))n.className = 'mia';
    $('#hud').append(n);
    let seg = 0;
    mete(g,s,dura+1,(k,dt)=>{
      if(dt && !g.racha.obj.includes(o)) {n.remove();return false;}
      const u = clamp((dura-(o.fin-g.t))/dura,0,1), late = 1+Math.sin(g.t*(8+u*26))*.06;
      nucleo.scale.setScalar((.3+u*u*3.4)*late);
      dentro.scale.setScalar((4+u*26)*late);
      fuera.scale.setScalar(9+u*62);
      aros.forEach((a,i)=>{
        a.scale.setScalar((3.6-u*2.4)*(1+i*.12));
        a.rotation.set(g.t*(1.1+i*.5)*(1+u),g.t*(.8-i*.6)*(1+u*2),0);
        a.material.opacity = .25+u*.7;
      });
      ex = 1-.72*u;
      g.p.shake = Math.max(g.p.shake,u*u*.45);
      n.style.setProperty('--u',u);
      const q = Math.max(1,Math.ceil(o.fin-g.t));
      if(q !== seg) {seg = q;n.querySelector('b').remove();n.firstChild.insertAdjacentHTML('beforeend',`<b>${q}</b>`);}
      // la estrella se traga polvo del mapa
      const p = g.p.pos, c = s.position;
      for(let i=0;i<2;i++) {
        const x = p.x+rand(-14,14), z = p.z+rand(-14,14), h = p.y+rand(0,3), t = rand(.9,1.6);
        g.fx.spark.add(x,h,z,(c.x-x)/t*.5,(c.y-h)/t*.5,(c.z-z)/t*.5,1.7,1,2.6,.8,rand(.05,.13),t);
      }
    });
  },
  // caidos: los que ya ha matado, para que un rayo baje hasta cada uno
  estalla(g, o, caidos) {
    $('#nova')?.remove();
    const c = o.estrella || o.p.clone().setY(o.p.y+25), suelo = V(c.x,o.p.y,c.z);
    ex = 3.2;
    const bola = new THREE.Mesh(new THREE.SphereGeometry(1,32,20),brillo('#d9b8ff')), h = halo('#fff0d8');
    bola.position.copy(c);
    h.position.copy(c);
    mete(g,bola,1.1,k=>{bola.scale.setScalar(3+75*k);bola.material.opacity = (1-k)**2*.55;});
    mete(g,h,1.8,k=>{h.scale.setScalar(110*(1-k*.6));h.material.opacity = (1-k)**2;});
    onda(g,suelo,'#c9a4ff',110,1.8,11);
    onda(g,suelo,'#ffc878',110,2,6,.2);
    for(const e of caidos) {
      const p = V(e.pos.x,e.pos.y+.2,e.pos.z);
      for(let i=0;i<2;i++)g.fx.bolt(V(p.x+rand(-1.5,1.5),p.y+16,p.z+rand(-1.5,1.5)),p);
      onda(g,p,'#c9a4ff',3,.7,5);
      if(g.fx.baja('ceniza',e.pos) && e.ch)e.ch.root.visible = false;
    }
    // cae ceniza encendida un buen rato
    const nada = new THREE.Group();
    mete(g,nada,5,k=>{
      const p = g.cam.position;
      if(Math.random() > k)g.fx.spark.add(p.x+rand(-12,12),p.y+rand(2,8),p.z+rand(-12,12),rand(-.6,.6),rand(-2.2,-.8),rand(-.6,.6),2.4,rand(.8,1.4),.6,1,rand(.04,.09),rand(1.2,2.4));
    });
  }
};
