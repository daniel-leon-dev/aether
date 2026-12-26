// Decorado de la pantalla de inicio: una azotea frente a la ciudad en ruinas, con un sol enorme detrás del personaje.
// La cámara tiene tres planos (titulo, raiz y reglas) y el cielo cambia de color según el modo que se esté mirando.
import {THREE,damp,rand,rng} from './util.js';
import {canvasTex,glowTex,pbr} from './textures.js';
// alto: cielo arriba; bruma: horizonte; sol; ciudad: siluetas
const TONOS={
  partida:['#0a1330','#c4582c','#ffb45e','#150f1c'],
  zom:['#050b0f','#6d1512','#ff3d22','#0b0709'],
  uno:['#130f2c','#8b3f78','#ffc2b0','#150d20'],
  duelo:['#06162a','#2a7f9e','#c4f2ff','#08131f'],
  tiro:['#13223f','#b98d58','#fff0c4','#18161c']
};
// donde esta la camara, a que altura mira y cuanto se aparta el personaje hacia la derecha (parte del ancho)
const PLANOS={titulo:{y:.82,z:-6.3,m:1.32,s:0},raiz:{y:.95,z:-4.9,m:1.1,s:.2},reglas:{y:1.5,z:-6.4,m:1.7,s:.62}};
const VERT='varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const CIELO=`varying vec3 vP;uniform float t;uniform vec3 alto,bruma,sol;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  float y=vP.y;vec2 d=vP.xy-vec2(0.,8.5);float r=length(d);
  vec3 c=mix(bruma,alto,smoothstep(-3.,25.,y));
  c+=sol*.42*exp(-max(r-9.,0.)*.17);
  vec2 q=vec2(vP.x*.045+t*.006,y*.2);
  float nube=n(q)*.55+n(q*2.3+7.)*.3+n(q*5.1-t*.02)*.15;nube=smoothstep(.46,.74,nube);
  float disco=1.-smoothstep(8.9,9.06,r);
  vec3 cs=mix(mix(sol,bruma,.55),sol*1.12,smoothstep(-1.,15.,y));
  c=mix(c,cs,disco);
  c=mix(c,mix(alto,bruma,.42),nube*(.55-.2*disco)*smoothstep(-2.,7.,y));
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
const SILUETA=`varying vec2 vUv;varying vec3 vP;uniform sampler2D map;uniform vec3 ciudad,bruma,sol;uniform float lejos,t;
void main(){vec4 m=texture2D(map,vec2(vUv.x*2.,vUv.y));if(m.a<.02)discard;
  vec3 c=mix(ciudad,bruma,clamp(lejos+(1.-smoothstep(-5.,4.,vP.y))*.3,0.,.9));
  float v=m.r*(.75+.25*sin(t*1.7+floor(vUv.x*190.)*2.4));
  gl_FragColor=vec4(mix(c,sol,v*(1.-lejos)*.8),m.a);
  #include <colorspace_fragment>
}`;
// torres rotas; la ventana encendida va en rojo y el resto en negro
const torres=(semilla,ancho,alto)=>canvasTex(2048,512,(g,w,h)=>{
  const r=rng(semilla);g.fillStyle='#000';
  for(let x=-20;x<w;){
    const a=ancho*(.5+r()),y=h-alto*(.35+r()*.65)*h,rota=r()<.6,x1=x+a;
    g.beginPath();g.moveTo(x,h);g.lineTo(x,y);
    if(rota)for(let i=1;i<7;i++)g.lineTo(x+a*i/7,y+r()*a*(i>3?.75:.28));
    g.lineTo(x1,y+(rota?a*.45*r():0));g.lineTo(x1,h);g.fill();
    if(!rota&&r()<.7){const ax=x+a*(.2+r()*.6);g.fillRect(ax,y-40*r()-18,3,60);g.fillRect(ax+3,y-12,9,2);g.fillRect(ax-6,y-7,6,2);}
    if(rota)for(let i=0;i<3;i++){const ax=x+a*r();g.fillRect(ax,y-12*r(),2,34);}
    g.fillStyle='#f00';for(let yy=y+a*.8;yy<h-14;yy+=13)for(let xx=x+8;xx<x1-9;xx+=11)if(r()<.08)g.fillRect(xx,yy,3,4);g.fillStyle='#000';
    x=x1+(r()<.3?a*.5*r():-3);
  }
},false);
const estrella=(g,x,y,r)=>{g.beginPath();for(let i=0;i<16;i++){const a=i*Math.PI/8,q=i%2?r*.2:i%4?r*.55:r;g.lineTo(x+Math.sin(a)*q,y-Math.cos(a)*q);}g.closePath();g.fill();};

