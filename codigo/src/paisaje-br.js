// Paisaje de Isla Ceniza: lo que hace que el campo no parezca vacio, al estilo de las granjas de Erangel.
// Campos de trigo, de rastrojo con balas de paja, arados y de huerta; vallas de madera; tendido electrico
// junto a las carreteras; coches abandonados en el arcen; muros de piedra en ruinas; arbustos;
// silos junto a las naves de las granjas y depositos de agua en los pueblos.
// paisaje(G) solo calcula los datos (con la semilla de la isla: sale igual en los dos ordenadores);
// montaPaisaje(w) los dibuja por trozos de 512 m que se enseñan segun la distancia.
import {THREE,clamp,lerp,rng} from './util.js';
import {pbr} from './textures.js';
import {sombraPersonajes} from './sombras.js';
import {NAT,ARBUSTOS} from './naturaleza-modelos.js';

export const TRIGO=1,ARADO=2,HUERTA=3,RASTROJO=4;
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// distancia de un punto a una polilinea
function aLinea(L,x,z){let b=Infinity;for(let i=0;i<L.length-1;i++){const[a0,a1]=L[i],[b0,b1]=L[i+1],dx=b0-a0,dz=b1-a1,l=dx*dx+dz*dz||1,t=clamp(((x-a0)*dx+(z-a1)*dz)/l,0,1),d=Math.hypot(x-a0-dx*t,z-a1-dz*t);if(d<b)b=d;}return b;}

