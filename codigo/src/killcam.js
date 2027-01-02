import {THREE, clamp, angDiff, lerp, smooth} from './util.js';
import {listener, sfx} from './audio.js';
import {S} from './save.js';
import {Sangre} from './sangre.js';
import {Mu} from './mutila.js';

const LEAD = .65;
const HOLD = .78;
// repetición final: segundos de juego antes de la baja, y tramo que va a cámara lenta
const FINAL = 2.4;
const LENTO = .45;
const CAMARA = .3;
const CORTE = .12;
const BALA = .04;
// una serie de bajas seguidas se repite entera, hasta estos segundos
const SERIE = 4.4;
const ENTRE = 4;
const pose = e => ({
  pos:e.pos.clone(), vel:e.vel.clone(), yaw:e.yaw, pitch:e.pitch,
  ground:e.ground, crouch:e.crouch, sprint:e.sprint, zom:!!e.z,
  // si va en un vehiculo se guarda tambien el vehiculo, para repetirlo sentado y no corriendo a su velocidad
  veh:e.veh||null, asi:e.asi, asoma:e.asoma||0,
  vp:e.veh?.pos.clone(), vy:e.veh?.yaw, vpi:e.veh?.pitch||0, vro:e.veh?.roll||0
});
// coloca el vehiculo donde estaba y sienta en el a quien iba dentro (cur: la pose que se va a pintar)
function enCoche(clip, cur, q, p, mix) {
  const v = p.veh;
  if(!v?.m || !p.vp)return;
  clip.coches ??= new Map();
  if(!clip.coches.has(v))clip.coches.set(v,{pos:v.pos.clone(),yaw:v.yaw,pitch:v.pitch,roll:v.roll});
  const antes = q.veh===v && q.vp ? q : p;
  v.pos.copy(antes.vp).lerp(p.vp,mix);
  v.yaw = antes.vy+angDiff(p.vy,antes.vy)*mix;v.pitch = p.vpi;v.roll = p.vro;
  v.coloca?.();
  const k = p.asi===1 ? p.asoma : 0, base = v.yaw+Math.PI;
  cur.yaw = base+angDiff(cur.yaw,base)*k;cur.pitch *= k;
  cur.vel.set(0,0,0);cur.crouch = true;cur.ground = true;cur.sprint = false;
}
// deja los vehiculos como estaban antes de la repeticion
function sueltaCoches(clip) {
  for(const [v,s] of clip.coches || []){v.pos.copy(s.pos);v.yaw = s.yaw;v.pitch = s.pitch;v.roll = s.roll;v.coloca?.();}
  clip.coches = null;
}

// cuánto vale una baja para ser la jugada de la partida, y por qué
export function valora({victim, killer, s, head, serie=1, dist=0}) {
  const m = [];
  let nota = 1;
  if(serie>1){nota += 2.5*(serie-1);m.push(['','','Doble baja','Triple baja','Cuádruple baja'][serie] || 'Multibaja');}
  if(s?.muro){nota += 2;m.push('A través de la pared');}
  if(s?.name==='Cuchillo' || s?.hoja){nota += 1.5;m.push('A cuchillo');}
  if(dist>45){nota += 2.5;m.push('Tiro lejanísimo');}
  else if(dist>28){nota += 1.2;m.push('Tiro lejano');}
  if(head){nota += 1;m.push('A la cabeza');}
  if((victim?.streak||0)>=3){nota += 1+victim.streak*.1;m.push('Racha cortada');}
  const otro = killer && killer!==victim;
  if(otro && killer.ground===false){nota += 1.5;m.push('En el aire');}
  if(otro && killer.alive && killer.max && killer.hp<=killer.max*.2){nota += 1.2;m.push('Por los pelos');}
  if(otro && killer.player)nota += .75;
  if(!otro)nota -= .5;
  return {nota, motivo:m.slice(0,3).join(' · ')};
}

