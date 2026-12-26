// Camuflajes animados: un material normal con un dibujo que se calcula en la grafica y se mueve solo
import {THREE} from './util.js';
const reloj={get value(){return performance.now()/1000%3600;}};
// t: dibujo, a/b/c: colores (oscuro, medio, brillo), k: fuerza de la luz, baj: bajas con el arma, only: exclusivo de un arma
export const CAMOS={
 brecha:{name:'Brecha',t:2,a:'#080317',b:'#7c103e',c:'#62f4ff',k:2,price:0,baj:0,only:'aether',g:'#71eaff',m:['#a697ff',.26,.9]},
 lava:{name:'Lava',t:1,a:'#140403',b:'#7a1604',c:'#ff6a12',k:2.6,price:8000,baj:50,g:'#ff8a2a',m:['#1d0f0c',.5,.6]},
 matriz:{name:'Código',t:5,a:'#020a05',b:'#04240f',c:'#2cff74',k:1.9,price:10000,baj:100,g:'#4dff8d',m:['#0d1a12',.35,.8]},
 tormenta:{name:'Tormenta',t:3,a:'#070c1c',b:'#15305e',c:'#7fd0ff',k:3,price:15000,baj:150,g:'#8fd8ff',m:['#c9d6e8',.2,1]},
 prisma:{name:'Prisma',t:4,a:'#ffffff',b:'#ffffff',c:'#ffffff',k:.55,price:20000,baj:250,g:'#ffffff',m:['#e8ecf5',.12,1]},
 galaxia:{name:'Galaxia',t:2,a:'#05031a',b:'#5b1fae',c:'#4ea6ff',k:1.6,price:30000,baj:400,g:'#c9a0ff',m:['#8f7bd8',.2,1]},
 liquido:{name:'Oro líquido',t:6,a:'#5a3204',b:'#e09a1c',c:'#fff0a0',k:.75,price:50000,baj:750,g:'#ffe9a0',m:['#fff0b8',.12,1]},
 fuegohielo:{name:'Fuego y hielo',t:8,a:'#ff5a10',b:'#0a1430',c:'#58c8ff',k:1.5,price:25000,baj:100,only:'gemelas',g:'#ffd0a0',m:['#d5deea',.2,1]},
 nebula:{name:'Nébula',t:2,a:'#02140f',b:'#0a7a5a',c:'#c4ff5a',k:1.6,price:25000,baj:100,only:'ballesta',g:'#9dffc0',m:['#b8d8a0',.25,.9]},
 huracan:{name:'Huracán',t:7,a:'#1a2228',b:'#5d727e',c:'#e6fbff',k:.9,price:25000,baj:100,only:'ciclon',g:'#d0f6ff',m:['#2a343a',.3,.9]},
 corona:{name:'Corona solar',t:1,a:'#050208',b:'#3a0a5c',c:'#ff9adf',k:2.6,price:25000,baj:100,only:'eclipse',g:'#ff9adf',m:['#1a1024',.3,.9]},
 escamas:{name:'Escamas',t:9,a:'#1c0503',b:'#8e1408',c:'#ffb020',k:1.6,price:25000,baj:100,only:'dragon',g:'#ffc040',m:['#c08a42',.25,1]}};