// ---------- datos ----------
import {parcelas} from './brparcelas.js';
export function paisaje(G){
  if(G.paisaje)return G.paisaje;
  const R=rng(G.seed+9001),S=G.S,half=G.half,ocho=G.km===8,dos=G.km===2,alto=G.alto;
  // celdas de 64 m con los trozos de carretera y rio que pasan por ellas, para mirar distancias rapido
  const K=64,celda=(x,z)=>(Math.floor(x/K)+512)*2048+Math.floor(z/K)+512,vias=new Map();
  const apunta=(L,tipo)=>{for(let i=0;i<L.length-1;i++){const seg=[L[i],L[i+1]];const n=Math.ceil(Math.hypot(L[i+1][0]-L[i][0],L[i+1][1]-L[i][1])/K)+1;
    for(let k=0;k<=n;k++){const x=lerp(L[i][0],L[i+1][0],k/n),z=lerp(L[i][1],L[i+1][1],k/n);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const c=celda(x+a*K,z+b*K);if(!vias.has(c))vias.set(c,new Set());vias.get(c).add({seg,tipo});}}}};
  for(const c of G.carreteras)apunta(c.P,'via');for(const L of G.calles)apunta(L,'via');if(G.rio?.length)apunta(G.rio,'rio');
  const aVia=(x,z,tipo)=>{let b=Infinity;const s=vias.get(celda(x,z));if(s)for(const q of s)if(!tipo||q.tipo===tipo){const d=aLinea(q.seg,x,z);if(d<b)b=d;}return b;};
  const rioAncho=(G.anchoRio||20);
  const enPueblo=(x,z,m=1.25)=>G.pueblos.some(p=>Math.hypot(p.x-x,p.z-z)<p.R*m+20);
  // edificios por celdas de 64 m: se mira solo lo de alrededor
  const casas=new Map();for(const e of G.edificios){const k=celda(e.x,e.z);if(!casas.has(k))casas.set(k,[]);casas.get(k).push(e);}
  const casaCerca=(x,z,r)=>{const n=Math.ceil(r/K);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const L=casas.get(celda(x+a*K,z+b*K));if(L)for(const e of L)if(Math.abs(e.x-x)<r&&Math.abs(e.z-z)<r)return true;}return false;};
  const llano=(x,z,r)=>{let lo=1e9,hi=-1e9;for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7],[r*.7,-r*.7],[-r*.7,r*.7]]){const h=alto(x+a,z+b);lo=Math.min(lo,h);hi=Math.max(hi,h);}return[hi-lo,lo];};
  const libre=(x,z,r)=>{const y=alto(x,z);return y>3&&aVia(x,z)>r+6&&aVia(x,z,'rio')>rioAncho+r&&!enPueblo(x,z)&&!casaCerca(x,z,r+8);};

  // true si algun tramo de carretera o calle entra en el rectangulo girado (centro x,z; medio largo A y medio ancho B)
  const tramos=[...G.carreteras.map(c=>c.P),...G.calles];
  const cruzaVia=(x,z,ca,sa,A,B)=>{const r=Math.hypot(A,B);for(const L of tramos)for(let i=0;i<L.length-1;i++){const[x0,z0]=L[i],[x1,z1]=L[i+1];
      if(Math.min(x0,x1)>x+r||Math.max(x0,x1)<x-r||Math.min(z0,z1)>z+r||Math.max(z0,z1)<z-r)continue;
      // el tramo en los ejes del campo, recortado contra el rectangulo (Liang-Barsky)
      const ux=(x0-x)*ca+(z0-z)*sa,uz=-(x0-x)*sa+(z0-z)*ca,dx=(x1-x0)*ca+(z1-z0)*sa,dz=-(x1-x0)*sa+(z1-z0)*ca;let t0=0,t1=1,ok=true;
      for(const[p,q]of[[-dx,ux+A],[dx,A-ux],[-dz,uz+B],[dz,B-uz]]){if(p===0){if(q<0){ok=false;break;}continue;}const t=q/p;if(p<0){if(t>t1){ok=false;break;}if(t>t0)t0=t;}else{if(t<t0){ok=false;break;}if(t<t1)t1=t;}}
      if(ok)return true;}return false;};
  // ---------- campos: rectangulos girados alrededor de las granjas y en lo llano entre pueblos ----------
  const campos=[],granjas=G.edificios.filter(e=>e.pueblo<0);
  const solapa=(c)=>campos.some(o=>Math.hypot(o.x-c.x,o.z-c.z)<(Math.hypot(o.a,o.b)+Math.hypot(c.a,c.b))*.5+6);
  const prueba=(x,z,ang)=>{const a=lerp(70,170,R()),b=lerp(50,120,R()),c={x,z,a,b,ang,tipo:[TRIGO,TRIGO,RASTROJO,ARADO,HUERTA,TRIGO,RASTROJO][R()*7|0]};
    const r=Math.hypot(a,b)/2;if(solapa(c))return null;const[pend,lo]=llano(x,z,r*.8);if(pend>r*.16||lo<3.5)return null;
    // las esquinas y el centro, fuera de carreteras, rio, pueblos y casas
    const ca=Math.cos(ang),sa=Math.sin(ang);for(const[u,v]of[[0,0],[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]]){const px=x+(u*a/2)*ca-(v*b/2)*sa,pz=z+(u*a/2)*sa+(v*b/2)*ca;if(!libre(px,pz,4))return null;}
    if(G.edificios.some(e=>{const dx=e.x-x,dz=e.z-z,u=dx*ca+dz*sa,v=-dx*sa+dz*ca;return Math.abs(u)<a/2+12&&Math.abs(v)<b/2+12;}))return null;
    // y ninguna carretera ni calle lo cruza por en medio (con solo 9 puntos se colaban las que pasaban entre ellos)
    if(cruzaVia(x,z,ca,sa,a/2+10,b/2+10))return null;
    campos.push(c);return c;};
  for(const e of granjas){const n=1+(R()*3|0);for(let k=0;k<n*3&&k<9;k++){const d=lerp(70,150,R()),t=R()*6.28,ang=(e.r||0)*Math.PI/2+(R()<.5?0:Math.PI/2)+(R()-.5)*.2;prueba(e.x+Math.cos(t)*d,e.z+Math.sin(t)*d,ang);}}
  for(let t=0;t<((ocho?5000:dos?500:1600))&&campos.length<((ocho?300:dos?30:110));t++){const x=(R()-.5)*S*.86,z=(R()-.5)*S*.86;if(alto(x,z)<5)continue;
    // los campos se agrupan en manchas de cultivo, no salen sueltos en mitad del bosque
    const m=Math.sin(x*.0021+1.7)*Math.cos(z*.0017-.6)+Math.sin((x+z)*.0011);if(m<.15)continue;
    const c=prueba(x,z,(R()<.6?Math.round(R()*4)*Math.PI/2:R()*3.14)+(R()-.5)*.12);if(c&&R()<.5){// un vecino pegado, como en una parcelacion
      const ca=Math.cos(c.ang),sa=Math.sin(c.ang),s=R()<.5?1:-1;prueba(c.x+ca*(c.a+8)*s,c.z+sa*(c.a+8)*s,c.ang);}}
  // dentro de un campo: tipo y orientacion de los surcos
  const dentro=(c,x,z,m=0)=>{const dx=x-c.x,dz=z-c.z,ca=Math.cos(c.ang),sa=Math.sin(c.ang),u=dx*ca+dz*sa,v=-dx*sa+dz*ca;return Math.abs(u)<c.a/2+m&&Math.abs(v)<c.b/2+m;};
  const rejilla=new Map(),KC=128;for(const c of campos){const r=Math.hypot(c.a,c.b)/2;for(let x=c.x-r;x<=c.x+r+KC;x+=KC)for(let z=c.z-r;z<=c.z+r+KC;z+=KC){const k=Math.floor(x/KC)*4096+Math.floor(z/KC);if(!rejilla.has(k))rejilla.set(k,[]);rejilla.get(k).push(c);}}
  const campoEn=(x,z,m=0)=>{const L=rejilla.get(Math.floor(x/KC)*4096+Math.floor(z/KC));if(L)for(const c of L)if(dentro(c,x,z,m))return c;return null;};

  // ---------- piezas ----------
  const vallas=[],postes=[],balas=[],coches=[],ruinas=[],arbustos=[],silos=[],depositos=[],carteles=[];
  // vallas: rodean la mitad de los campos con un hueco de entrada
  for(const c of campos){if(R()>.55)continue;const ca=Math.cos(c.ang),sa=Math.sin(c.ang),lados=[[1,0],[0,1],[-1,0],[0,-1]],hueco=R()*4|0;
    lados.forEach(([u,v],i)=>{if(R()<.15)return;const L=(u?c.b:c.a)+6,cx=u*(c.a/2+3),cz=v*(c.b/2+3),dir=u?[0,1]:[1,0];
      for(let s=-L/2;s<L/2-.1;s+=3){if(i===hueco&&Math.abs(s)<5)continue;if(R()<.04)continue;const lx=cx+dir[0]*s,lz=cz+dir[1]*s,x=c.x+lx*ca-lz*sa,z=c.z+lx*sa+lz*ca;
        const wx=dir[0]*ca-dir[1]*sa,wz=dir[0]*sa+dir[1]*ca;vallas.push([x,alto(x,z),z,Math.atan2(-wz,wx),R()<.06]);}});}
  // tendido electrico junto a las carreteras principales
  for(const c of G.carreteras){if(c.P.length<4)continue;const lado=R()<.5?1:-1;let acc=0,ant=null;
    for(let i=1;i<c.P.length;i++){const[x0,z0]=c.P[i-1],[x1,z1]=c.P[i],l=Math.hypot(x1-x0,z1-z0);if(!l)continue;const nx=-(z1-z0)/l,nz=(x1-x0)/l;
      for(let s=(48-acc)%48;s<l;s+=48){const x=x0+(x1-x0)*s/l+nx*11*lado,z=z0+(z1-z0)*s/l+nz*11*lado,y=alto(x,z);
        const ok=y>1.2&&!casaCerca(x,z,9)&&aVia(x,z,'rio')>rioAncho+4;
        if(ok){const p=[x,y,z,Math.atan2(nx,nz),ant];postes.push(p);ant=p;}else ant=null;}
      acc=(acc+l)%48;}}
  // balas de paja en los rastrojos y en algun trigal; pilas de pacas junto a las granjas
  for(const c of campos){if(c.tipo!==RASTROJO&&!(c.tipo===TRIGO&&R()<.2))continue;const n=Math.round(c.a*c.b/900*(.6+R()*.6)),ca=Math.cos(c.ang),sa=Math.sin(c.ang);
    for(let k=0;k<n;k++){const u=(R()-.5)*(c.a-10),v=(R()-.5)*(c.b-10),x=c.x+u*ca-v*sa,z=c.z+u*sa+v*ca;balas.push([x,alto(x,z),z,R()*6.28,0]);}}
  for(const e of granjas)if(R()<.5){const t=R()*6.28,x=e.x+Math.cos(t)*14,z=e.z+Math.sin(t)*14;if(!enPueblo(x,z)&&!casaCerca(x,z,9)&&aVia(x,z)>7)balas.push([x,alto(x,z),z,R()*6.28,1]);}
  // coches abandonados en el arcen, alguno volcado
  for(let k=0;k<((ocho?110:dos?14:45));k++){const c=G.carreteras[R()*G.carreteras.length|0];if(!c||c.P.length<3)continue;const i=R()*(c.P.length-1)|0,[x0,z0]=c.P[i],[x1,z1]=c.P[i+1],l=Math.hypot(x1-x0,z1-z0)||1,t=R(),s=R()<.5?1:-1;
    const x=lerp(x0,x1,t)+(-(z1-z0)/l)*6.2*s,z=lerp(z0,z1,t)+((x1-x0)/l)*6.2*s,y=alto(x,z);if(y<1.5||enPueblo(x,z,.9)||casaCerca(x,z,8))continue;
    coches.push([x,y,z,Math.atan2(x1-x0,z1-z0)+(R()-.5)*.7+(R()<.5?0:Math.PI),R()*5|0,R()<.12]);}
  // la mayoria de los coches del arcen se pueden conducir (como en otros battle royale, a mitad de camino): solo quedan de adorno
  // los volcados y casi la mitad. Se decide por sitio, sin gastar tiradas, para que salga igual en los dos ordenadores
  const azar=(x,z,k=0)=>{const v=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-Math.floor(v);},TV=['sedan','pickup','todo','furgo','sedan','pickup'];
  if(G.vehiculos)for(let i=coches.length;i--;){const[x,,z,a,,volc]=coches[i];if(volc||azar(x,z)<.45)continue;G.vehiculos.push({t:TV[azar(x,z,1)*TV.length|0],x,z,yaw:a});coches.splice(i,1);}
  // muros de piedra en ruinas: restos de casas (tres o cuatro paños) o tapias sueltas
  for(let t=0,n=0;t<4000&&n<((ocho?70:dos?9:28));t++){const x=(R()-.5)*S*.85,z=(R()-.5)*S*.85;if(!libre(x,z,10)||campoEn(x,z,8))continue;const[p]=llano(x,z,7);if(p>2)continue;
    const ang=R()*3.14,ca=Math.cos(ang),sa=Math.sin(ang),w=lerp(6,10,R()),d=lerp(5,8,R()),y=alto(x,z),L=[];
    for(const[u,v,lw,eje]of[[0,-d/2,w,0],[0,d/2,w,0],[-w/2,0,d,1],[w/2,0,d,1]]){if(R()<.3)continue;
      // cada paño en trozos de distinta altura, con huecos
      for(let s=-lw/2;s<lw/2-.5;s+=lerp(1.1,2.2,R())){if(R()<.18)continue;const q=Math.min(lw/2-s,lerp(.9,2,R())),h=lerp(.6,2.6,R())*(R()<.2?.4:1),lu=eje?u:u+s+q/2,lv=eje?v+s+q/2:v;
        L.push([x+lu*ca-lv*sa,y,z+lu*sa+lv*ca,eje?.55:q,h,eje?q:.55,ang]);}}
    if(L.length){ruinas.push(L);n++;}}
  // arbustos: en las lindes de los campos, al borde de las carreteras y en manchas por el monte
  for(const c of campos){const ca=Math.cos(c.ang),sa=Math.sin(c.ang);for(let k=0;k<(c.a+c.b)/9;k++){const p=R()*2*(c.a+c.b),u=p<c.a?p-c.a/2:p<c.a+c.b?c.a/2:p<2*c.a+c.b?c.a*1.5+c.b-p:-c.a/2,v=p<c.a?-c.b/2:p<c.a+c.b?p-c.a-c.b/2:p<2*c.a+c.b?c.b/2:2*c.a+1.5*c.b-p;
    const lu=u+Math.sign(u||1)*5,lv=v+Math.sign(v||1)*5,x=c.x+lu*ca-lv*sa,z=c.z+lu*sa+lv*ca;if(aVia(x,z)>7)arbustos.push([x,alto(x,z),z,lerp(.6,1.25,R()),R()]);}}
  for(let t=0;t<((ocho?5000:dos?600:1800));t++){const x=(R()-.5)*S*.9,z=(R()-.5)*S*.9,y=alto(x,z);if(y<3||enPueblo(x,z,1.05)||campoEn(x,z,3)||aVia(x,z)<7||aVia(x,z,'rio')<rioAncho*.6)continue;
    const n=1+(R()*4|0);for(let k=0;k<n;k++){const X=x+(R()-.5)*9,Z=z+(R()-.5)*9;arbustos.push([X,alto(X,Z),Z,lerp(.6,1.4,R()),R()]);}}
  // silos junto a las naves de las granjas
  for(const e of granjas){if(e.tipo!=='nave'||R()<.25)continue;const n=1+(R()<.5),t=R()*6.28;for(let k=0;k<n;k++){const x=e.x+Math.cos(t)*14+Math.cos(t+1.57)*k*7.5,z=e.z+Math.sin(t)*14+Math.sin(t+1.57)*k*7.5;
    if(aVia(x,z)<8||casaCerca(x,z,8.5))continue;silos.push([x,alto(x,z)-.2,z,lerp(13,17,R())]);}}
  // depositos de agua: uno en la linde de casi todos los pueblos, se ven desde lejos
  for(const p of G.pueblos){if(p.mil||R()<.25)continue;for(let k=0;k<12;k++){const t=R()*6.28,d=p.R*lerp(.95,1.2,R()),x=p.x+Math.cos(t)*d,z=p.z+Math.sin(t)*d,y=alto(x,z);if(y<2||aVia(x,z)<9||casaCerca(x,z,9))continue;depositos.push([x,y,z,R()*6.28]);break;}}
  // carteles con el nombre del pueblo en la carretera de entrada
  for(const p of G.pueblos)for(const c of G.carreteras){let mejor=null,bd=1e9;for(const q of c.P){const d=Math.abs(Math.hypot(q[0]-p.x,q[1]-p.z)-(p.R+30));if(d<bd){bd=d;mejor=q;}}
    if(mejor&&bd<14){const dx=mejor[0]-p.x,dz=mejor[1]-p.z,l=Math.hypot(dx,dz)||1,x=mejor[0]+(-dz/l)*6,z=mejor[1]+(dx/l)*6;if(!casaCerca(x,z,4))carteles.push([x,alto(x,z),z,Math.atan2(dx,dz),p.n]);}}


  // ---------- segunda tanda (otra semilla, para no mover lo de arriba) ----------
  const Q=rng(G.seed+9101),mil=[],costa=[],pueblo=[],via=[];
  // base militar al estilo de Verdansk: barreras de gaviones, sacos terreros, contenedores apilados,
  // depositos de combustible, helipuerto y camiones aparcados en el anillo entre los hangares y el muro
  for(const p of G.pueblos){if(!p.mil||!p.muro)continue;const s=p.muro,dentro=86+12,fuera=s-7;
    const libreBase=(x,z,r)=>!casaCerca(x,z,r+7)&&Math.abs(x-p.x)<s-4-r&&Math.abs(z-p.z)<s-4-r&&
      // fuera de las puertas del muro (en el centro de cada lado y a un 40 % del borde)
      ![0,-.6*s].some(o=>Math.abs(x-p.x-o)<9&&Math.abs(Math.abs(z-p.z)-s)<16||Math.abs(z-p.z-o)<9&&Math.abs(Math.abs(x-p.x)-s)<16);
    const enAnillo=()=>{for(let t=0;t<40;t++){const l=Q()*4|0,u=(Q()*2-1)*(fuera-4),v=lerp(dentro,fuera,Q()),x=p.x+(l<2?u:(l===2?v:-v)),z=p.z+(l<2?(l?v:-v):u);if(libreBase(x,z,4))return[x,z,l<2?0:Math.PI/2];}return null;};
    for(let k=0;k<16;k++){const q=enAnillo();if(!q)continue;const[x,z,a]=q,n=4+(Q()*6|0);for(let i=0;i<n;i++){const ox=Math.cos(a)*(i-n/2)*1.12,oz=-Math.sin(a)*(i-n/2)*1.12;if(libreBase(x+ox,z+oz,.6))mil.push(['hesco',x+ox,alto(x+ox,z+oz),z+oz,a,Q()<.25?2:1]);}}
    for(let k=0;k<12;k++){const q=enAnillo();if(!q)continue;const[x,z,a]=q;mil.push(['sacos',x,alto(x,z),z,a+(Q()<.5?0:Math.PI/2),Q()<.5?1:0]);}
    // filas de contenedores uno al lado de otro, a lo ancho (antes se separaban 2,6 m a lo largo y se metian unos en otros)
    for(let k=0;k<10;k++){const q=enAnillo();if(!q)continue;const[x,z,a]=q,n=1+(Q()*3|0);for(let i=0;i<n;i++){const ox=Math.sin(a)*i*2.6,oz=Math.cos(a)*i*2.6;if(!libreBase(x+ox,z+oz,3))continue;const alto2=Q()<.4?2:1;for(let h=0;h<alto2;h++)mil.push(['contenedor',x+ox,alto(x,z)+h*2.6,z+oz,a,Q()*5|0]);}}
    for(let k=0;k<3;k++){const q=enAnillo();if(q)mil.push(['tanque',q[0],alto(q[0],q[1]),q[1],q[2]]);}
    for(let k=0;k<6;k++){const q=enAnillo();if(q)mil.push(['camion',q[0],alto(q[0],q[1]),q[1],q[2]+(Q()-.5)*.4]);}
    {const q=enAnillo();if(q)mil.push(['helipuerto',q[0],alto(q[0],q[1]),q[1],q[2]]);}
    // alambrada sobre el muro
    for(const[ax,x0,z0]of[['x',p.x-s,p.z-s],['x',p.x-s,p.z+s],['z',p.x-s,p.z-s],['z',p.x+s,p.z-s]])for(let t=2;t<s*2-2;t+=3){const x=ax==='x'?x0+t:x0,z=ax==='x'?z0:z0+t;if(Math.abs(t-s)<6||Math.abs(t-s*.4)<4)continue;mil.push(['alambre',x,p.y+3.2,z,ax==='x'?0:Math.PI/2]);}}
  // faros en los cabos, con su caseta, y embarcaderos de madera donde hay barcas
  const orilla=(x,z)=>{for(let q=0;q<12;q++){const a=q/12*6.283;if(alto(x+Math.cos(a)*26,z+Math.sin(a)*26)<-1)return a;}return null;};
  for(let t=0,n=0;t<4000&&n<((ocho?4:dos?1:2));t++){const a=Q()*6.283,r=half*lerp(.4,.97,Q()),x=Math.cos(a)*r,z=Math.sin(a)*r,y=alto(x,z);if(y<4||y>30)continue;const mar=orilla(x,z);if(mar==null)continue;
    if(costa.some(c=>c[0]==='faro'&&Math.hypot(c[1]-x,c[3]-z)<1500)||enPueblo(x,z)||casaCerca(x,z,14)||aVia(x,z)<10)continue;costa.push(['faro',x,y,z,mar]);n++;}
  for(const v of G.vehiculos||[]){if(v.t!=='lancha'||Math.abs(v.x)>half*.99)continue;// el punto de tierra mas cercano a la barca
    let best=null;for(let q=0;q<16;q++){const a=q/16*6.283;for(let d=6;d<60;d+=3){const x=v.x+Math.cos(a)*d,z=v.z+Math.sin(a)*d;if(alto(x,z)>.6){if(!best||d<best[2])best=[x,z,d,a];break;}}}
    if(!best||aVia(best[0],best[1],'rio')<rioAncho*.4&&false)continue;const[x,z,,a]=best;if(casaCerca(x,z,8))continue;
    // el embarcadero acaba antes de la barca (antes medía siempre 24 m y la barca podia quedar debajo, atascada en la madera)
    const largo=clamp(Math.floor((best[2]-5)/3.4),1,7);costa.push(['muelle',x,Math.max(alto(x,z),.4),z,a+Math.PI,largo]);}
  // casetas de playa de colores en la arena
  for(let t=0,n=0;t<6000&&n<((ocho?40:dos?5:16));t++){const a=Q()*6.283,r=half*lerp(.4,.97,Q()),x=Math.cos(a)*r,z=Math.sin(a)*r,y=alto(x,z);if(y<.9||y>2.6)continue;const mar=orilla(x,z);if(mar==null||casaCerca(x,z,8)||aVia(x,z)<8)continue;
    const k=1+(Q()*3|0);for(let i=0;i<k;i++){const ox=Math.cos(mar+1.57)*i*3.4,oz=Math.sin(mar+1.57)*i*3.4;costa.push(['caseta',x+ox,alto(x+ox,z+oz),z+oz,mar,Q()*5|0]);}n++;}
  // pueblos: setos entre las parcelas, contenedores de basura en las esquinas y buzones
  for(const p of G.pueblos){if(p.mil)continue;const paso=36,nb=Math.ceil(p.R/paso);
    for(let a=-nb;a<=nb;a++)for(let b=-nb;b<=nb;b++){const cx=p.x+a*paso,cz=p.z+b*paso;if(Math.hypot(a*paso,b*paso)>p.R)continue;
      if(!G.edificios.some(e=>e.pueblo>=0&&Math.abs(e.x-cx)<3&&Math.abs(e.z-cz)<9))continue;
      if(Q()<.7)for(const sx of[-1,1]){if(Q()<.3)continue;const x=cx+sx*12.2,tipo=Q()<.6?'seto':'tapia';for(let t=-11;t<11;t+=2)pueblo.push([tipo,x,alto(x,cz+t),cz+t+1,Math.PI/2]);}
      if(Q()<.35){const x=cx+(Q()<.5?-1:1)*14.6,z=cz+(Q()<.5?-1:1)*14.6;pueblo.push(['basura',x,alto(x,z),z,Q()*6.28,Q()*3|0]);}}}
  // carreteras: quitamiedos donde el terraplen cae y un hito cada 500 m
  // (a trozos de 6 m y con la altura del suelo de ahora: la de c.Y es de antes de allanar los pueblos y dejaba el quitamiedos en el aire)
  for(const c of G.carreteras){let acc=0;
    for(let i=1;i<c.P.length;i++){const[x0,z0]=c.P[i-1],[x1,z1]=c.P[i],l=Math.hypot(x1-x0,z1-z0);if(!l)continue;const nx=-(z1-z0)/l,nz=(x1-x0)/l,nt=Math.ceil(l/6),lt=l/nt;
      for(let k=0;k<nt;k++){const t=(k+.5)/nt,cx=x0+(x1-x0)*t,cz=z0+(z1-z0)*t,yy=alto(cx,cz);
        for(const sd of[-1,1]){const xm=cx+nx*4.3*sd,zm=cz+nz*4.3*sd,caida=yy-alto(cx+nx*9*sd,cz+nz*9*sd),ym=alto(xm,zm);
          if(caida>1.6&&yy>1.2&&Math.abs(ym-yy)<.6&&!enPueblo(xm,zm,1.3))via.push(['quita',xm,ym+.07,zm,Math.atan2(-(z1-z0),x1-x0),lt]);}}
      const a0=acc;acc+=l;if(Math.floor(a0/500)!==Math.floor(acc/500)){const x=x1+nx*5,z=z1+nz*5;if(!enPueblo(x,z,1.05))via.push(['hito',x,alto(x,z),z,Math.atan2(nx,nz)]);}}}
  // ---------- tercera tanda: que los pueblos parezcan ciudades (otra semilla) ----------
  // En los cruces, semaforos en el centro y stop en las afueras, pasos de cebra (se pintan con las calles) y bocas de riego.
  // En las calles de los lados, coches aparcados junto a la acera y arboles en alcorques; en las de las fachadas,
  // paradas de autobus, quioscos, cabinas, papeleras y buzones. Los solares vacios son una plaza con fuente
  // (el mas cercano al centro), un parque o un aparcamiento.
  // coches de adorno: solo uno de cada tres o cuatro, para que no se confundan con los que se conducen (se decide por sitio, sin gastar tiradas)
  const pocos=(x,z,f)=>{const v=Math.sin(x*12.9898+z*78.233)*43758.5453;return v-Math.floor(v)<f;};
  const Z=rng(G.seed+9201),ciudad=[],cruces=[];
  for(const p of G.pueblos){if(p.mil)continue;const paso=36,nb=Math.ceil(p.R/paso),Rc=p.R+12,dentroP=(x,z,m=0)=>Math.hypot(x-p.x,z-p.z)<Rc-m,s1=()=>Z()<.5?1:-1;
    for(let a=-nb;a<=nb+1;a++)for(let b=-nb;b<=nb+1;b++){const X=p.x+(a-.5)*paso,Y=p.z+(b-.5)*paso;if(!dentroP(X,Y,10))continue;cruces.push([X,Y]);
      if(Math.hypot(X-p.x,Y-p.z)<p.R*.55){const u=s1();for(const k of[1,-1]){const x=X+u*k*4.9,z=Y+k*4.9;ciudad.push(['semaforo',x,alto(x,z),z,u*k,k]);}}
      else if(Z()<.75){const u=s1(),v=s1(),x=X+u*4.75,z=Y+v*4.75;ciudad.push(['stop',x,alto(x,z),z,v>0?0:Math.PI]);}
      if(Z()<.45){const x=X+s1()*4.55,z=Y+s1()*6.8;ciudad.push(['hidrante',x,alto(x,z),z]);}}
    // calles de los lados (a lo largo de z): no tienen puertas ni caminos de entrada
    for(let a=-nb;a<=nb+1;a++){const X=p.x+(a-.5)*paso;for(let b=-nb;b<=nb;b++){const z0=p.z+(b-.5)*paso;for(const s of[-1,1]){
      for(const t of[10.5,16.5,22.5])if(Z()<.33){const x=X+s*2.5,z=z0+t,q=['aparcado',x,alto(x,z),z,(s>0?0:Math.PI)+(Z()-.5)*.05,Z()*8|0];if(dentroP(x,z,12)&&pocos(x,z,.3))ciudad.push(q);}
      for(const t of[11.5,18,24.5])if(Z()<.5){const x=X+s*4.45,z=z0+t;if(dentroP(x,z,12))ciudad.push(['arbolcalle',x,alto(x,z),z,.85+Z()*.4]);}}}}
    // aceras de las fachadas, lejos de las puertas y los caminos de entrada
    const fach=[];for(let a=-nb;a<=nb;a++)for(let b=-nb;b<=nb+1;b++){const Y=p.z+(b-.5)*paso;for(const sx of[-1,1])for(const sz of[-1,1]){const x=p.x+a*paso+sx*10.2,z=Y+sz*4.5;if(dentroP(x,z,14))fach.push([x,z,sz]);}}
    for(let i=fach.length;i-->1;){const j=Z()*(i+1)|0;[fach[i],fach[j]]=[fach[j],fach[i]];}
    for(const t of['marquesina','quiosco','cabina','marquesina','cabina','papelera','papelera','papelera','papelera','papelera','papelera','buzon','buzon','buzon','banco','banco']){const f=fach.pop();if(!f)break;const[x,z,sz]=f;ciudad.push([t,x,alto(x,z),z,sz>0?Math.PI:0]);}
    // solares vacios
    const sol=[];for(let a=-nb;a<=nb;a++)for(let b=-nb;b<=nb;b++){const cx=p.x+a*paso,cz=p.z+b*paso;if(Math.hypot(a*paso,b*paso)>p.R-8)continue;
      if(G.edificios.some(e=>Math.abs(e.x-cx)<17&&Math.abs(e.z-cz)<17)||aVia(cx,cz)<16||depositos.some(d=>Math.abs(d[0]-cx)<20&&Math.abs(d[2]-cz)<20))continue;sol.push([cx,cz,Math.hypot(a,b)]);}
    sol.sort((u,v)=>u[2]-v[2]);
    sol.forEach(([cx,cz],i)=>{const tipo=i===0?'plaza':Z()<.5?'parque':'aparcamiento',y=alto(cx,cz),pon=(t,x,z,...r)=>ciudad.push([t,x,alto(x,z),z,...r]);ciudad.push([tipo,cx,y,cz,0]);
      if(tipo==='plaza'){for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){pon('banco',cx+u*5.2,cz+v*5.2,Math.atan2(-u,-v));pon('arbolcalle',cx+(u+v)*9.5,cz+(v-u)*9.5,1.1+Z()*.3);}
        for(const[u,v]of[[1,1],[1,-1],[-1,1],[-1,-1]])pon('farola',cx+u*7,cz+v*7);}
      else if(tipo==='parque'){for(let k=0;k<9;k++){const u=(Z()-.5)*22,v=(Z()-.5)*22;if(Math.abs(u)<2.2||Math.abs(v)<2.2)continue;pon('arbolcalle',cx+u,cz+v,1+Z()*.6);}
        for(const[u,v,a]of[[3,6,-Math.PI/2],[-3,-6,Math.PI/2],[6,-3,Math.PI],[-6,3,0]])if(Z()<.8)pon('banco',cx+u,cz+v,a);pon('farola',cx+2,cz+2);pon('farola',cx-2,cz-2);pon('papelera',cx+2.4,cz-2.4,0);}
      else for(const s of[-1,1])for(let k=0;k<8;k++)if(Z()<.6){const x=cx-9.8+k*2.8,z=cz+s*6.3,a=(s>0?Math.PI:0)+(Z()-.5)*.08,c=Z()*8|0;if(pocos(x,z,.3))pon('aparcado',x,z,a,c);}});}
  // nada encima de donde aparecen los vehiculos
  // y en las ciudades, uno de cada tres aparcados tambien se conduce
  if(G.vehiculos)for(let i=ciudad.length;i--;){const q=ciudad[i];if(q[0]!=='aparcado'||azar(q[1],q[3],2)<.7)continue;G.vehiculos.push({t:q[5]%3===2?'furgo':azar(q[1],q[3],3)<.3?'pickup':'sedan',x:q[1],z:q[3],yaw:q[4]});ciudad.splice(i,1);}
  for(let i=ciudad.length;i--;){const q=ciudad[i],r=q[0]==='plaza'||q[0]==='parque'||q[0]==='aparcamiento'?16:5;if((G.vehiculos||[]).some(v=>Math.hypot(v.x-q[1],v.z-q[3])<r))ciudad.splice(i,1);}
  for(const q of costa)if(q[0]==='faro')for(let i=G.arboles.length;i--;)if(Math.hypot(G.arboles[i][0]-q[1],G.arboles[i][2]-q[3])<14)G.arboles.splice(i,1);
  // los arboles que caen dentro de un campo se quitan (en la granja no hay bosque)
  for(let i=G.arboles.length;i--;){const a=G.arboles[i];if(campoEn(a[0],a[2],2))G.arboles.splice(i,1);}
  // ---------- lugares que se ven de lejos y cobertura en campo abierto (otra semilla: no mueve lo de antes) ----------
  const V=rng(G.seed+9301),hitos=[],abierto=[],lugares=[];
  const TK=24,tg=new Map();for(const a of G.arboles){const k=Math.floor(a[0]/TK)*8192+Math.floor(a[2]/TK);if(!tg.has(k))tg.set(k,[]);tg.get(k).push(a);}
  const arbolCerca=(x,z,r)=>{const n=Math.ceil(r/TK);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++){const L=tg.get((Math.floor(x/TK)+a)*8192+Math.floor(z/TK)+b);if(L)for(const t of L)if(Math.hypot(t[0]-x,t[2]-z)<r)return true;}return false;};
  const quitaArboles=(x,z,r)=>{for(let i=G.arboles.length;i--;)if(Math.hypot(G.arboles[i][0]-x,G.arboles[i][2]-z)<r)G.arboles.splice(i,1);};
  const libreHito=(x,z,r)=>alto(x,z)>6&&!enPueblo(x,z,1.5)&&!campoEn(x,z,r)&&aVia(x,z)>r+20&&!casaCerca(x,z,r+40)&&!hitos.some(h=>Math.hypot(h[1]-x,h[3]-z)<r+260);
  const pend=(x,z,r)=>{let lo=1e9,hi=-1e9;for(let a=0;a<8;a++){const h=alto(x+Math.cos(a*.785)*r,z+Math.sin(a*.785)*r);lo=Math.min(lo,h);hi=Math.max(hi,h);}return hi-lo;};
  // allana un circulo del terreno a la altura y (con borde suave)
  const allana=(cx,cz,r0,r1,y)=>{const N1=G.N+1,i0=Math.max(0,Math.floor((cx-r1+half)/G.res)),i1=Math.min(G.N,Math.ceil((cx+r1+half)/G.res)),j0=Math.max(0,Math.floor((cz-r1+half)/G.res)),j1=Math.min(G.N,Math.ceil((cz+r1+half)/G.res));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=-half+i*G.res,z=-half+j*G.res,d=Math.hypot(x-cx,z-cz);if(d>r1)continue;const t=d<r0?1:1-(d-r0)/(r1-r0),k=j*N1+i;G.H[k]=lerp(G.H[k],y,t*t*(3-2*t));}};
  // candidatos: puntos altos del campo, de mas alto a mas bajo
  const cand=[];for(let i=0;i<5000;i++){const x=(V()-.5)*S*.82,z=(V()-.5)*S*.82,h=alto(x,z);if(h>12)cand.push([h,x,z]);}cand.sort((a,b)=>b[0]-a[0]);
  const NOMBRE_C=['Castillo de Peñaroja','Castillo del Moro','Atalaya Vieja'],NOMBRE_R=['Repetidor del Cerro','Antena Alta'];
  // repetidor en lo mas alto, con su luz roja
  for(const[h,x,z]of cand){if(!libreHito(x,z,12)||pend(x,z,8)>5)continue;allana(x,z,9,22,h);quitaArboles(x,z,14);hitos.push(['repetidor',x,h,z,V()*6.28]);lugares.push({n:NOMBRE_R[V()*2|0],x,z});break;}
  // castillo en ruinas en un cerro
  for(const[h,x,z]of cand){if(!libreHito(x,z,40)||pend(x,z,30)>16)continue;const y=alto(x,z)-1;allana(x,z,30,58,y);quitaArboles(x,z,40);hitos.push(['castillo',x,y,z,(V()*4|0)*Math.PI/2]);lugares.push({n:NOMBRE_C[V()*3|0],x,z});break;}
  // parques eolicos en las crestas: filas de molinos
  for(let n=0,c=0;c<cand.length&&n<((ocho?3:dos?1:1));c++){const[,x0,z0]=cand[c];if(!libreHito(x0,z0,14)||lugares.some(l=>Math.hypot(l.x-x0,l.z-z0)<1500))continue;
    const a=V()*Math.PI,dx=Math.cos(a),dz=Math.sin(a),fila=[];for(let k=-3;k<=3;k++){const x=x0+dx*k*120,z=z0+dz*k*120;if(alto(x,z)<10||enPueblo(x,z,1.5)||campoEn(x,z,8)||aVia(x,z)<14||casaCerca(x,z,30)||pend(x,z,5)>6)continue;fila.push([x,z]);}
    if(fila.length<3)continue;const giro=V()*6.28;for(const[x,z]of fila){quitaArboles(x,z,9);hitos.push(['molino',x,alto(x,z),z,giro]);}lugares.push({n:'Parque eólico',x:x0,z:z0});n++;}
  // cobertura en campo abierto: rocas, muretes de piedra seca y troncos caidos
  const KA=ocho?44:40;for(let z=-half+KA;z<half-KA;z+=KA)for(let x=-half+KA;x<half-KA;x+=KA){if(V()>.5)continue;const X=x+(V()-.5)*KA*.8,Z=z+(V()-.5)*KA*.8,y=alto(X,Z);
    if(y<3.2||enPueblo(X,Z,1.35)||campoEn(X,Z,6)||aVia(X,Z)<12||casaCerca(X,Z,18)||arbolCerca(X,Z,7)||hitos.some(h=>Math.hypot(h[1]-X,h[3]-Z)<60))continue;
    const q=V(),inc=pend(X,Z,4);
    if(q<.45||inc>2.5){const n=2+(V()*3|0);for(let i=0;i<n;i++){const u=X+(V()-.5)*5,w=Z+(V()-.5)*5;G.rocas.push([u,alto(u,w),w,lerp(1,2.4,V())*(i?.8:1)]);}}
    else if(q<.75)abierto.push(['murete',X,y,Z,V()*Math.PI,4+(V()*5|0)]);
    else abierto.push(['tronco',X,y,Z,V()*Math.PI,lerp(4.5,7.5,V())]);}
  parcelas(G,(x,z,r)=>libreHito(x,z,r)&&aVia(x,z,'rio')>rioAncho+r&&pend(x,z,r)<14,allana,quitaArboles);
  for(const p of G.destinos){
    const dentro=(x,z)=>Math.hypot(x-p.x,z-p.z)<p.R+4;
    for(const l of [G.rocas,abierto,coches,balas,arbustos])for(let i=l.length;i--;)if(dentro(l[i][0],l[i][2]))l.splice(i,1);
    for(let i=ruinas.length;i--;)if(ruinas[i].some(([x,,z])=>dentro(x,z)))ruinas.splice(i,1);
    lugares.push(p);
  }
  G.lugares=lugares;
  return G.paisaje={campos,campoEn,vallas,postes,balas,coches,ruinas,arbustos,silos,depositos,carteles,mil,costa,pueblo,via,ciudad,cruces,hitos,abierto};
}