export class Killcam {
  constructor() {
    this.frames = [];
    this.nextSample = 0;
    this.clip = null;
    this.shots = [];
    this.last = null;
    this.series = new Map();
  }

  record(g) {
    if(g.t < this.nextSample)return;
    this.nextSample = g.t + (g.z ? .05 : .033);
    // entre rondas no se graba: lo de antes del corte ya no vale
    if(this.frames.length && g.t-this.frames.at(-1).time > .3)this.frames.length = 0;
    this.frames.push({
      time:g.t,
      poses:new Map(g.ents.filter(e=>e.alive).map(e=>[e,pose(e)])),
      nades:g.z ? [] : g.nades.map(n=>({by:n.by,m:n.m,pos:n.p.clone(),rot:n.m.quaternion.clone()}))
    });
    const keep = g.z ? 1 : SERIE+.2;
    while(this.frames[0].time < g.t - keep)this.frames.shift();
    while(this.shots.length && this.shots[0].time < g.t - keep)this.shots.shift();
  }

  // un disparo, para que la repetición final lo vuelva a enseñar
  shot(g, by, to, s) {
    if(!g.z && !g.campo)this.shots.push({time:g.t,by,to:to.clone(),s});
  }

  // guarda la baja si es la mejor hasta ahora: al acabar la partida se repite la jugada de la partida
  remember(g, victim, killer, weapon, effect, from, s, head) {
    const both = killer?.ch && killer!==victim && killer.alive;
    const stars = both ? [killer,victim] : [victim];
    // bajas seguidas del mismo: la serie entera cuenta como una jugada
    let serie = null;
    if(killer && killer!==victim) {
      serie = this.series.get(killer);
      if(!serie || g.t-serie.ult>ENTRE)serie = {t0:g.t,n:0,caidos:[]};
      serie.n++;serie.ult = g.t;
      this.series.set(killer,serie);
    }
    const n = serie?.n || 1;
    const {nota,motivo} = valora({victim,killer,s,head,serie:n,dist:victim.pos.distanceTo(from)});
    const caidos = serie ? [...serie.caidos] : [];
    serie?.caidos.push(victim);
    if(this.last && this.last.nota>nota)return;
    const poses = new Map(g.ents.filter(e=>e.alive).map(e=>[e,pose(e)]));
    // solo el tramo seguido en el que los dos estaban vivos
    const desde = n>1 ? Math.max(g.t-SERIE,Math.min(serie.t0-1.2,g.t-FINAL)) : g.t-FINAL;
    let i = this.frames.length;
    while(i>0 && this.frames[i-1].time >= desde && stars.every(e=>this.frames[i-1].poses.has(e)))i--;
    const dx = victim.pos.x-from.x, dz = victim.pos.z-from.z;
    this.last = {
      victim, killer, stars, effect, s, from:from.clone(), end:g.t, nota, motivo, caidos,
      weapon:`${killer && killer!==victim ? killer.name+' → ' : ''}${victim.name} · ${weapon}`,
      gun:killer?.ch?.gun, deadF:-Math.sin(victim.yaw)*dx-Math.cos(victim.yaw)*dz>0 ? -1 : 1,
      frames:[...this.frames.slice(i),{time:g.t,poses,nades:[]}],
      shots:this.shots.filter(x=>x.by===killer && x.time<g.t-BALA)
    };
  }

  // repite la última baja al acabar la partida; false si no hubo ninguna
  final(g, done) {
    const last = this.last;
    if(this.clip || !last)return false;
    const actors = g.ents.filter(e=>e.ch);
    Sangre.recompone(actors);
    for(const n of g.nades)n.m.removeFromParent();
    g.nades.length = 0;
    g.quitaFilos?.();
    g.fx.update(10);
    if(g.bl)g.bl.count = 0;
    g.lzDot.visible = false;
    const models = [...new Set(last.frames.flatMap(f=>f.nades.filter(n=>n.by===last.killer).map(n=>n.m)))];
    for(const m of models)g.w.scene.add(m);
    this.clip = {
      ...last, final:true, done, actors, models, time:last.frames[0].time, real:0, nextShot:0, ultima:new Map(),
      visible:actors.map(e=>e.ch.root.visible), oldGun:last.killer?.ch?.gun
    };
    if(last.gun && last.gun!==this.clip.oldGun)last.killer.ch.setGun(last.gun);
    return true;
  }

