// Pase de temporada: 30 niveles por temporada que se suben jugando (bajas y partidas en cualquier modo). Cada nivel tiene su premio:
// oro, efectos de baja y camuflajes animados que solo salen aquí (valen para todas las armas). Al acabar una temporada empieza la siguiente.
// Además hay tres retos al día que dan experiencia extra.
// Se guarda en la cuenta: S.pase={t (temporada),xp,n (niveles ya cobrados de esa temporada),c (camuflajes del pase que tienes),r (retos de hoy)}.
import {S,save} from './save.js';
import {EFECTOS} from './fx.js';
import {CAMOS} from './camos.js';

export const PASE={niveles:30,xp:1000,
  baja:100,cabeza:40,partida:250,victoria:500,brPuesto:900,zombiRonda:40};

// sus camuflajes estan en camos.js (pase:1: escondidos en la armeria hasta que los ganas)
const oro=n=>({k:'oro',n}),camo=id=>({k:'camo',id}),ef=id=>({k:'efecto',id});
// premio de cada nivel (el 1 es el primero que se gana al llegar a 1000 de experiencia)
export const TEMPORADAS=[
  {nombre:'Temporada 1 · Tormenta',premios:[null,
    oro(300),oro(300),oro(400),oro(400),camo('paseduna'),
    oro(500),oro(500),ef('ceniza'),oro(600),camo('paseventisca'),
    oro(600),oro(700),oro(700),ef('confeti'),camo('paserevolver'),
    oro(800),oro(800),oro(900),oro(900),ef('rayo'),
    oro(1000),oro(1000),oro(1100),oro(1200),camo('paseblindado'),
    ef('monedas'),oro(1300),oro(1400),oro(1500),camo('paseojo')]},
  {nombre:'Temporada 2 · Fiebre del oro',premios:[null,
    oro(500),oro(500),oro(600),oro(600),camo('paseforajido'),
    oro(700),oro(700),oro(800),oro(800),camo('pasecactus'),
    oro(900),oro(900),oro(1000),oro(1000),camo('paseatardecer'),
    oro(1100),oro(1100),oro(1200),oro(1200),ef('hielo'),
    oro(1300),oro(1300),oro(1400),oro(1500),camo('pasepepita'),
    oro(1600),oro(1800),ef('vacio'),oro(2000),camo('pasesheriff')]}];

export const datos=()=>{const d=S.pase||(S.pase={xp:0,n:0,c:[]});d.t|=0;return d;};
export const temporada=()=>TEMPORADAS[Math.min(datos().t,TEMPORADAS.length-1)];
export const nivel=()=>Math.min(PASE.niveles,Math.floor(datos().xp/PASE.xp));
const ultima=()=>datos().t>=TEMPORADAS.length-1;
export const nombrePremio=p=>!p?'':p.k==='oro'?`${p.n} de oro`:p.k==='camo'?`Camuflaje ${CAMOS[p.id].name}`:`Efecto ${EFECTOS[p.id]?.name||p.id}`;
export const tienePase=id=>datos().c.includes(id);

// da lo del nivel (si ya tenías el efecto, te llevas su valor en oro, hasta 3000)
function cobra(n){const p=temporada().premios[n],d=datos();if(!p)return '';
  if(p.k==='oro')S.gold+=p.n;
  else if(p.k==='camo'){if(!d.c.includes(p.id))d.c.push(p.id);}
  else if(p.k==='efecto'){if(S.efs.includes(p.id)){const v=Math.min(3000,EFECTOS[p.id]?.price||1000);S.gold+=v;return `${v} de oro (ya tenías ${EFECTOS[p.id].name})`;}S.efs.push(p.id);}
  return nombrePremio(p);}

let aviso=null,avisoReto=null,avisoTemp=null;
export const alSubir=(f,r,t)=>{aviso=f;avisoReto=r;avisoTemp=t;};
// suma experiencia; al pasar de nivel cobra el premio al momento y lo avisa. Al completar una temporada, lo que sobra pasa a la siguiente.
export function gana(xp){if(!(xp>0))return;const d=datos(),tope=PASE.niveles*PASE.xp;let resto=Math.round(xp);const L=[],T=[];
  while(resto>0){if(d.xp>=tope){if(ultima())break;d.t++;d.xp=0;d.n=0;T.push(temporada().nombre);}
    const mete=Math.min(resto,tope-d.xp);d.xp+=mete;resto-=mete;
    while(d.n<nivel()){d.n++;L.push([d.n,cobra(d.n)]);}}
  save();for(const[n,t]of L)aviso?.(n,t);for(const n of T)avisoTemp?.(n);}

// ---------- retos del día: tres al azar (el mismo para todo el día), se renuevan a medianoche ----------
export const RETOS={
  baja:{n:[15,25,40],xp:[400,600,900],txt:n=>`Haz ${n} bajas`},
  cabeza:{n:[5,10,15],xp:[400,600,900],txt:n=>`${n} bajas a la cabeza`},
  partida:{n:[2,3,5],xp:[400,600,900],txt:n=>`Juega ${n} partidas`},
  victoria:{n:[1,2,3],xp:[600,900,1300],txt:n=>`Gana ${n} ${n>1?'partidas':'partida'}`},
  br:{n:[1,2,3],xp:[500,800,1100],txt:n=>`Juega ${n} ${n>1?'partidas':'partida'} de Batalla real`},
  zombi:{n:[30,60,100],xp:[400,600,900],txt:n=>`Mata ${n} zombis`}};
const hoyEs=()=>{const f=new Date();return `${f.getFullYear()}-${f.getMonth()+1}-${f.getDate()}`;};
// saca los tres de hoy a partir de la fecha (sin repetir tipo; uno fácil, uno normal y uno difícil)
function sortea(dia){let h=0;for(const c of dia)h=(h*31+c.charCodeAt(0))>>>0;const rnd=()=>(h=(h*1103515245+12345)>>>0)/4294967296;
  const K=Object.keys(RETOS),L=[];while(L.length<3){const k=K[Math.floor(rnd()*K.length)];if(!L.some(r=>r.k===k))L.push({k,lv:L.length,v:0,ok:0});}return L;}
export function retos(){const d=datos(),dia=hoyEs();if(!d.r||d.r.dia!==dia){d.r={dia,L:sortea(dia)};save();}
  return d.r.L.map(r=>{const R=RETOS[r.k],n=R.n[r.lv];return {...r,n,xp:R.xp[r.lv],txt:R.txt(n)};});}
// suma al reto de ese tipo (baja, cabeza, partida, victoria, br, zombi)
export function cuenta(k,c=1){const d=datos();retos();const L=d.r.L,r=L.find(x=>x.k===k);if(!r||r.ok)return;
  const R=RETOS[k],n=R.n[r.lv];r.v=Math.min(n,r.v+c);if(r.v<n){save();return;}
  r.ok=1;avisoReto?.(R.txt(n),R.xp[r.lv]);gana(R.xp[r.lv]);}
