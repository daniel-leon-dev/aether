import {WEAPONS,RETIRADAS,devuelve} from './weapons.js';
const K='aether-partida-v1';
const DEF=()=>({gold:600,w:['aether','vectra'],skins:['fabrica'],parts:[],charms:['brujula'],gear:['granadas'],wp:null,efs:['nada'],ef:'nada',cfg:{aether:{charm:'brujula'}},eq:['aether','vectra'],
  set:{sens:1,apunta:1,lupa:1,fov:80,vol:.7,mus:.6,q:1,diff:1,min:5,gana:0,borde:1,res:0,fps:true,tiro:0,cruz:0,invx:0,invy:0},st:{k:0,d:0,h:0,win:0,g:0,rz:0}});
export const S=(()=>{const d=DEF();try{const s=JSON.parse(localStorage.getItem(K));if(s){Object.assign(d,s,{set:{...d.set,...s.set,tiro:0},st:{...d.st,...s.st}});for(const id in RETIRADAS){if(d.w.includes(id))d.gold+=devuelve(id,d.wp?.[id]);if(d.wp)delete d.wp[id];delete d.cfg[id];}d.w=d.w.filter(x=>WEAPONS[x]);}}catch{}
  // El equipo de partidas igualadas también puede contener armas retiradas.
  const revisa=(equipo,base)=>base.map((id,i)=>Object.hasOwn(WEAPONS,equipo?.[i])?equipo[i]:id);
  d.eq=revisa(d.eq,['aether','vectra']);
  if(d.eq1)d.eq1=revisa(d.eq1,d.eq);
  // antes lo comprado servia para todas las armas; ahora cada una tiene lo suyo. Lo que llevaba puesto se queda (y se guarda copia de lo anterior)
  if(!d.wp){d.wp={};try{const v=localStorage.getItem(K);if(v&&!localStorage.getItem(K+'-antes-de-separar'))localStorage.setItem(K+'-antes-de-separar',v);}catch{}for(const id in d.cfg){const c=d.cfg[id];d.wp[id]={p:[c.optic,c.boca,c.bajo,c.carg].filter(Boolean),s:[c.skin].filter(Boolean),c:[c.charm].filter(Boolean),k:0};}}
  // sensibilidad en la escala de Valorant (0,07 grados por punto del raton), sacada de la que hubiera puesta
  if(!(d.set.sv>0))d.set.sv=+(d.set.sens*1.7189).toFixed(3);
  delete d.set.corre;
  // las especiales de mano antes ocupaban la principal: ahora van en la secundaria
  const vieja=WEAPONS[d.principalExtra];if(vieja?.especial&&vieja.hueco===2){d.secundariaExtra??=d.principalExtra;d.principalExtra=null;}
  if(!['ffa','tdm','dom','sd','ctf','rey','escalada','infeccion','unabala'].includes(d.tipo))d.tipo='ffa';
  return d;})();
// lo que tiene cada arma: p piezas, s camuflajes, c amuletos, k bajas hechas con ella
// aspecto del personaje: el operador es el de serie; el Nomada se puede elegir en la armeria
// el robot es el de serie (sustituye al Operador: quien lo llevaba pasa al robot)
export const ASPECTOS=['robot','nomad','polaco'];
export const aspecto=()=>ASPECTOS.includes(S.aspecto)?S.aspecto:'robot';
export const mio=id=>S.wp[id]||(S.wp[id]={p:[],s:[],c:[],k:0});
let t;export const save=()=>{clearTimeout(t);t=setTimeout(()=>{try{localStorage.setItem(K,JSON.stringify(S));}catch{}},120);};
export const cfg=id=>S.cfg[id]||(S.cfg[id]={});
