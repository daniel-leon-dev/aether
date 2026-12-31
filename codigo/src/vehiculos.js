import {avioneta,instrumentos} from './avioneta.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Batalla real: coches, buggies, motos y lanchas. Conduccion sobre el terreno, gasolina, daño y explosion.
// Quien conduce mueve el vehiculo; el resto de asientos van con el. Los bots tambien conducen.
import {THREE,clamp,lerp,damp,angDiff,rand} from './util.js';
import {sfx,bucle} from './audio.js';
import {AGUA} from './isla.js';
import {tanqueModelo} from './tanquemodelo.js';
import {excavadoraModelo} from './excavadoramodelo.js';
import {desgaste} from './desgaste.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),v0=V(),v1=V();
// vmax en m/s; todo: cuanto pierde fuera de carretera (1 nada); cuerpo: altura de la caja de choque
export const TIPOS_V={
  sedan:{n:'Berlina',asientos:4,vmax:31,acel:7.5,giro:1.55,hp:1750,largo:4.4,ancho:1.8,cuerpo:1.05,todo:.72,ruedas:.34},
  todo:{n:'Todoterreno',asientos:4,vmax:28,acel:6.6,giro:1.35,hp:2500,largo:4.5,ancho:2,cuerpo:1.25,todo:.95,ruedas:.42},
  buggy:{n:'Buggy',asientos:2,vmax:30,acel:9,giro:1.9,hp:1375,largo:3.2,ancho:1.8,cuerpo:.9,todo:1,ruedas:.42},
  enduro:{n:'Moto enduro',moto:true,asientos:2,vmax:32,acel:12,giro:2.55,hp:925,largo:2.2,ancho:.8,cuerpo:.9,todo:1,ruedas:.37},
  moto:{n:'Moto deportiva',moto:true,asientos:2,vmax:40,acel:13,giro:2.3,hp:750,largo:2.1,ancho:.75,cuerpo:.8,todo:.69,ruedas:.32},
  pickup:{n:'Camioneta',asientos:4,vmax:29,acel:7,giro:1.35,hp:2250,largo:5.2,ancho:2,cuerpo:1.2,todo:.9,ruedas:.42},
  furgo:{n:'Furgoneta',asientos:4,vmax:26,acel:6.2,giro:1.25,hp:2750,largo:4.8,ancho:2,cuerpo:1.6,todo:.75,ruedas:.38},
  lancha:{n:'Lancha',asientos:4,vmax:23,acel:6,giro:1.1,hp:1500,largo:5,ancho:2.1,cuerpo:.8,todo:1,agua:1},
  // vuela: Espacio sube, Ctrl o C baja; se oye y se ve desde muy lejos
  // tanque: lento y blindado; cañón en la torreta (brtanque.js)
  tanque:{n:'Tanque',tanque:1,asientos:2,vmax:12,acel:3.4,giro:.8,hp:6000,largo:7,ancho:3.4,cuerpo:2.2,todo:1,ruedas:.36},
  // excavadora: lenta, de orugas; tira muros y árboles al pasar y golpea con la cuchara (brexcavadora.js)
  excavadora:{n:'Excavadora',excava:1,orugas:1,asientos:1,vmax:9,acel:3,giro:.95,hp:4200,largo:5.4,ancho:2.6,cuerpo:2.4,todo:1,ruedas:.26},
  heli:{n:'Helicóptero',aire:1,asientos:4,vmax:42,acel:9,giro:1.3,hp:2125,largo:8.6,ancho:2.2,cuerpo:2.1,todo:1,ruedas:.3}
};
// asientos en local: x a la derecha, z hacia delante (el vehiculo mira a +z)
const ASIENTOS={tanque:[[0,.75,2.1],[.45,1.95,-.9]],excavadora:[[-.68,1.75,.15]],heli:[[-.45,.75,1.35],[.45,.75,1.35],[-.45,.75,.1],[.45,.75,.1]],pickup:[[-.45,.45,.45],[.45,.45,.45],[-.5,.75,-1.5],[.5,.75,-1.5]],furgo:[[-.45,.5,.75],[.45,.5,.75],[-.45,.5,-.5],[.45,.5,-.5]],sedan:[[-.42,.25,.1],[.42,.25,.1],[-.42,.25,-.95],[.42,.25,-.95]],todo:[[-.45,.45,.15],[.45,.45,.15],[-.45,.45,-.95],[.45,.45,-.95]],buggy:[[-.4,.2,-.1],[.4,.2,-.1]],enduro:[[0,.61,-.05],[0,.68,-.6]],moto:[[0,.55,-.05],[0,.62,-.6]],lancha:[[-.45,.1,.3],[.45,.1,.3],[-.45,.1,-.9],[.45,.1,-.9]]};
const COLORES={tanque:['#5a6142','#6b6a50','#7d7356'],excavadora:['#e3a51c','#e8b923','#d98f1a'],heli:['#3d4a36','#1f2a33','#b8b2a2'],pickup:['#b5402e','#e8e6e0','#3a4a5c','#6b6f55','#c8a23a'],furgo:['#f2f0e8','#d9c25a','#4a6f9a','#8a8f94','#b23a30'],sedan:['#e8e6e0','#a8281e','#2d4f8a','#5d6266','#3d5a3a','#c8a23a'],todo:['#5a6142','#7d6f4f','#3d4436','#2a2c2a'],buggy:['#e07a1f','#d0b02a','#3a8a5a'],enduro:['#ff6815','#98ce24','#1dbfa8'],moto:['#245aff','#e82925','#e8e6e0'],lancha:['#e8e6e0','#2d4f8a']};