  // se puede saltar, pero no con la tecla que ya se estaba pulsando al acabar
  skip(g) {
    if(this.clip?.final && this.clip.real>.4)this.endFinal(g);
  }

  endFinal(g) {
    const clip = this.clip;
    sueltaCoches(clip);
    clip.actors.forEach((e,i)=>{e.ch.root.visible=clip.visible[i];});
    for(const m of clip.models)m.removeFromParent();
    if(clip.gun && clip.gun!==clip.oldGun)clip.killer.ch.setGun(clip.oldGun);
    this.clip = this.last = null;
    this.series.clear();
    this.frames.length = this.shots.length = 0;
    clip.done();
  }

  updateFinal(g, dt) {
    const clip = this.clip;
    const left = clip.end-clip.time;
    const ventana = g.br ? .6 : LENTO;
    const slow = smooth((ventana-left)/(ventana*.5));
    const step = dt*lerp(1,left>0 ? .2 : CAMARA,slow);
    clip.time += step;
    clip.real += dt;
    const impact = clip.time>=clip.end;
    const after = clip.time-clip.end;
    const {frames,victim,killer,stars} = clip;
    const index = frames.findIndex(f=>f.time>=clip.time);
    const b = frames[index<0 ? frames.length-1 : index];
    const a = frames[Math.max(0,(index<0 ? frames.length : index)-1)];
    const mix = impact ? 1 : clamp((clip.time-a.time)/Math.max(.001,b.time-a.time),0,1);
    const now = new Map();
    for(const e of clip.actors) {
      const p = b.poses.get(e), q = a.poses.get(e) || p;
      e.ch.root.visible = !!p && !(clip.gone && e===victim);
      // los que ya cayeron en la misma serie se quedan en el suelo
      if(!p && clip.caidos.includes(e) && clip.ultima.has(e)) {
        e.ch.root.visible = true;
        e.ch.update(step,{...clip.ultima.get(e),dead:true,deadF:1});
        continue;
      }
      if(!p)continue;
      const cur = {
        ...p, pos:q.pos.clone().lerp(p.pos,mix), vel:q.vel.clone().lerp(p.vel,mix),
        yaw:q.yaw+angDiff(p.yaw,q.yaw)*mix, pitch:lerp(q.pitch,p.pitch,mix)
      };
      if(impact)cur.vel.set(0,0,0);
      enCoche(clip,cur,q,p,mix);
      now.set(e,cur);
      clip.ultima.set(e,{...cur,vel:cur.vel.clone().set(0,0,0)});
      e.ch.update(step,{...cur,dead:impact && e===victim,deadF:clip.deadF});
      // el orbe del Nómada flota justo delante del objetivo
      if(e.ch.orb)e.ch.orb.visible = false;
    }
    for(const m of clip.models) {
      const q = a.nades.find(n=>n.m===m), p = b.nades.find(n=>n.m===m);
      m.visible = !impact && !!q;
      if(q){m.position.copy(q.pos).lerp(p ? p.pos : clip.from,mix);m.quaternion.copy(q.rot);}
    }

    const body = now.get(victim);
    const chest = body.pos.clone().add(new THREE.Vector3(0,1.2,0));
    const two = stars.length===2;
    const shooter = two ? now.get(killer) : body;
    if(impact && (after>CORTE || !two)) {
      // corte a la víctima: la cámara la rodea mientras cae
      const from = body.pos.clone().add(new THREE.Vector3(0,.9,0));
      clip.angle ??= this.angle(g,from,clip);
      const angle = clip.angle+after*.9;
      this.place(g,from,new THREE.Vector3(Math.sin(angle)*3,1.1,Math.cos(angle)*3),
        body.pos.clone().add(new THREE.Vector3(0,lerp(1,.35,smooth(after/.5)),0)),54);
    } else {
      const forward = new THREE.Vector3(-Math.sin(shooter.yaw),0,-Math.cos(shooter.yaw));
      const coche = shooter.veh?.T;
      // desde un vehiculo la camara se aleja y sube para que se vea entero
      const atras = coche ? 3.5+(coche.largo||4)*.9 : 2.2, alto = coche ? 1.6+(coche.cuerpo||1.5) : .55;
      const offset = forward.clone().multiplyScalar(-atras).add(new THREE.Vector3(-forward.z*.8,alto,forward.x*.8));
      const anchor = shooter.pos.clone().add(new THREE.Vector3(0,1.52,0));
      const distance = anchor.distanceTo(chest);
      this.place(g,anchor,offset,two ? chest : anchor.clone().add(forward),lerp(66,clamp(66-distance,30,58),slow),!!coche);
    }

    // tiros anteriores del que mata; el último sale un instante antes del impacto para ver volar la bala
    const fire = (to,s,deep)=>{
      const origin = g.muzW(killer);
      sfx.shot(deep ? {...s.snd,pitch:s.snd.pitch*.55,body:s.snd.body*1.8} : s.snd,origin,s.sup);
      g.fx.flash(origin,s.arc,s.sup ? .4 : 1);
      g.fx.tracer(origin,to,s.arc,false);
      killer.ch.kick = 1;
    };
    let last = null;
    while(clip.nextShot<clip.shots.length && clip.shots[clip.nextShot].time<=clip.time)last = clip.shots[clip.nextShot++];
    if(two && last?.s.snd && last.time>=frames[0].time)fire(last.to,last.s,false);
    if(two && !clip.fired && clip.effect==='shot' && clip.time>=clip.end-BALA) {
      clip.fired = true;
      fire(chest,clip.s,true);
    }
    if(impact && !clip.played) {
      clip.played = true;
      if(clip.effect==='boom'){sfx.boom(clip.from);g.fx.boom(clip.from,false,null);}
      else g.fx.hitBody(chest,chest.clone().sub(clip.from).normalize(),clip.s.arc);
      Sangre.repite(g,victim,chest,chest.clone().sub(clip.from).normalize(),clip.effect==='boom');
      const style = killer===victim ? null : killer?.player ? S.ef : killer?.rem ? killer.ef : null;
      clip.gone = g.fx.baja(style,body.pos,1);
    }
    if(!g.z)Mu.paso(g,step);
    g.fx.update(step);
    if(after>=HOLD)this.endFinal(g);
  }

