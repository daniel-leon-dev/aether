import {clamp,rand} from './util.js';
let ac,master,verb,noise,comp,room;export const vol={v:.7};
export function initAudio(){if(ac&&ac.state!=='closed'){ac.resume().catch(()=>{});return;}
  cnt={n:0};an=null;
  ac=new AudioContext({latencyHint:'interactive'});comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=16;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.15;
  master=ac.createGain();master.gain.value=vol.v;master.connect(comp);comp.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,Math.round(ac.sampleRate*.52),ac.sampleRate);
  for(let c=0;c<2;c++){
    const channel=ir.getChannelData(c);
    let filtered=0;
    for(let i=0;i<channel.length;i++){
      const time=i/ac.sampleRate;
      filtered=.68*filtered+.32*(Math.random()*2-1);
      const envelope=Math.min(1,Math.max(0,(time-.014)/.016))*Math.exp(-time*12);
      channel[i]=filtered*envelope*.26;
    }
    for(const [delay,gain] of [[.017,.34],[.032,.22],[.052,.15]]){
      const offset=Math.round((delay+c*.003)*ac.sampleRate);
      channel[offset]+=gain;
    }
  }
  verb=ac.createConvolver();verb.buffer=ir;
  room=ac.createGain();room.gain.value=.29;verb.connect(room);room.connect(master);
}
export const setVol=v=>{vol.v=v;if(master)master.gain.value=v;};
export const suspend=s=>{if(ac)s?ac.suspend():ac.resume();};
const L={x:0,y:0,z:0,yaw:0,world:null};
export function listener(p,yaw,world){
  Object.assign(L,{x:p.x,y:p.y,z:p.z,yaw,world});
}
let cnt={n:0},an=null,flojo=0,reloj=-1,quieto=0;
// Vigilante: si Windows o el navegador paran el audio (cascos, suspension...), lo despierta; si no responde, lo monta de nuevo
export function rehacer(){const v=ac;ac=null;flojo=quieto=0;reloj=-1;try{v?.close?.().catch(()=>{});}catch{}initAudio();}
export function vigila(){if(!ac)return;if(ac.state!=='running'){flojo++;if(ac.state==='closed'||flojo>=3)rehacer();else ac.resume().catch(()=>{});return;}flojo=0;
  quieto=ac.currentTime===reloj?quieto+1:0;reloj=ac.currentTime;if(quieto>=2||audioInfo().nan)rehacer();}
try{navigator.mediaDevices?.addEventListener('devicechange',()=>{if(ac)setTimeout(rehacer,400);});}catch{}
// Salida con distancia y estereo; devuelve null si no se oiria
function out(pos,ref=9,g=1,wet=.4){
  if(!ac||ac.state!=='running')return null;if(pos&&!(isFinite(pos.x+pos.y+pos.z)))return null;
  // lo tuyo suena siempre; de lo lejano se descarta antes lo que apenas se oiria
  if(pos){const d=Math.hypot(pos.x-L.x,pos.z-L.z);if(cnt.n>(d<9?84:d<22?60:40))return null;}else if(cnt.n>130)return null;const n=ac.createGain();let lp=null,vol=g,pan=0;
  if(pos){
    const dx=pos.x-L.x,dy=pos.y-L.y,dz=pos.z-L.z,d=Math.hypot(dx,dy,dz);
    vol=g*ref/(ref+Math.max(0,d-1)*1.6);
    if(vol<.012)return null;
    const blocked=d>1.25&&L.world?.ray(L.x,L.y,L.z,dx/d,dy/d,dz/d,d-.15)<d-.15;
    if(blocked)vol*=.58;
    pan=d<.5?0:(dx*Math.cos(L.yaw)-dz*Math.sin(L.yaw))/Math.max(d,1);
    lp=ac.createBiquadFilter();lp.type='lowpass';
    lp.frequency.value=blocked?clamp(2400/(1+d*.05),620,2400):clamp(17500/(1+d*.085),1200,17500);
    wet*=1+clamp(d/30,0,.7);
  }
  n.gain.value=vol;const p=ac.createStereoPanner();p.pan.value=clamp(pan*.85,-1,1);
  if(lp){n.connect(lp);lp.connect(p);}else n.connect(p);p.connect(master);
  if(wet>0){const w=ac.createGain();w.gain.value=wet;p.connect(w);w.connect(verb);}
  return n;}
