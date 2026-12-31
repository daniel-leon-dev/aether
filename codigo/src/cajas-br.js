import {THREE as T} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Una malla compartida por acabado. La baliza usa su propio material luminoso.
const modelos=new Map();
export function cajaModelo(color='#795b39'){
  if(!modelos.has(color))modelos.set(color,construye(color,false));
  return modelos.get(color).clone();
}
export function cajaSuministro(){
  if(!modelos.has('aire'))modelos.set('aire',construye('#c53929',true));
  return modelos.get('aire').clone();
}

function construye(color,aire){
  const g=new T.Group(),piezas=[],acero='#343b40',canto='#787e7b',marfil='#f3ead2',cincha='#efad33';
  const base=new T.Color(color),oscuro=base.clone().multiplyScalar(.52),luz=base.clone().multiplyScalar(1.3);
  function bloque(c,w,h,d,x,y,z,angulo=0,giro=0){
    const q=new T.BoxGeometry(w,h,d).rotateZ(angulo).translate(x,y,z).rotateY(giro);
    const rgb=new T.Color(c),datos=new Float32Array(q.attributes.position.count*3);
    for(let i=0;i<datos.length;i+=3)rgb.toArray(datos,i);
    q.setAttribute('color',new T.BufferAttribute(datos,3));piezas.push(q);
  }
  if(aire){
    for(const z of [-.6,0,.6])bloque('#805937',1.5,.1,.16,0,.05,z);
    for(let i=-2;i<=2;i++)bloque('#ab8257',.23,.05,1.5,i*.3,.125,0);
    bloque(oscuro,1.34,.99,1.34,0,.65,0);
    for(let i=0;i<4;i++){
      const giro=i*Math.PI/2;
      const cara=(c,w,h,d,x,y,z,a=0)=>bloque(c,w,h,d,x,y,z,a,giro);
      cara(base,1.3,.86,.036,0,.65,.67);
      cara(marfil,1.3,.095,.04,0,.92,.674);
      cara(acero,.1,1.05,.1,.67,.67,.67);
      for(const y of [.2,1.12]){
        cara(acero,1.36,.1,.09,0,y,.685);
        for(const x of [-.57,.57])cara(canto,.045,.045,.02,x,y,.735);
      }
      for(const s of [-1,1]){
        cara(cincha,.086,1.04,.05,s*.395,.68,.714);
        cara(acero,.126,.17,.045,s*.395,.49,.729);
        cara(canto,.079,.084,.02,s*.395,.49,.754);
        cara(marfil,.29,.084,.02,s*.109,.623,.694,-s*.63);
        cara(marfil,.29,.084,.02,s*.109,.467,.694,-s*.63);
      }
    }
    bloque(base,1.31,.06,1.31,0,1.14,0);
    for(const s of [-1,1]){
      bloque(cincha,.086,.04,1.478,s*.395,1.19,0);
      bloque(cincha,1.478,.04,.086,0,1.2,s*.395);
    }
    bloque(acero,.24,.055,.24,0,1.19,0);
    const baliza=new T.Mesh(new T.CylinderGeometry(.075,.09,.115,16),new T.MeshStandardMaterial({color:'#ff8536',emissive:'#ff4714',emissiveIntensity:1.55}));
    baliza.position.y=1.27;g.add(baliza);
  }else{
    bloque(oscuro,.88,.51,.58,0,.266,0);
    for(let i=0;i<4;i++){
      bloque(i%2?base:luz,.93,.079,.148,0,.547,(i-1.5)*.156);
      for(const s of [-1,1])bloque(i%2?base:luz,.9,.113,.025,0,.077+i*.122,s*.29);
    }
    for(const s of [-1,1]){
      bloque(acero,.065,.593,.642,s*.342,.297,0);
      bloque(acero,.05,.116,.21,s*.447,.31,0);
      bloque(canto,.035,.038,.18,s*.476,.33,0);
      for(const z of [-.314,.314]){
        bloque(acero,.086,.16,.026,s*.21,.466,z);
        bloque(canto,.056,.075,.036,s*.21,.47,z);
        for(const y of [.08,.44,.55])bloque(canto,.026,.026,.03,s*.342,y,z);
      }
      bloque(marfil,.035,.009,.48,s*.118,.589,0);
    }
  }
  const m=new T.Mesh(mergeGeometries(piezas),new T.MeshStandardMaterial({vertexColors:true,roughness:aire?.61:.84,metalness:aire?.23:.08}));
  m.castShadow=m.receiveShadow=true;g.add(m);
  g.traverse(o=>o.userData.keep=1);
  return g;
}
