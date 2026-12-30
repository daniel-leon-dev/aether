// Modelo del tanque de la Batalla real (la lógica va en brtanque.js). Solo usa THREE para que vehiculos.js lo pueda cargar en las pruebas.
import {THREE} from './util.js';

// ---------- modelo: casco con glacis, orugas con ruedas, torreta y cañón largo (mira a +z) ----------
export function tanqueModelo(color){const g=new THREE.Group(),M={};const mt=(c,o={})=>M[c+JSON.stringify(o)]||(M[c+JSON.stringify(o)]=new THREE.MeshStandardMaterial({color:c,roughness:.75,metalness:.35,...o}));
  const c=mt(color),osc=mt('#2b2d2a',{roughness:.9,metalness:.2}),met=mt('#4a4d48',{metalness:.7,roughness:.4});
  const B=(w,h,d,x,y,z,m,p=g)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);q.position.set(x,y,z);p.add(q);return q;};
  // casco y frontal inclinado
  B(2.5,.9,6.2,0,1.05,0,c);const gl=B(2.5,.12,1.4,0,1.32,3.45,c);gl.rotation.x=.55;B(2.5,.5,.9,0,.85,3.3,c);B(3.3,.08,6.6,0,1.52,0,c);
  // orugas: cinta oscura y seis ruedas por lado que giran al andar
  const ruedas=[];for(const s of[-1,1]){B(.75,.9,6.8,s*1.38,.5,0,osc);B(.78,.12,6.9,s*1.38,.98,0,osc);
    for(let i=0;i<6;i++){const r=new THREE.Mesh(new THREE.CylinderGeometry(.36,.36,.2,14),met);r.rotation.z=Math.PI/2;const w=new THREE.Group();w.position.set(s*1.78,.45,-2.6+i*1.04);w.add(r);g.add(w);ruedas.push(w);}}
  // torreta: gira en y; el cañón cabecea en x
  const torreta=new THREE.Group();torreta.position.set(0,1.56,-.4);g.add(torreta);
  B(2.2,.75,2.7,0,.38,0,c,torreta);const t2=B(1.6,.3,1.2,0,.9,-.4,c,torreta);t2.rotation.x=-.05;
  const esc=new THREE.Mesh(new THREE.CylinderGeometry(.38,.42,.22,14),c);esc.position.set(.45,.86,-.5);torreta.add(esc);
  B(.25,.25,.6,-.7,.9,.2,met,torreta);// periscopio
  const canon=new THREE.Group();canon.position.set(0,.42,1.35);torreta.add(canon);
  B(.7,.55,.5,0,0,.1,c,canon);const tubo=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,4.2,12),met);tubo.rotation.x=Math.PI/2;tubo.position.z=2.3;canon.add(tubo);
  const freno=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.45,12),osc);freno.rotation.x=Math.PI/2;freno.position.z=4.35;canon.add(freno);
  const boca=new THREE.Object3D();boca.position.z=4.6;canon.add(boca);
  // luces de freno detrás
  const luces=new THREE.Group();for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.BoxGeometry(.2,.1,.05),new THREE.MeshBasicMaterial({color:'#ff2a1a',toneMapped:false}));l.position.set(s*1.05,1.25,-3.12);luces.add(l);}g.add(luces);luces.visible=false;
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.userData={personaje:1,ruedas,freno:luces,torreta,canon,boca};return g;}
