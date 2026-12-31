// Dinosaurios del parque de la isla (destino 6 de brdestinos.js): el modelo, cómo andan y cómo se les mata.
// Hay dos clases: el tiranosaurio (grande, lento, mucha vida) y el raptor (pequeño, rápido, con plumas y garra en hoz).
// Miran hacia -z. Cada uno tiene dos cajas de choque (cuerpo y cabeza) que van con él para que los tiros les den.
// Quien dispara cuenta el daño y se lo manda al otro ordenador; los dos restan lo mismo y caen a la vez.
import {THREE as T,clamp} from './util.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';

// esc: tamaño del modelo; corre/anda en m/s; golpe: cada cuántos segundos muerde; alcance: a qué distancia muerde
export const CLASES={
  rex:{vida:450,dano:19,corre:6.5,anda:2,esc:1,golpe:1.4,alcance:3.4,nombre:'Tiranosaurio'},
  raptor:{vida:140,dano:11,corre:8.6,anda:2.6,esc:.56,golpe:.8,alcance:2.1,nombre:'Raptor'}
};
export const DINO={vida:450,dano:19,vista:55,enfado:8,lejos:130,corre:6.5,anda:2};

// Geometrías que comparten todos los dinosaurios. Llevan un degradado de color en los vértices
// (lomo oscuro, tripa clara) para que la piel no parezca de un solo color plano.
function sombrea(geo){const p=geo.attributes.position,c=[];geo.computeBoundingBox();const {min,max}=geo.boundingBox;
  for(let i=0;i<p.count;i++){const k=(p.getY(i)-min.y)/(max.y-min.y||1),v=1.12-k*.5;c.push(v,v,v);}
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo;}
// tronco: un cono cortado tumbado a lo largo de z, estrecho en -z
const tronco=sombrea(new T.CylinderGeometry(.55,1,1,12,2).rotateX(-Math.PI/2)),bola=sombrea(new T.SphereGeometry(1,16,12)),
  cono=new T.ConeGeometry(1,1,7),tubo=sombrea(new T.CylinderGeometry(1,.8,1,10)),
  // garra curva: un cono doblado hacia delante
  garra=(()=>{const g=new T.ConeGeometry(1,1,6,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)+.5;p.setZ(i,p.getZ(i)-y*y*.9);}g.computeVertexNormals();return g;})();
