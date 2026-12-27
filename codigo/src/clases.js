import {THREE as T} from './util.js';
import {S,save} from './save.js';
import {sfx} from './audio.js';

export const clases=Object.create(null);
function clase(id,nombre,color,icono,habilidad,detalle,recarga,usa){
  clases[id]={id,nombre,color,icono,habilidad,detalle,recarga,usa};
}
export function grado(id,cuenta=S){
  const bajas=cuenta.historialClase?.[id]||0;
  const nivel=Math.min(5,1+Math.floor(bajas/10));
  return {bajas,nivel,insignia:['','Bronce','Plata','Oro','Platino','Élite'][nivel]};
}
const mejoras={
  asalto:'El estimulante dura 8 s.',
  medico:'Tu pulso te devuelve 20 de vida adicionales.',
  ingeniero:'Reparas 40 puntos de armadura.',
  recon:'El barrido también te da 15 de armadura.',
  apoyo:'Desplegar la caja te cura 25 de vida.',
  juggernaut:'Tu blindaje aguanta 90 de daño.',
  infiltrado:'Tus pasos quedan silenciados durante 16 s.',
  demoliciones:'Recibes una tercera granada.'
};
export function acredita(g){
  const id=g.p.rol;
  if(!clases[id]||g.campo)return;
  S.historialClase??={};
  const antes=grado(id);S.historialClase[id]=antes.bajas+1;save();
  if(grado(id).nivel>antes.nivel)g.ui.toast(clases[id].nombre+' · '+grado(id).insignia);
}
export function naceClase(g){
  const p=g.p;
  p.rol=clases[S.rol]?S.rol:'libre';p.silencio=false;
  p.poder=p.listo=p.coraza=0;
  const c=clases[p.rol];
  if(g.aL){
    const brazo=g.aL.arm;
    if(!g.distintivo){
      const geo=new T.CylinderGeometry(.048,.048,.024,24);geo.rotateX(Math.PI/2);
      const m=g.distintivo=new T.Mesh(geo,new T.MeshStandardMaterial({roughness:.36}));
      m.position.z=.123;brazo.add(m);
    }
    const m=g.distintivo;m.visible=!!c;
    if(c){
      const nivel=grado(p.rol).nivel;
      m.material.color.set(c.color);m.material.emissive.set(c.color).multiplyScalar(nivel===5?.58:.08);
      m.scale.z=.75+nivel*.19;
    }
  }
}
export const activo=(g,id)=>g.p.rol===id&&g.p.poder>g.t;
export function activaClase(g){
  const p=g.p,c=clases[p.rol];
  if(!p.alive||p.caido||p.usa||p.paralisis>g.t||g.state!=='play'||g.killcam?.clip||g.o?.fin>0)return;
  if(!c)return g.ui.toast('Elige una clase en Armería · Clases');
  if(p.listo>g.t)return g.ui.toast(c.habilidad+' · '+Math.ceil(p.listo-g.t)+' s');
  const nivel=grado(p.rol).nivel;
  const msg=c.usa(g,p,nivel>=4);
  if(!msg)return;
  p.listo=g.t+c.recarga*(nivel>=3?.9:1);
  p.prot=0;sfx.charge();g.ui.toast(msg);
}
export function panelClases(){
  const actual=clases[S.rol];
  return `<div class="gear catalogo roles"><div class="coleccion">
    <div class="cabecera-rol"><h2>Clases</h2><button class="tb" data-a="rol" data-v="libre" ${actual?'':'disabled'}>${actual?'Quitar clase':'Sin clase'}</button></div>
    <p>Usa Mayús + clic de rueda para activar tu habilidad. Puedes llevar cualquier arma. El cambio se aplica al reaparecer.</p>
    <div class="gr">${Object.values(clases).map(c=>{
      const r=grado(c.id),on=S.rol===c.id;
      const espera=(c.recarga*(r.nivel>=3?.9:1)).toFixed(1).replace(/\.0$/,'').replace('.',',');
      return `<button class="it" style="--tinta:${c.color}" data-a="rol" data-v="${c.id}" aria-pressed="${on}" aria-describedby="info-${c.id}">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="${c.icono}"/></svg>
        <strong>${c.nombre}</strong><small>${c.habilidad} · ${espera} s</small></button>
        <section id="info-${c.id}" class="ficha" style="--tinta:${c.color}">
          <strong>${c.habilidad}</strong> · ${r.insignia} · ${r.bajas} ${r.bajas===1?'baja':'bajas'}
          <p>${c.detalle}</p><small>${r.nivel>=4?'✓ ':''}Platino · ${mejoras[c.id]}</small>
        </section>`;
    }).join('')}</div>
    <details><summary>Cómo subir de rango</summary>Cada 10 bajas con una clase subes de rango. En Oro, la recarga tarda un 10 % menos. En Platino mejoras tu habilidad y en Élite se ilumina tu brazalete.</details>
  </div></div>`;
}
export function estadoClase(g){
  const p=g.p,c=clases[p.rol];
  if(!c)return '';
  const falta=Math.ceil(p.listo-g.t),dura=Math.ceil(p.poder-g.t);
  return (p.coraza?'◆ '+Math.ceil(p.coraza)+' · ':'')+'M3 · '+c.nombre+' · '+(dura>0?c.habilidad+' '+dura+' s':falta>0?falta+' s':c.habilidad);
}
clase('asalto','Asalto','#f5a85c','M5 18 16 7 27 18 M5 26 16 15 27 26','Estimulante','Recupera 30 de vida y gana un 22 % de velocidad durante 6 s.',28,(g,p,plus)=>{
  p.hp=Math.min(p.max,p.hp+30);const duracion=plus?8:6;p.poder=g.t+duracion;return 'Estimulante · '+duracion+' s';
});

