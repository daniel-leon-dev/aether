import {presion} from './balistica.js';
import {sinApoyo,hundimiento,ocultaCasa,escombros} from './derrumbe.js';
import {retiraAberturas} from './aberturas.js';
import {THREE as T,rand} from './util.js';
import {sfx} from './audio.js';
import {net} from './duelo.js';
import {modeloObjeto} from './botin.js';

function quita(g,b){
  if(b.destruido)return;
  b.destruido=true;g.w.quita(b);
  for(const {indice,desde,hasta} of b.caras||[]){
    indice.array.fill(0,desde,hasta);indice.needsUpdate=true;
  }
  b.caras=null;
}
function animacion(g,duracion,paso,fin){
  const lista=g.br.restos??=[];
  if(lista.length>=120)lista.shift().fin();
  lista.push({duracion,paso,fin,t:0});
}
export function mueveRestos(g,dt){
  const lista=g.br.restos;if(!lista)return;
  for(let i=lista.length;i--;){
    const q=lista[i];q.t+=dt;
    if(q.t>=q.duracion){q.fin();lista.splice(i,1);}else q.paso(q.t);
  }
}
export function casco(g,e,lv){
  const m=modeloObjeto({k:'casco',lv}),o=e.pos.clone(),a=e.yaw+.9;
  g.w.scene.add(m);
  animacion(g,3,t=>{
    m.position.set(o.x+Math.sin(a)*t*2,o.y+Math.max(.15,1.55+4*t-8*t*t),o.z+Math.cos(a)*t*2);
    m.rotation.set(t*9,t*4,0);
  },()=>m.removeFromParent());
}
export function destruye(g,b,remoto=false,origen=null){
  if(!b||b.destruido||!(b.arbol||b.tramo||b.muro||b.prop))return;
  if(g.net&&!remoto)net.manda({t:'bderribo',id:b.id});
  if(b.prop)return rompePieza(g,b.prop);
  if(b.tramo){
    b.tramo.roto=true;
    for(const pieza of g.w.paneles.values())if(pieza.tramo===b.tramo)quita(g,pieza);
    g.ui.toast('¡Han volado un puente!');
  }else quita(g,b);
  if(b.arbol){
    const a=b.arbol;a.talado=true;g.w.acT=-500;
    if(!a.ref)return;
    const [m,i,an,yaw]=a.ref;
    const matriz=new T.Matrix4(),euler=new T.Euler(0,yaw,0,'YXZ'),q=new T.Quaternion();
    const centro=new T.Vector3(a[0],a[1],a[2]),escala=new T.Vector3(an,a[3]/10,an);
    const tumba=t=>{
      euler.x=Math.min(1.59,t*t*1.6);
      m.setMatrixAt(i,matriz.compose(centro,q.setFromEuler(euler),escala));m.instanceMatrix.needsUpdate=true;
    };
    tumba(0);animacion(g,1.1,tumba,()=>tumba(1.1));
  }
  fragmenta(g,b,origen);
  if(b.casa&&!b.casa.caida&&sinApoyo(b.casa))derrumba(g,b.casa,b);
}

