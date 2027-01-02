// Camuflajes animados: un material normal con un dibujo que se calcula en la grafica y se mueve solo
import {THREE} from './util.js';
const reloj={get value(){return performance.now()/1000%3600;}};
// t: dibujo, a/b/c: colores (oscuro, medio, brillo), k: fuerza de la luz, baj: bajas con el arma, only: exclusivo de un arma
export const CAMOS={
 brecha:{name:'Brecha',t:2,a:'#080317',b:'#7c103e',c:'#62f4ff',k:2,price:0,baj:0,g:'#71eaff',m:['#a697ff',.26,.9]},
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
// skins propias de cada arma (una por arma, se ganan con bajas con ella)
 perla:{name:'Perla',t:10,a:'#f4f5f8',b:'#e8eaf0',c:'#ffffff',k:1,price:25000,baj:100,only:'aether',g:'#ffc070',m:['#14121a',.2,1],r:0.12,mt:0.1},
 reliquia:{name:'Reliquia',t:11,a:'#140904',b:'#3e2210',c:'#ffcf5a',k:1.2,price:25000,baj:100,only:'ak47',g:'#ffd77a',m:['#8a6a3a',.3,1],r:.5,mt:.3},
 ocaso:{name:'Ocaso',t:12,a:'#1a0b3a',b:'#c2287a',c:'#ffa63a',k:1.2,price:25000,baj:100,only:'halcon',g:'#ff5a64',m:['#15161a',.3,.9],r:0.3,mt:0.4},
 sombra:{name:'Sombra',t:13,a:'#040406',b:'#1b1028',c:'#a24dff',k:2,price:25000,baj:100,only:'interv',g:'#b77aff',m:['#16121c',.5,.8],r:.7,mt:.2},
 horizonte:{name:'Horizonte de sucesos',t:14,a:'#000000',b:'#160b28',c:'#ffb36a',k:2.6,price:25000,baj:100,only:'eclipse',g:'#ffc58a',m:['#120c1c',.25,1],r:.2,mt:.7},
 oceano:{name:'Océano profundo',t:15,a:'#010818',b:'#0a5a8a',c:'#7ae8ff',k:1.6,price:25000,baj:100,only:'cobra',g:'#6aff8a',m:['#101612',.25,1],r:0.15,mt:0.3},
 fuegoazul:{name:'Fuego azul',t:16,a:'#02040c',b:'#2a6aff',c:'#c8f0ff',k:2.2,price:25000,baj:100,only:'p19',g:'#ffd27a',m:['#121216',.2,1],r:0.35,mt:0.2},
 koi:{name:'Koi',t:17,a:'#1a6a78',b:'#ff6a1a',c:'#f6f2ea',k:.6,price:25000,baj:100,only:'vectra',g:'#9affd8',m:['#0e1014',.25,1],r:0.25,mt:0.1},
 relampago:{name:'Relámpago',t:18,a:'#05061a',b:'#2a2a6a',c:'#c8d8ff',k:2.6,price:25000,baj:100,only:'awp',g:'#b8c8ff',m:['#121428',.3,.9],r:.35,mt:.4},
 lavaobs:{name:'Lava y obsidiana',t:20,a:'#ff5a0a',b:'#ffb020',c:'#ffe08a',k:1.6,price:25000,baj:100,only:'gemelas',g:'#ffb070',m:['#2a2a30',.3,1],r:.18,mt:.5},
 constelacion:{name:'Constelación',t:21,a:'#060a24',b:'#2a1660',c:'#cfe4ff',k:1.6,price:25000,baj:100,only:'orion',g:'#cfe4ff',m:['#1a1c2a',.3,.8]},
 espectro:{name:'Espectro',t:24,a:'#0a1418',b:'#3affd8',c:'#d8fff6',k:1.6,price:25000,baj:100,only:'niebla',g:'#9affe8',m:['#101a1c',.3,.8]},
 jade:{name:'Jade imperial',t:25,a:'#1a9a6a',b:'#ffc84a',c:'#ffffff',k:1.2,price:25000,baj:100,only:'vibora',g:'#ffe08a',m:['#c8a24a',.25,1],r:.18,mt:.3},
 kintsugi:{name:'Kintsugi',t:27,a:'#14161c',b:'#ffc04a',c:'#ffffff',k:1.4,price:25000,baj:100,only:'m4a1',g:'#ffd88a',m:['#c8a24a',.25,1],r:.25,mt:.3},
 escamasdragon:{name:'Escamas de dragón',t:31,a:'#9a0e14',b:'#ffb43a',c:'#0a0406',k:1.5,price:25000,baj:100,only:'scar',g:'#ffc070',m:['#2a0c0c',.3,.9],r:.25,mt:.5},
 llamaverde:{name:'Llama espectral',t:16,a:'#03140c',b:'#2aff8a',c:'#d8ffe8',k:1.6,price:25000,baj:100,only:'px90',g:'#9affc0',m:['#0c1a12',.3,.8]},
 ojotigre:{name:'Ojo de tigre',t:35,a:'#e8a83a',b:'#3a1a08',c:'#fff0c0',k:.8,price:25000,baj:100,only:'trueno',g:'#ffd88a',m:['#2a1a0c',.3,.9],r:.15,mt:.35,w:1},
 acido:{name:'Ácido',t:20,a:'#4aff2a',b:'#d8ff3a',c:'#f0ffb0',k:1.6,price:25000,baj:100,only:'trituradora',g:'#c8ff8a',m:['#1a2a12',.3,.8],r:.18,mt:.5},
 cuervo:{name:'Pluma de cuervo',t:38,a:'#16141e',b:'#5a8aff',c:'#b0c0ff',k:1.2,price:25000,baj:100,only:'susurro',g:'#b0c8ff',m:['#101018',.3,.8],r:.3,mt:.3},
 oeste:{name:'Atardecer del oeste',t:12,a:'#2a0a0a',b:'#c8401a',c:'#ffc860',k:1.3,price:25000,baj:100,only:'llanero',g:'#ffc070',m:['#2a120a',.3,.8],w:1},
 ojohalcon:{name:'Ojo de halcón',t:35,a:'#4a9aff',b:'#0a1a3a',c:'#e0f0ff',k:.8,price:25000,baj:100,only:'mandibula',g:'#bfe0ff',m:['#0c1424',.3,.9],r:.15,mt:.35,w:1},
 ojotoro:{name:'Ojo de toro',t:35,a:'#c8282a',b:'#2a0606',c:'#ffd0c0',k:0.8,price:25000,baj:100,only:'matador',g:'#ffb0a0',m:['#1a0a0a',.3,.9],r:.15,mt:.35},
 veneno:{name:'Veneno de avispa',t:20,a:'#ffaa0a',b:'#ffe03a',c:'#fff0a0',k:1.6,price:25000,baj:100,only:'avispa',g:'#ffd070',m:['#1a1206',.3,.8],r:.18,mt:.5},
 viento:{name:'Viento',t:24,a:'#0a1a2a',b:'#8ad8ff',c:'#ffffff',k:1.5,price:25000,baj:100,only:'brisa',g:'#cff0ff',m:['#0c1824',.3,.8]},
 infiernoposta:{name:'Infierno',t:16,a:'#1a0602',b:'#ff7a1a',c:'#ffe07a',k:1.6,price:25000,baj:100,only:'posta',g:'#ffb070',m:['#1a0a06',.3,.8]},
 pulsarcielo:{name:'Púlsar',t:21,a:'#020a1a',b:'#0a3a4a',c:'#8affff',k:1.8,price:25000,baj:100,only:'pulsar',g:'#a0ffff',m:['#0a141a',.3,.8]},
 humorojo:{name:'Humo rojo',t:24,a:'#14060a',b:'#ff3a4a',c:'#ffd0d8',k:1.6,price:25000,baj:100,only:'bengala',g:'#ffb0b8',m:['#1a0a0c',.3,.8]},
 dopplerzafiro:{name:'Doppler zafiro',t:42,a:'#0a1a60',b:'#4aa0ff',c:'#bfe8ff',k:1.2,price:25000,baj:100,only:'filo',g:'#a0d0ff',m:['#0a1024',.2,1],r:.18,mt:.55,w:1},
 dopplerrubi:{name:'Doppler rubí',t:42,a:'#3a0610',b:'#ff2a4a',c:'#ffd0d8',k:1.2,price:25000,baj:100,only:'m250',g:'#ffa0b0',m:['#14141a',.2,1],r:.18,mt:.55,w:1},
 jadesangre:{name:'Jade de sangre',t:47,a:'#1a0c0e',b:'#ffc84a',c:'#ff2a3a',k:1.3,price:25000,baj:100,only:'rpg',g:'#ffe08a',m:['#c8a24a',.25,1],r:.18,mt:.3,w:1},
 cudoppler:{name:'Doppler rubí',t:42,a:'#3a0610',b:'#ff2a4a',c:'#ffd0d8',k:1.2,price:25000,baj:100,only:'cuchillo',g:'#ffa0b0',m:['#14141a',.2,1],r:.18,mt:.55,w:1},
 cukintsugi:{name:'Kintsugi',t:27,a:'#14161c',b:'#ffc04a',c:'#ffffff',k:1.4,price:25000,baj:100,only:'cuchillo',g:'#ffd88a',m:['#c8a24a',.25,1],r:.25,mt:.3,w:1},
 culla:{name:'Llama azul',t:16,a:'#02081a',b:'#2a8aff',c:'#d8f0ff',k:1.6,price:25000,baj:100,only:'cuchillo',g:'#a0d0ff',m:['#0a1020',.3,.8],w:1},
 cuconst:{name:'Constelación',t:21,a:'#060a24',b:'#2a1660',c:'#cfe4ff',k:1.8,price:25000,baj:100,only:'cuchillo',g:'#cfe4ff',m:['#1a1c2a',.3,.8],w:1},
 escamas:{name:'Escamas',t:9,a:'#1c0503',b:'#8e1408',c:'#ffb020',k:1.6,price:25000,baj:100,only:'dragon',g:'#ffc040',m:['#c08a42',.25,1]},
// del pase de temporada (pase.js): solo se consiguen subiendo de nivel, valen para todas las armas y no se ven en la armeria hasta ganarlos
 paseduna:{name:'Duna',t:7,a:'#3a2210',b:'#b07a3a',c:'#ffe0a0',k:1,price:0,baj:0,pase:1,g:'#ffd08a',m:['#5a3a1c',.35,.9]},
 paseventisca:{name:'Ventisca',t:24,a:'#0c1a2a',b:'#7fa6c8',c:'#ffffff',k:1.4,price:0,baj:0,pase:1,g:'#e6f4ff',m:['#c9d8e6',.2,1]},
 paserevolver:{name:'Revólver',t:11,a:'#1a0c05',b:'#5e3416',c:'#ffc46a',k:1.2,price:0,baj:0,pase:1,g:'#ffcf7a',m:['#6a4a2a',.3,1],r:.45,mt:.35},
 paseblindado:{name:'Blindado',t:13,a:'#0c0e10',b:'#3c4248',c:'#e0b040',k:1.3,price:0,baj:0,pase:1,g:'#ffd060',m:['#2a2e32',.3,.9],r:.35,mt:.7},
 paseojo:{name:'Ojo de la tormenta',t:18,a:'#07031a',b:'#4a1a8a',c:'#ffd84a',k:2.4,price:0,baj:0,pase:1,g:'#ffe08a',m:['#1a1030',.25,1],r:.35,mt:.4},
 // temporada 2 · Fiebre del oro
 paseforajido:{name:'Forajido',t:16,a:'#1c120a',b:'#6a4424',c:'#c8a070',k:1.1,price:0,baj:0,pase:1,g:'#e0b880',m:['#3a2614',.35,.9]},
 pasecactus:{name:'Cactus',t:24,a:'#0e2a12',b:'#4a8a3a',c:'#ffd0e0',k:1.3,price:0,baj:0,pase:1,g:'#c0f0a0',m:['#1a3a1a',.35,.9]},
 paseatardecer:{name:'Atardecer',t:21,a:'#2a0a1a',b:'#ff6a2a',c:'#ffe08a',k:1.6,price:0,baj:0,pase:1,g:'#ffb070',m:['#3a1a14',.3,.9],r:.3,mt:.35},
 pasepepita:{name:'Pepita de oro',t:42,a:'#5a3a08',b:'#ffc83a',c:'#fff4c0',k:1.2,price:0,baj:0,pase:1,g:'#ffe08a',m:['#c8a24a',.2,1],r:.15,mt:.9},
 zelec:{name:'Arco astral',t:7,a:'#030a2a',b:'#2a5aff',c:'#b8ffff',k:2.4,price:0,baj:1e9,zom:1,g:'#8ff0ff',m:['#1a1030',.25,1],r:.3,mt:.35},
 zfuego:{name:'Brasa astral',t:16,a:'#12020a',b:'#c02a5a',c:'#ffd060',k:2.4,price:0,baj:1e9,zom:1,g:'#ffa050',m:['#1a1030',.25,1],r:.35,mt:.2},
 zhielo:{name:'Escarcha astral',t:24,a:'#04102a',b:'#3a9aff',c:'#f0ffff',k:1.8,price:0,baj:1e9,zom:1,g:'#c8f6ff',m:['#c9d8e6',.2,1],r:.25,mt:.3},
 ztoxico:{name:'Plaga astral',t:20,a:'#1a0a3a',b:'#7a2aff',c:'#c8ff4a',k:1.8,price:0,baj:1e9,zom:1,g:'#b0ff60',m:['#1a1030',.25,1],r:.2,mt:.4},
 zvacio:{name:'Vacío',t:21,a:'#08001a',b:'#7a2ad8',c:'#ffb0ff',k:2.2,price:0,baj:1e9,zom:1,g:'#c181ff',m:['#1a1030',.2,1],r:.25,mt:.4},
 zleviatan:{name:'Leviatán',t:9,a:'#02302e',b:'#0ab0a0',c:'#ffe070',k:1.8,price:0,baj:1e9,zom:1,g:'#ffe08a',m:['#c8a24a',.2,1],r:.2,mt:.45},
 pasesheriff:{name:'Estrella del sheriff',t:47,a:'#0a0a12',b:'#ffd84a',c:'#ff5a2a',k:1.8,price:0,baj:0,pase:1,g:'#ffe08a',m:['#c8a24a',.25,1],r:.18,mt:.6}};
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
#elif CAMO==10
 float n=cf(p*2.+t*.02);vec3 pe=.5+.5*cos(6.2832*(n*.6+p.x*.2+vec3(0.,.33,.67)));b=uA*(.94+.06*cn(p*25.))+pe*.03;e=pe*.02;
