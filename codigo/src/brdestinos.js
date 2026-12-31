import {THREE as T,rng} from './util.js';
import {Vehiculo} from './vehiculos.js';
import {cajaFuerte,cargaAerea} from './botin.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {dinoModelo,anima,mueveCajas,Dinos,DINO,CLASES} from './brdinos.js';

const cono=new T.ConeGeometry(1,1,7),cubo=new T.BoxGeometry(),gris=0x465564,oro=0xffb521,rojo=0xcd3529,azul=0x208dad,blanco=0xe6e1d1;
cono.userData.comun=true;// la comparten todas las partidas: no se tira al acabar
const materiales=new Map();
function bloque(g,x,y,z,w,h,d,color){
  if(!materiales.has(color))materiales.set(color,new T.MeshStandardMaterial({color}));
  const m=new T.Mesh(cubo,materiales.get(color));m.scale.set(w,h,d);m.position.set(x,y+h/2,z);g.add(m);return m;
}
function cartel(grupo,texto,x,y,z,w){
  const c=document.createElement('canvas');c.width=768;c.height=128;
  const t=c.getContext('2d');t.fillStyle='#132031';t.fillRect(0,0,768,128);
  t.fillStyle='#ffc349';t.font='bold 72px sans-serif';t.textAlign='center';t.fillText(texto.toUpperCase(),384,92,730);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(w,w/6),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  m.position.set(x,y,z);grupo.add(m);return {m,t,tex};
}
// roca: una bola de caras planas deformada al azar (siempre igual con la misma semilla)
function roca(g,r,x,y,z,sx,sy,sz,color=0x6f6a60,gira=true){
  const geo=new T.IcosahedronGeometry(1,1),p=geo.attributes.position,vistos=new Map();
  for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(3)+p.getY(i).toFixed(3)+p.getZ(i).toFixed(3);if(!vistos.has(k))vistos.set(k,.75+r()*.45);const e=vistos.get(k);p.setXYZ(i,p.getX(i)*e,p.getY(i)*e,p.getZ(i)*e);}
  geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.95,flatShading:true}));m.position.set(x,y,z);m.scale.set(sx,sy,sz);if(gira)m.rotation.y=r()*6.28;m.castShadow=m.receiveShadow=true;g.add(m);return m;
}
const luces=new Map(),matPlanta=new T.MeshStandardMaterial({color:0x3f7f3a,flatShading:true});
function luz(g,x,y,z,w,h,d,color){
  if(!luces.has(color))luces.set(color,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.6}));
  const m=new T.Mesh(cubo,luces.get(color));m.scale.set(w,h,d);m.position.set(x,y+h/2,z);g.add(m);return m;
}
// techo por dentro: claro y con algo de brillo propio, porque la cara de abajo del tejado no la da el sol y se veía negra
const matTecho=new T.MeshStandardMaterial({color:0xdedad2,emissive:0x77736b});
function techo(g,x,y,z,w,d){const m=new T.Mesh(cubo,matTecho);m.scale.set(w,.04,d);m.position.set(x,y,z);g.add(m);return m;}
function cil(g,x,y,z,r,h,color,lados=16){
  if(!materiales.has(color))materiales.set(color,new T.MeshStandardMaterial({color}));
  const m=new T.Mesh(new T.CylinderGeometry(r,r,h,lados),materiales.get(color));m.position.set(x,y+h/2,z);g.add(m);return m;
}
function recorrido(d,n,f,color,periodo){
  const puntos=Array.from({length:96},(_,i)=>new T.Vector3(...f(i*Math.PI/48)));
  const curva=new T.CatmullRomCurve3(puntos,true);
  d.m.add(new T.Mesh(new T.TubeGeometry(curva,160,.17,6,true),new T.MeshStandardMaterial({color:gris})));
  for(let i=0;i<4;i++){
    const m=new T.Group();d.m.add(m);
    bloque(m,0,0,0,2,.22,2,color);bloque(m,0,.2,-.92,2,.8,.2,color);
    for(const s of [-1,1])bloque(m,s*.94,.2,0,.12,.65,2,color);
    d.viajes.push({m,n,curva,periodo,desfase:i/4,d});
  }
}
function monta(g,d){
  const {x,y,z,id}=d,m=d.m=new T.Group();m.position.set(x,y,z);g.w.scene.add(m);
  d.solidos=[];d.viajes=[];d.bestias=[];
  const B=(a,b,c,w,h,l,color,choque=true)=>{
    const mesh=bloque(m,a,b,c,w,h,l,color);
    if(choque){
      const q={x0:x+a-w/2,x1:x+a+w/2,y0:y+b,y1:y+b+h,z0:z+c-l/2,z1:z+c+l/2,m:'metal'};
      g.w.pon(q);d.solidos.push(q);mesh.userData.caja=q;
    }
    return mesh;
  };
  const coche=(t,a,c,ang=0)=>{const v=new Vehiculo(g,t,x+a,z+c,ang,g.br.veh.length+1);g.br.veh.push(v);return v;};
  const r=rng(g.br.sem+700+id);
  let numero=0;
  const caja=(a,c,L=cargaAerea(r))=>g.brCajaFija({x:x+a,y:y+.1,z:z+c},L,d.n,7200000+id*500+numero++*30);
  const rotulo=(a,b,c,w=12)=>cartel(m,d.n,a,b,c,w);
  const pares=[-1,1];
  if(id===0){
    B(0,-6,0,31,6,104,gris);
    for(const s of pares)B(s*12,0,0,.3,.04,99,oro,false);
    for(let i=-45;i<48;i+=6)B(0,.01,i,.4,.03,3,blanco,false);
    B(-11,0,0,7,9,16,0x69767a);B(-11,9,0,9,3,12,azul);B(-11,12,0,.4,9,.4,gris);
    rotulo(-11,6,8.1,7);coche('heli',6,-25);coche('avioneta',0,22);coche('lancha',20,8);
    for(let j=0;j<10;j++)B(16+j*.85,-5,j*.01,1,5-j*.42,4,gris);
    caja(-7,-12);caja(-6,13);
  }else if(id===1){
    recorrido(d,'Noria',a=>[-10+10*Math.sin(a),10.4-10*Math.cos(a),3],rojo,25);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;B(-10+5*Math.sin(a),10.4-5*Math.cos(a)-5,2.7,.18,10,.18,i%2?oro:azul,false).rotation.z=a;}
    B(-10,0,1.3,.65,11,.7,gris);
    recorrido(d,'Montaña rusa',a=>[14+8*Math.cos(a),.45+5*(1-Math.cos(2*a)),19*Math.sin(a)],oro,12);
    for(const s of pares){B(14,0,s*19,.6,10,.6,rojo);coche('choque',s*4,16);}
    rotulo(0,5,21);caja(1,12);
  }else if([2,3,5].includes(id)){
    const color=[,,oro,rojo,,azul][id];
    for(const s of pares){B(16*s,0,0,.45,6,24,blanco);B(10*s,0,12,12,6,.45,blanco);}
    B(0,0,-12,32,6,.45,blanco);B(0,6,0,34,.5,26,gris);B(0,4,12.4,33,2,.5,color);
    rotulo(0,5,12.7);
    const vidrio=0x284760,marco=0x9aa4ad,acera=0xb7b1a3;
    for(const s of pares){
      for(const k of[0,1]){B(s*(7+k*4.6),1.1,12.26,3.9,2.6,.06,vidrio,false);B(s*(7+k*4.6),.95,12.3,4.2,.15,.2,marco,false);}
      for(const j of[-7,0,7])B(s*16.26,1.1,j,.06,2.6,4.6,vidrio,false);
      B(s*4.35,0,12.45,.8,6,.8,marco);// columnas a los lados de la puerta
      B(s*4.7,0,16.3,.22,4.4,.22,marco);// postes de la marquesina
      B(s*16.9,6.5,0,.25,.6,26,marco);B(0,6.5,s*12.9,34,.6,.25,marco);// pretil del tejado
    }
    B(0,4.4,14.3,10.4,.22,4.6,gris);luz(m,0,4.3,14.3,6,.08,.5,0xfff1c8);// marquesina con su luz
    B(0,0,17,34,.06,9,acera,false);
    B(-8,6.5,-5,3,1.4,2.2,0x9aa3a8);B(7,6.5,-6,2.2,1.1,2.2,0x9aa3a8);B(1,6.5,4,1.2,.9,1.2,0x7d868c);
    if(id===3){B(0,6.52,-3,7,.03,7,0x3a4a3d,false);for(const k of pares)B(k*1.2,6.55,-3,.5,.02,4,blanco,false);B(0,6.55,-3,2.4,.02,.5,blanco,false);}// helipuerto
    if(id===5){B(11,6.5,-8,1.6,5,1.6,0x6d767c);for(const k of pares)B(-11,6.5,k*3-6,2.4,2.6,2.4,0xd6dde0);}// chimenea y depósitos
    if(id===2)for(const s of pares)for(const k of[0,1])B(s*(6.5+k*3),0,13.9,.7,4.4,.7,blanco);// columnas del banco
    B(0,0,0,32,.04,24,[,,0xcfc8bd,0xdfe7e6,,0xcfd6da][id],false);
    techo(m,0,5.95,0,31.5,23.5);for(const lx of[-9,0,9])for(const lz of[-8,0,8])luz(m,lx,5.86,lz,3,.08,.9,0xf4f7ff);
    const plantas=(L)=>{for(const [px,pz] of L){cil(m,px,0,pz,.45,.7,0x6b5a40,10);const c=new T.Mesh(cono,matPlanta);c.position.set(px,1.55,pz);c.scale.set(.75,1.7,.75);m.add(c);}};
    if(id===2){// banco: ventanillas con cristal y pantallas, cola con cordones, mesas, cajeros fuera, cajas de seguridad y lingotes en la cámara
      for(const s of pares){B(s*8,1.1,3,9,.9,.06,0x9fc4d6,false);for(const k of[-3,0,3])B(s*8+k,1.1,2.5,.6,.45,.06,0x1b1f24,false);
        for(const k of[-1,1])B(s*(1+k*1)+s*1.5,0,7,.12,1,.12,oro);B(s*2.5,.85,7,2,.06,.06,rojo,false);
        B(s*13,0,8,2.6,.8,1.3,0x7d5031);B(s*13,.8,7.8,.8,.55,.08,0x1b1f24,false);B(s*13,0,9.3,.6,.5,.6,0x2a2f35);
        B(s*14.8,0,12.5,1,1.9,.5,0x4a5560);luz(m,s*14.8,1.15,12.76,.6,.4,.02,0x5fc8ff);
        for(const k of[0,1,2]){const n=3-k;for(let i=0;i<n;i++)for(let j=0;j<2;j++)B(s*10+(i-(n-1)/2)*.62,k*.18,-8+(j-.5)*.34,.58,.18,.3,oro,false);}B(s*10,0,-8,2,.55,.8,oro).visible=false;}
      B(0,0,-11.6,30,4,.3,0x8d969c);for(let i=1;i<6;i++)B(0,i*.66,-11.43,30,.04,.04,0x4d555b,false);for(let i=-14;i<=14;i+=1.5)B(i,0,-11.43,.04,4,.04,0x4d555b,false);
      plantas([[-15,10.8],[15,10.8],[-15,-3.3],[15,-3.3]]);
    }else if(id===3){// hospital: cortinas, goteros y monitores junto a las camas, recepción, sillas de espera y vitrinas de medicinas
      for(const s of pares){for(const cz of[-10.5,-3.5,3.5,10.5])B(s*9.3,0,cz,5.6,2.4,.08,0x9fd3d0,false);
        for(const j of[-7,0,7]){B(s*12,0,j+1.3,.06,2,.06,0x9aa4ad,false);B(s*12,1.75,j+1.3,.25,.35,.1,0xd7f0f0,false);B(s*15.7,1.3,j,.15,.7,1,0x1b1f24,false);luz(m,s*15.6,1.4,j,.02,.45,.8,0x40ff90);}
        B(s*10,0,11,6,.45,.6,azul);B(s*10,.45,11.25,6,.6,.1,azul);
        B(s*8,0,-11.4,6,2.4,.6,blanco);for(const k of[.5,1.2,1.9])B(s*8,k,-11.4,5.6,.3,.65,[0xd94848,0x4f8fd9,0x6cc76c][k*10%3|0],false);}
      B(0,0,6,6,1.1,1.2,blanco);B(0,1.1,6,6.2,.08,1.4,rojo,false);B(1.5,1.18,6,.7,.45,.06,0x1b1f24,false);
      plantas([[-15,-11],[15,-11]]);
    }else if(id===5){// laboratorio: líquido que brilla en los tanques, mesas con frascos, armarios de ordenadores, tuberías y franjas de peligro
      for(const s of pares){for(const j of[-6,0,6])luz(m,s*7.47,.6,j,.04,2.8,1.6,0x5dffb0);
        B(s*3,0,2,1.4,.95,8,0xdfe3e6);for(let k=0;k<6;k++)luz(m,s*3+(k%2-.5)*.6,.95,-1.2+k*1.2,.18,.3,.18,[0x5dffb0,0x58b8ff,0xff6bd6][k%3]);
        for(const k of[0,1,2]){B(s*(11.5+k*1.3),0,-11.3,1.2,2.6,.9,0x2a2f35);for(let i=0;i<5;i++)luz(m,s*(11.5+k*1.3)-.3,.4+i*.45,-10.84,.1,.06,.02,i%2?0x40ff90:0xffb02e);}
        B(s*5,5.3,0,.3,.3,24,0x8a9399,false);}
      for(let k=-2;k<=2;k++)B(k*.8,0,-6.2,.4,.03,.3,k%2?0x111111:0xf0c419,false);
    }
    if(id===3||id===5){
      B(0,0,-8,2,1.3,1.2,color);cartel(m,id===3?'Desfibrilador':'Mutación',0,2,-8,4);
    }
    if(id===2){
      for(const s of pares)B(s*9,0,-4,14,6,.55,gris);
      d.puerta=B(0,0,-4,4,6,.5,0xa6915a);cartel(m,'Explosivos',0,3,-3.69,4);
      for(const s of pares){B(s*8,0,3,9,1.1,1.6,0x7d5031);caja(s*4,-8,cajaFuerte(r));}
    }else if(id===3){
      B(0,6.5,10,1,4,1,rojo);B(0,8,10,4,1,1,rojo);
      for(const s of pares)for(const j of [-7,0,7]){
        B(s*9,0,j,5,.65,2,azul);B(s*9,.65,j,5,.18,2,blanco);
        caja(s*5,j,[{k:'kit',n:1},{k:'venda',n:4}]);
      }
    }else if(id===5){
      for(const s of pares)for(const j of [-6,0,6]){
        B(s*9,0,j,3,4,3,0x26be99);B(s*9,4,j,3.3,.5,3.3,gris);
        caja(s*5,j,[{k:'adrenalina',n:1},{k:'muelle',n:2}]);
      }
    }
  }else if(id===9){
    // centro comercial grande de dos plantas: tiendas a los lados, súper al fondo, galería arriba con restaurantes,
    // fuente y plantas en el centro, escalera en medio y aparcamiento delante
    const W=26,Z=18,H=9,P1=4.5,pared=0xe9e4d8,marco=0x9aa4ad,vidrio=0x284760,baldosa=0xd8d2c4,morado=0xa74bb2;
    B(0,0,-Z,W*2,H,.5,pared);for(const s of pares){B(s*W,0,0,.5,H,Z*2,pared);B(s*15.5,0,Z,21,H,.5,pared);}
    B(0,H,0,W*2+1,.5,Z*2+1,gris);B(0,H-2.6,Z+.3,W*2,2.2,.3,morado,false);rotulo(0,H-1.5,Z+.5,14);
    for(const s of pares){for(let k=0;k<4;k++){const vx=s*(7+k*4.6);B(vx,1,Z+.27,3.9,5.5,.06,vidrio,false);}
      B(s*5.4,0,Z+.4,.8,H-2.6,.8,marco);B(s*5.6,0,Z+5,.25,4.4,.25,marco);
      B(s*(W+.9),H+.5,0,.25,.6,Z*2+1,marco);B(0,H+.5,s*(Z+.9),W*2+1,.6,.25,marco);}
    B(0,4.4,Z+2.7,11.6,.22,5,gris);luz(m,0,4.3,Z+2.7,7,.08,.5,0xfff1c8);
    B(0,0,0,W*2,.04,Z*2,baldosa,false);B(0,0,Z+6,W*2,.06,11,0xb7b1a3,false);
    for(let k=-4;k<=4;k++)if(k)B(k*3.6,0,Z+13.5,.15,.02,5,blanco,false);
    // primera planta: galerías a los lados y al fondo, columnas, barandillas y escalera central
    for(const s of pares){B(s*21,P1-.3,0,10,.3,Z*2,baldosa);B(s*16,P1,4,.12,1,28,marco);for(const cz of[-10,0,10])B(s*16,0,cz,.6,P1-.3,.6,marco);}
    B(0,P1-.3,-14,32,.3,8,baldosa);for(const s of pares)B(s*8.75,P1,-10,14.5,1,.12,marco);
    for(let j=0;j<20;j++)B(0,j*.225,1.7-j*.6,3,.225,.62,marco);for(const s of pares)B(s*1.6,0,-4,.1,1,.1,marco,false);
    // luces del techo y claraboya
    techo(m,0,H-.03,0,W*2-.6,Z*2-.6);for(const s of pares)techo(m,s*21,P1-.32,0,9.6,Z*2-.6);techo(m,0,P1-.32,-14,32,7.5);
    luz(m,0,H-.08,3,10,.05,14,0xe6f1ff);for(const s of pares)for(const cz of[-12,-2,8])luz(m,s*21,P1-.36,cz,4,.05,1,0xf4f7ff);
    // tiendas de la planta baja: tabiques, escaparate con cartel, estanterías con género, mostrador y una caja
    const estante=(x,z,w,dd,cols)=>{B(x,0,z,w,2.2,dd,0xb9b2a5);[.45,1.1,1.75].forEach((y,i)=>B(x,y,z,w*.94,.38,dd*1.06,cols[i%cols.length],false));};
    const tiendas=[['Moda',0xd94f7a,[0xd94f7a,0x2f4f8f,0xe8d5b0]],['Deportes',0x2f9a4f,[0x2f9a4f,0xf0c419,0x2a2f35]],['Juguetes',0xf08a24,[0xe84a3a,0x3a8ae8,0xf0c419]],
      ['Electrónica',0x2f6fd9,[0x1b1f24,0x8a9399,0x2f6fd9]],['Zapatos',0x8a5a3a,[0x8a5a3a,0xf0f0f0,0x2a2f35]],['Libros',0x6b4ab2,[0xb23a3a,0x3a6bb2,0x3ab26b]]];
    tiendas.forEach(([nom,col,gen],i)=>{const s=i<3?-1:1,cz=-5.5+(i%3)*9;
      B(s*21,0,cz-4.5,10,P1-.3,.25,pared);
      for(const k of pares)B(s*16,0,cz+k*3,.25,3,3,vidrio);B(s*16,3,cz,.3,1.2,9,col);
      const c=cartel(m,nom,s*15.8,3.6,cz,5);c.m.rotation.y=s*-Math.PI/2;
      estante(s*25,cz,1,7,gen);estante(s*21.5,cz-2.2,4,.8,gen);B(s*19,0,cz+2.6,1,1.1,2.4,col);
      caja(s*21.5,cz+1.5);});
    B(-21,0,13.5,10,P1-.3,.25,pared);B(21,0,13.5,10,P1-.3,.25,pared);
    // súper al fondo, con pasillos de estanterías y dos entradas
    B(0,0,-10,8,P1-.3,.25,pared);for(const s of pares){B(s*12,0,-10,8,P1-.3,.25,pared);B(s*6,3,-10,4,1.2,.25,pared);}
    B(0,3,-9.8,8,1.2,.1,0xd93a3a,false);cartel(m,'Supermercado',0,3.6,-9.7,6);
    for(const ax of[-13,-9.5,-6,6,9.5,13])estante(ax,-14,1,5.5,[0xe84a3a,0xf0c419,0x3ab26b,0x3a8ae8]);
    caja(-11.2,-14);caja(11.2,-14);
    // centro: fuente, plantas y bancos
    cil(m,0,0,9,3.2,.6,0xbfb8aa,24);cil(m,0,.05,9,2.9,.6,0x3d8fb5,24);cil(m,0,0,9,.4,2.2,0xbfb8aa,12);luz(m,0,2.2,9,.5,.3,.5,0xbfe8ff);B(0,0,9,6,.6,6,gris).visible=false;
    const matP=new T.MeshStandardMaterial({color:0x3f7f3a,flatShading:true});
    for(const [px,pz] of[[-8,4],[8,4],[-8,14],[8,14],[-12,-6],[12,-6]]){cil(m,px,0,pz,.8,.8,0x6b5a40,12);const c=new T.Mesh(cono,matP);c.position.set(px,1.9,pz);c.scale.set(1,2.2,1);m.add(c);}
    for(const s of pares){B(s*4.5,0,9,.6,.45,2.4,0x7d5031);B(s*8,0,9,2.4,.45,.6,0x7d5031);}
    // arriba: zona de restaurantes al fondo y bancos en las galerías
    for(let i=0;i<4;i++)for(const k of[0,1]){const tx=-10.5+i*7,tz=-16+k*3.4;B(tx,P1,tz,1.3,.75,1.3,blanco);for(const q of pares)B(tx+q*1.1,P1,tz,.45,.45,.45,0xd94f7a,false);}
    cartel(m,'Restaurantes',0,7.4,-17.7,9);
    for(const s of pares){B(s*24,P1,-2,.6,.45,3,0x7d5031);B(s*24,P1,8,.6,.45,3,0x7d5031);}
    for(const [cx,cz] of[[-21,4],[21,-6],[0,-15.5]])g.brCajaFija({x:x+cx,y:y+P1+.05,z:z+cz},cargaAerea(r),d.n,7200000+id*500+numero++*30);
    coche('carrito',4,Z+13);coche('carrito',-4,Z+13);
  }else if(id===4){
    for(const s of pares){
      for(let j=0;j<9;j++)B(s*(19+j*1.1),0,0,1.12,.5+j*.48,60,j%2?azul:blanco);
      for(const a of pares)B(a*5,0,s*26,.2,3,.2,blanco);
      B(0,3,s*26,10,.2,.2,blanco);
    }
    B(0,0,0,38,.04,58,0x3d924c);B(0,.04,0,38,.02,.22,blanco,false);
    for(const s of pares)for(const a of pares){B(s*21,0,a*29,.5,15,.5,gris);B(s*21,15,a*29,3.4,1.8,.5,gris);luz(m,s*21,15.2,a*29-a*.28,3,1.4,.06,0xfff6dc);}
    d.marcador=rotulo(0,9,-29,24);B(0,0,-30,.6,9,.6,gris);caja(8,21);
  }else if(id===6){
    const madera=0x6b4a2e,verja=0x3b4650;
    for(const s of pares)for(let i=-24;i<=24;i+=4){
      B(24*s,0,i,.45,4.4,.45,madera);if(Math.abs(i)>4)B(i,0,s*24,.45,4.4,.45,madera);
    }
    for(const s of pares)for(const y0 of[.9,2.1,3.3]){B(24*s,y0,0,.16,.16,48,verja);for(const k of pares)B(k*14,y0,s*24,20,.16,.16,verja);}
    for(const s of pares){B(s*4.9,0,24,1.3,8.5,1.3,madera);B(s*4.9,0,-24,1,5,1,madera);}
    B(0,6.6,24,11.2,1.9,1.2,madera);rotulo(0,7.55,24.65,10);
    for(const s of pares){const c=cartel(m,'¡Peligro! Dinosaurios',s*24.2,2.6,10,5);c.m.rotation.y=s*Math.PI/2;}
    for(const [rx,rz,e] of[[-16,14,2.2],[17,-15,3],[15,12,1.4],[-18,-17,1.8]]){roca(m,r,rx,e*.4,rz,e,e*.8,e*1.1);if(e>1.6)B(rx,0,rz,e*1.3,e*1.1,e*1.3,gris,true).visible=false;}
    B(9,0,12,8,.04,5.5,0x2d6a86,false);B(9,0,12,8.8,.025,6.3,0x6b5a40,false);
    // dos tiranosaurios y una manada de tres raptores (brdinos.js): se les puede matar
    const dinos=[['rex',0x4b7a2c,-10,-6],['rex',0xb0642a,10,-8],['raptor',0x8a6a3a,-4,4],['raptor',0x5f6f7a,0,6],['raptor',0x9a4a2a,4,4]];
    for(const [clase,piel,dx,dz] of dinos){
      const c=CLASES[clase],b=dinoModelo(piel,clase);b.scale.setScalar(c.esc);m.add(b);b.position.set(dx,0,dz);
      const a={b,c,ataque:0,vida:c.vida,p:new T.Vector3(x+dx,y,z+dz)};mueveCajas(g,a);d.bestias.push(a);
    }
    caja(0,0,cajaFuerte(r));
  }else if(id===7){
    for(let j=-24;j<=24;j+=4){
      for(const s of pares)B(s*7,0,j,1,5,1,0x744429);
      B(0,5,j,15,.7,1,0x744429);
    }
    const piedra=0x5e574d;
    for(const s of pares)B(s*9,0,0,3,6,50,piedra);
    B(0,6,0,21,2,50,piedra);rotulo(0,5.9,25.1);
    roca(m,r,0,-7,0,23,21,23,0x6d6253,false);roca(m,r,-9,0,-8,7,7,9,0x5f574c,false);roca(m,r,9,0,6,7,6.5,8,0x766a58,false);
    for(const s of pares){for(const k of pares)roca(m,r,k*12,.4,s*26,1.4,1,1.2,0x6f6a60);for(let j=-20;j<=20;j+=10)luz(m,6.4,3.6,j+s*.01,.25,.35,.25,0xffb247);}
    recorrido(d,'Vagoneta',a=>[4*Math.cos(a),.28,21*Math.sin(a)],gris,13);
    caja(0,-19,[{k:'granada',n:3},{k:'mina',n:2}]);
  }else if(id===8){
    B(0,0,0,2,24,2,oro);B(0,23,0,40,1.2,1.5,oro);B(-17,20,0,5,3,3,gris);
    d.cable=B(14,2,0,.14,21,.14,gris,false);d.carga=B(14,0,0,4,2,4,rojo);
    for(const s of pares)for(let j=0;j<4;j++)B(-12+j*4,0,s*13,3,2+j,3,gris);
    rotulo(0,6,1.1,8);caja(14,6);
    const hormigon=0x9c9a94;
    for(const cx of[-24.6,-20,-15.4])for(const cz of[-5.6,0,5.6])B(cx,0,cz,.6,9.6,.6,hormigon);
    for(const h of[3.2,6.4])B(-20,h-.3,0,10,.3,12,hormigon);
    for(let j=0;j<14;j++){B(-14.2-j*.6,j*.229,6.9,.62,.229,1.8,hormigon);B(-24+j*.6,3.2+j*.229,-6.9,.62,.229,1.8,hormigon);}
    for(const s of pares)B(-20,6.4,s*6,10,1,.1,0xe8b931,false);// cinta de obra en el último piso
    g.brCajaFija({x:x-20,y:y+6.5,z},cargaAerea(r),d.n,7200000+id*500+numero++*30);
  }else if(id===10){
    for(let j=0;j<96;j++){
      const a=j*Math.PI/48;
      for(const s of [-1,0,1])B((54+s*6)*Math.sin(a),0,(36+s*6)*Math.cos(a),4.3,s?.65:.06,s?.55:12,s?(j%2?rojo:blanco):gris,false).rotation.y=a;
    }
    for(const s of pares){coche('deportivo',s*6,36,Math.PI/2);B(s*10,0,0,3,4,3,rojo);}
    for(const s of pares){
      const rampa=B(0,0,s*-36,10,.28,5,oro,false);
      rampa.rotation.z=s*.3;rampa.position.y=1.48;
    }
    rotulo(0,5,0,20);caja(3,0);
  }else{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,X=21*Math.cos(a),Z=21*Math.sin(a);
      B(X,0,Z,.65,6,.65,0x77442a);
      for(let j=0;j<3;j++)B(X,6,Z,8,.35,1.6,0x427b30,false).rotation.y=j*1.05;
    }
    for(let i=-2;i<=2;i++)caja(i*3,0,cajaFuerte(r));
    coche('lancha',0,65);
  }
}
export function destinos(g){
  for(const d of g.br.G.destinos||[])monta(g,d);
}
export function abreBanco(g,remoto=false){
  const d=g.br.G.destinos.find(d=>d.id===2);
  if(!d?.puerta)return;
  g.w.quita(d.puerta.userData.caja);d.puerta.removeFromParent();d.puerta=null;
  if(g.net&&!remoto)net.manda({t:'bbanco'});
  g.ui.toast('Banco · cámara acorazada abierta');
}
export function acciona(g,d,remoto=false){
  if(!d||d.id!==8||d.fin>g.br.t)return;
  d.fin=g.br.t+12;
  if(g.net&&!remoto)net.manda({t:'bgrua'});
}
export function pasoDestinos(g,dt){
  const br=g.br,p=g.p;br.atraccion=null;br.grua=null;br.consola=null;
  if(p.cae||!p.alive)br.montado=null;
  for(const d of br.G.destinos){
    const cerca=p.pos.distanceTo(d.m.position)<85;
    d.m.visible=g.cam.position.distanceTo(d.m.position)<1300;
    for(const v of d.viajes){
      const f=(br.t/v.periodo+v.desfase)%1;
      v.curva.getPoint(f,v.m.position);
      const dir=v.curva.getTangent(f);
      v.m.rotation.y=Math.atan2(dir.x,dir.z);
      if(!cerca)continue;
      const pos=v.m.position.clone().add(d.m.position);
      if(br.montado===v){p.pos.copy(pos);p.pos.y+=.25;p.vel.set(0,0,0);}
      else if(pos.distanceTo(p.pos)<3.7)br.atraccion=v;
    }
    if(cerca&&(d.id===3||d.id===5)&&Math.hypot(p.pos.x-d.x,p.pos.z-d.z+8,p.pos.y-d.y)<3)br.consola=d;
    if(cerca&&d.id===9&&!p.veh&&!p.fase&&p.ground&&Math.abs(p.pos.x-d.x+2)<1&&p.pos.z-d.z<5.4&&p.pos.z-d.z>-3.6)p.pos.z-=dt*2.7;
    if(d.id===10)for(const v of br.veh){
      if(!v.conductor||v.T.aire||v.T.agua||Math.abs(v.pos.x-d.x)>5||Math.abs(Math.abs(v.pos.z-d.z)-36)>2.7||v.pos.y>d.y+.5||Math.abs(v.v)<9)continue;
      v.vy=Math.min(15,Math.abs(v.v)*.46);
    }
    if(d.id===8){
      if(cerca&&Math.hypot(p.pos.x-d.x,p.pos.z-d.z)<4)br.grua=d;
      const y=d.fin>br.t?Math.sin((d.fin-br.t)*Math.PI/12)*16:0;
      if(y||d.carga.position.y!==1){
        const q=d.carga.userData.caja;g.w.quita(q);q.y0=d.y+y;q.y1=q.y0+2;g.w.pon(q);
        d.carga.position.y=y+1;d.cable.scale.y=21-y;d.cable.position.y=12.5+y/2;
      }
    }
    if(d.marcador&&d.m.visible&&(d.sig||0)<=br.t){
      d.sig=br.t+1;const {tex,t}=d.marcador;
      t.fillRect(0,0,768,128);t.fillStyle='#132031';t.fillText(g.ents.filter(e=>e.alive).length+' VIVOS · '+p.k+' BAJAS',384,92,730);
      t.fillStyle='#ffc349';tex.needsUpdate=true;
    }
    for(const a of d.bestias){
      const pos=a.b.position.clone().add(d.m.position),ve=d.m.visible&&g.cam.position.distanceTo(pos)<260;
      if(a.muerto){if(ve)Dinos.cae(a,dt);continue;}
      // persigue a quien le ha disparado aunque esté más lejos; si no, al que tenga más cerca
      let q=null,min=DINO.vista;
      if(a.enfado?.alive&&br.t<a.enfadoT&&!a.enfado.veh&&pos.distanceTo(a.enfado.pos)<DINO.lejos){q=a.enfado;min=pos.distanceTo(q.pos);}
      else for(const e of g.ents)if(e.alive&&!e.fase&&!e.veh){
        const dist=pos.distanceTo(e.pos);if(dist<min){min=dist;q=e;}
      }
      const meta=q?.pos||new T.Vector3(d.x,d.y,d.z);
      const sentido=meta.clone().sub(pos);sentido.y=0;let v=0;
      if(sentido.length()>a.c.alcance*.75){
        v=q?2:1;a.b.position.addScaledVector(sentido.normalize(),dt*(q?a.c.corre:a.c.anda));
        // gira poco a poco hacia donde va
        const ang=Math.atan2(-sentido.x,-sentido.z);let da=ang-a.b.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));a.b.rotation.y+=da*Math.min(1,dt*6);
        a.b.position.y=g.w.h(pos.x,pos.z)-d.y;
        a.p.copy(a.b.position).add(d.m.position);mueveCajas(g,a);
      }
      a.rugido=Math.max(0,(a.rugido||0)-dt);a.boca=a.boca||0;a.boca+=((a.rugido>0?1:q&&min<7?.45:0)-a.boca)*Math.min(1,dt*8);
      if(ve){anima(a,dt,v);Dinos.pinta(a,dt);}
      if(q&&min<a.c.alcance&&br.t>a.ataque&&!q.aj&&!q.rem){a.ataque=br.t+a.c.golpe;a.rugido=.45;g.damage(q,a.c.dano,null,false,pos,{name:a.c.nombre});if(Math.random()<.4)sfx.toro(pos,0);}
    }
    Dinos.envia(g,d);
  }
}
export function usaDestino(g){
  const br=g.br;
  if(br.montado){br.montado=null;g.p.amortigua=g.t+3;g.p.vel.y=3;return true;}
  if(br.atraccion){br.montado=br.atraccion;sfx.charge();return true;}
  if(br.consola){
    const d=br.consola,p=g.p;
    if(d.listo>br.t){g.ui.toast('Recargando · '+Math.ceil(d.listo-br.t)+' s');return true;}
    if(d.id===5){br.mutacion=br.t+45;g.ui.toast('Mutación · velocidad doble durante 45 s');}
    else{
      const miembros=br.equipos[p.team].m;
      const herido=miembros.find(e=>e.cae&&e.pos.distanceTo(p.pos)<7);
      if(herido)g.reanimaHospital(herido);else p.hp=p.max;
      g.ui.toast(herido?'Desfibrilador activado':'Tratamiento completo');
    }
    d.listo=br.t+60;return true;
  }
  if(br.grua){acciona(g,br.grua);return true;}
  return false;
}
export function quitaDestinos(g){
  for(const d of g.br.G.destinos||[]){
    d.m?.removeFromParent();for(const q of d.solidos||[])g.w.quita(q);for(const a of d.bestias||[])for(const q of a.cajas||[])g.w.quita(q);
    d.m?.traverse(o=>{if(o.geometry&&o.geometry!==cubo&&!o.geometry.userData.comun)o.geometry.dispose();if(o.material?.map){o.material.map.dispose();o.material.dispose();}});
  }
}
