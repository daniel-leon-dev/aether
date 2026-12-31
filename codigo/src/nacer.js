// Dónde nace cada uno. Cada modo tiene su criterio, pero la idea es la de Call of Duty: se puntúan muchos sitios y gana el más seguro.
//  - Al empezar una partida o una ronda por equipos, cada equipo sale en formación desde su base, mirando al rival.
//  - Todos contra todos: lejos de los demás y sin que nadie te vea.
//  - Equipos: en tu lado; si el rival se mete en tu base, los lados se dan la vuelta.
//  - Dominio: junto a las banderas que tienes. Capturar la bandera: siempre en tu lado. Buscar y destruir: solo al empezar la ronda.
import {clamp,rand} from './util.js';
const hip=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const OJO={x:0,y:0,z:0},OTRO={x:0,y:0,z:0};

// cuanto suelo libre hay alrededor de un nodo (de 0 a 25)
export function ancho(W,n){
  if(n.an!==undefined)return n.an;
  const i=Math.floor(n.x+W.half.x),j=Math.floor(n.z+W.half.z);let k=0;
  for(let b=j-2;b<=j+2;b++)for(let a=i-2;a<=i+2;a++)
    if(a>=0&&b>=0&&a<W.W&&b<W.D&&W.cols[b*W.W+a].some(m=>m.ok&&Math.abs(m.y-n.y)<.3))k++;
  return n.an=k;
}
// distancia andando desde un nodo a todos los demas
export function pasos(W,s){
  const D=new Float64Array(W.nodes.reduce((m,n)=>Math.max(m,n.i),0)+1).fill(Infinity),H=[[0,s]];D[s.i]=0;
  while(H.length){
    const [d,n]=H[0],u=H.pop();
    if(H.length){let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=u[0])break;H[i]=H[c];i=c;}H[i]=u;}
    if(d>D[n.i])continue;
    for(let k=0;k<n.e.length;k++){
      const m=n.e[k],q=d+n.c[k];if(!m.ok||q>=D[m.i])continue;D[m.i]=q;
      let i=H.length;const x=[q,m];H.push(x);while(i){const p=(i-1)>>1;if(H[p][0]<=q)break;H[i]=H[p];i=p;}H[i]=x;
    }
  }
  return D;
}
const mejor=(L,f)=>{let b=null,m=Infinity;for(const n of L){const v=f(n);if(v<m){m=v;b=n;}}return b;};

// las dos bases. Los mapas de equipos ya las traen; en los demas se buscan las dos puntas mas alejadas andando
export function bases(W){
  if(W.dosBases)return W.dosBases;
  const S=W.nodes.filter(n=>Math.abs(n.y)<.6),hace=n=>({n,x:n.x,y:n.y,z:n.z,d:pasos(W,n)});
  if(W.bases?.length===2)return W.dosBases=W.bases.map(b=>hace(mejor(S,n=>hip(n,b)-ancho(W,n)*.3)));
  let r=null,largo=0;
  for(let k=0;k<8;k++){
    const a=k*Math.PI/8,x=Math.cos(a),z=Math.sin(a);
    const [p,q]=[1,-1].map(s=>mejor(S,n=>-(n.x*x+n.z*z)*s+Math.abs(n.x*z-n.z*x)*.35-ancho(W,n)*.5)),A=hace(p);
    if(A.d[q.i]>largo&&A.d[q.i]<Infinity){largo=A.d[q.i];r=[A,q];}
  }
  return W.dosBases=[r[0],hace(r[1])];
}
// los sitios de los objetivos, sacados de las distancias a las dos bases: valen para cualquier mapa
export function puntos(W){
  if(W.puntosObj)return W.puntosObj;
  const [a,b]=bases(W),L=a.d[b.n.i],S=W.nodes.filter(n=>Math.abs(n.y)<.6&&ancho(W,n)>=12),A=n=>a.d[n.i],B=n=>b.d[n.i],hueco=n=>25-ancho(W,n);
  const casa=(d,o)=>mejor(S,n=>Math.abs(d(n)-L*.22)+(d(n)+o(n)-L)*.4+hueco(n)*.4);
  const medio={x:(a.x+b.x)/2,z:(a.z+b.z)/2},centro=mejor(S,n=>Math.abs(A(n)-B(n))*.9+Math.max(0,A(n)+B(n)-L)*.5+hip(n,medio)*.5+hueco(n)*.4);
  const palo=d=>mejor(S,n=>Math.abs(d(n)-L*.07)+hueco(n)*.4);
  // zonas de la bomba: cerca de los defensores (base 1), a la misma distancia para los que atacan y separadas entre si
  let C=S.filter(n=>B(n)>L*.14&&B(n)<L*.5&&A(n)>B(n)*1.15&&ancho(W,n)>=18);if(C.length<20)C=S.filter(n=>B(n)<L*.5);
  if(C.length>700){const k=C.length/700;C=Array.from({length:700},(_,i)=>C[i*k|0]);}
  let z=null,m=-Infinity;
  for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){
    const p=C[i],q=C[j],v=Math.min(hip(p,q),L*.6)-Math.abs(A(p)-A(q))*.4-(Math.abs(B(p)-L*.3)+Math.abs(B(q)-L*.3))*.5-(hueco(p)+hueco(q))*.25-Math.max(0,A(p)-L*.8)-Math.max(0,A(q)-L*.8);
    if(v>m){m=v;z=[p,q];}
  }
  const bomba=mejor(S,n=>Math.abs(A(n)-L*.08)+hueco(n)*.4);
  return W.puntosObj={L,dominio:[casa(A,B),centro,casa(B,A)],banderas:[palo(A),palo(B)],zonas:z.sort((p,q)=>p.x*(b.z-a.z)-p.z*(b.x-a.x)-(q.x*(b.z-a.z)-q.z*(b.x-a.x))),bomba};
}
// Rey de la colina: cinco sitios abiertos y a una distancia parecida de las dos bases, separados entre sí (el primero, el centro)
export function colinas(W){
  if(W.colinas)return W.colinas;
  const P=puntos(W),[a,b]=bases(W),L=P.L,A=n=>a.d[n.i],B=n=>b.d[n.i],llega=n=>A(n)<Infinity&&B(n)<Infinity;
  let S=W.nodes.filter(n=>n.y>-1&&ancho(W,n)>=14&&llega(n)&&Math.abs(A(n)-B(n))<L*.3&&A(n)>L*.2&&B(n)>L*.2);
  if(S.length<30)S=W.nodes.filter(n=>ancho(W,n)>=10&&llega(n)&&A(n)>L*.15&&B(n)>L*.15);
  // el mapa puede decir dónde va la primera (el Distrito Quemado: encima de la plaza elevada)
  const c=W.def?.colina,primera=c?mejor(W.nodes,n=>Math.hypot(n.x-c[0],n.z-c[2])+Math.abs(n.y-c[1])*4):null;
  const out=[primera||P.dominio[1]];
  while(out.length<5){const n=mejor(S,q=>-Math.min(...out.map(o=>hip(q,o)+Math.abs(q.y-o.y)*3))+(25-ancho(W,q))*.3);if(!n||out.includes(n))break;out.push(n);}
  return W.colinas=out;
}
// lado del mapa que le toca a un equipo ahora mismo
export const lado=(g,t)=>(t+(g.gira|0)+(g.o?g.o.cam:g.vuelta|0))&1;

