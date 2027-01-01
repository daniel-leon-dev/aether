import {roturaVidrio} from './vidrio.js';
let roturas;
import {perfiles} from './timbres.js';
import {clamp,rand} from './util.js';
let ac,master,verb,noise,comp,room;export const vol={v:.7};
export function initAudio(){if(ac&&ac.state!=='closed'){ac.resume().catch(()=>{});return;}
  cnt={n:0};an=null;roturas=Array.from({length:3},()=>null);
  ac=new AudioContext({latencyHint:'interactive'});comp=ac.createDynamicsCompressor();comp.threshold.value=-12;comp.knee.value=16;comp.ratio.value=4;comp.attack.value=.003;comp.release.value=.15;
  // Conserva los transitorios pequeños y limita las sumas de explosiones y ráfagas.
  const trim=ac.createGain(),limit=ac.createWaveShaper();trim.gain.value=.25;
  limit.curve=Float32Array.from({length:4097},(_,i)=>{
    const x=(i/2048-1)*4,a=Math.abs(x);
    return a<=.65?x:Math.sign(x)*(.65+.3*Math.tanh((a-.65)/.3));
  });
  master=ac.createGain();master.gain.value=vol.v;
  comp.connect(trim);trim.connect(limit);limit.connect(master);master.connect(ac.destination);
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
  room=ac.createGain();room.gain.value=.29;verb.connect(room);room.connect(comp);
}
export const setVol=v=>{vol.v=v;if(master)master.gain.setTargetAtTime(v,ac.currentTime,.012);};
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
  if(lp){n.connect(lp);lp.connect(p);}else n.connect(p);p.connect(comp);
  if(wet>0){const w=ac.createGain();w.gain.value=wet;p.connect(w);w.connect(verb);}
  return n;}
function nz(o,t,dur,type,f0,f1,g,q=.7){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);const e=ac.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+Math.min(.001,dur*.1));e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f);f.connect(e);e.connect(o);s.loop=true;s.start(t,Math.random()*2);s.stop(t+dur+.02);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};}
function tn(o,t,dur,type,f0,f1,g){const s=ac.createOscillator();s.type=type;s.frequency.setValueAtTime(f0,t);s.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);const e=ac.createGain();e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(g,t+Math.min(.001,dur*.1));e.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(e);e.connect(o);s.start(t);s.stop(t+dur+.02);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};}
function cerrojo(o,t,p,g){
  nz(o,t,.046,'bandpass',3400*p,1250,g,2);
  nz(o,t+.027,.068,'lowpass',1900*p,310,g);
  tn(o,t+.027,.053,'triangle',690*p,390*p,g*.21);
}
// sonidos continuos (motores, viento, avion): se crean una vez y se ajustan cada fotograma
// k: 'motor', 'viento' o 'avion'. set(tono 0-1, volumen 0-1, posicion o null)
// Frecuencia de encendido al ralentí y a plena carga, y brillo del escape.
const motores={sedan:[29,192,1],todo:[36,157,.72],buggy:[26,231,1.35],
  moto:[44,395,1.6],enduro:[22,144,1.42],lancha:[33,205,.84],pickup:[31,165,.8],furgo:[27,150,.65]};
