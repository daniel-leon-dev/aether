// El casco mira a +Z. Cada pieza móvil conserva su propio eje y una sola malla.
import {THREE as T} from './util.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {desgaste} from './desgaste.js';

export function tanqueModelo(color){
  const g=new T.Group(),torreta=new T.Group(),canon=new T.Group(),boca=new T.Object3D();
  const pintura=desgaste(new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.27}),1.4);
  const acero='#50534e',goma='#222421',negro='#111515',marfil='#e5dfbf',vidrio='#4096ac';
  const base=new T.Color(color),sombra=base.clone().multiplyScalar(.55),claro=base.clone().multiplyScalar(1.38);
  const piezas=[];
  function pieza(geo,c,x,y,z,rx=0,ry=0,rz=0){
    const q=geo.index?geo.toNonIndexed():geo;
    q.deleteAttribute('uv');
    q.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))).translate(x,y,z);
    const rgb=new T.Color(c),datos=new Float32Array(q.attributes.position.count*3);
    for(let i=0;i<datos.length;i+=3)rgb.toArray(datos,i);
    q.setAttribute('color',new T.BufferAttribute(datos,3));piezas.push(q);
  }
  function caja(c,w,h,d,...pose){pieza(new T.BoxGeometry(w,h,d),c,...pose);}
  function disco(c,r,h,...pose){pieza(new T.CylinderGeometry(r,r,h,16),c,...pose);}
  function monta(grupo){
    const m=new T.Mesh(mergeGeometries(piezas),pintura);
    m.castShadow=m.receiveShadow=true;grupo.add(m);piezas.length=0;return m;
  }
  // Anillos octogonales con distinto vuelo frontal para el glacis y las mejillas.
  function blindaje(c,...filas){
    const puntos=[],caras=[];
    for(const [y,w,atras,frente,b] of filas){
      const k=puntos.length/3;
      for(const [x,z] of [[-w+b,atras],[-w,atras+b],[-w,frente-b],[b-w,frente],[w-b,frente],[w,frente-b],[w,atras+b],[w-b,atras]])puntos.push(x,y,z);
      if(k)for(let i=0;i<8;i++){
        const a=k+i,j=k+(i+1)%8;
        caras.push(a-8,j-8,j,a-8,j,a);
      }
    }
    const k=puntos.length/3-8;
    for(let i=1;i<7;i++)caras.push(0,i+1,i,k,k+i,k+i+1);
    const q=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(puntos,3)).setIndex(caras).toNonIndexed();
    q.computeVertexNormals();pieza(q,c,0,0,0);
  }
  const X=Math.PI/2;
  blindaje(sombra,[.35,1.05,-2.9,2.8,.2],[1,1.28,-3.35,3.55,.22]);
  blindaje(base,[.96,1.64,-3.42,3.63,.32],[1.18,1.7,-3.42,3.57,.32],[1.5,1.52,-3.24,2.16,.22]);
  disco(goma,1.13,.14,0,1.51,-.4);
  // Escotilla del conductor, visor y soportes de remolque.
  disco(sombra,.43,.075,0,1.52,1.74);
  disco(claro,.37,.056,0,1.57,1.74);
  caja(sombra,.64,.14,.23,0,1.62,1.96);
  caja(negro,.54,.085,.025,0,1.63,2.08);
  const luces=new T.Group(),rojo=new T.MeshBasicMaterial({color:0xff3926,toneMapped:false});
  for(const s of [-1,1]){
    const x=s*1.38;
    // Zapatas y nervios de acero, incluida la vuelta sobre las ruedas extremas.
    function eslabon(y,z,a){
      caja(goma,.69,.095,.207,x,y,z,a);
      caja(acero,.71,.032,.054,x,y-.06*Math.cos(a),z-.06*Math.sin(a),a);
    }
    for(let i=0;i<26;i++){
      const z=(i-12.5)*.212;
      eslabon(.078,z,0);eslabon(.918,z,Math.PI);
    }
    for(const lado of [-1,1])for(let i=0;i<7;i++){
      const a=(i+.5)*Math.PI/7;
      eslabon(.498-.44*Math.cos(a),lado*(2.756+.44*Math.sin(a)),-lado*a);
    }
    caja(negro,.4,.72,5.6,x,.52,0);
    for(let i=0;i<7;i++){
      const z=(i-3)*.89;
      caja(i%3===0?sombra:base,.17,.51,.865,s*1.71,1.094,z);
      caja(claro,.2,.055,.864,s*1.71,1.36,z);
      for(const dz of [-.32,.32])disco(acero,.035,.035,s*1.805,1.23,z+dz,0,0,X);
    }
    // Parrillas del motor, escapes y grupos ópticos protegidos.
    caja(negro,1.14,.035,1.03,s*.71,1.51,-2.62);
    for(let i=0;i<11;i++)caja(acero,1.1,.05,.046,s*.71,1.54,-3.07+.09*i,.28);
    caja(goma,.98,.34,.11,s*.59,1.17,-3.43);
    for(let i=0;i<4;i++)caja(acero,.92,.032,.12,s*.59,1.05+i*.076,-3.48);
    caja(negro,.38,.21,.15,s*1.27,1.23,-3.39);
    caja('#932f1e',.28,.115,.04,s*1.27,1.23,-3.48);
    const l=new T.Mesh(new T.BoxGeometry(.28,.115,.04),rojo);
    l.position.set(s*1.27,1.23,-3.49);luces.add(l);
    caja(sombra,.43,.24,.42,s*1.32,1.36,2.94);
    caja(negro,.35,.17,.04,s*1.32,1.36,3.16);
    caja('#ffe2a1',.28,.095,.04,s*1.32,1.36,3.19);
    caja(sombra,.27,.15,.22,s*.71,1.09,3.58);
    pieza(new T.TorusGeometry(.098,.033,6,12),acero,s*.71,1.04,3.72,X);
    for(let i=0;i<3;i++)caja(acero,.38,.07,.17,s*.38,1.45-i*.047,2.5+i*.21,.224);
    caja(marfil,.12,.02,1.25,s*.88,1.35,2.85,.224);
  }
  monta(g);g.add(luces);luces.visible=false;
  const ruedas=[];
  for(const s of [-1,1]){
    disco(goma,.393,.49,0,0,0,0,0,X);
    disco(sombra,.323,.51,0,0,0,0,0,X);
    disco(base,.266,.54,0,0,0,0,0,X);
    disco(acero,.122,.59,0,0,0,0,0,X);
    for(let j=0;j<6;j++)disco(negro,.031,.035,s*.27,.2*Math.sin(j*Math.PI/3),.2*Math.cos(j*Math.PI/3),0,0,X);
    const plantilla=new T.Group();monta(plantilla);
    for(let i=0;i<7;i++){
      const r=plantilla.clone();r.position.set(s*1.435,.51,(i-3)*.913);g.add(r);ruedas.push(r);
    }
  }
  torreta.position.set(0,1.56,-.4);g.add(torreta);
  blindaje(base,[0,1.12,-1.47,1.24,.39],[.33,1.47,-1.64,1.58,.65],[.83,1.12,-1.43,1.01,.36]);
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)caja(i%2?base:claro,.16,.47,.435,s*1.35,.55,-.74+.46*i,0,0,s*.58);
    // Identificación de la unidad y pasamanos de la torreta.
    for(const z of [-.74,-.28])caja(marfil,.018,.34,.086,s*1.428,.60,z,0,0,s*.58);
    caja(acero,.05,.05,1.13,s*1.12,.89,-.24);
    for(const z of [-.78,.30])caja(acero,.05,.16,.05,s*1.12,.82,z);
    // Cestas de estiba y bidones a popa.
    caja(sombra,.91,.46,.41,s*.5,.48,-1.66);
    for(const dx of [-.3,.3])caja(goma,.055,.49,.44,s*.5+dx,.48,-1.66);
    for(const y of [.29,.54])caja(acero,1.04,.04,.05,s*.52,y,-1.91);
    for(let j=0;j<3;j++){
      const x=s*(.79+.125*j);
      disco(acero,.068,.36,x,.75,.91,-.9,0,-s*.44);
      disco(negro,.05,.024,x+s*.08,.86,.91-.13,-.9,0,-s*.44);
    }
    disco(goma,.34,.11,s*.49,.85,-.37);
    disco(claro,.316,.09,s*.49,.94,-.37);
    caja(acero,.22,.07,.07,s*.49,1,-.38);
    caja(sombra,.36,.25,.33,s*.5,.94,.46);
    caja(negro,.31,.17,.04,s*.5,.96,.63);
    caja(vidrio,.245,.11,.025,s*.5,.96,.66);
  }
  disco(acero,.08,.23,-.83,.91,-.92);
  disco(goma,.014,1.16,-.83,1.57,-1.01,-.14);
  monta(torreta);
  canon.position.set(0,.42,1.35);torreta.add(canon);
  caja(sombra,.75,.57,.69,0,0,.07);
  disco(goma,.265,.5,0,0,.48,X);
  disco(acero,.116,3.87,0,0,2.55,X);
  for(const z of [1.1,2.01,2.92])disco(base,.149,.86,0,0,z,X);
  for(const z of [.71,1.54,2.45,3.33])disco(sombra,.165,.075,0,0,z,X);
  for(const z of [3.65,3.81])disco(marfil,.119,.09,0,0,z,X);
  disco(acero,.173,.43,0,0,4.37,X);
  disco(negro,.128,.012,0,0,4.587,X);
  monta(canon);boca.position.z=4.6;canon.add(boca);
  g.userData={personaje:1,ruedas,freno:luces,torreta,canon,boca};return g;
}