#elif CAMO==11
 float gr=cf(vec2(p.x*2.5,p.y*30.+cf(p*3.)*4.));vec3 W=mix(uA,uB,smoothstep(.2,.8,gr))*(.8+.2*cn(p*80.));float bur=smoothstep(.55,.85,cf(p*2.2+3.));W=mix(W,vec3(.35,.05,.03),bur*.35);
 vec2 q=p*vec2(5.,3.5);vec2 c=fract(q)-.5;float dm=abs(c.x)+abs(c.y);float rh=1.-smoothstep(.0,.03,abs(dm-.34));float rh2=1.-smoothstep(.0,.02,abs(dm-.24));float cen=smoothstep(.07,.05,dm);
 float bd=1.-smoothstep(.0,.012,min(abs(fract(p.y*3.5)-.04),abs(fract(p.y*3.5)-.96)));float l=clamp(rh+rh2*.7+bd,0.,1.);vec3 G=uD*(.75+.35*cn(p*40.));
 b=mix(W,G,l);b=mix(b,vec3(.75,.06,.05),cen);float sh=pow(.5+.5*sin(t*1.4-p.x*7.+p.y*3.),10.);float dust=step(.985,ch(floor(p*70.+vec2(t*.5,0.))));e=uD*l*(.15+.6*sh)+vec3(1.,.2,.1)*cen*(.4+.3*sin(t*2.))+uD*dust*.4;
