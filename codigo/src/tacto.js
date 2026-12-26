// Tacto del arma en primera persona: retroceso con muelles, humo en la boca e inspeccion. Solo es imagen: no cambia adonde va la bala
import {THREE,clamp,smooth} from './util.js';
import {canvasTex} from './textures.js';
let hu;const humo=()=>hu||(hu=canvasTex(128,128,g=>{for(let i=0;i<26;i++){const a=Math.random()*6.28,d=Math.random()*30,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=14+Math.random()*20,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.13)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,128,128);}}));
// muelle amortiguado: vuelve a cero pasandose un poco, como un brazo
class Muelle{constructor(k,c){this.k=k;this.c=c;this.x=0;this.v=0;}paso(dt){for(let n=Math.max(1,Math.ceil(dt/.008)),h=dt/n,i=0;i<n;i++){this.v+=(-this.k*this.x-this.c*this.v)*h;this.x+=this.v*h;}return this.x;}}
export class Tacto{
  constructor(vm){this.z=new Muelle(520,30);this.rx=new Muelle(300,20);this.ry=new Muelle(230,17);this.rz=new Muelle(210,15);this.y=new Muelle(330,22);this.cal=0;this.insp=0;this.H=[];this.hi=0;this.ht=0;
    for(let i=0;i<14;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:humo(),color:'#c9ccd0',transparent:true,opacity:0,depthWrite:false}));s.visible=false;s.userData.keep=1;vm.add(s);this.H.push({s,l:0,v:new THREE.Vector3()});}}
  limpia(){for(const m of[this.z,this.rx,this.ry,this.rz,this.y])m.x=m.v=0;this.insp=0;this.cal=0;}
  // fuerza segun el arma; apuntando y agachado se nota menos. El primer tiro golpea mas que los de una rafaga
  dispara(s,ads,agachado){const f=clamp(.55+s.rec*.42,.6,2.3)*(s.auto?.8:1.12)*(1-ads*.42)*(agachado?.85:1),r=()=>Math.random()*2-1;this.z.v+=.95*f;this.y.v+=.13*f*(1-ads*.7);this.rx.v+=1.25*f*(1-ads*.62);this.ry.v+=r()*.62*f*(1-ads*.5);this.rz.v+=(r()*.9+.25)*.95*f;this.insp=0;this.cal=Math.min(1.6,this.cal+.09+s.rec*.05);}
  inspecciona(){if(this.insp<=0)this.insp=1;}
  // H: grupo del arma; m: boca en coordenadas del arma; o: {quieto} apuntando, recargando... corta la inspeccion
  aplica(dt,H,ad,quieto){H.position.z+=clamp(this.z.paso(dt),-.03,.075);H.position.y+=clamp(this.y.paso(dt),-.02,.03);H.rotation.x+=clamp(this.rx.paso(dt),-.12,.22);H.rotation.y+=clamp(this.ry.paso(dt),-.1,.1);H.rotation.z+=clamp(this.rz.paso(dt),-.16,.16);
    if(this.insp>0){this.insp-=dt/3.4;if(quieto)this.insp=Math.min(this.insp,this.insp>.12?.12:this.insp);const t=1-this.insp,e=smooth(t/.16)*smooth((1-t)/.14),g=smooth((t-.4)/.2);H.position.x-=e*.075;H.position.y+=e*(.075-g*.02);H.position.z+=e*.02;H.rotation.y+=e*(.95-g*2.15);H.rotation.x+=e*(.22+Math.sin(t*9)*.03);H.rotation.z+=e*(-.35+g*1.05);}}
  // hilos de humo: salen al parar de disparar, mas cuanto mas caliente este el cañon
  humea(dt,boca,hace,luz){this.cal=Math.max(0,this.cal-dt*.33);if(this.cal>.22&&hace>.07&&hace<1.7){this.ht-=dt;if(this.ht<=0){this.ht=.055;const h=this.H[this.hi=(this.hi+1)%14];h.l=1;h.s.position.copy(boca);h.v.set((Math.random()-.5)*.035,.11+Math.random()*.05,-.02);h.s.material.rotation=Math.random()*6;}}
    for(const h of this.H){if(h.l<=0){h.s.visible=false;continue;}h.l-=dt*.95;h.s.visible=h.l>0;h.s.position.addScaledVector(h.v,dt);h.s.scale.setScalar(.022+(1-h.l)*.085);h.s.material.opacity=Math.max(0,h.l)*Math.min(1,(1-h.l)*7)*.2*Math.min(1,this.cal+.35);h.s.material.color.setScalar(.35+luz*.5);}}
}
