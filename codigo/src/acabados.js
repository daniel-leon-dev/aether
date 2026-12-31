// Acabados realistas para armas, manos y personajes: texturas con relieve hechas por codigo, aristas gastadas, sombras de contacto y normales suavizadas.
import {THREE,clamp,rng} from './util.js';
const cache={};
// ---------- RUIDO REPETIBLE ----------
function ruido(n,base,oct,semilla){const O=new Float32Array(n*n);let amp=1,tot=0;for(let o=0,f=base;o<oct&&f<=n;o++,f*=2,amp*=.55){const r=rng(semilla+o*31),G=new Float32Array(f*f);for(let i=0;i<G.length;i++)G[i]=r();const s=f/n;
  for(let y=0;y<n;y++){const v=y*s,y0=v|0,b=v-y0,q=b*b*(3-2*b),y1=(y0+1)%f;for(let x=0;x<n;x++){const u=x*s,x0=u|0,a=u-x0,p=a*a*(3-2*a),x1=(x0+1)%f,A=G[y0*f+x0],B=G[y0*f+x1],C=G[y1*f+x0],D=G[y1*f+x1];O[y*n+x]+=amp*(A+(B-A)*p+(C-A)*q+(A-B-C+D)*p*q);}}tot+=amp;}
  for(let i=0;i<O.length;i++)O[i]/=tot;return O;}
