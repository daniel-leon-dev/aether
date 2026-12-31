// Modelo de la excavadora de la Batalla real: orugas, cabina giratoria amarilla y un brazo con cuchara delante.
// Mira a +z como el resto de vehículos. userData.brazo, palo y cubo son los tres giros del brazo (brexcavadora.js).
import {THREE} from './util.js';

import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {desgaste} from './desgaste.js';

// Agrupar solo las piezas rígidas del mismo pivote.
function agrupa(p){
  const lotes=new Map();
  for(const o of [...p.children]){
    if(!o.isMesh)continue;
    o.updateMatrix();
    const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
    geo.applyMatrix4(o.matrix);
    if(!lotes.has(o.material))lotes.set(o.material,[]);
    lotes.get(o.material).push(geo);p.remove(o);
  }
  for(const [mat,geos] of lotes){
    const m=new THREE.Mesh(mergeGeometries(geos),mat);
    m.castShadow=m.receiveShadow=true;p.add(m);
  }
}
const MAT={};
const mt=(c,o={})=>MAT[c+JSON.stringify(o)]||(MAT[c+JSON.stringify(o)]=o.transparent||(o.roughness??0)>=.8?new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.25,...o}):desgaste(new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.25,...o}),1.3));
function caja(p,m,w,h,d,x,y,z,rx=0){const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.rotation.x=rx;q.castShadow=q.receiveShadow=true;p.add(q);return q;}
function cil(p,m,r,l,x,y,z,ejeX=true,seg=14){const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg),m);if(ejeX)q.rotation.z=Math.PI/2;q.position.set(x,y,z);q.castShadow=true;p.add(q);return q;}