// ---------- modelos ----------
const mats={};const sucio=(m,o)=>o.emissive||o.transparent||(o.roughness??0)>=.85?m:desgaste(m,.55);// los coches de calle, poco sucios
const mt=(c,o={})=>mats[c+JSON.stringify(o)]||(mats[c+JSON.stringify(o)]=sucio(new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:.35,...o}),o));
TIPOS_V.policia={...TIPOS_V.sedan,n:'Patrulla',vmax:38,acel:10,hp:1950};
TIPOS_V.monster={...TIPOS_V.todo,n:'Monster truck',vmax:32,acel:9,hp:3700,ruedas:.86,ancho:2.9,cuerpo:2.25,todo:1};
ASIENTOS.policia=ASIENTOS.sedan;
ASIENTOS.monster=ASIENTOS.todo.map(([x,y,z])=>[x,y+.83,z]);
COLORES.policia=['#101e37'];COLORES.monster=['#ec5125','#9dce32'];
for(const [tipo,n,base,vmax] of [['carrito','Carrito','buggy',10],['choque','Coche de choque','buggy',14],['deportivo','Deportivo','sedan',50],['avioneta','Avioneta','heli',67]]){
  TIPOS_V[tipo]={...TIPOS_V[base],n,vmax,acel:vmax*.55};
  ASIENTOS[tipo]=ASIENTOS[base];COLORES[tipo]=['#ef3325','#19a9e3'];
}
for(const t of ['carrito','choque']){
  Object.assign(TIPOS_V[t],{asientos:1,largo:2,ancho:1.32,ruedas:.2,giro:2.6});
  ASIENTOS[t]=[[0,.38,-.2]];
}
// pintura con barniz: la capa de laca refleja el cielo y da un brillo encima del color, como un coche de verdad
const pintura=(c,o={})=>mats['P'+c+JSON.stringify(o)]||(mats['P'+c+JSON.stringify(o)]=desgaste(new THREE.MeshPhysicalMaterial({color:c,roughness:.42,metalness:.38,clearcoat:.75,clearcoatRoughness:.1,...o}),.5));
// cristal oscuro que refleja el cielo (antes era un azul plano y mate); userData.vidrio: se esconde cuando se rompe
const VIDRIO=()=>mats.vidrio||(mats.vidrio=new THREE.MeshPhysicalMaterial({color:'#1f3a48',roughness:.03,metalness:.25,transparent:true,opacity:.62,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.8,userData:{vidrio:true}})),GOMA=()=>mt('#161616',{roughness:.9,metalness:0}),LLANTA=()=>mt('#8a8c90',{roughness:.35,metalness:.8});
// perfil lateral extruido a lo ancho (x en el largo, y alto)
function perfil(pts,ancho,mat){const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new THREE.ExtrudeGeometry(s,{depth:ancho,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2});g.translate(0,0,-ancho/2);g.rotateY(-Math.PI/2);return new THREE.Mesh(g,mat);}
const acero=mt('#839197',{metalness:.78,roughness:.3}),negro=mt('#21272b'),ambar=mt('#ffa137',{emissive:'#ab4310'});
const faro=mt('#fff6d8',{emissive:'#fff2c8',emissiveIntensity:.6}),piloto=mt('#fa3127',{emissive:'#981108'});
function disco(r,l,m,x,y,z){
  const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,24),m);
  q.rotation.x=Math.PI/2;q.position.set(x,y,z);return q;
}
// Agrupar los detalles fijos del mismo material para no dibujar cada pieza por separado.
function agrupa(g){
  const grupos=new Map();
  for(const o of [...g.children]){
    if(!o.isMesh)continue;
    o.updateMatrix();
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geo.applyMatrix4(o.matrix);geo.deleteAttribute('uv');
    if(!grupos.has(o.material))grupos.set(o.material,[]);
    grupos.get(o.material).push(geo);g.remove(o);
  }
  for(const [m,lista] of grupos)g.add(new THREE.Mesh(mergeGeometries(lista),m));
}
const ruedasBase=new Map();
function rueda(r,w,campo=false){
  const key=r+':'+w+':'+campo;
  if(ruedasBase.has(key))return ruedasBase.get(key).clone();
  const g=new THREE.Group(),eje=new THREE.Group();g.add(eje);
  const anillo=(radio,ancho,m)=>{
    const q=disco(radio,ancho,m,0,0,0);q.rotation.set(0,0,Math.PI/2);eje.add(q);
  };
  const aro=campo?.56:.69;
  anillo(r*.97,w,GOMA());anillo(r*aro,w+.012,acero);anillo(r*(aro-.055),w+.02,negro);
  anillo(r*.21,w+.05,acero);anillo(r*.085,w+.058,negro);
  // Hombros escalonados en tierra y banda central continua en carretera.
  const pasos=campo?18:28;
  for(let i=0;i<pasos;i++){
    const a=i*2*Math.PI/pasos;
    const taco=caja(w*(campo?.76:.94),r*.06,r*(campo?.23:.14),GOMA(),campo?(i%2?1:-1)*w*.12:0,r*.97*Math.cos(a),r*.97*Math.sin(a));
    taco.rotation.x=a;eje.add(taco);
  }
  if(!campo)anillo(r*.992,w*.28,GOMA());
  // Un radio por perno, con el extremo exterior apoyado en el aro.
  const radios=campo?6:5;
  for(let i=0;i<radios;i++){
    const a=i*2*Math.PI/radios;
    const radio=caja(w+.034,r*(aro-.18),r*(campo?.14:.093),acero,0,r*(aro+.14)*.5*Math.cos(a),r*(aro+.14)*.5*Math.sin(a));
    radio.rotation.x=a;eje.add(radio);
    const tornillo=disco(r*.034,w+.056,negro,0,r*.145*Math.cos(a),r*.145*Math.sin(a));
    tornillo.rotation.set(0,0,Math.PI/2);eje.add(tornillo);
  }
  agrupa(eje);ruedasBase.set(key,g);return g.clone();
}
function detalles(g,t,T,c,variante){
  const L=T.largo/2,A=T.ancho/2,alto=t==='todo';
  for(const s of [-1,1]){
    if(t==='sedan'||alto){
      // Aletines, juntas de puertas y ópticas traseras.
      for(const z of [L-.85,-L+.8]){
        const arco=new THREE.Mesh(new THREE.TorusGeometry(T.ruedas+.055,alto?.056:.036,6,16,Math.PI),negro);
        arco.rotation.y=Math.PI/2;arco.position.set(s*(A+.057),T.ruedas,z);g.add(arco);
      }
      for(const z of [-.89,-.46,.79])g.add(caja(.012,alto?.61:.42,.014,negro,s*(A+.05),alto?.8:.63,z));
      g.add(caja(.22,.045,.04,ambar,s*A*.74,alto?1.04:.79,-L-.065),
        caja(.21,.045,.04,piloto,s*A*.75,.4,-L-.157));
      const y=alto?1.15:.88,h=alto?1.88:1.43,x=s*(A-.02);
      g.add(tubo([x,y,L-1.23],[x,h,L-(alto?1.6:2)],.052,c),
        tubo([x,y,-.46],[x,h,-.46],.065,negro),
        tubo([x,y,-L+(alto?.37:.69)],[x,h,-L+(alto?.45:1.1)],.075,c),
        caja(.08,.075,L*2-2.69,negro,s*(A+.045),.46,0),
        caja(.2,.13,.17,negro,s*(A+.12),y+.08,.61),
        caja(.07,.1,.07,acero,s*(A+.16),y+.08,.51),
        caja(.14,.1,.06,ambar,s*A*.89,alto?.85:.62,L+.075));
      for(const z of [-1.25,-.28])g.add(caja(.045,.054,.21,acero,s*(A+.06),y-.13,z));
      if(s===1)for(const z of [-L-.08,L+.09])g.add(caja(A*1.95,.15,.13,negro,0,.4,z));
      if(alto)g.add(tubo([s*.72,2,-1.7],[s*.72,2,.56],.045,negro),caja(.16,.09,1.76,acero,s*1.02,.35,0));
    }else if(t==='buggy'){
      for(let j=0;j<5;j++)g.add(caja(.34,.026,.13,acero,s*.19,.75+j*.05,-1.32));
      g.add(tubo([s*.58,.79,-1.27],[-s*.52,1.52,-.89],.035,acero),
        tubo([s*.57,.76,.82],[s*.57,.76,-1.27],.05,negro),
        disco(.13,.11,negro,s*.46,.74,1.48),disco(.105,.12,faro,s*.46,.74,1.49),
        caja(.18,.09,.08,piloto,s*.43,.68,-1.42));
      for(const z of [-1.05,1.05])g.add(tubo([0,.36,z],[s*.9,.42,z],.085,acero),tubo([s*.46,.96,z*.72],[s*.84,.4,z],.06,ambar));
    }else if(T.moto){
      g.add(disco(.065,.24,acero,s*.2,.68,-.91),disco(.048,.25,negro,s*.2,.68,-.92),
        caja(.06,.046,.07,ambar,s*.16,.86,-.87));
      g.add(tubo([s*.12,.34,.78],[s*.12,1.12,.51],.034,acero),
        tubo([s*.13,.34,-.72],[s*.13,.48,.18],.043,negro),
        tubo([s*.2,.45,-.08],[s*.2,.66,-.91],.061,acero),
        tubo([s*.25,1.08,.55],[s*.37,1.27,.53],.014,acero),
        caja(.14,.09,.05,negro,s*.37,1.27,.53));
    }else if(t==='lancha'){
      g.add(caja(.1,.07,3.54,negro,s*1.084,.5,-.68),
        caja(.08,.07,.15,s>0?piloto:mt('#17d797',{emissive:'#007949'}),s*.96,1.02,1.1));
      g.add(tubo([s*.96,.91,-2.36],[s*.96,.91,1.16],.1,negro),
        tubo([s*.96,.91,1.16],[0,.91,2.64],.09,negro),
        tubo([s*.85,.91,1.2],[s*.85,1.24,1.2],.03,acero),
        tubo([s*.85,1.24,1.2],[0,1.24,2.52],.035,acero),
        tubo([s*.78,1.33,.95],[s*.78,.92,.05],.035,acero));

    }
  }
  if(t==='sedan'||alto){
    const y=alto?.9:.67;
    g.add(caja(.81,.25,.08,negro,0,y,L+.08),caja(.46,.13,.04,acero,0,.59,-L-.09));
    for(let i=-1;i<=1;i++)g.add(caja(.74,.023,.02,acero,0,y+i*.075,L+.13));
    if(alto){
      for(const z of [-1.53,-.82,-.11,.48])g.add(caja(1.56,.075,.08,negro,0,1.98,z));
      g.add(disco(.41,.25,GOMA(),0,1.19,-L-.2),disco(.24,.27,acero,0,1.19,-L-.21));
    }
  }else if(T.moto){
    g.add(disco(.13,.08,faro,0,.95,.84),caja(.22,.09,.08,piloto,0,.84,-.73),
      perfil([[-.16,.75],[.05,1.03],[.34,1.02],[.48,.78]],.3,c));
  }else if(t==='buggy'){
    for(let i=-2;i<=2;i++)g.add(disco(.082,.1,faro,i*.19,1.62,.12));
    g.add(caja(.83,.27,.39,negro,0,.85,-1.12));
  }else if(t==='lancha'){
    g.add(caja(1.68,.08,.08,acero,0,1.33,.95),caja(.64,.62,.48,negro,0,1.04,-2.55),
      caja(.66,.09,.5,c,0,1.21,-2.55),caja(.38,.4,.4,negro,.42,1.05,.72));
  }
  if(t==='sedan'||alto||t==='buggy'){
    for(const k of [-1,1]){
      g.add(disco(.073,.22,acero,k*.54,.32,-L),disco(.054,.23,negro,k*.54,.32,-L-.01));
      if(t==='buggy')g.add(tubo([k*.59,.77,-.94],[k*.59,1.48,.06],.042,c));
      else{
        g.add(caja(.035,.075,L*2-2.56,negro,k*(A+.055),alto?.81:.61,0),
          caja(.05,.13,.06,acero,k*.56,alto?1.99:variante==='deportivo'?1.04:.75,-L+.28));
        for(const z of [-.99,.1])g.add(caja(.56,.47,.16,negro,k*.42,alto?1.29:1.02,z-.28),
          caja(.31,.21,.15,negro,k*.42,alto?1.62:1.29,z-.28));
      }
    }
    if(variante==='deportivo'){
      g.add(caja(1.95,.07,.29,negro,0,1.22,-1.94),caja(1.88,.075,.22,negro,0,.305,L+.09));
      for(const k of [-1,1]){
        g.add(caja(.045,.19,.34,c,k*.96,1.23,-1.94),caja(.09,.31,.12,negro,k*.56,1.06,-1.94),
          caja(.13,.02,1.07,negro,k*.16,1.53,-.5),caja(.09,.12,2.1,c,k*.98,.35,0));
        const franja=caja(.13,.019,1.06,negro,k*.16,.847,1.65);franja.rotation.x=.122;g.add(franja);
        for(let i=0;i<3;i++)g.add(caja(.05,.13,.22,negro,k*(.12+i*.11),.33,-2.27));
      }
    }else if(variante==='sedan'){
      g.add(caja(1.58,.065,.09,c,0,.923,-2.09),caja(.42,.045,.045,piloto,0,1.39,-1.22));
    }
    if(alto)for(let i=-3;i<=3;i++)g.add(caja(.16,.09,.08,faro,i*.19,2,.56));
  }
  // camioneta y furgoneta: juntas de puertas, manillas, asientos, tubo de escape, estribos y en la furgoneta baca y puerta corredera
  if(t==='pickup'||t==='furgo'){const fur=t==='furgo',top=fur?2.1:1.85;
    for(const k of[-1,1]){
      for(const z of(fur?[L-1.0,L-1.75,-L+.15]:[L-1.32,-.3])){
        const altura=z>0?1.2:top;
        g.add(caja(.012,altura-.55,.014,negro,k*(A+.05),(altura+.55)/2,z));
      }
      g.add(caja(.05,.045,.2,acero,k*(A+.06),1.25,fur?L-1.0:L-1.0),caja(.08,.06,fur?2:1.1,negro,k*(A+.08),.42,fur?-.04:.61));
      g.add(caja(.5,.5,.14,negro,k*.45,1.0,fur?L-1.55:L-1.5),caja(.5,.14,.5,negro,k*.45,.82,fur?L-1.35:L-1.3));
      if(fur)g.add(caja(.012,.05,1.4,acero,k*(A+.05),1.95,-.4),tubo([k*.75,2.18,-L+.4],[k*.75,2.18,L-1.4],.03,negro));}
    if(fur)for(let i=0;i<4;i++)g.add(caja(1.55,.04,.05,negro,0,2.2,-L+.4+i*((L*2-1.8)/3)));
    else g.add(caja(.5,.04,.03,acero,0,1.42,-L+.0));
    g.add(disco(.06,.25,acero,.55,.35,-L+.1));}
  // Detalles de la vista trasera y equipamiento específico.
  if(t==='furgo'||t==='pickup'){
    const fur=t==='furgo',y=fur?1.66:1.55,z=fur?.77:.51;
    for(const k of [-1,1]){
      g.add(caja(.034,.65,1.56,negro,k*1.058,y,z),
        caja(.04,.55,1.46,VIDRIO(),k*1.064,y,z),
        caja(.05,.61,.062,negro,k*1.072,y,z-.32));
      for(const h of [.72,.8])g.add(caja(.024,.043,2,acero,k*1.06,h,0));
    }
    const parabrisas=caja(1.81,.87,.045,VIDRIO(),0,y,fur?1.66:1.52);
    parabrisas.rotation.x=-.5;g.add(parabrisas);
  }
  if(t==='furgo'){
    g.add(caja(.028,1.7,.03,negro,0,1.31,-L-.063));
    for(const k of [-1,1]){
      g.add(caja(.76,.57,.047,negro,k*.47,1.72,-L-.07),caja(.68,.48,.05,mt('#375565'),k*.47,1.72,-L-.08),
        caja(.19,.06,.07,acero,k*.18,1.23,-L-.1),caja(.06,.12,3.55,c,k*1.04,1.14,-.38));
      for(const y of [.72,1.28,1.98])g.add(caja(.13,.08,.08,acero,k*.88,y,-L-.07));
    }
  }else if(t==='pickup'){
    for(let i=-5;i<=5;i++)g.add(caja(.075,.035,2.03,negro,i*.15,1.18,-1.49));
    g.add(caja(1.81,.06,.1,negro,0,1.47,-L+.04),caja(.36,.09,.04,negro,0,1.31,-L-.07),
      tubo([-.83,1.96,-.51],[.83,1.96,-.51],.054,acero));
    for(const k of [-1,1])g.add(tubo([k*.83,1.96,-.51],[k*.83,1.41,-1.19],.055,acero),
      tubo([k*.83,1.96,-.51],[k*.83,1.32,-.51],.055,acero));
  }else if(alto){
    for(let i=0;i<6;i++){
      const radio=caja(.37,.055,.04,negro,0,1.19,-L-.36);radio.rotation.z=i*Math.PI/6;g.add(radio);
    }
    g.add(disco(.088,.063,acero,0,1.19,-L-.39));
    for(const k of [-1,1])g.add(tubo([k*.7,2.09,-1.68],[k*.7,2.09,.49],.032,acero),
      caja(.08,.14,.08,negro,k*.7,2.03,-1.68),caja(.08,.14,.08,negro,k*.7,2.03,.49));
  }else if(T.moto){
    g.add(caja(.245,.085,.73,GOMA(),0,1.005,-.405),caja(.24,.062,.1,piloto,0,.95,-.89));
    for(const k of [-1,1]){
      g.add(tubo([k*.155,.6,.77],[k*.155,1.09,.52],.044,ambar),
        tubo([k*.23,1.08,.55],[k*.41,1.08,.55],.039,GOMA()));
      if(t==='enduro'){
        g.add(caja(.042,.23,.36,mt('#f3efdf'),k*.15,.815,-.46),
          tubo([k*.22,1.08,.62],[k*.38,1.08,.62],.043,c));
      }else{
        const ala=caja(.055,.105,.56,acero,k*.222,.63,.17);ala.rotation.x=-.44;g.add(ala);
        g.add(caja(.06,.14,.28,negro,k*.185,.81,.19));
      }
    }
  }else if(t==='buggy'){
    for(const k of [-1,1]){
      g.add(caja(.47,.57,.14,GOMA(),k*.29,1.03,-.51),caja(.29,.2,.17,GOMA(),k*.29,1.37,-.51),
        caja(.065,.48,.16,ambar,k*.39,1.1,-.51),tubo([k*.55,.39,-1.4],[k*.54,.64,-1.61],.045,acero));
    }
    g.add(tubo([-.54,.64,-1.61],[.54,.64,-1.61],.045,acero));
  }
  if(variante==='policia'||alto){
    const y=alto?.74:.56;
    for(const k of [-1,1])g.add(tubo([k*.46,y-.24,L+.21],[k*.46,y+.26,L+.21],.046,negro),
      tubo([k*.46,y+.26,L+.21],[k*.46,y+.26,L+.02],.046,negro));
    for(const h of [-.08,.14])g.add(tubo([-.46,y+h,L+.21],[.46,y+h,L+.21],.032,acero));
  }
  if(variante==='deportivo'||t==='buggy'){
    for(const k of [-1,1])for(let i=0;i<4;i++){
      const toma=caja(.26,.034,.057,negro,k*(t==='buggy'?.22:.51),t==='buggy'?.731-i*.023:.9-i*.015,(t==='buggy'?.86:1.33)+i*.12);
      toma.rotation.x=.25;g.add(toma);
    }
  }
  if(T.moto){
    const trail=t==='enduro';
    for(const k of [-1,1]){
      for(let j=0;j<4;j++)g.add(caja(.055,.027,.29,acero,k*.18,.49+j*.055,.08));
      g.add(tubo([k*.18,.71,-.69],[k*.24,.75,-.98],.074,negro));
      if(trail)g.add(caja(.09,.074,.054,ambar,k*.171,.98,.79));
    }
    const guardabarros=new THREE.Mesh(new THREE.TorusGeometry(T.ruedas+.058,.062,7,18,1.94),c);
    guardabarros.rotation.set(.55,Math.PI/2,0,'YXZ');guardabarros.position.set(0,T.ruedas,.78);g.add(guardabarros);
  }
  // limpiaparabrisas
  if(t==='sedan'||alto||t==='pickup'||t==='furgo'){const yw=alto?1.17:t==='sedan'?.89:t==='furgo'?1.24:1.15,zw=alto?L-1.22:t==='sedan'?L-1.32:t==='furgo'?L-.6:L-.98;
    for(const k of[-.35,.35])g.add(caja(.55,.02,.03,negro,k,yw+.04,zw));}
  // matriculas, volante y salpicadero (se ven por el cristal), y en la lancha barandillas, asientos y franja
  const placa=mt('#ecebe6',{metalness:.1,roughness:.5}),azul=mt('#1d3f9a',{metalness:.1}),cuero=mt('#2b2622',{metalness:0,roughness:.8});
  const matricula=(x,y,z,w=.52)=>{g.add(caja(w,.12,.02,placa,x,y,z),caja(.06,.12,.022,azul,x-w/2+.03,y,z));};
  const volante=(x,y,z,inc)=>{const v=new THREE.Mesh(new THREE.TorusGeometry(.18,.022,6,18),cuero);v.position.set(x,y,z);v.rotation.x=inc;g.add(v);g.add(tubo([x,y,z],[x,y-.18,z+.22],.03,negro));};
  if(t==='sedan'||alto){const y=alto?.72:.5;matricula(0,y,L+.14);matricula(0,alto?.62:.56,-L-.12);g.add(caja(T.ancho-.3,.16,.4,cuero,0,alto?1.18:.9,L-(alto?1.25:1.45)));volante(-.42,alto?1.3:1.02,L-(alto?1.45:1.65),-.45);}
  else if(t==='pickup'||t==='furgo'){const L2=T.largo/2;matricula(0,.62,L2+.19);matricula(0,.62,-L2-.17);volante(-.45,1.28,L2-(t==='furgo'?1.1:1.3),-.45);}
  else if(t==='buggy'){matricula(0,.62,-1.45,.4);volante(-.4,1.08,.42,-.5);g.add(caja(1,.12,.3,cuero,0,.86,.62));}
  else if(T.moto)g.add(caja(.2,.13,.015,placa,0,.78,-.95),caja(.03,.13,.018,azul,-.085,.78,-.95));
  else if(t==='lancha'){volante(-.45,1.2,.62,-.6);for(const z of[-.25,-1.25])for(const s of[-1,1])g.add(caja(.6,.14,.55,cuero,s*.45,1.0,z),caja(.6,.45,.1,cuero,s*.45,1.25,z-.25));
    for(const s of[-1,1]){g.add(tubo([s*.95,1.05,1.3],[s*.95,1.05,-2.3],.025,acero));for(const z of[1.1,-.2,-1.5,-2.2])g.add(tubo([s*.95,.84,z],[s*.95,1.05,z],.02,acero));g.add(caja(.09,.12,3.55,azul,s*1.093,.62,-.65));}
    for(const k of [-1,1]){
      g.add(caja(.05,.082,3.54,placa,k*1.117,.65,-.61));
      for(const z of [-1.25,-.25])g.add(caja(.49,.26,.12,placa,k*.45,1.27,z-.25));
    }
    // Cubierta de teca, consola del piloto y salvavidas de popa.
    for(let i=-5;i<=5;i++)g.add(caja(.012,.012,2.77,negro,i*.14,.923,-.6));
    g.add(caja(.12,.06,.18,acero,0,.9,2.2),caja(.73,.31,.32,negro,-.42,1.04,.78));
    for(const x of [-.56,-.32])g.add(disco(.078,.025,acero,x,1.13,.61),disco(.06,.029,negro,x,1.13,.6));
    for(const k of [-1,1]){
      const aro=new THREE.Mesh(new THREE.TorusGeometry(.23,.067,8,24),mt('#ff6022'));
      aro.position.set(k*.68,.66,-2.61);g.add(aro);
      for(const j of [-1,1])g.add(caja(.08,.14,.14,placa,k*.68,.66+j*.23,-2.61),caja(.14,.08,.14,placa,k*.68+j*.23,.66,-2.61));

    }
    for(let i=0;i<4;i++)g.add(caja(.46,.025,.035,acero,0,.99+i*.05,-2.8));
  }
  agrupa(g);
  const luces=new THREE.Group();
  for(const k of [-1,1])luces.add(caja(T.moto?.1:.3,.064,.045,mt('#ff3020',{emissive:'#ff1705',emissiveIntensity:3}),
    k*(T.moto?.052:A*.68),T.moto?.91:alto?.94:t==='lancha'?1:.71,T.moto?-.9:t==='buggy'?-1.46:-L-.115));
  agrupa(luces);luces.visible=false;g.add(luces);g.userData.freno=luces;
}
const caja=(w,h,d,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);return o;};
const tubo=(a,b,r,m)=>{const d=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=d.length(),o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,6),m);o.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;};
function modelo(t,color,variante=t){
  if(t==='avioneta')return aeronaveModelo(color,true);
  if(t==='deportivo')return modelo('sedan',color,t);
  if(t==='carrito'||t==='choque'){
    const g=new THREE.Group(),ruedas=[],freno=new THREE.Group();
    g.add(freno,caja(1.25,.25,1.9,mt(color),0,.36,0));
    for(const s of [-1,1]){
      for(const z of [-.65,.65]){const r=rueda(.2,.14);r.position.set(s*.54,.2,z);g.add(r);ruedas.push(r);}
      if(t==='carrito'){
        for(const z of [-.83,.83])g.add(caja(.09,.13,.09,mt(color),s*.56,1,z));
        g.add(caja(.04,.12,1.82,GOMA(),s*.624,.34,0),caja(.08,.14,.12,mt(color),s*.56,1.05,-.89));
        for(let j=0;j<9;j++)g.add(caja(.028,.6,.028,acero,s*.56,.77,j*.21-.84));
        for(const y of [.62,.81,1.05])g.add(caja(.04,.04,1.76,acero,s*.56,y,0),caja(1.14,.04,.04,acero,0,y,s*.84));
        for(let j=-3;j<=3;j++)g.add(caja(.03,.6,.03,acero,j*.14,.77,s*.84));
      }else{
        for(let i=0;i<10;i++)g.add(caja(.025,.069,.14,i%2?negro:mt('#faf1cf'),s*.59,.654,-.63+i*.14));
        g.add(caja(.1,.022,.39,mt('#faf1cf'),s*.12,.797,.68));
        g.add(caja(.16,.29,2.02,GOMA(),s*.62,.4,0),caja(1.26,.29,.16,GOMA(),0,.4,s*.96),
          caja(.16,.3,1.62,mt(color),s*.51,.64,0),caja(.17,.042,1.59,acero,s*.51,.755,0),
          disco(.09,.06,faro,s*.32,.7,.89),caja(.23,.08,.05,piloto,s*.32,.65,-.9));
      }
      freno.add(caja(.19,.06,.04,piloto,s*.32,.43,-1.044));
    }
    if(t==='carrito')g.add(caja(1.24,.088,.1,mt(color),0,1.06,-.88));
    else{
      g.add(caja(1.08,.28,.4,mt(color),0,.65,.68),caja(1.08,.28,.33,mt(color),0,.65,-.71),
        caja(.8,.52,.15,GOMA(),0,.79,-.49),tubo([0,.66,.54],[0,.91,.26],.046,acero),
        tubo([.43,.67,-.74],[.43,1.83,-.91],.026,acero),caja(.12,.15,.12,ambar,.43,1.87,-.91));
      const volante=new THREE.Mesh(new THREE.TorusGeometry(.17,.025,6,18),GOMA());
      volante.position.set(0,.91,.26);volante.rotation.x=-.5;g.add(volante);
    }
    agrupa(g);freno.visible=false;
    g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.userData.keep=1;}});
    g.userData={personaje:1,ruedas,freno};return g;
  }
  if(t==='policia'||t==='monster'){
    const patrulla=t==='policia',g=modelo(patrulla?'sedan':'todo',color,t);
    if(patrulla){
      for(const s of [-1,1]){
        g.add(caja(.03,.41,2.4,mt('#f8fafc'),s*.966,.59,0));
        for(let i=0;i<10;i++)g.add(caja(.04,.1,.22,mt(i%2?'#205fe5':'#ffd732'),s*.985,.66,-1+i*.22));
      }
      g.add(caja(1.52,.11,.06,mt('#f8fafc'),0,.79,-2.261));
      agrupa(g);
      g.add(caja(1.34,.09,.34,GOMA(),0,1.48,-.4));
      g.userData.balizas=[-1,1].map(s=>{
        const color=s<0?'#006aff':'#ff2525';
        const luz=caja(.63,.15,.29,new THREE.MeshStandardMaterial({color,emissive:color}),s*.33,1.59,-.4);
        g.add(luz);return luz;
      });
    }else{
      for(const o of g.children)o.position.y+=.83;
      for(const r of g.userData.ruedas){
        r.scale.set(2.6,2.05,2.05);r.position.y=.86;r.position.x=Math.sign(r.position.x)*1.24;
        const lado=Math.sign(r.position.x);
        g.add(tubo([lado*.71,1.71,r.position.z-.28],[lado*1.02,.92,r.position.z],.083,ambar),
          tubo([lado*.71,1.71,r.position.z+.28],[lado*1.02,.92,r.position.z],.083,ambar));
        g.add(tubo([0,1.43,r.position.z],[r.position.x,.86,r.position.z],.12,LLANTA()));
      }
      g.add(caja(1.8,.22,4.6,GOMA(),0,1.25,0));
    }
    g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.userData.keep=1;}});
    return g;
  }
  if(t==='heli')return aeronaveModelo(color);if(t==='tanque')return tanqueModelo(color);if(t==='excavadora')return excavadoraModelo(color);const g=new THREE.Group(),c=pintura(color),T=TIPOS_V[t],ruedas=[];
  const pon=(x,z,r,w)=>{const q=rueda(r,w,['todo','pickup','buggy'].includes(t));q.position.set(x,r,z);g.add(q);ruedas.push(q);return q;};
  if(t==='sedan'||t==='todo'){const a=T.ancho,L=T.largo/2,alto=t==='todo';
    const base=alto?[[-L,.42],[L,.42],[L+.05,.95],[L-.9,1.15],[-L+.1,1.15],[-L,.9]]:[[-L,.32],[L,.32],[L+.05,.72],[L-1.1,.86],[-L+.2,.9],[-L,.7]];
    g.add(perfil(base,a,c));
    const cab=alto?[[-L+.4,1.12],[L-1.2,1.12],[L-1.6,1.85],[-L+.45,1.85]]:[[-L+.7,.86],[L-1.3,.86],[L-2,1.42],[-L+1.1,1.42]];g.add(perfil(cab,a-.18,VIDRIO()));
    const techo=alto?[[-L+.4,1.82],[L-1.58,1.82],[L-1.6,1.92],[-L+.42,1.92]]:[[-L+1.05,1.4],[L-1.95,1.4],[L-2,1.47],[-L+1.1,1.47]];g.add(perfil(techo,a-.12,c));
    for(const s of[-1,1]){g.add(caja(.32,.12,.05,mt('#fff6d8',{emissive:'#fff2c8',emissiveIntensity:.6}),s*a*.33,alto?.85:.62,L+.08));g.add(caja(.3,.1,.05,mt('#c81e1e',{emissive:'#801010',emissiveIntensity:.5}),s*a*.36,alto?.95:.7,-L-.06));}

    for(const s of[-1,1])for(const z of[L-.85,-L+.8])pon(s*(a/2-.05),z,T.ruedas,.26);}
  else if(t==='pickup'||t==='furgo'){const a=T.ancho,L=T.largo/2,A=a/2,fur=t==='furgo',vid=VIDRIO();
    // camioneta: cabina delante y caja abierta detras; furgoneta: caja alta cerrada con el parabrisas inclinado
    g.add(perfil(fur?[[-L,.4],[L,.4],[L+.05,1.0],[L-.55,1.22],[-L,1.22]]:[[-L,.45],[L,.45],[L+.05,1.0],[L-.9,1.12],[-L,1.12]],a,c));
    if(fur){g.add(perfil([[-L,1.2],[L-.85,1.2],[L-1.3,2.15],[-L,2.15]],a,c),perfil([[L-.86,1.22],[L-.56,1.22],[L-1.0,1.98],[L-1.3,1.98]],a-.14,vid));
      g.add(caja(.02,.06,L*2-.9,negro,A+.035,1.25,-.4),caja(a*.9,.05,.05,negro,0,1.4,-L-.03));}
    else{g.add(perfil([[-.35,1.1],[L-.95,1.1],[L-1.4,1.9],[-.35,1.9]],a-.08,c),perfil([[L-.97,1.13],[L-.9,1.13],[L-1.33,1.86],[L-1.4,1.86]],a-.22,vid));
      g.add(caja(a-.4,.4,.02,vid,0,1.55,-.39));
      // caja: suelo hundido y bordes
      g.add(caja(a-.2,.06,L+.15,negro,0,1.0,-L*.5-.15));for(const s2 of[-1,1])g.add(caja(.08,.36,L-.35,c,s2*(A-.04),1.28,-L*.5-.175));g.add(caja(a,.36,.08,c,0,1.28,-L+.04),caja(a,.36,.08,c,0,1.28,-.4));
      g.add(tubo([-A+.15,1.47,-.5],[A-.15,1.47,-.5],.04,negro));}
    for(const s2 of[-1,1]){g.add(caja(.32,.12,.05,faro,s2*a*.33,.85,L+.08),caja(.26,.14,.05,piloto,s2*a*.38,fur?1.0:.95,-L-.06),caja(.14,.08,.06,ambar,s2*A*.85,.78,L+.075));
      for(const z of[L-.85,-L+.8]){const arco=new THREE.Mesh(new THREE.TorusGeometry(T.ruedas+.06,.05,6,16,Math.PI),negro);arco.rotation.y=Math.PI/2;arco.position.set(s2*(A+.05),T.ruedas,z);g.add(arco);}
      g.add(caja(.2,.13,.17,negro,s2*(A+.12),1.27,fur?L-.95:L-1.05),caja(.08,.075,L*2-2.69,negro,s2*(A+.045),.5,0));}
    g.add(caja(a+.05,.18,.16,negro,0,.45,L+.1),caja(a+.05,.18,.16,negro,0,.45,-L-.08),caja(a*.55,.26,.04,negro,0,.68,L+.06));
    for(let i=0;i<4;i++)g.add(caja(a*.5,.025,.02,acero,0,.6+i*.05,L+.09));
    for(const s2 of[-1,1])for(const z of[L-.85,-L+.8])pon(s2*(A-.05),z,T.ruedas,.28);}
  else if(t==='buggy'){const m=mt('#2a2a2c',{metalness:.7});g.add(perfil([[-1.4,.35],[1.5,.35],[1.6,.6],[.6,.75],[-1.4,.75]],1.2,c));
    for(const s of[-1,1]){g.add(tubo([s*.6,.75,.9],[s*.55,1.55,.1],.04,m));g.add(tubo([s*.55,1.55,.1],[s*.55,1.55,-.9],.04,m));g.add(tubo([s*.55,1.55,-.9],[s*.6,.75,-1.3],.04,m));g.add(caja(.42,.5,.45,mt('#202020'),s*.38,.9,-.15));}
    g.add(tubo([-.55,1.55,.1],[.55,1.55,.1],.04,m));g.add(tubo([-.55,1.55,-.9],[.55,1.55,-.9],.04,m));
    for(const s of[-1,1])for(const z of[1.05,-1.05])pon(s*.9,z,T.ruedas,.34);}
  else if(T.moto){
    const trail=t==='enduro',r=T.ruedas;
    g.add(perfil([[-.84,.85],[-.25,.65],[.38,.66],[.57,.96],[.08,.87],[-.8,.96]],.21,c),
      caja(.26,.1,.68,GOMA(),0,.9,-.35),tubo([-.38,1.08,.55],[.38,1.08,.55],.026,negro),
      perfil([[.46,.86],[.8,.86],[.8,1.02],[.48,1.17]],.28,c),
      perfil([[.49,1.12],[.7,1.08],[.42,1.35]],.24,VIDRIO()),
      caja(.32,.33,.41,negro,0,.53,.08));
    for(const k of [-1,1]){
      g.add(tubo([k*.17,.42,.27],[k*.17,.92,.44],.035,ambar),
        tubo([k*.16,.42,.27],[k*.16,.79,-.35],.032,acero),
        tubo([k*.16,.52,.06],[k*.23,.52,.06],.115,acero),
        caja(.12,.046,.16,negro,k*.24,.39,-.15));
      if(!trail)g.add(tubo([k*.23,.46,.36],[k*.23,.83,.5],.023,faro));
    }
    if(trail)g.add(caja(.22,.045,.58,c,0,.8,.86),caja(.36,.055,.47,acero,0,.34,.1));
    else g.add(perfil([[-.27,.28],[.39,.3],[.58,.85],[.3,.96],[-.08,.72],[.17,.54]],.39,c));
    pon(0,.78,r,trail?.14:.18);pon(0,-.72,r,trail?.17:.23);}
  else if(t==='lancha'){const s=new THREE.Shape();s.moveTo(-1,-2.5);s.lineTo(1,-2.5);s.lineTo(1.05,1.2);s.quadraticCurveTo(.6,2.4,0,2.7);s.quadraticCurveTo(-.6,2.4,-1.05,1.2);s.closePath();
    const h=new THREE.ExtrudeGeometry(s,{depth:.8,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:2});h.rotateX(Math.PI/2);h.translate(0,.8,0);g.add(new THREE.Mesh(h,c));
    g.add(caja(1.6,.5,.1,VIDRIO(),0,1.05,.95));g.add(caja(1.8,.12,2.8,mt('#c8b088',{metalness:0}),0,.86,-.6));g.add(caja(.5,.6,.5,mt('#2a2a2c'),0,.9,-2.45));}
  detalles(g,t,T,c,variante);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.keep=1;}});
  g.userData.personaje=1;g.userData.ruedas=ruedas;return g;}

