import {clamp,rand} from './util.js';
let ac,master,verb,noise,comp;export const vol={v:.7};
export function initAudio(){if(ac&&ac.state!=='closed'){ac.resume().catch(()=>{});return;}
  cnt={n:0};an=null;
  ac=new AudioContext({latencyHint:'interactive'});comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;
  master=ac.createGain();master.gain.value=vol.v;master.connect(comp);comp.connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*1.3,ac.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,4);}
  verb=ac.createConvolver();verb.buffer=ir;const vg=ac.createGain();vg.gain.value=.35;verb.connect(vg);vg.connect(master);}
export const setVol=v=>{vol.v=v;if(master)master.gain.value=v;};
export const suspend=s=>{if(ac)s?ac.suspend():ac.resume();};
const L={x:0,y:0,z:0,yaw:0};export const listener=(p,yaw)=>{L.x=p.x;L.y=p.y;L.z=p.z;L.yaw=yaw;};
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
  if(pos){const dx=pos.x-L.x,dz=pos.z-L.z,d=Math.hypot(dx,pos.y-L.y,dz);vol=g*ref/(ref+Math.max(0,d-1)*1.6);if(vol<.012)return null;pan=d<.5?0:(dx*Math.cos(L.yaw)-dz*Math.sin(L.yaw))/Math.max(d,1);
    lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=clamp(16000/(1+d*.12),900,16000);}
  n.gain.value=vol;const p=ac.createStereoPanner();p.pan.value=clamp(pan*.85,-1,1);
  if(lp){n.connect(lp);lp.connect(p);}else n.connect(p);p.connect(master);
  if(wet>0){const w=ac.createGain();w.gain.value=wet;p.connect(w);w.connect(verb);}
  return n;}