function derrumba(g,casa,golpe){
  casa.caida=true;
  const w=g.w;
  // Retirar la colisión una sola vez. Las caras se animan antes de ocultarlas.
  for(const b of casa.piezas){
    if(!b.destruido){w.quita(b);b.porDerrumbe=true;}
    b.destruido=true;b.caras=null;
  }
  retiraAberturas(w,casa);
  w.actualizaSilueta(casa.t);
  const x0=Math.min(...casa.apoyos.map(b=>b.x0)),x1=Math.max(...casa.apoyos.map(b=>b.x1));
  const z0=Math.min(...casa.apoyos.map(b=>b.z0)),z1=Math.max(...casa.apoyos.map(b=>b.z1));
  const dentro=o=>o.x>=x0&&o.x<=x1&&o.z>=z0&&o.z<=z1&&o.y>=casa.y-.1&&o.y<casa.y+10;
  for(const o of g.br.suelo?.cerca(casa.x,casa.z,10,dentro)||[]){
    o.y=w.suelo(o.x,casa.y+.2,o.z)+(o.caja?.62:.08);
    if(o.mesh)o.mesh.position.y=o.y;
  }
  for(const c of g.br.cajas||[])if(dentro(c)){
    c.y=w.suelo(c.x,casa.y+.2,c.z);c.m.position.y=c.y;
  }
  const visible=casa.t.det?.visible&&casa.tramos.length;
  const montaje=casa.t.det;
  const fin=()=>{
    ocultaCasa(casa);
    if(casa.t.det===montaje)escombros(casa);
  };
  if(!visible){fin();return;}
  const centro=new T.Vector3(casa.x,casa.y+1,casa.z);
  sfx.madera?.(centro,1);
  const cae=hundimiento(casa,golpe);
  let siguiente=0,golpeSuelo=false;
  animacion(g,1.62,t=>{
    cae(t);
    if(!golpeSuelo&&t>.83){
      golpeSuelo=true;
      sfx.impact?.(centro,'piedra');
      for(const apoyo of casa.apoyos){
        const x=(apoyo.x0+apoyo.x1)/2,z=(apoyo.z0+apoyo.z1)/2;
        for(let i=0;i<4;i++)g.fx?.trozo?.(i?3:2,[x,casa.y+.5,z],
          [rand(-3,3),rand(1,4),rand(-3,3)],rand(.09,.24),rand(1.7,3),i?'#978372':'#71513d',casa.y);
      }
    }
    if(t<siguiente||!g.fx?.smoke)return;
    siguiente=t+.11;
    for(let i=0;i<5;i++){
      const a=rand(Math.PI*2),dx=Math.cos(a),dz=Math.sin(a);
      g.fx.smoke.add(casa.x+dx*(x1-x0)*.48,casa.y+.25,casa.z+dz*(z1-z0)*.48,
        dx*3,rand(.6,2.1),dz*3,.48,.43,.37,.57,rand(.9,2.2),rand(1.2,2.6),0,1.6);
    }
  },fin);
}