// helicóptero ligero: cabina de cristal, cola, patines y dos rotores que giran (userData.rotor y .cola)
function aeronaveModelo(color,avion=false){const g=new THREE.Group(),c=pintura(color,{roughness:.5}),m=mt('#2a2d30',{metalness:.7,roughness:.35}),vid=VIDRIO();
  const rotor=new THREE.Group(),cola=new THREE.Group(),blanco=mt('#edece2'),oro=mt('#efb42f');
  if(avion){
    avioneta(g,rotor,color);
    cola.visible=false;
  }else{
  const cuerpo=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),c);cuerpo.scale.set(1.05,1,2.1);cuerpo.position.set(0,1.35,.4);g.add(cuerpo);
  const cab=new THREE.Mesh(new THREE.SphereGeometry(1,20,14,0,Math.PI*2,0,Math.PI*.55),vid);cab.scale.set(1,1,1.3);cab.rotation.x=Math.PI/2.4;cab.position.set(0,1.45,1.55);g.add(cab);
  g.add(caja(1.3,.5,1.6,c,0,2.3,.1),caja(.5,.5,.5,m,0,2.65,.2));
  g.add(tubo([0,1.6,-1.2],[0,1.95,-4.4],.22,c),caja(.08,1.1,.7,c,0,2.35,-4.3),caja(1.4,.06,.45,c,0,1.95,-3.9));
  for(const s of[-1,1]){g.add(tubo([s*.85,.08,1.6],[s*.85,.08,-1.4],.06,m),tubo([s*.85,.08,1.6],[s*.85,.25,1.9],.06,m),tubo([s*.85,.08,.9],[s*.55,.75,.9],.05,m),tubo([s*.85,.08,-.7],[s*.55,.75,-.7],.05,m));}
  rotor.position.set(0,2.95,.2);for(const a of[0,Math.PI/2]){const b=caja(9.4,.04,.32,m);b.rotation.y=a;rotor.add(b);}rotor.add(caja(.3,.25,.3,m));
  cola.position.set(.12,2.35,-4.35);for(const a of[0,Math.PI/2]){const b=caja(.04,1.4,.14,m);b.rotation.x=a;cola.add(b);}
  for(const k of [-1,1]){
    rotor.add(caja(.34,.055,.33,oro,k*4.51,0,0),caja(.33,.055,.34,oro,0,0,k*4.51));
    g.add(disco(.17,.48,m,k*.39,2.34,-.81),disco(.132,.49,GOMA(),k*.39,2.34,-.82),
      caja(.17,.075,.46,oro,k*.62,1.96,-3.9),caja(.05,.14,.68,blanco,k*.044,2.72,-4.3));
    for(const z of [-.4,.64])g.add(caja(.066,.61,.89,vid,k*.94,1.6,z),
      caja(.07,.04,.22,m,k*.99,1.21,z-.22));
  }
  for(const k of [-1,1]){
    g.add(tubo([k*.15,1.79,-2.21],[k*.15,1.82,-2.49],.093,oro),
      caja(.11,.12,.68,oro,k*.025,2.51,-4.29),
      tubo([k*.96,1.17,1.86],[k*.66,.85,2.32],.036,m),
      tubo([k*.66,.85,2.32],[0,.85,2.57],.036,m));
  }
  g.add(disco(.18,.21,faro,0,.73,2.13));
  }
  agrupa(g);agrupa(rotor);agrupa(cola);g.add(rotor,cola);
  const luces=new THREE.Group();luces.add(caja(.12,.12,.12,mt('#ff3020',{emissive:'#ff1705',emissiveIntensity:3}),0,.9,-.9));luces.visible=false;g.add(luces);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.keep=1;}});
  // Carenado y cabina independientes para no mirar a través del fuselaje.
  const exterior=new THREE.Group(),interior=new THREE.Group();
  exterior.add(...g.children.slice());g.add(exterior,interior);interior.visible=false;
  const negro=mt('#17222b'),borde=mt('#455461'),led=mt('#86fff1',{emissive:'#30d6bc'});
  for(const s of [-1,1]){
    if(!avion){
    exterior.add(tubo([s*.91,1.08,1.85],[s*.68,2.1,1.43],.052,m),
      tubo([s*.68,2.1,1.43],[s*.8,2,-.55],.055,m),
      caja(.08,.095,1.55,mt('#ecae34'),s*1.01,1.25,.25));
    const luz=mt(s<0?'#ff3050':'#36ffac',{emissive:s<0?'#ff1230':'#12db70'});
    exterior.add(caja(.12,.12,.19,luz,s*1.05,1.34,.1));
    for(let i=0;i<5;i++)exterior.add(caja(.04,.23,.055,m,s*.66,2.31,-.45+i*.14));
    }
    if(!avion)interior.add(tubo([s*1.22,-.6,2.38],[s*1.03,2.56,2.05],.036,negro));
  }
  if(!avion)exterior.add(tubo([0,1.26,2.82],[0,2.38,1.75],.035,m));
  interior.add(caja(2.6,.8,.42,negro,0,.08,2.4));
  const panel=new THREE.Group(),agujas=[];
  panel.position.set(-.3,avion?.91:.77,2.52);panel.rotation.x=.64;interior.add(panel);
  panel.add(caja(1.86,.85,.13,negro,0,-.215,0),caja(1.9,.04,.16,borde,0,.2,0));
  if(avion){
    panel.add(caja(.82,.285,.025,borde,0,.026,-.073),caja(1.88,.018,.02,oro,0,.164,-.083));
    for(const k of [-1,1])interior.add(tubo([-.32+k*1.14,.42,2.32],[-.32+k*.83,2.75,2.08],.028,borde));
  }
  for(const x of avion?[-.62,.62]:[-.61,-.22,.22,.61]){
    const reloj=new THREE.Group();reloj.position.set(x,.03,-.076);panel.add(reloj);
    reloj.add(new THREE.Mesh(new THREE.RingGeometry(.128,.144,32),new THREE.MeshBasicMaterial({color:'#8496a1',side:THREE.DoubleSide})));
    for(let i=-5;i<=5;i++){
      const a=i*.46,marca=caja(.009,.025,.01,led,Math.sin(a)*.105,Math.cos(a)*.105,-.008);
      marca.rotation.z=-a;reloj.add(marca);
    }
    const aguja=new THREE.Group();aguja.add(caja(.012,.107,.012,mt('#ff9d38',{emissive:'#ff6810'}),0,.044,-.02));
    agujas.push(aguja);reloj.add(aguja);
  }
  g.userData={personaje:1,ruedas:[],freno:luces,rotor,cola,exterior,interior,agujas,pantalla:avion?instrumentos(panel):null};return g;}