for(const q of[tronco,bola,cono,tubo,garra])q.userData.comun=true;// las comparten todas las partidas: no se tiran al acabar
function pieza(g,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m;}
function grupo(padre,x,y,z){const q=new T.Group();q.position.set(x,y,z);padre.add(q);return q;}
const tono=(c,k)=>new T.Color(c).multiplyScalar(k);
// Escamas: celdas irregulares (Voronoi) sobre la posición de cada pieza medida en metros, con el borde de cada escama
// más oscuro, cada una de un tono algo distinto y un poco de relieve. n: escamas por metro (más grandes en el lomo).
function escamas(m,n){m.onBeforeCompile=s=>{s.uniforms.uEn={value:n};
  s.vertexShader='varying vec3 vEs;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEs=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));');
  s.fragmentShader='varying vec3 vEs;uniform float uEn;\nvec3 esH(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}\n'+s.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 eP=vEs*uEn,eI=floor(eP),eF=fract(eP);float f1=9.,f2=9.;vec3 eC=vec3(0.);
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z),h=esH(eI+o),d=o+h*.85-eF;float q=dot(d,d);if(q<f1){f2=f1;f1=q;eC=h;}else if(q<f2)f2=q;}
    // escamas finas: de lejos (cuando una escama ocupa menos de un par de pixeles) se funden en un tono medio, sin hacer ruido
    float eL=clamp(length(fwidth(eP))*1.4-.3,0.,1.),eBorde=mix(smoothstep(.015,.15,sqrt(f2)-sqrt(f1)),.8,eL),eAbom=mix(1.-sqrt(f1)*.9,.5,eL);
    diffuseColor.rgb*=mix(.66,1.,eBorde)*(.86+eC.x*.26)*(.92+eAbom*.12);`)
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(1.-eBorde)*.2-eAbom*.18,.3,1.);');};
  m.customProgramCacheKey=()=>'escamas'+n;return m;}

// piel: color de base; los demás tonos salen de él (vientre más claro, rayas más oscuras)
// clase: 'rex' o 'raptor'. El raptor tiene el hocico más largo y fino, plumas en el lomo y los brazos y una garra en hoz.
export function dinoModelo(piel,clase='rex'){
  const R=clase==='raptor';
  const mat=(c,v=true)=>new T.MeshStandardMaterial({color:c,roughness:.72,flatShading:true,vertexColors:v});
  const pluma=R?new T.Color(piel).offsetHSL(.04,.05,.12):null;
  const E=R?28:19,M={piel:escamas(mat(piel),E),vientre:escamas(mat(new T.Color(piel).lerp(new T.Color(0xe8dcb4),.6)),E*1.6),raya:escamas(mat(tono(piel,.42)),E*.7),
    boca:mat(0x7a2328,false),lengua:mat(0xb8505a,false),diente:mat(0xf4eedb,false),garra:mat(0x2a241f,false),
    pluma:R?mat(pluma,false):null,punta:R?mat(tono(pluma,.55),false):null,
    ojo:new T.MeshStandardMaterial({color:0xffc928,emissive:0x7a5200,roughness:.25}),pupila:mat(0x0c0c0c,false)};
  const raiz=new T.Group(),cuerpo=grupo(raiz,0,0,0);
  // tronco: pecho ancho y alto, cadera fuerte; vientre claro debajo y una fila de escamas duras en el lomo
  pieza(cuerpo,bola,M.piel,0,1.92,-.15,.66,.74,1.5,-.1);// pecho y barriga
  pieza(cuerpo,bola,M.piel,0,2.02,.55,.6,.66,.95,.08);// cadera, donde nacen las patas y la cola
  pieza(cuerpo,bola,M.vientre,0,1.62,-.35,.52,.5,1.12,-.12);
  for(let i=0;i<6;i++)pieza(cuerpo,bola,M.raya,0,2.5+Math.sin(i*.6)*.06,-1.05+i*.42,.5-i*.03,.1,.13,-.1);// rayas del lomo
  if(R)for(let i=0;i<9;i++)pieza(cuerpo,cono,i%2?M.punta:M.pluma,0,2.66-i*.03,-1.25+i*.34,.07,.32-i*.01,.16,.5);// cresta de plumas
  else for(let i=0;i<9;i++)pieza(cuerpo,cono,M.raya,0,2.63-i*.04,-1.25+i*.36,.07,.2-i*.012,.13);// escamas
  // brazos: cortos en el rex, largos y con plumas en el raptor; dos o tres garras curvas
  for(const s of[-1,1]){const b=grupo(cuerpo,s*.47,1.74,-1.1);b.rotation.set(R?.4:.7,0,s*.18);const L=R?1.6:1;
    pieza(b,tubo,M.piel,0,-.2*L,0,.1,.44*L,.1);const ant=grupo(b,0,-.4*L,0);ant.rotation.x=-.9;
    pieza(ant,tubo,M.piel,0,-.15*L,0,.075,.32*L,.075);
    if(R)for(let k=0;k<4;k++)pieza(ant,cono,k%2?M.punta:M.pluma,s*.05,-.06-k*.1,.08,.03,.28,.07,.6+k*.1);
    for(const k of R?[-1,0,1]:[-1,1])pieza(ant,garra,M.garra,k*.035,-.34*L,-.02,.025,.13,.025,Math.PI);}
  // cuello en S y cabeza; la mandíbula gira para abrir la boca
  const cuello=grupo(cuerpo,0,2.14,-1.32);
  pieza(cuello,bola,M.piel,0,.2,-.3,.36,.36,.62,-.8);pieza(cuello,bola,M.vientre,0,.08,-.36,.26,.26,.5,-.8);
  const cabeza=grupo(cuello,0,.48,-.68);const H=R?1.25:1,A=R?.78:1;// el raptor: hocico más largo y estrecho
  pieza(cabeza,bola,M.piel,0,.06,-.28,.36*A,.35*A,.56);// cráneo
  pieza(cabeza,tronco,M.piel,0,-.01,-.5-.34*H,.27*A,.23*A,.74*H);// hocico, más estrecho hacia la punta
  pieza(cabeza,bola,M.raya,0,.27*A,-.45,.2*A,.07,.5*H);
  if(!R)for(let i=0;i<4;i++)pieza(cabeza,bola,M.raya,0,.2-i*.012,-.75-i*.15,.05,.06,.07);// bultos encima del hocico
  for(const s of[-1,1]){pieza(cabeza,bola,M.raya,s*.21*A,.26*A,-.3,.11,.07,.18,0,s*.3);// cejas
    pieza(cabeza,bola,M.ojo,s*.28*A,.15*A,-.33,.075,.075,.075);pieza(cabeza,bola,M.pupila,s*.335*A,.15*A,-.35,.022,.055,.035);
    pieza(cabeza,bola,M.pupila,s*.08*A,.06*A,-.5-.68*H,.035,.025,.03);// orificios de la nariz
    for(let i=0;i<7;i++)pieza(cabeza,cono,M.diente,s*.21*A*(1-i*.08),-.17*A,-.48-i*.12*H,.022,.09,.022,Math.PI);}
  // carrillos: los músculos que cierran la boca abultan detrás del ojo, donde se articula la mandíbula
  for(const s of[-1,1])pieza(cabeza,bola,M.piel,s*.24*A,-.1*A,-.2,.13*A,.19*A,.26);
  // encías del hocico, para que los dientes de arriba salgan de algo
  pieza(cabeza,tronco,M.boca,0,-.15*A,-.5-.3*H,.22*A,.04,.66*H);
  const mandibula=grupo(cabeza,0,-.14*A,-.15);
  // mandíbula de verdad: honda y ancha atrás, se estrecha hacia la barbilla y cierra contra el hocico
  pieza(mandibula,tronco,M.piel,0,-.1,-.36-.16*H,.25*A,.2*A,.86*H);
  pieza(mandibula,tronco,M.vientre,0,-.2*A,-.3-.14*H,.2*A,.09*A,.74*H);// garganta clara por debajo
  pieza(mandibula,bola,M.piel,0,-.1,-.06,.24*A,.2*A,.22);// raíz de la mandíbula, une con el cuello
  pieza(mandibula,bola,M.piel,0,-.07,-.36-.58*H,.11*A,.11*A,.1*H);// barbilla
  pieza(mandibula,tronco,M.boca,0,.03,-.34-.16*H,.19*A,.05,.78*H);
  pieza(mandibula,bola,M.lengua,0,.04,-.42*H,.1*A,.03,.3*H);
  for(const s of[-1,1])for(let i=0;i<6;i++)pieza(mandibula,cono,M.diente,s*.17*A*(1-i*.09),.07,-.38-i*.13*H,.02,.075,.02);
  // cola en cinco trozos que se van estrechando hasta la punta: cada uno cuelga del anterior
  const cola=[];let padre=cuerpo,x0=[0,2.05,1.25];
  for(let i=0;i<5;i++){const q=grupo(padre,x0[0],x0[1],x0[2]),r=(R?.42:.54)*(1-i*.18),L=(R?1.05:.92)-i*.07;q.rotation.x=i?(R?.03:.06):.1;
    pieza(q,tronco,M.piel,0,0,L*.5,r,r*.92,L*1.1,0,Math.PI);pieza(q,tronco,M.raya,0,r*.74,L*.5,r*.5,r*.2,L*.9,0,Math.PI);
    if(R&&i>2)for(const s of[-1,1])pieza(q,cono,M.pluma,s*r*.9,0,L*.5,.05,.4,.12,Math.PI/2,0,s*-1.3);
    cola.push(q);padre=q;x0=[0,0,L];}
  // patas: muslo grueso, espinilla, empeine largo y pie con tres dedos (el raptor levanta el segundo, la garra en hoz)
  const patas=[];
  for(const s of[-1,1]){const cad=grupo(raiz,s*.55,1.92,.3);
    pieza(cad,bola,M.piel,0,-.32,.04,.4,.78,.62,.15);// muslo
    const rod=grupo(cad,0,-.96,.24);pieza(rod,tubo,M.piel,0,-.32,.06,.2,.72,.2,.22);
    const tob=grupo(rod,0,-.66,.16);pieza(tob,tubo,M.piel,0,-.12,-.06,.13,.34,.13,-.5);// empeine
    const pie=grupo(tob,0,-.28,-.14);pieza(pie,bola,M.piel,0,.05,-.14,.19,.09,.32);
    for(const k of[-1,0,1]){if(R&&k===-1){pieza(pie,garra,M.garra,s*-.08,.22,-.2,.06,.32,.06,-.4);continue;}// la hoz, levantada
      pieza(pie,tubo,M.piel,k*.1,.04,-.36,.045,.2,.05,Math.PI/2,0,-k*.25);pieza(pie,garra,M.garra,k*.12,.04,-.5,.04,.14,.04,-Math.PI/2,0,-k*.25);}
    patas.push({cad,rod,tob,pie});}
  raiz.userData={cuerpo,cuello,cabeza,mandibula,cola,patas,M,clase};
  return raiz;
}

// ph: fase del paso; v: 0 parado, 1 andando, 2 corriendo; boca de 0 a 1
export function anima(a,dt,v){const u=a.b.userData,R=u.clase==='raptor';a.ph=(a.ph||0)+dt*(v>1.5?(R?13:9):v>.2?(R?7:5):0);a.vs=(a.vs||0)+(v-(a.vs||0))*Math.min(1,dt*5);const k=Math.min(1,a.vs),t=a.ph;
  u.patas.forEach((p,i)=>{const f=t+i*Math.PI,s=Math.sin(f),sube=Math.max(0,-Math.cos(f));p.cad.rotation.x=s*.55*k;p.rod.rotation.x=sube*.8*k;p.tob.rotation.x=-sube*.5*k;p.pie.rotation.x=-p.cad.rotation.x-p.rod.rotation.x*.3+sube*.3*k;});
  // el cuerpo baja en cada pisada y se inclina hacia delante al correr
  u.cuerpo.position.y=-Math.abs(Math.sin(t))*.09*k;u.cuerpo.rotation.z=Math.sin(t)*.04*k;u.cuerpo.rotation.x=-(a.vs>1?(a.vs-1)*.1:0);
  const r=(a.reloj=(a.reloj||0)+dt),res=Math.sin(r*1.6)*.015;u.cuerpo.scale.set(1+res,1+res,1);// respira
  u.cola.forEach((q,i)=>{q.rotation.y=Math.sin(r*2.2-i*.7+t*.5)*(.06+i*.035)*(1+k);q.rotation.x=(i?(R?.03:.06):.1)+Math.sin(t*2-i*.5)*.03*k;});
  u.cuello.rotation.x=Math.sin(t*2)*.05*k+Math.sin(r*.9)*.05-(a.boca||0)*.18;
  u.cabeza.rotation.y=Math.sin(r*.7)*.12*(1-k*.6);u.cabeza.rotation.z=Math.sin(r*.45)*.05*(1-k);
  u.mandibula.rotation.x=-.03-(a.boca||0)*.8+Math.sin(r*1.3)*.03;}

// cajas de choque: el cuerpo alrededor de la cadera y la cabeza delante (crecen con el tamaño del dinosaurio)
function cajas(a){const p=a.p,f=a.b.rotation.y,e=a.c?.esc||1,fx=-Math.sin(f),fz=-Math.cos(f),c=[[p.x+fx*.2*e,p.z+fz*.2*e,1.25*e,.3*e,2.75*e],[p.x+fx*2.25*e,p.z+fz*2.25*e,.55*e,1.95*e,3.05*e]];
  return c.map(([x,z,r,y0,y1])=>({x0:x-r,x1:x+r,z0:z-r,z1:z+r,y0:p.y+y0,y1:p.y+y1,m:'madera',dino:a}));}
export function mueveCajas(g,a){for(const b of a.cajas||[])g.w.quita(b);if(a.muerto){a.cajas=[];return;}a.cajas=cajas(a);for(const b of a.cajas)g.w.pon(b);}

export const Dinos={
  // un tiro en el dinosaurio: sangre, lo enfada contra quien dispara y resta vida (solo cuenta quien dispara)
  tiro(g,a,s,by,pt,dir){if(a.muerto)return;g.fx.hitBody(pt,dir,s.arc);sfx.impact(pt,'carne');
    if(!by||by.rem||by.aj)return;const q=(s.dmg||20)*(s.queda||1)*(s.pel?.8:1)*(s.rocket?3:1);this.hiere(g,a,q,by);},
  explota(g,p,s,by){for(const d of g.br?.G?.destinos||[])for(const a of d.bestias||[]){if(a.muerto)continue;const dd=Math.hypot(a.p.x-p.x,a.p.y+1.6*(a.c?.esc||1)-p.y,a.p.z-p.z),R=(s.rad||6.2)+1.5;
    if(dd<R&&by&&!by.rem&&!by.aj)this.hiere(g,a,(s.dmg||90)*1.6*(1-dd/R*.6),by);}},
  hiere(g,a,q,by,remoto){if(a.muerto)return;a.vida-=q;a.flash=.12;if(by){a.enfado=by;a.enfadoT=g.br.t+DINO.enfado;}if(!remoto&&g.net)a.pend=(a.pend||0)+q;
    if(a.vida>0){if(Math.random()<.3)a.rugido=Math.max(a.rugido||0,.5);return;}
    this.muere(g,a,by);},
  muere(g,a,by){a.muerto=true;a.vida=0;a.caida=0;a.lado=Math.random()<.5?-1:1;mueveCajas(g,a);sfx.toro(a.b.getWorldPosition(new T.Vector3()),0);
    if(by?.player)g.ui.toast('¡'+(a.c?.nombre||'Dinosaurio')+' abatido!');},
  // cada 0,2 s se manda al otro ordenador el daño acumulado de cada dinosaurio
  envia(g,d){if(!g.net)return;if((d.envT=(d.envT||0)-1/60)>0)return;d.envT=.2;d.bestias.forEach((a,i)=>{if(a.pend>0){net.manda({t:'bdino',d:d.id,i,q:Math.round(a.pend)});a.pend=0;}});},
  recibe(g,m){const d=g.br?.G?.destinos?.find(x=>x.id===m.d),a=d?.bestias?.[m.i|0];if(a&&Number.isFinite(m.q))this.hiere(g,a,clamp(m.q,0,2000),null,true);},
  // al morir se tumba de lado y se queda ahí
  cae(a,dt){if(a.caida>=1)return;a.flash=0;this.pinta(a,dt);a.caida=Math.min(1,a.caida+dt/1.1);const k=a.caida*a.caida,u=a.b.userData,th=k*a.lado*1.45,c=Math.cos(th),sn=Math.sin(th);
    // gira de lado sobre el suelo (el giro es alrededor de los pies) y sube un poco para quedar apoyado y no hundido
    u.cuerpo.rotation.set(0,0,th);u.cuerpo.position.set(0,k*.42,0);
    for(const p of u.patas){const hx=p.hx??=p.cad.position.x,hy=1.92;p.cad.position.x=hx*c-hy*sn;p.cad.position.y=hx*sn+hy*c+k*.42;p.cad.rotation.z=th;p.cad.rotation.x=-.3*k;p.rod.rotation.x=.4*k;}
    for(const [i,q] of u.cola.entries())q.rotation.y=Math.sin(i)*.1*k;
    a.boca=.9*k;u.mandibula.rotation.x=-.03-a.boca*.8;},
  // el brillo rojo al recibir un tiro
  pinta(a,dt){const M=a.b.userData.M;if(a.flash>0){a.flash-=dt;M.piel.emissive.setRGB(.6,0,0);}else if(M.piel.emissive.r)M.piel.emissive.setRGB(0,0,0);}
};
