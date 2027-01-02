import {THREE,angDiff,clamp} from './util.js';
import {BR} from './br.js';
import {Red} from './brred.js';
import {Co} from './coop.js';
import {net} from './duelo.js';
import {armaNueva,mete} from './botin.js';
import {filoModel,stats} from './weapons.js';
import {Ta} from './tacticas.js';
import {Puertas} from './aberturas.js';
import {cajaSuministro} from './zona.js';
import {sfx} from './audio.js';

const tipos={
  carnicero:['El Carnicero','cuchillo',260,0xb62019],
  abuelo:['El Abuelo','trueno',125,0xdbd6c6],
  ninja:['El Ninja','filo',140,0x15132b],
  payaso:['El Payaso','p19',155,0xfb3ed4],
  piromano:['El Pirómano','dragon',190,0xff721d],
  piloto:['El Piloto Kamikaze','p19',150,0x6bbce5]
};
function pieza(grupo,color,x,y,z,w,h,d){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color}));
  m.position.set(x,y,z);grupo.add(m);return m;
}
export function caracteriza(g,id,k){
  const e=g.ents.find(q=>q.brb&&q.ni===id);
  if(!e||!Object.hasOwn(tipos,k)||e.especialBR)return;
  const [nombre,arma,hp,color]=tipos[k];
  e.especialBR=k;e.name=nombre;e.hp=e.max=hp;e.ataque=0;e.truco=0;
  if(!e.aj){
    if(k!=='carnicero'){e.inv.armas[0]=armaNueva(arma,arma==='dragon'?90:8);e.manoI=0;}else e.manoI=null;g.brVisteBot(e);
  }
  const cabeza=e.ch.bones.head;
  pieza(cabeza,color,0,.115,0,.255,.085,.26);
  if(k==='payaso')for(const s of [-1,1])pieza(cabeza,0xff3232,s*.153,.07,0,.13,.16,.17);
  if(k==='abuelo')for(const s of [-1,1])pieza(cabeza,0x35261c,s*.063,.038,-.121,.105,.05,.035);
  if(k==='carnicero'){
    const sierra=new THREE.Group();e.ch.bones.haR.add(sierra);
    pieza(sierra,0xe35c17,0,0,-.08,.18,.23,.34);
    pieza(sierra,0xc0c7ca,0,0,-.54,.055,.14,.62);
    for(let i=0;i<10;i++)pieza(sierra,0x363637,0,0,-.28-i*.06,.06,.19,.028);
  }
  if(g.net&&net.host)net.manda({t:'bespecial',id,k});
  g.ui.toast(nombre+' ha llegado · '+Math.round(e.pos.distanceTo(g.p.pos))+' m');
}
export function reparto(g){
  const br=g.br;
  // en Francotiradores no salen los personajes especiales
  if(g.net&&!net.host||br.t<(br.casting||52)||g.p.fase||br.gue?.fr)return;
  br.casting=br.t+32;
  const lista=br.reparto??=Object.keys(tipos);
  if(!lista.length){br.casting=Infinity;return;}
  const k=lista[0],p=g.p;
  const e=g.ents.filter(e=>e.brb&&e.alive&&!e.preso&&!e.veh&&!e.fase&&!e.cae&&!e.especialBR&&!e.taxista&&!e.loco&&!e.zombiBR&&e.team!==p.team&&!br.equipos[e.team]?.m.some(q=>q.rem))
    .sort((a,b)=>Math.abs(a.pos.distanceTo(p.pos)-145)-Math.abs(b.pos.distanceTo(p.pos)-145))[0];
  if(!e)return;
  if(k==='piloto'){
    const v=br.veh.filter(v=>v.T.aire&&!v.roto&&!v.ard&&!v.asientos.some(Boolean)&&v.gas>10).sort((a,b)=>a.pos.distanceTo(p.pos)-b.pos.distanceTo(p.pos))[0];
    if(!v||!BR.monta(g,e,v,0))return;
    v.colocaOcupante(e);
  }
  lista.shift();caracteriza(g,e.ni,k);
}
export function trampa(g,m){
  const c=cajaSuministro();c.position.set(0,0,0);c.scale.setScalar(.72);m.m.add(c);
}
export function especial(g,e,dt,bots){
  const k=e.especialBR;
  if(!k||e.cae||e.zombiBR)return false;
  let rival=null,mejor=Infinity;
  for(const q of g.ents){
    if(q.team===e.team||!q.alive||q.fase||q.preso||q.cae)continue;
    const d=q.pos.distanceTo(e.pos)*(q.player||q.rem?1:1.55);
    if(d<mejor){rival=q;mejor=d;}
  }
  if(!rival)return false;
  const delta=rival.pos.clone().sub(e.pos),d=delta.length(),h=Math.hypot(delta.x,delta.z)||1;
  if(k==='piloto'&&e.veh?.T.aire){
    const v=e.veh,I=v.in,picado=v.hp<v.T.hp*.42||v.ard>0;
    const giro=angDiff(Math.atan2(delta.x,delta.z),v.yaw);
    I.st=clamp(-giro*2,-1,1);I.th=Math.abs(giro)>1.1?0:clamp(h/60,0,1);
    I.alt=clamp((delta.y+(picado?0:32))/6,-1,1);
    if(picado&&d<7)v.explota(g);
    else if(!picado&&h<26&&g.t>e.ataque){e.ataque=g.t+6;mete(e.inv,'molotov',1);e.pitch=-1.2;BR.molotov(g,e);}
    return true;
  }
  if(e.veh||k==='piloto'||d>450)return false;
  const ojo=e.pos.clone();ojo.y+=1.46;
  const blanco=rival.pos.clone();blanco.y+=1.14;
  const ve=d<48&&g.w.los(ojo,blanco);
  const cerca=k==='carnicero'?1.4:k==='ninja'?8:k==='piromano'?6:10;
  const velocidad=k==='ninja'?9:k==='abuelo'&&d>15?2.4:6.4;
  if(k==='carnicero'&&g.t>e.truco){
    e.truco=g.t+.55;sfx.sierra(e.pos);
    for(const puerta of g.w.puertas||[])if(!puerta.ab&&!puerta.rota&&Math.hypot(puerta.x-e.pos.x,puerta.z-e.pos.z,puerta.y-e.pos.y)<2)
      Puertas.rompe(g,puerta,'astillas',puerta.dentro,false,delta.clone().normalize());
  }
  if(k==='payaso'&&g.t>e.truco&&e.ground){
    e.truco=g.t+19;
    const m=BR.ponMina(g,Red.id(g),e.pos.x,e.pos.y,e.pos.z,e.team,e);
    m.mia=true;m.falsa=true;trampa(g,m);if(g.net)Red.mina(g,m);
  }
  if(k==='ninja'&&ve&&d<23&&g.t>e.truco){
    e.truco=g.t+10;Ta.humo(g,e.pos.clone());e.vel.y=7;
    if(g.net)net.manda({t:'bniebla',id:e.ni});
  }
  const yaw=Math.atan2(-delta.x,-delta.z),pitch=Math.atan2(delta.y-.32,h);
  bots.mueve(g,e,dt,delta.x/h,delta.z/h,ve&&d<cerca?0:velocidad,yaw,pitch,ve);
  bots.pinta(g,e,dt,ve);
  if(!ve||g.t<e.ataque||d>({carnicero:2.2,ninja:24,abuelo:16,payaso:24,piromano:11})[k])return true;
  e.loud=g.t;e.ch.kick=1;
  if(k==='carnicero'){
    e.ataque=g.t+.4;g.damage(rival,33,e,false,ojo,{name:'Motosierra'});
  }else if(k==='ninja'){
    e.ataque=g.t+2.25;
    const m=filoModel();m.position.copy(ojo);g.w.scene.add(m);
    g.lanza({m,p:ojo,v:g.dirFrom(yaw,pitch+d*.004,.045,new THREE.Vector3()).multiplyScalar(36),by:e,t:3,r:3,s:stats('filo',{},false),mano:new THREE.Vector3()});
  }else{
    e.ataque=g.t+(k==='abuelo'?1.3:k==='piromano'?.13:.5);
    const ds=[],st=e.st,m=g.muzW(e);
    for(let i=0;i<(st.pel||1);i++){
      const dir=g.dirFrom(yaw,pitch,.065,new THREE.Vector3());ds.push(dir);g.shoot(e,ojo.clone(),dir,st,m,i<2);
    }
    if(g.net)Co.tiro(g,ojo,ds,e);sfx.shot(st.snd,m,st.sup);
  }
  return true;
}
export function humoNinja(g,id){
  const e=g.ents.find(e=>e.ni===id&&e.especialBR==='ninja');if(e)Ta.humo(g,e.pos.clone());
}
