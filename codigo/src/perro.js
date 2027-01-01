// Racha del perro de ataque: un pastor con arnés que sale a tu lado, corre por los caminos de los bots hasta el enemigo
// más cercano y le muerde. Dura PERRO.dura segundos o hasta que lo matan.
// El modelo es de piezas redondeadas (cápsulas y esferas) con patas de dos tramos para que pueda galopar.
import {THREE,rand,damp,angDiff} from './util.js';
import {sfx} from './audio.js';

export const PERRO = {dura:20,vel:9,hp:120,mordisco:34,cada:.8,pausa:2.2,alcance:1.5,busca:80,s:{name:'Perro',sil:1}};

const V = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const mate = (c,r=.85) => new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:0});
let MATS = null;
const mats = () => MATS ||= {
  pelo:mate('#8a5a30'),        // fuego del pastor
  negro:mate('#1e1b18'),       // manto, máscara y orejas
  claro:mate('#c49a64'),       // pecho y vientre
  pata:mate('#a97b45'),        // patas, algo más claras que el lomo
  nariz:mate('#0d0c0b',.3),
  ojo:new THREE.MeshStandardMaterial({color:'#24160a',roughness:.1,metalness:.2}),
  boca:mate('#7a2c2c',.6),
  diente:mate('#f2efe6',.4),
  arnes:mate('#2f3a2a',.7),
  hebilla:new THREE.MeshStandardMaterial({color:'#c8954a',roughness:.35,metalness:.8}),
  luz:new THREE.MeshBasicMaterial({color:'#ff4030',toneMapped:false})
};
function pon(padre, geo, m, x=0, y=0, z=0, rx=0, ry=0, rz=0) {
  const o = new THREE.Mesh(geo,m);
  o.position.set(x,y,z);
  o.rotation.set(rx,ry,rz);
  o.castShadow = true;
  padre.add(o);
  return o;
}
const capsula = (r,l) => new THREE.CapsuleGeometry(r,l,6,14);
const bola = (r,sx=1,sy=1,sz=1) => new THREE.SphereGeometry(r,20,14).scale(sx,sy,sz);
const grupo = (padre,x=0,y=0,z=0,rx=0) => {const q = new THREE.Group();q.position.set(x,y,z);q.rotation.x = rx;padre.add(q);return q;};

// patas de delante: hombro con su músculo, antebrazo recto y mano
function mano(cuerpo, x) {
  const M = mats(), hombro = grupo(cuerpo,x,-.05,-.22);
  pon(hombro,bola(.075,.8,1.2,1),M.pelo,0,-.02,0);
  pon(hombro,capsula(.052,.17),M.pelo,0,-.125,0);
  const codo = grupo(hombro,0,-.245,0);
  pon(codo,bola(.045),M.pelo,0,0,0);
  pon(codo,capsula(.037,.19),M.pata,0,-.115,0);
  pon(codo,bola(.033),M.pata,0,-.215,0);
  pon(codo,bola(.047,1,.55,1.45),M.pata,0,-.245,-.022);
  return {hombro,codo,delante:true};
}
// patas de detrás: muslo grande, rodilla, corvejón y pie
function pie(cuerpo, x) {
  const M = mats(), cadera = grupo(cuerpo,x,-.02,.27);
  pon(cadera,bola(.085,.75,1.45,1.1),M.pelo,0,-.07,.01);
  const rodilla = grupo(cadera,0,-.18,-.03);
  pon(rodilla,bola(.05),M.pelo,0,0,0);
  pon(rodilla,capsula(.044,.13),M.pelo,0,-.075,.045,.55);
  const corvejon = grupo(rodilla,0,-.15,.09);
  pon(corvejon,bola(.037),M.pata,0,0,0);
  pon(corvejon,capsula(.032,.12),M.pata,0,-.08,0);
  pon(corvejon,bola(.045,1,.55,1.45),M.pata,0,-.165,-.02);
  return {hombro:cadera,codo:rodilla,delante:false};
}