const lienzo=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n);f(d.data);g.putImageData(d,0,0);return c;};
const tex=(c,rep,srgb)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
// Cada receta da, por punto: h relieve, r aspereza (1 = la del material) y, si quiere, un color
const REC={
  // acero fosfatado o pavonado: grano fino, marcas de fresa a lo largo, roces y huellas
  acero:{n:512,rep:4,ns:.16,f(n){const a=ruido(n,128,2,3),b=ruido(n,6,5,9),R=new Float32Array(n*n),r=rng(4);for(let i=0;i<130;i++){let x=r()*n,y=r()*n;const an=(r()-.5)*(r()<.7?.5:3),l=10+r()*80,p=.2+r()*.8;for(let k=0;k<l;k++){R[((y|0)&n-1)*n+((x|0)&n-1)]=p*Math.sin(k/l*Math.PI);x+=Math.cos(an);y+=Math.sin(an);}}const L=new Float32Array(n);for(let i=0;i<n;i++)L[i]=r();
    return(x,y,i)=>({h:a[i]*.5+L[y]*.18-R[i]*.35,r:.72+b[i]*.5-R[i]*.3+a[i]*.08,w:b[i],raya:R[i]});}},
  // polimero inyectado: piel rugosa de granitos
  polimero:{n:256,rep:9,ns:.3,f(n){const a=ruido(n,64,2,21),b=ruido(n,5,4,8);return(x,y,i)=>({h:Math.pow(a[i],1.5)*1.6,r:.82+b[i]*.32,w:b[i]});}},
  // pintura ceramica mate (cerakote) y anodizado
  ceramica:{n:512,rep:3,ns:.1,f(n){const a=ruido(n,128,2,33),b=ruido(n,5,5,12),R=new Float32Array(n*n),r=rng(14);for(let i=0;i<60;i++){let x=r()*n,y=r()*n;const an=(r()-.5)*2,l=8+r()*40;for(let k=0;k<l;k++){R[((y|0)&n-1)*n+((x|0)&n-1)]=.8;x+=Math.cos(an);y+=Math.sin(an);}}return(x,y,i)=>({h:a[i]*.55-R[i]*.3,r:.74+b[i]*.45-R[i]*.25,w:b[i],raya:R[i]});}},
  // metal cepillado
  cepillado:{n:512,rep:2.4,ns:.045,f(n){const b=ruido(n,6,5,41),r=rng(6),L=new Float32Array(n*n);for(let y=0;y<n;y++){let v=r();for(let x=0;x<n;x++){if(r()<.03)v=r();L[y*n+x]=v;}}return(x,y,i)=>({h:L[i]*.5,r:.7+L[i]*.1+b[i]*.4,w:b[i]});}},
  // nogal aceitado: vetas a lo largo, poros y anillos
  madera:{n:512,rep:1,ns:.22,f(n){const a=ruido(n,4,4,51),b=ruido(n,128,2,52),r=rng(5),P=new Float32Array(n*n);for(let i=0;i<1500;i++){const y=r()*n|0,x=r()*n|0,l=6+r()*34;for(let k=0;k<l;k++)P[y*n+((x+k)&n-1)]=Math.sin(k/l*Math.PI);}
    const mix=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t);return(x,y,i)=>{const X=x<n/2?x:n-1-x,s=a[y*n+(X>>1)],v=Math.sin((y/n*9+s*3.2+a[i]*1.1)*Math.PI*2)*.5+.5,f=b[y*n+(X>>3)];let c=mix([92,48,24],[168,98,52],v*.62+f*.38);c=mix(c,[48,24,13],P[i]*.6);return{h:.6-P[i]*.55+f*.12,r:.8+P[i]*.5+a[i]*.25,w:a[i],c};};}},
  // cuero y goma de guantes
  cuero:{n:256,rep:6,ns:.32,f(n){const c=[],r=rng(71);for(let i=0;i<420;i++)c.push([r()*n,r()*n]);const G=Array.from({length:256},()=>[]);c.forEach(p=>G[(p[1]>>4)*16+(p[0]>>4)].push(p));const b=ruido(n,6,4,72);return(x,y,i)=>{let d=99,e=99;for(let j=-1;j<2;j++)for(let k=-1;k<2;k++)for(const p of G[(((y>>4)+j)&15)*16+(((x>>4)+k)&15)]){let u=Math.abs(p[0]-x),v=Math.abs(p[1]-y);u=Math.min(u,n-u);v=Math.min(v,n-v);const q=Math.hypot(u,v);if(q<d){e=d;d=q;}else if(q<e)e=q;}const g=clamp((e-d)/3.2,0,1);return{h:g*.9,r:.95-g*.18+b[i]*.2,w:b[i]};};}},
  // tela antidesgarro: trama fina con cuadricula y arrugas suaves
  tela:{n:512,rep:1,ns:.9,f(n){const a=ruido(n,5,3,81),b=ruido(n,16,4,82),c=ruido(n,256,1,83);return(x,y,i)=>{const t=(x&2?1:0)^(y&2?1:0),rs=(x%22<2||y%22<2)?1:0,ar=Math.abs(a[i]-.5)*2,v=208+c[i]*36-24*t*.6-rs*10+(b[i]-.5)*44;return{h:t*.13+rs*.16+ar*1.9+b[i]*.75,r:1,w:b[i],c:[v,v,v]};};}},
  // la misma tela con manchas de camuflaje: cuatro tonos que tiñe el color de cada bando
  camo:{n:512,rep:1,ns:.9,f(n){const a=ruido(n,5,3,81),b=ruido(n,16,4,82),c=ruido(n,256,1,83),e=ruido(n,7,4,101),g=ruido(n,9,4,102),h=ruido(n,14,3,103),T=[[192,188,174],[164,161,147],[134,128,115],[103,97,88]];return(x,y,i)=>{const t=(x&2?1:0)^(y&2?1:0),rs=(x%22<2||y%22<2)?1:0,ar=Math.abs(a[i]-.5)*2,k=h[i]>.64?3:e[i]>.55?1:g[i]>.55?2:0,l=.94+c[i]*.12-t*.05-rs*.04+(b[i]-.5)*.18;return{h:t*.13+rs*.16+ar*1.9+b[i]*.75,r:1,w:b[i],c:T[k].map(q=>q*l)};};}},
  // cordura y cinchas de nailon: trama gruesa
  nailon:{n:256,rep:4,ns:.8,f(n){const b=ruido(n,6,4,92),c=ruido(n,128,1,93);return(x,y,i)=>{const u=x&7,v=y&7,o=((x>>3)+(y>>3))&1,q=o?Math.sin((u+.5)/8*Math.PI):Math.sin((v+.5)/8*Math.PI),l=176+q*62+(b[i]-.5)*50+c[i]*12;return{h:q*.8,r:.95+b[i]*.1,w:b[i],c:[l,l,l]};};}},
  piel:{n:256,rep:5,ns:.3,f(n){const a=ruido(n,64,2,95),b=ruido(n,6,4,96);return(x,y,i)=>({h:a[i]*.8,r:.8+b[i]*.35,w:b[i]});}},
};
export function acabado(k){if(cache[k])return cache[k];const q=REC[k],n=q.n,f=q.f(n),H=new Float32Array(n*n),O=new Uint8ClampedArray(n*n*4),K=new Uint8ClampedArray(n*n*4);let col=false;
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const p=f(x,y,i);H[i]=p.h;O[i*4]=clamp(p.w,0,1)*255;O[i*4+1]=clamp(p.r*.8,0,1)*255;O[i*4+2]=(p.raya??0)*255;O[i*4+3]=255;if(p.c){col=true;K[i*4]=p.c[0];K[i*4+1]=p.c[1];K[i*4+2]=p.c[2];K[i*4+3]=255;}}
  const cn=lienzo(n,d=>{for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){const dx=(H[y*n+((x+1)&n-1)]-H[y*n+((x-1)&n-1)])*3,dy=(H[((y+1)&n-1)*n+x]-H[((y-1)&n-1)*n+x])*3,l=1/Math.sqrt(dx*dx+dy*dy+1);d[i*4]=(-dx*l*.5+.5)*255;d[i*4+1]=(dy*l*.5+.5)*255;d[i*4+2]=(l*.5+.5)*255;d[i*4+3]=255;}});
  return cache[k]={normal:tex(cn,q.rep),orm:tex(lienzo(n,d=>d.set(O)),q.rep),map:col?tex(lienzo(n,d=>d.set(K)),q.rep,true):null,ns:q.ns};}