// choque de lo grande: coches, balas, muros, silos y depositos. Se llama en la pasada de cajas
export function chocaPaisaje(W,P){
  const caja=(x,y,z,w,h,d,ang)=>{// las cajas de choque no giran: un rectangulo girado se cubre con su caja alineada mas pequeña
    const ca=Math.abs(Math.cos(ang)),sa=Math.abs(Math.sin(ang)),bw=w*ca+d*sa,bd=w*sa+d*ca,k=Math.min(1,(w*d)/(bw*bd)+.25);W.B(x,y,z,bw*Math.sqrt(k),h,bd*Math.sqrt(k),'piedra',{nv:1});};
  // piezas rompibles (el tanque y la excavadora las tiran): sus cajas apuntan a la pieza y la pieza a sus cajas
  const rompe=(q,f)=>{const n=W.boxes.length;f();q.__cajas=W.boxes.slice(n);for(const b of q.__cajas)b.prop=q;};
  for(const q of P.coches){const[x,y,z,a,,v]=q;rompe(q,()=>caja(x,y-.1,z,1.8,v?1.4:1.45,4.2,a));}
  for(const q of P.balas){const[x,y,z,a,pila]=q;rompe(q,()=>pila?caja(x,y-.1,z,2.6,1.6,1.3,a):caja(x,y-.1,z,1.3,1.45,1.3,0));}
  for(const L of P.ruinas)for(const[x,y,z,w,h,d,a]of L)caja(x,y-.3,z,w,h+.3,d,a);
  for(const[x,y,z,h]of P.silos)W.B(x,y,z,4.6,h,4.6,'metal',{nv:1});
  for(const[x,y,z]of P.depositos)for(const a of[-1,1])for(const b of[-1,1])W.B(x+a*2.4,y,z+b*2.4,.45,12,.45,'metal',{nv:1});
  for(const q of P.mil){const[t,x,y,z,a,v]=q;if(t==='hesco'||t==='sacos'){rompe(q,()=>t==='hesco'?caja(x,y-.2,z,1.1,1.1*v+.2,1.1,a):caja(x,y-.1,z,v?4.2:2.6,1.05,.8,a));continue;}if(t==='hesco')caja(x,y-.2,z,1.1,1.1*v+.2,1.1,a);else if(t==='sacos')caja(x,y-.1,z,v?4.2:2.6,1.05,.8,a);else if(t==='contenedor')caja(x,y-.05,z,6,2.6,2.45,a);else if(t==='tanque')caja(x,y,z,8,3.2,3.2,a);else if(t==='camion')caja(x,y-.1,z,2.5,3.2,7.6,a);}
  for(const[t,x,y,z,a,largo]of P.costa){if(t==='faro'){W.B(x,y-1,z,4.2,20,4.2,'piedra',{nv:1});W.B(x+Math.cos(a+3.14)*5.5,y-.3,z+Math.sin(a+3.14)*5.5,5,3.3,5,'piedra',{nv:1});}
    else if(t==='muelle'){const dx=Math.cos(a),dz=Math.sin(a);for(let i=0;i<(largo||7);i++)W.B(x+dx*(i*3.4+1.7),y-.32+.1,z+dz*(i*3.4+1.7),3,.3,3,'madera',{nv:1});}
    else if(t==='caseta')caja(x,y,z,2.1,2.4,2.1,a);}
  // setos y tapias de los pueblos (antes se atravesaban): cada trozo va a lo largo de z
  for(const q of P.pueblo){const[t,x,y,z,a]=q;rompe(q,()=>{if(t==='basura')caja(x,y,z,1.6,1.3,1,a);else if(t==='seto')W.B(x,y,z,.9,1.4,2.1,'madera',{nv:1});else if(t==='tapia')W.B(x,y-.2,z,.35,1.35,2.1,'piedra',{nv:1});});}
  // vallas de madera de los campos: tres postes de choque por tramo de 3 m (girar una caja larga la dejaria con huecos o la haria enorme)
  for(const q of P.vallas){const[x,y,z,a,caido]=q;if(caido)continue;q.valla=1;// los coches las rompen (brexcavadora.js)
    const dx=Math.cos(a),dz=-Math.sin(a);rompe(q,()=>{for(const k of[-1,0,1])W.B(x+dx*k,y-.2,z+dz*k,.45,1.35,.45,'madera',{nv:1});});}
  for(const q of P.ciudad||[]){const[t,x,y,z,a]=q;
    if(t!=='plaza'){rompe(q,()=>{
    if(t==='aparcado')caja(x,y-.1,z,1.8,1.45,4.3,a);
    else if(t==='arbolcalle'||t==='farola'||t==='semaforo')W.B(x,y,z,.3,4,.3,'metal',{nv:1});
    else if(t==='marquesina'){const ca=Math.cos(a),sa=Math.sin(a);caja(x-sa*.6,y,z-ca*.6,3.4,2.4,.15,a);}
    else if(t==='quiosco')caja(x,y,z,2.2,2.5,1.8,a);
    else if(t==='cabina')caja(x,y,z,1,2.3,1,a);});}
    else if(t==='plaza'){W.B(x,y-.3,z,5.6,.78,5.6,'piedra',{nv:1});W.B(x,y,z,.8,2.3,.8,'piedra',{nv:1});}}
  // cobertura del campo y lugares altos
  const G=W.gen;for(const q of P.abierto){const[t,x,y,z,a,n]=q,dx=Math.cos(a),dz=-Math.sin(a);rompe(q,()=>{
    if(t==='murete'){for(let i=0;i<n;i++){if((i*7+n)%5===3)continue;const o=(i-(n-1)/2)*1.5,u=x+dx*o,w=z+dz*o;caja(u,G.alto(u,w)-.3,w,1.5,1.35,.75,a);}}
    else caja(x,y-.1,z,n,.95,.95,a);});}
  for(const[t,x,y,z,a]of P.hitos){
    if(t==='molino')W.B(x,y-.5,z,3,62,3,'metal',{nv:1});
    else if(t==='repetidor'){W.B(x,y-.3,z,4.6,4,4.6,'metal',{nv:1});W.B(x,y,z,2.2,48,2.2,'metal',{nv:1});W.B(x+6,y-.2,z+1,4.2,3,3.4,'piedra',{nv:1});}
    else if(t==='castillo'){const C=castillo(a);for(const[u,w,bw,bh,bd,y0]of C)W.B(x+u,y-.5+(y0?y0+.5:0),z+w,bw,bh+(y0?0:.5),bd,'piedra',{nv:1});
      for(const[u,w,yy,t2]of C.sitios)W.botinSitios?.push({x:x+u,y:y+yy,z:z+w,e:-1,tier:t2});}}
}