export function modeloPerro() {
  const M = mats(), m = new THREE.Group(), u = m.userData;
  // el cuerpo va a la altura de la cruz (unos 60 cm con la escala)
  const cuerpo = u.cuerpo = grupo(m,0,.58,0);
  pon(cuerpo,bola(.17,1,1.15,1.2),M.pelo,0,0,-.2);             // pecho hondo
  pon(cuerpo,bola(.16,.95,.92,1.9),M.pelo,0,.03,0);            // costillar
  pon(cuerpo,bola(.12,.9,.82,1.2),M.pelo,0,.03,.16);           // cintura recogida
  pon(cuerpo,bola(.15,1,1,1.1),M.pelo,0,.04,.27);              // grupa
  pon(cuerpo,bola(.166,1.02,.62,2.05),M.negro,0,.1,.04);       // manto negro del lomo
  pon(cuerpo,bola(.12,.85,1,.8),M.claro,0,-.08,-.3);           // pechera clara
  pon(cuerpo,bola(.12,.8,.5,1.7),M.claro,0,-.1,.02);           // vientre
  // arnés con su placa y una luz roja para verlo de lejos
  pon(cuerpo,new THREE.TorusGeometry(.185,.022,6,24).scale(1,1.12,1),M.arnes,0,.01,-.13);
  pon(cuerpo,new THREE.BoxGeometry(.2,.04,.24),M.arnes,0,.2,-.08);
  pon(cuerpo,new THREE.BoxGeometry(.07,.016,.07),M.hebilla,0,.225,-.08);
  u.luz = pon(cuerpo,new THREE.SphereGeometry(.018,8,6),M.luz,0,.235,.0);
  // cuello inclinado hacia delante; la cabeza va derecha
  const cuello = u.cuello = grupo(cuerpo,0,.09,-.32,-.75);
  pon(cuello,capsula(.085,.14),M.pelo,0,.09,0);
  pon(cuello,bola(.07,.9,1.3,.8),M.negro,0,.1,.045);           // crin oscura
  pon(cuello,new THREE.TorusGeometry(.088,.016,6,18),M.arnes,0,.05,0,Math.PI/2);
  const cabeza = u.cabeza = grupo(cuello,0,.2,0,.75);
  pon(cabeza,bola(.092,1,.9,1.12),M.pelo,0,0,0);                // cráneo
  pon(cabeza,bola(.072,1,.6,1.2),M.negro,0,.045,-.005);         // máscara
  pon(cabeza,bola(.06,1.15,.75,1),M.claro,0,-.035,-.045);       // mejillas
  pon(cabeza,bola(.05,1,.85,1.6),M.pelo,0,-.02,-.1);             // caña de la nariz
  pon(cabeza,bola(.04,1,.8,1.5),M.negro,0,-.018,-.14);            // hocico oscuro, afilado
  pon(cabeza,bola(.022,1.25,.85,1),M.nariz,0,-.005,-.195);
  for(const sg of [-1,1]) {
    pon(cabeza,bola(.014),M.ojo,sg*.045,.03,-.068);
    pon(cabeza,new THREE.ConeGeometry(.05,.11,12).scale(1,1,.38),M.negro,sg*.052,.105,.012,-.1,0,-sg*.22);
    pon(cabeza,new THREE.ConeGeometry(.032,.075,10).scale(1,1,.3),M.claro,sg*.05,.1,-.002,-.1,0,-sg*.22);
  }
  const mand = u.mandibula = grupo(cabeza,0,-.05,-.07);
  pon(mand,bola(.03,1,.6,1.9),M.negro,0,-.005,-.06);
  pon(mand,new THREE.BoxGeometry(.05,.01,.1),M.boca,0,.014,-.06);
  for(const sg of [-1,1]) {
    pon(mand,new THREE.ConeGeometry(.007,.028,5),M.diente,sg*.02,.03,-.1);
    pon(cabeza,new THREE.ConeGeometry(.007,.028,5),M.diente,sg*.022,-.055,-.165,Math.PI);
  }
  // cola poblada que cuelga en curva
  let c = grupo(cuerpo,0,.09,.38,2.35);
  u.cola = [c];
  pon(c,capsula(.036,.08).scale(1.1,1,1.1),M.pelo,0,.06,0);
  for(let i=1;i<3;i++) {
    c = grupo(c,0,.12,0,-.28);
    pon(c,capsula(.036-i*.004,.08).scale(1.15,1,1.15),i===2?M.negro:M.pelo,0,.06,0);
    u.cola.push(c);
  }
  u.patas = [mano(cuerpo,-.09),mano(cuerpo,.09),pie(cuerpo,-.09),pie(cuerpo,.09)];
  m.scale.setScalar(1.08);
  return m;
}

