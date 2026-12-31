// Dinosaurios del parque de la isla (destino 6 de brdestinos.js): el modelo, cómo andan y cómo se les mata.
// Miran hacia -z. Cada uno tiene dos cajas de choque (cuerpo y cabeza) que van con él para que los tiros les den.
// Quien dispara cuenta el daño y se lo manda al otro ordenador; los dos restan lo mismo y caen a la vez.
import {THREE as T,clamp} from './util.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';

export const DINO={vida:450,dano:19,vista:55,enfado:8,lejos:130,corre:6.5,anda:2};

// tronco: un cono cortado tumbado a lo largo de z, estrecho en -z
const tronco=new T.CylinderGeometry(.55,1,1,9).rotateX(-Math.PI/2),bola=new T.SphereGeometry(1,12,9),cono=new T.ConeGeometry(1,1,7),tubo=new T.CylinderGeometry(1,1,1,9);
for(const q of[tronco,bola,cono,tubo])q.userData.comun=true;// las comparten todas las partidas: no se tiran al acabar
function pieza(g,geo,mat,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);m.castShadow=true;g.add(m);return m;}
function grupo(padre,x,y,z){const q=new T.Group();q.position.set(x,y,z);padre.add(q);return q;}
const tono=(c,k)=>new T.Color(c).multiplyScalar(k);

// piel: color de base; los demás tonos salen de él (vientre más claro, rayas más oscuras)
export function dinoModelo(piel){
  const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.78,flatShading:true});
  const M={piel:mat(piel),vientre:mat(new T.Color(piel).lerp(new T.Color(0xe3d3a4),.55)),raya:mat(tono(piel,.45)),
    boca:mat(0x6a1f22),diente:mat(0xf2ead2),garra:mat(0x26211d),ojo:new T.MeshStandardMaterial({color:0xffc928,emissive:0x6a4500,roughness:.3}),pupila:mat(0x111111)};
  const raiz=new T.Group(),cuerpo=grupo(raiz,0,0,0);
  // tronco largo y casi horizontal, más alto en el pecho; vientre claro y rayas oscuras en el lomo
  pieza(cuerpo,bola,M.piel,0,1.9,-.1,.62,.7,1.45,-.1);
  pieza(cuerpo,bola,M.vientre,0,1.66,-.3,.5,.5,1.1,-.12);
  for(let i=0;i<5;i++)pieza(cuerpo,bola,M.raya,0,2.5-i*.035,-.95+i*.5,.42-i*.04,.09,.12,-.1);
  for(let i=0;i<8;i++)pieza(cuerpo,cono,M.raya,0,2.6-i*.045,-1.2+i*.38,.06,.2-i*.012,.12);
  // brazos cortos con dos garras
  for(const s of[-1,1]){const b=grupo(cuerpo,s*.45,1.72,-1.05);b.rotation.set(.7,0,s*.15);
    pieza(b,tubo,M.piel,0,-.2,0,.085,.42,.085);pieza(b,tubo,M.piel,0,-.44,-.12,.065,.28,.065,-.9);
    for(const k of[-1,1])pieza(b,cono,M.garra,k*.035,-.53,-.27,.022,.11,.022,-2.2);}
  // cuello en S y cabeza alargada; la mandíbula gira para abrir la boca
  const cuello=grupo(cuerpo,0,2.12,-1.3);
  pieza(cuello,tronco,M.piel,0,.18,-.3,.36,.36,.85,-.75);pieza(cuello,tronco,M.vientre,0,.06,-.33,.25,.25,.7,-.75);
  const cabeza=grupo(cuello,0,.46,-.66);
  pieza(cabeza,bola,M.piel,0,.06,-.28,.34,.33,.55);// cráneo
  pieza(cabeza,tronco,M.piel,0,-.01,-.82,.26,.22,.72);// hocico, más estrecho hacia la punta
  pieza(cabeza,bola,M.raya,0,.26,-.42,.2,.07,.48);
  for(const s of[-1,1]){pieza(cabeza,bola,M.raya,s*.2,.25,-.3,.1,.06,.17,0,s*.3);// cejas
    pieza(cabeza,bola,M.ojo,s*.27,.15,-.33,.07,.07,.07);pieza(cabeza,bola,M.pupila,s*.32,.15,-.35,.025,.05,.035);
    pieza(cabeza,bola,M.pupila,s*.08,.06,-1.17,.035,.025,.03);// orificios de la nariz
    for(let i=0;i<6;i++)pieza(cabeza,cono,M.diente,s*.2*(1-i*.09),-.17,-.5-i*.12,.022,.09,.022,Math.PI);}
  const mandibula=grupo(cabeza,0,-.14,-.15);
  pieza(mandibula,tronco,M.piel,0,-.06,-.52,.22,.1,.82);pieza(mandibula,tronco,M.boca,0,.01,-.5,.17,.05,.74);
  for(const s of[-1,1])for(let i=0;i<5;i++)pieza(mandibula,cono,M.diente,s*.16*(1-i*.1),.05,-.4-i*.13,.02,.075,.02);
  // cola en cuatro trozos que se van estrechando hasta la punta: cada uno cuelga del anterior
  const cola=[];let padre=cuerpo,x0=[0,2.0,1.15];
  for(let i=0;i<4;i++){const q=grupo(padre,x0[0],x0[1],x0[2]),r=.5*(1-i*.24),L=1.15-i*.05;q.rotation.x=i?-.05:-.12;
    pieza(q,tronco,M.piel,0,0,L*.5,r,r*.92,L*1.08,0,Math.PI);pieza(q,tronco,M.raya,0,r*.72,L*.5,r*.5,r*.22,L*.9,0,Math.PI);cola.push(q);padre=q;x0=[0,0,L];}
  // patas: muslo fuerte, rodilla y pie con tres garras
  const patas=[];
  for(const s of[-1,1]){const cad=grupo(raiz,s*.52,1.85,.15);
    pieza(cad,bola,M.piel,0,-.3,.02,.34,.7,.55,.15);
    const rod=grupo(cad,0,-.92,.2);pieza(rod,tubo,M.piel,0,-.34,.08,.15,.74,.15,.22);
    const pie=grupo(rod,0,-.72,.2);pieza(pie,bola,M.piel,0,.06,-.16,.17,.09,.32);
    for(const k of[-1,0,1])pieza(pie,cono,M.garra,k*.1,.04,-.46,.04,.15,.04,-Math.PI/2);
    patas.push({cad,rod,pie});}
  raiz.userData={cuerpo,cuello,cabeza,mandibula,cola,patas,M};
  return raiz;
}

