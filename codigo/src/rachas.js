// Rachas de bajas sin morir: a las 3 un radar y a las 5 un ataque de mortero. Se guardan hasta que se usan.
// No hay en zombis, en el campo de tiro ni en el duelo por rondas.
import {THREE,rand} from './util.js';
import {sfx} from './audio.js';
import {D} from './duelo.js';

export const RACHAS = {
  radar:{n:'Radar',bajas:3,tecla:4},
  mortero:{n:'Mortero',bajas:5,tecla:5}
};
const RADAR = 20;
const OBUS = {dmg:110,rad:4.5,name:'Mortero'};
const ALCANCE = 90;

export const Ra = {
  start(g) {
    g.racha = g.z || g.campo || g.uno ? null : {tengo:{radar:0,mortero:0},radar:0,caen:[]};
  },

  baja(g, racha) {
    if(!g.racha)return;
    for(const [k,r] of Object.entries(RACHAS))if(r.bajas === racha) {
      g.racha.tengo[k]++;
      sfx.ui(3);
      g.ui.toast(`${r.n} listo · pulsa ${r.tecla}`);
    }
  },

  usa(g, k) {
    const q = g.racha, p = g.p;
    if(!q || !q.tengo[k] || !p.alive || g.state !== 'play' || g.killcam.clip)return;
    if(k === 'radar') {
      q.radar = g.t + RADAR;
      g.ui.toast('Radar activo · los enemigos salen en el mapa');
    } else if(!this.mortero(g)) {
      g.ui.toast('Apunta al suelo o a una pared más cercana');
      return;
    } else g.ui.toast('Mortero en camino');
    q.tengo[k]--;
    sfx.beep(true);
    if(g.net)D.racha(k);
  },

  // seis obuses alrededor de donde apuntas, con un segundo de margen para apartarse
  mortero(g) {
    const c = g.cam, d = new THREE.Vector3(0,0,-1).applyQuaternion(c.quaternion);
    const t = g.trace(c.position,d,g.p,ALCANCE);
    if(!t.hit)return false;
    const o = c.position.clone().addScaledVector(d,Math.max(0,t.d-.5));
    for(let i=0;i<6;i++) {
      const a = rand(Math.PI*2), r = i ? rand(1,4.5) : 0;
      const x = o.x+Math.cos(a)*r, z = o.z+Math.sin(a)*r;
      const y = g.w.ray(x,o.y+.5,z,0,-1,0,12);
      if(y < 12)g.racha.caen.push({p:new THREE.Vector3(x,o.y+.55-y,z),t:g.t+1.1+i*.28});
    }
    return g.racha.caen.length > 0;
  },

  update(g) {
    const q = g.racha;
    if(!q || !q.caen.length)return;
    if(g.state !== 'play') {q.caen.length = 0;return;}
    for(let i=q.caen.length;i--;) {
      const n = q.caen[i], f = n.t-g.t;
      // humo rojo donde va a caer
      if(f > 0) {
        if(Math.random() < .35)g.fx.spark.add(n.p.x,n.p.y,n.p.z,rand(-.2,.2),rand(1,2),rand(-.2,.2),2.4,.3,.15,.7,.2,.3);
        if(f < .35 && !n.s) {n.s = 1;sfx.whiz(n.p);}
        continue;
      }
      q.caen.splice(i,1);
      if(g.net)D.estalla(g,{id:-1,p:n.p});
      g.explode(n.p,g.p,OBUS);
    }
  }
};
