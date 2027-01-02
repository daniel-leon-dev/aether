import {WEAPONS,RETIRADAS,devuelve} from './weapons.js';
// dos cuentas separadas en el mismo juego: la principal y la secundaria (por ejemplo, la que usas en el enlace del otro ordenador)
export const CUENTA=(()=>{try{return localStorage.getItem('aether-cuenta')==='2'?2:1;}catch{return 1;}})();
const K='aether-partida-v1'+(CUENTA===2?'-2':'');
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

// ---------- pasar la cuenta de un juego a otro ----------
// cada forma de abrir el juego (el tuyo desde el disco, el del enlace del otro ordenador) guarda su propia cuenta en el navegador.
// codigoCuenta la convierte en un texto para copiar; juntaCuenta la mezcla con la de aqui sin perder nada de ninguna de las dos
// cambia de cuenta: guarda la de ahora y vuelve a abrir el juego con la otra
export function usaCuenta(n){try{localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('aether-cuenta',n===2?'2':'1');}catch{}location.reload();}
export function codigoCuenta(){const{set,...o}=S;return 'AETHER1:'+btoa(unescape(encodeURIComponent(JSON.stringify(o))));}
export function juntaCuenta(txt){
  // vale el texto del boton o la partida tal cual (lo que guarda el navegador)
  let o;const s=String(txt).trim();try{o=s.startsWith('{')?JSON.parse(s):JSON.parse(decodeURIComponent(escape(atob(s.replace(/^AETHER1:/,'')))));}catch{return null;}
  if(!o||typeof o!=='object'||!Array.isArray(o.w)||typeof o.gold!=='number')return null;
  let nuevo=0;const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const une=(a,b)=>{const r=Array.isArray(a)?[...a]:[];for(const x of Array.isArray(b)?b:[])if(typeof x==='string'&&!r.includes(x)){r.push(x);nuevo++;}return r;};
  for(const[k,v]of Object.entries(o)){
    if(k==='set'||k==='eq'||k==='eq1'){if(S[k]==null&&k!=='set')S[k]=v;continue;}
    if(Array.isArray(v)){if(S[k]==null||Array.isArray(S[k]))S[k]=une(S[k],v);}
    else if(k==='wp'&&obj(v)){for(const[id,m]of Object.entries(v)){if(!obj(m))continue;const t=S.wp[id]||(S.wp[id]={p:[],s:[],c:[],k:0});t.p=une(t.p,m.p);t.s=une(t.s,m.s);t.c=une(t.c,m.c);t.k=Math.max(t.k|0,m.k|0);}}
    else if(k==='st'&&obj(v)){for(const[q,n]of Object.entries(v))if(typeof n==='number')S.st[q]=Math.max(S.st[q]||0,n);}
    // lo que llevas puesto en cada arma: manda la cuenta que pegas
    else if(k==='cfg'&&obj(v)){for(const[id,c]of Object.entries(v))if(obj(c))S.cfg[id]={...(S.cfg[id]||{}),...c};}
    else if(typeof v==='number'&&k!=='map'){if(!(S[k]>=v))S[k]=v;}
    else if(v===true)S[k]=true;
    else if(S[k]==null)S[k]=v;
  }
  try{localStorage.setItem(K,JSON.stringify(S));}catch{}
  return nuevo;}