#elif CAMO==12
 float g=clamp(p.x*1.1-.05+cf(p*2.)*.15,0.,1.);vec3 sky=mix(mix(uA,uB,smoothstep(.0,.6,g)),uD,smoothstep(.55,1.,g));float sun=0.;
 float wv=sin(p.y*40.+sin(p.x*6.+t*.6)*2.);float lines=(1.-smoothstep(.0,.08,abs(wv)))*smoothstep(.35,.75,g);float st=1.-smoothstep(.0,.006,abs(fract(p.y*2.5)-.5)-.012);
 b=sky*(.9+.1*cn(p*40.));b=mix(b,vec3(.95),st*.9);b=mix(b,sky*1.4,lines*.5);e=sky*(.18+lines*.35)+vec3(1.)*st*.12;
#elif CAMO==13
 float n=cf(p*3.+vec2(t*.08,0.)+cf(p*2.-t*.05)*2.),m=cf(p*6.-vec2(0.,t*.12)+n*3.);float sm=smoothstep(.5,.85,m*n*1.8);b=mix(uA,uB,sm);e=uD*pow(sm,2.)*.9;
#elif CAMO==14
 vec2 q=p-vec2(.5);q.x*=2.2;float r=length(q),a=atan(q.y,q.x);float ring=exp(-pow((r-.22)*22.,2.));float sw=.5+.5*sin(a*3.-t*1.6+r*30.);float dk=smoothstep(.2,.12,r);
 b=mix(uB,uA,dk);b+=uD*ring*.4;float lens=exp(-pow((r-.3-sin(a*2.+t)*.02)*9.,2.))*.25;e=uD*(ring*(.6+.8*sw)+lens*sw);
