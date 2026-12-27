// Vida ambiental de la isla del battle royale: bandadas de pajaros, humo en las chimeneas,
// polen y polvo en el aire y sonido de campo (viento suave y pajaros). Todo es adorno: no choca
// con nada y cada ordenador lo hace por su cuenta.
import * as THREE from 'three';
import {mesa} from './audio.js';

const PISO=3.2;
// punta de la chimenea de una casa del pueblo (la misma cuenta que ciudadela() en isla.js)
function chimenea(e){const w=e.tipo==='casa'?10:12,d=e.tipo==='casa'?8:10,R=Math.min(2.2,d*.24),hd=d/2+.5,lx=w/2-1.9,lz=-d/2*.42,top=2*PISO+R*(1-Math.abs(lz)/hd)+.95;
  const r=e.r&3,a=r===0?[lx,lz]:r===1?[lz,-lx]:r===2?[-lx,-lz]:[-lz,lx];return[e.x+a[0],e.y+top,e.z+a[1]];}

// mancha redonda y suave para el humo y las motas
function mancha(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.45,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}

export function montaAmbiente(w){
  const G=w.gen,S=w.scene,tex=mancha(),h=(x,z)=>G.alto(x,z);
  // ---------- pajaros: bandadas que dan vueltas cerca del jugador ----------
  const ave=new THREE.BufferGeometry();ave.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.25,-.9,.18,-.1,0,0,-.2, 0,0,.25,0,0,-.2,.9,.18,-.1],3));ave.computeVertexNormals();
  const NB=5,PB=9,aves=new THREE.InstancedMesh(ave,new THREE.MeshBasicMaterial({color:0x22262b,side:THREE.DoubleSide,fog:true}),NB*PB);aves.frustumCulled=false;S.add(aves);
  const bandas=[...Array(NB)].map((_,i)=>({x:1e9,z:0,r:30+i*9,a:Math.random()*6.28,v:(.18+Math.random()*.12)*(i%2?1:-1),alt:28+Math.random()*30,f:Math.random()*9,
    o:[...Array(PB)].map(()=>[(Math.random()-.5)*14,(Math.random()-.5)*5,(Math.random()-.5)*14,Math.random()*6])}));
  const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),SC=new THREE.Vector3();
  // ---------- humo de chimeneas ----------
  const chim=G.edificios.filter(e=>e.pueblo>=0&&(e.tipo==='casa'||e.tipo==='casagrande')&&(e.id*2654435761>>>0)%3===0).map(chimenea);
  const NE=22,PE=12,NP=NE*PE,hp=new Float32Array(NP*3),hc=new Float32Array(NP*4),gh=new THREE.BufferGeometry();
  gh.setAttribute('position',new THREE.BufferAttribute(hp,3));gh.setAttribute('color',new THREE.BufferAttribute(hc,4));
  const humo=new THREE.Points(gh,new THREE.PointsMaterial({size:7.5,map:tex,vertexColors:true,transparent:true,depthWrite:false,sizeAttenuation:true,fog:true}));humo.frustumCulled=false;S.add(humo);
  let activas=[],buscaT=0;
  // ---------- polen y polvo alrededor del jugador ----------
  const NM=260,mp=new Float32Array(NM*3),mv=[],gm=new THREE.BufferGeometry();gm.setAttribute('position',new THREE.BufferAttribute(mp,3));
  for(let i=0;i<NM;i++){mp.set([(Math.random()-.5)*60,Math.random()*9,(Math.random()-.5)*60],i*3);mv.push(Math.random()*6.28);}
  const motas=new THREE.Points(gm,new THREE.PointsMaterial({size:.09,map:tex,color:0xfff3d0,transparent:true,opacity:.65,depthWrite:false,sizeAttenuation:true}));motas.frustumCulled=false;S.add(motas);
  let base=null;
  // ---------- sonido de campo ----------
  let canto=2,rafaga=null;
  const pio=(ac,out,d)=>{// trino corto: dos o tres notas que suben y bajan
    const t=ac.currentTime,g=ac.createGain(),pan=ac.createStereoPanner?ac.createStereoPanner():null;g.gain.value=0;(pan?(g.connect(pan),pan.connect(out),pan.pan.value=Math.random()*1.6-.8):g.connect(out));
    const n=2+(Math.random()*3|0),f0=2400+Math.random()*1800,vol=.05*d;for(let i=0;i<n;i++){const o=ac.createOscillator(),s=t+i*.11;o.type='sine';o.frequency.setValueAtTime(f0*(1+i*.08),s);o.frequency.exponentialRampToValueAtTime(f0*(1.25+Math.random()*.3),s+.07);o.connect(g);o.start(s);o.stop(s+.09);
      g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(vol,s+.015);g.gain.linearRampToValueAtTime(0,s+.09);}};
  w.ambiente={humo,aves,chim,activas:()=>activas};
  let ult=performance.now();
  return (cam,juego)=>{const now=performance.now(),dt=Math.min(.1,(now-ult)/1000),t=now/1000;ult=now;const cx=cam.x,cz=cam.z,suelo=h(cx,cz);
    // pajaros
    let k=0;for(const b of bandas){if(Math.hypot(b.x-cx,b.z-cz)>650){const a=Math.random()*6.28,r=120+Math.random()*260;b.x=cx+Math.cos(a)*r;b.z=cz+Math.sin(a)*r;b.y=Math.max(h(b.x,b.z),2)+b.alt;}
      b.a+=b.v*dt;const bx=b.x+Math.cos(b.a)*b.r,bz=b.z+Math.sin(b.a)*b.r,dir=b.a+(b.v>0?Math.PI/2:-Math.PI/2);
      for(const o of b.o){const ox=o[0]+Math.sin(t*.7+o[3])*2,oy=o[1]+Math.sin(t*.9+o[3]*2)*1.2,oz=o[2]+Math.cos(t*.6+o[3])*2,ala=Math.sin(t*(9+o[3])+o[3]*4);
        P.set(bx+ox,b.y+oy,bz+oz);Q.setFromEuler(E.set(0,-dir,Math.sin(t+o[3])*.15));SC.set(1,ala>.2?1:-.6+ala,1);M.compose(P,Q,SC);aves.setMatrixAt(k++,M);}}
    aves.instanceMatrix.needsUpdate=true;
    // humo: las 22 chimeneas mas cercanas, cada 2 s
    if((buscaT-=dt)<=0){buscaT=2;activas=chim.map(c=>[Math.hypot(c[0]-cx,c[2]-cz),c]).filter(q=>q[0]<700).sort((a,b)=>a[0]-b[0]).slice(0,NE).map(q=>q[1]);}
    for(let e=0;e<NE;e++){const c=activas[e];for(let i=0;i<PE;i++){const j=e*PE+i;if(!c){hc[j*4+3]=0;continue;}const vida=((t*.16+i/PE+e*.37)%1),sube=vida*9,deriva=vida*vida*7;
      hp[j*3]=c[0]+deriva+Math.sin(t*.8+i)*.4*vida;hp[j*3+1]=c[1]+sube;hp[j*3+2]=c[2]+deriva*.4;const gris=.5+vida*.3;hc[j*4]=hc[j*4+1]=gris;hc[j*4+2]=gris*1.03;hc[j*4+3]=Math.min(1,vida*5)*(1-vida)**.8*.9;}}
    gh.attributes.position.needsUpdate=gh.attributes.color.needsUpdate=true;
    // motas: siguen al jugador cuando esta en el suelo
    const enSuelo=cam.y-suelo<12;motas.visible=enSuelo;
    if(enSuelo){if(!base||Math.hypot(base.x-cx,base.z-cz)>30)base={x:cx,z:cz};for(let i=0;i<NM;i++){let x=mp[i*3]+Math.sin(t*.3+mv[i])*.25*dt+.35*dt,y=mp[i*3+1]+Math.sin(t*.5+mv[i]*2)*.2*dt,z=mp[i*3+2]+Math.cos(t*.25+mv[i])*.25*dt;
        const rx=base.x+x-cx;if(rx>30)x-=60;if(rx<-30)x+=60;const rz=base.z+z-cz;if(rz>30)z-=60;if(rz<-30)z+=60;mp[i*3]=x;mp[i*3+1]=y>9?0:y;mp[i*3+2]=z;}
      motas.position.set(base.x,suelo-.5,base.z);gm.attributes.position.needsUpdate=true;}
    // sonido: pajaros de vez en cuando lejos de los pueblos, y una brisa suave
    const m=juego&&mesa();if(!m)return;
    const enPueblo=G.pueblos.some(p=>Math.hypot(p.x-cx,p.z-cz)<p.R*1.1),cerca=enSuelo?1:0;
    if((canto-=dt)<=0){canto=2.5+Math.random()*6;if(cerca&&!enPueblo)pio(m.ac,m.master,.7+Math.random()*.6);}
    if(!rafaga){const s=m.ac.createBufferSource(),n=m.ac.sampleRate*2,b=m.ac.createBuffer(1,n,m.ac.sampleRate),d=b.getChannelData(0);let u=0;for(let i=0;i<n;i++){u=u*.985+(Math.random()*2-1)*.015;d[i]=u*6;}
      s.buffer=b;s.loop=true;const f=m.ac.createBiquadFilter();f.type='lowpass';f.frequency.value=520;const g=m.ac.createGain();g.gain.value=0;s.connect(f);f.connect(g);g.connect(m.master);s.start();const r={g,f,s,ult:now};rafaga=r;
      // si se deja de llamar (fin de partida, menu), la brisa se apaga sola
      const vigia=setInterval(()=>{if(performance.now()-r.ult>1500){clearInterval(vigia);try{r.s.stop();}catch{}r.g.disconnect();if(rafaga===r)rafaga=null;}},1000);}
    rafaga.ult=now;
    const vol=cerca?.05+.035*Math.sin(t*.21)*Math.sin(t*.13):0;rafaga.g.gain.setTargetAtTime(Math.max(0,vol),m.ac.currentTime,.6);};
}
