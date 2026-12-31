import {THREE as T} from './util.js';
import {desgaste} from './desgaste.js';

// Avioneta de ala baja. Las secciones comparten vértices para suavizar la chapa.
export function avioneta(g,rotor,color){
  const acabado=(color,metalness=.22,roughness=.38)=>desgaste(new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide}),.6);
  const pintura=acabado(color),nieve=acabado('#fff9ec'),noche=acabado('#13263d'),oro=acabado('#ffad23');
  const goma=acabado('#151b23',0,.86),metal=acabado('#a0afb4',.58);
  const cristal=acabado('#315365',.42,.14);cristal.userData.vidrio=true;// vehiculos.js lo esconde cuando se rompe
  function malla(destino,geo,mat,x=0,y=0,z=0){
    const o=new T.Mesh(geo,mat);o.position.set(x,y,z);destino.add(o);return o;
  }
  function ovalo(destino,mat,x,y,z,a,b,c){
    const o=malla(destino,new T.SphereGeometry(1,20,12),mat,x,y,z);o.scale.set(a,b,c);return o;
  }
  function superficie(filas,n,fn,mat){
    const p=[],caras=[];
    for(const fila of filas){
      const k=p.length/3;
      for(let j=0;j<=n;j++){
        p.push(...fn(fila,j/n));
        if(k&&j){const i=k+j,a=i-n-1;caras.push(a-1,a,i,i,i-1,a-1);}
      }
    }
    const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(p,3)).setIndex(caras);
    geo.computeVertexNormals();malla(g,geo,mat);
  }
  // z, altura del eje, semiancho, radio vertical.
  const cuerpo=[[-4.48,1.56,.014,.025],[-4.28,1.55,.14,.17],[-3.4,1.49,.23,.26],[-1.85,1.37,.48,.46],[-.8,1.29,.72,.6],[.35,1.28,.8,.66],[1.26,1.3,.77,.62],[1.94,1.34,.66,.54],[2.55,1.36,.55,.49],[2.76,1.36,.48,.42],[2.82,1.36,.29,.26]];
  for(const s of [-1,1]){
    for(const [a,b,mat] of [[0,.4,pintura],[.4,.455,oro],[.455,.565,noche],[.565,1,nieve]]){
      superficie(cuerpo,12,([z,y,w,h],u)=>{
        const ang=Math.PI*(a+(b-a)*u);
        return [s*w*Math.sin(ang),y+h*Math.cos(ang),z];
      },mat);
    }
  }
  // Cúpula panorámica y arcos del parabrisas.
  const cupula=[[-1.85,1.62,.24,.08],[-1.28,1.63,.49,.43],[-.64,1.64,.65,.76],[-.55,1.64,.66,.79],[.23,1.65,.71,.86],[.32,1.65,.71,.86],[1.1,1.65,.64,.74],[1.18,1.65,.63,.71],[1.84,1.65,.42,.18],[1.92,1.65,.34,.085]];
  for(let i=1;i<cupula.length;i++)superficie(cupula.slice(i-1,i+1),24,([z,y,w,h],u)=>[w*Math.cos(Math.PI*u),y+h*Math.sin(Math.PI*u),z],i%2?nieve:cristal);
  // Secciones de las alas y estabilizadores. El borde de ataque es más redondo.
  for(const s of [-1,1]){
    for(const cola of [false,true]){
      const estaciones=cola?[0,.74,.8,.92,1]:[0,.21,.65,.69,.74,.8,.94,1];
      const colores=cola?[pintura,nieve,noche,oro]:[nieve,nieve,noche,nieve,oro,pintura,noche];
      for(let j=1;j<estaciones.length;j++){
        superficie(estaciones.slice(j-1,j+1),24,(t,u)=>{
          const a=u*Math.PI*2,f=Math.cos(a),punta=t===1?.52:1;
          const cuerda=(cola?.53:.99)*(1-.44*t)*punta;
          return [s*t*(cola?1.88:5.16),(cola?1.52:1.04)+t*(cola?.09:.4)+cuerda*(.12*Math.sin(a)*(1+.45*f)+.024*(1-f*f)),(cola?-3.51:.39)-t*(cola?.5:.84)+cuerda*f];
        },colores[j-1]);
      }
      ovalo(g,noche,s*(cola?1.88:5.16),cola?1.61:1.44,cola?-4.01:-.45,.045,.04,cola?.16:.3);
    }
    const nav=new T.MeshBasicMaterial({color:s<0?0xff3222:0x36ff99});
    ovalo(g,nav,s*5.16,1.45,-.29,.06,.044,.09);
    // Tomas de aire y escapes.
    ovalo(g,noche,s*.345,1.37,2.77,.122,.085,.062);
    for(let i=0;i<4;i++)ovalo(g,noche,s*(.622-i*.018),1.47,2.06+i*.105,.042,.105,.032);
  }
  const deriva=[[1.5,-3.6,.89],[1.9,-3.76,.7],[2.55,-4.04,.39],[2.66,-4.08,.36],[2.93,-4.17,.26],[3,-4.18,.19]];
  for(let i=1;i<deriva.length;i++)superficie(deriva.slice(i-1,i+1),16,([y,z,r],u)=>[.075*Math.sin(u*2*Math.PI),y,z+r*Math.cos(u*2*Math.PI)],[null,pintura,pintura,nieve,noche,oro][i]);
  ovalo(g,oro,0,3,-4.18,.075,.025,.19);
  for(const [x,z,r] of [[-1.08,-.28,.28],[1.08,-.28,.28],[0,2.08,.225]]){
    ovalo(g,metal,x,.65,z,.046,.42,.059);
    const rueda=malla(g,new T.CylinderGeometry(r,r,.17,24),goma,x,r,z);rueda.rotation.z=Math.PI/2;
    ovalo(g,metal,x,r,z,.102,r*.58,r*.58);
    ovalo(g,pintura,x,r+.11,z-.04,.155,.218,r*1.52);
    ovalo(g,nieve,x,r+.155,z-.04,.16,.042,r*1.43);
  }
  rotor.position.set(0,1.36,2.93);rotor.rotation.x=Math.PI/2;
  ovalo(rotor,noche,0,0,0,.285,.28,.285);
  ovalo(rotor,oro,0,.178,0,.23,.219,.23);
  for(let i=0;i<3;i++){
    const pala=new T.Group();pala.rotation.y=i*2*Math.PI/3;rotor.add(pala);
    ovalo(pala,goma,.657,0,0,.56,.042,.103);
    ovalo(pala,oro,1.14,0,0,.093,.045,.062);
  }
}

