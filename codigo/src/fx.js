import {THREE,rand,clamp} from './util.js';
import {glowTex,canvasTex} from './textures.js';
import {Gore} from './sangre.js';
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),A=new THREE.Vector3(),B=new THREE.Vector3(),S=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1),C=new THREE.Color(),HID=new THREE.Matrix4().makeScale(0,0,0);
class Parts{ // particulas en una sola llamada de dibujo
  constructor(n,add){this.n=n;this.i=0;this.d=new Float32Array(n*8);const g=this.g=new THREE.BufferGeometry();this.p=new THREE.BufferAttribute(new Float32Array(n*3),3);this.c=new THREE.BufferAttribute(new Float32Array(n*4),4);this.s=new THREE.BufferAttribute(new Float32Array(n),1);for(const a of[this.p,this.c,this.s])a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('position',this.p);g.setAttribute('col',this.c);g.setAttribute('sz',this.s);
    this.m=new THREE.ShaderMaterial({uniforms:{t:{value:add?glowTex():puff()},h:{value:900}},vertexShader:'attribute float sz;attribute vec4 col;varying vec4 c;uniform float h;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=sz<=0.?0.:clamp(sz*h/-p.z,1.,420.);}',fragmentShader:'uniform sampler2D t;varying vec4 c;void main(){float a=texture2D(t,gl_PointCoord).a*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);}',transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});
    this.o=new THREE.Points(g,this.m);this.o.frustumCulled=false;this.o.userData.keep=1;this.life=new Float32Array(n);}
  add(x,y,z,vx,vy,vz,r,g,b,a,s,life,grav=0,grow=0){const i=this.i=(this.i+1)%this.n,d=i*8;this.p.setXYZ(i,x,y,z);this.c.setXYZW(i,r,g,b,a);this.s.setX(i,s);this.d.set([vx,vy,vz,grav,grow,a,life,s],d);this.life[i]=life;}
  update(dt){let any=false;for(let i=0;i<this.n;i++){if(this.life[i]<=0)continue;any=true;const L=this.life[i]-=dt,d=i*8,D=this.d;if(L<=0){this.s.array[i]=0;continue;}D[d+1]-=D[d+3]*dt;const k=1-dt*(D[d+3]?.6:1.6);D[d]*=k;D[d+2]*=k;const p=this.p.array;p[i*3]+=D[d]*dt;p[i*3+1]+=D[d+1]*dt;p[i*3+2]+=D[d+2]*dt;this.c.array[i*4+3]=D[d+5]*Math.min(1,L/D[d+6]*1.4);this.s.array[i]+=D[d+4]*dt;}
    if(any||this.was){this.p.needsUpdate=this.c.needsUpdate=this.s.needsUpdate=true;}this.was=any;}
}
// Textura compartida con turbulencia a varias escalas y bordes transparentes.
let llama;
function llamaTex(){
  return llama??=canvasTex(128,128,g=>{
    const pix=g.createImageData(128,128),nube=new Float32Array(128*128);
    for(let n=4;n<=64;n*=2){
      const ruido=Float32Array.from({length:(n+1)**2},()=>rand(-1,1));
      for(let y=0;y<128;y++)for(let x=0;x<128;x++){
        const u=x*n/128,v=y*n/128,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j;
        const fila=k=>ruido[k]*(1-a)+ruido[k+1]*a,k=j*(n+1)+i;
        nube[y*128+x]+=(fila(k)*(1-b)+fila(k+n+1)*b)/Math.sqrt(n);
      }
    }
    for(let i=0;i<nube.length;i++){
      const d=Math.hypot(i%128-64,Math.floor(i/128)-64)/64;
      pix.data[i*4+3]=255*clamp((1-d+.52*nube[i])*1.15,0,1)*clamp((1-d)*4,0,1);
    }
    g.putImageData(pix,0,0);
  });
}
// fuego que se apaga y se vuelve humo: cada bocanada nace blanca, pasa a naranja y acaba gris
class Fuego extends Parts{
  constructor(n){super(n,false);this.m.dispose();this.m=new THREE.ShaderMaterial({uniforms:{t:{value:llamaTex()},h:{value:900}},vertexShader:'attribute float sz;attribute vec4 col;varying vec4 c;varying vec2 gi;uniform float h;void main(){c=col;float a=float(gl_VertexID)*2.4;gi=vec2(cos(a),sin(a));vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=sz<=0.?0.:clamp(sz*h/-p.z,1.,500.);}',
    // c.r: calor de 1 a 0 · c.g: tono del humo · c.a: opacidad
    fragmentShader:'uniform sampler2D t;varying vec4 c;varying vec2 gi;void main(){vec2 q=gl_PointCoord-.5;q=vec2(q.x*gi.x-q.y*gi.y,q.x*gi.y+q.y*gi.x)+.5;float m=texture2D(t,q).a,a=smoothstep(.04,.75,m)*c.a;if(a<.01)discard;float k=clamp(c.r*(.5+m*1.35),0.,1.);vec3 f=mix(vec3(.55,.06,.01),vec3(1.,.4,.06),smoothstep(.1,.45,k));f=mix(f,vec3(1.,.86,.5),smoothstep(.5,.95,k));vec3 s=vec3(c.g,c.g*.95,c.g*.9)*(.6+m*.6);gl_FragColor=vec4(mix(s,f,smoothstep(.02,.3,k)),a);}',transparent:true,depthWrite:false});this.o.material=this.m;}
  update(dt){super.update(dt);for(let i=0;i<this.n;i++)if(this.life[i]>0){const u=this.life[i]/this.d[i*8+6];this.c.array[i*4]=clamp((u-.5)*2,0,1);}}
}
const MANCHAS=10,QUEMA=9;let mt;const manchaTex=()=>mt||(mt=canvasTex(256,256,g=>{g.translate(128,128);const h=(x,y,r,o)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(14,11,9,${o})`);q.addColorStop(1,'rgba(14,11,9,0)');g.fillStyle=q;g.fillRect(-128,-128,256,256);};h(0,0,78,.6);for(let i=0;i<46;i++){const a=rand(6.28),d=rand(10,74);h(Math.cos(a)*d,Math.sin(a)*d,rand(10,26),rand(.1,.3));}for(let i=0;i<34;i++){const a=rand(6.28),l=rand(70,116);g.strokeStyle=`rgba(14,11,9,${rand(.08,.26)})`;g.lineWidth=rand(2,7);g.lineCap='round';g.beginPath();g.moveTo(Math.cos(a)*30,Math.sin(a)*30);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.stroke();}}));
let ot;const ondaTex=()=>ot||(ot=canvasTex(128,128,g=>{const q=g.createRadialGradient(64,64,30,64,64,63);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.75,'rgba(255,255,255,.8)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);}));
let pf;export const puff=()=>pf||(pf=canvasTex(64,64,g=>{for(let i=0;i<16;i++){const x=32+rand(-13,13),y=32+rand(-13,13),r=rand(9,18),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.28)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);}}));
// efectos de baja: que le pasa al rival cuando lo eliminas
export const EFECTOS={nada:{name:'Normal',price:0,note:'Cae al suelo',css:'#3a3f47'},ceniza:{name:'Ceniza',price:6000,note:'Se deshace en brasas',css:'linear-gradient(135deg,#1a1412,#ff6a1a)'},confeti:{name:'Fiesta',price:8000,note:'Revienta en confeti',css:'linear-gradient(90deg,#ff4a6a,#ffd24a,#4adf8a,#4aa8ff)'},rayo:{name:'Fulminado',price:10000,note:'Le cae un rayo encima',css:'linear-gradient(135deg,#0a1a3a,#7fd0ff)'},monedas:{name:'Lluvia de oro',price:15000,note:'Se convierte en monedas',css:'linear-gradient(135deg,#7c5310,#ffe08a)'},hielo:{name:'Hielo roto',price:20000,note:'Se congela y estalla',css:'linear-gradient(135deg,#dff6ff,#4aa8e0)'},vacio:{name:'Agujero negro',price:35000,note:'Se lo traga el vacío',css:'radial-gradient(circle,#000 30%,#8a3aff)'}};
export class FX{
  constructor(){
    this.root=new THREE.Group();this.spark=new Parts(700,true);this.smoke=new Parts(420,false);this.fuego=new Fuego(260);this.gore=new Gore();this.root.add(this.gore.gotas,this.smoke.o,this.fuego.o,this.spark.o);this.fuego.o.renderOrder=1;this.spark.o.renderOrder=2;
    const plano=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),suelo=(n,m)=>Array.from({length:n},()=>{const o=new THREE.Mesh(plano,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,...m}));o.visible=false;o.userData.keep=1;this.root.add(o);return{o,l:0};});
    this.man=suelo(MANCHAS,{map:manchaTex()});this.mi=0;this.ond=suelo(5,{map:ondaTex(),blending:THREE.AdditiveBlending,color:'#ff9a50'});this.oi=0;
    const inst=(g,m,n)=>{const o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.userData.keep=1;for(let i=0;i<n;i++)o.setMatrixAt(i,HID);this.root.add(o);return o;};
    const tg=new THREE.CylinderGeometry(1,1,1,5,1,true);tg.rotateX(Math.PI/2);this.tr=inst(tg,new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),90);this.tr.renderOrder=2;this.tr.setColorAt(0,C.set('#fff'));this.T=Array.from({length:90},()=>({l:0}));this.ti=0;
    this.dec=inst(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:canvasTex(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,28);q.addColorStop(0,'rgba(8,6,5,1)');q.addColorStop(.28,'rgba(18,15,13,.95)');q.addColorStop(.42,'rgba(60,52,46,.5)');q.addColorStop(1,'rgba(40,34,30,0)');g.fillStyle=q;g.fillRect(0,0,64,64);}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),180);this.di=0;
    this.shell=inst(new THREE.CylinderGeometry(.0065,.0065,.03,7),new THREE.MeshStandardMaterial({color:'#d9a24a',metalness:1,roughness:.3}),144);this.sh=Array.from({length:144},()=>({l:0}));this.si=0;
    // trozos que saltan y rebotan: monedas, y laminas de color para hielo y confeti
    this.mon=inst(new THREE.CylinderGeometry(.055,.055,.014,14),new THREE.MeshStandardMaterial({color:'#ffc23a',metalness:.9,roughness:.25,emissive:'#7a4a00',emissiveIntensity:.5}),70);this.cac=inst(new THREE.TetrahedronGeometry(1).scale(1,.35,.7),new THREE.MeshStandardMaterial({roughness:.3,metalness:.1}),240);this.cac.setColorAt(0,C.set('#fff'));this.CH=[[this.mon,Array.from({length:70},()=>({l:0})),0],[this.cac,Array.from({length:240},()=>({l:0})),0]];
    // Reservas independientes para que las astillas no desplacen al vidrio ni a los cascotes.
    const restos=(geo,mat,n)=>{
      const o=inst(geo,new THREE.MeshStandardMaterial(mat),n);
      o.setColorAt(0,C.set('#fff'));this.CH.push([o,Array.from({length:n},()=>({l:0})),0]);
    };
    restos(new THREE.BoxGeometry(2.6,.24,.46),{roughness:.95},128);
    restos(new THREE.DodecahedronGeometry(1).scale(1,.57,.84),{roughness:1},144);
    restos(new THREE.TetrahedronGeometry(1).scale(1,.09,1.3),{roughness:.13,metalness:.32,transparent:true,opacity:.76,depthWrite:false},96);
    this.light=new THREE.PointLight('#ffc070',0,11,1.6);this.root.add(this.light);this.li=0;
    this.fl=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flashTex(),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.visible=false;s.userData.keep=1;this.root.add(s);this.fl.push({s,l:0});}this.fi=0;
  }
  attach(sc){sc.add(this.root,this.gore.suelo);this.clear();}
  clear(){this.gore.clear();for(let i=0;i<180;i++)this.dec.setMatrixAt(i,HID);this.dec.instanceMatrix.needsUpdate=true;this.T.forEach(t=>t.l=0);for(const[,L]of this.CH)L.forEach(s=>{s.l=0;s.h=0;});for(const q of[this.spark,this.smoke,this.fuego]){q.life.fill(0);q.s.array.fill(0);q.was=true;}for(const q of[...this.man,...this.ond]){q.l=0;q.o.visible=false;}for(const f of this.fl){f.l=0;f.s.visible=false;}this.li=0;}
  height(h){this.spark.m.uniforms.h.value=h;this.smoke.m.uniforms.h.value=this.fuego.m.uniforms.h.value=h;}
  seg(a,b,w,col,life,travel){const t=this.T[this.ti=(this.ti+1)%90];t.a=(t.a||new THREE.Vector3()).copy(a);t.b=(t.b||new THREE.Vector3()).copy(b);t.w=w;t.l=t.m=life;t.tr=travel;this.tr.setColorAt(this.ti,C.set(col).multiplyScalar(2.6));this.tr.instanceColor.needsUpdate=true;}
  tracer(a,b,arc,over){if(over){let p=a.clone();const n=7;for(let i=1;i<=n;i++){const q=a.clone().lerp(b,i/n);if(i<n)q.add(A.set(rand(-.13,.13),rand(-.13,.13),rand(-.13,.13)));this.seg(p,q,.014,'#4f9dff',.13,0);p=q;}this.seg(a,b,.03,'#1f5cff',.1,0);}
    else if(arc)this.seg(a,b,.017,'#4a96ff',.1,.0);else this.seg(a,b,.009,'#ffd38a',.07,1);}
  bolt(a,b){let p=a.clone();for(let i=1;i<=6;i++){const q=a.clone().lerp(b,i/6);if(i<6)q.add(A.set(rand(-.3,.3),rand(-.3,.3),rand(-.3,.3)));this.seg(p,q,.016,'#6db0ff',.18,0);p=q;}}
  flash(p,arc,sz=1){const f=this.fl[this.fi=(this.fi+1)%8];f.l=.045;f.s.visible=true;f.s.position.copy(p);f.s.scale.setScalar(rand(.45,.7)*sz);f.s.material.rotation=rand(6.28);f.s.material.color.set(arc?'#5aa2ff':'#ffd08a');this.lamp(p,arc?'#4a92ff':'#ffbe70',sz>1?26:14);}
  lamp(p,c,i){this.light.position.copy(p);this.light.color.set(c);this.li=i;}
  hitWall(p,n,arc,snow){const r=snow?.95:.66;for(let i=0;i<5;i++)this.spark.add(p.x,p.y,p.z,n[0]*2.5+rand(-2,2),n[1]*2.5+rand(-1,2.4),n[2]*2.5+rand(-2,2),arc?.4:2,arc?1:1.1,arc?3:.4,1,.035,rand(.1,.3),9);
    for(let i=0;i<3;i++)this.smoke.add(p.x+n[0]*.06,p.y+n[1]*.06,p.z+n[2]*.06,n[0]*rand(.4,1.2)+rand(-.3,.3),n[1]*.8+rand(.1,.5),n[2]*rand(.4,1.2)+rand(-.3,.3),r,r*.94,r*.86,.5,.16,rand(.35,.7),0,.6);
    A.set(n[0],n[1],n[2]);Q.setFromUnitVectors(Z,A);B.copy(p).addScaledVector(A,.016);const s=rand(.1,.15);M4.compose(B,Q,S.set(s,s,s));this.dec.setMatrixAt(this.di=(this.di+1)%180,M4);this.dec.instanceMatrix.needsUpdate=true;}
  hitBody(p,d,arc){this.gore.golpe(p,d);if(arc)for(let i=0;i<7;i++)this.spark.add(p.x,p.y,p.z,-d.x*2+rand(-1.6,1.6),rand(-.4,2.2),-d.z*2+rand(-1.6,1.6),arc?.3:.9,arc?.9:.12,arc?2.6:.08,1,.05,rand(.15,.35),8);this.smoke.add(p.x,p.y,p.z,d.x*.7,.2,d.z*.7,arc?.2:.42,arc?.4:.05,arc?1:.04,.5,.2,.35,0,.5);}
  // man: {y,s} altura y tamano de la mancha quemada; sin suelo debajo no hay mancha
  boom(p,arc,man,radio=6.2){const escala=arc?1:clamp(radio/6.2,.45,1.55);const S=this.spark,F=this.fuego,x=p.x,y=p.y,z=p.z;this.lamp(p,arc?'#4a92ff':'#ff8a35',130*escala);
    const f=this.fl[this.fi=(this.fi+1)%8];f.l=.09;f.s.visible=true;f.s.position.set(x,y+.4,z);f.s.scale.setScalar(arc?4:5.5*escala);f.s.material.rotation=rand(6.28);f.s.material.color.set(arc?'#5aa2ff':'#ffb060');
    if(arc)for(let i=0;i<12;i++)S.add(x+rand(-.5,.5),y+rand(0,.8),z+rand(-.5,.5),rand(-2,2),rand(.5,2.5),rand(-2,2),.2,.5,1.2,.6,rand(1,1.8),rand(.16,.34),0,4);
    else{
      // Núcleo breve y lóbulos de fuego que se enfrían al subir.
      for(let i=0;i<6;i++){
        const a=i*1.047+rand(-.32,.32),dx=Math.cos(a),dz=Math.sin(a),v=rand(2,7)*escala;
        for(let j=0;j<3;j++){
          const k=(j+1)/3;
          F.add(x+dx*k*.42,y+.2,z+dz*k*.42,dx*v*k,rand(1.6,4.2)*escala,dz*v*k,
            1,rand(.09,.2),0,.94,rand(1,1.9)*escala,rand(.58,1.05),0,1.25*escala);
        }
        // El polvo se levanta a ras del terreno, nunca en el aire.
        if(man)for(const k of [.6,1])this.smoke.add(x+dx*.42,man.y+.13,z+dz*.42,
          dx*11*k*escala,rand(.2,.8),dz*11*k*escala,.42,.36,.29,.47,.52*escala,rand(.85,1.55),0,1.8*escala);
      }
      for(let i=0;i<6;i++)this.smoke.add(x+rand(-.35,.35),y+.45,z+rand(-.35,.35),
        rand(-1,1),rand(1.3,2.4)*escala,rand(-1,1),.115,.11,.105,.52,.45,rand(2.2,3.8),0,1.3*escala);
    }
    // chispas que caen y humo que sube despacio
    for(let i=0;i<40;i++){const a=rand(6.28),e=rand(0,1.4),s=rand(5,15)*escala;S.add(x,y+.2,z,Math.cos(a)*Math.cos(e)*s,Math.sin(e)*s,Math.sin(a)*Math.cos(e)*s,arc?.4:1.5,arc?.9:.62,arc?1.8:.16,1,rand(.04,.1),rand(.35,1),9);}
    for(let i=0;i<9;i++)this.smoke.add(x+rand(-.6,.6),y+rand(.3,1.2),z+rand(-.6,.6),rand(-1.6,1.6),rand(.8,2.2),rand(-1.6,1.6),.13,.12,.12,.42,rand(1,1.6),rand(1.1,2),0,1.2);
    if(!man)return;for(let i=0;i<12;i++){const a=rand(6.28),s=rand(2,6);this.trozo(3,[x,man.y+.1,z],[Math.cos(a)*s,rand(3,7.5),Math.sin(a)*s],rand(.04,.11),rand(.9,1.6),i%3?'#4a4440':'#241f1c',man.y);}
    const q=this.man[this.mi=(this.mi+1)%MANCHAS],w=this.ond[this.oi=(this.oi+1)%5];q.l=QUEMA;q.o.visible=true;q.o.position.set(x,man.y+.018+this.mi*.0012,z);q.o.rotation.y=rand(6.28);q.o.scale.setScalar(man.s*rand(.95,1.1));w.escala=escala;w.l=.32;w.o.visible=true;w.o.position.set(x,man.y+.05,z);w.o.material.color.set(arc?'#5aa2ff':'#ff9a50');}
  eject(p,r,v){const s=this.sh[this.si=(this.si+1)%this.sh.length];s.p=p.clone();s.v=new THREE.Vector3(r.x*rand(1.6,2.6)+v.x*.7,rand(1.6,2.8),r.z*rand(1.6,2.6)+v.z*.7);s.l=32;s.y=p.y-1.45;s.r=rand(6);s.w=rand(12,26);}
  trozo(q,p,v,sz,l,col,y){const c=this.CH[q],i=c[2]=(c[2]+1)%c[1].length,s=c[1][i];Object.assign(s,{x:p[0],y:p[1],z:p[2],vx:v[0],vy:v[1],vz:v[2],sz,l,m:l,s0:y,r:rand(6),w:rand(6,20),h:0});s.e=(s.e||new THREE.Vector3()).set(rand(-1,1),rand(-1,1),rand(-1,1)).normalize();if(col){c[0].setColorAt(i,C.set(col));c[0].instanceColor.needsUpdate=true;}}
  // devuelve true si el cuerpo desaparece
  baja(k,p,K=1){if(!k||k==='nada')return false;const x=p.x,y=p.y,z=p.z,S=this.spark,H=this.smoke,o=()=>[x+rand(-.25,.25)*K,y+rand(.2,1.7)*K,z+rand(-.25,.25)*K];
    if(k==='ceniza'){for(let i=0;i<26;i++){const a=o();H.add(...a,rand(-.5,.5),rand(.3,1.5),rand(-.5,.5),.09,.08,.08,.75,rand(.12,.35),rand(.8,1.7),0,.25);S.add(...a,rand(-.7,.7),rand(.5,2.4),rand(-.7,.7),3,.9,.15,1,rand(.06,.13),rand(.6,1.6));}}
    if(k==='confeti'){const L=['#ff4a6a','#ffd24a','#4adf8a','#4aa8ff','#c06aff','#ffffff'];for(let i=0;i<60;i++)this.trozo(1,o(),[rand(-3,3),rand(2,6),rand(-3,3)],rand(.06,.11),rand(1.2,2),L[i%6],y);this.lamp(A.set(x,y+1,z),'#ffd0ff',25);}
    if(k==='rayo'){const t=new THREE.Vector3(x,y+.2,z);for(let i=0;i<3;i++)this.bolt(new THREE.Vector3(x+rand(-1,1),y+11,z+rand(-1,1)),t);for(let i=0;i<30;i++){S.add(...o(),rand(-4,4),rand(0,5),rand(-4,4),.5,1.3,3,1,rand(.03,.08),rand(.2,.6),8);if(i<9)H.add(...o(),rand(-.4,.4),rand(.4,1),rand(-.4,.4),.12,.13,.16,.6,.4,rand(.6,1.1),0,.6);}this.lamp(t.setY(y+1.5),'#7fd0ff',90);}
    if(k==='monedas'){for(let i=0;i<24;i++)this.trozo(0,o(),[rand(-2.6,2.6),rand(2,5.5),rand(-2.6,2.6)],1,rand(1.6,2.6),null,y);for(let i=0;i<14;i++)S.add(...o(),rand(-2,2),rand(1,4),rand(-2,2),2.6,1.7,.4,1,.05,rand(.3,.7),6);this.lamp(A.set(x,y+1,z),'#ffcf5a',35);}
    if(k==='hielo'){for(let i=0;i<30;i++)this.trozo(1,o(),[rand(-3.2,3.2),rand(.5,4.2),rand(-3.2,3.2)],rand(.05,.14)*K,rand(1.1,2),i%3?'#a8e2ff':'#ffffff',y);for(let i=0;i<12;i++)H.add(...o(),rand(-1,1),rand(.1,.6),rand(-1,1),.8,.93,1,.5,.4,rand(.6,1.2),0,.9);this.lamp(A.set(x,y+1,z),'#9fe0ff',35);}
    if(k==='vacio'){const cy=y+1.05*K;for(let i=0;i<44;i++){const a=rand(6.28),b=rand(-1,1),r=rand(.9,2),dx=Math.cos(a)*r,dz=Math.sin(a)*r,dy=b*r*.7,t=rand(.3,.6);S.add(x+dx,cy+dy,z+dz,(-dx-dz*.7)*1.6/t,-dy*1.6/t,(-dz+dx*.7)*1.6/t,1.3,.3,2.8,1,rand(.05,.1),t);}for(let i=0;i<5;i++)H.add(x,cy,z,0,0,0,0,0,.02,1,1.3*K,.55,0,-2*K);S.add(x,cy,z,0,0,0,1.2,.3,2.6,1,2.6*K,.6,0,-3.6*K);this.lamp(A.set(x,cy,z),'#8a3aff',50);}
    return true;}
  llama(p,d,v,k=1){for(let i=0;i<7;i++){const s=rand(11,16)*k,f=rand(0,1.1);this.spark.add(p.x+d.x*f,p.y+d.y*f,p.z+d.z*f,d.x*s+rand(-1,1)+v.x*.5,d.y*s+rand(-.6,1.2),d.z*s+rand(-1,1)+v.z*.5,2.4,rand(.4,.85),.08,.55,rand(.1,.2),rand(.4,.65),0,2.2);}if(Math.random()<.25)this.smoke.add(p.x+d.x*5,p.y+d.y*5,p.z+d.z*5,d.x*3,rand(.6,1.4),d.z*3,.1,.09,.09,.3,.4,.7,0,1);}
  update(dt){this.gore.update(dt);for(const[o,L]of this.CH){let n=0;L.forEach((s,i)=>{if(s.l<=0){if(!s.h){o.setMatrixAt(i,HID);s.h=1;n=1;}return;}n=1;s.l-=dt;s.vy-=12*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.y<s.s0+.02){s.y=s.s0+.02;s.vy*=-.38;s.vx*=.6;s.vz*=.6;s.w*=.55;}s.r+=s.w*dt;const k=s.sz*clamp(s.l/.35,0,1);M4.compose(B.set(s.x,s.y,s.z),Q.setFromAxisAngle(s.e,s.r),A.set(k,k,k));o.setMatrixAt(i,M4);});if(n)o.instanceMatrix.needsUpdate=true;}
    this.spark.update(dt);this.smoke.update(dt);this.fuego.update(dt);
    for(const q of this.man)if(q.l>0){q.l-=dt;q.o.visible=q.l>0;q.o.material.opacity=clamp(q.l/3,0,1)*.85;}
    for(const q of this.ond)if(q.l>0){q.l-=dt;const u=1-clamp(q.l/.32,0,1);q.o.visible=q.l>0;q.o.scale.setScalar((1+Math.sqrt(u)*8)*q.escala);q.o.material.opacity=(1-u)*.31;}
    this.T.forEach((t,i)=>{if(t.l<=0){if(!t.h){this.tr.setMatrixAt(i,HID);t.h=1;}return;}t.h=0;t.l-=dt;const k=clamp(t.l/t.m,0,1);A.copy(t.a);B.copy(t.b);if(t.tr){const L=A.distanceTo(B),h=(1-k)*L;B.sub(A).normalize();A.addScaledVector(B,h);B.multiplyScalar(Math.min(7,L-h)).add(A);}const l=A.distanceTo(B);if(l<.01){this.tr.setMatrixAt(i,HID);return;}S.copy(B).sub(A).normalize();Q.setFromUnitVectors(Z,S);A.add(B).multiplyScalar(.5);M4.compose(A,Q,S.set(t.w*(t.tr?1:k),t.w*(t.tr?1:k),l));this.tr.setMatrixAt(i,M4);});this.tr.instanceMatrix.needsUpdate=true;
    this.sh.forEach((s,i)=>{if(s.l<=0){if(!s.h){this.shell.setMatrixAt(i,HID);s.h=1;this.shell.instanceMatrix.needsUpdate=true;}return;}s.h=0;s.l-=dt;s.v.y-=12*dt;s.p.addScaledVector(s.v,dt);if(s.p.y<s.y){s.p.y=s.y;s.v.y*=-.35;s.v.x*=.5;s.v.z*=.5;s.w*=.5;}s.r+=s.w*dt;Q.setFromAxisAngle(A.set(.6,.3,.74).normalize(),s.r);M4.compose(s.p,Q,S.set(1,1,1));this.shell.setMatrixAt(i,M4);this.shell.instanceMatrix.needsUpdate=true;});
    this.li=Math.max(0,this.li-dt*(this.li>40?300:190));this.light.intensity=this.li;for(const f of this.fl)if(f.l>0){f.l-=dt;if(f.l<=0)f.s.visible=false;}}
}
let ff;export function flashTex(){return ff||(ff=canvasTex(256,256,g=>{g.translate(128,128);g.globalCompositeOperation='lighter';
  // lenguas de fuego irregulares alrededor de un nucleo blanco: tres largas, varias cortas y chispas
  const len=(a,l,w,o)=>{g.save();g.rotate(a);for(let k=0;k<9;k++){const t=k/9,x=l*t+rand(-3,3),r=w*Math.pow(1-t,.7)*rand(.75,1.2)+2,q=g.createRadialGradient(x,rand(-3,3),0,x,0,r);q.addColorStop(0,`rgba(255,255,255,${o*(1-t*.65)})`);q.addColorStop(.5,`rgba(255,255,255,${o*.32*(1-t*.5)})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,-r-3,r*2,r*2+6);}g.restore();};
  for(let i=0;i<5;i++)len(i*1.2566+rand(-.2,.2),rand(74,112),rand(15,22),.36);for(let i=0;i<9;i++)len(rand(6.28),rand(34,70),rand(10,17),.26);
  let q=g.createRadialGradient(0,0,0,0,0,54);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.35,'rgba(255,255,255,.75)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-60,-60,120,120);q=g.createRadialGradient(0,0,0,0,0,126);q.addColorStop(0,'rgba(255,255,255,.22)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-128,-128,256,256);
  g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<26;i++){const a=rand(6.28),d=rand(46,116);g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,rand(.6,1.7),0,7);g.fill();}}));}
