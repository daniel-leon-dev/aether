import {THREE as T} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Transporte de ala alta. El morro mira hacia +Z y las hélices giran en XY.
export function avionModelo(){
  const avion=new T.Group(),lotes=new Map(),helices=avion.userData.helices=[];
  const gris=0x829397,claro=0xb6c1bd,oscuro=0x354651,negro=0x16242e,ambar=0xf6a039;
  function pieza(geo,color,x=0,y=0,z=0){
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');g.translate(x,y,z);
    if(!lotes.has(color))lotes.set(color,[]);
    lotes.get(color).push(g);
  }
  function ovalo(x,y,z,a,b,c,color){
    pieza(new T.SphereGeometry(1,24,14).scale(a,b,c),color,x,y,z);
  }
  function caja(x,y,z,a,b,c,color){
    pieza(new T.BoxGeometry(a,b,c),color,x,y,z);
  }
  // Anillos de sección elíptica con la cola levantada sobre la rampa.
  function casco(perfil,color){
    const puntos=[],caras=[],n=36;
    for(const [z,y,w,h] of perfil)for(let j=0;j<n;j++){
      const a=j*2*Math.PI/n;
      puntos.push(w*Math.cos(a),y+h*Math.sin(a),z);
    }
    for(let i=0;i<perfil.length-1;i++)for(let j=0;j<n;j++){
      const a=i*n+j,b=i*n+(j+1)%n;
      caras.push(a,b,a+n,b,b+n,a+n);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(puntos,3));
    g.setIndex(caras);g.computeVertexNormals();pieza(g,color);
  }
  casco([[-21,2.4,0,0],[-20,2.4,.65,.65],[-16,2,1.35,1.25],[-11,.8,2.42,2.18],
    [-8,0,2.85,2.85],[10,0,2.85,2.85],[13,0,2.72,2.64],[15,-.25,2.38,2.1],
    [17,-.55,1.65,1.44],[18,-.62,.92,.92],[18.45,-.62,0,0]],gris);
  casco([[-14,1.52,1.82,1.64],[-13,1.28,2.04,1.83]],ambar);
  casco([[-12.8,1.23,2.08,1.86],[-12.48,1.16,2.15,1.92]],oscuro);
  ovalo(0,1.22,14.18,2.42,1.12,2.32,negro);
  ovalo(0,1.91,13.55,2.25,.68,1.97,claro);
  ovalo(0,-.85,17.42,1.46,1.13,1.16,oscuro);
  caja(0,1.46,16.35,.13,1.05,.14,gris);
  // Plano trapezoidal con borde biselado, en horizontal o vertical.
  function plano(vertices,grosor,y,color,vertical=false){
    const forma=new T.Shape(vertices.map(([x,z])=>new T.Vector2(x,z)));
    const g=new T.ExtrudeGeometry(forma,{depth:grosor,bevelSize:.07,bevelThickness:.065,bevelSegments:2});
    g.translate(0,0,-grosor/2);
    if(vertical)g.rotateX(Math.PI/2).rotateZ(Math.PI/2);
    else g.rotateX(Math.PI/2);
    pieza(g,color,0,y,0);
  }
  plano([[0,-12],[7.8,-18],[7.8,-21],[0,-20]],.42,2.2,oscuro,true);
  plano([[6.4,-17.35],[7.25,-18],[7.25,-20.97],[6.4,-20.85]],.46,2.2,ambar,true);
  for(const s of [-1,1]){
    const ala=(v,h,y,c)=>plano(v.map(([x,z])=>[s*x,z]),h,y,c);
    ala([[0,6],[9,5.4],[23,1.3],[23,-1.3],[10,-2],[0,-2.8]],.65,1.94,gris);
    ala([[9,5.45],[23,1.35],[23,.94],[9,4.92]],.69,1.95,oscuro);
    ala([[2,-.8],[18,-.85],[18,-1.6],[2,-2.5]],.68,1.94,claro);
    ala([[20,2.1],[21,1.8],[21,-1.4],[20,-1.46]],.71,1.94,ambar);
    ala([[0,-14],[8.6,-18],[8.6,-20],[0,-19.2]],.36,3.35,gris);
    ala([[7.5,-17.55],[8.65,-18],[8.65,-20],[7.5,-19.9]],.4,3.35,ambar);
    ovalo(s*2.52,-1.46,-1,.88,.88,6.35,oscuro);
    for(let i=0;i<8;i++){
      const z=9.7-2.53*i;
      ovalo(s*2.77,.52,z,.12,.43,.43,claro);
      ovalo(s*2.81,.52,z,.12,.32,.32,negro);
    }
    for(const x of [7,14]){
      const z=x===7?4.65:2.9;
      ovalo(s*x,1,z,1.16,1.25,4.25,oscuro);
      for(const [dz,r,d,c] of [[2.3,1.09,2,gris],[3.3,1.1,.38,ambar],[3.6,1.02,.35,negro]]){
        pieza(new T.CylinderGeometry(r,r,d,24).rotateX(Math.PI/2),c,s*x,1,z+dz);
      }
      ovalo(s*x,1,z+4,.56,.56,.97,claro);
      const rotor=new T.Group();rotor.position.set(s*x,1,z+3.89);
      const pala=new T.BoxGeometry(.32,2.36,.1).translate(0,1.43,0);
      const aspas=Array.from({length:6},(_,i)=>pala.clone().rotateZ(i*Math.PI/3));
      rotor.add(new T.Mesh(mergeGeometries(aspas),new T.MeshStandardMaterial({color:negro})));
      avion.add(rotor);helices.push(rotor);
    }
    const luz=new T.Mesh(new T.SphereGeometry(.21,10,8),new T.MeshBasicMaterial({color:s>0?0xff4036:0x42ff9c}));
    luz.position.set(s*23,2,0);avion.add(luz);
  }
  for(const [color,piezas] of lotes){
    const mat=new T.MeshStandardMaterial({color,roughness:color===negro?.23:.59,metalness:.27});
    avion.add(new T.Mesh(mergeGeometries(piezas),mat));
  }
  avion.traverse(o=>{if(o.isMesh)o.userData.keep=1;});
  return avion;
}
