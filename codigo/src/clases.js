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
export function acredita(g){
  const id=g.p.rol;
  if(!clases[id]||g.campo)return;
  S.historialClase??={};
  const antes=grado(id);S.historialClase[id]=antes.bajas+1;save();
  if(grado(id).nivel>antes.nivel)g.ui.toast(clases[id].nombre+' · '+grado(id).insignia);
}
export function naceClase(g){
  const p=g.p;
  p.rol=clases[S.rol]?S.rol:'libre';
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
  const msg=c.usa(g,p);
  if(!msg)return;
  p.listo=g.t+c.recarga*(grado(p.rol).nivel>=3?.9:1);
  p.prot=0;sfx.charge();g.ui.toast(msg);
}
export function panelClases(){
  return `<div class="gear roles"><h2>Clases</h2><p class="note">Pulsa L para activar tu habilidad. Las armas se eligen libremente. Cambias de clase al reaparecer. Cada 10 bajas subes de rango hasta Élite. En Oro se reduce un 10 % la espera y en Élite se ilumina tu brazalete.</p>
    <div class="gr">${Object.values(clases).map(c=>{
      const r=grado(c.id),on=S.rol===c.id;
      return `<button class="it" style="--rol:${c.color}" data-a="rol" data-v="${c.id}" aria-pressed="${on}">
        <strong><svg viewBox="0 0 32 32" aria-hidden="true"><path d="${c.icono}"/></svg>${c.nombre}</strong>
        <b>${c.habilidad} · ${c.recarga} s</b><small>${c.detalle}</small>
        <span>${on?'✓ ':''}${r.insignia} · ${r.bajas} bajas</span><progress max="40" value="${r.bajas}"></progress></button>`;
    }).join('')}</div><button class="tb" data-a="rol" data-v="libre">${clases[S.rol]?'Quitar clase':'✓ Sin clase'}</button></div>`;
}
export function estadoClase(g){
  const p=g.p,c=clases[p.rol];
  if(!c)return '';
  const falta=Math.ceil(p.listo-g.t),dura=Math.ceil(p.poder-g.t);
  return (p.coraza?'◆ '+Math.ceil(p.coraza)+' · ':'')+'L · '+c.nombre+' · '+(dura>0?c.habilidad+' '+dura+' s':falta>0?falta+' s':c.habilidad);
}
clase('asalto','Asalto','#f5a85c','M5 18 16 7 27 18 M5 26 16 15 27 26','Estimulante','Recupera 30 de vida y gana un 22 % de velocidad durante 6 s.',28,(g,p)=>{
  p.hp=Math.min(p.max,p.hp+30);p.poder=g.t+6;return 'Estimulante · 6 s';
});

export function cura(g,origen){
  for(const e of g.ents){
    if(!e.alive||e.rem||e.aj||g.enemies(origen,e)||e.pos.distanceTo(origen.pos)>6)continue;
    if(e.caido&&e.player&&g.z)g.levanta();
    else e.hp=Math.min(e.max,e.hp+55);
  }
}
clase('medico','Médico','#71e7bb','M12 4H20V12H28V20H20V28H12V20H4V12H12Z','Pulso médico','Cura 55 de vida a tu equipo en 6 m, incluido tú. En Zombis también levanta a tu compañero caído.',32,(g,p)=>{
  cura(g,p);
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
    if(n.m.position.distanceTo(p.pos)>10)continue;
    n.m.removeFromParent();g.dispositivos.splice(g.dispositivos.indexOf(n),1);
  }
}
clase('ingeniero','Ingeniero','#89bfff','M18 5 13 10 16 16 22 19 27 14Q29 23 19 23L10 30 4 24 13 16Q8 5 18 5Z','Intervención','Desactiva minas, C4, drones y torretas rivales en 10 m. Añade 8 s a los aliados y repara 25 de armadura.',35,(g,p)=>{
  interviene(g,p);p.coraza=25;
  if(g.net)g.enviaClase('ingeniero');
  return 'Intervención · +25 de armadura';
});
export function absorbeClase(p,q){
  const gasto=Math.min(p.coraza||0,Math.max(0,q));
  p.coraza=(p.coraza||0)-gasto;return q-gasto;
}

export function marca(g,origen){
  for(const e of g.ents)if(e.alive&&g.enemies(origen,e)&&e.pos.distanceTo(origen.pos)<=42)e.marca=g.t+8;
}
clase('recon','Reconocimiento','#69d9ff','M3 16Q16 -3 29 16Q16 35 3 16ZM11 16A5 5 0 1 0 21 16A5 5 0 1 0 11 16','Barrido','Marca en el minimapa del equipo durante 8 s a los enemigos que estén a 42 m o menos.',34,(g,p)=>{
  marca(g,p);p.poder=g.t+8;
  if(g.net)g.enviaClase('recon');
  return 'Barrido · 8 s';
});