export function excavadoraModelo(color='#e3a51c'){
  const g=new THREE.Group(),am=mt(color),osc=mt('#2b2d2f',{metalness:.5,roughness:.6}),goma=mt('#1c1d1e',{metalness:.1,roughness:.9}),acero=mt('#8b9095',{metalness:.8,roughness:.35}),
    vid=mt('#203440',{metalness:.9,roughness:.1,transparent:true,opacity:.75}),neg=mt('#141414',{roughness:.8}),luz=new THREE.MeshBasicMaterial({color:'#ffe9a8',toneMapped:false});
  const ruedas=[];
  // tren de orugas: dos zapatas largas con rodillos que giran
  for(const s of[-1,1]){
    const x=s*1.08;
    caja(g,goma,.49,.59,4.35,x,.42,-.2);
    for(let i=0;i<6;i++){
      const r=new THREE.Group();r.position.set(s*1.33,.42,-2.2+i*.8);
      const eje=new THREE.Group();r.add(eje);
      cil(eje,osc,.34,.19,0,0,0);cil(eje,acero,.245,.21,0,0,0);
      cil(eje,neg,.117,.24,0,0,0);caja(eje,osc,.224,.07,.45,0,0,0);
      agrupa(eje);g.add(r);ruedas.push(r);
    }
    for(const lado of [-1,1]){
      const y=.42+lado*.36;
      caja(g,goma,.72,.095,4.1,x,y,-.2);
      for(let i=0;i<18;i++)caja(g,osc,.745,.045,.086,x,y+lado*.045,-2.14+i*.228);
      for(let i=0;i<7;i++){
        const a=(i+.5)*Math.PI/7;
        caja(g,goma,.73,.11,.163,x,.42-.36*Math.cos(a),-.2+lado*(2.05+.36*Math.sin(a)),-lado*a);
      }
    }
  }
  caja(g,osc,1.4,.35,2.8,0,.55,-.2);
  // giro y chasis de arriba
  cil(g,osc,.9,.3,0,.88,-.2,false,20);
  const sup=new THREE.Group();sup.position.set(0,1.03,-.3);g.add(sup);
  caja(sup,am,2.5,.95,3.3,0,.48,-.2);// cuerpo
  caja(sup,osc,2.52,.12,3.32,0,.02,-.2);
  caja(sup,am,2.4,.85,.75,0,.55,-2.15);// contrapeso
  for(let i=0;i<5;i++)caja(sup,osc,1.1,.04,.08,.55,1.01,-1.6+i*.22);// rejilla del motor
  const tubo=cil(sup,osc,.07,.7,.85,1.3,-1.1,false,8);tubo.rotation.z=0;
  // cabina a la izquierda
  caja(sup,am,1.05,.37,1.5,-.68,1.13,.45);
  caja(sup,vid,1.05,1.09,.035,-.68,1.85,-.296);
  caja(sup,goma,.63,.54,.12,-.68,1.59,.05);
  caja(sup,osc,.88,.29,.26,-.68,1.45,.99);
  for(const x of [-1.21,-.15]){
    for(const z of [-.26,1.18])caja(sup,osc,.074,1.22,.076,x,1.9,z);
    caja(sup,osc,.058,1.22,.047,x,1.9,.26);
    caja(sup,osc,.078,.115,1.57,x,2.44,.45);
  }
  for(const lado of [-1,1]){
    caja(sup,osc,.05,.11,3.28,lado*1.25,.12,-.2);
    for(let i=0;i<3;i++){
      const banda=caja(sup,neg,.018,.38,.1,lado*1.26,.59,-.14+i*.2);
      banda.rotation.x=-.4;
    }
    caja(sup,osc,.035,.61,1.15,lado*1.255,.57,-.93);
    for(let j=0;j<6;j++)caja(sup,acero,.042,.034,.95,lado*1.28,.36+j*.085,-.93);
    caja(sup,osc,.12,.19,.05,lado*.98,.75,-2.535);
    caja(sup,mt('#af291f'),.09,.12,.04,lado*.98,.75,-2.565);
  }
  cil(sup,neg,.105,.1,-.68,2.61,.45,false);
  cil(sup,mt('#ff981c',{emissive:'#d95c02'}),.09,.15,-.68,2.73,.45,false);
  for(let i=0;i<3;i++)caja(sup,acero,.32,.053,.5,-1.34,.26+i*.29,.83);
  caja(sup,vid,.02,1.05,1.25,-1.21,1.85,.45);caja(sup,vid,.85,1.05,.02,-.68,1.85,1.21);caja(sup,vid,.02,1.05,1.25,-.15,1.85,.45);
  caja(sup,am,1.12,.08,1.6,-.68,2.53,.45);
  for(const x of[-.92,-.44]){const f=new THREE.Mesh(new THREE.CircleGeometry(.09,10),luz);f.position.set(x,2.42,1.23);sup.add(f);}
  // franjas de aviso en el contrapeso
  for(let i=0;i<6;i++)caja(sup,i%2?neg:mt('#f2d43a'),.38,.18,.02,-1+i*.4,.4,-2.53);
  // el brazo: pluma, balancín y cuchara (cada uno gira en su pivote)
  const brazo=new THREE.Group();brazo.position.set(.45,1.05,1.05);sup.add(brazo);
  caja(brazo,am,.42,.5,3.4,0,.0,1.6);caja(brazo,osc,.12,.12,2.4,.24,-.2,1.2);// pluma con su pistón
  const palo=new THREE.Group();palo.position.set(0,0,3.25);brazo.add(palo);
  caja(palo,am,.34,.4,2.3,0,0,1.05);cil(palo,acero,.16,.5,0,0,0);
  const cubo=new THREE.Group();cubo.position.set(0,0,2.15);palo.add(cubo);
  cil(cubo,acero,.13,.6,0,0,0);
  caja(cubo,osc,1.05,.75,.12,0,-.42,.18,.2);caja(cubo,osc,1.05,.12,.7,0,-.8,-.08);
  for(const s of[-1,1])caja(cubo,osc,.08,.75,.7,s*.5,-.45,-.08);
  for(let i=0;i<5;i++){const d=new THREE.Mesh(new THREE.ConeGeometry(.06,.2,6),acero);d.rotation.x=Math.PI;d.position.set(-.4+i*.2,-.92,-.38);cubo.add(d);}
  for(const s of [-1,1]){
    cil(cubo,acero,.12,.055,s*.55,-.28,-.04);
    caja(cubo,acero,.045,.58,.075,s*.55,-.49,-.28,.32);
    cil(sup,osc,.033,.69,s*.99,1.31,-.85,false);
    cil(sup,osc,.033,.69,s*.99,1.31,-1.62,false);
    cil(sup,osc,.033,.81,s*.99,1.65,-1.235,false).rotation.x=Math.PI/2;
  }
  // Articulaciones, latiguillos y vástagos cromados.
  for(const [p,largo,alto] of [[brazo,3.25,.25],[palo,2.15,.2]]){
    cil(p,osc,.22,.55,0,0,0);cil(p,acero,.125,.59,0,0,0);
    for(const lado of [-1,1]){
      const x=lado*.125;
      cil(p,neg,.032,largo,x,alto+.012,largo/2,false,8).rotation.x=Math.PI/2;
      for(const z of [.32,largo-.32])caja(p,osc,.105,.12,.095,x,alto,z);
    }
    cil(p,osc,.106,largo*.51,0,alto+.1,largo*.33,false).rotation.x=Math.PI/2;
    cil(p,acero,.062,largo*.34,0,alto+.1,largo*.75,false).rotation.x=Math.PI/2;
    for(const z of [.1,largo-.23])caja(p,am,.21,.17,.13,0,alto+.06,z);
  }
  caja(cubo,acero,1.1,.08,.14,0,-.856,-.38);
  for(const x of [-.35,0,.35])caja(cubo,neg,.065,.66,.076,x,-.44,.259,.2);
  // pose de reposo: brazo levantado, cuchara recogida
  brazo.rotation.x=-.55;palo.rotation.x=1.25;cubo.rotation.x=.6;
  // luces de freno detrás
  const freno=new THREE.Group();for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.2,.1,.02),new THREE.MeshBasicMaterial({color:'#ff3020',toneMapped:false}));l.position.set(s*1,.75,-2.595);freno.add(l);}sup.add(freno);freno.visible=false;
  for(const p of [g,sup,brazo,palo,cubo])agrupa(p);
  g.userData={personaje:1,ruedas,freno,brazo,palo,cubo,sup};return g;}
