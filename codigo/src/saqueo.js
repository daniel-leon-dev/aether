import {ACC,MUN,PROT,CALIBRE,admite,esPistola,hay,caben} from './botin.js';
import {WEAPONS} from './weapons.js';

const reservas={kit:1,botiquin:2,venda:5,adrenalina:1,bebida:2,analgesico:1,granada:2,humo:2,muelle:3,escudo:2,mina:3,arbusto:1};
const armas=inv=>[...inv.armas,inv.pistola].filter(Boolean);
const proteccion=(k,o)=>o.dur*PROT[k][o.lv-1][0]/(1-PROT[k][o.lv-1][0]/2);

// Solo comparar armas del mismo tipo y calibre. Conservar los accesorios instalados.
function supera(a,b){
  const u=WEAPONS[a.id],v=WEAPONS[b.id];
  if(u.cls!==v.cls||CALIBRE[a.id]!==CALIBRE[b.id]||!CALIBRE[a.id])return false;
  if(Object.entries(b.cfg).some(([h,k])=>k&&a.cfg[h]!==k))return false;
  if(a.id===b.id)return Object.values(a.cfg).filter(Boolean).length>Object.values(b.cfg).filter(Boolean).length&&a.n>=b.n;
  return a.n>0&&u.dmg*u.rof*(u.pel||1)>v.dmg*v.rof*(v.pel||1)&&u.rng>=v.rng&&u.mag>=v.mag;
}

export function mejora(inv,o){
  const k=o.k;
  if(k==='mochila')return o.lv>inv.mochila;
  if(k==='casco'||k==='chaleco'){
    const actual=inv[k];
    return !actual||o.lv>=actual.lv&&proteccion(k,o)>proteccion(k,actual);
  }
  if(k==='arma'){
    if(esPistola(o.a.id))return !inv.pistola||supera(o.a,inv.pistola);
    const libre=inv.armas.indexOf(null);
    const i=libre>=0?libre:inv.armas.findIndex(a=>supera(o.a,a));
    return i<0?false:{slot:i};
  }
  if(ACC[k])return armas(inv).some(a=>admite(a.id,k)&&!a.cfg[ACC[k]]);
  const mun=k==='mun',tipo=mun?o.m:k;
  if(mun&&!armas(inv).some(a=>CALIBRE[a.id]===tipo))return false;
  const limite=mun?MUN[tipo].caja*3:reservas[k];
  if(!limite||hay(inv,tipo)>=limite)return false;
  const n=caben(inv,tipo,Math.min(o.n,limite-hay(inv,tipo)));
  return n?{n}:false;
}

const orden=['mochila','casco','chaleco','arma','accesorio','kit','botiquin','mun','muelle','escudo','mina','arbusto','venda','adrenalina','bebida','analgesico','granada','humo'];
const prioridad=o=>orden.indexOf(ACC[o.k]?'accesorio':o.k);
export function saquear(inv,lista,recoger){
  let total=0;
  for(const o of lista.sort((a,b)=>prioridad(a)-prioridad(b))){
    const plan=mejora(inv,o);
    if(plan&&recoger(o,plan))total++;
  }
  return total;
}

export function comparar(inv,o){
  const k=o.k,actual=inv[k],plan=mejora(inv,o);
  if(k==='casco'||k==='chaleco'||k==='mochila'){
    if(plan)return '↑ Mejor';
    if(k==='mochila'?actual===o.lv:actual?.lv===o.lv&&actual.dur===o.dur)return '= Igual';
    return '↓ Peor';
  }
  if(k==='arma'){
    if(plan)return (esPistola(o.a.id)?inv.pistola:inv.armas[plan.slot])?'↑ Mejor':'＋ Hueco libre';
    const opciones=esPistola(o.a.id)?[inv.pistola]:inv.armas;
    if(opciones.some(a=>supera(a,o.a)))return '↓ Peor';
    if(opciones.some(a=>a.id===o.a.id&&a.n===o.a.n&&JSON.stringify(a.cfg)===JSON.stringify(o.a.cfg)))return '= Igual';
    return '↔ Alternativa';
  }
  if(ACC[k])return plan?'＋ Equipar':armas(inv).some(a=>admite(a.id,k))?'↔ Alternativa':'Incompatible';
  if(k==='mun'&&!armas(inv).some(a=>CALIBRE[a.id]===o.m))return 'Incompatible';
  if(plan)return '＋ Útil';
  if(!caben(inv,o.m||k,1))return 'Sin espacio';
  return reservas[k]||k==='mun'?'Suficiente':'Opcional';
}

export function municionAutomatica(inv,o,actual){
  if(!armas(inv).some(a=>CALIBRE[a.id]===o.m))return false;
  return (actual===o.m||hay(inv,o.m)<MUN[o.m].caja*3)&&caben(inv,o.m,o.n)>0;
}