// pieza del paisaje (valla, coche abandonado, seto, farola...): fuera sus cajas y sus vertices se juntan en un punto
function rompePieza(g,q){
  if(q.roto)return;q.roto=true;
  for(const c of q.__cajas||[])quita(g,c);
  for(const {a,desde,hasta} of q.__r||[]){
    const at=a.g?.attributes.position;if(!at)continue;const v=at.array,i0=desde*3;
    for(let i=i0+3;i<hasta*3;i+=3){v[i]=v[i0];v[i+1]=v[i0+1];v[i+2]=v[i0+2];}
    at.needsUpdate=true;
  }
  const cs=q.__cajas||[];if(!cs.length)return;
  const caja={x0:Math.min(...cs.map(c=>c.x0)),x1:Math.max(...cs.map(c=>c.x1)),y0:Math.min(...cs.map(c=>c.y0)),y1:Math.max(...cs.map(c=>c.y1)),z0:Math.min(...cs.map(c=>c.z0)),z1:Math.max(...cs.map(c=>c.z1)),m:cs[0].m};
  fragmenta(g,caja);
}
function fragmenta(g,b,origen){
  const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2;
  if(!g.fx||g.cam?.position.distanceToSquared(new T.Vector3(x,b.y0,z))>130*130)return;
  const madera=b.arbol||b.m==='madera',colores=madera?['#a67445','#654324','#d2a574']:
    b.m==='ladrillo'?['#994f38','#bf7957','#825241']:['#81796c','#a59d90','#595651'];
  const n=b.arbol?12:b.tramo?32:22;
  for(let i=0;i<n;i++){
    const px=rand(b.x0,b.x1),pz=rand(b.z0,b.z1),py=rand(b.y0,Math.min(b.y1,b.y0+3.5));
    const suelo=g.w.suelo?.(px,b.y0+.1,pz)??b.y0;
    const a=rand(Math.PI*2),v=rand(.6,3.6),dx=Math.cos(a)*v,dz=Math.sin(a)*v;
    // La onda arrastra fragmentos y polvo en sentido opuesto al foco.
    const empuje=origen?rand(2,6)/Math.max(.5,Math.hypot(px-origen.x,py-origen.y,pz-origen.z)):0;
    const vx=dx+(origen?(px-origen.x)*empuje:0),vz=dz+(origen?(pz-origen.z)*empuje:0);
    const vy=rand(.3,3.4)+(origen?(py-origen.y)*empuje:0);
    g.fx.trozo?.(madera?2:3,[px,py,pz],[vx,vy,vz],rand(.045,.19),rand(2,4),colores[i%3],suelo);
    if(i%2===0)g.fx.smoke?.add(px,py,pz,vx*.56,rand(.2,1.1),vz*.56,.49,madera?.36:.46,madera?.23:.41,.48,.45,rand(.9,1.8),0,1.1);
  }
}
function aguante(b){
  return b.arbol?190:b.m==='madera'?135:b.m==='chapa'?210:b.m==='hormigon'?520:370;
}
export function impacto(g,b,s,p,autor){
  if(!b||!(b.arbol||b.muro)||b.destruido)return;
  if(s.llama&&b.muro)incendio(g,p,autor);
  if(!autor||autor.rem||autor.aj)return;
  b.resistencia=(b.resistencia??aguante(b))-(s.dmg||15);
  if(b.resistencia<=0)destruye(g,b);
}
function incendio(g,p,by){
  const lista=g.br.fuegos??=[];
  if(lista.length>=45||lista.some(f=>f.p.distanceTo(p)<2.5))return;
  lista.push({p:p.clone(),t:15,tick:0,by:by||g.p,propaga:true});
}
export function propaga(g){
  for(const f of [...(g.br.fuegos||[])]){
    if(f.t<2||f.extendido||g.t<(f.inicio??=g.t)+2.5)continue;
    f.extendido=true;
    const b=g.w.near(f.p.x,f.p.z,5,[]).find(q=>q.muro&&q.y0<f.p.y+2&&q.y1>f.p.y-1);
    if(!b)continue;
    const p=f.p.clone();p.y=b.y0+.3;
    p.x=Math.max(b.x0,Math.min(p.x,b.x1));p.z=Math.max(b.z0,Math.min(p.z,b.z1));
    for(const s of [-1,1]){
      const q=p.clone();q[b.x1-b.x0>b.z1-b.z0?'x':'z']+=s*3;
      if(q.distanceTo(f.p)<6)incendio(g,q,f.by);
    }
  }
}
function sobreCaja(w,p,b,r){
  const punto=(v,a,c)=>Math.max(a,Math.min(v,c));
  return presion(w,p,punto(p.x,b.x0,b.x1),punto(p.y,b.y0,b.y1),punto(p.z,b.z0,b.z1),r,b.veh);
}
export function onda(g,p,s){
  if(!g.w?.near)return;
  const r=s.rad||6.2,potencia=s.dmg??150,golpes=[];
  // Resolver la protección de todos los blancos antes de retirar el primer muro.
  for(const b of g.w.near(p.x,p.z,r,[])){
    if(b.destruido||!(b.muro||b.tramo||b.arbol||b.prop))continue;
    const fuerza=potencia*sobreCaja(g.w,p,b,r);
    if(fuerza>0)golpes.push([b,fuerza]);
  }
  for(const v of g.br.veh||[]){
    if(v.roto||v.pos.distanceTo(p)>r+(v.T.largo||10))continue;
    let f=presion(g.w,p,v.pos.x,v.pos.y+v.T.cuerpo*.5,v.pos.z,r,v);
    for(const b of v.cajas||[])f=Math.max(f,sobreCaja(g.w,p,b,r));
    if(!f)continue;
    const blindado=v.T.tanque||v.T.orugas||v.T.blindado;
    const factor=blindado?2.2:s.name==='Explosión de vehículo'?2.8:10;
    const dano=potencia*f*factor;
    if(!blindado&&!v.T.aire)v.vy=Math.max(v.vy,Math.min(10,potencia*.06)*f*Math.min(1.3,1800/v.T.hp));
    if(!blindado&&dano>=v.hp&&s.name!=='Explosión de vehículo')v.revienta(g,null);
    else v.dano(g,dano,null);
  }
  for(const [b,fuerza] of golpes){
    if(b.destruido)continue;
    if(b.muro&&fuerza>90)incendio(g,p,null);
    if(!b.muro){if(fuerza>=(b.tramo?120:75))destruye(g,b,false,p);continue;}
    b.resistencia=(b.resistencia??aguante(b))-fuerza*(b.apoyo?1.8:2.5);
    if(b.resistencia<=0)destruye(g,b,false,p);
  }
}