#elif CAMO==15
 float dep=clamp(p.y*1.2-.1+cf(p*1.5)*.2,0.,1.);vec3 W=mix(uA,uB,dep);vec2 q=p*5.+vec2(t*.08,t*.05);float ca=pow(1.-abs(cf(q)*2.-1.),6.)+pow(1.-abs(cf(q*1.7+3.)*2.-1.),8.)*.6;
 float bio=0.;for(int k=0;k<2;k++){vec2 g=p*(18.+float(k)*9.)+vec2(0.,t*.15);float d=length(fract(g)-.5);bio+=step(.9,ch(floor(g)+float(k)*7.))*smoothstep(.12,.0,d)*(.5+.5*sin(t*2.5+ch(floor(g))*30.));}
 b=W+uD*ca*.18*dep;e=uD*ca*.3*dep+vec3(.3,1.,.9)*bio*1.2;
#elif CAMO==16
 vec2 q=vec2(p.x*7.,p.y*3.-t*.9);float n=cf(q+vec2(0.,cf(q*1.3)*1.5));float h=fract(p.y*1.)*0.;float fl=smoothstep(.35,.85,n*(1.3-fract(p.y*2.+.3)*.9));float core=smoothstep(.7,.95,n*(1.4-fract(p.y*2.+.3)*.9));
 b=mix(uA,uB*.5,fl);b=mix(b,uD,core*.7);e=uB*fl*1.1+uD*core*1.2;