function nz(o,t,dur,type,f0,f1,g,q=.7){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const e=ac.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(e);e.connect(o);s.start(t,Math.random()*1.5,dur+.02);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};}
function tn(o,t,dur,type,f0,f1,g){const s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const e=ac.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(e);e.connect(o);s.start(t);s.stop(t+dur+.02);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};}
export const sfx={
  shot(s,pos,sup){const o=out(pos,sup?5:20,sup?.45:pos?.8:.75,sup?.1:.55);if(!o)return;const t=ac.currentTime,p=s.pitch*rand(.96,1.04),b=s.body;
    if(sup){nz(o,t,.09,'lowpass',3200*p,500,.8);nz(o,t,.05,'bandpass',5200,2500,.3);tn(o,t,.06,'sine',190*p,70,.5);return;}
    nz(o,t,.035,'highpass',2500*p,1200,.9);nz(o,t,.13*b,'lowpass',7500*p,420,1.1);nz(o,t+.02,.34*b,'lowpass',1700*p,130,.5);tn(o,t,.11*b,'triangle',210*p,42,1);
    if(s.arc){tn(o,t,.16,'sawtooth',1500*p,180,.22);tn(o,t,.22,'sine',2600,420,.16);nz(o,t,.2,'bandpass',4200,900,.25,4);}},
  dry(){const o=out(null,1,.4,0);if(o)nz(o,ac.currentTime,.03,'bandpass',3500,2500,.7,3);},
  click(f=2600,g=.5,pos){const o=out(pos,6,g,.1);if(!o)return;const t=ac.currentTime;nz(o,t,.035,'bandpass',f,f*.7,1,4);tn(o,t,.03,'square',f*.18,f*.1,.18);},
  step(pos,g,snow){const o=out(pos,7,g,.08);if(!o)return;const t=ac.currentTime;nz(o,t,.09,'lowpass',rand(500,850),160,.8);nz(o,t+.012,.06,snow?'bandpass':'highpass',snow?1700:3000,snow?900:2400,snow?.5:.07);},
  hit(head){const o=out(null,1,.5,0);if(!o)return;const t=ac.currentTime;nz(o,t,.03,'bandpass',head?5200:3300,2600,1,5);tn(o,t,head?.13:.04,'sine',head?2300:1500,head?1900:900,head?.5:.3);},
  kill(){const o=out(null,1,.4,.2);if(!o)return;const t=ac.currentTime;tn(o,t,.09,'triangle',660,660,.6);tn(o,t+.07,.2,'triangle',990,990,.6);nz(o,t,.05,'bandpass',4000,2000,.6,4);},
  coin(){const o=out(null,1,.22,.1);if(!o)return;const t=ac.currentTime+.12;tn(o,t,.08,'sine',1568,1568,.6);tn(o,t+.06,.22,'sine',2093,2093,.6);},
  hurt(){const o=out(null,1,.6,0);if(!o)return;const t=ac.currentTime;nz(o,t,.12,'lowpass',900,150,1);tn(o,t,.1,'sine',130,55,.8);},
  impact(pos){const o=out(pos,3,.32,.1);if(o)nz(o,ac.currentTime,.05,'bandpass',rand(1800,4200),900,1,2);},
  whiz(pos){const o=out(pos,4,.5,0);if(o)nz(o,ac.currentTime,.13,'bandpass',3600,1100,.7,6);},
  boom(pos){const o=out(pos,30,1.2,.9);if(!o)return;const t=ac.currentTime;nz(o,t,.08,'highpass',1200,600,.8);nz(o,t,.9,'lowpass',2600,60,1.4);tn(o,t,.6,'sine',110,26,1.6);},
  arc(pos){const o=out(pos,8,.4,.4);if(!o)return;const t=ac.currentTime;for(let i=0;i<4;i++)nz(o,t+i*.03,.04,'bandpass',rand(2500,7000),2000,.9,8);tn(o,t,.2,'sawtooth',rand(400,900),90,.25);},
  charge(){const o=out(null,1,.5,.5);if(!o)return;const t=ac.currentTime;tn(o,t,.7,'sawtooth',110,880,.25);tn(o,t,.8,'sine',220,1760,.5);nz(o,t+.3,.5,'bandpass',1500,6000,.4,5);},
  ui(k=0){const o=out(null,1,.18,0);if(!o)return;tn(o,ac.currentTime,.05,'triangle',[900,620,300,1300][k],[1100,820,220,1700][k],.8);},
  buy(){const o=out(null,1,.4,.2);if(!o)return;const t=ac.currentTime;[784,1047,1319].forEach((f,i)=>tn(o,t+i*.07,.25,'triangle',f,f,.45));nz(o,t,.06,'bandpass',5000,3000,.5,4);},
  horn(win){const o=out(null,1,.45,.8);if(!o)return;const t=ac.currentTime;(win?[196,294,392,587]:[220,208,165,110]).forEach((f,i)=>{tn(o,t+i*.16,.7,'sawtooth',f,f,.16);tn(o,t+i*.16,.8,'triangle',f,f,.4);});},
  // 0 grunido, 1 zarpazo, 2 rugido del jefe, 3 muerte
  zombi(pos,k=0){const o=out(pos,k===2?26:8,[.5,.7,1.1,.55][k],.35);if(!o)return;const t=ac.currentTime,f=rand(70,115)*(k===2?.55:1),d=[rand(.5,.9),.22,1.5,.45][k];tn(o,t,d,'sawtooth',f*(k===3?1.7:1),f*(k===3?.6:.8),.32);tn(o,t+.02,d*.9,'square',f*1.51,f*.9,.1);nz(o,t,d,'bandpass',k===1?1500:620,k===1?500:260,.8,3);if(k===2)nz(o,t+.1,1.3,'lowpass',420,70,1.1);},
  ronda(j){const o=out(null,1,.5,.9);if(!o)return;const t=ac.currentTime;(j?[98,92,87,65]:[131,156,147,98]).forEach((f,i)=>{tn(o,t+i*.32,.9,'triangle',f,f*.99,.5);tn(o,t+i*.32,.7,'sawtooth',f*2,f*1.98,.08);});nz(o,t,1.6,'lowpass',300,60,.5);},
  // caja misteriosa: musiquilla que se va frenando; 1 = se va riendo
  caja(k=0){const o=out(null,1,.42,.5);if(!o)return;const t=ac.currentTime;if(k){[440,392,349,311,262,196].forEach((f,i)=>{tn(o,t+i*.17,.2,'square',f,f*.86,.16);tn(o,t+i*.17,.2,'triangle',f/2,f*.4,.4);});return;}const N=[659,784,988,880,784,1047,988,1175,1047,1319,1175,1568];let x=0;for(let i=0;i<N.length;i++){tn(o,t+x,.4,'triangle',N[i],N[i],.34);tn(o,t+x,.16,'sine',N[i]*2,N[i]*2,.14);x+=.13+i*.021;}},
  llama(pos=null){const o=out(pos,pos?5:1,.34,.1);if(!o)return;const t=ac.currentTime;nz(o,t,.2,'lowpass',rand(900,1500),260,1);nz(o,t,.16,'bandpass',rand(300,480),160,.7,1);},
  cuerda(pos=null){const o=out(pos,pos?6:1,.6,.2);if(!o)return;const t=ac.currentTime;tn(o,t,.16,'triangle',310,90,.8);nz(o,t,.06,'bandpass',2600,900,.7,3);nz(o,t+.03,.25,'highpass',2500,5200,.12);},
  martillo(pos){const o=out(pos,14,.8,.6);if(!o)return;const t=ac.currentTime;nz(o,t,.05,'bandpass',3400,1800,1,3);tn(o,t,.5,'triangle',1240,1190,.4);tn(o,t,.35,'sine',2030,1980,.22);tn(o,t,.12,'sine',150,60,1);},
  beep(h){const o=out(null,1,.3,.2);if(o)tn(o,ac.currentTime,h?.4:.12,'sine',h?1046:523,h?1046:523,.8);},
};
// estado del sonido, para poder comprobarlo desde las pruebas
export const nodos=()=>({ac,comp});export const audioInfo=()=>{if(!ac)return{estado:'sin iniciar'};if(!an){an=ac.createAnalyser();an.fftSize=2048;comp.connect(an);}const d=new Float32Array(2048);an.getFloatTimeDomainData(d);let m=0,nan=false;for(const v of d){if(!isFinite(v))nan=true;m=Math.max(m,Math.abs(v));}return{estado:ac.state,voces:cnt.n,pico:+m.toFixed(4),nan};};