export function cura(g,origen){
  for(const e of g.ents){
    if(!e.alive||e.rem||e.aj||g.enemies(origen,e)||e.pos.distanceTo(origen.pos)>6)continue;
    if(e.caido&&e.player&&g.z)g.levanta();
    else e.hp=Math.min(e.max,e.hp+55);
  }
}
clase('medico','Médico','#71e7bb','M12 4H20V12H28V20H20V28H12V20H4V12H12Z','Pulso médico','Cura 55 de vida a tu equipo en 6 m, incluido tú. En Zombis también levanta a tu compañero caído.',32,(g,p,plus)=>{
  cura(g,p);if(plus)p.hp=Math.min(p.max,p.hp+20);
  if(g.net)g.enviaClase('medico');
  return 'Pulso médico · 6 m';
});

export function interviene(g,p){
  for(const o of g.racha?.obj||[]){
    if(!['torreta','dron'].includes(o.k)||o.p.distanceTo(p.pos)>10)continue;
    if(g.enemies(p,o.by))o.fin=g.t;
    else o.fin+=8;
  }
  if(g.enemies(p,g.p))for(const n of [...g.dispositivos]){
    if(n.eco||n.m.position.distanceTo(p.pos)>10)continue;
    if(g.net)g.avisaEspecial('quita',n.m.position,n.s.id);
    n.m.removeFromParent();g.dispositivos.splice(g.dispositivos.indexOf(n),1);
  }
}
clase('ingeniero','Ingeniero','#89bfff','M18 5 13 10 16 16 22 19 27 14Q29 23 19 23L10 30 4 24 13 16Q8 5 18 5Z','Intervención','Desactiva minas, C4, drones y torretas rivales en 10 m. Añade 8 s a los aliados y repara 25 de armadura.',35,(g,p,plus)=>{
  interviene(g,p);p.coraza=plus?40:25;
  if(g.net)g.enviaClase('ingeniero');
  return 'Intervención · +'+p.coraza+' de armadura';
});
export function absorbeClase(p,q){
  const gasto=Math.min(p.coraza||0,Math.max(0,q));
  p.coraza=(p.coraza||0)-gasto;return q-gasto;
}

export function marca(g,origen){
  for(const e of g.ents)if(e.alive&&g.enemies(origen,e)&&e.pos.distanceTo(origen.pos)<=42)e.marca=g.t+8;
}
clase('recon','Reconocimiento','#69d9ff','M3 16Q16 -3 29 16Q16 35 3 16ZM11 16A5 5 0 1 0 21 16A5 5 0 1 0 11 16','Barrido','Marca en el minimapa del equipo durante 8 s a los enemigos que estén a 42 m o menos.',34,(g,p,plus)=>{
  marca(g,p);p.poder=g.t+8;if(plus)p.coraza=15;
  if(g.net)g.enviaClase('recon');
  return 'Barrido · 8 s';
});