// ---------- vehiculo ----------
const QUIETO=V();
let IDV=1;
export class Vehiculo{
  constructor(g,t,x,z,yaw,id){const T=this.T=TIPOS_V[t];this.t=t;this.id=id??IDV++;this.pos=V(x,0,z);this.yaw=yaw;this.v=0;this.vy=0;this.giro=0;this.marcha=1;this.cabeceo=0;this.deriva=0;this.frenando=false;this.pitch=0;this.roll=0;this.hp=T.hp;this.gas=rand(65,90);this.asientos=Array(T.asientos).fill(null);this.cajas=[];this.ard=0;this.roto=false;this.in={th:0,st:0,turbo:false,freno:false};this.lento=0;
    const col=COLORES[t];this.m=modelo(t,col[(this.id*7)%col.length]);g.w.scene.add(this.m);
    this.pos.y=T.agua?AGUA:g.w.suelo(x,200,z);this.coloca(g);this.cajasPon(g);}
  taxi(){
    if(this.cartel)return;
    const cartel=this.cartel=new THREE.Group();
    for(let i=-3;i<=3;i++){
      const bloque=new THREE.Mesh(new THREE.BoxGeometry(.14,.23,.42),new THREE.MeshStandardMaterial({color:i%2?0xffbe00:0x151515,emissive:i%2?0x694000:0}));
      bloque.position.x=i*.14;cartel.add(bloque);
    }
    cartel.position.y=this.t==='sedan'?1.54:1.97;this.m.add(cartel);
  }
  get conductor(){return this.asientos[0];}
  // donde esta cada asiento en el mundo
  asiento(i,o=V()){return o.set(...ASIENTOS[this.t][i]).applyQuaternion(this.m.quaternion).add(this.pos);}
  impacto(p){
    if(this.T.tanque||this.T.orugas)return -1;
    const l=p.clone().sub(this.pos).applyQuaternion(this.m.quaternion.clone().invert());
    let parte=-1,d=Infinity;
    for(const [i,r] of this.m.userData.ruedas.entries()){
      const q=Math.hypot(l.z-r.position.z,l.y-r.position.y);
      if(q<d&&q<this.T.ruedas*1.35&&Math.abs(l.x-r.position.x)<.65){parte=i;d=q;}
    }
    if(parte<0&&l.y>this.T.cuerpo*.72&&!this.T.moto&&!this.T.tanque)parte=8;
    this.rompe(parte);return parte;
  }
  rompe(parte){
    if(parte===8&&!this.sinCristal){
      this.m.traverse(o=>{if(o.isMesh&&o.material?.userData.vidrio){o.visible=false;this.sinCristal=true;}});
      if(this.sinCristal)sfx.vidrio(this.pos);
    }
    const rueda=this.m.userData.ruedas[parte];
    if(!rueda||!Number.isInteger(parte)||rueda.userData.pinchada)return;
    rueda.userData.pinchada=true;rueda.scale.y*=.54;rueda.position.y*=.65;
    this.pinchazos=(this.pinchazos||0)+1;
    this.tiron=(this.tiron||0)+Math.sign(rueda.position.x||1)*.085;
  }
  vistaPiloto(activa){
    if(!this.T.aire)return;
    const u=this.m.userData;
    u.exterior.visible=!activa;u.interior.visible=activa;
    // De izquierda a derecha desde el asiento: velocidad, rotor, combustible y casco.
    if(!activa)return;
    u.pantalla?.(this);
    const valores=this.t==='avioneta'?[this.hp/this.T.hp,this.gas/100]:[this.hp/this.T.hp,this.gas/100,this.rpm||0,Math.abs(this.v)/this.T.vmax];
    valores.forEach((valor,i)=>u.agujas[i].rotation.z=4.6*clamp(valor,0,1)-2.3);
  }
  postura(e,dt){
    const k=e.asi===1?e.asoma||0:0,base=this.yaw+Math.PI;
    const giro=angDiff(e.yaw,base);
    e.ch.update(dt,{pos:e.pos,yaw:base+giro*k,pitch:e.pitch*k,vel:QUIETO,ground:true,
      crouch:true,asoma:k,lado:Math.cos(giro*k)});
  }
  colocaOcupante(e){
    this.asiento(e.asi,e.pos);
    e.pos.y-=.35;
    if(e.asi===1&&!this.T.moto){
      const k=e.asoma||0;
      e.pos.add(V((this.T.ancho/2+.19-ASIENTOS[this.t][1][0])*k,.39*k+.1*Math.sin(Math.PI*k),0).applyQuaternion(this.m.quaternion));
    }
    e.vel.set(Math.sin(this.yaw)*this.v,0,Math.cos(this.yaw)*this.v);
  }
  libre(){return this.asientos.findIndex(a=>!a);}
  // cajas de choque: dos o tres trozos a lo largo, en ejes del mundo
  cajasPon(g){const W=g.w;for(const b of this.cajas)W.quita(b);this.cajas.length=0;if(this.hundido)return;const T=this.T,n=T.largo>3?3:2,s=Math.sin(this.yaw),c=Math.cos(this.yaw),tr=T.largo/n;
    for(let i=0;i<n;i++){const f=(i+.5)/n-.5,cx=this.pos.x+s*f*T.largo,cz=this.pos.z+c*f*T.largo,hx=(Math.abs(s)*tr+Math.abs(c)*T.ancho)/2*.92,hz=(Math.abs(c)*tr+Math.abs(s)*T.ancho)/2*.92;
      const b={x0:cx-hx,x1:cx+hx,z0:cz-hz,z1:cz+hz,y0:this.pos.y+.15,y1:this.pos.y+T.cuerpo,m:'metal',veh:this};W.pon(b);this.cajas.push(b);}}
  coloca(){const m=this.m;m.userData.freno.visible=this.frenando&&!this.roto;m.position.copy(this.pos);m.rotation.set(this.pitch+this.cabeceo,this.yaw,this.roll,'YXZ');}
  // a: hora del otro ordenador al mandarlo (ms). Con ella se pinta el coche donde estaba hace un momento, entre dos
  // muestras, como a los jugadores; antes se seguia la ultima que llegaba y a la minima espera daba tirones
  recibeMovimiento(g,q,a){
    const objetivo=V(q[1],q[2],q[3]),vy=this.t==='avioneta'&&Number.isFinite(q[13])?q[13]:0;
    if(Number.isFinite(a)&&g.riv){const L=this.sn||(this.sn=[]),t=a/1000;if(L.length&&t<=L[L.length-1].a)return;
      if(L.length&&L[L.length-1].p.distanceToSquared(objetivo)>900)L.length=0;// salto grande (explosion, reaparece): sin mezclar
      L.push({a:t,p:objetivo,y:q[4],i:q[6],r:q[7],v:q[5],vy});if(L.length>30)L.splice(0,L.length-30);
      if(!(this.remoto>g.t)){this.pos.copy(objetivo);this.yaw=q[4];this.coloca();this.cajasPon(g);}this.remoto=g.t+1.2;this.red=null;return;}
    this.sn=null;
    this.v=q[5];
    // Primera muestra o salto grande: evitar recorrer de golpe todo el trayecto.
    if(!(this.remoto>g.t)||this.pos.distanceToSquared(objetivo)>100){
      this.pos.copy(objetivo);this.yaw=q[4];this.pitch=q[6];this.roll=q[7];
      this.coloca();this.cajasPon(g);
    }
    this.remoto=g.t+1.2;
    this.red={objetivo,vy,yaw:q[4],pitch:q[6],roll:q[7],restante:.15};
  }
  avanzaRemoto(g,dt){
    if(this.sn?.length&&!this.roto){const L=this.sn,off=Number.isFinite(g.riv?.off)?g.riv.off:0,t=performance.now()/1000-off-.14;
      let i=L.length-1;while(i>0&&L[i].a>t)i--;const A=L[i],B=L[i+1];
      if(B){const k=clamp((t-A.a)/Math.max(1e-3,B.a-A.a),0,1);this.pos.lerpVectors(A.p,B.p,k);this.yaw=A.y+angDiff(B.y,A.y)*k;this.pitch=lerp(A.i,B.i,k);this.roll=lerp(A.r,B.r,k);this.v=lerp(A.v,B.v,k);}
      else{// sin muestra nueva todavia: sigue recto un poco (hasta 0,35 s) con la velocidad que llevaba
        const e=clamp(t-A.a,0,.35);this.pos.set(A.p.x+Math.sin(A.y)*A.v*e,A.p.y+A.vy*e,A.p.z+Math.cos(A.y)*A.v*e);this.yaw=A.y;this.pitch=A.i;this.roll=A.r;this.v=A.v;}
      this.coloca();this.lento+=dt;if(this.lento>=.06){this.lento=0;this.cajasPon(g);}return;}
    const r=this.red;
    if(!r||this.roto)return;
    // Avanzar ambos puntos a la misma velocidad y amortiguar solo el error de red.
    const paso=Math.min(dt,r.restante);
    r.restante-=paso;
    const dx=Math.sin(r.yaw)*this.v*paso,dz=Math.cos(r.yaw)*this.v*paso;
    for(const p of [this.pos,r.objetivo]){p.x+=dx;p.y+=r.vy*paso;p.z+=dz;}
    const f=1-Math.exp(-16*dt);
    this.pos.lerp(r.objetivo,f);
    this.yaw+=angDiff(r.yaw,this.yaw)*f;
    this.pitch=lerp(this.pitch,r.pitch,f);this.roll=lerp(this.roll,r.roll,f);
    this.coloca();
    this.lento+=dt;
    if(this.lento>=.06){this.lento=0;this.cajasPon(g);}
  }
  // altura del suelo bajo cada rueda
  ruedas(g){const T=this.T,s=Math.sin(this.yaw),c=Math.cos(this.yaw),L=T.largo*.4,A=T.ancho*.42,W=g.w,y=this.pos.y+1.2;
    const h=(f,l)=>W.suelo(this.pos.x+s*f+c*l,y,this.pos.z+c*f-s*l);return[h(L,-A),h(L,A),h(-L,-A),h(-L,A)];}
  danoArma(g,q,by){
    if(this.t==='heli'&&!this.roto&&q>0&&q>=this.hp){
      this.hp=0;this.ard=0;this.ultimo=by;
      this.explota(g);return;
    }
    this.dano(g,q,by);
  }
  // reventado por una explosión: arde un instante y estalla con quien vaya dentro
  revienta(g,by){if(this.roto)return;this.hp=0;if(by)this.ultimo=by;this.ard=this.ard>0?Math.min(this.ard,.35):.35;}
  dano(g,q,by){if(this.roto||this.ard>0||q<=0)return;this.hp-=q;this.ultimo=by;if(this.hp<=0){this.hp=0;this.ard=8;}}
  aviso(g,dt){
    if(g.p.veh===this&&g.ui){
      if(this.gas<10&&!this.reserva){this.reserva=true;g.ui.toast('Reserva · queda menos del 10 % de combustible');}
      if(this.gas>=10)this.reserva=false;
      if(this.hp<this.T.hp*.35&&!this.critico){this.critico=true;g.ui.toast('Vehículo dañado · busca cobertura');}
    }
    if(this.t==='policia'){
      const activa=this.sirena&&this.conductor&&!this.roto;
      this.m.userData.balizas.forEach((l,i)=>l.material.emissiveIntensity=activa&&((g.t*8|0)%2===i)?5:.14);
      if(activa&&g.t>=(this.pitido||0)){
        this.pitido=g.t+.85;sfx.sirena(this.pos);
        g.br.ruidos.push({x:this.pos.x,z:this.pos.z,r:500,t:g.t,id:-1-Math.floor(g.t*10),team:this.conductor.team});
      }
    }
    if(this.roto||this.hp>this.T.hp*.35||g.cam.position.distanceTo(this.pos)>350)return;
    const fuego=this.ard>0&&this.ard<=4;
    if(this.ard>0&&g.p.veh===this&&this.segundo!==Math.ceil(this.ard)){
      this.segundo=Math.ceil(this.ard);sfx.beep(true);
    }
    this.emision=(this.emision||0)-dt;
    if(this.emision>0)return;
    this.emision=fuego?.04:this.ard?.07:.16;
    const d=this.T.largo*.29,x=this.pos.x+Math.sin(this.yaw)*d+rand(-.32,.32),
      z=this.pos.z+Math.cos(this.yaw)*d+rand(-.32,.32),y=this.pos.y+this.T.cuerpo;
    g.fx.smoke.add(x,y,z,0,2,0,.09,.08,.075,.84,1,2.4,0,.8);
    if(fuego)g.fx.fuego.add(x,y,z,0,2.6,0,3,1,.12,1,1.35,.65,0,-.8);
  }
  // la sombra grande del sol se rehace solo cada 1,2 s (o 22 m): un coche que se mueve dejaria atras una sombra vieja.
  // Mientras se mueve solo da la sombra de los personajes (se rehace cada fotograma); aparcado vuelve a la grande
  sombra(g,dt){const mueve=!this.roto&&(!!this.conductor||Math.abs(this.v||0)>.4);this.quietoT=mueve?0:(this.quietoT||0)+dt;const usa=mueve||this.quietoT<.8;
    if(usa===this.sombraMov)return;this.sombraMov=usa;this.m.traverse(o=>{if(o.isMesh)o.castShadow=!usa;});if(g.R)g.R.shadowMap.needsUpdate=true;}
  update(g,dt){const T=this.T,W=g.w;
    if(T.aire){this.vuela(g,dt);return;}
    if(this.roto){return;}
    if(this.ard>0&&(this.ard-=dt)<=0){this.explota(g);return;}
    const I=this.conductor?this.in:{th:0,st:0,turbo:false,freno:true},agua=T.agua,sinGas=this.gas<=0;
    const previa=this.v;
    // suelo
    let enAgua=false,haySuelo=true,objetivo;
    let orilla=false;
    if(agua){const t=W.h(this.pos.x,this.pos.z);enAgua=t<AGUA-.5;orilla=!enAgua&&t<AGUA+2.5;objetivo=enAgua?AGUA+Math.sin(g.t*1.7+this.id)*.05:Math.max(t,AGUA);this.pitch=damp(this.pitch,-clamp(this.v/T.vmax,0,1)*.12,3,dt);this.roll=damp(this.roll,-this.giro*.08,4,dt);}
    else{const h=this.ruedas(g);objetivo=(h[0]+h[1]+h[2]+h[3])/4;haySuelo=this.pos.y<=objetivo+.35;if(haySuelo){this.pitch=damp(this.pitch,-Math.atan2((h[0]+h[1])/2-(h[2]+h[3])/2,T.largo*.8),10,dt);this.roll=damp(this.roll,Math.atan2((h[1]+h[3])/2-(h[0]+h[2])/2,T.ancho*.84)+(T.moto?.51:-.075)*this.giro*clamp(Math.abs(this.v)/15,0,1),10,dt);}
      enAgua=objetivo<AGUA-1.1;}
    const pista=agua||this.carretera(g);
    const agarre=pista?1:.48+.4*T.todo;
    // en la orilla la lancha se puede empujar despacio para volver al agua (antes se quedaba clavada en la arena)
    const vuela=g.br?.regla==='vuelo'&&!agua&&this.conductor&&!sinGas;
    if(vuela)haySuelo=true;
    const puede=!sinGas&&(!!agua===enAgua||orilla)&&haySuelo;
    const infinito=g.br?.regla==='nitro';const turbo=puede&&(infinito||I.turbo)&&I.th>0&&!I.freno;
    const vmax=orilla?5:T.vmax*Math.max(.28,1-(this.pinchazos||0)*.21)*(turbo?1.12:1)*(pista?1:T.todo);
    const opuesto=this.v*I.th<0;
    this.frenando=!!this.conductor&&(I.freno||opuesto);
    // Frenar hasta cero antes de invertir la marcha, incluso sin combustible.
    if(haySuelo&&(opuesto||I.freno)){
      const fuerza=agua?6:(opuesto?11:I.th&&I.st?6:13)*agarre;
      this.v=Math.sign(this.v)*Math.max(0,Math.abs(this.v)-fuerza*dt);
    }else if(puede&&I.th){
      const par=1-.28*Math.min(1,(this.v/T.vmax)**2);
      this.v+=par*agarre*I.th*T.acel*(turbo?1.35:1)*dt*(I.th<0?.6:1)*(orilla?.5:1);
      if(!infinito)this.gas=Math.max(0,this.gas-Math.abs(this.v)*dt/(turbo?55:85));
    }
    if(!agua&&haySuelo&&!enAgua&&!I.freno&&!opuesto)
      this.v+=9.81*Math.sin(this.pitch)*dt;
    const resistencia=agua?.22:(pista?.045:.11)+.058*Math.abs(this.v)/T.vmax;
    this.v=damp(this.v,0,!!agua!==enAgua?(orilla?.8:3):!haySuelo?.02:resistencia+(I.th?0:.09),dt);
    // Al salir del asfalto o soltar el turbo, perder velocidad progresivamente.
    this.v=clamp(this.v,Math.min(-vmax*.4,previa+12*dt),Math.max(vmax,previa-12*dt));
    const aceleracion=(this.v-previa)/Math.max(dt,.001);
    this.cabeceo=damp(this.cabeceo,agua||!haySuelo?0:clamp(-aceleracion*.004,-.05,.065),7,dt);
    const rapidez=clamp(Math.abs(this.v)/T.vmax,0,1);
    const derrape=!agua&&!T.moto&&I.freno&&Math.abs(this.v)>6;
    this.giro=damp(this.giro,I.st,I.st?9:13,dt);
    if(derrape&&g.br&&g.cam.position.distanceTo(this.pos)<120&&g.t>=(this.huella||0)){
      this.huella=g.t+.035;
      if(!g.br.marcasSuelo){
        const m=new THREE.InstancedMesh(new THREE.BoxGeometry(.23,.015,1),mt('#292622'),360);
        m.count=0;m.frustumCulled=false;W.scene.add(m);g.br.marcasSuelo=m;g.br.indiceMarca=0;
      }
      const m=g.br.marcasSuelo;
      for(const lado of [-1,1]){
        const p=V(lado*T.ancho*.41,0,-T.largo*.32).applyQuaternion(this.m.quaternion).add(this.pos);
        p.y=W.suelo(p.x,p.y+.5,p.z)+.032;
        m.setMatrixAt(g.br.indiceMarca++%360,new THREE.Matrix4().compose(p,this.m.quaternion,V(1,1,Math.max(.5,Math.abs(this.v)*.05))));
        m.count=Math.min(360,m.count+1);
      }
      m.instanceMatrix.needsUpdate=true;
    }
    const giro=(this.giro+(this.tiron||0))*T.giro*clamp(this.v/5,-1,1)*agarre*(1-.57*rapidez)*(derrape?1.55:1);
    if(haySuelo){
      this.yaw-=giro*dt;
      this.deriva=damp(this.deriva,giro*rapidez*(derrape?.54:agua?.24:T.moto?.035:pista?.08:.16),derrape?5:9,dt);
    }
    const rumbo=this.yaw+this.deriva,dentro=this.choca(g)>0;// ya metido en algo (aparecio encima): se deja salir
    const dx=Math.sin(rumbo)*this.v*dt,dz=Math.cos(rumbo)*this.v*dt;const antes=v0.copy(this.pos);this.pos.x+=dx;this.pos.z+=dz;
    // en la orilla solo puede ir hacia abajo, hacia el agua: monte arriba no sube
    if(orilla){const h0=W.h(antes.x,antes.z),h1=W.h(this.pos.x,this.pos.z);if(h1>h0+.005&&h1>AGUA+.3){this.pos.copy(antes);this.v=0;}}
    const golpe=dentro?0:this.choca(g);if(golpe>0){this.pos.copy(antes);const q=Math.abs(this.v);if(q>6){this.dano(g,Math.min(T.hp*.42,(q-6)*(q-6)*1.25),null);for(const e of this.asientos)if(e)g.damage(e,Math.max(0,(q-11)*2.5),null,false,this.pos.clone(),{name:'Choque'});sfx.impact?.(this.pos,'metal');}this.v*=-.25;this.deriva=0;}
    if(agua&&!enAgua&&!orilla&&Math.abs(this.v)>1){this.v*=.9;}
    this.pos.x=clamp(this.pos.x,-W.half.x+5,W.half.x-5);this.pos.z=clamp(this.pos.z,-W.half.z+5,W.half.z-5);
    // altura: pegado al suelo o volando
    if(vuela){this.vy=damp(this.vy,(I.alt||0)*14,5,dt);this.pos.y=clamp(this.pos.y+this.vy*dt,objetivo,Math.max(objetivo,350));}
    else if(agua){this.pos.y=damp(this.pos.y,objetivo,5,dt);}
    else if(this.pos.y>objetivo+.35||this.vy>0){this.vy-=20*dt;this.pos.y+=this.vy*dt;if(this.pos.y<=objetivo){const f=-this.vy;this.pos.y=objetivo;this.vy=0;if(f>11){this.dano(g,(f-11)*28,null);sfx.impact?.(this.pos,'metal');}}}
    else{const sube=objetivo-this.pos.y;this.pos.y=objetivo;this.vy=Math.max(0,sube/dt*.5*clamp(Math.abs(this.v)/15,0,1));if(this.vy<3)this.vy=0;}
    // hundirse en agua profunda
    if(!agua&&enAgua){this.v*=.95;if(objetivo<AGUA-2.4){this.hundido=(this.hundido||0)+dt;if(this.hundido>1.5)this.dano(g,dt*400,null);}}
    // atropellos
    if(Math.abs(this.v)>4)this.atropella(g);
    this.coloca();this.lento+=dt;if(this.lento>.06||Math.abs(this.v)>.1){this.lento=0;this.cajasPon(g);}
    this.animaRuedas(dt);
    this.estela(g,dt,haySuelo&&!enAgua&&!pista,agua&&enAgua);
    this.sonido(g);}
  // ---------- helicóptero: sube y baja con Espacio y Ctrl, avanza con W, gira con A y D ----------
  // sin piloto (o sin gasolina, o ardiendo) cae; al tocar el suelo rápido se rompe
  vuela(g,dt){const T=this.T,W=g.w,I=this.conductor&&!this.roto?this.in:{th:0,st:0,alt:0},vivo=!this.roto&&this.gas>0&&!!this.conductor&&!(this.ard>0&&this.ard<2.5);
    if(this.ard>0&&(this.ard-=dt)<=0){this.explota(g);}
    const suelo=Math.max(W.suelo(this.pos.x,this.pos.y+1,this.pos.z),AGUA-.3),alto=this.pos.y-suelo;
    this.rpm=damp(this.rpm||0,this.conductor&&this.gas>0&&!this.roto?1:0,.8,dt);
    const avion=this.t==='avioneta';
    if(vivo){
      if(avion){
        // Frenar antes del techo y redondear el aterrizaje solo con el motor activo.
        const mando=I.alt||0;
        const subir=clamp(380-alto,0,11);
        const bajar=clamp(1.6+alto*.85,1.6,11);
        const objetivo=mando>0?subir:mando<0?-bajar:0;
        this.vy=damp(this.vy,objetivo,mando?4.5:7,dt);
        if(Math.abs(this.vy)<.005)this.vy=0;
      }else{
        const quiere=(I.alt||0)*11+(alto>380?-4:0);
        this.vy=damp(this.vy,quiere,2.2,dt);
      }
      this.v=damp(this.v,I.th*T.vmax*((I.turbo||g.br?.regla==='nitro')&&I.th>0?1.15:1),I.th?.9:.6,dt);this.yaw-=(I.st||0)*T.giro*dt;if(g.br?.regla!=='nitro')this.gas=Math.max(0,this.gas-dt*(.12+Math.abs(this.v)/T.vmax*.2));}
    else{if(alto>.05)this.vy-=(this.rpm>.3?6:16)*dt;this.v=damp(this.v,0,.4,dt);}
    // en tierra no se mueve de lado ni hacia delante hasta despegar un poco
    if(alto<.3&&this.vy<=0)this.v=damp(this.v,0,4,dt);
    const antes=v0.copy(this.pos);this.pos.x+=Math.sin(this.yaw)*this.v*dt;this.pos.z+=Math.cos(this.yaw)*this.v*dt;
    if(this.choca(g)>0){this.pos.x=antes.x;this.pos.z=antes.z;const q=Math.abs(this.v);if(q>8){this.dano(g,(q-8)*30,null);sfx.impact?.(this.pos,'metal');}this.v*=-.3;}
    this.pos.y+=this.vy*dt;const s2=Math.max(W.suelo(this.pos.x,antes.y+1,this.pos.z),AGUA-.3);
    if(this.pos.y<=s2){const f=-this.vy;this.pos.y=s2;this.vy=0;if(f>7){this.dano(g,(f-7)*(f-7)*14,null);sfx.impact?.(this.pos,'metal');}if(s2<AGUA&&!this.roto)this.dano(g,dt*300,null);}
    else if(this.choca(g)>0){this.pos.y=antes.y;this.vy=0;}
    this.pos.x=clamp(this.pos.x,-W.half.x+5,W.half.x-5);this.pos.z=clamp(this.pos.z,-W.half.z+5,W.half.z-5);
    if(avion){
      // El morro apunta a +Z. Un cabeceo negativo levanta la nariz.
      this.altura=Math.max(0,this.pos.y-s2);
      const vuelo=clamp(this.altura/3,0,1);
      const angulo=Math.atan2(this.vy,Math.max(32,Math.abs(this.v)));
      this.pitch=damp(this.pitch,-angulo*vuelo,5,dt);
      this.roll=damp(this.roll,-(I.st||0)*.38*vuelo,4,dt);
    }else{
      this.pitch=damp(this.pitch,-I.th*.18,2.5,dt);this.roll=damp(this.roll,-(I.st||0)*.22,3,dt);
    }
    const u=this.m.userData;u.rotor.rotation.y+=dt*this.rpm*38;u.cola.rotation.x+=dt*this.rpm*55;
    this.coloca();this.lento+=dt;if(this.lento>.06){this.lento=0;this.cajasPon(g);}
    // polvo bajo el rotor cerca del suelo
    if(!avion&&this.rpm>.5&&alto<14&&g.fx?.smoke&&(this.particula=(this.particula||0)-dt)<=0&&g.cam.position.distanceTo(this.pos)<120){this.particula=.08;for(let k=0;k<3;k++){const a=Math.random()*6.28;g.fx.smoke.add(this.pos.x+Math.cos(a)*3,suelo+.3,this.pos.z+Math.sin(a)*3,Math.cos(a)*5,.4,Math.sin(a)*5,.6,.56,.5,.35,1.6,.9,0,.8);}}
    this.sonido(g);}
  estela(g,dt,tierra,agua){
    if(!g.fx?.smoke||(!agua&&!tierra)||Math.abs(this.v)<5||g.cam.position.distanceTo(this.pos)>100)return;
    this.particula=(this.particula||0)-dt;
    if(this.particula>0)return;
    this.particula=.055;
    const s=Math.sin(this.yaw),c=Math.cos(this.yaw),z=-this.T.largo*.37;
    for(const lado of this.T.moto?[0]:[-1,1]){
      const x=lado*this.T.ancho*.4,u=lado*(agua?2:.55);
      g.fx.smoke.add(this.pos.x+s*z+c*x,this.pos.y+.14,this.pos.z+c*z-s*x,
        c*u-s*this.v*.1,agua?1.1:.6,-s*u-c*this.v*.1,agua?.83:.49,agua?.93:.38,agua?1:.23,.36,.35,.55,0,.7);
    }
  }
  animaRuedas(dt){
    if(this.T.aire){const u=this.m.userData;this.rpm=this.roto?0:1;u.rotor.rotation.y+=dt*38*this.rpm;u.cola.rotation.x+=dt*55*this.rpm;return;}
    for(const rueda of this.m.userData.ruedas){
      rueda.children[0].rotation.x+=this.v*dt/this.T.ruedas;
      if(!this.T.tanque&&!this.T.orugas&&rueda.position.z>0)rueda.rotation.y=-this.giro*.45/(1+Math.abs(this.v)*.08);
    }
  }
  carretera(g){
    const {x,z}=this.pos,G=g.w.gen;
    if(Math.hypot(x-this.cx,z-this.cz)<1)return this.cr;
    this.cx=x;this.cz=z;
    for(const p of G.pueblos)if(Math.hypot(p.x-x,p.z-z)<p.R)return this.cr=true;
    for(const {P} of G.carreteras)for(let i=1;i<P.length;i++){
      const [a,b]=P[i-1],[u,v]=P[i];
      if(x<Math.min(a,u)-4||x>Math.max(a,u)+4||z<Math.min(b,v)-4||z>Math.max(b,v)+4)continue;
      const dx=u-a,dz=v-b,t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1);
      if(Math.hypot(x-a-t*dx,z-b-t*dz)<=3.75)return this.cr=true;
    }
    return this.cr=false;
  }
  // choque con cajas del mapa (arboles, muros, otros vehiculos): >0 si hay que retroceder
  choca(g){const T=this.T,W=g.w,s=Math.sin(this.yaw),c=Math.cos(this.yaw),r=T.ancho*.48,n=T.largo>3?3:2,y0=this.pos.y+.5,y1=this.pos.y+T.cuerpo+.3;
    for(let i=0;i<n;i++){const f=(n===1?0:i/(n-1)-.5)*(T.largo-T.ancho*.9),x=this.pos.x+s*f,z=this.pos.z+c*f;
      for(const b of W.near(x,z,r,TMP)){if(b.veh===this||b.y1<y0||b.y0>y1||b.terreno)continue;if(b.x1>x-r&&b.x0<x+r&&b.z1>z-r&&b.z0<z+r){
        if(this.t==='monster'&&b.veh&&b.veh.T.cuerpo<1.6&&Math.abs(this.v)>7){
          if(g.t>=(this.aplasta||0)){this.aplasta=g.t+.6;b.veh.dano(g,1100,this.conductor);this.vy=5;}
          continue;
        }
        return 1;
      }}}return 0;}
  atropella(g){const T=this.T,r=T.largo/2+.3;for(const e of g.ents){if(!e.alive||e.veh===this||e.cae)continue;const dx=e.pos.x-this.pos.x,dz=e.pos.z-this.pos.z;if(Math.abs(dx)>r||Math.abs(dz)>r||Math.abs(e.pos.y-this.pos.y)>1.6)continue;
      const s=Math.sin(this.yaw),c=Math.cos(this.yaw),fw=dx*s+dz*c,lt=dx*c-dz*s;if(Math.abs(fw)>T.largo/2+.3||Math.abs(lt)>T.ancho/2+.35)continue;
      if(g.t-(e.atropT||0)<.5)continue;e.atropT=g.t;const q=(Math.abs(this.v)-3)*8.5,by=this.conductor||this.ultimoConductor;if(!by||g.enemies(by,e))g.damage(e,q,by||e,false,this.pos.clone(),{name:'Atropello',dmg:q});
      e.vel.x+=s*this.v*.5+c*Math.sign(lt)*4;e.vel.z+=c*this.v*.5-s*Math.sign(lt)*4;e.vel.y=4;e.ground=false;this.v*=.85;}}
  explota(g){this.roto=true;this.v=0;g.explode(this.pos.clone().setY(this.pos.y+.8),this.ultimo||this.ultimoConductor||{name:'Vehículo',team:-99,pos:this.pos,k:0,hs:0,gold:0,streak:0,multi:0,lastK:-9},{name:'Explosión de vehículo',dmg:140,rad:7});
    for(let i=0;i<this.asientos.length;i++){const e=this.asientos[i];if(e){this.baja(g,e);if(e.alive)g.damage(e,999,this.ultimo||null,false,this.pos.clone(),{name:'Explosión de vehículo'});}}
    this.carboniza();}
  carboniza(){
    this.m.traverse(o=>{if(o.isMesh)o.material=mt('#1c1a18',{roughness:.95,metalness:.1});});this.so?.stop();this.so=null;}
  // subir y bajar
  sube(e,i){if(this.roto||e.veh||!Number.isInteger(i)||i<0||i>=this.asientos.length||this.asientos[i])return false;this.asientos[i]=e;e.veh=this;e.asi=i;if(i===0){this.ultimoConductor=e;if(e.player||!e.rem&&!e.aj){this.remoto=0;this.red=null;}}return true;}
  baja(g,e,fuera){const i=this.asientos.indexOf(e);if(i<0)return;if(i===0)this.vistaPiloto(false);this.asientos[i]=null;e.veh=null;e.asi=-1;
    if(fuera!==false){// a un lado, donde haya sitio
      // del helicóptero en vuelo se sale al aire, a su lado (br.js abre la caída libre)
      if(this.T.aire&&this.pos.y-g.w.suelo(this.pos.x,this.pos.y,this.pos.z)>4){const d=i%2?1:-1;e.pos.set(this.pos.x+Math.cos(this.yaw)*d*2,this.pos.y-.5,this.pos.z-Math.sin(this.yaw)*d*2);e.vel.set(Math.sin(this.yaw)*this.v*.6,0,Math.cos(this.yaw)*this.v*.6);return;}
      // primero a los lados, luego delante y detrás; si todo está tapado (entre una pared y otro coche), encima del techo.
      // Antes, con los dos lados ocupados, te dejaba metido dentro de lo del segundo lado
      // Se puede bajar hasta 4,5 m (helicóptero flotando cerca del suelo), pero no más: de un puente no te deja caer al río
      const s=Math.sin(this.yaw),c=Math.cos(this.yaw),side=i%2?1:-1,an=this.T.ancho/2+.7,la=this.T.largo/2+.7;let sale=false;
      for(const[u,w]of[[side*an,0],[-side*an,0],[0,la],[0,-la],[side*an,la],[-side*an,la],[side*an,-la],[-side*an,-la]]){const x=this.pos.x+c*u+s*w,z=this.pos.z-s*u+c*w,y=Math.max(g.w.suelo(x,this.pos.y+2,z),this.T.agua?AGUA-1.25:-99);
        if(y-this.pos.y<3&&this.pos.y-y<4.5&&g.w.free(x,y+.05,z,.36,1.7)){e.pos.set(x,y+.05,z);sale=true;break;}}
      if(!sale)e.pos.set(this.pos.x,this.pos.y+(this.T.cuerpo||1.2)+.25,this.pos.z);
      e.vel.set(Math.sin(this.yaw)*this.v*.6,0,Math.cos(this.yaw)*this.v*.6);
      // bajarse en marcha hace daño
      if(Math.abs(this.v)>9)g.damage(e,(Math.abs(this.v)-9)*6,null,false,e.pos.clone(),{name:'Caída'});}}
  sonido(g){if(this.T.aire){const d=g.cam.position.distanceTo(this.pos);if(this.roto||d>700||(this.rpm||0)<.05){if(this.so){this.so.stop();this.so=null;}return;}
      if(!this.so)this.so=bucle('avion');const dentro=g.p.veh===this;this.so.set(.35+this.rpm*.6,(.7+this.rpm*.6)*(dentro?.9:1),dentro?null:this.pos);return;}
    const lejos=g.cam.position.distanceTo(this.pos);if(this.roto||lejos>140||(!this.conductor&&Math.abs(this.v)<.5)){if(this.so){this.so.stop();this.so=null;}return;}
    const dentro=g.p.veh===this,vel=Math.abs(this.v)/this.T.vmax;
    const carga=this.gas>0&&this.conductor&&!this.frenando?Math.abs(this.in.th):0;
    // Umbrales separados para evitar cambios continuos en una pendiente.
    const n=this.T.moto?6:5;
    if(this.v<0||this.T.agua)this.marcha=1;
    else{
      while(this.marcha<n&&vel>this.marcha/n)this.marcha++;
      while(this.marcha>1&&vel<(this.marcha-1)/n-.055)this.marcha--;
    }
    const rpm=this.T.agua?vel:vel*n/this.marcha;
    const patina=this.T.agua?0:this.T.tanque?clamp(Math.abs(this.giro||0)*.9,0,1):clamp(Math.abs(this.deriva)*3+(this.frenando?vel*.55:0),0,1);// el tanque chirría al girar las orugas
    if(!this.so)this.so=bucle(this.T.tanque?'tanque':'motor',this.t);
    this.so.set(clamp(rpm*.89+carga*.11,0,1.15),dentro?.55:.8,dentro?null:this.pos,
      carga,vel,patina,this.cr===false,this.gas>0&&!!this.conductor);
  }
  quita(g){for(const b of this.cajas)g.w.quita(b);this.m.removeFromParent();this.so?.stop();}
}
const TMP=[];

