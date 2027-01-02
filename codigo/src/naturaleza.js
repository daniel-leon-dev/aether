import {THREE as T,rng,lerp} from './util.js';
import {canvasTex} from './textures.js';

// Volúmenes de follaje en metros para un árbol de diez metros.
export function arbol(roble,cerca){
  const r=rng(roble?241:731),p=[],c=[],color=new T.Color();
  function agrega(geo,tinte,hoja=false){
    const a=(geo.index?geo.toNonIndexed():geo).attributes.position;
    color.set(tinte);
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
      const luz=hoja?.65+y*.052+.09*Math.sin(x*5+z*2+y*4):.76+.18*Math.cos(x*35+z*25);
      p.push(x,y,z);c.push(color.r*luz,color.g*luz,color.b*luz);
    }
  }
  function rama(a,b,base,punta){
    const eje=b.clone().sub(a),g=new T.CylinderGeometry(punta,base,eje.length(),cerca?8:5,1,true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),eje.normalize()));
    agrega(g.translate(...a.clone().lerp(b,.5).toArray()),'#79563b');
  }
  rama(new T.Vector3(0,-.8,0),new T.Vector3(0,roble?7:9.6,0),.32,.08);
  if(cerca){
    const mata=new T.IcosahedronGeometry(1,0);
    for(let i=0;i<11;i++){
      const a=i*2.4,t=.24+r()*.36,d=.4+r()*1.25;
      agrega(mata.clone().rotateY(a).scale(t,t*.8,t).translate(Math.cos(a)*d,t*.29,Math.sin(a)*d),i%2?'#849638':'#517037',true);
    }
  }
  if(roble){
    const hoja=new T.IcosahedronGeometry(1,0);
    for(let i=0;i<(cerca?13:5);i++){
      const a=i*2.4,y=i===0?8.3:5.7+r()*2,d=i===0?0:1.55+r()*.65;
      const x=Math.cos(a)*d,z=Math.sin(a)*d;
      if(cerca)rama(new T.Vector3(0,2.8+r(),0),new T.Vector3(x,y,z),.14,.043);
      const tam=cerca?1.45+r()*.65:2.35;
      agrega(hoja.clone().rotateY(a).scale(tam,1.66,tam).translate(x,y,z),i%2?'#688534':'#527639',true);
      if(cerca)for(let j=0;j<5;j++){
        const b=a+j*1.257;
        agrega(hoja.clone().rotateY(b).scale(.95,.83,.94).translate(x+Math.sin(b)*tam*.75,y+r()*2-.93,z+Math.cos(b)*tam*.75),j%2?'#8a9e3f':'#658534',true);
      }
    }
  }else{
    const niveles=cerca?10:4;
    for(let i=0;i<niveles;i++){
      const f=i/niveles,y=2.6+f*7.5,radio=2.48*(1-f*.84),n=cerca?24:9;
      const g=new T.ConeGeometry(radio,Math.min(10.3-y,cerca?2.45:3.85),n,1);
      const pos=g.attributes.position;
      for(let j=0;j<pos.count;j++){
        const x=pos.getX(j),z=pos.getZ(j),bajo=pos.getY(j)<0;
        const k=bajo?(j%n%2?.72:1.03)+.1*Math.sin(x*8+z*2):1;
        pos.setXYZ(j,x*k,pos.getY(j)+(bajo?Math.sin(x*7+z*3)*.26:0),z*k);
      }
      agrega(g.rotateY(i*1.7).translate(0,y+g.parameters.height/2,0),i%2?'#38684b':'#305c3c',true);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
  geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}

// Una mata por instancia. El color y la inclinación varían de la raíz a la punta.
function mata(){
  const p=[],c=[],r=rng(391);
  for(let i=0;i<18;i++){
    const a=i*2.4,x=(r()-.5)*.8,z=(r()-.5)*.8,h=.1+.33*r(),w=.018+r()*.024;
    const dx=Math.cos(a)*w,dz=Math.sin(a)*w;
    p.push(x-dx,-.045,z-dz,x+dx,-.045,z+dz,x+dz*4,h,z-dx*4);
    c.push(.046,.077,.022,.086,.129,.033,.41,.49,.135);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
  return geo;
}

export function pradera(w){
  const G=w.gen,geo=mata(),mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const tiempo={value:0};
  w.anim.push(t=>tiempo.value=t);
  mat.onBeforeCompile=s=>{
    s.uniforms.brTiempo=tiempo;
    s.vertexShader='uniform float brTiempo;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 origen=instanceMatrix[3].xyz;
      float factor=1.-smoothstep(36.,62.,distance(cameraPosition,origen));
      transformed.x+=max(position.y,0.)*.19*sin(brTiempo*1.85+origen.x*.4+origen.z*.22);
      transformed.y=min(0.,position.y)+max(0.,position.y)*factor;
    `);
  };
  const bloques=new Map(),obj=new T.Object3D(),color=new T.Color(),lado=32;
  const caminos=new Map();
  for(const via of G.carreteras)for(const punto of via.P){
    const a=Math.floor(punto[0]/lado),b=Math.floor(punto[1]/lado);
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){
      const k=i+':'+j;
      if(!caminos.has(k))caminos.set(k,[]);
      caminos.get(k).push(punto);
    }
  }
  let ultimo='';
  return cam=>{
    const i=Math.floor(cam.x/lado),j=Math.floor(cam.z/lado),alto=cam.y-G.alto(cam.x,cam.z)>65;
    const clave=i+':'+j+':'+alto;if(clave===ultimo)return;ultimo=clave;
    const libres=[];
    for(const [k,b] of bloques)if(alto||Math.abs(b.i-i)>2||Math.abs(b.j-j)>2){
      b.m.visible=false;libres.push(b.m);bloques.delete(k);
    }
    if(!alto)for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
      const k=a+':'+b;if(bloques.has(k))continue;
      const m=libres.pop()||new T.InstancedMesh(geo,mat,512);
      if(!m.parent)w.scene.add(m);
      const r=rng(G.seed^Math.imul(a,73856093)^Math.imul(b,19349663));
      const X=a*lado,Z=b*lado;
      const vias=caminos.get(k)||[];
      const casas=G.edificios.filter(e=>Math.abs(e.x-X-16)<35&&Math.abs(e.z-Z-16)<35);
      let n=0;
      for(let l=0;l<512;l++){
        const x=X+r()*lado,z=Z+r()*lado,y=G.alto(x,z);
        if(y<2.8||Math.abs(G.alto(x+.6,z)-y)>.29||Math.abs(G.alto(x,z+.6)-y)>.29)continue;
        if(G.pueblos.some(p=>(p.x-x)**2+(p.z-z)**2<(p.R+24)**2)||casas.some(e=>Math.abs(e.x-x)<12&&Math.abs(e.z-z)<12))continue;
        if(vias.some(([u,v])=>(x-u)**2+(z-v)**2<115))continue;
        if(G.destinos?.some(d=>d.piso&&x>d.x+d.piso[0]&&x<d.x+d.piso[1]&&z>d.z+d.piso[2]&&z<d.z+d.piso[3]))continue;// sin hierba dentro de los edificios
        if(G.sinHierba?.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3]))continue;// ni en la caseta del búnker
        const verde=.5+.24*Math.sin(x*.45+z*.13)+.26*Math.cos(z*.32-x*.29),campo=G.paisaje?.campoEn(x,z);
        // en los campos: espigas altas y doradas en el trigo, rastrojo corto y nada en lo arado o la huerta
        if(campo&&(campo.tipo===2||campo.tipo===3))continue;
        const trigo=campo?.tipo===1,rastrojo=campo?.tipo===4;
        obj.position.set(x,y,z);obj.rotation.y=r()*6.28;obj.scale.set(1,trigo?1.3+verde*.4:rastrojo?.3+verde*.15:.48+verde*.85,1);obj.updateMatrix();
        m.setMatrixAt(n,obj.matrix);m.setColorAt(n++,trigo?color.setRGB(1.75-verde*.2,1.25,.42):rastrojo?color.setRGB(1.5,1.25,.7):color.setRGB(1.05-verde*.3,.85+verde*.12,.72));
      }
      m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(n)m.instanceColor.needsUpdate=true;
      m.computeBoundingSphere();bloques.set(k,{m,i:a,j:b});
    }
    for(const m of libres){m.removeFromParent();m.dispose();}
  };
}

// Ruido periódico a varias escalas, sin costuras entre baldosas.
export function sueloNatural(){
  const tex=canvasTex(512,512,(ctx,w,h)=>{
    const r=rng(991),d=ctx.createImageData(w,h),v=new Float32Array(w*h);
    for(const [n,peso] of [[4,5],[16,12],[64,26],[128,18]]){
      const grilla=Float32Array.from({length:n*n},()=>r()-.5);
      const muestra=(x,y)=>grilla[(y%n)*n+x%n];
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const u=i*n/w,z=j*n/h,x=u|0,y=z|0;
        v[j*w+i]+=peso*lerp(lerp(muestra(x,y),muestra(x+1,y),u-x),lerp(muestra(x,y+1),muestra(x+1,y+1),u-x),z-y);
      }
    }
    for(let i=0;i<v.length;i++){
      const l=190+v[i]+(r()-.5)*68;
      d.data.set([l-v[i]*.32,l,l*.93,255],i*4);
    }
    ctx.putImageData(d,0,0);
  });
  tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex;
}