// sitios de salida de una base: los mas cercanos, separados metro y medio
export function filas(W,b,k){
  const T=W.formacion||(W.formacion=[0,1].map(c=>{
    const B=bases(W)[c],v=n=>B.d[n.i]+(25-ancho(W,n))*.12;
    return W.nodes.filter(n=>Math.abs(n.y-B.y)<.6&&B.d[n.i]<20).sort((p,q)=>v(p)-v(q));
  }));
  // que al salir no se vean de una base a otra: los sitios a la vista del rival van al final
  const O=W.visto||(W.visto=[0,1].map(c=>{const E=T[1-c].filter((_,i)=>i%6===0).slice(0,24);
    return new Map(T[c].map(n=>[n,E.filter(m=>W.los({x:n.x,y:n.y+1.6,z:n.z},{x:m.x,y:m.y+1.5,z:m.z})).length]));}));
  const L=T[b].map((n,i)=>[n,i+O[b].get(n)*25]).sort((p,q)=>p[1]-q[1]).map(x=>x[0]),R=[];
  for(const sep of[1.9,1.3,.9])for(const n of L){if(R.length>=k)return R;if(!R.includes(n)&&R.every(m=>hip(m,n)>sep))R.push(n);}
  return R;
}
// hacia donde mira al nacer: al objetivo, pero nunca de cara a una pared
export function mira(W,n,q){
  const y=Math.atan2(n.x-q.x,n.z-q.z);let b=y,m=-Infinity;
  for(const o of[0,.35,-.35,.7,-.7,1.1,-1.1,1.6,-1.6,2.3,-2.3]){
    const d=Math.min(14,W.ray(n.x,n.y+1.5,n.z,-Math.sin(y+o),0,-Math.cos(y+o),14)),v=d-Math.abs(o)*4;
    if(v>m){m=v;b=y+o;}
  }
  return b;
}
// en Dominio se nace por la bandera propia mas metida en tu lado; sin ninguna, en la base
export function ancla(g,t){
  const B=bases(g.w)[lado(g,t)];let r=null,m=Infinity;
  for(const p of g.o.P)if(p.due===t&&B.d[p.n.i]<m){m=B.d[p.n.i];r=p.n;}
  return r||B;
}
// la baja mas reciente y donde ha caido: nadie vuelve a salir en mitad del mismo tiroteo
export function apunta(g,e){(g.caidos||=[]).push({x:e.pos.x,z:e.pos.z,e,team:e.team,t:g.t});if(g.caidos.length>14)g.caidos.shift();}