// Pone relieve, brillo desigual, sombra de contacto y desgaste a un material. gasta: color del metal que asoma en las aristas
// El atributo dt lleva [arista 0-1, tapado 0-1]; si una pieza no lo tiene, vale 0 y no pasa nada
export function acabar(m,k,o={}){const A=acabado(k);m.normalMap=A.normal;m.normalScale.setScalar(A.ns*(o.rel??1));m.roughnessMap=A.orm;m.roughness=Math.min(1,m.roughness*1.25);if(A.map&&o.color!==false)m.map=A.map;
  const antes=m.onBeforeCompile,llave=m.customProgramCacheKey?.call(m)||'',g=o.gasta?new THREE.Color(o.gasta):null,G={value:g||new THREE.Color()},F={value:o.fuerza??1};
  m.onBeforeCompile=(s,r)=>{antes.call(m,s,r);s.uniforms.uGas=G;s.uniforms.uGf=F;
    s.vertexShader='attribute vec2 dt;varying vec2 vDt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDt=dt;');
    s.fragmentShader='varying vec2 vDt;uniform vec3 uGas;uniform float uGf;float gasto,hueco,dedo;\n'+s.fragmentShader
      .replace('#include <roughnessmap_fragment>',`float manch=texture2D(roughnessMap,vRoughnessMapUv*.19).r;gasto=0.;dedo=0.;
      // polvo en los huecos, pliegues y juntas (armas, ropa y equipo)
      hueco=smoothstep(.18,.7,vDt.y)*(.35+manch*1.1)*uGf;${g?`{float n=texture2D(roughnessMap,vRoughnessMapUv*.55).r;float raya=texture2D(roughnessMap,vRoughnessMapUv).b;
      float canto=smoothstep(.32,.74,vDt.x*(.22+n)+(manch-.5)*.46);
      gasto=clamp((canto*.58+raya*.48)*(1.-vDt.y)*uGf,0.,1.);
      // polvo y grasa seca que se quedan en los huecos y junto a las piezas, y alguna mancha de dedos
      dedo=smoothstep(.62,.8,texture2D(roughnessMap,vRoughnessMapUv*.31+.37).r)*(1.-vDt.y);}
      diffuseColor.rgb=mix(diffuseColor.rgb*(.9+manch*.2),uGas,gasto);`:''}diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.18,.15),clamp(hueco,0.,1.)*${g?'.32':'.22'});\n#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(.78+manch*.44),.06,1.);${g?'roughnessFactor=mix(roughnessFactor,.25,gasto);roughnessFactor=mix(roughnessFactor,roughnessFactor*.55,dedo*.7);':''}roughnessFactor=mix(roughnessFactor,.95,clamp(hueco,0.,1.)*.6);`)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,1.,gasto);')
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\n{float t=1.-vDt.y;reflectedLight.indirectDiffuse*=t;reflectedLight.indirectSpecular*=t*t;reflectedLight.directDiffuse*=.45+.55*t;reflectedLight.directSpecular*=.3+.7*t;}');};
  m.customProgramCacheKey=()=>llave+'|ac'+(g?1:0);return m;}