export function bucle(k,tipo='sedan'){
  if(!ac||ac.state!=='running')return{set(){},stop(){}};
  const g=ac.createGain();g.gain.value=0;const p=ac.createStereoPanner(),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=900;
  const fuentes=[];
  let motor,rodadura,banda;
  if(k==='motor'){
    motor=ac.createGain();motor.connect(f);
    // Pulsos de escape con armónicos y una componente grave del cigüeñal.
    const real=new Float32Array(9),imag=Float32Array.of(0,1,.46,.32,.19,.14,.09,.06,.04);
    g.o=ac.createOscillator();g.o.setPeriodicWave(ac.createPeriodicWave(real,imag));
    g.o2=ac.createOscillator();g.o2.type='triangle';
    const grave=ac.createGain();grave.gain.value=.42;
    g.o.connect(motor);g.o2.connect(grave);grave.connect(motor);
    const s=ac.createBufferSource();s.buffer=noise;s.loop=true;
    banda=ac.createBiquadFilter();banda.type='bandpass';
    rodadura=ac.createGain();rodadura.gain.value=0;
    s.connect(banda);banda.connect(rodadura);rodadura.connect(g);
    fuentes.push(g.o,g.o2,s);for(const fuente of fuentes)fuente.start();
  }
  else if(k==='tanque'){
    // Diésel grande: pulsos de escape graves y ásperos, un retumbar por debajo, el traqueteo de las orugas
    // (golpes metálicos que van más rápido cuanto más corre), un silbido de turbina y el chirrido al girar.
    const real=new Float32Array(14),imag=Float32Array.of(0,1,.8,.62,.5,.42,.33,.27,.2,.16,.12,.09,.07,.05);
    const d=ac.createOscillator();d.setPeriodicWave(ac.createPeriodicWave(real,imag));const dl=ac.createBiquadFilter();dl.type='lowpass';dl.Q.value=1.6;const dg=ac.createGain();d.connect(dl);dl.connect(dg);dg.connect(f);
    const sub=ac.createOscillator();sub.type='sine';const sg=ac.createGain();sub.connect(sg);sg.connect(f);
    const ns=ac.createBufferSource();ns.buffer=noise;ns.loop=true;const nl=ac.createBiquadFilter();nl.type='lowpass';nl.frequency.value=320;const ng=ac.createGain();ng.gain.value=0;
    const pulso=ac.createOscillator();pulso.type='square';const pg=ac.createGain();pg.gain.value=.5;pulso.connect(pg);pg.connect(ng.gain);ns.connect(nl);nl.connect(ng);ng.connect(f);
    const cs=ac.createBufferSource();cs.buffer=noise;cs.loop=true;const cb=ac.createBiquadFilter();cb.type='bandpass';cb.frequency.value=2300;cb.Q.value=4;const cb2=ac.createBiquadFilter();cb2.type='bandpass';cb2.frequency.value=650;cb2.Q.value=2.2;
    const cg=ac.createGain();cg.gain.value=0;const ritmo=ac.createOscillator();ritmo.type='square';const rg=ac.createGain();rg.gain.value=0;ritmo.connect(rg);rg.connect(cg.gain);
    cs.connect(cb);cs.connect(cb2);cb.connect(cg);cb2.connect(cg);cg.connect(f);
    const tu=ac.createOscillator();tu.type='sine';const tg=ac.createGain();tg.gain.value=0;tu.connect(tg);tg.connect(f);
    const ch=ac.createOscillator();ch.type='sawtooth';const chf=ac.createBiquadFilter();chf.type='bandpass';chf.Q.value=9;chf.frequency.value=1500;const chg=ac.createGain();chg.gain.value=0;ch.connect(chf);chf.connect(chg);chg.connect(f);
    fuentes.push(d,sub,ns,pulso,cs,ritmo,tu,ch);for(const x of fuentes)x.start();
    g.tq={d,dl,dg,sub,sg,ng,pulso,pg,cg,ritmo,rg,tu,tg,ch,chg};
  }
  else if(k==='viento'){const s=ac.createBufferSource();s.buffer=noise;s.loop=true;const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=600;b.Q.value=.6;s.connect(b);b.connect(f);s.start();fuentes.push(s);g.b=b;}
  else{const o=ac.createOscillator(),o2=ac.createOscillator(),s=ac.createBufferSource(),q=ac.createGain(),m=ac.createGain();o.type='sawtooth';o2.type='square';s.buffer=noise;s.loop=true;q.gain.value=k==='avion'?.5:.16;m.gain.value=.35;
    o.connect(m);o2.connect(m);m.connect(f);s.connect(q);q.connect(f);o.start();o2.start();s.start();fuentes.push(o,o2,s);g.o=o;g.o2=o2;}
  f.connect(g);g.connect(p);p.connect(comp);
  return{set(t,v,pos,carga=0,vel=0,patina=0,tierra=false,encendido=true){if(!ac)return;const T=ac.currentTime;let vol=v,pan=0;
      if(pos){const dx=pos.x-L.x,dy=pos.y-L.y,dz=pos.z-L.z,d=Math.hypot(dx,dy,dz);vol=v*14/(14+Math.max(0,d-2)*1.2);pan=d<.5?0:(dx*Math.cos(L.yaw)-dz*Math.sin(L.yaw))/Math.max(d,1);}
      g.gain.setTargetAtTime(clamp(vol,0,1)*.5,T,.08);p.pan.setTargetAtTime(clamp(pan*.8,-1,1),T,.08);
      if(k==='viento'){g.b.frequency.setTargetAtTime(300+t*1400,T,.1);f.frequency.setTargetAtTime(800+t*2600,T,.1);}
      else if(k==='tanque'){const q=g.tq,on=encendido?1:0,hz=26+t*36+Math.sin(T*9)*.6;
        f.frequency.setTargetAtTime(6000,T,.1);
        q.d.frequency.setTargetAtTime(hz,T,.12);q.dl.frequency.setTargetAtTime(160+t*420+carga*260,T,.1);q.dg.gain.setTargetAtTime(on*(.3+.2*carga+.12*t),T,.1);
        q.sub.frequency.setTargetAtTime(hz*.5,T,.12);q.sg.gain.setTargetAtTime(on*(.32+.15*carga),T,.1);
        q.pulso.frequency.setTargetAtTime(hz*.5,T,.1);q.pg.gain.setTargetAtTime(on*(.18+.3*carga),T,.1);q.ng.gain.setTargetAtTime(on*.12,T,.1);
        // orugas: un golpe por eslabón (unos 6 por cada metro)
        const v=clamp(vel,0,1),eslabon=Math.max(.5,v*12*6);q.ritmo.frequency.setTargetAtTime(eslabon,T,.05);q.rg.gain.setTargetAtTime(v*.22,T,.06);q.cg.gain.setTargetAtTime(v*.2,T,.06);
        q.tu.frequency.setTargetAtTime(1650+t*1100,T,.2);q.tg.gain.setTargetAtTime(on*(.008+.018*t),T,.2);
        q.ch.frequency.setTargetAtTime(220+patina*90,T,.05);q.chg.gain.setTargetAtTime(Math.min(.09,patina*.12*v*3),T,.05);}
      else if(k==='avion'){g.o.frequency.setTargetAtTime(48+t*8,T,.2);g.o2.frequency.setTargetAtTime(97+t*12,T,.2);f.frequency.setTargetAtTime(420,T,.2);}
      else{
        const [min,max,brillo]=motores[tipo]||motores.sedan,agua=tipo==='lancha';
        const hz=min+(max-min)*t+Math.sin(T*21)*1.1;
        g.o.frequency.setTargetAtTime(hz,T,.065);
        g.o2.frequency.setTargetAtTime(hz*.501,T,.07);
        motor.gain.setTargetAtTime(encendido?.17+.18*carga+.08*t:0,T,.08);
        f.frequency.setTargetAtTime((260+hz*3+550*carga)*brillo,T,.08);
        banda.frequency.setTargetAtTime(agua?1250:tierra?450+vel*370:710+patina*930,T,.06);
        banda.Q.setTargetAtTime(tierra||agua?.65:1+patina*7,T,.05);
        rodadura.gain.setTargetAtTime(vel*(agua?.52:tierra?.37:.16)+patina*.58,T,.06);
      }},
    stop(){try{for(const s of fuentes)s.stop();g.disconnect();}catch{}}};
}
export const sfx={
  bolt(s,cierre){
    const o=out(null,1,.62,.14);if(!o)return;
    const t=ac.currentTime,p=s.pitch*rand(1.36,1.5);
    nz(o,t,.135,'bandpass',(cierre?1150:3600)*p,cierre?3900:920,.52,1.8);
    cerrojo(o,t+(cierre?.057:.082),p*(cierre?.84:1.16),cierre?.94:.73);
    if(cierre)tn(o,t+.085,.065,'sine',320*p,115,.19);
  },
  shot(s,pos,sup,interior=false){
    const family=s.familia, pump=family==='escopetas', heavy=family==='precisión';
    const rocket=family==='lanzadores'||s.launch;
    const compact=family==='subfusiles'||family==='pistolas';
    const o=out(pos,sup?7:heavy?30:22,sup?.56:pos?.72:.82,sup?.1:interior?.64:.32);
    if(!o)return;
    const t=ac.currentTime,p=s.pitch*rand(.957,1.043),b=s.body;
    const far=pos&&Math.hypot(pos.x-L.x,pos.z-L.z)>16;
    // A distancia predominan el estampido y su reflexión.
    const [crack,base,cola]=perfiles[s.id]||[3400,162,.31*b],k=p/s.pitch;
    if(s.bolt&&!sup){
      if(!far){
        nz(o,t,.024,'highpass',crack*k,1500,.88);
        nz(o,t+.003,.084,'bandpass',crack*k,560,1.52,.62);
      }
      nz(o,t+.005,.32,'lowpass',far?1700:4200,165,1.48);
      tn(o,t+.006,.24,'sine',base*k*1.8,42,.61);
      nz(o,t+.019,.42,'bandpass',base*4,88,1.45,.72);
      const eco=interior?.019:rand(.087,.125);
      nz(o,t+eco,interior?.26:cola,'bandpass',interior?2650:1340,145,interior?.76:.59,.68);
      nz(o,t+eco*(interior?2.3:2.7),interior?.35:cola*.86,'lowpass',interior?1800:940,105,.43);
      return;
    }
    if(sup){
      nz(o,t,.065,'lowpass',crack*.7*k,490,.92);
      tn(o,t,.085,'sine',base*1.6*k,65,.32);
    }else{
      nz(o,t,rocket?.24:.078*b,'lowpass',rocket?1500:6800*p,310,1.03);
      tn(o,t,.096*b,'sine',base*k,43,.48);
      if(!far){
        nz(o,t,heavy?.033:.017,'highpass',crack*.64*k,830,.78);
        nz(o,t+.006,.16*b,'bandpass',base*4.2*k,125,1.15,.85);
      }
      if(rocket)nz(o,t+.025,.66,'bandpass',490,2050,.84,.65);
      if(pump)nz(o,t+.013,.126,'lowpass',4100,190,.89);
      const delay=interior?.023:rand(.058,.093);
      nz(o,t+delay,interior?.21:cola,'bandpass',interior?2300:1160,240,interior?.5:.34,.8);
    }
    if(far||s.bolt)return;
    if(s.arc||s.id==='eclipse'){
      tn(o,t+.004,.16*b,'triangle',1600*p,125,.16);
      nz(o,t+.009,.22,'bandpass',5400*p,720,.44,5);
    }
    if(rocket||s.id==='matador')return;
    if(s.id==='trueno'){
      cerrojo(o,t+.29,.78,.62);
      cerrojo(o,t+.46,1.1,.78);
    }else{
      const k=t+(compact?.022:.041);
      nz(o,k,.04,'bandpass',3900*p,1600,sup?.78:.4,3);
      if(family==='ligeras')nz(o,k+.021,.055,'bandpass',1450,680,.66,2);
    }
  },
  mecanismo(fase,s){
    const o=out(null,1,.54,.12);if(!o)return;
    const t=ac.currentTime,p=(s?.pitch||1)*rand(.96,1.04);
    if(fase===0||fase===2){
      nz(o,t,.16,'bandpass',fase?930:2400,fase?3800:680,.48,1);
      nz(o,t,.045,'lowpass',2600*p,340,.8);
    }else cerrojo(o,t,p,fase===1?.92:.7);
  },
  dry(){const o=out(null,1,.45,.04);if(o)cerrojo(o,ac.currentTime,1.65,.58);},
  sierra(pos){const o=out(pos,40,.35,.15);if(!o)return;const t=ac.currentTime;tn(o,t,.55,'sawtooth',85,145,.24);tn(o,t,.5,'square',171,292,.06);nz(o,t,.5,'bandpass',820,1500,.4,2);},
  sirena(pos){const o=out(pos,100,.42,.3);if(!o)return;tn(o,ac.currentTime,.42,'triangle',540,1060,.32);tn(o,ac.currentTime+.4,.45,'triangle',1060,540,.32);},
  claxon(pos){const o=out(pos,80,.65,.55);if(!o)return;for(const f of [370,466])tn(o,ac.currentTime,.46,'sawtooth',f,f,.14);},
  click(f=2600,g=.5,pos){const o=out(pos,6,g,.1);if(!o)return;const t=ac.currentTime;nz(o,t,.035,'bandpass',f,f*.7,1,4);tn(o,t,.03,'square',f*.18,f*.1,.18);},
  slide(snow){
    const o=out(null,1,.42,.09);if(!o)return;
    const t=ac.currentTime;
    nz(o,t,.71,'bandpass',snow?2700:1200,320,.68,.85);
    nz(o,t,.34,'lowpass',820,130,.9);
  },
  step(pos,g,snow){
    const o=out(pos,7,g,.08);if(!o)return;
    const t=ac.currentTime,p=rand(.86,1.14);
    nz(o,t,.123,'lowpass',790*p,145,.92);
    tn(o,t,.075,'sine',128*p,59,snow?.09:.18);
    nz(o,t+rand(.018,.04),snow?.165:.083,'bandpass',snow?2800:1450*p,snow?780:510,snow?.49:.27,1);
  },
  hit(head,muro){
    const o=out(null,1,.48,0);if(!o)return;
    const t=ac.currentTime;
    nz(o,t,.041,'bandpass',head?4800:3200,1800,1.1,2);
    nz(o,t+.014,.049,'bandpass',1750,670,.78,2);
    if(muro)nz(o,t+.02,.087,'lowpass',690,230,.65,3);
    if(head)tn(o,t,.155,'sine',2350,1940,.34);
    else tn(o,t,.042,'triangle',1140,620,.28);
  },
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
  hurt(){const o=out(null,1,.6,0);if(!o)return;const t=ac.currentTime;nz(o,t,.12,'lowpass',900,150,1);tn(o,t,.14,'sine',130,55,.72);nz(o,t+.035,.29,'bandpass',630,165,.65,.8);},
  impact(pos,m){
    const o=out(pos,5,.44,.17);if(!o)return;
    const t=ac.currentTime,p=rand(.85,1.15);
    if(['metal','chapa','laton','rejilla'].includes(m)){
      nz(o,t,.049,'highpass',3800,1600,.57);
      tn(o,t,.23,'sine',2350*p,2210*p,.21);
      tn(o,t,.11,'sine',3710*p,3570*p,.12);
    }else if(m==='madera'){
      nz(o,t,.077,'lowpass',2900,390,1);
      tn(o,t,.084,'triangle',430*p,215,.32);
    }else if(m==='nieve'||m==='arena'||m==='agua'){
      nz(o,t,.19,'bandpass',1800*p,420,.82,.7);
    }else{
      nz(o,t,.066,'bandpass',3500*p,720,1,1);
      nz(o,t+.029,.13,'lowpass',1800*p,320,.48);
    }
  },
  whiz(pos,k=1){
    const o=out(pos,4,.48,.06);if(!o)return;
    const t=ac.currentTime;
    nz(o,t,.022,'highpass',3000,1200,.52);
    nz(o,t,.16/k,'bandpass',rand(3800,4900)*k,640*k,.96,4);
  },
  // trueno de la tormenta: un chasquido y un retumbo largo (k: 1 cerca, 0,3 lejos)
  trueno(k=1){const o=out(null,1,.85*k,.9);if(!o)return;const t=ac.currentTime;nz(o,t,.22,'highpass',3000,700,.45*k);nz(o,t+.05,3.4,'lowpass',520,40,1.1);nz(o,t+.5,2.6,'lowpass',300,35,.9);tn(o,t,1.8,'sine',62,26,.45);},
  boom(pos){
    const o=out(pos,30,.97,.72);if(!o)return;
    const t=ac.currentTime;
    nz(o,t,.063,'highpass',1450,520,.78);
    nz(o,t,.87,'lowpass',3700,90,1.27);
    tn(o,t,.46,'sine',125,32,.92);
    nz(o,t+.09,1.32,'lowpass',520,65,1.12);
    for(let i=0;i<3;i++)nz(o,t+.14*i+rand(.1,.2),.18,'bandpass',rand(950,3400),400,.32,1);
  },
  // bote de humo: chasquido y gas que sale
  // agua: golpe sordo y burbujeo al entrar (k alto) o un chapoteo corto al andar
  chapoteo(pos,k=.5){const o=out(pos,14,.35+k*.5,.15);if(!o)return;const t=ac.currentTime;nz(o,t,.09+k*.12,'lowpass',1400+k*900,260,1.2);nz(o,t+.02,.18+k*.25,'bandpass',2600,900,.7,1.6);for(let i=0;i<3+k*5;i++)nz(o,t+.06+i*.045+Math.random()*.03,.05,'bandpass',900+Math.random()*1400,500,.35*k+.1,6);},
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
  // ovni: k=0 zumbido que ondula, k=1 rayo que sube
  ovni(pos,k=0){const o=out(pos,k?30:60,k?.7:.55,.6);if(!o)return;const t=ac.currentTime;if(k){tn(o,t,2.6,'sine',180,1900,.3);tn(o,t+.05,2.5,'triangle',360,2600,.12);nz(o,t,2.4,'bandpass',600,3800,.35,4);return;}
    tn(o,t,1.4,'sawtooth',52,50,.16);for(let i=0;i<7;i++)tn(o,t+i*.19,.26,'sine',i%2?720:980,i%2?980:720,.17);},
  // toro: k=0 bramido, k=1 retumbar de pezuñas
  toro(pos,k=0){const o=out(pos,k?28:16,k?.8:.9,.3);if(!o)return;const t=ac.currentTime;
    if(k){for(let i=0;i<8;i++)nz(o,t+i*.055+rand(0,.03),.09,'lowpass',300,70,.75);return;}
    const f=rand(95,125);tn(o,t,1.15,'sawtooth',f,f*.62,.32);tn(o,t+.03,1,'square',f*1.5,f*.9,.1);nz(o,t,1.1,'lowpass',520,140,.45);},
  zombi(pos,k=0){const o=out(pos,k===2?26:8,[.5,.7,1.1,.55][k],.35);if(!o)return;const t=ac.currentTime,f=rand(70,115)*(k===2?.55:1),d=[rand(.5,.9),.22,1.5,.45][k];tn(o,t,d,'sawtooth',f*(k===3?1.7:1),f*(k===3?.6:.8),.32);tn(o,t+.02,d*.9,'square',f*1.51,f*.9,.1);nz(o,t,d,'bandpass',k===1?1500:620,k===1?500:260,.8,3);if(k===2)nz(o,t+.1,1.3,'lowpass',420,70,1.1);},
  ronda(j){const o=out(null,1,.5,.9);if(!o)return;const t=ac.currentTime;(j?[98,92,87,65]:[131,156,147,98]).forEach((f,i)=>{tn(o,t+i*.32,.9,'triangle',f,f*.99,.5);tn(o,t+i*.32,.7,'sawtooth',f*2,f*1.98,.08);});nz(o,t,1.6,'lowpass',300,60,.5);},
  // armas especiales de zombis
  raro(k,pos=null){const o=out(pos,pos?14:1,.6,.5);if(!o)return;const t=ac.currentTime;
    if(k==='rayo'){tn(o,t,.35,'sawtooth',1900,120,.3);for(let i=0;i<6;i++)nz(o,t+i*.035,.05,'bandpass',rand(2500,7000),1800,1,7);tn(o,t,.5,'sine',90,35,1);}
    if(k==='viento'){nz(o,t,.9,'lowpass',1800,120,1.7);nz(o,t,.5,'bandpass',700,2400,.9,1.5);tn(o,t,.7,'sine',95,28,1.5);}
    if(k==='hielo'){nz(o,t,.3,'highpass',3200,7000,.7);[2093,2637,3136].forEach((f,i)=>tn(o,t+i*.03,.35,'sine',f,f*1.02,.16));}
    if(k==='hueco'){tn(o,t,1.1,'sine',320,30,1.3);tn(o,t,.9,'sawtooth',120,40,.2);nz(o,t,.8,'bandpass',300,2600,.6,3);}
    if(k==='zumba'){tn(o,t,.55,'sine',58,44,.8);nz(o,t,.5,'bandpass',420,160,.4,3);}
    if(k==='vapor'){nz(o,t,1.4,'highpass',2600,5200,1.1);nz(o,t,.6,'lowpass',900,140,1.6);tn(o,t,.6,'sine',110,40,1.2);}
    if(k==='pita'){tn(o,t,.5,'sine',1750,1900,.25);tn(o,t+.05,.45,'sine',2620,2700,.12);nz(o,t,.5,'highpass',5200,7000,.35);}
    if(k==='mini'){tn(o,t,.4,'square',420,2400,.12);tn(o,t+.02,.42,'sine',500,2900,.4);tn(o,t+.12,.3,'sine',2900,900,.25);}},
  vidrio(pos){
    const o=out(pos,10,.8,.4);if(!o)return;
    const s=ac.createBufferSource(),i=Math.floor(Math.random()*roturas.length);
    s.buffer=roturas[i]??=roturaVidrio(ac);
    s.playbackRate.value=rand(.93,1.07);
    s.connect(o);const cu=cnt;cu.n++;s.onended=()=>{cu.n--;};s.start();
  },
  hielo(pos){const o=out(pos,10,.8,.4);if(!o)return;const t=ac.currentTime;nz(o,t,.18,'highpass',5200,2600,1.2);for(let i=0;i<6;i++)tn(o,t+rand(0,.2),.12,'triangle',rand(2200,5200),rand(1800,3000),.2);},
  // madera que se rompe: golpe seco y un crujido de astillas
  madera(pos,k=1){const o=out(pos,12,.9,.3);if(!o)return;const t=ac.currentTime;nz(o,t,.1,'lowpass',2600,420,1.1);tn(o,t,.2,'triangle',170,60,.8);for(let i=0,n=3+Math.round(k*4);i<n;i++)nz(o,t+.025+i*rand(.025,.06),.045,'bandpass',rand(900,2800),500,.55*k,2);},
  patada(pos){const o=out(pos,10,.8,.2);if(!o)return;const t=ac.currentTime;tn(o,t,.12,'sine',210,60,1.3);nz(o,t,.05,'lowpass',1800,300,1);tn(o,t+.03,.4,'triangle',500,1500,.25);},
  // carne que se rompe; con cabeza, revienta
  carne(pos,c){const o=out(pos,9,c?1:.75,.15);if(!o)return;const t=ac.currentTime;nz(o,t,.09,'lowpass',c?2400:1500,300,1.5);nz(o,t+.03,.16,'bandpass',900,240,.9,2);tn(o,t,.09,'sine',c?170:120,45,.9);if(c)nz(o,t+.08,.3,'bandpass',500,160,.5,3);},
  // caja misteriosa: musiquilla que se va frenando; 1 = se va riendo
  caja(k=0){const o=out(null,1,.42,.5);if(!o)return;const t=ac.currentTime;if(k){[440,392,349,311,262,196].forEach((f,i)=>{tn(o,t+i*.17,.2,'square',f,f*.86,.16);tn(o,t+i*.17,.2,'triangle',f/2,f*.4,.4);});return;}const N=[659,784,988,880,784,1047,988,1175,1047,1319,1175,1568];let x=0;for(let i=0;i<N.length;i++){tn(o,t+x,.4,'triangle',N[i],N[i],.34);tn(o,t+x,.16,'sine',N[i]*2,N[i]*2,.14);x+=.13+i*.021;}},
  llama(pos=null){const o=out(pos,pos?5:1,.34,.1);if(!o)return;const t=ac.currentTime;nz(o,t,.2,'lowpass',rand(900,1500),260,1);nz(o,t,.16,'bandpass',rand(300,480),160,.7,1);},
  cuerda(pos=null,arco=false){const o=out(pos,pos?6:1,.6,.2);if(!o)return;const t=ac.currentTime;tn(o,t,arco?.25:.16,'triangle',arco?205:310,90,.8);if(!arco)cerrojo(o,t+.012,1.3,.5);nz(o,t,.06,'bandpass',2600,900,.7,3);nz(o,t+.03,.25,'highpass',2500,5200,.12);},
  martillo(pos){const o=out(pos,14,.8,.6);if(!o)return;const t=ac.currentTime;nz(o,t,.05,'bandpass',3400,1800,1,3);tn(o,t,.5,'triangle',1240,1190,.4);tn(o,t,.35,'sine',2030,1980,.22);tn(o,t,.12,'sine',150,60,1);},
  // ladrido corto (fuerte: el de «te he visto») y gruñido al morder
  ladrido(pos,fuerte=false){const o=out(pos,fuerte?22:12,fuerte?.75:.5,.2);if(!o)return;const t=ac.currentTime,n=fuerte?2:1;for(let i=0;i<n;i++){const s=t+i*.2,f=rand(380,460);tn(o,s,.11,'sawtooth',f,f*.55,.34);tn(o,s,.1,'square',f*1.5,f*.8,.08);nz(o,s,.12,'bandpass',1300,700,.7,3);}},
  beep(h){const o=out(null,1,.3,.2);if(o)tn(o,ac.currentTime,h?.4:.12,'sine',h?1046:523,h?1046:523,.8);},
};
// estado del sonido, para poder comprobarlo desde las pruebas
// para la musica del menu (musica.js)
export const mesa=()=>ac&&ac.state==='running'?{ac,master:comp,verb}:null;
export const nodos=()=>({ac,comp});export const audioInfo=()=>{if(!ac)return{estado:'sin iniciar'};if(!an){an=ac.createAnalyser();an.fftSize=2048;master.connect(an);}const d=new Float32Array(2048);an.getFloatTimeDomainData(d);let m=0,nan=false;for(const v of d){if(!isFinite(v))nan=true;m=Math.max(m,Math.abs(v));}return{estado:ac.state,voces:cnt.n,pico:+m.toFixed(4),nan};};