// ---------- dibujo ----------
// Lote: junta cajas y cilindros girados en una sola malla por material, con uv en metros
// castillo en ruinas: muralla de 40 m con cuatro torres, puerta y torre del homenaje. Bloques [x,z,ancho,alto,fondo,y0] ya girados
// (y0: altura a la que empieza el bloque, para dinteles y suelos). Las torres y el homenaje son huecos, con puerta hacia el patio,
// y el homenaje tiene escalera a una planta alta. out.sitios: puntos de botin [x,z,y] (y sobre el suelo del castillo)
function castillo(a){const out=[],r=rng(Math.round(a*100)+77),giro=(u,w)=>{const c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));return[u*c-w*s,u*s+w*c];};
  const rot=Math.abs(Math.round(Math.sin(a)))===1,pon=(u,w,bw,bh,bd,y0=0)=>{const[x,z]=giro(u,w);out.push([x,z,rot?bd:bw,bh,rot?bw:bd,y0]);};
  out.sitios=[];const sitio=(u,w,y=0,t=2)=>{const[x,z]=giro(u,w);out.sitios.push([x,z,y,t]);};
  // muro hueco de una pieza cuadrada: lado L, grosor e, alto h, con puerta (1.6 x 2.6) en la cara que mira al patio
  const hueca=(u,w,L,h,e,pu,pw)=>{const m=L/2,pa=1.6,ph=2.6;
    const cara=(eje,sg)=>{// eje 'u': cara de fondo e en w=w+sg*(m-e/2); 'w': en u=u+sg*(m-e/2)
      const puerta=eje==='u'?Math.sign(pw)===sg:Math.sign(pu)===sg,lado=eje==='u'?L:L-2*e;
      const put=(o,l,hh,y0=0)=>eje==='u'?pon(u+o,w+sg*(m-e/2),l,hh,e,y0):pon(u+sg*(m-e/2),w+o,e,hh,l,y0);
      if(!puerta)return put(0,lado,h);const t=(lado-pa)/2;put(-(pa+t)/2,t,h);put((pa+t)/2,t,h);put(0,pa,h-ph,ph);};
    cara('u',1);cara('u',-1);cara('w',1);cara('w',-1);};
  for(const[u,w]of[[-20,-20],[20,-20],[-20,20],[20,20]]){const roto=r()<.25,h=roto?7:12+r()*2;hueca(u,w,6.5,h,.9,-Math.sign(u),-Math.sign(w));sitio(u,w,0,2);
    if(!roto)pon(u,w,4.7,.3,4.7,h-3.2);}// torres huecas con almena-suelo arriba (alguna derruida)
  for(let s=0;s<4;s++)for(let k=0;k<8;k++){const o=-14+k*4,ruina=r(),h=ruina<.18?0:ruina<.4?2+r()*2:6.5;if(!h)continue;if(s===0&&(k===3||k===4))continue;// puerta al sur
    if(s===0)pon(o,-20,4,h,1.6);else if(s===1)pon(o,20,4,h,1.6);else if(s===2)pon(-20,o,1.6,h,4);else pon(20,o,1.6,h,4);}
  // homenaje: hueco de 10 x 10 con puerta al patio, escalera pegada al muro y planta alta a 5 m que cubre la mitad del fondo
  hueca(5,6,10,15,1,0,-1);pon(5,8.6,8,.35,3.2,5);
  for(let k=0;k<11;k++)pon(1.2+k*.7,3.6,.7,.45*(k+1),1.2);// escalones subiendo hacia +u pegados al lado de la puerta
  sitio(3,4,0,2);sitio(7,5,0,3);sitio(5,8.6,5.35,3);
  pon(-6,-4,7,2.2,1.2);pon(-9,8,1.2,1.6,6);sitio(-6,-1,0,1);sitio(-12,10,0,1);// restos en el patio
  return out;}