// polvo, nieve o chispas flotando alrededor de la camara (animado en la grafica)
export function weather(kind,col){const n=kind==='nieve'?1300:260,p=new Float32Array(n*3);for(let i=0;i<p.length;i++)p[i]=Math.random()*30;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const fall=kind==='nieve'?-1.7:kind==='chispa'?.55:.06,sz=kind==='nieve'?.045:kind==='chispa'?.035:.02;
  const o=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{t:{value:glowTex()},T:{value:0},cam:{value:new THREE.Vector3()},h:{value:900},c:{value:new THREE.Color(col)}},vertexShader:`uniform float T,h;uniform vec3 cam;varying float a;void main(){vec3 p=position;p.y+=T*${fall.toFixed(2)};p.x+=sin(T*.5+position.y)*.7+T*.35;p.z+=cos(T*.4+position.x)*.7;p=mod(p-cam,30.)-15.;a=smoothstep(15.,9.,length(p))*smoothstep(.4,1.5,length(p));vec4 q=viewMatrix*vec4(p+cam,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(${sz}*h/-q.z,1.,14.);}`,fragmentShader:`uniform sampler2D t;uniform vec3 c;varying float a;void main(){gl_FragColor=vec4(c,texture2D(t,gl_PointCoord).a*a*${kind==='polvo'?'.35':'.85'});}`,transparent:true,depthWrite:false,blending:kind==='nieve'?THREE.NormalBlending:THREE.AdditiveBlending}));o.frustumCulled=false;return o;}
