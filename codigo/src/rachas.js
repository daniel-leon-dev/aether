// Rachas sin morir: suman las bajas, las asistencias y los objetivos (cuánto da cada uno está en objetivos.js). Las cargas se guardan hasta que se usan, aunque te maten.
// No hay en zombis, en el campo de tiro ni en el duelo por rondas.
import {THREE,rand,damp,angDiff} from './util.js';
import {sfx} from './audio.js';
import {D} from './duelo.js';
import {Fx} from './rachas-fx.js';
import {Ta} from './tacticas.js';
import {S} from './save.js';
import {modeloPerro,pasoPerro,ladra,PERRO} from './perro.js';

export const RACHAS = {
  radar:{n:'Radar',bajas:3,tecla:4},
  perro:{n:'Perro',bajas:4,tecla:5},
  paquete:{n:'Paquete',bajas:4,tecla:5},
  mortero:{n:'Mortero',bajas:5,tecla:6},
  torreta:{n:'Torreta',bajas:7,tecla:7},
  dron:{n:'Dron',bajas:9,tecla:8},
  supernova:{n:'Supernova',bajas:12,tecla:9}
};
// El perro va en el hueco que elijas (Armería > Rachas): las rachas se ordenan por bajas y las teclas van del 4 al 0.
// Si empata con otra, el perro va delante.
export const HUECOS_PERRO = [3,4,5,6,7,8,10,12];
export function ordenaRachas(n=S.set?.perro) {
  RACHAS.perro.bajas = HUECOS_PERRO.includes(n) ? n : 4;
  const L = Object.entries(RACHAS).sort((a,b)=>a[1].bajas-b[1].bajas || (a[0]==='perro'?-1:b[0]==='perro'?1:0));
  for(const [k] of L)delete RACHAS[k];
  L.forEach(([k,r],i)=>{r.tecla = (4+i)%10;RACHAS[k] = r;});
}
ordenaRachas(4);
const RADAR = 20;
const BLINDAJE = 50;
const OBUS = {dmg:110,rad:4.5,name:'Mortero'};
const ALCANCE = 90;
const AVION = 1; // lo que tarda el avión en pasar por encima
const CAIDA = 2.2;
const AVISO = 5;
// Las armas que disparan solas. La torreta se queda donde la pones; el dron te sigue.
const SOLAS = {
  torreta:{dura:25,rng:28,cad:.125,dmg:12,punt:.65,fija:.5,s:{name:'Torreta',sil:1},snd:{pitch:1.1,body:.8}},
  dron:{dura:20,rng:34,cad:.15,dmg:15,punt:.7,fija:.35,s:{name:'Dron',sil:1},snd:{pitch:1.5,body:.6}}
};
const NOVA = {name:'Supernova',sil:1};
// Sus bajas suman en el marcador, pero no alargan la racha: si no, una traería la siguiente sin hacer nada.
const SIN_RACHA = new Set(['Torreta','Dron','Supernova','Perro']);
// Lo que hay que quitarle a un enemigo para que cuente como asistencia si lo remata otro.
const ASISTE = 20;
// Qué puede traer el paquete y con qué peso.
const PREMIOS = [['blindaje',32],['mortero',26],['perro',16],['torreta',18],['dron',12],['supernova',3]];

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const abajo = (g,x,y,z,max) => g.w.ray(x,y,z,0,-1,0,max);

