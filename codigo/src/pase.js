// Pase de temporada: 30 niveles que se suben jugando (bajas y partidas en cualquier modo). Cada nivel tiene su premio:
// oro, efectos de baja y cinco camuflajes animados que solo salen aquí (valen para todas las armas).
// Se guarda en la cuenta: S.pase={xp,n (niveles ya cobrados),c (camuflajes del pase que tienes)}.
import {S,save} from './save.js';
import {EFECTOS} from './fx.js';
import {CAMOS} from './camos.js';

export const PASE={nombre:'Temporada 1 · Tormenta',niveles:30,xp:1000,
  baja:100,cabeza:40,partida:250,victoria:500,brPuesto:900,zombiRonda:40};

// sus camuflajes estan en camos.js (pase:1: escondidos en la armeria hasta que los ganas)

// premio de cada nivel (el 1 es el primero que se gana al llegar a 1000 de experiencia)
const oro=n=>({k:'oro',n}),camo=id=>({k:'camo',id}),ef=id=>({k:'efecto',id});
export const PREMIOS=[null,
  oro(300),oro(300),oro(400),oro(400),camo('paseduna'),
  oro(500),oro(500),ef('ceniza'),oro(600),camo('paseventisca'),
  oro(600),oro(700),oro(700),ef('confeti'),camo('paserevolver'),
  oro(800),oro(800),oro(900),oro(900),ef('rayo'),
  oro(1000),oro(1000),oro(1100),oro(1200),camo('paseblindado'),
  ef('monedas'),oro(1300),oro(1400),oro(1500),camo('paseojo')];

export const datos=()=>S.pase||(S.pase={xp:0,n:0,c:[]});
export const nivel=()=>Math.min(PASE.niveles,Math.floor(datos().xp/PASE.xp));
export const nombrePremio=p=>!p?'':p.k==='oro'?`${p.n} de oro`:p.k==='camo'?`Camuflaje ${CAMOS[p.id].name}`:`Efecto ${EFECTOS[p.id]?.name||p.id}`;
export const tienePase=id=>datos().c.includes(id);

// da lo del nivel (si ya tenías el efecto, te llevas su valor en oro, hasta 3000)
function cobra(n){const p=PREMIOS[n],d=datos();if(!p)return '';
  if(p.k==='oro')S.gold+=p.n;
  else if(p.k==='camo'){if(!d.c.includes(p.id))d.c.push(p.id);}
  else if(p.k==='efecto'){if(S.efs.includes(p.id)){const v=Math.min(3000,EFECTOS[p.id]?.price||1000);S.gold+=v;return `${v} de oro (ya tenías ${EFECTOS[p.id].name})`;}S.efs.push(p.id);}
  return nombrePremio(p);}

let aviso=null;export const alSubir=f=>{aviso=f;};
// suma experiencia; al pasar de nivel cobra el premio al momento y lo avisa
export function gana(xp){if(!(xp>0))return;const d=datos();if(d.n>=PASE.niveles&&d.xp>=PASE.niveles*PASE.xp)return;
  d.xp=Math.min(PASE.niveles*PASE.xp,d.xp+Math.round(xp));const L=[];
  while(d.n<nivel()){d.n++;L.push([d.n,cobra(d.n)]);}
  save();for(const[n,t]of L)aviso?.(n,t);}