let modeloCaja;
function municion(){
  if(!modeloCaja){
    modeloCaja=new T.Group();
    function bloque(c,x,y,z,w,h,d){
      const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.48}));
      o.userData.keep=1;o.position.set(x,y,z);modeloCaja.add(o);
    }
    bloque(0x415343,0,.15,0,.56,.29,.34);
    bloque(0x172128,0,.31,0,.59,.056,.38);
    for(const k of [-1,1])bloque(0xbd8b45,k*.21,.17,0,.05,.33,.36);
    for(let i=-1;i<=1;i++)bloque(0x71ffe4,i*.06,.17,0,.032,.12,.348);
  }
  return modeloCaja.clone();
}
export function suministros(g,p){
  const m=municion();m.position.copy(p.pos);
  g.w.scene.add(m);g.cajas.push({m,fin:g.t+18,usada:false});
}
export function recoge(g){
  for(const n of [...g.cajas]){
    if(g.t>=n.fin){n.m.removeFromParent();g.cajas.splice(g.cajas.indexOf(n),1);continue;}
    const p=g.p;
    if(n.usada||!p.alive||p.caido||p.pos.distanceTo(n.m.position)>2.6||!g.w.los(p.pos.clone().add(new T.Vector3(0,1,0)),n.m.position.clone().add(new T.Vector3(0,.35,0))))continue;
    n.usada=true;
    for(const [i,id] of g.eq().entries()){
      if(!id||!p.am[i])continue;
      const s=g.est(id);p.am[i].n=s.mag;
      if(g.z)p.am[i].r+=s.mag;
    }
    if(!g.z)for(const [i,id] of [[4,p.especial],[5,p.especial2]]){
      const a=p.am[i];if(!a||!id)continue;
      a.n=Math.max(a.n,g.est(id).mag);
      if(a.manos)a.manos=[12,12];
    }
    p.reload=0;g.ui.ammo(p);sfx.click();g.ui.toast('Suministros recogidos');
  }
}
clase('apoyo','Apoyo','#f2ca78','M4 10H28V26H4ZM4 15H28M10 10V6H22V10M10 20H22','Suministros','Deja una caja durante 18 s. Cada jugador aliado puede reponer sus cargadores y su especial una vez por caja.',44,(g,p,plus)=>{
  if(!p.ground){g.ui.toast('Necesitas suelo firme');return;}
  if(plus)p.hp=Math.min(p.max,p.hp+25);
  suministros(g,p);if(g.net)g.enviaClase('apoyo');
  return 'Suministros · 18 s';
});
clase('juggernaut','Juggernaut','#b5a4ff','M16 3 28 8V16Q27 24 16 29Q5 24 4 16V8ZM16 9V23M10 15H22','Blindaje','Absorbe hasta 75 de daño. Mientras quede blindaje, te mueves un 15 % más despacio. No se acumula.',45,(g,p,plus)=>{
  p.coraza=plus?90:75;return 'Blindaje · '+p.coraza+' puntos';
});
clase('infiltrado','Infiltrado','#8ad2a0','M4 20 10 7 16 4 22 7 28 20 23 27H9ZM9 16 14 18M23 16 18 18','Paso fantasma','Durante 12 s puedes correr sin que te oigan los bots ni los demás jugadores. Disparar sigue delatándote.',29,(g,p,plus)=>{
  const duracion=plus?16:12;p.poder=g.t+duracion;return 'Paso fantasma · '+duracion+' s';
});
clase('demoliciones','Demoliciones','#ff886e','M19 3 6 18H15L12 29 26 13H17Z','Reserva explosiva','Recibe dos granadas, hasta seis, y una carga extra si llevas arco, M79, mortero, C4 o Claymore.',38,(g,p,plus)=>{
  if(!g.z)for(const [i,id] of [[4,p.especial],[5,p.especial2]]){
    const a=p.am[i];
    if(a&&['arco','m79','mortero','c4','claymore'].includes(id))a.n=Math.min(a.n+1,g.est(id).mag+1);
  }
  p.nades=Math.min(6,p.nades+(plus?3:2));g.ui.ammo(p);return 'Reserva explosiva · '+p.nades+' granadas';
});