// ---------- conduccion de los bots: hacia un punto, evitando el agua y los obstaculos ----------
export function conduce(g,v,meta,dt){const I=v.in,dx=meta.x-v.pos.x,dz=meta.z-v.pos.z,d=Math.hypot(dx,dz),want=Math.atan2(dx,dz),da=angDiff(want,v.yaw);
  I.st=clamp(-da*1.8,-1,1);I.th=d>25?(Math.abs(da)>1.4?.4:1):d>8?.4:0;I.freno=d<8;I.turbo=false;
  // atascado: marcha atras un momento
  v.atasco=(v.atasco||0)+(Math.abs(v.v)<1.2&&I.th>0?dt:-dt*2);v.atasco=clamp(v.atasco,0,4);if(v.atasco>1.6){I.th=-1;I.st=-I.st;if(v.atasco>3){v.atasco=0;v.atascos=(v.atascos||0)+1;}}if(Math.abs(v.v)>6)v.atascos=0;// atascos: veces seguidas que ha tenido que dar marcha atrás
  // no meterse en el agua con un coche
  if(!v.T.agua){const s=Math.sin(v.yaw),c=Math.cos(v.yaw),x=v.pos.x+s*14,z=v.pos.z+c*14;if(g.w.suelo(x,v.pos.y+3,z)<AGUA-.6){I.th=-.6;I.st=da>0?-1:1;}}
  return d;}