export class Portada{
  constructor(){
    const G=this.g=new THREE.Group(),c=k=>new THREE.Color(TONOS.partida[k]);
    this.quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.u={t:{value:0},alto:{value:c(0)},bruma:{value:c(1)},sol:{value:c(2)},ciudad:{value:c(3)}};
    this.meta=Object.fromEntries(Object.entries(TONOS).map(([k,L])=>[k,L.map(x=>new THREE.Color(x))]));
    this.p={...PLANOS.titulo};this.mx=this.my=this.vx=this.vy=0;
    addEventListener('pointermove',e=>{this.mx=e.clientX/innerWidth-.5;this.my=e.clientY/innerHeight-.5;});
    const plano=(w,h,x,y,z,mat,orden)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.y=Math.PI;m.renderOrder=orden;G.add(m);return m;};
    plano(300,110,0,14,62,new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:CIELO,uniforms:this.u,depthWrite:false}),-10);
    [[46,21,170,34,.6,52,.62],[33,8,130,26,.3,80,.58],[21,3,96,20,.02,120,.46]].forEach(([z,s,w,h,lejos,an,al],i)=>
      plano(w,h,i*3,h/2-11.5,z,new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:SILUETA,transparent:true,depthWrite:false,uniforms:{...this.u,map:{value:Object.assign(torres(s,an,al),{wrapS:THREE.RepeatWrapping})},lejos:{value:lejos}}}),-9+i));
    // el titulo esta dentro de la escena: el personaje lo tapa en parte
    const letras=canvasTex(2048,512,(g,w,h)=>{g.font='700 500px "Saira Condensed"';g.textAlign='center';g.textBaseline='alphabetic';g.letterSpacing='26px';g.fillStyle='#fff';const m=g.measureText('AETHER').width;g.setTransform(Math.min(1.55,(w-30)/m),0,0,1,w/2,0);g.fillText('AETHER',13,h*.86);});
    this.logo=plano(6.6,1.65,0,2.3,2.6,new THREE.MeshBasicMaterial({map:letras,color:'#fff3df',transparent:true,depthWrite:false,toneMapped:false}),-5);
    // azotea
    const T=pbr('hormigon'),caja=(w,h,d,x,y,z,ry=0,rz=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),piedra);m.position.set(x,y,z);m.rotation.set(0,ry,rz);G.add(m);return m;};
    const tx=k=>{const q=T[k].clone();q.repeat.set(3,3);q.needsUpdate=true;return q;};
    const piedra=new THREE.MeshStandardMaterial({color:'#4d4a50',map:tx('map'),normalMap:tx('normalMap'),roughness:.95,envMapIntensity:.25});
    caja(16,.5,5,0,-.25,.1);
    const r=rng(14);
    for(let i=0;i<9;i++){const x=-7.2+i*1.75;if(Math.abs(x)<1.5)continue;caja(1.6,.3+r()*.4,.3,x,.2,2.2,(r()-.5)*.08,(r()-.5)*.07);}
    for(let i=0;i<34;i++){const s=.05+r()*.17,x=(r()-.5)*11;caja(s*1.5,s,s,x,s*.4,Math.abs(x)<.8?1.6+r()*.5:.3+r()*1.8,r()*3,r()*.7);}
    const hierro=new THREE.MeshStandardMaterial({color:'#2a1d18',metalness:.6,roughness:.7});
    for(let i=0;i<12;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,.55+r()*.5,5),hierro);const x=(r()<.5?-1:1)*(1.6+r()*4);m.position.set(x,.5,2.2);m.rotation.set((r()-.5)*.6,0,(r()-.5)*.8);G.add(m);}
    // bandera
    const palo=new THREE.Mesh(new THREE.CylinderGeometry(.02,.025,1.75,8),hierro);palo.position.set(-1.2,.85,2.7);G.add(palo);
    const tela=canvasTex(256,384,(g,w,h)=>{g.fillStyle='#142042';g.fillRect(0,0,w,h);g.fillStyle='#d99a48';g.fillRect(0,0,w,9);g.fillRect(0,h-34,w,9);estrella(g,w/2,h*.45,86);g.globalCompositeOperation='destination-out';for(let i=0;i<9;i++){g.beginPath();const x=i*32;g.moveTo(x-9,h);g.lineTo(x+6,h-6-r()*52);g.lineTo(x+24,h);g.fill();}});
    this.tela=new THREE.Mesh(new THREE.PlaneGeometry(.95,1.45,14,10),new THREE.MeshStandardMaterial({map:tela,side:THREE.DoubleSide,alphaTest:.5,roughness:.95,envMapIntensity:.4}));
    this.tela.position.set(-1.53,1.22,2.7);this.tela.scale.setScalar(.68);this.tela.rotation.y=Math.PI;this.base=this.tela.geometry.attributes.position.array.slice();G.add(this.tela);
    // sombra bajo los pies
    const s=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.2),new THREE.MeshBasicMaterial({map:glowTex(),color:'#000',transparent:true,opacity:.8,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.y=.006;G.add(s);
    // brasas
    const N=this.N=110,P=this.P=new Float32Array(N*3);this.V=[];
    for(let i=0;i<N;i++){P.set([rand(-5,5),rand(-.5,4.5),rand(-2.4,4)],i*3);this.V.push([rand(-.22,-.05),rand(.12,.5),rand(6.28)]);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(P,3));
    this.brasas=new THREE.Points(geo,new THREE.PointsMaterial({map:glowTex(),size:.055,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));this.brasas.frustumCulled=false;G.add(this.brasas);
  }
  // luces: las dos de contra del estudio, que toman el color del sol
  update(dt,cam,w,h,vista,tono,luces){
    const u=this.u,M=this.meta[tono]||this.meta.partida,k=1-Math.exp(-3.2*dt),t=u.t.value+=this.quieto?0:dt;
    ['alto','bruma','sol','ciudad'].forEach((n,i)=>u[n].value.lerp(M[i],k));
    for(const l of luces)l.color.copy(u.sol.value);
    this.brasas.material.color.copy(u.sol.value).multiplyScalar(1.6);
    const D=PLANOS[vista]||PLANOS.raiz,p=this.p,v=this.quieto?60:3.4,a=w/h;
    for(const q in D)p[q]=damp(p[q],D[q],v,dt);
    if(!this.quieto){this.vx=damp(this.vx,this.mx,2.5,dt);this.vy=damp(this.vy,this.my,2.5,dt);}
    // en ventanas estrechas el personaje se queda en el centro y la camara se aleja
    const ap=Math.min(1,Math.max(0,(a-.9)/.5));
    cam.near=.1;cam.far=140;cam.fov=30;cam.aspect=a;cam.position.set(-this.vx*.5+Math.sin(t*.21)*.05,p.y-this.vy*.14+Math.sin(t*.33)*.02,p.z);
    cam.lookAt(0,p.m,0);cam.setViewOffset(w,h,-w*p.s*ap,0,w,h);
    const L=this.logo;L.material.opacity=damp(L.material.opacity,vista==='titulo'?1:0,vista==='titulo'?6:9,dt);L.visible=L.material.opacity>.01;
    L.scale.setScalar(Math.min(1.3,(2.6-p.z)*Math.tan(Math.PI/12)*2*a*.8/6.6));
    const A=this.tela.geometry.attributes.position,B=this.base;
    for(let i=0;i<A.count;i++){const x=B[i*3]+.475,y=B[i*3+1];A.array[i*3+2]=Math.sin(x*6.5-t*4.2+y*1.3)*.1*x*1.6;A.array[i*3+1]=y-x*x*.14+Math.sin(x*4-t*3)*.02*x;}
    A.needsUpdate=true;this.tela.geometry.computeVertexNormals();
    if(!this.quieto){const P=this.P;for(let i=0;i<this.N;i++){const q=this.V[i],j=i*3;P[j]+=(q[0]+Math.sin(t*1.3+q[2])*.12)*dt;P[j+1]+=q[1]*dt;if(P[j+1]>4.6){P[j]=rand(-5,5);P[j+1]=-.5;}}this.brasas.geometry.attributes.position.needsUpdate=true;}
  }
}
