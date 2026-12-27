import {THREE} from './util.js';

export function cubre(p,origen,parte){
  if(p.st?.id!=='bastion'||p.sprint||p.draw>.15||p.melee>0||p.toss>0||p.usa||p.slide>0)return false;
  const firme=p.ads>=.75;
  if(parte==='head'&&!firme||parte==='leg'&&!(firme&&p.crouch))return false;
  const x=origen.x-p.pos.x,z=origen.z-p.pos.z;
  return -x*Math.sin(p.yaw)-z*Math.cos(p.yaw)>Math.hypot(x,z)*(firme?.57:.84);
}

// Placa central, alas plegadas, junta del visor y asas independientes.
let plantilla;
export function bastion(){
  if(plantilla)return plantilla.clone();
  const g=new THREE.Group(),metal=(color,metalness=.6)=>new THREE.MeshStandardMaterial({color,metalness,roughness:.43});
  const acero=metal(0x536575),placa=metal(0x233440),goma=metal(0x101920,.08),oro=metal(0xffad39,.3);
  const luz=new THREE.MeshBasicMaterial({color:0x64efff});
  const cristal=new THREE.MeshStandardMaterial({color:0x83ddff,roughness:.18,transparent:true,opacity:.09,depthWrite:false});
  function pieza(m,x,y,z,w,h,d,ry=0,rz=0){
    const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
    o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.userData.keep=1;g.add(o);
  }
  pieza(placa,0,-.415,0,.62,1.05,.043);
  pieza(cristal,0,.23,0,.56,.24,.012);
  pieza(placa,0,.38,0,.62,.07,.045);
  for(const y of [.105,.355,-.925])pieza(goma,0,y,0,.63,.03,.063);
  for(const s of [-1,1]){
    pieza(acero,s*.294,.23,0,.043,.25,.05);
    pieza(placa,s*.362,-.264,.022,.12,1.35,.043,-s*.38);
    pieza(goma,s*.418,-.264,.045,.02,1.35,.062,-s*.38);
    for(const y of [.30,.16,.06,-.32,-.86])pieza(acero,s*.267,y,0,.018,.018,.068,0,.78);
    for(const y of [.125,.335])pieza(luz,s*.235,y,.028,.058,.004,.004);
    pieza(goma,s*.16,-.075,.09,.033,.2,.033);
    for(const y of [.018,-.168])pieza(acero,s*.16,y,.055,.048,.03,.085);
    pieza(acero,s*.23,-.52,0,.032,.6,.069);
    for(let i=0;i<3;i++)pieza(oro,s*(.09+i*.051),.052,0,.027,.049,.048,0,-s*.42);
    for(let i=0;i<2;i++)pieza(oro,s*.088,-.39-i*.09,-.026,.196,.035,.01,0,s*.45);
  }
  pieza(goma,0,.05,.024,.12,.04,.01);
  pieza(luz,0,.05,.031,.083,.006,.003);
  plantilla=g;
  return g.clone();
}