// ph: fase del paso; v: 0 parado, 1 andando, 2 corriendo; boca de 0 a 1
export function anima(a,dt,v){const u=a.b.userData;a.ph=(a.ph||0)+dt*(v>1.5?9:v>.2?5:0);a.vs=(a.vs||0)+(v-(a.vs||0))*Math.min(1,dt*5);const k=Math.min(1,a.vs),t=a.ph;
  u.patas.forEach((p,i)=>{const f=t+i*Math.PI,s=Math.sin(f);p.cad.rotation.x=s*.55*k;p.rod.rotation.x=Math.max(0,-Math.cos(f))*.7*k;p.pie.rotation.x=-p.cad.rotation.x-p.rod.rotation.x*.6;});
  u.cuerpo.position.y=-Math.abs(Math.sin(t))*.08*k;u.cuerpo.rotation.z=Math.sin(t)*.04*k;
  const r=(a.reloj=(a.reloj||0)+dt);
  u.cola.forEach((q,i)=>{q.rotation.y=Math.sin(r*2.2-i*.7+t*.5)*(.07+i*.04)*(1+k);});
  u.cuello.rotation.x=Math.sin(t*2)*.05*k+Math.sin(r*.9)*.05-(a.boca||0)*.18;
  u.cabeza.rotation.y=Math.sin(r*.7)*.12*(1-k*.6);
  u.mandibula.rotation.x=.08+(a.boca||0)*.75+Math.sin(r*1.3)*.03;}