export function nace(g,e,first){
  const W=g.w,eq=g.eqs&&e.team>=0,m=g.mode,D=eq&&bases(W);
  if(first&&eq){
    // por numero: entre dos, cada ordenador se pone primero en su lista y saldriais en el mismo sitio
    const l=lado(g,e.team),E=g.ents.filter(o=>o.team===e.team).sort((p,q)=>p.ni-q.ni),n=filas(W,l,E.length)[E.indexOf(e)]||D[l].n;
    return{x:n.x,y:n.y,z:n.z,yaw:mira(W,n,D[1-l])};
  }
  const vivos=g.ents.filter(o=>o!==e&&o.alive&&o.pos&&(!first||o.pos.x||o.pos.z)),E=vivos.filter(o=>g.enemies(e,o)),A=eq?vivos.filter(o=>o.team===e.team):[];
  const R=clamp(Math.min(W.half.x,W.half.z)*.75,13,24);
  // equipos: si dos rivales o mas (la mitad de los vivos) estan metidos en tu base, se cambian los lados
  // (por wifi lo decide el anfitrion, que se lo cuenta al otro)
  if(m==='tdm'&&!first&&!g.ajeno&&g.t>(g.vueltaT||0)){
    const d=D[lado(g,e.team)].d,o=D[1-lado(g,e.team)].d,dentro=E.filter(q=>{const n=W.nodeAt(q.pos);return n&&d[n.i]<(d[n.i]+o[n.i])*.28;}).length;
    if(dentro>=Math.max(2,E.length/2)){g.vuelta=(g.vuelta|0)^1;g.vueltaT=g.t+20;}
  }
  let L=W.salidas||(W.salidas=W.nodes.filter(n=>ancho(W,n)>=13));if(L.length<30)L=W.nodes;
  // ciudad grande, todos contra todos: a veces se nace en el metro
  if(m==='ffa'&&g.def.gente&&vivos.filter(o=>o.pos.y<-2).length<2&&Math.random()<.45){const M=L.filter(n=>n.y<-2);if(M.length>20)L=M;}
  const l=eq?lado(g,e.team):0,anc=m==='dom'?ancla(g,e.team):null,C=[];
  for(let i=0;i<170;i++){
    const n=L[Math.random()*L.length|0];let s=rand(3),cerca=60;
    if(n.y>.6)s-=7;else if(n.y<-1&&m!=='ffa')s-=12;
    for(const o of E){const d=hip(n,o.pos)+Math.abs(n.y-o.pos.y);if(d<cerca)cerca=d;if(d<R)s-=(R-d)*2.2;}
    if(E.length)s+=Math.min(cerca,R*(eq?1.4:2))*.4;
    let amigo=99;for(const o of A){const d=hip(n,o.pos);if(d<1.8)s-=20;if(d<15&&g.t-o.lastHit<3)s-=4;amigo=Math.min(amigo,d);}
    if(amigo>3&&amigo<18)s+=3;
    for(const c of g.caidos||[]){const v=g.t-c.t,d=hip(n,c);if(v<9&&d<13&&(!eq||c.team===e.team))s-=(13-d)*(1-v/9)*(c.e===e?1.6:.9);}
    for(const q of g.nades)if(hip(n,q.p)<8)s-=14;
    if(e.nacio&&hip(n,e.nacio)<8)s-=5;
    if(eq){
      const r=D[l].d[n.i]/(D[l].d[n.i]+D[1-l].d[n.i]||1);
      if(m==='tdm')s-=Math.max(0,r-.3)*60;
      else if(m==='ctf'){s-=Math.max(0,r-.25)*140;for(const f of puntos(W).banderas)if(hip(n,f)<5)s-=15;}
      else if(anc){const d=hip(n,anc);s-=Math.max(0,d-13)*1.1;if(d<4)s-=8;for(const p of g.o.P)if(p.due!==e.team){const q=hip(n,p.n);if(q<13)s-=(13-q)*1.6;}}
    }
    C.push([s,n]);
  }
  // mirar si te ven es lo caro: solo con los mejores
  C.sort((a,b)=>b[0]-a[0]);let b=C[0][1],bs=-Infinity;
  for(const[s0,n]of C.slice(0,28)){
    if(s0<=bs)break;let s=s0;OJO.x=n.x;OJO.y=n.y+1.6;OJO.z=n.z;
    for(const o of E){const d=hip(n,o.pos);if(d>65)continue;OTRO.x=o.pos.x;OTRO.y=o.pos.y+1.5;OTRO.z=o.pos.z;if(W.los(OJO,OTRO))s-=d<16?45:28;}
    if(s>bs){bs=s;b=n;}
  }
  e.nacio=b;
  return{x:b.x,y:b.y,z:b.z,yaw:mira(W,b,anc||(eq?D[1-l]:{x:0,z:b.z?0:1}))};
}