  // desde dónde se ve caer a la víctima: el primer lado despejado, y con la explosión al fondo si la hubo
  angle(g, o, clip) {
    const base = Math.atan2(clip.from.x-o.x,clip.from.z-o.z)+(clip.effect==='boom' ? Math.PI : 0);
    let best = base, room = -1;
    for(const turn of [.7,-1.2,1.5,-2,0,2.4]) {
      const free = Math.min(...[0,.35,.7].map(k=>{
        const d = new THREE.Vector3(Math.sin(base+turn+k)*3,1.1,Math.cos(base+turn+k)*3).normalize();
        return g.w.ray(o.x,o.y,o.z,d.x,d.y,d.z,3.4);
      }));
      if(free>room+.05){room = free;best = base+turn;}
      if(room>=3.3)break;
    }
    return best;
  }

  // cámara a cierta distancia de un punto, sin meterse en las paredes
  // fuera: no se mira si choca (desde dentro de un vehiculo el rayo tropieza con el propio vehiculo)
  place(g, anchor, offset, target, fov, fuera) {
    const distance = offset.length(), d = offset.clone().normalize();
    const wall = fuera ? distance+.2 : g.w.ray(anchor.x,anchor.y,anchor.z,d.x,d.y,d.z,distance+.2);
    g.cam.position.copy(anchor).addScaledVector(d,clamp(wall-.2,0,distance));
    g.cam.lookAt(target);
    g.cam.fov = fov;
    g.cam.updateProjectionMatrix();
    g.cam.updateMatrixWorld();
    listener(g.cam.position,g.cam.rotation.y,g.w);
  }