export const camoCss=k=>{const c=CAMOS[k];return k==='prisma'?'linear-gradient(90deg,#ff5a5a,#ffd24a,#5aff8a,#4ab8ff,#c06aff,#ff5a5a) 0/200% 100%':`linear-gradient(110deg,${c.a},${c.b} 25%,${c.c} 50%,${c.b} 75%,${c.a}) 0/200% 100%`;};
const FN=`varying vec2 vC;uniform float uT,uF;uniform vec3 uA,uB,uD;
float ch(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+vec2(1,1)),f.x),f.y);}
float cf(vec2 p){return cn(p)*.55+cn(p*2.1+7.3)*.3+cn(p*4.3+3.1)*.15;}
void camo(vec2 p,out vec3 b,out vec3 e){float t=uT;b=uA;e=vec3(0.);
#if CAMO==1
 vec2 q=p*7.+vec2(cf(p*5.+t*.12),cf(p*5.-t*.1+4.))*1.6;float r=1.-abs(cf(q+vec2(0.,t*.16))*2.-1.);float v=smoothstep(.8,.97,r);b=mix(uA,uB,smoothstep(.5,.85,r));e=uD*v*(.75+.35*sin(t*2.+p.x*9.))+uB*smoothstep(.62,.9,r)*.35;
#elif CAMO==2
 float n=cf(p*4.+vec2(t*.07,-t*.05)),m=cf(p*7.-vec2(t*.05,t*.09)+n*2.);b=mix(uA,uB,smoothstep(.35,.7,n));e=uB*smoothstep(.45,.8,n)*.55+uD*smoothstep(.55,.85,m)*.6;vec2 g=p*34.,i=floor(g);float h=ch(i);vec2 c=fract(g)-.5;e+=vec3(1.)*step(.86,h)*smoothstep(.2,0.,length(c))*(.5+.5*sin(t*3.+h*60.));
#elif CAMO==3
 float n=cf(p*4.+t*.1);b=mix(uA,uB,n);float l=0.;for(int i=0;i<3;i++){float f=float(i),k=floor(t*(3.+f*1.3)+f*5.),y=p.y*6.+(cf(vec2(p.x*7.+k*3.7,k+f*9.))-.5)*4.5+ch(vec2(k,f))*3.-1.5;l+=(1.-smoothstep(.0,.16,abs(fract(y*.5+.5)*2.-1.)))*step(.25,ch(vec2(k,f+3.)))*(1.-fract(t*(3.+f*1.3)+f*5.)*.75);}e=uD*l+uB*(.2+.5*smoothstep(.45,.8,n));
#elif CAMO==4
 float h=p.x*.9+p.y*.7+cf(p*3.+t*.1)*.6+t*.22;b=.55+.45*cos(6.2831*(h+vec3(0.,.33,.67)));b=mix(b,b*b,.6);e=b*.5;
#elif CAMO==5
 vec2 g=p*vec2(11.,14.);float c=floor(g.x),v=1.5+ch(vec2(c,2.))*3.;float y=g.y+t*v*2.2,r=floor(y);float d=ch(vec2(c,r));vec2 q=fract(vec2(g.x,y));vec2 s=floor(q*vec2(3.,5.));float on=step(.45,ch(s+vec2(c*3.1,r*1.7+floor(t*2.+d*9.))))*step(.12,q.x)*step(q.x,.88)*step(.1,q.y);float tr=pow(fract(r*.09+ch(vec2(c,7.))),2.2);b=mix(uA,uB,tr);e=uD*on*tr*1.4;
#elif CAMO==6
 float n=cf(p*4.+vec2(t*.13,cf(p*3.-t*.1)*2.));float w=.5+.5*sin(n*16.+t*1.1);b=mix(uA,uB,smoothstep(.05,.6,w));b=mix(b,uD,smoothstep(.75,1.,w));e=b*.28+uD*pow(w,8.)*.6;
#elif CAMO==7
 float w=p.x*3.+cf(vec2(p.x*2.-t*1.1,p.y*9.))*2.2;float n=.5+.5*sin((p.y*9.+w)*2.4-t*3.);b=mix(uA,uB,n);e=uD*pow(n,9.)*.8;
#elif CAMO==8
 float s=smoothstep(-.18,.18,sin(p.x*4.+cf(p*5.+t*.2)*5.+t*.35));float n=cf(p*8.+vec2(0.,-t*.5));vec3 F=mix(vec3(.12,.01,0.),uA,smoothstep(.4,.8,n)),H=mix(uB,uD,smoothstep(.35,.8,cf(p*9.-t*.05)));b=mix(F,H,s);e=mix(uA*smoothstep(.5,.85,n),uD*pow(cf(p*12.),3.)*1.5,s);
#else
 vec2 g=p*vec2(13.,15.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,.0);float d=length(c*vec2(1.,.9));b=mix(uB,uA,smoothstep(.2,.62,d));float w=.5+.5*sin(t*1.6-p.x*7.+ch(floor(g))*1.6);e=uD*smoothstep(.42,.56,d)*smoothstep(.72,.58,d)*pow(w,2.)*1.1;
#endif
}`;
export function camoMat(k,f=1){const c=CAMOS[k],m=new THREE.MeshStandardMaterial({color:'#fff',roughness:c.t===6||c.t===4?.2:.42,metalness:c.t===6?.85:c.t===4?.7:.35});const col=x=>({value:new THREE.Color(x)});
  m.defines={...m.defines,CAMO:c.t};m.customProgramCacheKey=()=>'camo'+c.t;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:reloj,uF:{value:f},uK:{value:c.k},uA:col(c.a),uB:col(c.b),uD:col(c.c)});
    s.vertexShader='varying vec2 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=uv;');
    s.fragmentShader=FN.replace('uniform float uT','uniform float uK,uT')+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 cb,ce;camo(vC,cb,ce);diffuseColor.rgb*=cb*uF;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ce*uK*uF;');};
  return m;}
