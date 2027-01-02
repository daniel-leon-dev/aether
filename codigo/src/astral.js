// Progreso de superviviente y habilidades. Las variantes legendarias conservan
// el modelo, la munición y el identificador de red del arma que transforman.
import {THREE} from './util.js';
import {S,save,mio} from './save.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';

const poderes=['Pulso astral','Estasis','Santuario','Espectro','Sobrecarga','Resurrección'];
const desc=['Repele a los enemigos cercanos','Ralentiza a la horda durante 8 s','Cura a los aliados en un radio de 5 m','Los zombis pierden tu pista durante 6 s','Más cadencia y munición infinita durante 7 s','Levanta a tu compañero a distancia'];
const elementos=['Electricidad','Fuego','Hielo','Toxicidad','Vacío astral'];
const colores=['#6ed3ff','#ff7324','#93faff','#a0fc56','#c181ff'];
const legendarias={eclipse:['Singularidad',4],mandibula:['Leviatán',5],ciclon:['Tempestad',0]};
// la piel de cada elemento (y la del Leviatán): camuflajes animados propios de Zombis (zom:1 en camos.js)
const pieles=['zelec','zfuego','zhielo','ztoxico','zvacio','zleviatan'];
// las que se guardaron antes con el nombre del camuflaje normal
const VIEJAS={tormenta:'zelec',lava:'zfuego',fuegohielo:'zhielo',nebula:'ztoxico',galaxia:'zvacio',liquido:'zleviatan'};
const V=(...a)=>new THREE.Vector3(...a);
const expedientes=[
  '01 · La central del metro alimentaba un laboratorio oculto tras La Forja.',
  '02 · El primer pulso devolvió el movimiento a los muertos. El segundo abrió la brecha.',
  '03 · El Custodio fue el único voluntario. Su señal sigue llegando desde el otro lado.'
];
const perfil=()=>S.superviviente??={xp:0,poder:0,historial:[],armas:{},solo:0,duo:0};
function retos(){
  const p=perfil(),dia=Math.floor(Date.now()/86400000),sem=Math.floor((dia+3)/7);
  if(p.dia!==dia)Object.assign(p,{dia,hoy:0});
  if(p.sem!==sem)Object.assign(p,{sem,semana:0});
  return p;
}
const rango=p=>'Nivel '+(1+Math.floor(p.xp/500)%100)+' · Prestigio '+Math.floor(p.xp/50000);
function carga(g){return g.z.astral;}
function red(g,m){if(g.net)net.manda({t:'zy',...m});}
function efecto(g,k,p){
  const z=g.z;
  if(k===0)for(const e of z.vivos)if(!e.jefe&&e.pos.distanceTo(p.pos)<8){
    e.vel.copy(e.pos).sub(p.pos).normalize().multiplyScalar(11);e.vel.y=4;e.vuela=1;e.at=0;e.impulso=g.t+.5;
  }
  if(k===1)z.estasis=g.t+8;
  if(k===2)z.santuario={pos:p.pos.clone(),fin:g.t+10};
  if(k===3)p.espectro=g.t+6;
  if(k===4&&p===g.p)z.rapido=g.t+7;
  g.fx.lamp(p.pos,'#74c5ff',55);
}
function fuerza(g,e,k,p){
  if(e.jefe)return;
  if(k===2){e.hielo=g.t+2.6;e.congelado=g.t+.85;}
  if(k===4||k===5){
    e.vel.copy(p).sub(e.pos).normalize().multiplyScalar(k===4?8:-10);
    e.vel.y=k===4?1:3;e.vuela=1;e.at=0;e.impulso=g.t+.5;
  }
}
function golpe(g,e,dano,nombre,id=g.p.id){
  if(e.alive)g.damage(e,dano,g.p,false,g.p.pos,{name:nombre,sil:true,id});
}
function aura(g,p,color,r,n){
  const c=new THREE.Color(color);
  for(let i=0;i<n;i++){
    const a=6.283*i/n;
    g.fx.spark.add(p.x+r*Math.sin(a),p.y+.16,p.z+r*Math.cos(a),0,1.3,0,c.r*2,c.g*2,c.b*2,.9,.09,.46,0,.2);
  }
}
export const Astral={
  menu(){
    const p=retos(),i=p.poder;
    const mejores=Object.entries(p.armas).sort((a,b)=>b[1]-a[1]).slice(0,4);
    return `<p class="note">${rango(p)} · ${p.xp%500}/500 PX${S.brecha?' · ◆ Guardián de la brecha':''}</p>
    <button data-a="poder"><span>Habilidad · ${poderes[i]}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.500 8a5.500 5.500 0 1 1-1.700-4M12.200 1v3.200H9"/></svg></button>
    <p class="note">${desc[i]}. Pulsa 4 al cargarla con 15 bajas. También puedes cambiar con 5 antes de la primera baja.</p>
    <details><summary>Registro y desafíos</summary>
    ${S.brecha?'<p class="note">La primera caja garantiza Singularidad. Tu orbe lleva la corona del Custodio.</p>':''}
    ${expedientes.slice(0,p.archivos||0).map(t=>`<p class="note">${t}</p>`).join('')}<p class="note">Récord en solitario ${p.solo} · En pareja ${p.duo}<br>Hoy · ${Math.min(50,p.hoy)}/50 bajas (+250 PX)<br>Semana · ${Math.min(150,p.semana)}/150 tiros mortales a la cabeza (+1000 PX)<br>${mejores.map(([id,n])=>id.toUpperCase()+' · '+n).join(' / ')}</p>
    ${p.historial.map(h=>`<p class="note">${h.duo?'Dúo':'Solo'} · Ronda ${h.r} · ${h.k} bajas · +${h.xp} PX</p>`).join('')}</details>
    <p class="note">F compra · H investiga · L linterna · G iconos · J elige defensa · K activa o coloca · X evacuación · 6 y 7 en La Forja</p>`;
  },
  cambia(){const p=perfil();p.poder=(p.poder+1)%6;save();},
  start(g){
    const p=retos();
    g.p.espectro=0;
    const orb=g.p.ch?.orb;
    if(orb&&S.brecha&&!orb.getObjectByName('custodio')){
      const halo=new THREE.Mesh(new THREE.TorusGeometry(.17,.009,6,32),new THREE.MeshBasicMaterial({color:0xc07bff}));
      halo.name='custodio';halo.rotation.x=Math.PI/2;halo.position.y=.14;orb.add(halo);
    }
    g.z.astral={poder:!g.net&&p.poder===5?0:p.poder,carga:0,xp:0,elem:{},sel:0,nubes:[],calor:0};
  },
  arma(g,s,id){
    const a=carga(g),l=legendarias[id];
    if(l){s.name=l[0]+(g.z.niv[id]?' '+'★'.repeat(g.z.niv[id]):'');s.dmg*=1.24;}
    const k=a.elem[id]??l?.[1];
    if(k!==undefined){s.haz=colores[k]||'#ffd063';s.elemento=k;}
    return s;
  },
  // pieles de Zombis que ya has llevado con cada arma: se guardan para verlas en la Armería (solo se ponen en Zombis)
  coleccion:[...pieles,'astral'],
  tiene(id){return[...new Set((S.pielesZ?.[id]||[]).map(k=>VIEJAS[k]||k))];},
  apunta(id,k){if(!id||!k||k==='brecha')return;const L=(S.pielesZ||(S.pielesZ={}))[id]||(S.pielesZ[id]=[]);if(!L.includes(k)){L.push(k);save();}},
  piel(z,id){
    const k=z.astral.elem[id]??legendarias[id]?.[1];
    return pieles[k]||(z.niv[id]?'astral':S.brecha?'brecha':null);
  },
  tecla(g,key){
    const z=g.z,a=carga(g),p=g.p;
    if(!p.alive||g.state!=='play'||g.killcam.clip)return;
    const aviso=t=>g.ui.toast(t);
    if(key===5){
      if(p.k)return aviso('Elige habilidad antes de tu primera baja');
      a.poder=(a.poder+1)%(g.net?6:5);return aviso(poderes[a.poder]+' · '+desc[a.poder]);
    }
    if(key===4){
      if(a.carga<15)return aviso('Faltan '+(15-a.carga)+' bajas');
      if(a.poder===5&&(!g.riv||g.riv.alive&&!g.riv.caido))return aviso('Tu compañero sigue en pie');
      if(a.poder===5)net.manda({t:'zl'});
      else{efecto(g,a.poder,p);red(g,{p:a.poder});}
      a.carga=0;sfx.charge();return aviso(poderes[a.poder]);
    }
    if(z.cerca?.t!=='forja')return aviso('Ve a La Forja del metro');
    if(p.st?.raro)return aviso('Esta arma ya tiene un efecto propio · usa F para mejorarla');
    if(key===6){a.sel=(a.sel+1)%5;return;}
    if(z.forja)return aviso('Espera a que termine La Forja');
    if(a.elem[p.id]===a.sel)return aviso('Ya llevas este elemento');
    if(z.oro<1500)return aviso('Te faltan '+(1500-z.oro)+' de oro');
    z.oro-=1500;a.elem[p.id]=a.sel;g.equip();sfx.charge();aviso(elementos[a.sel]);
  },
  impacto(g,e,q,s){
    const k=s.elemento,a=carga(g);
    if(k===undefined||g.t<a.sig||k===4&&a.pozo)return;
    a.sig=g.t+(k===5?.45:.38);
    const p=e.pos.clone(),origen=p.clone();origen.y+=.9;
    const cerca=g.ents.filter(x=>x.z&&x.alive&&x.pos.distanceToSquared(p)<36&&g.w.los(origen,x.pos.clone().add(V(0,.8,0))));
    g.fx.lamp(origen,s.haz,12);
    if(k===0){
      for(const x of cerca.filter(x=>x!==e).slice(0,3)){
        const fin=x.pos.clone();fin.y+=.9;g.fx.bolt(origen,fin);golpe(g,x,q*.6,'Arco');
      }
    }else if(k===1||k===3){
      a.nubes.push({p,k,id:s.id,fin:g.t+3,t:g.t,q:Math.max(q*.2,6)});if(a.nubes.length>7)a.nubes.shift();
    }else{
      const centro=k===5?g.p.pos:p;
      for(const x of cerca)fuerza(g,x,k,centro);
      if(k===4){
        const m=new THREE.Mesh(new THREE.SphereGeometry(.48,12,8),new THREE.MeshBasicMaterial({color:0x100826}));
        m.add(new THREE.Mesh(new THREE.TorusGeometry(.61,.055,6,36),new THREE.MeshBasicMaterial({color:0xad64ff})));
        m.position.copy(origen);g.w.scene.add(m);
        a.pozo={m,fin:g.t+.86,p};
      }
      red(g,{k,i:e.ni});aura(g,p,s.haz,1.4,18);
    }
  },
  rx(g,R,m){
    if(!g.z||g.state!=='play'||!R.alive)return;
    if(Number.isInteger(m.p)&&m.p>=0&&m.p<5){efecto(g,m.p,R);return;}
    if(!net.host||![2,4,5].includes(m.k))return;
    const e=g.z.vivos.find(x=>x.ni===m.i);if(!e)return;
    for(const x of g.z.vivos)if(x.pos.distanceTo(e.pos)<6)fuerza(g,x,m.k,m.k===5?R.pos:e.pos);
  },
  paso(g,dt){
    const z=g.z,a=carga(g),p=g.p;
    const f=z.historia.f,archivos=f>=7?3:f>=3?2:f>=2?1:0;
    if(archivos>(perfil().archivos||0)){perfil().archivos=archivos;save();}
    a.calor=Math.max(0,a.calor-dt*18);
    if(z.santuario?.fin>g.t){
      const o=z.santuario.pos;if(p.alive&&p.pos.distanceTo(o)<5)p.hp=Math.min(p.max,p.hp+dt*16);
      if(g.t>(a.anillo||0)){aura(g,o,'#52ffae',5,26);a.anillo=g.t+.25;}
    }
    if(a.pozo){
      const {m,fin,p:centro}=a.pozo;
      if(g.t>=fin){
        m.removeFromParent();m.traverse(o=>{o.geometry.dispose();o.material.dispose();});a.pozo=null;
      }else{
        m.lookAt(g.cam.position);m.rotateX(.63);m.scale.setScalar(Math.min(1,(fin-g.t)*4));
        for(const e of z.vivos)if(!e.aj&&!e.jefe&&e.pos.distanceTo(centro)<5&&g.w.los(centro.clone().add(V(0,.9,0)),e.pos.clone().add(V(0,.9,0)))){
          e.vel.x=(centro.x-e.pos.x)*3;e.vel.z=(centro.z-e.pos.z)*3;
        }
      }
    }
    a.nubes=a.nubes.filter(n=>n.fin>g.t);
    for(const n of a.nubes)if(g.t>=n.t){
      n.t=g.t+.5;aura(g,n.p,colores[n.k],2,10);
      for(const e of z.vivos)if(e.alive&&e.pos.distanceTo(n.p)<3.3&&g.w.los(n.p.clone().add(V(0,.7,0)),e.pos.clone().add(V(0,.7,0)))){
        if(n.k===1){e.qm=1.2;e.qb=p;e.qs={name:'Llamas',sil:1,fuego:n.q*1.35,id:n.id};}
        else golpe(g,e,n.q,'Toxina',n.id);
      }
    }
    const hud=document.getElementById('poderZ');
    if(hud){
      const texto='4 · '+poderes[a.poder]+'  '+(a.carga===15?'LISTA':a.carga+'/15')+(p.id==='ciclon'?' · Calor '+Math.ceil(a.calor)+'%':'')+
        (z.cerca?.t==='forja'&&!p.st.raro?'\n6 · '+elementos[a.sel]+'   7 · Aplicar por 1500':'');
      if(hud.textContent!==texto)hud.textContent=texto;
    }
  },
  baja(g,e,head,id){
    const a=carga(g),p=retos();
    a.carga=Math.min(15,a.carga+1);
    let xp=(head?15:10)+(e.jefe?150:0);
    if(++p.hoy===50)xp+=250;
    if(head&&++p.semana===150)xp+=1000;
    if(id&&/^[a-z0-9]+$/.test(id))p.armas[id]=(p.armas[id]||0)+1;
    a.xp+=xp;p.xp+=xp;save();
  },
  fin(g){
    const p=perfil(),a=carga(g),k=g.net?'duo':'solo';
    if(S.brecha&&!mio('aether').s.includes('brecha'))mio('aether').s.push('brecha');
    p[k]=Math.max(p[k],g.z.ronda);
    p.historial.unshift({duo:!!g.net,r:g.z.ronda,k:g.p.k,xp:a.xp});p.historial.length=Math.min(8,p.historial.length);
    save();
  }
};