// ---------- modelos ----------
const mat = (color,extra) => new THREE.MeshStandardMaterial({color,metalness:.6,roughness:.45,...extra});
const luz = color => new THREE.MeshBasicMaterial({color,toneMapped:false});
function pieza(g, geo, m, x=0, y=0, z=0) {
  const o = new THREE.Mesh(geo,m);
  o.position.set(x,y,z);
  g.add(o);
  return o;
}
function modelo(k) {
  const m = new THREE.Group(), u = m.userData;
  const caja = (x,y,z) => new THREE.BoxGeometry(x,y,z);
  if(k === 'paquete') {
    pieza(m,caja(.9,.7,.9),mat('#39465f'),0,.35);
    for(const x of [-.28,.28])pieza(m,caja(.1,.74,.94),mat('#c8954a'),x,.35);
    u.haz = pieza(m,new THREE.CylinderGeometry(.22,.22,9,12,1,true),new THREE.MeshBasicMaterial({
      color:'#ffcf6b',transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),0,5);
    return m;
  }
  const oscuro = mat('#2a303b'), oro = mat('#c8954a');
  const cabeza = u.cabeza = new THREE.Group();
  m.add(cabeza);
  if(k === 'torreta') {
    for(let i=0;i<3;i++) {
      const a = i*Math.PI*2/3, p = pieza(m,new THREE.CylinderGeometry(.03,.04,.85,6),oscuro,Math.sin(a)*.22,.36,Math.cos(a)*.22);
      p.rotation.set(-Math.cos(a)*.55,0,Math.sin(a)*.55);
    }
    cabeza.position.y = .92;
    pieza(cabeza,caja(.3,.28,.5),oscuro);
    pieza(cabeza,caja(.36,.08,.3),oro,0,.16);
    for(const x of [-.07,.07])pieza(cabeza,new THREE.CylinderGeometry(.025,.025,.55,8).rotateX(Math.PI/2),oscuro,x,0,-.5);
    u.ojo = pieza(cabeza,caja(.12,.05,.02),luz('#ff4030'),0,.09,-.26);
    u.boca = V(0,0,-.8);
  } else {
    pieza(cabeza,caja(.26,.12,.4),oscuro);
    pieza(cabeza,caja(.14,.06,.3),oro,0,.08);
    pieza(cabeza,new THREE.CylinderGeometry(.018,.018,.3,6).rotateX(Math.PI/2),oscuro,0,-.08,-.25);
    u.ojo = pieza(cabeza,caja(.08,.04,.02),luz('#ff4030'),0,0,-.21);
    u.aspas = [];
    for(const x of [-.3,.3])for(const z of [-.24,.24]) {
      pieza(cabeza,caja(.3,.025,.03),oscuro,x/2,.02,z);
      u.aspas.push(pieza(cabeza,caja(.34,.008,.03),oro,x,.07,z));
    }
    u.boca = V(0,-.08,-.42);
  }
  return m;
}
function quita(o) {
  if(!o.m)return;
  o.m.removeFromParent();
  o.m.traverse(x=>{x.geometry?.dispose();x.material?.dispose();});
}

export const Ra = {
  start(g) {
    for(const o of g.racha?.obj || [])quita(o);
    Fx.start();
    ordenaRachas();
    g.racha = g.z || g.campo || g.uno || g.br ? null : {
      tengo:Object.fromEntries(Object.keys(RACHAS).map(k=>[k,0])),puntos:0,blindaje:0,radar:0,caen:[],obj:[]
    };
  },

  cuenta:s => !SIN_RACHA.has(s.name),

  // quién le ha hecho daño en esta vida; se olvida al reaparecer o al curarse del todo
  hiere(e, by, dano, s) {
    if(by && by !== e && this.cuenta(s))e.dmgBy.set(by,(e.dmgBy.get(by)||0)+dano);
  },

  // quienes se llevan la asistencia: solo si lo elimina otro
  ayudan(g, e, by) {
    if(!by || by === e || g.z || g.campo)return [];
    return g.ents.filter(x=>x !== by && x !== e && g.enemies(x,e) && (e.dmgBy.get(x)||0) >= ASISTE);
  },

  // un objetivo puede dar varios puntos de golpe y saltarse un escalón: se dan todos los que cruza
  suma(g, n=1) {
    const q = g.racha;
    if(!q || !g.p.alive || !(n > 0))return;
    const antes = q.puntos;
    q.puntos += n;
    Object.entries(RACHAS).forEach(([k,r],i)=>{
      if(r.bajas <= antes || r.bajas > q.puntos)return;
      q.tengo[k]++;
      sfx.racha(i);
      Fx.gana(k,r);
    });
  },

  ve:Fx.ve,
  luz:Fx.luz,

  muerte(g) {
    if(g.racha)g.racha.blindaje = g.racha.puntos = 0;
  },

  absorbe(g, dano) {
    const q = g.racha;
    if(!q?.blindaje || dano <= 0)return dano;
    const absorbido = Math.min(q.blindaje,dano);
    q.blindaje -= absorbido;
    if(!q.blindaje)g.ui.toast('Blindaje destruido');
    return dano-absorbido;
  },

  // lo tuyo que está en marcha; lo del rival lleva eco
  activo:(g,k) => g.racha.obj.find(o=>o.k===k && !o.eco),

  estado(g,k) {
    const q = g.racha, n = q.tengo[k], reserva = n?' · ×'+n:'';
    const fin = k==='radar' ? q.radar : this.activo(g,k)?.fin;
    if(fin > g.t)return Math.ceil(fin-g.t)+' s'+reserva;
    if(n)return n>1?'×'+n:'Listo';
    const meta = RACHAS[k].bajas;
    return q.puntos>=meta?'Usado':q.puntos+' / '+meta;
  },

  // de 0 a 1, lo que llevas hacia cada racha
  parte:(g,k) => Math.min(1,g.racha.puntos/RACHAS[k].bajas),

  usa(g, k) {
    const q = g.racha, p = g.p;
    if(!q || !q.tengo[k] || !p.alive || g.state !== 'play' || g.killcam.clip)return;
    if(k==='radar' ? q.radar>g.t : this.activo(g,k))return g.ui.toast(RACHAS[k].n+': ya hay uno en marcha');
    let donde;
    if(k === 'radar') {
      q.radar = g.t + RADAR;
      Fx.radar(g);
      sfx.sonar();
      g.ui.toast('Radar activo · los enemigos salen en el mapa');
    } else if(k === 'mortero') {
      if(!this.mortero(g))return g.ui.toast('Apunta al suelo o a una pared más cercana');
      g.ui.toast('Mortero en camino');
    } else if(k === 'paquete') {
      donde = this.suelo(g);
      if(!donde)return g.ui.toast('Apunta al suelo, más cerca');
      this.pon(g,k,p,donde);
      g.ui.toast('Paquete en camino · recógelo');
    } else if(k === 'torreta') {
      donde = this.hueco(g);
      if(!donde)return g.ui.toast('La torreta no cabe aquí');
      this.pon(g,k,p,donde);
      g.ui.toast('Torreta colocada');
    } else if(k === 'dron') {
      this.pon(g,k,p);
      g.ui.toast('Dron activo · te sigue y dispara');
    } else if(k === 'perro') {
      this.pon(g,k,p);
      g.ui.toast('¡Perro suelto! Va a por el enemigo más cercano');
    } else {
      this.pon(g,k,p);
    }
    q.tengo[k]--;
    Fx.usada(k);
    sfx.beep(true);
    if(g.net && k !== 'paquete')D.racha(k,donde);
  },

  // el suelo que hay bajo el punto al que apuntas
  suelo(g) {
    const c = g.cam, d = V(0,0,-1).applyQuaternion(c.quaternion);
    const t = g.trace(c.position,d,g.p,30);
    if(!t.hit)return null;
    const o = c.position.clone().addScaledVector(d,Math.max(0,t.d-.5));
    const y = abajo(g,o.x,o.y+.1,o.z,6);
    if(y >= 6)return null;
    o.y += .1-y;
    return g.w.free(o.x,o.y+.02,o.z,.45,.8) ? o : null;
  },

  // sitio libre justo delante para la torreta
  hueco(g) {
    const p = g.p, dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw), y = p.pos.y+1.1;
    if(g.w.ray(p.pos.x,y,p.pos.z,dx,0,dz,1.7) < 1.7)return null;
    const x = p.pos.x+dx*1.3, z = p.pos.z+dz*1.3, h = abajo(g,x,y,z,3);
    if(h >= 3)return null;
    const o = V(x,y-h,z);
    return g.w.free(x,o.y+.02,z,.3,1.1) ? o : null;
  },

  // pone en el mundo lo tuyo o, con eco, lo del rival: se ve y suena, pero el daño lo manda su juego
  pon(g, k, by, donde, eco=false) {
    const o = {k,by,eco,p:donde?.clone()||by.pos.clone(),yaw:by.yaw,pitch:0,next:0,visto:0};
    if(k === 'perro') {
      // sale a tu lado, en el suelo
      const a = by.yaw+Math.PI/2, x = o.p.x-Math.sin(a)*.9, z = o.p.z-Math.cos(a)*.9;
      if(g.w.ray(o.p.x,o.p.y+.5,o.p.z,x-o.p.x,0,z-o.p.z,1) > .95){o.p.x = x;o.p.z = z;}
      o.m = modeloPerro();o.fin = g.t+PERRO.dura;o.hp = PERRO.hp;o.yaw = by.yaw;
      o.m.position.copy(o.p);g.w.scene.add(o.m);
      Fx.polvo(g,o.p);ladra(o.p,true);
    } else if(k === 'supernova') {
      o.fin = g.t+AVISO;
      Fx.estrella(g,o,AVISO);
      sfx.nova(0);
    } else {
      o.m = modelo(k);
      if(k === 'paquete') {
        o.cae = g.t+AVION+CAIDA;
        o.fin = o.cae+30;
        o.alto = Math.min(24,g.w.ray(o.p.x,o.p.y+.2,o.p.z,0,1,0,24)-1);
        o.m.visible = false;
        o.tela = Fx.paracaidas(o.m);
        Fx.avion(g,o.p,by.yaw,AVION);
        sfx.avion();
      } else o.fin = g.t+SOLAS[k].dura;
      if(k === 'dron')o.p.y += 2.6;
      if(k === 'torreta')o.laser = Fx.laser(o.m.userData.cabeza);
      if(k !== 'paquete') {
        o.nace = g.t;
        Fx.despliega(g,o.p,k==='dron'?'#6fe3e0':'#ff7a5e');
        sfx.monta(o.p);
      }
      o.m.position.copy(o.p);
      g.w.scene.add(o.m);
    }
    g.racha.obj.push(o);
    return o;
  },

  ajena(g, by, k, donde) {
    if(!g.racha || g.state !== 'play')return;
    if(k==='torreta' ? donde : k==='dron' || k==='supernova' || k==='perro')this.pon(g,k,by,donde,true);
  },

  // seis obuses alrededor de donde apuntas, con un segundo de margen para apartarse
  mortero(g) {
    const c = g.cam, d = V(0,0,-1).applyQuaternion(c.quaternion);
    const t = g.trace(c.position,d,g.p,ALCANCE);
    if(!t.hit)return false;
    const o = c.position.clone().addScaledVector(d,Math.max(0,t.d-.5));
    const previos = g.racha.caen.length;
    for(let i=0;i<6;i++) {
      const a = rand(Math.PI*2), r = i ? rand(1,4.5) : 0;
      const x = o.x+Math.cos(a)*r, z = o.z+Math.sin(a)*r;
      const y = abajo(g,x,o.y+.5,z,12);
      if(y < 12)g.racha.caen.push({p:V(x,o.y+.55-y,z),t:g.t+1.1+i*.28});
    }
    return g.racha.caen.length > previos;
  },

  // lo que toca al abrir el paquete
  premio(g, azar=Math.random()) {
    const q = g.racha;
    let n = azar*PREMIOS.reduce((s,x)=>s+x[1],0);
    const k = (PREMIOS.find(x=>(n-=x[1])<0) || PREMIOS[0])[0];
    if(k === 'blindaje') {
      q.blindaje = BLINDAJE;
      g.ui.toast(`Paquete: blindaje · +${BLINDAJE} de protección`);
      if(g.net)D.racha(k);
    } else {
      q.tengo[k]++;
      g.ui.toast(`Paquete: ${RACHAS[k].n} · pulsa ${RACHAS[k].tecla}`);
    }
    sfx.buy();
    return k;
  },

  update(g, dt=0) {
    const q = g.racha;
    if(!q)return;
    Fx.update(g,dt);
    if(g.state !== 'play') {
      q.caen.length = 0;
      for(const o of q.obj)quita(o);
      q.obj.length = 0;
      return;
    }
    this.obuses(g);
    for(const o of [...q.obj]) {
      const sigue = o.k==='paquete' ? this.paquete(g,o) : o.k==='supernova' ? this.nova(g,o) : o.k==='perro' ? this.perro(g,o,dt) : this.vigila(g,o,dt);
      if(sigue)continue;
      if(o.k==='perro')Fx.polvo(g,o.p);
      quita(o);
      q.obj.splice(q.obj.indexOf(o),1);
    }
  },

  obuses(g) {
    const q = g.racha;
    for(let i=q.caen.length;i--;) {
      const n = q.caen[i], f = n.t-g.t;
      // marca y humo rojo donde va a caer
      if(f > 0) {
        if(!n.v) {n.v = 1;Fx.obus(g,n);}
        if(Math.random() < .35)g.fx.spark.add(n.p.x,n.p.y,n.p.z,rand(-.2,.2),rand(1,2),rand(-.2,.2),2.4,.3,.15,.7,.2,.3);
        if(f < .75 && !n.s) {n.s = 1;sfx.silbido(n.p);}
        continue;
      }
      q.caen.splice(i,1);
      if(g.net)D.estalla(g,{id:-1,p:n.p});
      Fx.impacto(g,n.p);
      g.explode(n.p,g.p,OBUS);
    }
  },

  // devuelven false cuando se acaban
  paquete(g, o) {
    const f = Math.max(0,(o.cae-g.t)/CAIDA), p = g.p;
    o.m.visible = f <= 1;
    if(f > 1)return true;
    o.m.position.y = o.p.y+o.alto*f*f;
    o.m.rotation.y = f*4;
    if(f > 0)return true;
    if(!o.suelo) {o.suelo = true;if(o.tela)o.tela.visible = false;Fx.polvo(g,o.p);sfx.step(o.p,1.6);sfx.patada(o.p);}
    if(p.alive && Math.hypot(p.pos.x-o.p.x,p.pos.z-o.p.z) < 1.5 && Math.abs(p.pos.y-o.p.y) < 1.5) {
      this.premio(g);
      return false;
    }
    return g.t < o.fin;
  },

  nova(g, o) {
    const quedan = Math.ceil(o.fin-g.t);
    if(quedan > 0) {
      if(quedan !== o.beep) {o.beep = quedan;sfx.beep(quedan===1);}
      return true;
    }
    g.ui.destello();
    sfx.nova(1);
    g.p.shake = 2.4;
    const caidos = [];
    if(!o.eco)for(const e of [...g.ents]) {
      if(!e.alive || !g.enemies(o.by,e))continue;
      e.prot = 0;
      g.damage(e,9999,o.by,false,V(e.pos.x+.1,e.pos.y+8,e.pos.z),NOVA);
      if(!e.alive)caidos.push(e);
    }
    Fx.estalla(g,o,caidos);
    return false;
  },

  // el perro: corre al enemigo más cercano que pueda alcanzar y le muerde
  perro(g, o, dt) {
    return pasoPerro(g,o,dt,q=>{
      let best = null, bd = PERRO.busca;
      for(const e of g.ents) {
        if(!e.alive || e.prot>0 || !g.enemies(q.by,e))continue;
        const d = e.pos.distanceTo(q.p)+(g.w.los(V(q.p.x,q.p.y+.6,q.p.z),V(e.pos.x,e.pos.y+1,e.pos.z))?0:15);
        if(d < bd){bd = d;best = e;}
      }
      return best;
    });
  },

  // el dron va sobre el hombro de su dueño sin meterse en paredes ni techos
  sigue(g, o, dt) {
    const a = o.by;
    if(!a.alive)return;
    const w = g.t*.9, ojo = V(a.pos.x,a.pos.y+1.5,a.pos.z);
    const d = V(Math.cos(w)*1.3,1.1+Math.sin(g.t*2.3)*.1,Math.sin(w)*1.3), l = d.length();
    d.divideScalar(l);
    const libre = g.w.ray(ojo.x,ojo.y,ojo.z,d.x,d.y,d.z,l+.35);
    ojo.addScaledVector(d,Math.max(.2,Math.min(l,libre-.35)));
    if(o.p.distanceTo(ojo) > 12)o.p.copy(ojo);else o.p.lerp(ojo,1-Math.exp(-6*dt));
  },

  vigila(g, o, dt) {
    const c = SOLAS[o.k], u = o.m.userData;
    if(g.t >= o.fin) {
      const p = o.p.clone().setY(o.p.y+(o.k==='torreta'?.5:0));
      Fx.adios(g,p,o.k==='dron');
      sfx.boom(p);
      return false;
    }
    if(o.k === 'dron') {
      this.sigue(g,o,dt);
      o.m.position.copy(o.p);
      for(const a of u.aspas)a.rotation.y += dt*40;
      Fx.estela(g,o.p);
    }
    // se despliega de abajo arriba
    const sale = Math.min(1,(g.t-o.nace)/.45);
    o.m.scale.set(1,.05+.95*sale,1);
    const ojo = u.cabeza.getWorldPosition(V());
    const pecho = e => V(e.pos.x,e.pos.y+e.h*.62,e.pos.z);
    const ve = e => e.alive && !(e.prot>0) && g.enemies(o.by,e) && e.pos.distanceTo(ojo) < c.rng && g.w.los(ojo,pecho(e)) && !Ta.tapa(g,ojo,pecho(e));
    // busca unas pocas veces por segundo; con el blanco elegido tarda un momento en abrir fuego
    if(g.t >= o.next) {
      o.next = g.t+.15;
      const antes = o.e;
      if(!o.e || !ve(o.e))o.e = g.ents.filter(ve).sort((a,b)=>a.pos.distanceToSquared(ojo)-b.pos.distanceToSquared(ojo))[0];
      if(o.e && o.e !== antes) {o.visto = g.t;sfx.click(3200,.35,o.p);}
    }
    if(o.e && !o.e.alive)o.e = null;
    let firme = false;
    if(o.e) {
      const d = pecho(o.e).sub(ojo), yaw = Math.atan2(-d.x,-d.z), k = 1-Math.exp(-9*dt);
      o.yaw += angDiff(yaw,o.yaw)*k;
      o.pitch = damp(o.pitch,Math.atan2(d.y,Math.hypot(d.x,d.z)),9,dt);
      firme = Math.abs(angDiff(yaw,o.yaw)) < .15;
    } else {
      o.yaw += Math.sin(g.t*.8)*dt*.7;
      o.pitch = damp(o.pitch,0,4,dt);
    }
    u.cabeza.rotation.set(o.pitch,o.yaw,0,'YXZ');
    u.ojo.visible = !!o.e || g.t%1 < .5;
    if(o.laser) {
      const d = V(-Math.sin(o.yaw)*Math.cos(o.pitch),Math.sin(o.pitch),-Math.cos(o.yaw)*Math.cos(o.pitch));
      o.laser.scale.z = Math.max(.1,Math.min(c.rng,g.w.ray(ojo.x,ojo.y,ojo.z,d.x,d.y,d.z,c.rng))-.3);
    }
    if(!firme || g.t-o.visto < c.fija || g.t < (o.tiro||0))return true;
    o.tiro = g.t+c.cad;
    u.cabeza.updateWorldMatrix(true,false);
    const boca = u.boca.clone().applyMatrix4(u.cabeza.matrixWorld);
    const da = Math.random() < c.punt, fin = pecho(o.e);
    if(!da)fin.add(V(rand(-.8,.8),rand(-.3,.9),rand(-.8,.8)));
    g.fx.tracer(boca,fin);
    g.fx.flash(boca,false,.6);
    sfx.shot(c.snd,boca);
    if(da) {
      g.fx.hitBody(fin,fin.clone().sub(boca).normalize());
      if(!o.eco)g.damage(o.e,c.dmg,o.by,false,ojo,c.s);
    }
    return true;
  }
};
