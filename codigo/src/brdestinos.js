import {THREE as T,rng} from './util.js';
import {Vehiculo} from './vehiculos.js';
import {cajaFuerte,cargaAerea} from './botin.js';
import {net} from './duelo.js';
import {sfx} from './audio.js';
import {dinoModelo,anima,mueveCajas,Dinos,DINO,CLASES} from './brdinos.js';
import {Mobiliario} from './mobiliario.js';
import {amuebla} from './interiores.js';

export const CIRCUITO={radio:45,recta:120};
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
// cristal de los escaparates: se ve lo que hay dentro de cada tienda
const matVidrio=new T.MeshStandardMaterial({color:0xa9cfe0,roughness:.05,metalness:.1,transparent:true,opacity:.2,depthWrite:false});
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
  // choque sin dibujo (camas, mostradores, estanterías: su dibujo va en la malla de muebles de interiores.js)
  const S=(a,b,c,w,h,l)=>{const q={x0:x+a-w/2,x1:x+a+w/2,y0:y+b,y1:y+b+h,z0:z+c-l/2,z1:z+c+l/2,m:'metal'};g.w.pon(q);d.solidos.push(q);return q;};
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
    if(id===2){// cajeros fuera y pared de cajas de seguridad en la cámara (los muebles van en interiores.js)
      for(const s of pares){B(s*14.8,0,12.5,1,1.9,.5,0x4a5560);luz(m,s*14.8,1.15,12.76,.6,.4,.02,0x5fc8ff);}
      B(0,0,-11.6,30,4,.3,0x8d969c);for(let i=1;i<6;i++)B(0,i*.66,-11.43,30,.04,.04,0x4d555b,false);for(let i=-14;i<=14;i+=1.5)B(i,0,-11.43,.04,4,.04,0x4d555b,false);
    }else if(id===5){// armarios de ordenadores, tuberías del techo y franjas de peligro
      for(const s of pares){for(const k of[0,1,2]){B(s*(11.5+k*1.3),0,-11.3,1.2,2.6,.9,0x2a2f35);for(let i=0;i<5;i++)luz(m,s*(11.5+k*1.3)-.3,.4+i*.45,-10.84,.1,.06,.02,i%2?0x40ff90:0xffb02e);}
        B(s*5,5.3,0,.3,.3,24,0x8a9399,false);}
      for(let k=-2;k<=2;k++)B(k*.8,0,-6.2,.4,.03,.3,k%2?0x111111:0xf0c419,false);
    }
    if(id===3||id===5){
      B(0,0,-8,2,1.3,1.2,color);cartel(m,id===3?'Desfibrilador':'Mutación',0,2,-8,4);
    }
    if(id===2){
      for(const s of pares)B(s*9,0,-4,14,6,.55,gris);
      d.puerta=B(0,0,-4,4,6,.5,0xa6915a);cartel(m,'Explosivos',0,3,-3.69,4);
      for(const s of pares)caja(s*4,-8,cajaFuerte(r));
    }else if(id===3){
      B(0,6.5,10,1,4,1,rojo);B(0,8,10,4,1,1,rojo);
      for(const s of pares)for(const j of [-7,0,7]){
        caja(s*5,j,[{k:'kit',n:1},{k:'venda',n:4}]);
      }
    }else if(id===5){
      for(const s of pares)for(const j of [-6,0,6]){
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
    // tiendas de la planta baja: tabiques, escaparate de cristal con cartel y una caja (lo de dentro va en interiores.js)
    const tiendas=[['Moda',0xd94f7a],['Deportes',0x2f9a4f],['Juguetes',0xf08a24],['Electrónica',0x2f6fd9],['Zapatos',0x8a5a3a],['Libros',0x6b4ab2]];
    tiendas.forEach(([nom,col],i)=>{const s=i<3?-1:1,cz=-5.5+(i%3)*9;
      B(s*21,0,cz-4.5,10,P1-.3,.25,pared);
      for(const k of pares){B(s*16,0,cz+k*3,.25,3,3,vidrio).material=matVidrio;B(s*16,0,cz+k*1.55,.3,3,.12,marco,false);B(s*16,0,cz+k*4.45,.3,3,.12,marco,false);}
      B(s*16,3,cz,.3,1.2,9,col);
      const c=cartel(m,nom,s*15.8,3.6,cz,5);c.m.rotation.y=s*-Math.PI/2;
      caja(s*21.5,cz+1.5);});
    B(-21,0,13.5,10,P1-.3,.25,pared);B(21,0,13.5,10,P1-.3,.25,pared);
    // súper al fondo, con dos entradas
    B(0,0,-10,8,P1-.3,.25,pared);for(const s of pares){B(s*12,0,-10,8,P1-.3,.25,pared);B(s*6,3,-10,4,1.2,.25,pared);}
    B(0,3,-9.8,8,1.2,.1,0xd93a3a,false);cartel(m,'Supermercado',0,3.6,-9.7,6);
    caja(-11.2,-14);caja(11.2,-14);
    // centro: fuente, plantas y bancos
    cil(m,0,0,9,3.2,.6,0xbfb8aa,24);cil(m,0,.05,9,2.9,.6,0x3d8fb5,24);cil(m,0,0,9,.4,2.2,0xbfb8aa,12);luz(m,0,2.2,9,.5,.3,.5,0xbfe8ff);B(0,0,9,6,.6,6,gris).visible=false;
    cartel(m,'Restaurantes',0,7.4,-17.7,9);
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
    // mina abandonada: galería principal de 96 m bajo un cerro grande; a media galería sale un ramal hacia el este
    // que acaba en una caverna de 24 × 24 m y 10 de alto. Entibado de madera, raíles, vagonetas, castillete y casetas fuera.
    const MAD=0x4a3828,MAD2=0x30241a,HIE=0x3c3f42,OX=0x5e4a3e,PIE=0x5f5d58,TIE=0x3d342b,L2=48;
    B(0,0,0,15,.05,L2*2,TIE,false);B(23,0,10,31,.05,10,TIE,false);B(50,0,10,24,.05,24,TIE,false);// suelos de tierra
    // galería principal: la pared de la izquierda entera; la de la derecha con el hueco del ramal (z de 5 a 15)
    B(-9,0,0,3,6,L2*2,PIE);B(9,0,(-L2+5)/2,3,6,L2+5,PIE);B(9,0,(L2+15)/2,3,6,L2-15,PIE);B(0,6,0,21,2,L2*2,PIE);
    for(let j=-L2+2;j<=L2-2;j+=4){
      const hueco=j>3&&j<17;
      for(const s of pares){if(s>0&&hueco)continue;B(s*7,0,j,.9,5,.9,MAD);B(s*6.2,3.9,j,1.2,.35,.5,MAD2,false).rotation.z=s*.7;B(s*7.6,.2,j,.3,4.6,3.4,MAD2,false);}
      B(0,5,j,15,.7,1,MAD);luz(m,0,4.35,j+2,.28,.36,.28,0xffc870);B(0,4.7,j+2,.04,.3,.04,HIE,false);
    }
    // ramal: de x 7,5 a 38, 10 m de ancho
    for(const s of pares)B(23,0,10+s*6.5,31,6,3,PIE);B(23,6,10,31,2,16,PIE);
    for(let i=10;i<=36;i+=4){for(const s of pares)B(i,0,10+s*4.6,.9,5,.9,MAD);B(i,5,10,1,.7,10,MAD);luz(m,i+2,4.35,10,.28,.36,.28,0xffc870);}
    // caverna al final del ramal
    const CX=50,CZ=10;B(CX,0,CZ-13.5,30,10,3,PIE);B(CX,0,CZ+13.5,30,10,3,PIE);B(CX+13.5,0,CZ,3,10,24,PIE);B(CX-13.5,0,CZ-8.5,3,10,7,PIE);B(CX-13.5,0,CZ+8.5,3,10,7,PIE);B(CX,10,CZ,30,2,30,PIE);
    for(const[a,c,w,h,l]of[[-9,-9,5,3,4],[9,-8,4,5,5],[8,9,6,2.5,4],[-8,8,3,4,3]])roca(m,r,CX+a,0,CZ+c,w,h,l,0x55534f);// rocas caídas
    for(const[a,c]of[[-6,-6],[6,-6],[-6,6],[6,6],[0,0]])luz(m,CX+a,7,CZ+c,.4,.5,.4,0xffc870);
    for(const s of pares)for(const k of pares)B(CX+s*6,0,CZ+k*6,1.2,10,1.2,MAD);// puntales de la caverna
    B(CX+8,0,CZ,4,3.5,6,0x6a5a48);B(CX+8,3.5,CZ,2,2.5,2,HIE);B(CX+5.6,1.4,CZ,1.2,.4,4,HIE,false).rotation.z=.5;// trituradora
    for(let i=0;i<6;i++)roca(m,r,CX-4+(i%3)*1.6,0,CZ+9+Math.floor(i/3)*1.5,1.5,1,1.4,0x4a4a52);// montón de mineral
    for(const [a,c] of[[-10,0],[-10,1.2],[-9.2,.6]]){B(CX+a,0,CZ+c,1,.7,.7,0xb0281c);B(CX+a,.7,CZ+c,1.02,.1,.72,0x2a1a10,false);}
    // el cerro: grande y de varios tonos, tapa la galería, el ramal y la caverna (las bocas quedan fuera)
    roca(m,r,22,-8,0,46,27,46,0x6a6862,false);roca(m,r,-21,2,-24,9,11,12,0x5e5c58,false);roca(m,r,-21,2,24,9,10,12,0x77736a,false);
    roca(m,r,40,6,-24,14,12,10,0x706c64);roca(m,r,20,19,14,18,9,16,0x64615b);roca(m,r,52,20,12,14,8,14,0x7c786e);roca(m,r,12,18,-6,12,8,12,0x706c64);
    for(const s of pares){for(const k of pares)roca(m,r,k*12,.4,s*(L2+2),1.4,1,1.2,0x6f6a60);for(let j=-L2+6;j<=L2-6;j+=10)luz(m,6.4,3.6,j+s*.01,.25,.35,.25,0xffb247);}
    // bocaminas: marco grueso de madera en las dos puertas y el rótulo en la de delante
    for(const s of pares){for(const k of pares)B(k*7.4,0,s*(L2+.4),1.3,6.6,1.3,MAD2);B(0,6.2,s*(L2+.4),16.2,1.1,1.5,MAD2);B(0,5.45,s*(L2+.9),11,.18,.2,0x2a1a10,false);}
    rotulo(0,6.9,L2+1.25);
    // traviesas bajo el raíl de la vagoneta (recorre la galería entera)
    for(let i=0;i<120;i++){const a=i*Math.PI/60,t=B(4*Math.cos(a),0,44*Math.sin(a),1.3,.1,.26,MAD2,false);t.rotation.y=Math.atan2(4*Math.sin(a),44*Math.cos(a))+Math.PI/2;}
    recorrido(d,'Vagoneta',a=>[4*Math.cos(a),.28,44*Math.sin(a)],gris,26);
    // fuera, delante de la boca: vía muerta con dos vagonetas cargadas de mineral
    const F=L2+2;
    for(const k of pares)B(k*.6,.05,F+7,.1,.12,12,HIE,false);for(let j=F+1;j<=F+13;j+=1.2)B(0,0,j,1.7,.08,.24,MAD2,false);
    for(const j of[F+4,F+8.5]){B(0,.35,j,1.6,.9,2.2,OX);B(0,1.25,j,1.5,.05,2.1,0x2e2a26,false);for(const k of pares)for(const q of pares)cil(m,k*.75,.05,j+q*.7,.25,.2,HIE,10).rotation.z=Math.PI/2;roca(m,r,0,1.3,j,.8,.45,1,0x4a4a52);}
    // castillete con su polea
    const cx=16,cz=F+6;
    for(const a of pares)for(const c of pares){const p=B(cx+a*2.2,0,cz+c*2.2,.4,12,.4,HIE);p.rotation.z=-a*.08;p.rotation.x=c*.08;}
    for(let h=3;h<12;h+=3)for(const c of pares){B(cx,h,cz+c*2.2*(1-h/150),4.4*(1-h/150),.22,.22,OX,false);B(cx+c*2.2*(1-h/150),h,cz,.22,.22,4.4*(1-h/150),OX,false);}
    B(cx,12,cz,5,.4,5,HIE);const rueda=new T.Mesh(new T.TorusGeometry(1.5,.14,8,24),new T.MeshStandardMaterial({color:OX,roughness:.7,metalness:.5}));rueda.position.set(cx,13.9,cz);m.add(rueda);
    for(let i=0;i<4;i++)B(cx,13.9,cz,.08,2.9,.08,HIE,false).rotation.x=i*Math.PI/4;B(cx,1,cz,.05,12.9,.05,0x1a1a1a,false);B(cx,0,cz,3,1,3,0x55504a);
    // casetas de los mineros y almacén, una en cada boca
    B(-17,0,F+4,7,3.2,5,0x6b4a30);B(-17,3.2,F+4,7.8,.3,5.8,0x4a4f55,false).rotation.z=.08;B(-17,0,F+6.55,1.2,2.2,.1,MAD2,false);B(-19.3,1.3,F+6.55,1.2,.9,.1,0x9fc3d6,false);
    B(-17,0,-F-4,6,2.6,4,0x5e4430);B(-17,2.6,-F-4,6.6,.3,4.6,0x4a4f55,false);
    // mineral, barriles, cajas de dinamita y farolas
    for(let i=0;i<5;i++)roca(m,r,-14+i*1.4,0,F+5+(i&1)*1.5,1.6,1.1,1.5,0x5a5a62);
    for(const [a,c] of[[9,F+2],[10,F+3.3],[8.6,F+3.8],[-11,-F-2],[-12,-F-1]])cil(m,a,0,c,.42,1.2,OX,12);
    for(const [a,c] of[[-9,F+1.5],[-9,F+3],[-8.2,F+2.2]]){B(a,0,c,1,.7,.7,0xb0281c);B(a,.7,c,1.02,.1,.72,0x2a1a10,false);}
    for(const s of pares){B(s*11,0,F+1,.2,3.6,.2,MAD2,false);luz(m,s*11,3.3,F+1.4,.3,.35,.3,0xffc870);}
    caja(0,-19,[{k:'granada',n:3},{k:'mina',n:2}]);caja(CX,CZ);caja(CX-3,CZ-8,cajaFuerte(r));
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
    // circuito: pista de 14 m de ancho con dos rectas de 120 m y dos curvas de 45 m de radio (unos 520 m de vuelta),
    // pianos, grava, césped a franjas, línea de meta, pórtico con semáforo, tribuna cubierta, boxes, neumáticos y torres de luz
    const ASF=0x2b2d31,GRAVA=0x9a8f7c,NEUM=0x1c1c1e,RC=CIRCUITO.radio,LR=CIRCUITO.recta/2,AN=7;
    // punto de la línea central a s metros de la salida, con su rumbo (recta de arriba hacia +x, curva derecha, recta de abajo, curva izquierda)
    const Lc=Math.PI*RC,tot=4*LR+2*Lc;
    const pista=u=>{u=((u%tot)+tot)%tot;
      if(u<2*LR)return[-LR+u,RC,0];u-=2*LR;
      if(u<Lc){const a=u/RC;return[LR+RC*Math.sin(a),RC*Math.cos(a),a];}u-=Lc;
      if(u<2*LR)return[LR-u,-RC,Math.PI];u-=2*LR;
      const a=u/RC;return[-LR-RC*Math.sin(a),-RC*Math.cos(a),Math.PI+a];};
    B(0,0,0,2*(LR+RC+AN+8),.02,2*(RC+AN+8),GRAVA,false);
    // césped de dentro a franjas (y las dos puntas redondas)
    for(let i=0;i<12;i++)B(-LR+LR*2/12*(i+.5),.02,0,LR*2/12+.02,.03,2*(RC-AN-.5),i%2?0x4a6d33:0x55793a,false);
    for(const s of pares){const c=cil(m,s*LR,.02,0,RC-AN-.5,.03,0x4f7336,40);c.scale.set(1,1,1);}
    const paso=4;
    for(let u=0;u<tot;u+=paso){const[px,pz,a]=pista(u+paso/2),nx=Math.cos(a),nz=-Math.sin(a);// normal hacia fuera en la recta de arriba
      const y=-a;
      B(px,.045,pz,paso+.35,.03,AN*2,ASF,false).rotation.y=y;
      for(const s of pares){B(px-nz*s*(AN-.8),.076,pz+nx*s*(AN-.8),paso+.2,.005,.18,blanco,false).rotation.y=y;
        B(px-nz*s*(AN+.3),0,pz+nx*s*(AN+.3),paso+.35,.65,.55,(Math.round(u/paso))%2?rojo:blanco,false).rotation.y=y;}}
    // línea de meta a cuadros, en la recta de la tribuna
    const MX=-30;for(let i=0;i<14;i++)for(const k of[0,1])B(MX+k*.6,.08,RC-AN+.5+i,.6,.004,1,(i+k)%2?0x111111:blanco,false);
    // pórtico de salida con el rótulo y cinco luces rojas
    for(const s of pares)B(MX,0,RC+s*(AN+2),.6,6.4,.6,0x30353b);B(MX,6,RC,.8,1.2,AN*2+5,0x30353b);
    const rot=rotulo(MX-.45,6.6,RC,16);rot.m.rotation.y=-Math.PI/2;
    for(let i=0;i<5;i++)luz(m,MX-.45,5.55,RC-4+i*2,.12,.45,.45,0xff2a1a);
    for(const s of pares)coche('deportivo',MX+8+s*6,RC+s*3,Math.PI/2);coche('deportivo',MX+20,RC,Math.PI/2);
    // tribuna cubierta detrás de la recta de arriba (gradas pisables)
    const TZ=RC+AN+4,TL=Math.min(90,2*LR);
    for(let i=0;i<6;i++){B(0,0,TZ+.65+i*1.3,TL,.45+i*.45,1.3,0x8d9298);B(0,.45+i*.45,TZ+.4+i*1.3,TL-1,.35,.45,[0x2a6fc4,0xd6d6d6,0xc9352b][i%3],false);}
    for(const s of pares)B(s*(TL/2+.5),0,TZ+4,1,6.5,8.5,0x8d9298);B(0,0,TZ+8.1,TL+2,6.5,.6,0x8d9298);
    for(let k=-TL/2+3;k<=TL/2-3;k+=14)B(k,3.4,TZ-.2,.3,5.2,.3,0x5a5f66,false);B(0,8.6,TZ+3.8,TL+3,.3,10,0xdfe3e6,false);
    // boxes detrás de la recta de abajo: edificio con persianas, muro del pit y pit lane
    const BZ=-RC-AN-8,BL=Math.min(80,2*LR-6);
    B(0,0,BZ-3.5,BL,5,7,0xe4e1d8);B(0,5,BZ-3.5,BL+1,.4,8,0xc9352b,false);
    for(let i=0;i<Math.floor(BL/5.5);i++){B(-BL/2+2.85+i*5.5,0,BZ+.06,4,3.4,.1,0x2e3338,false);B(-BL/2+2.85+i*5.5,3.55,BZ+.06,4,.5,.1,0xd8b23a,false);}
    B(0,0,-RC-AN-1.6,BL+2,1.1,.5,0xd6d6d6);for(let i=0;i<BL/4;i++)B(-BL/2+i*4,1.1,-RC-AN-1.6,2,.05,.52,rojo,false);
    B(0,.03,BZ+2.6,BL,.02,4.6,0x3a3c40,false);
    // pilas de neumáticos por fuera de las dos curvas y torres de luz en las esquinas
    for(const s of pares)for(let i=-4;i<=4;i++){const a=i*.32,x=s*(LR+(RC+AN+3)*Math.cos(a)),z=(RC+AN+3)*Math.sin(a);for(let h=0;h<3;h++)cil(m,x,h*.3,z,.55,.3,NEUM,14);}
    for(const s of pares)for(const c of pares){const x=s*(LR+RC+AN+6),z=c*(RC-10);B(x,0,z,.35,14,.35,0x5a5f66);B(x,14,z,.6,1.2,4,0x30353b,false);luz(m,x-s*.35,14.2,z,.05,.8,3.6,0xfff4cc);}
    // rampas de salto en las dos rectas
    for(const s of pares){
      const rampa=B(0,0,s*-RC,10,.28,5,oro,false);
      rampa.rotation.z=s*.3;rampa.position.y=1.48;
    }
    caja(3,0);caja(-LR,0);caja(LR,0);
  }else{
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,X=21*Math.cos(a),Z=21*Math.sin(a);
      B(X,0,Z,.65,6,.65,0x77442a);
      for(let j=0;j<3;j++)B(X,6,Z,8,.35,1.6,0x427b30,false).rotation.y=j*1.05;
    }
    for(let i=-2;i<=2;i++)caja(i*3,0,cajaFuerte(r));
    coche('lancha',0,65);
  }
  if([2,3,5,9].includes(id)){const mob=new Mobiliario();amuebla(id,mob,{S,luz:(...a)=>luz(m,...a),m,r});m.add(mob.malla());}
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
      if(!v.conductor||v.T.aire||v.T.agua||Math.abs(v.pos.x-d.x)>5||Math.abs(Math.abs(v.pos.z-d.z)-CIRCUITO.radio)>2.7||v.pos.y>d.y+.5||Math.abs(v.v)<9)continue;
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