  start(g, victim, killer, weapon, effect) {
    if(this.clip)return;
    const actors = killer?.ch && killer !== victim && !killer.z ? [killer,victim] : [victim];
    const end = actors.map(pose);
    const frames = this.frames.filter(f=>f.time >= g.t-LEAD)
      .map(f=>({time:f.time,poses:actors.map((e,i)=>f.poses.get(e) || end[i])}));
    frames.push({time:g.t,poses:end});
    this.clip = {
      actors, frames, time:frames[0].time, end:g.t, victim, weapon, effect,
      visible:actors.map(e=>e.ch.root.visible)
    };
  }

  update(g, dt) {
    if(this.clip.final)return this.updateFinal(g,dt);
    const clip = this.clip;
    clip.time += dt * .72;
    const impact = clip.time >= clip.end;
    const index = clip.frames.findIndex(f=>f.time>=clip.time);
    const b = clip.frames[index<0 ? clip.frames.length-1 : index];
    const a = clip.frames[Math.max(0,index-1)] || b;
    const mix = impact ? 1 : clamp((clip.time-a.time)/Math.max(.001,b.time-a.time),0,1);
    const poses = b.poses.map((p,i)=>{
      const q = a.poses[i];
      const cur = {
        ...p, pos:q.pos.clone().lerp(p.pos,mix), vel:q.vel.clone().lerp(p.vel,mix),
        yaw:q.yaw+angDiff(p.yaw,q.yaw)*mix, pitch:lerp(q.pitch,p.pitch,mix)
      };
      enCoche(clip,cur,q,p,mix);
      return cur;
    });
    poses.forEach((p,i)=>{
      const e = clip.actors[i];
      e.ch.root.visible = true;
      e.ch.update(dt*.72,{...p,dead:impact && e===clip.victim,deadF:e.df});
    });

    const shooter = poses[0];
    const target = poses.at(-1).pos.clone().add(new THREE.Vector3(0,impact?.65:1.2,0));
    const anchor = shooter.pos.clone().add(new THREE.Vector3(0,1.52,0));
    const forward = new THREE.Vector3(-Math.sin(shooter.yaw),0,-Math.cos(shooter.yaw));
    const side = new THREE.Vector3(-forward.z,0,forward.x);
    const offset = forward.clone().multiplyScalar(-2.2).addScaledVector(side,.8);
    offset.y = .55;
    const distance = offset.length();
    offset.normalize();
    const wall = g.w.ray(anchor.x,anchor.y,anchor.z,offset.x,offset.y,offset.z,distance);
    g.cam.position.copy(anchor).addScaledVector(offset,clamp(wall-.15,0,distance));
    g.cam.lookAt(target.distanceToSquared(g.cam.position)>.04 ? target : anchor.clone().add(forward));
    g.cam.fov = 66;
    g.cam.updateProjectionMatrix();
    g.cam.updateMatrixWorld();
    listener(g.cam.position,g.cam.rotation.y,g.w);

    if(impact && !clip.played) {
      clip.played = true;
      if(clip.effect==='shot' && clip.actors.length===2) {
        const origin = g.muzW(clip.actors[0]);
        const s = clip.actors[0].st;
        sfx.shot(s.snd,origin,s.sup);
        g.fx.flash(origin,s.arc,s.sup?.4:1);
      }
      if(clip.effect==='boom')sfx.boom(target);
    }
    if(impact)g.fx.update(dt*.72);
    if(clip.time >= clip.end + HOLD) {
      sueltaCoches(clip);
      clip.actors.forEach((e,i)=>{e.ch.root.visible=clip.visible[i];});
      this.clip = null;
      this.frames.length = 0;
    }
  }
}