#elif CAMO==17
 vec2 q=p*3.;float rip=.5+.5*sin(length(fract(q+vec2(t*.03,0.))-.5)*40.-t*2.);b=mix(uA*.85,uA*1.15,rip*.3);for(int k=0;k<3;k++){float fk=float(k);vec2 c=vec2(fract(fk*.37+t*.02*(1.+fk*.3)),.3+.2*fk);
  vec2 d=(p-c)*vec2(1.,2.2);d=vec2(d.x*cos(fk)-d.y*sin(fk),d.x*sin(fk)+d.y*cos(fk));float body=smoothstep(.13,.1,length(d*vec2(1.,2.)));float sp=step(.5,cf(p*14.+fk*3.));b=mix(b,mix(uB,uD,sp),body);}
#elif CAMO==18
 vec2 q=p*3.+vec2(t*.05,0.);float cl=cf(q)*.7+cf(q*2.3)*.3;b=mix(uA,uB,smoothstep(.3,.8,cl));float fl=0.;float k=floor(t*1.3);for(int j=0;j<2;j++){float fj=float(j);float on=step(.55,ch(vec2(k,fj)));
  float y=p.y*5.+fj*2.3;float x=p.x*2.+(cf(vec2(y*1.5,k+fj*7.))-.5)*1.6+ch(vec2(k,fj+3.))*2.;float l=1.-smoothstep(.0,.05,abs(fract(x)-.5)-.0);fl+=l*on*smoothstep(.0,.15,fract(t*1.3))*(1.-smoothstep(.15,.6,fract(t*1.3)));}
 e=uD*fl*2.+uB*smoothstep(.6,.9,cl)*.15;b=mix(b,uD,fl*.5);
#elif CAMO==20
 float s=smoothstep(-.18,.18,sin(p.x*4.+cf(p*5.+t*.2)*5.+t*.35));vec2 w=p*6.;vec2 i=floor(w),f=fract(w);float m1=8.,m2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),rr=o+vec2(ch(i+o),ch(i+o+2.3))-f;float d=dot(rr,rr);if(d<m1){m2=m1;m1=d;}else if(d<m2)m2=d;}
 float cr=1.-smoothstep(.0,.07,sqrt(m2)-sqrt(m1));float pu=.7+.3*sin(t*2.+p.x*6.);vec3 Ob=vec3(.03,.025,.04)*(.8+.4*cf(p*8.))+uA*cr*pu;float n=cf(p*6.+vec2(0.,-t*.4));vec3 La=mix(uA*.6,uB,smoothstep(.3,.8,n));
 b=mix(Ob,La,s);e=mix(uA*cr*pu*1.6,uB*smoothstep(.4,.9,n)*1.3+uA*.3,s);
