import {THREE,clamp,lerp,rng} from './util.js';
const N=512,M=N-1;
// Ruido repetible precalculado: se reutiliza en todas las texturas para que la carga sea rapida
function makeFbm(seed,base=4,oct=6){
  const out=new Float32Array(N*N);let amp=1,tot=0,f=base;
  for(let o=0;o<oct&&f<=N/2;o++,f*=2,amp*=.5){
    const r=rng(seed+o*77),g=new Float32Array(f*f);for(let i=0;i<g.length;i++)g[i]=r();
    const s=f/N;
    for(let y=0;y<N;y++){const fy=y*s,y0=fy|0,ty=fy-y0,sy=ty*ty*(3-2*ty),y1=(y0+1)%f;
      for(let x=0;x<N;x++){const fx=x*s,x0=fx|0,tx=fx-x0,sx=tx*tx*(3-2*tx),x1=(x0+1)%f;
        const a=g[y0*f+x0],b=g[y0*f+x1],c=g[y1*f+x0],d=g[y1*f+x1];
        out[y*N+x]+=amp*(a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy);}}
    tot+=amp;}
  for(let i=0;i<out.length;i++)out[i]/=tot;return out;}
let A,B,W;
export function initNoise(){A=makeFbm(11);B=makeFbm(97,8,6);W=new Float32Array(N*N);const r=rng(5);for(let i=0;i<W.length;i++)W[i]=r();}
const a=(x,y)=>A[(y&M)*N+(x&M)],b=(x,y)=>B[(y&M)*N+(x&M)],w=(x,y)=>W[(y&M)*N+(x&M)];
const mix=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)];
const st=(e0,e1,x)=>{x=clamp((x-e0)/(e1-e0),0,1);return x*x*(3-2*x);};
const brick=(x,y,bw,bh)=>{const row=y/bh|0,ox=(x+(row&1?bw/2:0))%N,col=ox/bw|0;return{dx:Math.min(ox%bw,bw-ox%bw),dy:Math.min(y%bh,bh-y%bh),id:w(col*13+7,row*31+3)};};
// cada receta devuelve [r,g,b (0-255), altura 0-1]
const R={
  arena:(x,y)=>{const n=a(x,y),m=b(x*2,y*2),s=w(x,y);let c=mix([176,142,98],[214,182,134],n*1.3-.1);c=mix(c,[150,118,80],st(.62,.8,m)*.5);const k=(s-.5)*16;return[c[0]+k,c[1]+k,c[2]+k,n*.6+m*.35+s*.05];},
  adobe:(x,y)=>{const n=a(x,y),m=b(x,y),cr=Math.abs(b(x+130,y+40)-.5);let c=mix([196,160,116],[226,196,152],n);c=mix(c,[140,104,72],st(.58,.72,a(x+200,y+90))*.6);const g=st(.012,0,cr)*st(.5,.6,n);c=mix(c,[90,66,46],g*.7);const k=(w(x,y)-.5)*10;return[c[0]+k,c[1]+k,c[2]+k,m*.5+n*.3-g*.4+.1];},
  ladrillo:(x,y)=>{const q=brick(x,y,64,32),e=st(1.5,5,Math.min(q.dx,q.dy)+b(x,y)*3-1.5);let c=mix([122,66,46],[168,98,68],q.id);c=mix(c,[96,58,46],st(.5,.8,a(x,y))*.5);c=mix([128,116,102],c,e);const k=(w(x,y)-.5)*18;return[c[0]+k,c[1]+k,c[2]+k,e*.7+b(x,y)*.3];},
  piedra:(x,y)=>{const q=brick(x,y,128,64),e=st(.8,4,Math.min(q.dx,q.dy)+b(x,y)*3.4-1.7);let c=mix([128,120,108],[172,162,146],q.id*.6+a(x,y)*.5);c=mix(c,[150,142,128],st(.3,0,q.id)*.3);c=mix([104,98,90],c,e);const k=(w(x,y)-.5)*14;return[c[0]+k,c[1]+k,c[2]+k,e*.6+a(x*2,y*2)*.4];},
  oscura:(x,y)=>{const q=brick(x,y,128,128),e=st(2,6,Math.min(q.dx,q.dy));let c=mix([44,44,54],[72,70,82],q.id*.5+a(x,y)*.6);c=mix([18,18,24],c,e);c=mix(c,[96,72,42],st(.66,.8,b(x,y))*.35);const k=(w(x,y)-.5)*8;return[c[0]+k,c[1]+k,c[2]+k,e*.6+a(x*2,y*2)*.3];},
  hormigon:(x,y)=>{const n=a(x,y),m=b(x*2,y*2);let c=mix([116,116,114],[158,157,152],n);c=mix(c,[84,82,78],st(.6,.85,b(x+77,y))*.55);const j=(x%256<3||y%256<3)?1:0;if(j)c=mix(c,[60,60,60],.6);const h=(Math.hypot((x%128)-64,(y%256)-128)<5)?1:0;if(h)c=mix(c,[50,50,50],.6);const k=(w(x,y)-.5)*12;return[c[0]+k,c[1]+k,c[2]+k,.5+m*.25-(j||h)*.4];},
  // baldosas cuadradas de acera (8 por textura) con junta oscura, cada una de un tono y alguna mancha
  baldosa:(x,y)=>{const dx=Math.min(x&63,64-(x&63)),dy=Math.min(y&63,64-(y&63)),id=w((x>>6)*13+7,(y>>6)*31+3),e=st(1,3.2,Math.min(dx,dy)+b(x,y)*1.6-.8);let c=mix([148,145,138],[184,180,171],id*.65+a(x,y)*.45);c=mix(c,[118,114,106],st(.6,.82,b(x+57,y+11))*.45);c=mix([92,90,86],c,e);const k=(w(x,y)-.5)*12;return[c[0]+k,c[1]+k,c[2]+k,e*.55+a(x*2,y*2)*.3];},
  asfalto:(x,y)=>{const n=a(x,y),s=w(x,y),cr=st(.01,0,Math.abs(a(x+300,y+140)-.5));let c=mix([62,64,68],[92,93,95],n);c=mix(c,[34,34,36],cr*.8);const k=(s-.5)*34;return[c[0]+k,c[1]+k,c[2]+k,s*.4+n*.3-cr*.4+.2];},
  // chapa grecada: el oxido nace en manchas y escurre hacia abajo, la pintura se aclara a rachas
  chapa:(x,y)=>{const p=(x%64)/64,h=p<.4?0:p<.5?(p-.4)*10:p<.9?1:(1-p)*10,n=a(x,y),cor=b(x*3,(y*.22)|0),fo=b(x+260,y+90),r=st(.6,.8,b(x,y)*.52+cor*.42+(y/N>.92?.1:0)+(1-h)*.04)*(.55+fo*.5);let c=[198+n*34,198+n*34,198+n*34];c=mix(c,[226,224,218],st(.55,.8,a(x*2,(y*.3)|0))*.35);const s=.8+h*.2;c=[c[0]*s,c[1]*s,c[2]*s];c=mix(c,mix([84,44,26],[156,88,46],a(x*2+40,y*2)),r*.72);const k=(w(x,y)-.5)*8;return[c[0]+k,c[1]+k,c[2]+k,h*.85+n*.06-r*.07];},
  metal:(x,y)=>{const jx=x%256,jy=y%256,j=(jx<3||jy<3)?1:0,rv=Math.hypot((x%64)-32,Math.min(jy,256-jy)-12)<4?1:0,n=a(x,y),r=st(.62,.8,b(x,y));let c=mix([92,96,104],[126,130,138],n);c=mix(c,mix([86,50,32],[132,80,46],a(x*2,y*2)),r*.55);if(j)c=mix(c,[30,30,34],.8);if(rv)c=mix(c,[170,172,178],.5);const k=(w(x,y)-.5)*8;return[c[0]+k,c[1]+k,c[2]+k,.5+rv*.4-j*.45+b(x*2,y*2)*.08];},
  rejilla:(x,y)=>{const u=(x+y)%32,v=(x-y+N)%32,d=(u<6||v<6)?1:0,n=a(x,y);let c=mix([54,56,62],[98,98,104],d*.7+n*.3);c=mix(c,[104,70,44],st(.6,.8,b(x,y))*.5);return[c[0],c[1],c[2],d*.6+n*.1];},
  madera:(x,y)=>{const p=y>>6,e=st(.4,2.4,Math.min(y%64,64-y%64)+(b(x,y*2)-.5)*1.2),g=a((x>>2)+p*97,(y*3+p*41)),l=b((x>>3)+p*61,y*4);let c=mix([104,72,44],[164,122,78],g*.6+w(p*17,3)*.5);c=mix(c,[70,46,28],st(.55,.75,l)*.6);c=mix([62,42,26],c,.25+e*.75);const k=(w(x,y)-.5)*7;return[c[0]+k,c[1]+k,c[2]+k,e*.5+l*.35+g*.12];},
  nieve:(x,y)=>{const n=a(x,y),m=b(x,y),s=w(x,y);const c=mix([206,218,234],[246,249,253],n*.7+m*.4);const k=s>.985?14:0;return[c[0]+k,c[1]+k,c[2]+k,n*.7+m*.3];},
  roca:(x,y)=>{const n=a(x,y),m=Math.abs(b(x,y)-.5)*2,l=a(x,y*3);let c=mix([96,88,82],[150,140,128],n*.8+l*.3);c=mix(c,[58,54,52],st(.12,0,m)*.6);const k=(w(x,y)-.5)*14;return[c[0]+k,c[1]+k,c[2]+k,m*.6+n*.5];},
  tejas:(x,y)=>{const row=y>>6,ox=(x+(row&1?32:0))&63,cu=Math.sin(ox/64*Math.PI),v=(y&63)/64,n=w((x+(row&1?32:0))>>6,row*5);let c=mix([138,66,40],[188,102,66],n*.7+a(x,y)*.4);const s=.55+.45*cu*(.4+.6*v);return[c[0]*s,c[1]*s,c[2]*s,cu*.6+v*.4];},
  laton:(x,y)=>{const n=a(x,y),m=b(x,y),j=(x%128<3)?1:0,rv=Math.hypot((x%128)-16,(y%64)-32)<5?1:0;let c=mix([140,98,46],[196,148,78],n);c=mix(c,[60,82,70],st(.62,.8,m)*.5);if(j)c=mix(c,[40,26,12],.8);if(rv)c=mix(c,[230,190,120],.6);return[c[0],c[1],c[2],.5+rv*.4-j*.4+m*.1];},
  // fachada de oficinas para las torres del fondo: forjados, ventanas con montante, alguna rota y churretes bajo cada fila
  fachada:(x,y)=>{const fx=x&127,fy=y&127,id=w((x>>7)*7+3,(y>>7)*13+1),v=fx>16&&fx<112&&fy>22&&fy<100,ma=v&&Math.abs(fx-64)<2,mar=v&&(fx<20||fx>108||fy<26||fy>96);let c=mix([140,138,132],[178,174,166],a(x,y)*.8+id*.3);
    c=mix(c,[92,88,82],st(.5,.82,b(x>>1,(y>>3)+(x>>7)*5))*st(96,128,fy)*.55);if(fy<12)c=mix(c,[112,110,106],.6);
    if(v&&!ma&&!mar){const roto=id<.1;let g=mix([22,30,40],[70,86,102],id*.5+(1-fy/128)*.45+a(x*2,y*2)*.2);if(roto)g=mix([14,14,16],[40,38,36],a(x*3,y*3));if(id>.93)g=mix(g,[150,128,96],.35);return[g[0],g[1],g[2],.15,roto?.95:.06];}
    if(ma||mar)c=[58,60,64];const k=(w(x,y)-.5)*10;return[c[0]+k,c[1]+k,c[2]+k,ma||mar?.45:fy<12?.9:.6+a(x,y)*.1];},
  blanco:()=>[255,255,255,.5],
};
const TILE={arena:4,adobe:4,ladrillo:2,piedra:3,oscura:4,hormigon:4,asfalto:5,chapa:2.4,metal:3,rejilla:2,madera:2,nieve:6,roca:5,tejas:3,laton:2.5,fachada:13,blanco:1};
const ROUGH={metal:[.5,.65],chapa:[.62,.25],laton:[.38,.9],rejilla:[.5,.6],oscura:[.45,.12],nieve:[.75,0],asfalto:[.85,0]};
// desenfoque de caja periodico (st: 1 horizontal, N vertical)
function caja(S,r,st,O){const k=1/(2*r+1);for(let l=0;l<N;l++){const base=st===1?l*N:l,pas=st;let acc=0;for(let j=-r;j<=r;j++)acc+=S[base+((j+N)&M)*pas];for(let j=0;j<N;j++){O[base+j*pas]=acc*k;acc+=S[base+((j+r+1)&M)*pas]-S[base+((j-r+N)&M)*pas];}}return O;}
const cache={};
// Los mapas de salida son independientes. Se reutilizan los búferes de cálculo.
let trabajo;
export function pbr(name){
  if(cache[name])return cache[name];
  const [H,RO,tmp,Bl]=trabajo??=Array.from({length:4},()=>new Float32Array(N*N));
  RO.fill(-1);
  const f=R[name]||(console.warn('material sin textura',name),R.blanco),c1=document.createElement('canvas'),c2=document.createElement('canvas');c1.width=c1.height=c2.width=c2.height=N;
  const x1=c1.getContext('2d'),x2=c2.getContext('2d'),d1=x1.createImageData(N,N),d2=x2.createImageData(N,N);
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){const p=f(x,y);d1.data[i*4]=p[0];d1.data[i*4+1]=p[1];d1.data[i*4+2]=p[2];d1.data[i*4+3]=255;H[i]=p[3];if(p[4]!==undefined)RO[i]=p[4];}
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const dx=(H[y*N+((x+1)&M)]-H[y*N+((x-1)&M)])*2.6,dy=(H[((y+1)&M)*N+x]-H[((y-1)&M)*N+x])*2.6,l=1/Math.sqrt(dx*dx+dy*dy+1);
    d2.data[i*4]=(-dx*l*.5+.5)*255;d2.data[i*4+1]=(dy*l*.5+.5)*255;d2.data[i*4+2]=(l*.5+.5)*255;d2.data[i*4+3]=255;}
  x1.putImageData(d1,0,0);x2.putImageData(d2,0,0);
  const mk=(c,srgb)=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
  const r=ROUGH[name]||[.9,0];
  // ORM: R oclusion de cavidad (juntas, grietas), G aspereza que varia con el relieve, B metal (el oxido y la suciedad no brillan)
  const c3=document.createElement('canvas');c3.width=c3.height=N;const x3=c3.getContext('2d'),d3=x3.createImageData(N,N),met=r[1]>.2;
  caja(caja(H,6,1,tmp),6,N,Bl);
  for(let i=0;i<N*N;i++){const cav=clamp((Bl[i]-H[i])*2.2,0,1),c=d1.data,q=i*4,lu=(c[q]+c[q+1]+c[q+2])/765,ox=met?st(18,60,c[q]-c[q+2])*st(1.25,1.7,c[q]/Math.max(1,c[q+1])):0,g=w(i&M,i>>9);
    d3.data[q]=(1-cav*.6)*255;d3.data[q+1]=clamp(RO[i]>=0?RO[i]:r[0]+cav*.22+(g-.5)*.1+(.5-lu)*.12*(1-r[1])+ox*.4,.04,1)*255;d3.data[q+2]=(met?r[1]*(1-ox):0)*255;d3.data[q+3]=255;}
  x3.putImageData(d3,0,0);const orm=mk(c3);
  return cache[name]={map:mk(c1,true),normalMap:mk(c2),orm,tile:TILE[name],roughness:r[0],metalness:r[1]};
}
export const tileOf=n=>TILE[n]||1;
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
let glowT;
export function glowTex(){return glowT||(glowT=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.5)');r.addColorStop(.6,'rgba(255,255,255,.1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);}));}
// Cielo equirectangular pintado una sola vez (coste cero por fotograma)
// Muestreo continuo de las dos capas de nubes sobre la esfera.
function muestra(f,x,y){
  const u=Math.floor(x),v=Math.floor(y);
  return lerp(lerp(f(u,v),f(u+1,v),x-u),lerp(f(u,v+1),f(u+1,v+1),x-u),y-v);
}
function nube(x,y){
  return muestra(a,x,y)*.66+muestra(b,x,y)*.23+muestra(b,x*3,y*3)*.11;
}
export function skyTexture(o){
  const w=1024,h=512,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h);
  const sd=new THREE.Vector3(...o.sun).normalize(),v=new THREE.Vector3();const top=o.top,hor=o.hor,gnd=o.gnd,sc=o.sunCol,cl=o.cloudCol;
  for(let y=0;y<h;y++){const ph=(.5-y/h)*Math.PI,sy=Math.sin(ph),cy=Math.cos(ph);
    for(let x=0;x<w;x++){const th=(x/w-.5)*Math.PI*2;v.set(Math.cos(th)*cy,sy,Math.sin(th)*cy);
      let c0=sy>=0?mix(hor,top,Math.pow(sy,.55)):mix(hor,gnd,clamp(-sy*6,0,1));
      const sdt=Math.max(0,v.dot(sd));
      let opacidad=0;
      if(sy>.02&&o.clouds){
        const k=170/(sy+.18),px=v.x*k,py=v.z*k;
        const n=nube(px,py),borde=st(.02,.23,sy)*o.clouds;
        opacidad=st(o.cover-.03,o.cover+.14,n)*borde;
        // La masa entre el punto y el sol oscurece la base. El borde
        // orientado a la luz toma el color del sol de cada escenario.
        const frente=nube(px+sd.x*19,py+sd.z*19);
        const luz=clamp(.54+(n-frente)*3.1-(n-o.cover)*1.3,0,1);
        const sombra=mix(gnd,top,.64);
        const color=mix(sombra,cl,.35+.65*luz);
        const ribete=st(.68,1,sdt)*(1-st(o.cover,o.cover+.12,n));
        c0=mix(c0,mix(color,sc,ribete*.85),opacidad);
        const velo=st(.56,.76,muestra(b,px*.52+113,py*2.7))*borde*.28;
        c0=mix(c0,cl,velo*(1-opacidad));
      }
      if(o.stars&&sy>0&&w0(x,y)>.9982){const s=w0(y,x)*200*(1-opacidad);c0=[c0[0]+s,c0[1]+s,c0[2]+s];}
      const gl=(Math.pow(sdt,8)*.22*o.glow+Math.pow(sdt,90)*.6*o.glow+st(.9993,.9996,sdt)*3)*(1-.83*opacidad);
      const i=(y*w+x)*4;d.data[i]=c0[0]+sc[0]*gl;d.data[i+1]=c0[1]+sc[1]*gl;d.data[i+2]=c0[2]+sc[2]*gl;d.data[i+3]=255;}}
  g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;return t;}
const w0=(x,y)=>w(x*7+(x>>9)*31,y*5+(x>>8)*17);

// Un solo mapa lineal compartido por los escenarios. Cada canal contiene
// una escala distinta de ruido periódico, sin costuras al repetirlo.
let desgaste;
export function texturaDesgaste(){
  if(desgaste)return desgaste;
  const pixels=new Uint8Array(N*N*4);
  for(let i=0;i<N*N;i++){
    pixels[4*i]=A[i]*255;
    pixels[4*i+1]=B[i]*255;
    pixels[4*i+2]=W[i]*255;
    pixels[4*i+3]=255;
  }
  desgaste=new THREE.DataTexture(pixels,N,N);
  desgaste.wrapS=desgaste.wrapT=THREE.RepeatWrapping;
  desgaste.generateMipmaps=true;
  desgaste.minFilter=THREE.LinearMipmapLinearFilter;
  desgaste.magFilter=THREE.LinearFilter;
  desgaste.needsUpdate=true;
  return desgaste;
}
