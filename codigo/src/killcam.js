import {THREE, clamp, angDiff, lerp} from './util.js';
import {listener, sfx} from './audio.js';

const LEAD = .65;
const HOLD = .78;
const pose = e => ({
  pos:e.pos.clone(), vel:e.vel.clone(), yaw:e.yaw, pitch:e.pitch,
  ground:e.ground, crouch:e.crouch, sprint:e.sprint, zom:!!e.z
});

export class Killcam {
  constructor() {
    this.frames = [];
    this.nextSample = 0;
    this.clip = null;
  }

  record(g) {
    if(g.t < this.nextSample)return;
    this.nextSample = g.t + .05;
    this.frames.push({
      time:g.t,
      poses:new Map(g.ents.filter(e=>e.alive).map(e=>[e,pose(e)]))
    });
    while(this.frames[0].time < g.t - 1)this.frames.shift();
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
    const clip = this.clip;
    clip.time += dt * .72;
    const impact = clip.time >= clip.end;
    const index = clip.frames.findIndex(f=>f.time>=clip.time);
    const b = clip.frames[index<0 ? clip.frames.length-1 : index];
    const a = clip.frames[Math.max(0,index-1)] || b;
    const mix = impact ? 1 : clamp((clip.time-a.time)/Math.max(.001,b.time-a.time),0,1);
    const poses = b.poses.map((p,i)=>{
      const q = a.poses[i];
      return {
        ...p, pos:q.pos.clone().lerp(p.pos,mix), vel:q.vel.clone().lerp(p.vel,mix),
        yaw:q.yaw+angDiff(p.yaw,q.yaw)*mix, pitch:lerp(q.pitch,p.pitch,mix)
      };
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
      clip.actors.forEach((e,i)=>{e.ch.root.visible=clip.visible[i];});
      this.clip = null;
      this.frames.length = 0;
    }
  }
}
