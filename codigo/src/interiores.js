// Interiores de los edificios grandes del Battle Royale: banco (2), hospital (3), laboratorio (5) y centro comercial (9).
// Los muebles y el género van a un Mobiliario (una sola malla por edificio, ver mobiliario.js); aquí solo se decide dónde va
// cada cosa. S(...) pone un choque sin dibujo (para camas, mostradores, estanterías...), con las mismas medidas que B en brdestinos.js.
// Las coordenadas son las del edificio: la puerta da a +z y los muebles de Kenney miran a -z con giro 0.
import {THREE as T} from './util.js';
import {medida} from './mobiliario.js';

const PI=Math.PI,mira=(dx,dz)=>Math.atan2(-dx,-dz),pares=[-1,1];
// colores de producto (cajas, latas, libros, ropa...)
const VIVOS=[0xd94848,0xf0c419,0x3ab26b,0x3a8ae8,0xf08a24,0xe8e2d6,0x8a5ab2,0x2a2f35,0xd94f7a,0x6cc7c0];
// líquido que brilla en los depósitos del laboratorio y cristal: los comparten todas las partidas
const CIL=new T.CylinderGeometry(1,1,1,20,1,true);CIL.userData.comun=true;
const LIQ=new T.MeshStandardMaterial({color:0x2bd69a,emissive:0x1fbf86,emissiveIntensity:1.3,transparent:true,opacity:.85});
const VID=new T.MeshStandardMaterial({color:0xcfe8f0,roughness:.05,metalness:.1,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide});