#elif CAMO==21
 float neb=cf(p*3.+vec2(t*.02,0.));vec3 bg=mix(uA,uB,smoothstep(.3,.8,neb))*(.7+.3*cf(p*7.));vec2 g=p*vec2(11.,6.);vec2 i=floor(g);float st=0.,ln=0.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y);vec2 s1=c+.2+.6*vec2(ch(c),ch(c+5.3));float on=step(.4,ch(c+1.7));st+=on*smoothstep(.1,.0,length(g-s1))*(.6+.4*sin(t*3.+ch(c)*40.));
  for(int j=0;j<2;j++){vec2 c2=c+(j==0?vec2(1.,0.):vec2(0.,1.));vec2 s2=c2+.2+.6*vec2(ch(c2),ch(c2+5.3));float on2=step(.4,ch(c2+1.7));if(on*on2*step(.45,ch(c+9.1+float(j)*2.))>.5){vec2 pa=g-s1,ba=s2-s1;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);ln=max(ln,1.-smoothstep(.0,.03,length(pa-ba*h)));}}}
 vec2 g2=p*70.;float pol=step(.985,ch(floor(g2)))*smoothstep(.4,.0,length(fract(g2)-.5));b=bg*1.4+uD*ln*.8+uD*st*1.4+vec3(.8)*pol*.5;e=uD*(st*2.4+ln*.9)+vec3(.6)*pol*.4;
#elif CAMO==24
 float w=cf(p*vec2(3.,5.)+vec2(t*.15,0.)+cf(p*4.-vec2(t*.1,0.))*2.5);float gh=smoothstep(.5,.7,w)*(1.-smoothstep(.75,.95,w))*2.;float co=smoothstep(.72,.85,w);
 vec2 g=p*vec2(30.,40.)+vec2(0.,t*.4);float mo=step(.975,ch(floor(g)))*smoothstep(.35,.0,length(fract(g)-.5))*(.5+.5*sin(t*3.+ch(floor(g))*30.));
 b=uA*(.8+.3*cf(p*6.))+uB*gh*.5+uD*co*.4+uD*mo;e=uB*gh*1.1+uD*co*.8+uD*mo*1.6;
#elif CAMO==25
 float n=cf(p*4.)*.6+cf(p*9.)*.4;vec3 cl=mix(uA*.55,uA*1.25,n);float v=1.-smoothstep(.0,.05,abs(cf(p*vec2(3.,5.)+2.)-.5));cl=mix(cl,vec3(.85,.97,.9),v*.35);
 vec2 g=p*vec2(14.,18.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,.0);float d=length(c*vec2(1.,.9));float an=1.-smoothstep(.0,.035,abs(d-.52));
 cl=mix(cl,uB,an*.85);float sh=pow(.5+.5*sin(t*1.4-p.x*7.+p.y*3.),8.);b=cl;e=uB*an*(.15+.8*sh)+uA*v*.08;
#elif CAMO==27
 vec2 q=p*vec2(4.,3.);vec2 i=floor(q),f=fract(q);float m1=8.,m2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+vec2(ch(i+o),ch(i+o+2.9))-f;float d=dot(r,r);if(d<m1){m2=m1;m1=d;}else if(d<m2)m2=d;}
 float k=sqrt(m2)-sqrt(m1);float cr=1.-smoothstep(.0,.025+.02*cf(p*20.),k);vec2 q2=p*vec2(10.,7.)+3.;vec2 i2=floor(q2),f2=fract(q2);float n1=8.,n2=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),r=o+vec2(ch(i2+o),ch(i2+o+2.9))-f2;float d=dot(r,r);if(d<n1){n2=n1;n1=d;}else if(d<n2)n2=d;}
 float cr2=(1.-smoothstep(.0,.03,sqrt(n2)-sqrt(n1)))*step(.55,cf(p*3.+7.));cr=max(cr,cr2*.8);float sh=pow(.5+.5*sin(t*1.3-p.x*6.+p.y*2.),8.);
 b=mix(uA*(.75+.35*cf(p*5.))*(.9+.1*cn(p*80.)),uB,cr);e=uB*cr*(.25+.9*sh);