const M4=new THREE.Matrix4(),N3=new THREE.Matrix3(),V3=new THREE.Vector3(),S3=new THREE.Vector3(),Q=new THREE.Quaternion();
class Lote{
  constructor(){this.m=new Map();}
  // con this.q puesto, apunta en q.__r los trozos de vertices que dibuja (para poder quitar la pieza al romperla)
  arr(k){if(!this.m.has(k))this.m.set(k,{p:[],n:[],u:[],c:[]});return this.m.get(k);}
  geo(base,mat,x,y,z,sx,sy,sz,rot,col,tile=2){const a=this.arr(mat),desde=a.p.length/3;this.geo0(a,base,x,y,z,sx,sy,sz,rot,col,tile);
    const q=this.q;if(!q)return;const r=q.__r??=[],u=r[r.length-1],hasta=a.p.length/3;if(u&&u.a===a&&u.hasta===desde)u.hasta=hasta;else r.push({a,desde,hasta});}
  geo0(a,base,x,y,z,sx,sy,sz,rot,col,tile){const P=base.attributes.position.array,N=base.attributes.normal.array,e=M4.compose(V3.set(x,y,z),Q.setFromEuler(rot),S3.set(sx,sy,sz)).elements,m=N3.getNormalMatrix(M4).elements,t=1/tile;
    for(let i=0;i<P.length;i+=3){const px=P[i],py=P[i+1],pz=P[i+2],nx=N[i],ny=N[i+1],nz=N[i+2],lx=px*sx*t,ly=py*sy*t,lz=pz*sz*t,ax=Math.abs(nx),ay=Math.abs(ny);
      if(ay>.6)a.u.push(lx,lz);else if(ax>.6)a.u.push(lz,ly);else a.u.push(lx,ly);
      a.p.push(e[0]*px+e[4]*py+e[8]*pz+e[12],e[1]*px+e[5]*py+e[9]*pz+e[13],e[2]*px+e[6]*py+e[10]*pz+e[14]);
      const qx=m[0]*nx+m[3]*ny+m[6]*nz,qy=m[1]*nx+m[4]*ny+m[7]*nz,qz=m[2]*nx+m[5]*ny+m[8]*nz,l=Math.hypot(qx,qy,qz)||1;a.n.push(qx/l,qy/l,qz/l);a.c.push(col[0],col[1],col[2]);}}
  caja(mat,x,y,z,w,h,d,yaw,col,o={}){this.geo(CAJA,mat,x,y+h/2,z,w,h,d,E.set(o.rx||0,yaw,o.rz||0,'YXZ'),col,o.tile);}
  cil(mat,x,y,z,r,h,yaw,col,o={}){this.geo(o.lados===6?CIL6:o.lados===8?CIL8:CIL,mat,x,y,z,r,h,r,E.set(o.rx||0,yaw,o.rz||0,'YXZ'),col,o.tile);}
  mallas(mats,sombra=true){const out=[];for(const[k,a]of this.m){if(!a.p.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(a.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(a.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(a.c,3));g.computeBoundingSphere();
    a.g=g;a.p=a.n=a.u=a.c=null;const m=new THREE.Mesh(g,mats(k));m.castShadow=sombra;m.receiveShadow=true;m.matrixAutoUpdate=false;out.push(m);}this.m.clear();return out;}
}
const CAJA=new THREE.BoxGeometry(1,1,1).toNonIndexed(),CIL=new THREE.CylinderGeometry(1,1,1,12).toNonIndexed(),CIL6=new THREE.CylinderGeometry(1,1,1,6).toNonIndexed(),CIL8=new THREE.CylinderGeometry(1,1,1,8).toNonIndexed(),E=new THREE.Euler();
const rgb=(c,k=1)=>{const q=new THREE.Color(c);return[q.r*k,q.g*k,q.b*k];};
const PINTURA=['#7d2f22','#3f5a6e','#cfc8b8','#4b5a3a','#8a6a2e'].map(c=>rgb(c));

// coche de adorno con forma de turismo de verdad: carroceria, capo y maletero, habitaculo con lunas inclinadas,
// montantes, paragolpes, faros, matriculas, retrovisores y ruedas con tapacubos. viejo: oxidado y sin cristales; furgo: furgoneta
function cocheDeco(L,x,y,z,a,col,o){const r=o.r,ox=Math.sin(a),oz=Math.cos(a),v=o.volcado,Y=v?1.5:0,gris=[.16,.16,.17],cromo=[.62,.63,.65],luna=o.viejo?[.05,.055,.06]:[.12,.16,.2];
  const put=(lx,ly,lz,w,h,d,mat,c,rx=0)=>{const yy=v?Y-ly-h:ly;L.caja(mat,x+ox*lz+oz*lx,y+yy,z+oz*lz-ox*lx,w,h,d,a,c,{rx:v?-rx:rx});};
  put(0,.24,0,1.76,.5,4.28,'pintura',col);// carroceria baja
  if(o.furgo){put(0,.74,-.45,1.72,1.05,3.3,'pintura',col);put(0,.95,1.22,1.62,.62,.06,'liso',luna,-.25);lados(s=>{put(s*.865,1.05,-.2,.02,.42,1.6,'liso',luna);});put(0,1.79,-.45,1.5,.05,3,'pintura',col.map(c=>c*.9));}
  else{put(0,.74,1.42,1.7,.06,1.42,'pintura',col,.05);put(0,.74,-1.72,1.7,.06,.82,'pintura',col,-.03);// capo y maletero
    put(0,.8,-.24,1.6,.06,2.2,'pintura',col);put(0,.86,.72,1.5,.62,.05,'liso',luna,-.95);put(0,.86,-1.18,1.5,.52,.05,'liso',luna,.85);// lunas delantera y trasera
    lados(s=>{put(s*.79,.86,-.22,.03,.44,1.75,'liso',luna);put(s*.79,.86,-.22,.05,.44,.07,'pintura',col);});// ventanillas y montante central
    put(0,1.31,-.25,1.48,.06,1.5,'pintura',col);}// techo
  put(0,.22,2.17,1.8,.26,.14,'pintura',gris);put(0,.22,-2.17,1.8,.26,.14,'pintura',gris);put(0,.48,2.15,.8,.18,.04,'liso',[.05,.05,.05]);// paragolpes y rejilla
  lados(s=>{put(s*.62,.52,2.15,.32,.13,.05,'liso',o.viejo?[.35,.33,.3]:[.95,.93,.82]);put(s*.66,.55,-2.15,.3,.12,.05,'liso',[.6,.06,.05]);put(s*.92,.9,.55,.1,.08,.18,'pintura',gris);// faros, pilotos, retrovisores
    for(const t of[-1.38,1.38]){L.cil('liso',x+ox*t+oz*s*.8,y+(v?1.17:.33),z+oz*t-ox*s*.8,.33,.24,a,[.05,.05,.05],{rz:Math.PI/2});L.cil('metal',x+ox*t+oz*s*.92,y+(v?1.17:.33),z+oz*t-ox*s*.92,.2,.02,a,o.viejo?[.3,.22,.15]:cromo,{rz:Math.PI/2});}});
  put(0,.34,2.25,.5,.11,.02,'liso',[.92,.92,.9]);put(0,.34,-2.25,.5,.11,.02,'liso',[.92,.92,.9]);// matriculas
  // Molduras, juntas y rejilla. El desgaste se deriva de la posición, sin consumir la semilla del paisaje.
  for(const s of [-1,1]){
    put(s*.89,.41,0,.03,.067,1.91,'liso',gris);
    put(s*.887,.49,-.23,.019,.25,.023,'liso',gris);
    for(const z0 of [-.89,.01])put(s*.902,.67,z0,.04,.038,.19,'metal',o.viejo?gris:cromo);
    if(o.viejo){
      const oxido=[.27,.125,.057];
      for(let j=0;j<4;j++){
        const f=Math.abs(Math.sin(x*3+z+j*13+s));
        put(s*.894,.27+.05*f,-.84+j*.49,.02,.08+.14*f,.14+.29*f,'liso',oxido);
      }
    }
  }
  for(const y0 of [.52,.59])put(0,y0,2.18,.74,.018,.018,'metal',o.viejo?gris:cromo);
  if(v){
    put(0,.18,0,1.36,.08,3.73,'liso',gris);
    for(const z0 of [-1.38,1.38])put(0,.14,z0,1.63,.085,.18,'metal',[.21,.19,.15]);
    put(.44,.12,-.22,.13,.08,3.93,'metal',[.35,.27,.19]);
  }
  if(o.viejo){for(let i=0;i<3;i++)put((r()-.5)*1.2,o.furgo?1.83:1.35,(r()-.5)*1.4,.3+r()*.5,.012,.3+r()*.5,'liso',[.36,.18,.08]);put((r()-.5)*.8,.78,1.4,.5,.012,.5,'liso',[.4,.2,.09]);}}
const lados=f=>{f(1);f(-1);};
let ARBK=null;const arbustoK=t=>{if(!NAT.listo)return null;ARBK??=ARBUSTOS.map(n=>{const g=NAT.m[n][0].g.toNonIndexed();g.computeBoundingBox();g.userData.bb=g.boundingBox;return g;});return ARBK[Math.floor(t*ARBK.length)%ARBK.length];};
function pieza(L,tipo,q,r){
  const[x,y,z]=q;
  if(tipo==='valla'){// a: giro que pone el eje x de la pieza a lo largo de la valla
    const a=q[3],caido=q[4],dx=Math.cos(a),dz=-Math.sin(a),col=rgb('#8a7458',.8+r()*.3);
    L.caja('madera',x-dx*1.5,y-.2,z-dz*1.5,.13,1.45,.13,a,col);// poste
    if(!caido)for(const h of[.45,.95])L.caja('madera',x,y+h,z,3.05,.09,.05,a,col);
    else L.caja('madera',x-dz*.5,y+.04,z+dx*.5,3,.09,.05,a,col);return;}
  if(tipo==='bala'){const a=q[3];if(q[4]){// pila de pacas rectangulares
      for(let i=0;i<5;i++){const fila=i<3?0:1,o=fila?(i-3.5)*1.25:(i-1)*1.25,col=rgb('#cdb06a',.85+r()*.25);L.caja('liso',x+Math.cos(a)*o,y+fila*.55,z-Math.sin(a)*o,1.2,.55,.6,a,col);}return;}
    L.cil('liso',x,y+.72,z,.75,1.3,a,rgb('#c9a95c',.82+r()*.25),{rz:Math.PI/2});
    for(const s of[-1,1])L.cil('liso',x+Math.cos(a)*.655*s,y+.72,z-Math.sin(a)*.655*s,.6,.02,a,rgb('#a8873f'),{rz:Math.PI/2});return;}
  if(tipo==='coche'){const pin=PINTURA[q[4]],k=.55+r()*.35;cocheDeco(L,x,y,z,q[3],pin.map(c=>c*k),{viejo:1,volcado:q[5],r});return;}
  if(tipo==='ruina'){const[,,,w,h,d,a]=q;const col=rgb('#9a9286',.8+r()*.3);L.caja('piedra',x,y-.3,z,w,h+.3,d,a,col,{tile:2.5});
    if(h>1.2&&r()<.4)L.caja('piedra',x,y+h,z,w*.6,.2,d,a,col.map(c=>c*.9),{tile:2.5});return;}
  if(tipo==='arbusto'){const s=q[3],t=q[4],col=rgb(t<.3?'#4e6a2e':t<.7?'#5d7a34':'#6f7f3a',.8+r()*.3);
    // arbusto de Kenney (Nature Kit, CC0) si esta cargado; si no, dos bolas como antes
    const kb=arbustoK(t);if(kb){const bb=kb.userData.bb,k=s*1.6/Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z);L.geo(kb,'liso',x,y-.1-bb.min.y*k,z,k,k*(.9+r()*.3),k,E.set(0,t*6.28,0),col);return;}
    for(let i=0;i<2;i++){const b=i*2.6+t*6,d=s*.4;L.geo(BOLA,'liso',x+Math.cos(b)*d,y+s*.45,z+Math.sin(b)*d,s*(.8+r()*.4),s*(.6+r()*.3),s*(.8+r()*.4),E.set(0,b,0),col.map(c=>c*(.85+i*.1)));}
    return;}
  if(tipo==='silo'){const h=q[3],col=rgb('#b9bdc0',.85+r()*.2);L.cil('metal',x,y+h/2,z,2.3,h,0,col,{tile:1.2});L.geo(CUPULA,'metal',x,y+h,z,2.35,1.4,2.35,E.set(0,0,0),col.map(c=>c*.95));
    for(let i=1;i<h/2.2;i++)L.cil('metal',x,y+i*2.2,z,2.34,.08,0,col.map(c=>c*.8));
    L.caja('metal',x+2.35,y,z,.06,h,.5,0,[.3,.3,.3]);for(let i=0;i<h/.5;i++)L.caja('metal',x+2.42,y+i*.5+.25,z,.05,.04,.5,0,[.3,.3,.3]);return;}
  if(tipo==='deposito'){const a=q[3],metal=rgb('#7d868c'),tanque=rgb('#9ea7a3');
    for(const u of[-1,1])for(const v of[-1,1]){L.caja('metal',x+u*2.4,y,z+v*2.4,.32,12.4,.32,0,metal);}
    for(const h of[4,8])for(const[u,v,w,d]of[[0,-2.4,4.8,.12],[0,2.4,4.8,.12],[-2.4,0,.12,4.8],[2.4,0,.12,4.8]])L.caja('metal',x+u,y+h,z+v,w,.12,d,0,metal);
    L.cil('metal',x,y+14.2,z,3.6,4.2,a,tanque,{tile:1.5});L.geo(CUPULA,'metal',x,y+16.3,z,3.7,1.3,3.7,E.set(0,0,0),tanque.map(c=>c*.9));L.cil('metal',x,y+12.2,z,3.9,.25,0,metal);
    for(let i=0;i<32;i++)L.caja('metal',x+3.95,y+i*.5,z,.05,.04,.5,0,metal);L.caja('metal',x+3.95,y,z+.27,.05,16,.05,0,metal);L.caja('metal',x+3.95,y,z-.27,.05,16,.05,0,metal);return;}
  // ---- base militar ----
  if(tipo==='hesco'){const[,,,a,n]=q,c=rgb('#a39370',.85+r()*.2);for(let h=0;h<n;h++){L.caja('liso',x,y+h*1.1-.2,z,1.08,1.12,1.08,a,c);L.caja('metal',x,y+h*1.1+.85,z,1.12,.05,1.12,a,[.45,.46,.44]);}return;}
  if(tipo==='sacos'){const[,,,a,largo]=q,n=largo?6:4,ca=Math.cos(a),sa=Math.sin(a);for(let f=0;f<3;f++)for(let i=0;i<n-(f%2);i++){const o=(i-(n-1-(f%2))/2)*.7,c=rgb('#9d8c62',.8+r()*.3);L.geo(BOLA,'liso',x+ca*o,y+.17+f*.33,z-sa*o,.38,.17,.27,E.set(0,a+(r()-.5)*.2,0),c);}return;}
  if(tipo==='contenedor'){const[,,,a,k]=q,c=rgb(['#8a3524','#2f5d7a','#5d6b3a','#b58a2a','#6a6d70'][k],.8+r()*.25),dx=Math.cos(a),dz=-Math.sin(a);
    L.caja('metal',x,y,z,6,2.6,2.45,a,c,{tile:.6});for(let i=-2;i<=2;i++)L.caja('metal',x+dx*i*1.3,y+.1,z+dz*i*1.3,.08,2.4,2.5,a,c.map(v=>v*.85));L.caja('metal',x-dx*3.02,y+.15,z-dz*3.02,.06,2.3,2.3,a,c.map(v=>v*.7));return;}
  if(tipo==='tanque'){const a=q[3],c=rgb('#c9ccc8'),dx=Math.cos(a),dz=-Math.sin(a);L.cil('metal',x,y+1.8,z,1.55,7.6,a,c,{rz:Math.PI/2,tile:1.2});for(const s of[-1,1])L.geo(CUPULA,'metal',x+dx*3.8*s,y+1.8,z+dz*3.8*s,1.55,.6,1.55,E.set(0,a,-s*Math.PI/2,'YXZ'),c);
    for(const s of[-2.6,0,2.6])L.caja('metal',x+dx*s,y,z+dz*s,.3,1,2.6,a,[.35,.35,.33]);L.caja('liso',x,y+1.8,z,7.65,.35,3.14,a,[.7,.15,.1]);return;}
  // camion militar: cabina con morro, cristales, parachoques, rejilla, faros, retrovisores, depositos, chasis,
  // caja con lona sobre arcos, guardabarros y ruedas dobles con buje
  if(tipo==='camion'){const a=q[3],c=rgb('#4d5636',.85+r()*.2),os=c.map(v=>v*.78),lona=rgb('#5c6342',.9),ng=[.06,.06,.06],cr=[.1,.13,.15],ac=[.45,.46,.44],
      ox=Math.sin(a),oz=Math.cos(a),P=(lx,lz)=>[x+ox*lz+oz*lx,z+oz*lz-ox*lx],put=(lx,ly,lz,w,h,d,m,col,o)=>{const[X,Z]=P(lx,lz);L.caja(m,X,y+ly,Z,w,h,d,a,col,o);},
      rue=(lx,lz,r0=.52)=>{const[X,Z]=P(lx,lz);L.cil('liso',X,y+r0,Z,r0,.42,a,ng,{rz:Math.PI/2});const[X2,Z2]=P(lx+Math.sign(lx)*.2,lz);L.cil('metal',X2,y+r0,Z2,.24,.06,a,ac,{rz:Math.PI/2,lados:8});};
    // chasis y parachoques
    put(0,.62,0,1.5,.22,7.4,'metal',ng);put(0,.55,3.55,2.45,.28,.22,'liso',os);
    // morro (capo) y cabina
    put(0,.8,2.95,2.2,.85,1.1,'liso',c);put(0,1.62,2.92,2.1,.08,1.05,'liso',c.map(v=>v*.95),{rx:-.12});
    put(0,.8,1.6,2.35,1.15,1.6,'liso',c);put(0,1.95,1.6,2.3,1.05,1.6,'liso',c);put(0,3.02,1.6,2.35,.1,1.7,'liso',os);
    // cristales: parabrisas en dos hojas y ventanillas
    for(const s2 of[-1,1]){put(s2*.53,2.05,2.42,.95,.8,.04,'liso',cr,{rx:.08});put(s2*1.18,2.12,1.65,.04,.6,1.05,'liso',cr);
      // retrovisor, faro, intermitente, escalon, deposito y guardabarros
      put(s2*1.38,2.2,2.25,.06,.42,.06,'metal',ng);put(s2*1.42,2.3,2.25,.08,.34,.22,'metal',ng);
      put(s2*.85,1.0,3.52,.32,.24,.06,'liso',[.92,.9,.8]);put(s2*1.05,1.0,3.52,.1,.1,.06,'liso',[.9,.55,.15]);
      put(s2*1.18,.55,1.6,.4,.06,.5,'metal',ac);put(s2*1.0,.7,.25,.45,.5,1.1,'metal',[.35,.37,.34]);
      put(s2*1.1,1.12,2.3,.5,.08,1.25,'liso',os);put(s2*1.25,1.15,-1.4,.4,.08,3.2,'liso',os);
      put(s2*1.2,.75,-4.05,.3,.2,.06,'liso',[.6,.08,.06]);}
    // rejilla
    for(let k=0;k<6;k++)put(0,.72+k*.12,3.51,1.3,.05,.04,'metal',ng);
    // caja: suelo, laterales bajos, lona con arcos y portón
    put(0,.95,-1.6,2.45,.22,4.9,'liso',os);for(const s2 of[-1,1])put(s2*1.2,1.17,-1.6,.06,.55,4.9,'liso',c);
    put(0,1.6,-1.6,2.42,1.55,4.85,'liso',lona);put(0,3.12,-1.6,2.2,.12,4.85,'liso',lona.map(v=>v*1.06));
    for(let k=0;k<5;k++)put(0,1.6,.75-k*1.18,2.48,1.62,.07,'liso',lona.map(v=>v*.82));
    put(0,1.17,-4.07,2.45,.55,.06,'liso',c);put(0,1.9,-4.05,2.1,1.2,.04,'liso',lona.map(v=>v*.7));
    // Portón reforzado, cierres de lona, estribos y reflectores traseros.
    put(0,.73,-4.12,2.52,.15,.17,'metal',ng);
    for(const lado of [-1,1]){
      put(lado*.87,.77,-4.216,.34,.08,.04,'liso',[.85,.13,.04]);
      put(lado*.96,1.18,-4.124,.068,.53,.05,'metal',ac);
      put(lado*.42,1.15,-4.13,.22,.07,.07,'metal',ng);
      put(lado*1.2,1.83,1.27,.068,.05,.31,'metal',ac);
      for(let i=0;i<4;i++)put(lado*1.235,1.32,.19-i*1.18,.06,.48,.073,'metal',os);
    }
    for(const h of [1.32,1.55])put(0,h,-4.116,2.4,.05,.05,'liso',os);
    // ruedas: una delante y dos ejes detras
    for(const s2 of[-1,1]){rue(s2*1.02,2.3);rue(s2*1.02,-.9);rue(s2*1.02,-2.4);}
    return;}
  if(tipo==='helipuerto'){const a=q[3];L.caja('liso',x,y+.02,z,20,.1,20,a,[.42,.43,.42]);const ca=Math.cos(a),sa=Math.sin(a),k=(lx,lz,w,d)=>L.caja('liso',x+ca*lx+sa*lz,y+.07,z-sa*lx+ca*lz,w,.06,d,a,[.95,.8,.2]);
    for(let i=0;i<24;i++){const t=i/24*6.283;L.caja('liso',x+Math.cos(t)*8,y+.07,z+Math.sin(t)*8,1.8,.06,.4,-t+Math.PI/2,[.92,.92,.9]);}k(-2.2,0,.8,7);k(2.2,0,.8,7);k(0,0,3.6,.8);return;}
  if(tipo==='alambre'){const a=q[3];for(let i=0;i<3;i++)L.geo(ARO,'liso',x+Math.cos(a)*(i-1),y+.35,z-Math.sin(a)*(i-1),.38,.38,.38,E.set(0,a+Math.PI/2,0),[.32,.32,.3]);return;}
  // ---- costa ----
  if(tipo==='faro'){const a=q[3],b=rgb('#f2efe8'),rojo=rgb('#b8322a');for(let i=0;i<6;i++){const r0=lerp(2.1,1.5,i/6);L.cil('piedra',x,y+i*3+1.5,z,r0,3,0,i%2?rojo:b,{tile:2});}
    L.cil('metal',x,y+18.2,z,2.2,.3,0,[.25,.25,.25]);for(let i=0;i<16;i++){const t=i/16*6.283;L.caja('metal',x+Math.cos(t)*2.1,y+18.3,z+Math.sin(t)*2.1,.06,1,.06,0,[.2,.2,.2]);}
    L.cil('luz',x,y+19.6,z,1.1,2,0,[1.6,1.4,.8]);L.geo(CUPULA,'metal',x,y+20.6,z,1.3,1.1,1.3,E.set(0,0,0),rojo);
    const cx=x+Math.cos(a+3.14)*5.5,cz=z+Math.sin(a+3.14)*5.5;L.caja('piedra',cx,y-.3,cz,5,3.3,5,0,b);L.caja('liso',cx,y+3,cz,5.4,.3,5.4,0,rojo);return;}
  if(tipo==='muelle'){const a=q[3],dx=Math.cos(a),dz=Math.sin(a),yaw=Math.atan2(-dz,dx),col=rgb('#7a6248');
    const largo=q[4]||7;for(let i=0;i<largo;i++){const cx=x+dx*(i*3.4+1.7),cz=z+dz*(i*3.4+1.7);for(let k=0;k<9;k++)L.caja('madera',cx+dx*(k-4)*.38,y-.1,cz+dz*(k-4)*.38,.34,.08,3,yaw,col.map(v=>v*(.85+r()*.3)));
      for(const s of[-1,1])L.cil('madera',cx-dz*1.4*s,y-1.8,cz+dx*1.4*s,.13,3.6,0,col.map(v=>v*.7),{lados:6});}
    for(const s of[-1,1])for(let i=0;i<=largo;i++)L.cil('madera',x+dx*i*3.3-dz*1.55*s,y+.35,z+dz*i*3.3+dx*1.55*s,.07,.9,0,col,{lados:6});return;}
  if(tipo==='caseta'){const a=q[3],k=q[4],c=rgb(['#d9534a','#4a8fd9','#e8c33a','#57b56b','#f2f0e8'][k]),ca=Math.cos(a),sa=Math.sin(a);
    L.caja('madera',x,y,z,2,2.3,2,-a,c,{tile:1});L.caja('liso',x,y+2.3,z,2.3,.15,2.3,-a,[.92,.9,.86]);L.caja('liso',x+ca*1.01,y+.1,z+sa*1.01,.05,1.8,.8,-a,c.map(v=>v*.6));
    for(let i=0;i<5;i++)L.caja('madera',x+ca*1.6,y+.06+i*.001,z+sa*1.6,1.2,.06,2,-a,[.7,.6,.45]);return;}
  // ---- pueblos ----
  if(tipo==='seto'){const c=rgb('#476a2e',.8+r()*.25);L.geo(CAJA,'liso',x,y+.6,z,.9,1.2+r()*.25,2.2,E.set(0,q[3]-Math.PI/2+(r()-.5)*.08,0),c);L.geo(BOLA,'liso',x,y+1.15,z,.55,.35,1.1,E.set(0,q[3]-Math.PI/2,0),c.map(v=>v*1.1));return;}
  if(tipo==='tapia'){const c=rgb('#d8cfbf',.85+r()*.2);L.caja('piedra',x,y-.2,z,.3,1.25,2.02,q[3]-Math.PI/2,c,{tile:2});L.caja('piedra',x,y+1.05,z,.4,.1,2.04,q[3]-Math.PI/2,c.map(v=>v*.9));return;}
  if(tipo==='basura'){const a=q[3],c=rgb(['#2f6a3a','#3a4f6e','#5a5a5a'][q[4]]);L.caja('metal',x,y,z,1.5,1.15,.95,a,c);L.caja('metal',x,y+1.15,z,1.56,.1,1.02,a,c.map(v=>v*.7),{rx:.08});return;}
  // ---- ciudad ----
  if(tipo==='semaforo'){const[,,,u,v]=q,gris=[.2,.21,.22];L.cil('metal',x,y+2.7,z,.09,5.4,0,gris,{lados:6});
    // brazo sobre la calzada de los lados y caja colgada; otra caja en el poste mirando a la otra calle
    L.caja('metal',x-u*1.6,y+5.2,z,3.2,.12,.12,0,gris);const caja=(cx,cy,cz,yaw)=>{L.caja('metal',cx,cy,cz,.34,1,.3,yaw,[.12,.12,.12]);const fx=Math.sin(yaw)*.16,fz=Math.cos(yaw)*.16;
      [[1.4,.15,.12],[.35,.25,.05],[.06,.22,.08]].forEach((c,i)=>L.cil(i?'liso':'luz',cx+fx,cy+.8-i*.3,cz+fz,.1,.04,yaw,c,{rx:Math.PI/2}));};
    caja(x-u*3,y+4.15,z,v>0?Math.PI:0);caja(x,y+2.4,z+v*.05,u>0?-Math.PI/2:Math.PI/2);return;}
  if(tipo==='stop'){const a=q[3],fx=Math.sin(a)*.05,fz=Math.cos(a)*.05;L.cil('metal',x,y+1.15,z,.04,2.3,0,[.5,.5,.5],{lados:6});
    L.cil('liso',x+fx,y+2.25,z+fz,.4,.03,a,[.95,.95,.95],{rx:Math.PI/2,lados:8});L.cil('liso',x+fx*1.5,y+2.25,z+fz*1.5,.36,.03,a,[.72,.07,.06],{rx:Math.PI/2,lados:8});
    L.caja('liso',x+fx*2.1,y+2.22,z+fz*2.1,.46,.07,.01,a,[.95,.95,.95]);return;}
  if(tipo==='hidrante'){const c=[.72,.12,.08];L.cil('metal',x,y+.32,z,.13,.64,0,c);L.cil('metal',x,y+.68,z,.16,.08,0,c);L.geo(CUPULA,'metal',x,y+.72,z,.12,.1,.12,E.set(0,0,0),c);
    L.cil('metal',x,y+.45,z,.06,.42,0,c.map(v=>v*.8),{rz:Math.PI/2});return;}
  if(tipo==='aparcado'){const k=q[4],pin=['#b8352b','#2d5f9a','#e8e4da','#2a2c30','#7a8288','#3f6b45','#c9a23a','#6b2f5a'][k];cocheDeco(L,x,y,z,q[3],rgb(pin,.9+r()*.15),{furgo:k%3===2,r});return;}
  if(tipo==='arbolcalle'){const s=q[3],h=2.3*s,v=rgb(['#3f6a2c','#4a6b26','#355f33','#56702c'][r()*4|0],.8+r()*.25);L.caja('liso',x,y-.2,z,1.3,.27,1.3,0,[.32,.26,.2]);L.caja('liso',x,y-.2,z,1.45,.29,.12,0,[.62,.6,.56]);
    // tronco que se abre en tres ramas y copa de muchos grumos en dos tonos (antes: cinco bolas verde lima)
    const tr=[.33,.26,.2],g0=r()*6.28;L.cil('liso',x,y+h*.42,z,.1*s,h*.84,0,tr,{lados:6});
    for(let i=0;i<3;i++){const b=g0+i*2.09+r()*.4,l=.75*s;L.cil('liso',x+Math.cos(b)*l*.28,y+h*.8+l*.41,z+Math.sin(b)*l*.28,.055*s,l,Math.PI-b,tr,{lados:6,rz:.6});}
    const cop=v.map((c,k)=>c*[.8,.78,.9][k]);
    for(let i=0;i<16;i++){const b=i*2.4+r()*.6,ar=i<4,d=ar?r()*.35*s:(.5+r()*.4)*s,hy=ar?(.95+r()*.3)*s:(.2+r()*.8)*s,e=(ar?.55:.36+r()*.16)*s,osc=i%3===0?.68:1;
      L.geo(BOLA,'liso',x+Math.cos(b)*d,y+h+hy,z+Math.sin(b)*d,e,e*.85,e,E.set(r()*3,b,r()),cop.map(c=>c*osc*(.88+r()*.2)));}return;}
  if(tipo==='farola'){const g=[.18,.19,.2];L.cil('metal',x,y+2,z,.07,4,0,g,{lados:6});L.cil('metal',x,y+.25,z,.14,.5,0,g,{lados:6});L.cil('luz',x,y+4.15,z,.2,.35,0,[1.5,1.25,.8],{lados:6});L.cil('metal',x,y+4.38,z,.28,.1,0,g,{lados:6});return;}
  if(tipo==='banco'){const a=q[3],ca=Math.cos(a),sa=Math.sin(a),put=(lx,ly,lz,w,h,d,m,c)=>L.caja(m,x+ca*lx+sa*lz,y+ly,z-sa*lx+ca*lz,w,h,d,a,c),m=rgb('#8a6a48',.9+r()*.2);
    for(const u of[-.75,.75]){put(u,0,0,.08,.45,.5,'metal',[.2,.2,.2]);put(u,.45,-.22,.08,.5,.06,'metal',[.2,.2,.2]);}
    for(const k of[-.15,0,.15])put(0,.45,k,1.8,.05,.12,'madera',m);for(const h of[.62,.8])put(0,h,-.24,1.8,.1,.04,'madera',m);return;}
  if(tipo==='papelera'){L.cil('metal',x,y+.6,z,.05,1.2,0,[.3,.3,.3],{lados:6});L.cil('metal',x,y+.75,z+.18,.2,.55,0,[.22,.42,.26]);return;}
  if(tipo==='buzon'){const a=q[3];L.cil('metal',x,y+.45,z,.05,.9,0,[.3,.3,.3],{lados:6});L.caja('metal',x,y+.85,z,.5,.55,.38,a,[.95,.75,.1]);L.geo(CUPULA,'metal',x,y+1.4,z,.25,.14,.19,E.set(0,a,0),[.95,.75,.1]);
    L.caja('liso',x+Math.sin(a)*.2,y+1.2,z+Math.cos(a)*.2,.3,.04,.01,a,[.15,.15,.15]);return;}
  if(tipo==='marquesina'){const a=q[3],ca=Math.cos(a),sa=Math.sin(a),put=(lx,ly,lz,w,h,d,m,c,o)=>L.caja(m,x+ca*lx+sa*lz,y+ly,z-sa*lx+ca*lz,w,h,d,a,c,o),g=[.25,.27,.3];
    for(const u of[-1.6,1.6])for(const v of[-.6,.6])put(u,0,v,.08,2.45,.08,'metal',g);put(0,2.45,0,3.6,.1,1.6,'metal',[.75,.77,.8],{rx:-.05});
    put(0,.3,-.6,3.2,2,.03,'liso',[.55,.68,.72]);put(1.62,.3,0,.03,2,1.1,'liso',[.55,.68,.72]);put(0,.45,-.35,2.6,.06,.4,'madera',[.55,.42,.3]);
    put(-1.75,1.9,.7,.04,.04,.04,'metal',g);L.cil('metal',x+ca*-2.2+sa*.6,y+1.3,z-sa*-2.2+ca*.6,.04,2.6,0,g,{lados:6});
    L.cil('liso',x+ca*-2.2+sa*.6,y+2.55,z-sa*-2.2+ca*.6,.28,.04,a,[.15,.35,.7],{rx:Math.PI/2});L.cil('liso',x+ca*-2.2+sa*.62,y+2.55,z-sa*-2.2+ca*.62,.2,.04,a,[.95,.95,.95],{rx:Math.PI/2});return;}
  if(tipo==='quiosco'){const a=q[3],ca=Math.cos(a),sa=Math.sin(a),put=(lx,ly,lz,w,h,d,m,c,o)=>L.caja(m,x+ca*lx+sa*lz,y+ly,z-sa*lx+ca*lz,w,h,d,a,c,o),v=rgb('#2f5a3c');
    put(0,0,0,2.2,2.3,1.8,'metal',v);put(0,2.3,.2,2.6,.14,2.4,'metal',v.map(c=>c*.8));put(0,1.05,.95,2,.06,.3,'madera',[.6,.48,.34]);
    put(0,1.12,.92,1.8,.9,.02,'liso',[.92,.86,.62]);put(0,2.44,0,2.3,.36,.05,'liso',[.92,.25,.18]);return;}
  if(tipo==='cabina'){const a=q[3],ca=Math.cos(a),sa=Math.sin(a),put=(lx,ly,lz,w,h,d,m,c)=>L.caja(m,x+ca*lx+sa*lz,y+ly,z-sa*lx+ca*lz,w,h,d,a,c),c=[.75,.12,.1];
    for(const u of[-.45,.45])for(const v of[-.45,.45])put(u,0,v,.1,2.3,.1,'metal',c);put(0,2.3,0,1.05,.18,1.05,'metal',c);put(0,2.12,.5,.8,.14,.02,'liso',[.95,.95,.95]);
    for(const[u,v,w,d]of[[0,-.45,.8,.02],[-.45,0,.02,.8],[.45,0,.02,.8]])put(u,.1,v,w,1.95,d,'liso',[.35,.42,.45]);put(0,1.2,-.4,.3,.5,.12,'metal',[.15,.15,.15]);return;}
  if(tipo==='plaza'){L.caja('liso',x,y-.3,z,27,.38,27,0,[.5,.47,.42],{tile:1});for(let i=-12;i<=12;i+=3)for(const s of[0,1])L.caja('liso',x+(s?i:0),y+.081,z+(s?0:i),s?.06:27,.005,s?27:.06,0,[.4,.37,.33]);
    const pi=rgb('#c9c0ae');L.cil('piedra',x,y+.1,z,2.8,.75,0,pi,{tile:1.5});L.cil('liso',x,y+.4,z,2.55,.04,0,[.22,.42,.52]);L.cil('piedra',x,y+1.1,z,.35,1.9,0,pi);
    L.cil('piedra',x,y+2.05,z,1.1,.22,0,pi);L.cil('liso',x,y+2.17,z,.95,.03,0,[.3,.52,.62]);L.cil('piedra',x,y+2.5,z,.14,.7,0,pi);L.geo(BOLA,'piedra',x,y+2.95,z,.22,.22,.22,E.set(0,0,0),pi);return;}
  if(tipo==='parque'){const c=[.7,.62,.48];L.caja('liso',x,y-.3,z,26,.36,2.4,0,c);L.caja('liso',x,y-.3,z,2.4,.36,26,0,c);
    for(const[u,v]of[[-8,-8],[8,8]]){L.caja('madera',x+u-1.3,y,z+v,.12,2.2,.12,0,[.5,.4,.3]);L.caja('madera',x+u+1.3,y,z+v,.12,2.2,.12,0,[.5,.4,.3]);L.caja('metal',x+u,y+2.2,z+v,2.8,.1,.1,0,[.4,.4,.4]);
      for(const s of[-.6,.6]){L.caja('metal',x+u+s,y+.7,z+v,.02,1.5,.02,0,[.4,.4,.4]);L.caja('madera',x+u+s,y+.6,z+v,.5,.05,.25,0,[.75,.3,.2]);}}return;}
  if(tipo==='aparcamiento'){L.caja('asfalto',x,y-.3,z,27,.37,27,0,[.42,.43,.45],{tile:4});for(const s of[-1,1])for(let k=0;k<=8;k++)L.caja('liso',x-11.2+k*2.8,y+.071,z+s*6.3,.12,.01,5,0,[.92,.92,.88]);
    L.caja('liso',x,y+.071,z,1.4,.01,1.4,0,[.2,.35,.7]);return;}
  // ---- carreteras ----
  if(tipo==='quita'){const[,,,a,l]=q,c=[.72,.74,.76],dx=Math.cos(a),dz=-Math.sin(a);L.caja('metal',x,y+.45,z,l+.1,.32,.06,a,c);for(let t=-l/2;t<l/2;t+=4)L.caja('metal',x+dx*t,y-.3,z+dz*t,.1,1,.1,a,[.5,.5,.5]);return;}
  if(tipo==='hito'){L.caja('liso',x,y,z,.22,1,.14,q[3],[.95,.95,.92]);L.caja('liso',x,y+.82,z,.23,.16,.15,q[3],[.75,.12,.1]);return;}
  if(tipo==='murete'){const a=q[3],n=q[4],dx=Math.cos(a),dz=-Math.sin(a);for(let i=0;i<n;i++){if((i*7+n)%5===3)continue;const o=(i-(n-1)/2)*1.5,u=x+dx*o,w=z+dz*o,h=.85+r()*.4,col=rgb('#7f786d',.8+r()*.3);
      L.caja('liso',u,y-.35,w,1.52,h+.35,.72+r()*.1,a+(r()-.5)*.06,col);if(r()<.6)L.caja('liso',u+(r()-.5)*.6,y+h-.05,w+(r()-.5)*.2,.5+r()*.4,.22,.5,a+r(),rgb('#a39a8b',.85+r()*.2),{tile:1});}
    if(r()<.5){const o=((n+1)/2)*1.5,u=x+dx*o,w=z+dz*o;L.caja('piedra',u,y-.2,w,.9,.4,.7,a+.5,rgb('#8c8274'));}return;}
  if(tipo==='tronco'){const a=q[3],n=q[4],col=rgb('#6a5440',.8+r()*.3);L.cil('madera',x,y+.4,z,.45,n,a,col,{rz:Math.PI/2,lados:8});
    for(const s of[-1,1])L.cil('madera',x+Math.cos(a)*n/2*s,y+.4,z-Math.sin(a)*n/2*s,.42,.04,a,rgb('#b39a72'),{rz:Math.PI/2,lados:8});
    const dx=Math.cos(a),dz=-Math.sin(a);L.cil('madera',x+dx*n*.2-dz*.5,y+.55,z+dz*n*.2+dx*.5,.12,1.4,a+1.1,col,{rz:Math.PI/2.6,lados:6});return;}
  if(tipo==='castillo'){const a=q[3],piedra=()=>rgb('#d8d2c6',.85+r()*.25);
    for(const[u,w,bw,bh,bd,y0]of castillo(a)){L.caja('piedra',x+u,y-.6+(y0?y0+.6:0),z+w,bw,bh+(y0?0:.6),bd,0,piedra(),{tile:3});
      if((y0||0)+bh>=6&&bh>=2&&(bw<2||bd<2)){const largo=Math.max(bw,bd),ex=bw>bd;for(let k=0;k<2;k++){const o=(k-.5)*largo*.5;L.caja('piedra',x+u+(ex?o:0),y+(y0||0)+bh,z+w+(ex?0:o),ex?.9:bw,.9,ex?bd:.9,0,piedra(),{tile:1});}}
      else if(bh>=10)for(let k=0;k<4;k++){const ang=k*Math.PI/2,o=bw*.38;L.caja('piedra',x+u+Math.cos(ang)*o,y+bh,z+w+Math.sin(ang)*o,1.1,1,1.1,0,piedra(),{tile:1});}}
    for(let k=0;k<14;k++){const u=(r()-.5)*44,w=(r()-.5)*44,s=.4+r()*.9;L.caja('piedra',x+u,y-.2,z+w,s*1.4,s,s,r()*3,piedra(),{tile:1});}return;}
  if(tipo==='molino'){const a=q[3],b=rgb('#e9e8e4');for(let i=0;i<5;i++)L.cil('metal',x,y+i*12+6,z,lerp(1.7,1.05,i/5),12.2,0,b,{tile:6});
    L.caja('metal',x-Math.sin(a)*.8,y+60.3,z-Math.cos(a)*.8,2.4,2.6,6.4,a,b);L.cil('metal',x,y,z,2.6,.6,0,rgb('#a8a49a'));return;}
  if(tipo==='repetidor'){const a=q[3],rojo=rgb('#b8322a'),bl=rgb('#e8e4dc'),gris=rgb('#7d7f80');
    for(let i=0;i<8;i++){const w=lerp(2.2,.55,i/8),w2=lerp(2.2,.55,(i+1)/8),c=i%2?rojo:bl,h=6;for(const[u,v]of[[1,1],[1,-1],[-1,1],[-1,-1]])L.caja('metal',x+u*(w+w2)/2,y+i*h,z+v*(w+w2)/2,.16,h,.16,0,c);
      for(const[u,v,rot]of[[0,1,0],[0,-1,0],[1,0,Math.PI/2],[-1,0,Math.PI/2]]){L.caja('metal',x+u*w2,y+i*h+h-.1,z+v*w2,w2*2,.12,.12,rot,c);L.caja('metal',x+u*(w+w2)/2,y+i*h+h/2,z+v*(w+w2)/2,Math.hypot(w+w2,h)*.98,.08,.08,rot,c,{rz:Math.atan2(h,w+w2)*(u+v>0?1:-1)});}}
    L.cil('metal',x,y+48,z,.12,5,0,gris);for(const k of[0,1,2])L.cil('metal',x+Math.cos(k*2.1)*.6,y+40-k*5,z+Math.sin(k*2.1)*.6,.55,.25,0,gris,{rx:Math.PI/2});
    L.caja('piedra',x+6,y-.2,z+1,4.2,3,3.4,0,rgb('#b9b1a2'));L.caja('metal',x+6,y+2.8,z+1,4.6,.25,3.8,0,gris);L.caja('metal',x+4,y-.3,z-2.5,.2,.2,.2,0,gris);
    for(let k=0;k<12;k++){const ang=k/12*6.28,rr=9;L.caja('metal',x+Math.cos(ang)*rr,y-.2,z+Math.sin(ang)*rr,.08,2,.08,0,gris);}return;}
  if(tipo==='cartel'){const a=q[3],ca=Math.cos(a),sa=Math.sin(a);for(const s of[-1,1])L.caja('metal',x+ca*s*.9,y,z-sa*s*.9,.08,2.2,.08,a,[.4,.4,.4]);L.caja('liso',x,y+1.6,z,2.2,.7,.06,a,[.9,.9,.86]);L.caja('liso',x,y+1.57,z,2.3,.76,.04,a,[.1,.25,.55]);return;}
}
const ARO=new THREE.TorusGeometry(1,.06,4,10).toNonIndexed(),BOLA=new THREE.IcosahedronGeometry(1,0).toNonIndexed(),CUPULA=new THREE.SphereGeometry(1,12,6,0,Math.PI*2,0,Math.PI/2).toNonIndexed();

// el tendido: postes con cruceta y tres cables que cuelgan entre poste y poste
function tendido(L,p,r){const[x,y,z,a,ant]=p,ca=Math.cos(a),sa=Math.sin(a),col=rgb('#5d4a38',.85+r()*.2);
  L.cil('madera',x,y+4.5,z,.14,9.2,0,col,{lados:6});L.caja('madera',x,y+8.25,z,.14,.14,2.4,a,col);
  for(const s of[-1,0,1])L.cil('liso',x+sa*s*1,y+8.45,z+ca*s*1,.06,.22,0,[.75,.78,.8]);
  if(!ant)return;const[X,Y,Z,A]=ant,cb=Math.cos(A),sb=Math.sin(A);
  for(const s of[-1,0,1]){const p0=[X+sb*s,Y+8.5,Z+cb*s],p1=[x+sa*s,y+8.5,z+ca*s],n=4;let q0=p0;
    for(let i=1;i<=n;i++){const t=i/n,c=[lerp(p0[0],p1[0],t),lerp(p0[1],p1[1],t)-Math.sin(t*Math.PI)*.9,lerp(p0[2],p1[2],t)];
      const dx=c[0]-q0[0],dy=c[1]-q0[1],dz=c[2]-q0[2],l=Math.hypot(dx,dy,dz);L.geo(CAJA,'liso',(c[0]+q0[0])/2,(c[1]+q0[1])/2,(c[2]+q0[2])/2,.035,.035,l,E.set(-Math.asin(dy/l),Math.atan2(dx,dz),0,'YXZ'),[.08,.08,.08]);q0=c;}}}

export function montaPaisaje(w){
  // trozos de 256 m: los que quedan fuera de la vista no se dibujan (con 512 m casi siempre tocaba alguno grande a tu lado)
  const G=w.gen,P=paisaje(G),T=256,trozos=new Map(),R=rng(G.seed+9002);
  const de=(x,z)=>{const k=Math.floor((x+G.half)/T)*64+Math.floor((z+G.half)/T);if(!trozos.has(k))trozos.set(k,{x:Math.floor((x+G.half)/T)*T+T/2-G.half,z:Math.floor((z+G.half)/T)*T+T/2-G.half,L:new Lote(),lejos:new Lote()});return trozos.get(k);};
  const marca=(L,q,f)=>{if(q.__cajas){q.__r=[];L.q=q;}f();L.q=null;};
  for(const q of P.vallas)marca(de(q[0],q[2]).L,q,()=>pieza(de(q[0],q[2]).L,'valla',q,R));
  for(const q of P.balas)marca(de(q[0],q[2]).L,q,()=>pieza(de(q[0],q[2]).L,'bala',q,R));
  for(const q of P.coches)marca(de(q[0],q[2]).L,q,()=>pieza(de(q[0],q[2]).L,'coche',q,R));
  for(const L of P.ruinas)for(const q of L)pieza(de(q[0],q[2]).L,'ruina',q,R);
  for(const q of P.arbustos)pieza(de(q[0],q[2]).L,'arbusto',q,R);
  for(const q of P.carteles)pieza(de(q[0],q[2]).L,'cartel',q,R);
  for(const p of P.postes)tendido(de(p[0],p[2]).L,p,R);
  // lo alto se ve desde lejos: va aparte y se enseña a mas distancia
  for(const q of P.silos)pieza(de(q[0],q[2]).lejos,'silo',q,R);
  for(const q of P.depositos)pieza(de(q[0],q[2]).lejos,'deposito',q,R);
  for(const g of[P.mil,P.pueblo,P.via,P.ciudad])for(const q of g)marca(de(q[1],q[3]).L,q,()=>pieza(de(q[1],q[3]).L,q[0],q.slice(1),R));
  for(const q of P.costa)pieza(q[0]==='faro'?de(q[1],q[3]).lejos:de(q[1],q[3]).L,q[0],q.slice(1),R);
  for(const q of P.abierto)marca(de(q[1],q[3]).L,q,()=>pieza(de(q[1],q[3]).L,q[0],q.slice(1),R));
  for(const q of P.hitos)pieza(de(q[1],q[3]).lejos,q[0],q.slice(1),R);
  const liso=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.88});liso.onBeforeCompile=s=>sombraPersonajes(s);
  // chapa galvanizada para silos, depositos y coches: el metal de los edificios sale casi negro a la luz del dia
  const ch=pbr('chapa'),metal=new THREE.MeshStandardMaterial({vertexColors:true,map:ch.map,normalMap:ch.normalMap,roughness:.62,metalness:.18});metal.onBeforeCompile=s=>sombraPersonajes(s);
  const luz=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  // pintura de coche: lisa y con algo de brillo (la chapa ondulada de los silos no vale para carrocerias)
  const pintura=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.35});pintura.onBeforeCompile=s=>sombraPersonajes(s);
  const mats=k=>k==='liso'?liso:k==='metal'?metal:k==='luz'?luz:k==='pintura'?pintura:w.mat(k);
  const lista=[];for(const t of trozos.values()){t.cerca=new THREE.Group();t.alto=new THREE.Group();for(const m of t.L.mallas(mats))t.cerca.add(m);for(const m of t.lejos.mallas(mats))t.alto.add(m);t.L=t.lejos=null;
    w.scene.add(t.cerca,t.alto);t.cerca.visible=t.alto.visible=false;lista.push(t);}
  // aspas de los molinos (giran) y luz roja del repetidor (parpadea)
  const vivos=[],AS=new Lote(),blanco=rgb('#ecebe7');for(let k=0;k<3;k++){const ang=k*Math.PI*2/3;AS.geo(CAJA,'liso',Math.sin(ang)*13.5,Math.cos(ang)*13.5,0,1.1,27,.35,E.set(0,0,-ang,'YXZ'),blanco);}
  AS.cil('liso',0,0,.6,.9,1.6,0,blanco,{rx:Math.PI/2});const rotor=AS.mallas(mats)[0].geometry;
  for(const[t,x,y,z,a]of P.hitos){if(t==='molino'){const g=new THREE.Group();g.position.set(x+Math.sin(a)*2.8,y+61.6,z+Math.cos(a)*2.8);g.rotation.y=a;const m=new THREE.Mesh(rotor,liso);m.castShadow=true;g.add(m);w.scene.add(g);vivos.push({m,x,z,v:.55+R()*.25,f:R()*6});}
    if(t==='repetidor'){const m=new THREE.Mesh(new THREE.SphereGeometry(.55,8,6),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.25,.2),toneMapped:false}));m.position.set(x,y+50.6,z);w.scene.add(m);vivos.push({luz:m,x,z});}}
  // segun la distancia al jugador: lo pequeño hasta 900 m, silos y depositos hasta 3 km
  return cam=>{const t=performance.now()/1000;for(const v of vivos){const d=Math.hypot(v.x-cam.x,v.z-cam.z);if(v.luz){v.luz.visible=d<4000&&t%1.6<.8;continue;}v.m.visible=d<3200;if(v.m.visible)v.m.rotation.z=-(t*v.v+v.f);}for(const t of lista){const d=Math.hypot(t.x-cam.x,t.z-cam.z)-358;/* 358: las mismas distancias que con los trozos de 512 m */t.cerca.visible=d<900;t.alto.visible=d<3000;}};
}