// cajas de choque: el cuerpo alrededor de la cadera y la cabeza delante
function cajas(a){const p=a.p,f=a.b.rotation.y,fx=-Math.sin(f),fz=-Math.cos(f),c=[[p.x+fx*.2,p.z+fz*.2,1.25,.3,2.75],[p.x+fx*2.25,p.z+fz*2.25,.55,1.95,3.05]];
  return c.map(([x,z,r,y0,y1])=>({x0:x-r,x1:x+r,z0:z-r,z1:z+r,y0:p.y+y0,y1:p.y+y1,m:'madera',dino:a}));}
export function mueveCajas(g,a){for(const b of a.cajas||[])g.w.quita(b);if(a.muerto){a.cajas=[];return;}a.cajas=cajas(a);for(const b of a.cajas)g.w.pon(b);}

export const Dinos={
  // un tiro en el dinosaurio: sangre, lo enfada contra quien dispara y resta vida (solo cuenta quien dispara)
  tiro(g,a,s,by,pt,dir){if(a.muerto)return;g.fx.hitBody(pt,dir,s.arc);sfx.impact(pt,'carne');
    if(!by||by.rem||by.aj)return;const q=(s.dmg||20)*(s.queda||1)*(s.pel?.8:1)*(s.rocket?3:1);this.hiere(g,a,q,by);},
  explota(g,p,s,by){for(const d of g.br?.G?.destinos||[])for(const a of d.bestias||[]){if(a.muerto)continue;const dd=Math.hypot(a.p.x-p.x,a.p.y+1.6-p.y,a.p.z-p.z),R=(s.rad||6.2)+1.5;
    if(dd<R&&by&&!by.rem&&!by.aj)this.hiere(g,a,(s.dmg||90)*1.6*(1-dd/R*.6),by);}},
  hiere(g,a,q,by,remoto){if(a.muerto)return;a.vida-=q;a.flash=.12;if(by){a.enfado=by;a.enfadoT=g.br.t+DINO.enfado;}if(!remoto&&g.net)a.pend=(a.pend||0)+q;
    if(a.vida>0){if(Math.random()<.3)a.rugido=Math.max(a.rugido||0,.5);return;}
    this.muere(g,a,by);},
  muere(g,a,by){a.muerto=true;a.vida=0;a.caida=0;a.lado=Math.random()<.5?-1:1;mueveCajas(g,a);sfx.toro(a.b.getWorldPosition(new T.Vector3()),0);
    if(by?.player)g.ui.toast('¡Dinosaurio abatido!');},
  // cada 0,2 s se manda al otro ordenador el daño acumulado de cada dinosaurio
  envia(g,d){if(!g.net)return;if((d.envT=(d.envT||0)-1/60)>0)return;d.envT=.2;d.bestias.forEach((a,i)=>{if(a.pend>0){net.manda({t:'bdino',d:d.id,i,q:Math.round(a.pend)});a.pend=0;}});},
  recibe(g,m){const d=g.br?.G?.destinos?.find(x=>x.id===m.d),a=d?.bestias?.[m.i|0];if(a&&Number.isFinite(m.q))this.hiere(g,a,clamp(m.q,0,2000),null,true);},
  // al morir se tumba de lado y se queda ahí
  cae(a,dt){if(a.caida>=1)return;a.caida=Math.min(1,a.caida+dt/1.1);const k=a.caida*a.caida,u=a.b.userData,th=k*a.lado*1.45,c=Math.cos(th),sn=Math.sin(th);
    // gira de lado sobre el suelo (el giro es alrededor de los pies) y sube un poco para quedar apoyado y no hundido
    u.cuerpo.rotation.z=th;u.cuerpo.position.set(0,k*.42,0);
    for(const p of u.patas){const hx=p.hx??=p.cad.position.x;p.cad.position.x=hx*c-1.85*sn;p.cad.position.y=hx*sn+1.85*c+k*.42;p.cad.rotation.z=th;p.cad.rotation.x=-.3*k;}
    a.boca=.9*k;u.mandibula.rotation.x=.08+a.boca*.75;},
  // el brillo rojo al recibir un tiro
  pinta(a,dt){const M=a.b.userData.M;if(a.flash>0){a.flash-=dt;M.piel.emissive.setRGB(.6,0,0);}else if(M.piel.emissive.r)M.piel.emissive.setRGB(0,0,0);}
};