#elif CAMO==31
 vec2 g=p*vec2(8.,9.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,0.);float d=length(c*vec2(1.,.85));float sc=smoothstep(.62,.2,d);float ed=smoothstep(.5,.6,d)*smoothstep(.74,.6,d);float fl=pow(.5+.5*sin(t*2.-p.x*8.+p.y*5.),4.);
 b=mix(uD,uA,sc)*(.75+.35*cf(p*5.))+uB*ed*.45;e=uB*ed*(.2+1.1*fl)+uA*sc*.1;
#elif CAMO==35
 float n=cf(vec2(p.x*1.5,p.y*6.)+cf(p*3.)*1.2);float bd=.5+.5*sin(n*25.);vec3 cl=mix(uB,uA,smoothstep(.2,.9,bd));float ca=pow(.5+.5*sin(p.y*30.+n*10.-t*1.2),6.);b=cl*(.85+.25*cf(p*7.))+uD*ca*.25;e=uA*ca*.3;
#elif CAMO==38
 vec2 g=p*vec2(10.,6.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,.0);float d=length(c*vec2(1.6,.9));float fe=smoothstep(.56,.46,d);float ra=1.-smoothstep(.0,.03,abs(c.x));float ba=.5+.5*sin(c.y*40.+abs(c.x)*70.);
 vec3 ir=.5+.5*cos(6.2832*(c.y*1.2+p.x*.8+t*.04+vec3(0.,.33,.67)));vec3 cl=uA*(.35+.45*ba)*(1.-.4*smoothstep(.0,.56,d));cl=mix(cl,ir*uB,.3*fe);float sh=pow(.5+.5*sin(t*1.3-p.x*6.+p.y*2.),5.);
 b=mix(uA*.3,cl,fe)+uD*ra*fe*.25;e=ir*uB*fe*(.08+.35*sh);
#elif CAMO==42
 float n=cf(p*3.+cf(p*2.+t*.03)*2.5);vec3 cl=mix(uA*.25,uB,smoothstep(.3,.85,n));cl=mix(cl,uD,smoothstep(.75,.95,n)*.5);vec2 g=p*55.;float sp=step(.982,ch(floor(g)))*smoothstep(.4,.0,length(fract(g)-.5))*(.5+.5*sin(t*4.+ch(floor(g))*40.));b=cl+vec3(1.)*sp*.6;e=uB*smoothstep(.6,.9,n)*.3+vec3(1.)*sp*1.2;
#elif CAMO==47
 float n=cf(p*4.)*.6+cf(p*9.)*.4;vec3 cl=mix(uA*.5,uA*1.3,n);float v=1.-smoothstep(.0,.035,abs(cf(p*vec2(3.,5.)+2.)-.5));cl=mix(cl,uD,v*.6);
 vec2 g=p*vec2(7.,9.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,.0);float d=length(c*vec2(1.,.9));float an=1.-smoothstep(.0,.05,abs(d-.52));float rel=smoothstep(.5,.2,d)*.15;
 cl=mix(cl*(1.+rel),uB,an*.9);float sh=pow(.5+.5*sin(t*1.4-p.x*7.+p.y*3.),8.);b=cl;e=uB*an*(.2+.9*sh)+uD*v*.25;
#else
 vec2 g=p*vec2(13.,15.);g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-vec2(.5,.0);float d=length(c*vec2(1.,.9));b=mix(uB,uA,smoothstep(.2,.62,d));float w=.5+.5*sin(t*1.6-p.x*7.+ch(floor(g))*1.6);e=uD*smoothstep(.42,.56,d)*smoothstep(.72,.58,d)*pow(w,2.)*1.1;
#endif
}`;
export function camoMat(k,f=1){const c=CAMOS[k],m=new THREE.MeshStandardMaterial({color:'#fff',roughness:c.r??(c.t===6||c.t===4?.2:.42),metalness:c.mt??(c.t===6?.85:c.t===4?.7:.35)});const col=x=>({value:new THREE.Color(x)});
  m.defines={...m.defines,CAMO:c.t};m.customProgramCacheKey=()=>'camo'+c.t;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT:reloj,uF:{value:f},uK:{value:c.k},uA:col(c.a),uB:col(c.b),uD:col(c.c)});
    s.vertexShader='varying vec2 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=uv;');
    s.fragmentShader=FN.replace('uniform float uT','uniform float uK,uT')+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 cb,ce;camo(vC,cb,ce);diffuseColor.rgb*=cb*uF;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=ce*uK*uF;');};
  return m;}
