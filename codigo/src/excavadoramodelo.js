// Modelo de la excavadora de la Batalla real: orugas, cabina giratoria amarilla y un brazo con cuchara delante.
// Mira a +z como el resto de vehículos. userData.brazo, palo y cubo son los tres giros del brazo (brexcavadora.js).
import {THREE} from './util.js';

const MAT={};
const mt=(c,o={})=>MAT[c+JSON.stringify(o)]||(MAT[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.25,...o}));
function caja(p,m,w,h,d,x,y,z,rx=0){const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.rotation.x=rx;q.castShadow=q.receiveShadow=true;p.add(q);return q;}
function cil(p,m,r,l,x,y,z,ejeX=true,seg=14){const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,seg),m);if(ejeX)q.rotation.z=Math.PI/2;q.position.set(x,y,z);q.castShadow=true;p.add(q);return q;}

export function excavadoraModelo(color='#e3a51c'){
  const g=new THREE.Group(),am=mt(color),osc=mt('#2b2d2f',{metalness:.5,roughness:.6}),goma=mt('#1c1d1e',{metalness:.1,roughness:.9}),acero=mt('#8b9095',{metalness:.8,roughness:.35}),
    vid=mt('#203440',{metalness:.9,roughness:.1,transparent:true,opacity:.75}),neg=mt('#141414',{roughness:.8}),luz=new THREE.MeshBasicMaterial({color:'#ffe9a8',toneMapped:false});
  const ruedas=[];
  // tren de orugas: dos zapatas largas con rodillos que giran
  for(const s of[-1,1]){
    caja(g,goma,.72,.78,4.9,s*1.08,.42,-.2);caja(g,osc,.5,.36,4.1,s*1.08,.45,-.2);
    for(let i=0;i<5;i++){const r=new THREE.Group();r.position.set(s*1.08,.42,-2.1+i*.95);const c=new THREE.Mesh(new THREE.CylinderGeometry(.26,.26,.56,12),acero);c.rotation.z=Math.PI/2;r.add(c);g.add(r);ruedas.push(r);}
    for(let i=0;i<14;i++)caja(g,neg,.74,.06,.12,s*1.08,.82,-2.5+i*.355);// tejas de la oruga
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
  caja(sup,am,1.05,1.55,1.5,-.68,1.72,.45);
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
  // pose de reposo: brazo levantado, cuchara recogida
  brazo.rotation.x=-.55;palo.rotation.x=1.25;cubo.rotation.x=.6;
  // luces de freno detrás
  const freno=new THREE.Group();for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.2,.1,.02),new THREE.MeshBasicMaterial({color:'#ff3020',toneMapped:false}));l.position.set(s*1,.75,-2.55);freno.add(l);}sup.add(freno);freno.visible=false;
  g.userData={personaje:1,ruedas,freno,brazo,palo,cubo,sup};return g;}