export function amuebla(id,M,{S,luz,m,r}){
  const al=(a,b)=>a+(b-a)*r(),col=(L=VIVOS)=>L[r()*L.length|0];
  // estantería de tienda o de súper con género en cuatro baldas, por los dos lados (o uno, si va contra la pared)
  const gondola=(x,z,len,enX,cols,lados=2,y=0,alto=1.9)=>{const w=enX?len:.9,d=enX?.9:len;
    M.caja(x,y,z,w,.12,d,0x8a9399).caja(x,y,z,enX?len:.08,alto,enX?.08:len,0xb9b2a5);
    for(const h of[.12,.55,.98,1.41])M.caja(x,y+h,z,w,.035,d,0xd6d2ca);
    for(const lado of lados===2?pares:[lados])for(const h of[.155,.585,1.015,1.445]){let t=-len/2+.06;
      while(t<len/2-.12){const a=al(.12,.3),b=al(.14,.36),c=al(.25,.38),q=col(cols);if(t+a>len/2-.04)break;
        const px=enX?x+t+a/2:x+lado*(.08+c/2),pz=enX?z+lado*(.08+c/2):z+t+a/2;M.caja(px,y+h,pz,enX?a:c,b,enX?c:a,q);t+=a+.02;}}};
  // baldas a lo largo de una pared con cosas pequeñas encima (zapatos, medicinas, juguetes...)
  const baldas=(x,z,len,enX,lado,niveles,pon)=>{const d=.45;
    M.caja(enX?x:x-lado*.02,0,enX?z-lado*.02:z,enX?len:.04,niveles[niveles.length-1]+.3,enX?.04:len,0xe8e2d6);
    for(const h of niveles){M.caja(enX?x:x+lado*d/2,h,enX?z+lado*d/2:z,enX?len:d,.03,enX?d:len,0xc9c2b4);
      for(let t=-len/2+.2;t<len/2-.1;t+=.32)pon(enX?x+t:x+lado*d/2,h+.03,enX?z+lado*d/2:z+t);}};
  // maniquí: pies, piernas, cuerpo con ropa, brazos y cabeza
  const maniqui=(x,z,ry,ropa,pant)=>{M.cil(x,0,z,.18,.03,0x2a2f35).cil(x,.03,z,.025,.25,0x8a9399);
    for(const s of pares){const dx=Math.cos(ry)*s*.09,dz=-Math.sin(ry)*s*.09;M.cil(x+dx,.28,z+dz,.065,.75,pant);}
    M.caja(x,1.0,z,.42,.55,.24,ropa,ry);for(const s of pares){const dx=Math.cos(ry)*s*.27,dz=-Math.sin(ry)*s*.27;M.cil(x+dx,.95,z+dz,.05,.55,ropa);}
    M.cil(x,1.55,z,.05,.1,0xe8dcc8).bola(x,1.75,z,.12,0xe8dcc8,1.15);};
  // perchero de ropa: dos patas, barra y prendas colgando
  const perchero=(x,z,len,enX,cols)=>{for(const s of pares)M.cil(enX?x+s*len/2:x,0,enX?z:z+s*len/2,.025,1.55,0xb9bec4);
    M.caja(x,1.5,z,enX?len:.04,.04,enX?.04:len,0xb9bec4);
    for(let t=-len/2+.12;t<len/2-.08;t+=.16){const q=col(cols),h=al(.65,.95);M.caja(enX?x+t:x,1.48-h,enX?z:z+t,enX?.05:.5,h,enX?.5:.05,q);}};

  if(id===2){// ---------- BANCO ----------
    // ventanillas: mueble de madera, encimera de mármol, mamparas con marco dorado, pantalla y silla por cada puesto
    for(const s of pares){S(s*8,0,3,9,1.1,1.6);
      M.caja(s*8,0,3,9,1.02,1.5,0x5e3a22).caja(s*8,.15,3.76,9,.75,.04,0x7d5031).caja(s*8,1.02,3,9.2,.07,1.7,0xece6da);
      M.caja(s*8,1.09,3.1,9,.75,.03,0xbfdbe6);for(let k=0;k<=6;k++)M.caja(s*3.5+s*k*1.5,1.09,3.1,.06,.8,.06,0xc9a24a);
      for(const k of[-3,0,3]){const vx=s*8+k;M.pon('computerScreen',vx,1.09,2.7,0).pon('computerKeyboard',vx,1.09,2.35,0).pon('chairDesk',vx,0,1.4,PI);
        luz(vx,2.0,3.12,.55,.22,.03,0x5fc8ff);}
      // detrás de las ventanillas: armarios, archivadores y una planta
      for(const k of[6,10,14])M.pon('bookcaseClosedWide',s*k,0,-3.45,PI);M.pon('pottedPlant',s*2.6,0,-3.3,0,1.2);
      // asesores: mesa con ordenador, su silla y dos sillas para el cliente
      for(const cz of[6.5,9.6]){M.pon('desk',s*13.6,0,cz,mira(-s,0)).pon('computerScreen',s*13.85,.77,cz,mira(-s,0),.8).pon('chairDesk',s*14.6,0,cz,mira(-s,0));
        for(const k of pares)M.pon('chairCushion',s*12.3,0,cz+k*.45,mira(s,0));S(s*13.6,0,cz,.8,.8,1.5);}
      // espera: sofá y mesita junto a la entrada
      M.pon('loungeSofa',s*9.6,0,11.3,0).pon('tableCoffee',s*9.6,0,10.1,0).pon('plantSmall2',s*9.6,.45,10.1,0);
      M.pon('pottedPlant',s*15.2,0,11.2,0,1.3).pon('trashcan',s*5.2,0,11.4,0);
      // cola con postes dorados y cordón rojo
      for(const k of[0,1,2])M.cil(s*2.4,0,5+k*1.4,.04,.95,0xc9a24a).bola(s*2.4,.98,5+k*1.4,.06,0xc9a24a);M.caja(s*2.4,.82,6.4,.03,.04,2.8,0x9c1a1a);}
    M.caja(0,.004,8,3,.01,8,0x8c1f24).caja(0,.006,8,2.6,.01,7.6,0xa8323a);// alfombra roja de la entrada a las ventanillas
    // cámara: lingotes, sacas de billetes y una mesa de recuento
    for(const s of pares){for(const k of[0,1,2]){const n=3-k;for(let i=0;i<n;i++)for(let j=0;j<2;j++)M.caja(s*10+(i-(n-1)/2)*.62,k*.18,-8+(j-.5)*.34,.58,.18,.3,0xe0a92a);}
      for(let i=0;i<4;i++)M.pon('cardboardBoxClosed',s*(13.6+(i%2)*.7),0,-6.4-(i>>1)*.7,0,.9,0x7fa36a);
      M.pon('table',s*6.5,0,-9.5,0);for(let i=0;i<6;i++)M.caja(s*6.5+al(-.5,.5),.75,-9.5+al(-.3,.3),.16,.05,.08,0x5f9a4a);}
  }else if(id===3){// ---------- HOSPITAL ----------
    for(const s of pares){
      for(const j of[-7,0,7]){// cama con mesilla, gotero, monitor en la pared y una silla para la visita
        M.pon('bedSingle',s*13.6,0,j,s*PI/2);S(s*13.6,0,j,2.25,.75,1.15);
        M.pon('sideTableDrawers',s*15.3,0,j-1.05,mira(-s,0)).pon('chair',s*11.6,0,j-1.1,mira(s,0));
        M.cil(s*15.1,0,j+.9,.025,1.95,0xb9bec4).cil(s*15.1,0,j+.9,.22,.03,0x8a9399).caja(s*15.1,1.62,j+.9,.16,.26,.06,0xd7f0f0);
        M.caja(s*15.75,1.3,j,.12,.6,.9,0x1b1f24);luz(s*15.68,1.36,j,.02,.44,.76,0x40ff90);}
      for(const cz of[-10.5,-3.5,3.5,10.5]){M.caja(s*13.4,.15,cz,4.8,2.15,.05,0x9fd3d0);M.caja(s*13.4,2.3,cz,4.9,.04,.06,0xb9bec4);}// cortinas
      // farmacia del fondo: estanterías con cajas de medicinas
      S(s*8,0,-11.4,6,2,.6);for(let k=0;k<7;k++){const bx=s*(5.2+k*.85);M.pon('bookcaseOpen',bx,0,-11.45,PI,.98);
        for(const h of[.08,.5,.93,1.36])for(let i=0;i<3;i++)M.caja(bx-.25+i*.25,h,-11.4,.18,al(.12,.28),.22,col([0xffffff,0xd94848,0x3a8ae8,0x6cc76c,0xf0c419]));}
      // sala de espera: dos filas de sillas mirando a recepción, mesita, plantas y papelera
      for(const fz of[10.9,9.5])for(let i=0;i<6;i++)M.pon('chairCushion',s*(5.6+i*.95),0,fz,0,1,0x3a8ae8);
      M.pon('pottedPlant',s*15.2,0,11.2,0,1.2).pon('trashcan',s*4.6,0,11.3,0).pon('plantSmall1',s*11.7,0,10.2,0);}
    // recepción: mostrador blanco con franja roja, dos ordenadores y sillas detrás
    S(0,0,6,6,1.1,1.2);M.caja(0,0,6,6,1.05,1.1,0xf2f2ee).caja(0,.35,6.57,6,.25,.03,0xcd3529).caja(0,1.05,6,6.2,.06,1.25,0xdad6cc);
    for(const k of pares){M.pon('computerScreen',k*1.3,1.11,5.75,0,.8).pon('chairDesk',k*1.3,0,4.9,PI);}
    M.pon('televisionModern',0,1.9,11.75,PI).pon('coatRackStanding',-14,0,-4.5,0).pon('trashcan',14,0,-4.6,0);
    M.caja(0,.006,0,.22,.01,23,0x3aa86b).caja(.4,.006,0,.22,.01,23,0x3a8ae8);// líneas del suelo para guiarse
  }else if(id===5){// ---------- LABORATORIO ----------
    for(const s of pares){
      for(const j of[-6,0,6]){// depósito de cristal con líquido que brilla, base y tapa de metal y tubo al techo
        S(s*9,0,j,3,4.4,3);M.cil(s*9,0,j,1.45,.5,0x5d666c).cil(s*9,3.6,j,1.5,.45,0x5d666c).cil(s*9,4.05,j,.25,1.9,0x8a9399);
        for(let i=0;i<4;i++){const a=i*PI/2+PI/4;M.cil(s*9+Math.cos(a)*1.4,.5,j+Math.sin(a)*1.4,.06,3.1,0x8a9399);}
        const l=new T.Mesh(CIL,LIQ);l.position.set(s*9,2.05,j);l.scale.set(1.15,3.1,1.15);m.add(l);
        const v=new T.Mesh(CIL,VID);v.position.set(s*9,2.05,j);v.scale.set(1.38,3.1,1.38);v.renderOrder=3;m.add(v);}
      // mesa de trabajo: muebles bajos con encimera, ordenadores, portátil y frascos
      S(s*3,0,2,1.4,.95,8);for(let i=0;i<9;i++)M.pon('kitchenCabinet',s*3,0,-1.6+i*.9,mira(s,0),1,0xe8eef2);
      M.caja(s*3,.9,2,1.05,.05,8.2,0x2a2f35);M.pon('computerScreen',s*3,.95,-.6,mira(-s,0),.8).pon('laptop',s*3,.95,4.6,mira(-s,0));
      for(let i=0;i<10;i++){const fz=al(.4,3.6),fx=s*3+al(-.3,.3),c=col([0x5dffb0,0x58b8ff,0xff6bd6,0xf0c419]);M.cil(fx,.95,fz,.05,.16,0xe8f4f8).cil(fx,.95,fz,.042,.1,c);}
      for(const k of[-1.4,.8,5.2])M.pon('stoolBar',s*1.7,0,k,0);
      // neveras de muestras, mesa con ordenador contra la pared de la entrada y pizarra
      M.pon('kitchenFridge',s*15.3,0,-8.8,mira(-s,0)).pon('kitchenFridge',s*15.3,0,-7.9,mira(-s,0));S(s*15.3,0,-8.35,.6,1.85,1.8);
      M.pon('desk',s*11,0,11.4,0).pon('computerScreen',s*11,.77,11.55,0,.85).pon('chairDesk',s*11,0,10.5,PI);
      M.caja(s*11,1.25,11.93,3,1.3,.04,0xf4f6f6).caja(s*11,1.22,11.92,3.1,.04,.05,0x8a9399);
      for(let i=0;i<5;i++)M.caja(s*11+al(-1.2,1.2),al(1.4,2.3),11.9,al(.3,.9),.015,.01,col([0x2a2f35,0x3a8ae8,0xd94848]));
      M.pon('cardboardBoxClosed',s*15,0,10.6,0).pon('cardboardBoxOpen',s*14.3,0,11,0).pon('trashcan',s*6.5,0,11.4,0).pon('lampSquareFloor',s*15.3,0,-3,0);}
  }else if(id===9){// ---------- CENTRO COMERCIAL ----------
    const P1=4.5;
    // cada tienda por dentro: suelo propio, mostrador con caja registradora y lo que vende
    const TIENDA={
      Moda(s,cz,c){perchero(s*21.5,cz-2.7,3,true,[0xd94f7a,0x2f4f8f,0xe8d5b0,0x2a2f35,0xf2f2ee]);perchero(s*24.3,cz+.4,3.4,false,[0xb23a3a,0x3a6bb2,0xe8e2d6,0x6b4a2e]);
        for(let i=0;i<3;i++)perchero(s*25.55,cz-3+i*2,1.6,false,VIVOS);maniqui(s*17,cz-3.3,mira(-s,0),0xd94f7a,0x2f4f8f);maniqui(s*17,cz+3.3,mira(-s,0),0xe8d5b0,0x2a2f35);
        M.caja(s*25.7,.3,cz+3.8,.04,1.8,.8,0xdfeef4).pon('coatRackStanding',s*20,0,cz-.6,0).pon('rugRound',s*22,0,cz-.2,0,.7,0xd94f7a);},
      Deportes(s,cz,c){baldas(s*25.7,cz,8,false,-s,[.4,.9,1.4,1.9],(x,y,z)=>{const q=col();M.caja(x,y,z-.06,.26,.1,.1,q).caja(x,y,z+.06,.26,.1,.1,q);});
        for(const [bz,q] of[[cz-2.6,0xf0f0f0],[cz-.4,0xf08a24]]){M.cil(s*22,0,bz,.55,.6,0x2a2f35);for(let i=0;i<7;i++)M.bola(s*22+al(-.3,.3),.6+al(0,.25),bz+al(-.3,.3),.12,i%2?q:0x2a2f35);}
        M.caja(s*23.8,0,cz+.6,.8,.18,1.9,0x2a2f35).caja(s*23.8,.18,cz+.6,.6,.03,1.7,0x111111);for(const k of pares)M.cil(s*23.8+k*.35,0,cz-.25,.03,1.2,0x8a9399);M.caja(s*23.8,1.15,cz-.3,.8,.25,.2,0x2a2f35);
        M.pon('bench',s*20.4,0,cz-1.5,0);maniqui(s*17,cz-3.3,mira(-s,0),0x2f9a4f,0x2a2f35);maniqui(s*17,cz+3.3,mira(-s,0),0xf0c419,0x2a2f35);},
      Juguetes(s,cz,c){for(let i=0;i<9;i++){const bz=cz-3.4+i*.85;M.pon('bookcaseOpen',s*25.45,0,bz,mira(-s,0),.98);
          for(const h of[.08,.5,.93,1.36]){if(r()<.5)M.pon('bear',s*25.4,h,bz,mira(-s,0),.32,col([0xffffff,0xf0c419,0xd94f7a,0x3a8ae8]));else for(let k=0;k<2;k++)M.caja(s*25.4,h,bz-.18+k*.36,.3,al(.12,.3),.28,col());}}
        M.pon('rugRound',s*22,0,cz-.6,0,.9,0x3a8ae8).pon('bear',s*22.3,0,cz-2.8,mira(-s,0),1.3,0xc58a4a);
        for(let i=0;i<14;i++)M.caja(s*(21.2+al(0,1.6)),(i>>2)*.25,cz-.8+al(-.5,.5),.25,.25,.25,col(),al(0,1));
        for(let i=0;i<5;i++)M.bola(s*(20.5+al(0,1)),.2,cz-2+al(-.8,.8),.2,col());M.caja(s*17.4,0,cz+3.2,.8,.35,1.3,0xe84a3a).cil(s*17.4,.1,cz+2.6,.15,.2,0x111111);},
      'Electrónica'(s,cz,c){for(let i=0;i<4;i++){const tz=cz-3+i*2;M.caja(s*25.7,0,tz,.5,.8,1.8,0x2a2f35).pon('televisionModern',s*25.6,.8,tz,mira(-s,0),.95);luz(s*25.42,1.0,tz,.02,.62,1.12,[0x3a8ae8,0x5fc8ff,0x6cc7c0,0x8a5ab2][i]);}
        for(const tz of[cz-2.6,cz-.2]){M.pon('table',s*22,0,tz,mira(-s,0));for(const k of pares)M.pon('laptop',s*22+k*.4,.75,tz,mira(-s,0),.8);}
        M.pon('speaker',s*20.4,0,cz-3.5,mira(s,0)).pon('speaker',s*20.4,0,cz+.6,mira(s,0)).pon('radio',s*17.6,0,cz+3.4,0);},
      Zapatos(s,cz,c){baldas(s*25.7,cz,8,false,-s,[.3,.7,1.1,1.5,1.9],(x,y,z)=>{const q=col([0x8a5a3a,0x2a2f35,0xf0f0f0,0xd94848,0x3a2a1a]);M.caja(x,y,z-.07,.26,.09,.11,q).caja(x,y,z+.07,.26,.09,.11,q);});
        for(const bz of[cz-2.4,cz-.2])M.pon('benchCushion',s*22,0,bz,mira(-s,0),1,0x8a5a3a);M.pon('rugRectangle',s*22,0,cz-1.3,PI/2,.7,0xc9a27a);
        M.caja(s*20.1,.25,cz-4.35,.9,1.8,.04,0xdfeef4);for(let i=0;i<6;i++)M.caja(s*17.4,.02,cz+2.6+(i%3)*.3,.26,.09,.11,col());},
      Libros(s,cz,c){const llena=(bx,bz,ry)=>{M.pon('bookcaseOpen',bx,0,bz,ry,.98);for(const h of[.08,.5,.93,1.36]){let t=-.33;while(t<.33){const a=al(.03,.07),q=col([0xb23a3a,0x3a6bb2,0x3ab26b,0xe8e2d6,0x6b4a2e,0xf0c419,0x2a2f35]),hh=al(.22,.34);
          const ox=Math.cos(ry)*(t+a/2),oz=-Math.sin(ry)*(t+a/2);M.caja(bx+ox,h,bz+oz,a,hh,.2,q,ry);t+=a+.004;}}};
        for(let i=0;i<9;i++)llena(s*25.45,cz-3.4+i*.85,mira(-s,0));for(let i=0;i<4;i++){llena(s*(20.6+i*.85),cz-2.8,0);llena(s*(20.6+i*.85),cz-2.3,PI);}S(s*21.9,0,cz-2.55,3.5,1.8,1.1);
        M.pon('loungeChair',s*22.5,0,cz+.2,mira(-s,1)).pon('sideTable',s*21.6,0,cz-.1,0).pon('lampRoundFloor',s*23.4,0,cz-.6,0).pon('books',s*21.6,.45,cz-.1,0);}};
    const NOMBRES=['Moda','Deportes','Juguetes','Electrónica','Zapatos','Libros'],SUELOS=[0xf0e4e8,0xd8e4dc,0xf4ecd8,0xd8dce4,0xe8ddd0,0xe4dccc];
    NOMBRES.forEach((nom,i)=>{const s=i<3?-1:1,cz=-5.5+(i%3)*9;
      M.caja(s*21,.004,cz,9.6,.01,8.8,SUELOS[i]);S(s*19,0,cz+2.6,1,1.1,2.4);
      M.caja(s*19,0,cz+2.6,.9,1.0,2.4,0xf2f2ee).caja(s*19+s*-.46,.2,cz+2.6,.03,.6,2.4,[0xd94f7a,0x2f9a4f,0xf08a24,0x2f6fd9,0x8a5a3a,0x6b4ab2][i]).caja(s*19,1.0,cz+2.6,1.05,.05,2.55,0xdad6cc);
      M.pon('computerScreen',s*19.1,1.05,cz+2.2,mira(s,0),.6).pon('chairDesk',s*19.9,0,cz+2.6,mira(-s,0));
      if(nom!=='Libros'&&nom!=='Juguetes')S(s*25.45,0,cz,.6,1.9,8);else S(s*25.45,0,cz,.6,1.8,7.8);
      TIENDA[nom](s,cz);});
    // supermercado: góndolas llenas, neveras al fondo y cajas a la salida
    for(const ax of[-13,-9.5,-6,6,9.5,13]){S(ax,0,-14,1,1.9,5.5);gondola(ax,-14,5.5,false,[0xe84a3a,0xf0c419,0x3ab26b,0x3a8ae8,0xf08a24,0xffffff,0x8a5ab2]);}
    for(let i=0;i<9;i++)M.pon('kitchenFridge',-3.6+i*.9,0,-17.4,PI,1,i%3?0xffffff:0xdfeef4);S(0,0,-17.4,8.2,1.85,.6);
    for(const s of pares){S(s*2.3,0,-12,.7,.9,2.2);M.caja(s*2.3,0,-12,.7,.88,2.2,0xe8e2d6).caja(s*2.3,.88,-12.3,.5,.02,1.5,0x111111).pon('computerScreen',s*2.3,.88,-11.2,mira(-s,0),.5);
      for(let i=0;i<3;i++)M.caja(s*2.3,.9,-12.8+i*.4,.18,.12,.14,col());M.pon('cardboardBoxOpen',s*1.2,0,-15.5,0,.8);}
    // centro: bancos, plantas grandes en maceta y papeleras
    for(const s of pares){S(s*4.5,0,9,.6,.45,2.4);S(s*8,0,9,2.4,.45,.6);M.pon('bench',s*4.5,0,9,s*PI/2,1.2).pon('bench',s*8,0,9,0,1.2).pon('trashcan',s*5.6,0,10.6,0);}
    for(const [px,pz] of[[-8,4],[8,4],[-8,14],[8,14],[-12,-6],[12,-6]]){S(px,0,pz,.9,1,.9);M.pon('pottedPlant',px,0,pz,r()*6,2.2);}
    // arriba: zona de restaurantes con mostradores, cafetera y nevera, mesas redondas con sillas y bancos en las galerías
    for(const [kx,q] of[[-10,0xd94848],[0,0xf0c419],[10,0x3ab26b]]){S(kx,P1,-17.4,4.4,1,.7);
      for(let i=0;i<5;i++)M.pon('kitchenBar',kx-1.72+i*.86,P1,-17.3,PI,1,q===0xf0c419?0xffffff:0xf2f2ee);
      M.pon('kitchenCoffeeMachine',kx-1.2,P1+.84,-17.4,PI).pon('kitchenMicrowave',kx+.6,P1+.84,-17.45,PI,.8).pon('kitchenFridgeSmall',kx+2.6,P1,-17.5,PI);
      luz(kx,P1+1.25,-17.85,3.6,.8,.04,q);}
    for(let i=0;i<4;i++)for(const tz of[-15,-12.3]){const tx=-10.5+i*7;M.pon('tableRound',tx,P1,tz,0,.75);S(tx,P1,tz,1.1,.75,1.1);
      for(let k=0;k<4;k++){const a=k*PI/2;M.pon('chair',tx+Math.sin(a)*.85,P1,tz+Math.cos(a)*.85,a+PI,1,[0xd94f7a,0xf0c419,0x3a8ae8,0x3ab26b][i]);}}
    for(const s of pares)for(const bz of[-2,8]){S(s*24,P1,bz,.6,.45,3);M.pon('benchCushion',s*24,P1,bz,s*PI/2,1.4,0x6b4ab2);}
  }
}
