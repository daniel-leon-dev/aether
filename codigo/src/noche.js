// Ciudad en Ruinas. Solo el anfitrión avanza los objetivos y aplica daño de las defensas.
// Los jugadores pagan de su cartera local. Las activaciones simultáneas rechazadas se reembolsan.
import {THREE,rand,clamp,rng} from './util.js';
import {net} from './duelo.js';
import {Z,zona} from './zombis.js';
import {sfx} from './audio.js';
import {canvasTex} from './textures.js';

const V=(...a)=>new THREE.Vector3(...a), PI=Math.PI, host=g=>!g.net||net.host;
const gente=g=>g.ents.filter(e=>(e.player||e.rem)&&e.alive);
const send=(g,a)=>{if(g.net)net.manda({t:'zn',...a});};
const EVENTOS=['','Apagón · L linterna','Luna de sangre · oro doble','Estampida','Cacería','Niebla negra','Invasión astral','El silencio'];
const OBJ=['','Defiende el generador','Recupera el suministro','Purga el nido','Escolta el dron','Resiste en la nube'];
const META=[0,60,1,8,24,20];
const SITIOS=[[1,-29],[-31,-2],[2,34],[32,0]];
// nombre, coste, duración, radio, color de la baliza
const EQUIPO=[
  ['Alta tensión',750,15,5,0x68cfff],['Lanzallamas',1000,13,5,0xff754f],
  ['Torreta',1500,25,15,0xffca64],['Campana',500,14,20,0xffda73],
  ['Tren espectral',1250,4,0,0x96ddff],['Barricada',250,18,2.1,0x95eadb],
  ['Mina',400,90,2,0xff694c],['Señuelo',350,12,16,0xd297ff]
];
const MOVILES=[6,7,5];
const FIJAS=[[0,-11,-4.6,-4],[1,1,0,-13],[2,-16,0,-13],[3,15,0,-34],[4,21,-4.6,4],[5,-5,0,22],[2,16,0,13],[3,-15,0,34]];
const vehiculos=[[-33.6,2.8,0],[-41.5,-3.4,0],[-22.4,2.6,0],[2.6,-19.4,1],[-2.8,-31.6,1],[39.6,-43.4,0],[40.2,-28.2,1],[46.4,-24.6,1],[-47.2,-24.8,1]];
const coches=[1,-1].flatMap(s=>vehiculos.map(([x,z,giro])=>({pos:V(s*x,.74,s*z),giro})));
const dentro=(p,q,r)=>Math.abs(p.y-q.y)<2&&p.distanceToSquared(q)<=r*r;
const arriba=(p,y=1)=>V(p.x,p.y+y,p.z);
function sitio(g,x,y,z){
  const n=g.w.nodeAt(V(x,y,z));
  return n&&Math.abs(n.y-y)<.6?V(n.x,n.y,n.z):V(x,y,z);
}
function anillo(r,c){
  const o=new THREE.Mesh(new THREE.RingGeometry(r*.94,r,48),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,transparent:true,opacity:.75,depthWrite:false,toneMapped:false}));
  o.rotation.x=-PI/2;return o;
}
function caja(root,x,y,z,a,b,c,color,brillo=false){
  const m=brillo?new THREE.MeshBasicMaterial({color,toneMapped:false}):new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.45});
  const o=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),m);o.position.set(x,y,z);root.add(o);return o;
}
function tren(){
  // El tren es una proyección sobre la vía paralela al vagón abandonado.
  const o=new THREE.Group();
  caja(o,0,1.2,0,9,2.4,1.9,0x294a68);
  for(const s of [-1,1]){
    caja(o,0,1.55,s*.96,8.5,.72,.05,0x89c9e6,true);
    caja(o,0,.8,s*.96,9,.12,.06,0xffae66,true);
    caja(o,4.52,.62,s*.58,.05,.22,.35,0xffedac,true);
  }
  for(const child of o.children){child.material.transparent=true;child.material.opacity=.65;child.material.depthWrite=false;}
  o.visible=false;return o;
}
function iniciar(g){
  const z=g.z,w=g.w,sc=w.scene,root=new THREE.Group();
  sc.add(root);
  const n=z.noche={root,r:0,ev:0,mis:0,i:0,pro:0,ex:0,oferta:0,elige:0,ant:{},lin:true,armas:[],fo:0,tiempo:0,coches:0,cd:0,baraja:[],objetivos:[],pend:0,serie:0};
  n.fijas=FIJAS.map(([k,x,y,z])=>({k,pos:sitio(g,x,y,z),cd:0}));
  // Se dibujan todos los mandos y las defensas portátiles en dos lotes.
  n.cubos=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.5}),96);
  n.led=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({toneMapped:false}),96);
  for(const m of [n.cubos,n.led]){m.frustumCulled=false;root.add(m);}
  n.tren=tren();n.marca=anillo(1,0x83ffdd);
  n.baliza=new THREE.Mesh(new THREE.OctahedronGeometry(.32),new THREE.MeshBasicMaterial({color:0x83ffdd,toneMapped:false}));
  n.rayo=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,17,8),new THREE.MeshBasicMaterial({color:0x83ffdd,transparent:true,opacity:.26,depthWrite:false}));
  root.add(n.tren,n.marca,n.baliza,n.rayo);
  // Un único foco de proximidad para la farola, el coche o el andén más cercano.
  if(w.q>0){n.reflejo=new THREE.PointLight(0xff7332,0,9);root.add(n.reflejo);}
  n.luz=new THREE.SpotLight(0xfff2d6,65,24,.4,.68,1.4);
  root.add(n.luz,n.luz.target);
  if(w.q===2){
    n.luz.castShadow=true;n.luz.shadow.mapSize.set(512,512);
    n.luz.shadow.bias=-.0007;n.luz.shadow.normalBias=.035;
    n.luz.shadow.camera.near=.25;
    n.solSombra=sc.children.find(o=>o.isDirectionalLight)?.shadow;
    if(n.solSombra){n.solSombra.autoUpdate=false;n.solSombra.needsUpdate=true;}
    n.cubos.geometry.addEventListener('dispose',()=>n.luz.shadow.dispose());
  }
  n.sol=sc.children.find(o=>o.isDirectionalLight);
  n.cielo=sc.children.find(o=>o.isHemisphereLight);
  n.focos=sc.children.filter(o=>o.geometry?.attributes.bake);
  n.neon=sc.children.filter(o=>o.geometry?.attributes.sz&&!o.geometry.attributes.col);
  n.base=sc.fog?.color.clone();
  n.farolas=w.lights.filter(l=>Math.abs(l.y-4.2)<.01||l.y<0);
  n.lluvia=lluvia(g);root.add(n.lluvia);
  n.charcos=new THREE.InstancedMesh(new THREE.CircleGeometry(1,18),new THREE.MeshStandardMaterial({color:0x394251,roughness:.08,metalness:.65}),8);
  const a=new THREE.Object3D();
  for(let i=0;i<8;i++){
    const s=i<4?1:-1;
    a.position.set(s*[-26,4,0,34][i%4],.033,s*[.2,-28,19,5][i%4]);
    a.rotation.set(-PI/2,0,i*1.1);a.scale.set(1.7,.67,1);a.updateMatrix();n.charcos.setMatrixAt(i,a.matrix);
  }
  root.add(n.charcos);
  if(typeof document!=='undefined')avisos(n);

  n.eclipse=anillo(6,0xff683a);n.eclipse.material.fog=false;
  n.eclipse.add(new THREE.Mesh(new THREE.CircleGeometry(5.65,48),new THREE.MeshBasicMaterial({color:0x0b0913,fog:false,side:THREE.DoubleSide})));
  root.add(n.eclipse);
  if(typeof document!=='undefined'){
    const hud=document.getElementById('hud');
    if(hud){
      document.getElementById('zn')?.remove();
      const el=n.hud=document.createElement('div');el.id='zn';
      el.style.cssText='position:absolute;right:20px;top:18px;max-width:28vw;white-space:pre-line;text-align:right;font:600 clamp(12px,1vw,17px)/1.44 var(--ui);font-variant-numeric:tabular-nums;color:#cef6ff;padding:5px 10px;border-right:2px solid #68dcd6;background:linear-gradient(90deg,transparent,#081121db 38%)';
      hud.append(el);
    }
  }
  return n;
}
// Avisos sobre las caras exteriores de los dos autobuses. Se reutiliza el mismo lienzo.
function avisos(n){
  const t=canvasTex(768,158,(ctx,w,h)=>{
    ctx.fillStyle='#182328';ctx.fillRect(0,0,w,h);ctx.fillStyle='#d6623a';ctx.fillRect(0,0,136,h);
    ctx.fillStyle='#f9ead2';ctx.fillRect(27,65,81,27);ctx.fillRect(54,38,27,81);
    ctx.font='700 54px "Saira Condensed", sans-serif';ctx.fillText('PUESTO MÉDICO  /  04',160,69);
    ctx.fillStyle='#e99c65';ctx.font='600 35px Saira, sans-serif';ctx.fillText('EVACUADO  ·  NO ENTRÉIS AL METRO',160,125);
    const az=rng(182);
    for(let i=0;i<520;i++){ctx.fillStyle=az()>.5?'#15120f66':'#eadecd44';ctx.fillRect(az()*w,az()*h,az()*13,az()*3);}
  });
  const a=new THREE.Mesh(new THREE.PlaneGeometry(4.5,.9),new THREE.MeshStandardMaterial({map:t}));
  for(const s of [-1,1]){const o=s>0?a:a.clone();o.position.set(.25*s,1.92,-41.2*s);o.rotation.y=-PI/2*s;n.root.add(o);}
  a.geometry.addEventListener('dispose',()=>{a.material.dispose();t.dispose();});
}
function lluvia(g){
  const N=[100,260,480][g.w.q]||100,a=new Float32Array(6*N),az=rng(881);
  for(let i=0;i<a.length;i+=6){
    a[i]=az()*48-24;a[i+1]=az()*18;a[i+2]=az()*48-24;
    a[i+3]=a[i]+.07;a[i+4]=a[i+1]-.57;a[i+5]=a[i+2];
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(a,3));
  const o=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xadcfff,transparent:true,opacity:.26,depthWrite:false}));
  o.frustumCulled=false;return o;
}
// Al cambiar de ronda solamente, desvanece la iluminación precalculada de los edificios.
function apagon(n,si){
  if(n.apagon===si)return;
  n.apagon=si;
  for(const m of n.focos){
    const a=m.geometry.attributes.bake;
    if(si){m.userData.luzNoche=a.array.slice();a.array.fill(0);}
    else if(m.userData.luzNoche){a.array.set(m.userData.luzNoche);delete m.userData.luzNoche;}
    a.needsUpdate=true;
  }
  for(const m of n.neon)m.visible=!si;
  if(si)n.lin=true;
}
function clima(g,n,dt,tick){
  const r=g.z.ronda,w=g.w,sc=w.scene,p=g.cam.position,t=g.z.t;
  const rojo=r>=16||n.ev===2,negro=n.ev===1,llueve=r>=11&&r<=15;
  apagon(n,negro);
  const flash=llueve&&t%12<.22?1-t%12/.22:0;
  if(n.sol){n.sol.intensity=negro?.12:r>=21?1:w.def.sunI+flash*6;n.sol.color.set(rojo?0xff927d:w.def.sunC);}
  if(n.cielo)n.cielo.intensity=negro?.21:w.def.luz[2]+flash;
  sc.backgroundIntensity=negro?.11:r>=21?.42:1+flash;
  sc.environmentIntensity=w.def.envI*(negro?.14:1);
  if(sc.fog){
    sc.fog.color.set(negro?0x0a0c15:n.ev===5?0x222334:rojo?0x592c40:n.base);
    sc.fog.density=-Math.abs(n.ev===5?.056:negro?.034:r>5?.017:w.def.fog[1]*.8);
  }
  n.eclipse.visible=r>20;
  if(n.eclipse.visible){n.eclipse.position.copy(p).add(V(50,55,-45));n.eclipse.lookAt(p);}
  n.luz.position.copy(p);n.luz.target.position.copy(p).add(g.cam.getWorldDirection(V()));
  // de cerca alumbra menos: si no, con el resplandor deja la pared en blanco
  // se mide en el centro y en los bordes del haz (antes solo el centro: una estanteria o un zombi a un lado quedaban blancos)
  const c=g.cam.position,m=g.cam.matrixWorld.elements;let lejos=9;for(const[a,b]of[[0,0],[.3,0],[-.3,0],[0,.22],[0,-.22]]){const dx=-m[8]+m[0]*a+m[4]*b,dy=-m[9]+m[1]*a+m[5]*b,dz=-m[10]+m[2]*a+m[6]*b,l=Math.hypot(dx,dy,dz);lejos=Math.min(lejos,g.w.ray(c.x,c.y,c.z,dx/l,dy/l,dz/l,9));}
  const meta=n.lin&&g.p.alive?7*Math.max(.12,Math.pow(lejos/9,1.4)):0;n.luz.decay=1;
  n.luz.intensity+=(meta-n.luz.intensity)*Math.min(1,dt*12);
  if(n.luz.castShadow&&n.lin&&g.R?.shadowMap&&t>=(n.proximaSombra||0)){
    n.proximaSombra=t+.08;
    for(const e of g.zvivos)for(const m of e.ch.meshes)m.castShadow=e.alive&&e.pos.distanceToSquared(p)<400;
    g.R.shadowMap.needsUpdate=true;
  }
  if(tick)n.techo=p.y<0||w.ray(p.x,p.y,p.z,0,1,0,20)<20;
  n.charcos.visible=r>=11;
  n.lluvia.visible=llueve&&!n.techo;
  if(n.lluvia.visible){
    const b=n.lluvia.geometry.attributes.position,a=b.array;
    n.lluvia.position.set(p.x,0,p.z);
    for(let i=1;i<a.length;i+=6){a[i]=(a[i]+18-dt*18)%18;a[i+3]=a[i]-.57;}
    b.needsUpdate=true;
  }
  if(!tick)return;
  if(llueve&&t%12<.17){g.fx.bolt(V(8,40,-32),V(8,0,-32));sfx.boom(V(8,0,-32));}
  let dLuz=14;
  if(n.reflejo)n.reflejo.intensity=0;
  if(!negro)for(const l of n.farolas){
    const dist=Math.hypot(p.x-l.x,p.y-l.y,p.z-l.z);
    if(dist>19||(p.y<0)!==(l.y<0))continue;
    if(n.reflejo&&dist<dLuz){
      dLuz=dist;n.reflejo.position.set(l.x,l.y,l.z);
      n.reflejo.color.set(l.y<0?0xff302a:0xffcb82);n.reflejo.intensity=l.y<0?6+4*Math.sin(t*4):Math.sin(t*7+l.z)>.78?0:12;
    }
    if(l.y<0||Math.sin(t*7+l.z)> .78)g.fx.spark.add(l.x,l.y,l.z,0,0,0,l.y<0?2.4:2,l.y<0?.08:1,.25,.6,.75,.22);
    if(Math.random()<.028)g.fx.spark.add(l.x,l.y,l.z,.3,-1,0,2,1.6,.7,.9,.09,.75,9);
  }
  if(!n.techo){
    if(r>5)g.fx.smoke.add(p.x+rand(-13,13),.27,p.z+rand(-13,13),1,0,.3,.25,.26,.34,.12,3,3,0,.75);
    if(rojo)for(let i=0;i<5;i++)g.fx.spark.add(p.x+rand(-8,8),p.y+rand(1,5),p.z+rand(-8,8),.6,-1,.3,2,.4,.08,.56,.035,3);
  }
  coches.forEach(({pos},i)=>{
    if((n.coches&1<<i||i===1||i===10)&&p.distanceToSquared(pos)<650){
      if(n.reflejo&&p.y>0&&p.distanceTo(pos)<dLuz){
        dLuz=p.distanceTo(pos);n.reflejo.position.copy(pos).y+=1.2;
        n.reflejo.color.set(0xff721d);n.reflejo.intensity=rand(16,25);
      }
      g.fx.spark.add(pos.x+.4,pos.y+.4,pos.z,rand(-.4,.4),1.2,0,2,.62,.08,.8,1,.65,0,-.8);
      g.fx.smoke.add(pos.x,pos.y+.9,pos.z,.35,1.5,0,.09,.08,.1,.56,.76,2,0,.65);
    }
  });
}
const temp=new THREE.Object3D(),color=new THREE.Color();
function pieza(m,p,x,y,z,a,b,c,t){
  temp.position.set(p.x+x,p.y+y,p.z+z);temp.scale.set(a,b,c);temp.updateMatrix();
  m.setMatrixAt(m.count,temp.matrix);m.setColorAt(m.count++,color.set(t));
}
function dibuja(g,n){
  const m=n.cubos,l=n.led,t=g.z.t;
  m.count=l.count=0;
  for(const a of n.fijas){
    const p=a.pos;
    if(!g.z.abre.has(zona(p.x,p.y,p.z))||p.distanceTo(g.p.pos)>35)continue;
    pieza(m,p,0,.49,0,.28,.98,.28,0x40516a);
    pieza(m,p,0,.99,0,.56,.4,.42,0x223447);
    pieza(l,p,0,1.22,0,.51,.08,.38,a.cd>0?0x8c4855:EQUIPO[a.k][4]);
    pieza(l,p,0,1.48+Math.sin(t*3)*.06,0,.1,.1,.1,EQUIPO[a.k][4]);
  }
  // Camillas y botiquines de los autobuses de evacuación.
  for(const s of [-1,1]){
    const p=V(-1.1*s,0,-41.2*s);
    if(g.p.pos.distanceToSquared(p)>1200)continue;
    pieza(m,p,0,.51,0,.83,.16,2,0x939c94);pieza(m,p,0,.68,s*.62,.71,.18,.44,0xd3cabb);
    for(const z of [-.8,.8])pieza(m,p,0,.24,z,.54,.48,.12,0x354354);
    pieza(m,p,0,.81,-.44,.45,.43,.62,0x9f4e37);pieza(l,p,0,1.04,-.44,.31,.035,.11,0xf2e5ce);pieza(l,p,0,1.04,-.44,.1,.036,.34,0xf2e5ce);
  }
  // Papeles que el viento arrastra por la avenida, agrupados con los mandos.
  for(let i=0;i<9;i++){
    const p=V((t*1.8+i*12)%90-45,.08+.11*Math.abs(Math.sin(t*3+i)),Math.sin(i*9+t*.43)*2.1);
    if(Math.abs(p.x)>6)pieza(m,p,0,0,0,.22,.012,.33,0xcac0a6);
  }
  n.tren.visible=false;
  for(const a of n.armas){
    const p=a.pos,k=a.k,c=EQUIPO[k][4];
    if(k===4){n.tren.visible=true;n.tren.position.set(33-a.t*17,-4.65,1.85);}
    if(k===5)for(let i=0;i<3;i++)pieza(m,p,0,.25+i*.36,0,3,.22,.21,0xc88456);
    if(k===2)pieza(m,p,0,1.38,0,.22,.21,1,0x566879);
    if(k>=5)pieza(l,p,0,.12,0,.42,.14,.42,c);
    if(k!==4)pieza(l,p,0,.08,0,k===5?3:.6,.04,.6,c);
  }
  coches.forEach(({pos,giro},i)=>{
    if(!(n.coches&1<<i)&&g.p.pos.distanceToSquared(pos)<400)
      pieza(l,pos,0,.07,0,giro?1.86:.25,.11,giro?.25:1.86,0xff653e);
  });
  if(n.mis||n.ex){
    const p=objetivo(g,n);
    if(n.mis===1||n.mis===2){
      pieza(m,p,0,.4,0,1.35,.8,.82,0x354552);
      for(const x of [-.5,.5])pieza(m,p,x,.41,0,.13,.86,.89,0xb9975e);
      pieza(l,p,0,.63,0,.67,.085,.84,0x83ffdd);
      if(n.mis===1)for(let i=0;i<6;i++)pieza(m,p,-.3+.12*i,.3,0,.06,.33,.85,0x1d242f);
    }else if(n.mis===4){
      const y=1.95+Math.sin(g.t*3)*.14;
      pieza(m,p,0,y,0,.65,.25,.49,0x3f5069);
      for(const x of [-1,1]){
        pieza(m,p,0,y,x*.31,1.32,.11,.14,0x637b84);
        for(const z of [-1,1])pieza(l,p,z*.6,y+.13,x*.31,.33,.03,.33,0x8befd6);
      }
    }else if(n.ex){
      for(const x of [-1,1])for(const z of [-1,1]){
        pieza(m,p,x*5,.25,z*5,.16,.5,.16,0x995024);
        pieza(l,p,x*5,.58,z*5,.15,.25,.15,0xffbb4a);
      }
    }else if(n.mis===3)for(let i=0;i<10;i++){
      const h=.55+Math.sin(t*2+i)*.3;
      pieza(m,p,Math.sin(i)*1.1,h*.5,Math.cos(i)*1.1,.42,h,.43,0x722438);
      pieza(l,p,Math.sin(i)*1.1,h,Math.cos(i)*1.1,.16,.12,.16,0xff5066);
    }
  }
  for(const o of[m,l]){o.instanceMatrix.needsUpdate=true;if(o.instanceColor)o.instanceColor.needsUpdate=true;}
}
function objetivo(g,n){
  if(n.ex>0)return V(0,0,30);
  const [x,z]=SITIOS[n.i];
  if(n.mis===4)return V(5,0,15+n.pro);
  return V(x,0,z);
}
function pintarMeta(g,n){
  const on=!!(n.ex||n.mis),p=objetivo(g,n);
  n.rayo.visible=n.marca.visible=n.baliza.visible=on;
  if(!on)return;
  if(n.mis===5&&Math.floor(g.z.t*10)!==n.nube){
    n.nube=Math.floor(g.z.t*10);
    g.fx.smoke.add(p.x+rand(-4,4),.15,p.z+rand(-4,4),.15,.42,0,.3,.64,.26,.25,1.8,2,0,.55);
  }
  const c=n.ex?0xffbe5b:n.mis===3?0xff6a86:0x83ffdd;
  for(const m of[n.marca,n.baliza,n.rayo])m.material.color.set(c);
  n.rayo.position.copy(p).y=8.5;
  n.marca.position.copy(p).y=.09;n.marca.scale.setScalar(n.ex?8:n.mis===2?2.3:n.mis===3?7:5);
  n.baliza.position.copy(p).y=(n.mis===4?2.55:1.55)+Math.sin(g.t*3)*.14;n.baliza.rotation.y=g.t;
}
function detona(g,n,p,by){
  sfx.boom(p);g.fx.boom(p,false);
  if(!host(g))return;
  send(g,{a:'boom',p:p.toArray()});
  for(const e of g.z.vivos||[])if(e.alive&&e.pos.distanceTo(p)<6&&g.w.los(arriba(p,.8),arriba(e.pos)))
    g.damage(e,e.max*(e.jefe?.09:1.4),by,false,p,{name:'Mina explosiva'},by.rem);
}
function activar(g,n,k,i,by){
  const q=n.fijas[i];
  if(!by.alive||!EQUIPO[k]||n.armas.length>=8||g.z.historia?.arena)return false;
  if(i>=0?(!q||q.k!==k||q.cd>0||!dentro(by.pos,q.pos,3.8)):!MOVILES.includes(k))return false;
  const pos=q?q.pos:by.pos.clone();
  if(!q){
    const h=g.w.ray(pos.x,pos.y+.3,pos.z,0,-1,0,3);
    if(h>=3)return false;
    pos.y+=.3-h;
  }
  if(q)q.cd=EQUIPO[k][2]+35;
  n.armas.push({k,pos,t:EQUIPO[k][2],by});n.fo=0;sfx.buy();return true;
}
function defensas(g,n,dt,tick){
  for(const q of n.fijas)q.cd=Math.max(0,q.cd-dt);
  for(const a of n.armas){
    const p=a.pos,k=a.k,[nombre,,duracion,radio]=EQUIPO[k];
    a.t-=dt;
    if(k===4&&a.t>0&&a.t<3.75&&tick)sfx.step(V(33-a.t*17,-4,1.85),2);
    if(k===1&&tick)for(let i=-4;i<=4;i++)g.fx.spark.add(p.x+i,p.y+.13,p.z,0,2.4,0,2,.61,.09,.9,1.25,.65,0,-1.2);
    if((k===7||k===3)&&tick&&Math.ceil(a.t)!==a.rep){a.rep=Math.ceil(a.t);sfx.click(k===3?750:1700,.9,p);}
    let disparo=false;
    for(const e of g.z.vivos){
      if(!e.alive||e.sube>0)continue;
      if(k===4){
        if(!host(g)||a.t>3.75||e.tren===a||Math.abs(e.pos.x-(33-a.t*17))>4.5||e.pos.y>-3||Math.abs(e.pos.z-1.85)>3.4)continue;
        e.tren=a;
      }else if(!dentro(e.pos,p,radio))continue;
      if(k===3||k===7){
        if(host(g)&&!e.jefe&&g.w.los(arriba(p),arriba(e.pos))){e.go=p;e.nx=.11;e.ac=Math.max(.15,e.ac);}
        continue;
      }
      if(k===5){if(host(g)&&!e.jefe){e.lastHit=g.t;e.nx=.12;e.go=null;}continue;}
      if(k===6){
        if(host(g)&&a.t<duracion-.5){a.t=0;detona(g,n,arriba(p,.35),a.by);n.fo=0;break;}
        continue;
      }
      if(k!==4&&!tick||k===1&&Math.abs(e.pos.z-p.z)>1.7||k===2&&disparo)continue;
      if(k===0)g.fx.bolt(arriba(p,.4),arriba(e.pos));
      if(k===2){
        if(!g.w.los(arriba(p,1.5),arriba(e.pos)))continue;
        disparo=true;g.fx.tracer(arriba(p,1.5),arriba(e.pos));sfx.click(880,.65,p);
      }
      if(host(g))g.damage(e,e.max*(k===4?1.2:k===2?.32:.18)*(e.jefe?.05:1),a.by,false,p,{name:nombre,sil:true},a.by.rem);
    }
  }
  n.armas=n.armas.filter(a=>a.t>0);
}
// fuera: eventos que ya no salen (el 1, el apagón, se quitó porque no gustaba)
function baraja(n,clave,total,fuera=[]){
  if(!n[clave].length){
    const a=Array.from({length:total},(_,i)=>i+1).filter(i=>!fuera.includes(i));
    for(let i=a.length-1;i;i--){const j=Math.floor(rand(i+1));[a[i],a[j]]=[a[j],a[i]];}
    n[clave]=a;
  }
  return n[clave].pop();
}
function ronda(g,n){
  const z=g.z,r=n.r=z.ronda;n.fo=0;
  n.ev=r>=3&&r%2===1&&r%5&&!n.ex?baraja(n,'baraja',7,[1]):0;
  if(n.ev===3){z.por=Math.ceil(z.por*1.55);z.total=z.por;}
  if(r>=2&&r%3===2&&r%5!==0&&!n.ex&&!n.mis){
    n.mis=baraja(n,'objetivos',5);n.i=Math.floor(rand(4));n.pro=0;n.inicio=r;n.ult=new Set();
  }
  if(n.mis&&r>=n.inicio+3)n.mis=0;
  if(n.oferta&&r>n.oferta+1)n.oferta=0;
}
function evento(g,n){
  const z=g.z;
  if(z.pausa>0){n.ev=0;return;}
  if(n.ev===2)z.pot.oro=Math.max(z.pot.oro||0,.25);
  if(n.ev===3||n.ev===4||n.ex)z.cad=Math.min(z.cad,n.ev===3?.24:.42);
  if(!n.ev)return;
  for(const e of z.vivos){
    if(e.jefe||e.historia)continue;
    if(n.ev===7){e.gr=3;e.sd=-1;continue;}
    if(e.noche)continue;e.noche=true;
    if(n.ev===2)e.v*=1.24;
    if(n.ev===3){e.hp*=.55;e.max*=.55;e.v*=1.1;}
    if(n.ev===4&&e.ni%3===0){e.v=Math.max(e.v,5.9);e.dm*=1.15;g.fx.bolt(arriba(e.pos,5),e.pos);}
    if(n.ev===6){g.fx.baja('vacio',e.pos);send(g,{a:'portal',p:e.pos.toArray()});}
  }
}
function recompensa(g){
  Z.paga(g,900);sfx.charge();g.ui.toast('Objetivo completado · +900 ◈');g.z.noche.mis=0;
}
function fin(g){
  g.z.victoria='Evacuación completada';g.z.evacuado=true;Z.paga(g,3000);Z.fin(g);
}
function solicitar(g,n){
  if(!n.oferta||n.ex||g.z.historia?.arena||g.z.vivos.some(e=>e.historia))return;
  n.ex=90;n.oferta=n.mis=n.ev=0;n.fo=0;
  g.ui.toast('Evacuación · Resiste 90 s en la avenida sur');
}
function misiones(g,n,dt){
  const z=g.z,ps=gente(g),p=objetivo(g,n),k=n.mis;
  if(z.ronda>=10&&z.ronda%5===0&&z.pausa>0&&!n.ex&&n.ofrecida!==z.ronda){
    n.ofrecida=n.oferta=z.ronda;n.fo=0;
  }
  if(n.ex){
    // Reponer oleadas sin incrementar la ronda durante la defensa final.
    if(!(z.pausa>0))z.por=Math.max(z.por,12);
    if(ps.some(o=>dentro(o.pos,p,8)))n.ex=Math.max(0,n.ex-dt);
    if(!n.ex){send(g,{a:'fin'});fin(g);return true;}
  }else if(k){
    if(k===3){
      for(const e of g.ents)if(e.z&&!e.alive&&!n.ult.has(e.ni)&&dentro(e.pos,p,7)){n.ult.add(e.ni);n.pro++;}
    }else if(ps.some(o=>dentro(o.pos,p,k===2?2.3:5))){
      n.pro+=k===2?1:k===4?dt*1.35:dt;
      if(k===5)for(const e of z.vivos)if(!e.jefe&&dentro(e.pos,p,10))e.ac=Math.min(e.ac,.35);
    }
    if(n.pro>=META[k]){send(g,{a:'premio'});recompensa(g);n.fo=0;}
  }
  return false;
}
function controles(g,n,dt){
  const pulso=k=>{const h=!!g.keys[k],b=h&&!n.ant[k];n.ant[k]=h;return b&&g.p.alive&&!g.p.caido;};
  if(pulso('KeyL')){n.lin=!n.lin;sfx.click();}
  if(pulso('KeyJ')){n.elige=(n.elige+1)%MOVILES.length;n.detalle=g.t+5;}
  if(pulso('KeyX')&&n.oferta){
    if(host(g))solicitar(g,n);else send(g,{a:'x'});
  }
  const i=n.fijas.findIndex(q=>dentro(q.pos,g.p.pos,2.4)&&g.z.abre.has(zona(q.pos.x,q.pos.y,q.pos.z)));
  const q=n.fijas[i],k=q?q.k:MOVILES[n.elige],[nombre,precio]=EQUIPO[k];
  n.cd-=dt;
  if(pulso('KeyK')&&!n.pend&&n.cd<=0){
    n.detalle=g.t+5;
    if(q?.cd>0)g.ui.toast('Defensa en recarga');
    else if(g.z.oro<precio)g.ui.toast('Te faltan '+(precio-g.z.oro)+' de oro');
    else if(host(g)){
      if(activar(g,n,k,i,g.p)){g.z.oro-=precio;n.cd=.7;}
      else g.ui.toast('No puedes colocar más defensas aquí');
    }else{
      n.pend=++n.serie;n.reserva=precio;g.z.oro-=precio;send(g,{a:'usar',i,k,s:n.pend});
    }
  }
  if(!n.hud)return;
  const lineas=[];
  if(n.ev)lineas.push(EVENTOS[n.ev]);
  if(n.ex||n.mis){
    const p=objetivo(g,n),k=n.mis;
    const ang=Math.atan2(g.p.pos.x-p.x,g.p.pos.z-p.z);
    const dir=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round((g.p.yaw-ang)/(PI/4))+16)%8];
    const tarea=n.ex?'Evacuación · '+Math.ceil(n.ex)+' s':OBJ[k]+(k===2?'':' · '+Math.floor(n.pro)+'/'+META[k]+(k===4?' m':k===3?' bajas':' s'));
    lineas.push(tarea+'  '+dir+' '+Math.round(p.distanceTo(g.p.pos))+' m');
  }
  if(n.oferta)lineas.push('[X] Solicitar evacuación');
  if(q||n.elige!==0||g.z.t<16||n.detalle>g.t||!lineas.length)
    lineas.push(q?.cd>0?nombre+' · '+Math.ceil(q.cd)+' s':'[K] '+nombre+' · '+precio+' ◈'+(q?'':'   [J] Cambiar'));
  if(g.z.t<16||!n.lin)lineas.push('[L] Linterna · '+(n.lin?'Sí':'No'));
  if(!lineas.length)lineas.push('[J] Defensas · [L] Linterna');
  const msg=lineas.join('\n');
  if(n.hud.textContent!==msg)n.hud.textContent=msg;
}
function foto(g,n){
  send(g,{a:'foto',ev:n.ev,ex:n.ex,of:n.oferta,m:n.mis,i:n.i,p:n.pro,c:n.coches,
    f:n.fijas.map(q=>q.cd),d:n.armas.map(a=>[a.k,a.t,...a.pos.toArray()])});
}
function recibir(n,m){
  if(![m.ev,m.ex,m.of,m.m,m.i,m.p,m.c].every(Number.isFinite)||!Array.isArray(m.f)||!Array.isArray(m.d))return;
  n.ev=EVENTOS[m.ev]?m.ev:0;n.mis=OBJ[m.m]?m.m:0;n.i=SITIOS[m.i]?m.i:0;
  n.ex=clamp(m.ex,0,90);n.oferta=m.of;n.pro=clamp(m.p,0,60);n.coches=m.c|0;
  n.fijas.forEach((q,i)=>{if(Number.isFinite(m.f[i]))q.cd=m.f[i];});
  n.armas=m.d.slice(0,8).filter(a=>Array.isArray(a)&&a.length===5&&a.every(Number.isFinite)&&EQUIPO[a[0]]).map(([k,t,x,y,z])=>({k,t,pos:V(x,y,z)}));
}
function coche(g,n,i,by){
  if(!Number.isInteger(i)||!coches[i]||n.coches&1<<i)return;
  n.coches|=1<<i;n.fo=0;detona(g,n,coches[i].pos,by);
}
export const Noche={
  impacto(g,p){
    const n=g.z?.noche;if(!n||g.z.historia?.arena||g.state!=='play')return;
    const i=coches.findIndex(({pos,giro})=>Math.abs(p.y-pos.y)<.8&&Math.abs(p.x-pos.x)<(giro?.97:2.24)&&Math.abs(p.z-pos.z)<(giro?2.24:.97));
    if(i<0||n.coches&1<<i)return;
    if(host(g))coche(g,n,i,g.p);else send(g,{a:'coche',i});
  },
  rx(g,R,m){
    if(!g.z||!g.net||g.state!=='play')return;
    if(g.z.historia?.arena&&m.a!=='pago'&&m.a!=='usar')return;
    const n=g.z.noche||iniciar(g);
    if(net.host){
      if(m.a==='usar'&&Number.isInteger(m.s)&&Number.isInteger(m.i)&&Number.isInteger(m.k)&&m.i>=-1&&m.i<n.fijas.length){
        const ok=activar(g,n,m.k,m.i,R);send(g,{a:'pago',s:m.s,ok});
      }
      if(!R.alive)return;
      if(m.a==='x')solicitar(g,n);
      if(m.a==='coche')coche(g,n,m.i,R);
    }else{
      if(m.a==='foto')recibir(n,m);
      if(m.a==='pago'&&n.pend&&m.s===n.pend){
        if(!m.ok){g.z.oro+=n.reserva;g.ui.toast('Defensa no disponible');}else sfx.buy();
        n.pend=0;n.cd=.7;
      }
      if(m.a==='premio')recompensa(g);
      if(m.a==='fin')fin(g);
      if(Array.isArray(m.p)&&m.p.length===3&&m.p.every(Number.isFinite)){
        const p=V(...m.p);
        if(m.a==='boom')detona(g,n,p);
        if(m.a==='portal')g.fx.baja('vacio',p);
      }
    }
  },
  update(g,dt){
    const z=g.z,n=z.noche||iniciar(g);
    if(z.historia?.arena){
      if(n.hud)n.hud.hidden=true;
      if(n.root.visible){
        apagon(n,false);n.root.visible=false;
        if(g.w.scene.fog){g.w.scene.fog.color.copy(n.base);g.w.scene.fog.density=.007;}
        if(n.sol)n.sol.intensity=g.w.def.sunI;
        if(n.cielo)n.cielo.intensity=g.w.def.luz[2];
        g.w.scene.environmentIntensity=g.w.def.envI;
      }
      return;
    }
    if(n.hud)n.hud.hidden=false;
    n.root.visible=true;
    const tick=(n.tiempo-=dt)<=0;
    if(tick)n.tiempo=.15;
    if(host(g)){
      if(n.r!==z.ronda)ronda(g,n);
      if(misiones(g,n,dt))return true;
      evento(g,n);
    }else if(n.ev===2)z.pot.oro=Math.max(z.pot.oro||0,.25);
    controles(g,n,dt);
    defensas(g,n,dt,tick);
    if(g.net&&net.host&&(n.fo-=dt)<=0){n.fo=.4;foto(g,n);}
    clima(g,n,dt,tick);dibuja(g,n);pintarMeta(g,n);
    return false;
  }
};