// galope, trote o quieto; ab abre la boca (0-1)
export function animaPerro(m, fase, vel, ab, dt) {
  const u = m.userData, k = Math.min(1,vel/PERRO.vel), anda = Math.min(1,vel/2);
  // galope: las de delante y las de detrás van por parejas desfasadas
  const D = [0,.15,.55,.7];
  u.patas.forEach((p,i)=>{
    const a = Math.sin(fase+D[i]*Math.PI*2), b = Math.sin(fase+D[i]*Math.PI*2+(p.delante?-1.2:1.2));
    const amp = .15+.45*k;
    p.hombro.rotation.x = a*amp*anda;
    p.codo.rotation.x = (p.delante ? Math.max(0,b)*1.1 : -Math.max(0,b)*.6)*anda;
  });
  u.cuerpo.position.y = .58+Math.abs(Math.sin(fase))*.05*k;
  u.cuerpo.rotation.x = Math.sin(fase*1)*.07*k;
  u.cuello.rotation.x = -.75-.2*k+Math.sin(fase+1)*.05*k;
  u.mandibula.rotation.x = damp(u.mandibula.rotation.x,ab*.55+(k>.5?.12:0),18,dt);
  u.cola[0].rotation.z = Math.sin(fase*.5+1)*(.45-.25*k);
  u.cola[0].rotation.x = 2.35-.6*k;
  u.luz.visible = (performance.now()%700) < 350;
}

// sonidos de perro hechos con el sintetizador del juego
export const ladra = (pos, fuerte=false) => sfx.ladrido?.(pos,fuerte);