// ---------- campos en el terreno ----------
// color de cada campo en las muestras del terreno (asi se ven tambien desde el avion)
const COLOR={[TRIGO]:[.66,.55,.24],[ARADO]:[.36,.27,.18],[HUERTA]:[.22,.36,.13],[RASTROJO]:[.62,.56,.36]};
export function pintaCampos(G,C){const P=G.paisaje;if(!P)return;const NN=G.N+1;
  for(const c of P.campos){const r=Math.hypot(c.a,c.b)/2+G.res,i0=Math.max(0,Math.floor((c.x-r+G.half)/G.res)),i1=Math.min(G.N,Math.ceil((c.x+r+G.half)/G.res)),j0=Math.max(0,Math.floor((c.z-r+G.half)/G.res)),j1=Math.min(G.N,Math.ceil((c.z+r+G.half)/G.res));
    const ca=Math.cos(c.ang),sa=Math.sin(c.ang),col=COLOR[c.tipo];
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=-G.half+i*G.res-c.x,dz=-G.half+j*G.res-c.z,u=Math.abs(dx*ca+dz*sa)-c.a/2,v=Math.abs(-dx*sa+dz*ca)-c.b/2,borde=Math.max(u,v);if(borde>G.res*.5)continue;
      const k=ss(G.res*.5,-G.res*.5,borde)*.9,o=(j*NN+i)*3,var_=.9+.2*Math.sin(c.x*.13+c.z*.07);for(let q=0;q<3;q++)C[o+q]=lerp(C[o+q],col[q]*var_,k);}}}