// ---------- GEOMETRIA ----------
// redondea las esquinas de un perfil: r es el radio maximo; nunca se come mas de un tercio del lado
export function redondea(P,r,n=2){const L=P.length,o=[];for(let i=0;i<L;i++){const a=P[(i+L-1)%L],b=P[i],c=P[(i+1)%L],ux=a[0]-b[0],uy=a[1]-b[1],vx=c[0]-b[0],vy=c[1]-b[1],lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);if(lu<1e-6||lv<1e-6){continue;}
    const cs=(ux*vx+uy*vy)/(lu*lv);if(cs<-.985){o.push(b);continue;}const k=Math.min(r,lu*.34,lv*.34);if(k<.0004){o.push(b);continue;}const p=[b[0]+ux/lu*k,b[1]+uy/lu*k],q=[b[0]+vx/lv*k,b[1]+vy/lv*k];o.push(p);for(let j=1;j<n;j++){const t=j/n,s=1-t;o.push([s*s*p[0]+2*s*t*b[0]+t*t*q[0],s*s*p[1]+2*s*t*b[1]+t*t*q[1]]);}o.push(q);}return o;}
// curva suave que pasa por todos los puntos (perfil cerrado)
export function curva(P,n=4){const L=P.length,o=[];for(let i=0;i<L;i++){const a=P[(i+L-1)%L],b=P[i],c=P[(i+1)%L],d=P[(i+2)%L];for(let j=0;j<n;j++){const t=j/n,q=k=>b[k]+.5*t*(c[k]-a[k]+t*(2*a[k]-5*b[k]+4*c[k]-d[k]+t*(3*(b[k]-c[k])+d[k]-a[k])));o.push([q(0),q(1)]);}}return o;}
// normales ponderadas por superficie: las caras grandes quedan planas y los biseles hacen de transicion, como en los modelos de los juegos de ahora
// ancho: las tiras mas estrechas que eso se marcan como arista (para el desgaste)
// marca las aristas: en piezas extruidas, los biseles (caras ni de canto ni de lado); en las torneadas, las tiras estrechas
export function arista(g,modo,ancho){const P=g.attributes.position.array,n=P.length/9,D=new Float32Array(n*6);for(let t=0;t<n;t++){const i=t*9,ax=P[i+3]-P[i],ay=P[i+4]-P[i+1],az=P[i+5]-P[i+2],bx=P[i+6]-P[i],by=P[i+7]-P[i+1],bz=P[i+8]-P[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,A=Math.hypot(x,y,z);if(!A)continue;let w=0;if(modo===1){const q=Math.abs(x)/A;w=q>.05&&q<.97?1:0;}else{const e=Math.max(ax*ax+ay*ay+az*az,bx*bx+by*by+bz*bz,(ax-bx)**2+(ay-by)**2+(az-bz)**2),q=Math.abs(z)/A;w=q>.1&&q<.97&&A/Math.sqrt(e)<ancho?1:0;}if(w)D[t*6]=D[t*6+2]=D[t*6+4]=1;}g.setAttribute('dt',new THREE.BufferAttribute(D,2));return g;}
export function pule(g,cos=.6){const P=g.attributes.position.array,n=P.length/9,F=new Float32Array(n*3),N=new Float32Array(P.length),M=new Map(),K=new Int32Array(n*3);let id=0;
  for(let t=0;t<n;t++){const i=t*9,ax=P[i+3]-P[i],ay=P[i+4]-P[i+1],az=P[i+5]-P[i+2],bx=P[i+6]-P[i],by=P[i+7]-P[i+1],bz=P[i+8]-P[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;F[t*3]=x;F[t*3+1]=y;F[t*3+2]=z;
    for(let c=0;c<3;c++){const j=i+c*3,k=Math.round(P[j]*2e4)*73856093^Math.round(P[j+1]*2e4)*19349663^Math.round(P[j+2]*2e4)*83492791;let l=M.get(k);if(!l)M.set(k,l=[]);l.push(t);K[t*3+c]=k;}}
  for(let t=0;t<n;t++){const x=F[t*3],y=F[t*3+1],z=F[t*3+2],l=Math.hypot(x,y,z)||1e-20;for(let c=0;c<3;c++){let a=0,b=0,d=0;for(const q of M.get(K[t*3+c])){const u=F[q*3],v=F[q*3+1],w=F[q*3+2],m=Math.hypot(u,v,w)||1e-20;if((u*x+v*y+w*z)/(m*l)>cos){a+=u;b+=v;d+=w;}}const m=Math.hypot(a,b,d)||1,j=(t*3+c)*3;N[j]=a/m;N[j+1]=b/m;N[j+2]=d/m;}}
  g.setAttribute('normal',new THREE.BufferAttribute(N,3));return g;}
// parte los triangulos largos para que la sombra de contacto tenga donde apoyarse. Corta por longitud de arista, asi que no deja grietas
export function parte(g,L){const A=g.attributes,ks=Object.keys(A),out=Object.fromEntries(ks.map(k=>[k,[]])),L2=L*L;const st=[];const n=A.position.count/3;const lee=(k,i)=>{const s=A[k].itemSize,a=A[k].array,r=[];for(let j=0;j<s;j++)r.push(a[i*s+j]);return r;},med=(p,q)=>{const r={};for(const k of ks)r[k]=p[k].map((v,j)=>(v+q[k][j])/2);return r;};
  const d2=(p,q)=>{const a=p.position,b=q.position;return(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;};
  for(let t=0;t<n;t++){st.push([0,1,2].map(c=>{const v={};for(const k of ks)v[k]=lee(k,t*3+c);return v;}).concat(0));while(st.length){const[a,b,c,z]=st.pop(),x=d2(a,b),y=d2(b,c),w=d2(c,a),m=Math.max(x,y,w);if(m<=L2||z>9){for(const v of[a,b,c])for(const k of ks)out[k].push(...v[k]);continue;}
      if(m===x){const q=med(a,b);st.push([a,q,c,z+1],[q,b,c,z+1]);}else if(m===y){const q=med(b,c);st.push([a,b,q,z+1],[a,q,c,z+1]);}else{const q=med(c,a);st.push([a,b,q,z+1],[q,b,c,z+1]);}}}
  const r=new THREE.BufferGeometry();for(const k of ks)r.setAttribute(k,new THREE.BufferAttribute(new Float32Array(out[k]),A[k].itemSize));return r;}
// sombra de contacto: mete todas las piezas en una rejilla y mira cuanta materia tiene cada punto por delante
const DIR=(()=>{const o=[],n=16;for(let i=0;i<n;i++){const y=1-(i+.5)/n*2,r=Math.sqrt(1-y*y),a=i*2.39996;o.push([Math.cos(a)*r,y,Math.sin(a)*r]);}return o;})();
export function ocluye(L,c=.006,k=1,pasos=[1.6,3,5]){if(!L.length)return;const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(const g of L){const P=g.attributes.position.array;for(let i=0;i<P.length;i+=3)for(let j=0;j<3;j++){if(P[i+j]<b[j])b[j]=P[i+j];if(P[i+j]>b[j+3])b[j+3]=P[i+j];}}
  const X=Math.ceil((b[3]-b[0])/c)+3,Y=Math.ceil((b[4]-b[1])/c)+3,Z=Math.ceil((b[5]-b[2])/c)+3,V=new Uint8Array(X*Y*Z),ix=(x,y,z)=>{const i=(x-b[0])/c+1|0,j=(y-b[1])/c+1|0,l=(z-b[2])/c+1|0;return i<0||j<0||l<0||i>=X||j>=Y||l>=Z?-1:(l*Y+j)*X+i;};
  for(const g of L){const P=g.attributes.position.array;for(let i=0;i<P.length;i+=9){const e=Math.max(Math.hypot(P[i+3]-P[i],P[i+4]-P[i+1],P[i+5]-P[i+2]),Math.hypot(P[i+6]-P[i],P[i+7]-P[i+1],P[i+8]-P[i+2]),Math.hypot(P[i+6]-P[i+3],P[i+7]-P[i+4],P[i+8]-P[i+5])),n=Math.min(12,Math.ceil(e/c));for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){const s=n?u/n:0,t=n?v/n:0,w=1-s-t,q=ix(P[i]*w+P[i+3]*s+P[i+6]*t,P[i+1]*w+P[i+4]*s+P[i+7]*t,P[i+2]*w+P[i+5]*s+P[i+8]*t);if(q>=0)V[q]=1;}}}
  for(const g of L){const P=g.attributes.position.array,N=g.attributes.normal.array,D=g.attributes.dt.array;for(let i=0,v=0;i<P.length;i+=3,v+=2){const nx=N[i],ny=N[i+1],nz=N[i+2],x=P[i]+nx*c*1.1,y=P[i+1]+ny*c*1.1,z=P[i+2]+nz*c*1.1;let s=0,t=0;for(const d of DIR){const q=d[0]*nx+d[1]*ny+d[2]*nz;if(q<.2)continue;t+=q;for(const h of pasos){const e=ix(x+d[0]*c*h,y+d[1]*c*h,z+d[2]*c*h);if(e>=0&&V[e]){s+=q*(1-h*.09);break;}}}D[v+1]=clamp(s/(t||1)*k,0,.94);}}}
// textura proyectada segun hacia donde mira cada cara; s = repeticiones por metro. Tambien rellena dt si falta
export function proyecta(g,s=3.2){if(g.index)g=g.toNonIndexed();const P=g.attributes.position.array,U=new Float32Array(P.length/3*2);for(let i=0;i<P.length;i+=9){const ax=P[i+3]-P[i],ay=P[i+4]-P[i+1],az=P[i+5]-P[i+2],bx=P[i+6]-P[i],by=P[i+7]-P[i+1],bz=P[i+8]-P[i+2],x=Math.abs(ay*bz-az*by),y=Math.abs(az*bx-ax*bz),z=Math.abs(ax*by-ay*bx);for(let c=0;c<3;c++){const j=i+c*3,k=j/3*2;if(z>=x&&z>=y){U[k]=P[j]*s;U[k+1]=P[j+1]*s;}else if(x>=y){U[k]=P[j+2]*s+.3;U[k+1]=P[j+1]*s;}else{U[k]=P[j]*s+.6;U[k+1]=P[j+2]*s;}}}
  g.setAttribute('uv',new THREE.BufferAttribute(U,2));if(!g.attributes.dt)g.setAttribute('dt',new THREE.BufferAttribute(new Float32Array(P.length/3*2),2));return g;}