// ---------- cada fotograma ----------
// o: {p, yaw, by, fin, eco, m, hp, ruta, ri, rutaT, e, mordT, fase}
export function pasoPerro(g, o, dt, busca) {
  const w = g.w, u = o.m.userData;
  if(g.t >= o.fin || o.hp <= 0) return false;
  // el enemigo más cercano al que se puede llegar; se revisa dos veces por segundo
  if(g.t >= (o.buscaT||0)) {
    o.buscaT = g.t+.5;
    const antes = o.e;
    if(!o.e || !o.e.alive || g.t > (o.cambia||0)) {
      o.e = busca(o);
      o.cambia = g.t+4;
    }
    if(o.e && o.e !== antes){ladra(o.p,true);o.ruta = null;}
  }
  if(o.e && !o.e.alive) o.e = null;
  if(g.t < (o.quieto||0)){if(g.t > (o.guau||0)){o.guau = g.t+.6;ladra(o.p,false);}animaPerro(o.m,o.fase||0,0,.6,dt);o.m.position.copy(o.p);o.m.rotation.y = o.yaw;return true;}
  // a dónde va: el enemigo o, si no hay, al lado de su dueño
  const meta = o.e ? o.e.pos : o.by.alive ? V(o.by.pos.x+Math.sin(o.by.yaw+2)*1.5,o.by.pos.y,o.by.pos.z+Math.cos(o.by.yaw+2)*1.5) : null;
  let vel = 0, ab = 0;
  if(meta) {
    const d = Math.hypot(meta.x-o.p.x,meta.z-o.p.z);
    if(o.e && d < PERRO.alcance && Math.abs(meta.y-o.p.y) < 1.4) {
      // muerde: se lanza, abre la boca y aprieta
      o.yaw += angDiff(Math.atan2(-(meta.x-o.p.x),-(meta.z-o.p.z)),o.yaw)*Math.min(1,dt*12);
      ab = 1;
      if(g.t >= (o.mordT||0)) {
        o.mordT = g.t+PERRO.cada;
        sfx.carne?.(meta,true);
        ladra(o.p,false);
        const boca = V(o.p.x-Math.sin(o.yaw)*.6,o.p.y+.55,o.p.z-Math.cos(o.yaw)*.6);
        g.fx.hitBody?.(V(meta.x,meta.y+.6,meta.z),V(-Math.sin(o.yaw),0,-Math.cos(o.yaw)));
        if(!o.eco) {
          o.e.prot = 0;
          g.damage(o.e,PERRO.mordisco,o.by,false,boca,PERRO.s);
          // tras una baja se para un momento a ladrar antes de buscar otra
          if(!o.e.alive){o.quieto = g.t+PERRO.pausa;o.e = null;}
          else if(o.e.paralisis!==undefined) o.e.paralisis = Math.max(o.e.paralisis||0,g.t+.35);
        }
      }
    } else if(d > (o.e?.6:2.2)) {
      // sigue el camino de los bots (rodea paredes y sube escaleras); lo recalcula cada medio segundo
      if(!o.ruta || g.t > o.rutaT) {
        o.rutaT = g.t+.5;
        o.ruta = w.path ? w.path(o.p,meta) : null;
        o.ri = o.ruta && o.ruta.length > 1 ? 1 : 0;
      }
      let obj = meta;
      if(o.ruta && o.ri < o.ruta.length) {
        const n = o.ruta[o.ri];
        if(Math.hypot(n.x-o.p.x,n.z-o.p.z) < .6 && o.ri < o.ruta.length-1) o.ri++;
        obj = o.ruta[o.ri];
        if(o.ri === o.ruta.length-1) obj = meta;
      }
      const dx = obj.x-o.p.x, dz = obj.z-o.p.z, L = Math.hypot(dx,dz) || 1;
      vel = o.e ? PERRO.vel : Math.min(PERRO.vel*.7,d*1.5);
      const quiere = Math.atan2(-dx,-dz);
      o.yaw += angDiff(quiere,o.yaw)*Math.min(1,dt*10);
      const paso = Math.min(L,vel*dt);
      let nx = o.p.x+dx/L*paso, nz = o.p.z+dz/L*paso;
      // sin ruta, no atraviesa paredes
      if(!o.ruta && w.ray(o.p.x,o.p.y+.45,o.p.z,dx/L,0,dz/L,paso+.4) < paso+.35) {nx = o.p.x;nz = o.p.z;vel = 0;}
      o.p.x = nx;o.p.z = nz;
      // el suelo bajo sus patas (o la altura del camino)
      const h = w.ray(o.p.x,o.p.y+1.1,o.p.z,0,-1,0,3);
      const y = h < 3 ? o.p.y+1.1-h : (obj.y ?? o.p.y);
      o.p.y = Math.abs(y-o.p.y) < 1.2 ? damp(o.p.y,y,18,dt) : y;
    }
  }
  o.fase = (o.fase||0)+dt*(vel > 6 ? vel*1.25 : vel*1.9+.001);
  animaPerro(o.m,o.fase,vel,ab,dt);
  o.m.position.copy(o.p);
  o.m.rotation.y = o.yaw;
  // pisadas y jadeo
  if(vel > 1 && (o.pisa=(o.pisa||0)-dt) <= 0){o.pisa = .32;sfx.step(o.p,.45);}
  return true;
}
