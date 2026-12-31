import {THREE as T} from './util.js';

// Una vela compartida por color de equipo. Cada saltador anima su propio grupo.
const modelos=new Map();
export function paracaidas(col){
  if(!modelos.has(col))modelos.set(col,ala(col));
  return modelos.get(col).clone();
}

function ala(col){
  const g=new T.Group(),vela=new T.Group();
  vela.name='vela';g.add(vela);
  const pos=[],rgb=[],cuerdas=[],marfil=new T.Color('#fff5dd'),equipo=new T.Color(col);
  const oscuro=new T.Color('#222a36'),borde=equipo.clone().multiplyScalar(.48);
  function panel(a,b,c,d,color){
    for(const p of [a,b,c,a,c,d]){
      pos.push(...p);rgb.push(color.r,color.g,color.b);
    }
  }
  // Perfil de cada celda desde la toma de aire hasta el borde de fuga.
  const perfil=[[-1.42,.15],[-1.22,.31],[-.65,.39],[.1,.33],[.9,.15],[1.45,-.08],[.9,-.14],[-.5,-.21],[-1.42,-.16]];
  function punto(i,u,j){
    const t=(i+u-4.5)/4.5,a=t*.69,[z,h]=perfil[j];
    const radio=6.2+h+(j<6?1:-1)*.075*Math.sin(Math.PI*u);
    return [radio*Math.sin(a),radio*Math.cos(a)-1.3,z*(1-.16*t*t)+.18*t*t];
  }
  for(let i=0;i<9;i++){
    const color=i===1||i===7?marfil:equipo;
    for(let k=0;k<4;k++){
      const u=k/4,v=(k+1)/4;
      for(let j=0;j<perfil.length;j++){
        const l=(j+1)%perfil.length;
        const tinta=j===8?oscuro:j===4||j===5?borde:j===0?marfil:color;
        panel(punto(i,u,j),punto(i,u,l),punto(i,v,l),punto(i,v,j),tinta);
      }
    }
    const a=punto(i,0,0),b=punto(i,0,8);
    cuerdas.push(...a,...b);
  }
  for(const s of [-1,1]){
    const i=s<0?0:9;
    for(const [a,b,c,d] of [[0,1,7,8],[1,2,6,7],[2,3,4,6],[4,5,6,4]])panel(punto(i,0,a),punto(i,0,b),punto(i,0,c),punto(i,0,d),equipo);
    const a=punto(i,0,8),b=punto(i,0,6);
    panel(a,b,[b[0]-.36*s,b[1]-.74,b[2]-.26],[a[0]-.31*s,a[1]-.5,a[2]+.42],borde);
    for(const j of [6,8]){
      const arnes=[s*.24,1.64,j===6?.12:-.12],nudo=[s*.54,2.25,j===6?.29:-.34];
      cuerdas.push(...arnes,...nudo);
      for(let k=0;k<5;k++)cuerdas.push(...nudo,...punto(i-s*k,0,j));
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  const tela=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92}));
  tela.castShadow=true;vela.add(tela);
  vela.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(cuerdas,3)),new T.LineBasicMaterial({color:'#282930'})));
  g.traverse(o=>o.userData.keep=1);
  return g;
}