// mascara de campos a 4 m (u 2 m en la isla pequeña) para que el terreno de cerca dibuje surcos y espigas
export function mascaraCampos(G){const P=G.paisaje,n=2048,M=new Uint8Array(n*n*2),px=G.S/n;
  for(const c of P.campos){const r=Math.hypot(c.a,c.b)/2,i0=Math.max(0,Math.floor((c.x-r+G.half)/px)),i1=Math.min(n-1,Math.ceil((c.x+r+G.half)/px)),j0=Math.max(0,Math.floor((c.z-r+G.half)/px)),j1=Math.min(n-1,Math.ceil((c.z+r+G.half)/px)),ca=Math.cos(c.ang),sa=Math.sin(c.ang);
    const ang=Math.round(((c.ang%Math.PI)+Math.PI)%Math.PI/Math.PI*255);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=-G.half+(i+.5)*px-c.x,dz=-G.half+(j+.5)*px-c.z;if(Math.abs(dx*ca+dz*sa)>c.a/2||Math.abs(-dx*sa+dz*ca)>c.b/2)continue;const o=(j*n+i)*2;M[o]=c.tipo*60;M[o+1]=ang;}}
  const t=new THREE.DataTexture(M,n,n,THREE.RGFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;}
// trozo de shader para el terreno de cerca (necesita vCsW, la posicion en el mundo)
export const SURCOS=`
  {vec2 q=(vCsW.xz+uCampoH)/uCampoS;vec2 m=texture2D(uCampos,q).rg;float tipo=floor(m.r*255./60.+.5);
   if(tipo>.5&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float an=m.g*3.14159,c=cos(an),s=sin(an);vec2 lw=vec2(c*vCsW.x+s*vCsW.z,-s*vCsW.x+c*vCsW.z);
     float lejos=1.-smoothstep(40.,140.,length(vViewPosition)),f=sin(lw.y*3.93)*.5+.5,g=texture2D(map,vCsW.xz*.37).r;
     vec3 col=tipo<1.5?mix(vec3(.62,.5,.2),vec3(.78,.66,.32),g):tipo<2.5?mix(vec3(.25,.18,.11),vec3(.42,.32,.21),f):tipo<3.5?mix(vec3(.3,.24,.15),vec3(.2,.38,.12),smoothstep(.35,.65,f)):mix(vec3(.55,.49,.3),vec3(.72,.66,.45),f*.6+g*.4);
     diffuseColor.rgb=mix(diffuseColor.rgb,col*(.9+.2*g),.85*lejos);}}`;