// Pantalla legible en primera persona. Solo se vuelve a subir la textura al cambiar las cifras.
export function instrumentos(panel){
  if(typeof document==='undefined')return;
  const lienzo=document.createElement('canvas');
  lienzo.width=640;lienzo.height=192;
  const ctx=lienzo.getContext('2d'),map=new T.CanvasTexture(lienzo);
  map.colorSpace=T.SRGBColorSpace;
  const pantalla=new T.Mesh(new T.PlaneGeometry(.76,.228),new T.MeshBasicMaterial({map,toneMapped:false}));
  pantalla.rotation.y=Math.PI; pantalla.position.set(0,.026,-.086);
  panel.add(pantalla);
  let anterior;
  return v=>{
    const alt=Math.round(v.altura||0),vel=Math.round(Math.abs(v.v)*3.6),vertical=Math.round(v.vy*10)/10;
    const clave=[alt,vel,vertical].join('/');
    if(clave===anterior)return;
    anterior=clave;
    ctx.fillStyle='#061725';ctx.fillRect(0,0,640,192);
    ctx.textAlign='center';
    for(const [x,etiqueta,valor] of [[105,'km/h',vel],[320,'ALT m',alt],[535,'m/s',(vertical>0?'+':'')+vertical.toFixed(1)]]){
      ctx.font='bold 34px monospace';ctx.fillStyle='#90b7ca';ctx.fillText(etiqueta,x,52);
      ctx.font='bold 64px monospace';ctx.fillStyle=x===535&&vertical<0?'#ffc455':'#69f9d1';ctx.fillText(valor,x,137);
    }
    ctx.fillStyle='#274559';for(const x of [211,428])ctx.fillRect(x,25,4,138);
    map.needsUpdate=true;
  };
}