function nz(o,t,dur,type,f0,f1,g,q=.7){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const e=ac.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(e);e.connect(o);s.start(t,Math.random()*1.5,dur+.02);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};}
function tn(o,t,dur,type,f0,f1,g){const s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const e=ac.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(e);e.connect(o);s.start(t);s.stop(t+dur+.02);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};}
export const sfx={
  shot(s,pos,sup,interior=false){
    const o=out(pos,sup?7:22,sup?.48:pos?.82:.87,sup?.12:.42);
    if(!o)return;
    const time=ac.currentTime;
    if(interior&&!sup)nz(o,time+.028,.075,'bandpass',1050,760,.17,3);
    const pitch=s.pitch*rand(.96,1.04);
    const body=s.body;

    if(sup){
      nz(o,time,.04,'lowpass',3900*pitch,700,1.05);
      nz(o,time,.07*body,'bandpass',540*pitch,170,.58,1.1);
    }else{
      // El ataque es breve. El peso viene del pulso grave y de la cola de presión.
      nz(o,time,.016,'highpass',2350*pitch,820,1.08);
      nz(o,time,.064*body,'lowpass',7400*pitch,340,1.22);
      nz(o,time+.008,.13*body,'bandpass',610*pitch,135,.96,.85);
      tn(o,time,.057*body,'sine',135*pitch,48,.5+body*.09);
    }

    // Movimiento de la acción, audible sobre todo de cerca.
    const action=time+.031+body*.008;
    nz(o,action,.028,'bandpass',3850*pitch,1750,sup?.52:.29,4);
    if(s.arc){
      nz(o,time+.017,.14,'bandpass',3700*pitch,820,.38,5);
      tn(o,time+.004,.10,'sawtooth',960*pitch,92,.13);
    }
  },
  dry(){const o=out(null,1,.4,0);if(o)nz(o,ac.currentTime,.03,'bandpass',3500,2500,.7,3);},
  click(f=2600,g=.5,pos){const o=out(pos,6,g,.1);if(!o)return;const t=ac.currentTime;nz(o,t,.035,'bandpass',f,f*.7,1,4);tn(o,t,.03,'square',f*.18,f*.1,.18);},
  step(pos,g,snow){const o=out(pos,7,g,.08);if(!o)return;const t=ac.currentTime;nz(o,t,.09,'lowpass',rand(500,850),160,.8);nz(o,t+.012,.06,snow?'bandpass':'highpass',snow?1700:3000,snow?900:2400,snow?.5:.07);},
  hit(head,muro){const o=out(null,1,.5,0);if(!o)return;const t=ac.currentTime;if(muro)nz(o,t+.018,.07,'lowpass',690,230,.65,3);nz(o,t,.03,'bandpass',head?5200:3300,2600,1,5);tn(o,t,head?.13:.04,'sine',head?2300:1500,head?1900:900,head?.5:.3);},
  kill(multi=1,cabeza=false,lejos=false,ultima=false){
    const o=out(null,1,.4,.2);if(!o)return;
    const t=ac.currentTime,n=Math.min(3,multi);
    tn(o,t,.09,'triangle',660,660,.6);
    tn(o,t+.07,.2,'triangle',990,n===1?990:990+160*(n-1),.6);
    nz(o,t,.05,'bandpass',cabeza?6200:4000,2000,.6,4);
    if(n>1)tn(o,t,.12,'sine',n===3?190:145,58,.65);
    if(lejos)nz(o,t+.11,.22,'bandpass',1200,850,.24,3);
    if(ultima)nz(o,t+.055,.04,'highpass',5100,1600,.38,4);
  },
  coin(){const o=out(null,1,.22,.1);if(!o)return;const t=ac.currentTime+.12;tn(o,t,.08,'sine',1568,1568,.6);tn(o,t+.06,.22,'sine',2093,2093,.6);},
  hurt(){const o=out(null,1,.6,0);if(!o)return;const t=ac.currentTime;nz(o,t,.12,'lowpass',900,150,1);tn(o,t,.1,'sine',130,55,.8);},
  impact(pos){const o=out(pos,3,.32,.1);if(o)nz(o,ac.currentTime,.05,'bandpass',rand(1800,4200),900,1,2);},
  whiz(pos){const o=out(pos,4,.5,0);if(o)nz(o,ac.currentTime,.13,'bandpass',3600,1100,.7,6);},
  boom(pos){const o=out(pos,30,1.2,.9);if(!o)return;const t=ac.currentTime;nz(o,t,.08,'highpass',1200,600,.8);nz(o,t,.9,'lowpass',2600,60,1.4);tn(o,t,.6,'sine',110,26,1.6);},
  // bote de humo: chasquido y gas que sale
  humo(pos){const o=out(pos,12,.7,.3);if(!o)return;const t=ac.currentTime;nz(o,t,.05,'bandpass',1900,700,1.1,2);for(let i=0;i<6;i++)nz(o,t+.04+i*.22,.42,'highpass',2600-i*180,1700-i*120,.5-i*.07);},
  // cegadora: estallido seco y, si te ha dado (k de 0 a 1), pitido en los oidos
  ciega(pos,k=0){const o=out(pos,26,1.1,.7);if(o){const t=ac.currentTime;nz(o,t,.05,'highpass',2600,1400,1.5);nz(o,t,.3,'lowpass',4200,140,1.2);tn(o,t,.14,'sine',240,60,1);}if(k>.25){const q=out(null,1,.16*k,0);if(q){const t=ac.currentTime;tn(q,t+.05,3.4*k,'sine',3950,3900,.8);tn(q,t+.05,2.6*k,'sine',5230,5200,.35);}}},
  arc(pos){const o=out(pos,8,.4,.4);if(!o)return;const t=ac.currentTime;for(let i=0;i<4;i++)nz(o,t+i*.03,.04,'bandpass',rand(2500,7000),2000,.9,8);tn(o,t,.2,'sawtooth',rand(400,900),90,.25);},
  charge(){const o=out(null,1,.5,.5);if(!o)return;const t=ac.currentTime;tn(o,t,.7,'sawtooth',110,880,.25);tn(o,t,.8,'sine',220,1760,.5);nz(o,t+.3,.5,'bandpass',1500,6000,.4,5);},
  ui(k=0){const o=out(null,1,.18,0);if(!o)return;tn(o,ac.currentTime,.05,'triangle',[900,620,300,1300][k],[1100,820,220,1700][k],.8);},
  buy(){const o=out(null,1,.4,.2);if(!o)return;const t=ac.currentTime;[784,1047,1319].forEach((f,i)=>tn(o,t+i*.07,.25,'triangle',f,f,.45));nz(o,t,.06,'bandpass',5000,3000,.5,4);},
  horn(win){const o=out(null,1,.45,.8);if(!o)return;const t=ac.currentTime;(win?[196,294,392,587]:[220,208,165,110]).forEach((f,i)=>{tn(o,t+i*.16,.7,'sawtooth',f,f,.16);tn(o,t+i*.16,.8,'triangle',f,f,.4);});},
  // rachas: al ganarla (n de 0 a 5, cada vez mas grande) y al usarla
  racha(n=0){const o=out(null,1,.34+n*.05,.7);if(!o)return;const t=ac.currentTime;tn(o,t,.5,'sine',150,38,1.2);nz(o,t,.3,'lowpass',1800,120,.7);[294,370,440,587,740,880].slice(0,3+(n>>1)).forEach((f,i)=>{tn(o,t+.05+i*.085,.55,'sawtooth',f,f,.13);tn(o,t+.05+i*.085,.7,'triangle',f,f,.36);});if(n>2)nz(o,t+.1,.9,'highpass',2500,7000,.22);if(n>4)[147,220,294].forEach(f=>tn(o,t+.55,1.8,'sawtooth',f,f,.16));},
  sonar(){const o=out(null,1,.5,.9);if(!o)return;const t=ac.currentTime;for(let i=0;i<3;i++){tn(o,t+i*.3,.9,'sine',1245,1180,.5/(i+1));tn(o,t+i*.3,.12,'triangle',2490,2300,.2/(i+1));}},
  avion(){const o=out(null,1,.5,.5);if(!o)return;const t=ac.currentTime;for(let i=0;i<9;i++){const g=1-Math.abs(i-3)/6.5;nz(o,t+i*.32,.6,'lowpass',900-i*70,320,.8*g);tn(o,t+i*.32,.6,'sawtooth',118-i*5,112-i*5,.22*g);}},
  silbido(pos){const o=out(pos,18,.6,.3);if(!o)return;const t=ac.currentTime;tn(o,t,.75,'sine',2300,480,.45);nz(o,t,.75,'bandpass',3200,700,.4,5);},
  monta(pos){const o=out(pos,10,.8,.2);if(!o)return;const t=ac.currentTime;for(let i=0;i<4;i++)nz(o,t+i*.09,.06,'bandpass',2200+i*500,1500,.9,4);tn(o,t,.45,'sawtooth',90,420,.2);tn(o,t+.38,.2,'sine',880,880,.4);},
  // 0 se carga durante cinco segundos, 1 estalla
  nova(k){const o=out(null,1,k?1.25:.5,.9);if(!o)return;const t=ac.currentTime;if(!k){for(let i=0;i<20;i++){const f=55*2**(i/9);tn(o,t+i*.25,.42,'sawtooth',f,f*1.08,.05+i*.012);tn(o,t+i*.25,.3,'sine',f*4,f*4.3,.06+i*.014);}nz(o,t+3.2,1.8,'bandpass',300,6000,.5,2);return;}
    nz(o,t,.12,'highpass',1500,500,1);nz(o,t,2.6,'lowpass',3400,40,1.6);tn(o,t,1.8,'sine',130,20,1.8);tn(o,t+.12,2.2,'sine',70,22,1);[523,784,1047,1568].forEach((f,i)=>tn(o,t+.2+i*.05,2.4,'sine',f*1.01,f*.97,.12));},
  // 0 grunido, 1 zarpazo, 2 rugido del jefe, 3 muerte
  zombi(pos,k=0){const o=out(pos,k===2?26:8,[.5,.7,1.1,.55][k],.35);if(!o)return;const t=ac.currentTime,f=rand(70,115)*(k===2?.55:1),d=[rand(.5,.9),.22,1.5,.45][k];tn(o,t,d,'sawtooth',f*(k===3?1.7:1),f*(k===3?.6:.8),.32);tn(o,t+.02,d*.9,'square',f*1.51,f*.9,.1);nz(o,t,d,'bandpass',k===1?1500:620,k===1?500:260,.8,3);if(k===2)nz(o,t+.1,1.3,'lowpass',420,70,1.1);},
  ronda(j){const o=out(null,1,.5,.9);if(!o)return;const t=ac.currentTime;(j?[98,92,87,65]:[131,156,147,98]).forEach((f,i)=>{tn(o,t+i*.32,.9,'triangle',f,f*.99,.5);tn(o,t+i*.32,.7,'sawtooth',f*2,f*1.98,.08);});nz(o,t,1.6,'lowpass',300,60,.5);},
  // armas especiales de zombis
  raro(k,pos=null){const o=out(pos,pos?14:1,.6,.5);if(!o)return;const t=ac.currentTime;
    if(k==='rayo'){tn(o,t,.35,'sawtooth',1900,120,.3);for(let i=0;i<6;i++)nz(o,t+i*.035,.05,'bandpass',rand(2500,7000),1800,1,7);tn(o,t,.5,'sine',90,35,1);}
    if(k==='viento'){nz(o,t,.9,'lowpass',1800,120,1.7);nz(o,t,.5,'bandpass',700,2400,.9,1.5);tn(o,t,.7,'sine',95,28,1.5);}
    if(k==='hielo'){nz(o,t,.3,'highpass',3200,7000,.7);[2093,2637,3136].forEach((f,i)=>tn(o,t+i*.03,.35,'sine',f,f*1.02,.16));}
    if(k==='hueco'){tn(o,t,1.1,'sine',320,30,1.3);tn(o,t,.9,'sawtooth',120,40,.2);nz(o,t,.8,'bandpass',300,2600,.6,3);}
    if(k==='zumba'){tn(o,t,.55,'sine',58,44,.8);nz(o,t,.5,'bandpass',420,160,.4,3);}
    if(k==='mini'){tn(o,t,.4,'square',420,2400,.12);tn(o,t+.02,.42,'sine',500,2900,.4);tn(o,t+.12,.3,'sine',2900,900,.25);}},
  hielo(pos){const o=out(pos,10,.8,.4);if(!o)return;const t=ac.currentTime;nz(o,t,.18,'highpass',5200,2600,1.2);for(let i=0;i<6;i++)tn(o,t+rand(0,.2),.12,'triangle',rand(2200,5200),rand(1800,3000),.2);},
  patada(pos){const o=out(pos,10,.8,.2);if(!o)return;const t=ac.currentTime;tn(o,t,.12,'sine',210,60,1.3);nz(o,t,.05,'lowpass',1800,300,1);tn(o,t+.03,.4,'triangle',500,1500,.25);},
  // carne que se rompe; con cabeza, revienta
  carne(pos,c){const o=out(pos,9,c?1:.75,.15);if(!o)return;const t=ac.currentTime;nz(o,t,.09,'lowpass',c?2400:1500,300,1.5);nz(o,t+.03,.16,'bandpass',900,240,.9,2);tn(o,t,.09,'sine',c?170:120,45,.9);if(c)nz(o,t+.08,.3,'bandpass',500,160,.5,3);},
  // caja misteriosa: musiquilla que se va frenando; 1 = se va riendo
  caja(k=0){const o=out(null,1,.42,.5);if(!o)return;const t=ac.currentTime;if(k){[440,392,349,311,262,196].forEach((f,i)=>{tn(o,t+i*.17,.2,'square',f,f*.86,.16);tn(o,t+i*.17,.2,'triangle',f/2,f*.4,.4);});return;}const N=[659,784,988,880,784,1047,988,1175,1047,1319,1175,1568];let x=0;for(let i=0;i<N.length;i++){tn(o,t+x,.4,'triangle',N[i],N[i],.34);tn(o,t+x,.16,'sine',N[i]*2,N[i]*2,.14);x+=.13+i*.021;}},
  llama(pos=null){const o=out(pos,pos?5:1,.34,.1);if(!o)return;const t=ac.currentTime;nz(o,t,.2,'lowpass',rand(900,1500),260,1);nz(o,t,.16,'bandpass',rand(300,480),160,.7,1);},
  cuerda(pos=null){const o=out(pos,pos?6:1,.6,.2);if(!o)return;const t=ac.currentTime;tn(o,t,.16,'triangle',310,90,.8);nz(o,t,.06,'bandpass',2600,900,.7,3);nz(o,t+.03,.25,'highpass',2500,5200,.12);},
  martillo(pos){const o=out(pos,14,.8,.6);if(!o)return;const t=ac.currentTime;nz(o,t,.05,'bandpass',3400,1800,1,3);tn(o,t,.5,'triangle',1240,1190,.4);tn(o,t,.35,'sine',2030,1980,.22);tn(o,t,.12,'sine',150,60,1);},
  beep(h){const o=out(null,1,.3,.2);if(o)tn(o,ac.currentTime,h?.4:.12,'sine',h?1046:523,h?1046:523,.8);},
};
// estado del sonido, para poder comprobarlo desde las pruebas
// para la musica del menu (musica.js)
export const mesa=()=>ac&&ac.state==='running'?{ac,master,verb}:null;
export const nodos=()=>({ac,comp});export const audioInfo=()=>{if(!ac)return{estado:'sin iniciar'};if(!an){an=ac.createAnalyser();an.fftSize=2048;comp.connect(an);}const d=new Float32Array(2048);an.getFloatTimeDomainData(d);let m=0,nan=false;for(const v of d){if(!isFinite(v))nan=true;m=Math.max(m,Math.abs(v));}return{estado:ac.state,voces:cnt.n,pico:+m.toFixed(4),nan};};
