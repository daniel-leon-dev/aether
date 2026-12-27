// Granadas que no hacen daño: humo (tapa la vista) y cegadora (deslumbra a quien la mira). No hay en zombis: ahí esas teclas ya tienen otro uso.
import {THREE,clamp,smooth,rng} from './util.js';
import {puff} from './fx.js';
import {sfx} from './audio.js';

// r: número con el que viajan por wifi. t: segundos hasta que se abren
export const TACTICAS={
  humo:{n:'Humo',tecla:'G',r:4,t:1.7,color:'#8d99a6'},
  ciega:{n:'Cegadora',tecla:'X',r:5,t:1.5,color:'#e8e4d6'}
};
const HUMO={dura:14,abre:.9,cierra:2.5,radio:4.2,bocanadas:72,tapan:4,dentro:2,pegados:1.5};
const CIEGA={alcance:24,plena:8,dura:3.8,minimo:.12};
const NUBES=8;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),A=V(),B=V(),M=V(),FW=V();

let piezas;
export function modeloTactica(k){
  piezas||={
    bote:new THREE.CylinderGeometry(.03,.03,.12,14),banda:new THREE.CylinderGeometry(.0312,.0312,.022,14),
    tapa:new THREE.CylinderGeometry(.013,.02,.034,10),palanca:new THREE.BoxGeometry(.012,.085,.006),
    metal:new THREE.MeshStandardMaterial({color:'#30353b',metalness:.7,roughness:.4})
  };
  const q=piezas,g=new THREE.Group(),c=q[k]||=new THREE.MeshStandardMaterial({color:TACTICAS[k].color,metalness:.25,roughness:.55});
  const pon=(geo,m,x,y)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,0);g.add(o);};
  pon(q.bote,k==='humo'?c:q.metal,0,0);pon(q.banda,k==='humo'?q.metal:c,0,.025);pon(q.tapa,q.metal,0,.075);pon(q.palanca,q.metal,.034,.045);
  return g;
}

// una sola malla con todas las bocanadas; cada una mira siempre a la cámara
function malla(){
  const n=NUBES*HUMO.bocanadas,geo=new THREE.InstancedBufferGeometry(),plano=new THREE.PlaneGeometry(2,2);
  geo.index=plano.index;geo.setAttribute('position',plano.attributes.position);
  const sitio=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4).setUsage(THREE.DynamicDrawUsage),tono=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('sitio',sitio);geo.setAttribute('tono',tono);geo.instanceCount=0;
  const mat=new THREE.ShaderMaterial({uniforms:{t:{value:puff()},c:{value:V(.7,.72,.74)}},transparent:true,depthWrite:false,
    vertexShader:'attribute vec4 sitio;attribute vec3 tono;varying vec2 q;varying vec2 k;void main(){float s=sin(tono.z),o=cos(tono.z);q=mat2(o,s,-s,o)*position.xy*.5+.5;vec4 p=viewMatrix*vec4(sitio.xyz,1.);k=vec2(tono.x*smoothstep(.25,1.3,-p.z),tono.y+position.y*.05);p.xy+=position.xy*sitio.w;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform sampler2D t;uniform vec3 c;varying vec2 q;varying vec2 k;void main(){float m=texture2D(t,q).a,a=smoothstep(.02,.42,m)*k.x;if(a<.01)discard;gl_FragColor=vec4(c*(k.y+m*.1),a);}'});
  const o=new THREE.Mesh(geo,mat);
  // por encima de sombras, sangre y fogonazos del suelo, que si no delatarían a quien está detrás
  o.frustumCulled=false;o.renderOrder=1;return o;
}

export const Ta={
  start(g){
    g.nubes=[];g.humoM=null;const p=g.p;p.ciega=p.ciegaT=0;
    if(g.z)return;
    const o=g.humoM=malla(),c=new THREE.Color(g.def.fog[0]).convertLinearToSRGB();
    // el humo toma la luz del mapa: en los oscuros no brilla
    const l=Math.max(c.r,c.g,c.b),u=o.material.uniforms.c.value;u.set(c.r,c.g,c.b).lerp(M.set(l,l,l),.6).multiplyScalar(l>.6?.86/l:1.25);
    g.w.scene.add(o);
  },
  limpia(g){if(g.nubes)g.nubes.length=0;if(g.p)g.p.ciega=0;if(g.humoM)this.pinta(g);},
  // en la repetición de la baja el humo de ahora taparía lo que se quiere enseñar
  ve(g,si){if(g.humoM)g.humoM.visible=si;},
  tipo:r=>Object.keys(TACTICAS).find(k=>TACTICAS[k].r===r),
  lleva:g=>{const n=g.z?0:g.gear('granadas4')?2:1;return{humo:n,ciega:n};},
  estalla(g,k,p,by){if(k==='humo')this.humo(g,p);else this.destello(g,p,by);},

  // ---------- humo ----------
  humo(g,p){
    const W=g.w,cae=W.ray(p.x,p.y+.1,p.z,0,-1,0,12),y=isFinite(cae)?p.y+.1-cae:p.y,c=V(p.x,y+1.2,p.z),L=[];
    const techo=W.ray(p.x,y+.15,p.z,0,1,0,1.3);if(isFinite(techo))c.y=y+Math.max(.3,techo-.1);
    // sale del punto donde cae: en los dos ordenadores, la misma nube
    const az=rng(Math.round(p.x*50)*73856093^Math.round(p.z*50)*19349663);
    for(let i=0;i<HUMO.bocanadas;i++){
      // repartidas en espiral, para que no queden huecos
      const a=i*2.39996+az()*.5,h=1-2*(i+.5)/HUMO.bocanadas,q=Math.sqrt(1-h*h),d=HUMO.radio*Math.cbrt((i*.618034+az()*.15)%1);
      const x=Math.cos(a)*q,v=h*.62,z=Math.sin(a)*q,l=Math.hypot(x,v,z);
      // no cruza las paredes
      const s=Math.min(d*l,Math.max(0,W.ray(c.x,c.y,c.z,x/l,v/l,z/l,d*l+.5)-.5));
      L.push({x:x/l*s,y:Math.max(y+.45-c.y,v/l*s),z:z/l*s,r:1.5+az()*.6,g:az()*6.28,w:az()*.3-.15,t:.78+az()*.14});
    }
    g.nubes.push({c,L,t0:g.t});if(g.nubes.length>NUBES)g.nubes.shift();
    sfx.humo(p);
  },
  // cuánto está abierta la nube, de 0 a 1
  abierta(g,n){const t=g.t-n.t0;return Math.min(smooth(t/HUMO.abre),smooth((HUMO.dura-t)/HUMO.cierra));},
  // ¿hay humo bastante entre dos puntos para no verse? Cuenta las mismas bocanadas que se pintan.
  // Quien está metido en la nube tampoco se ve desde fuera, aunque esté en el borde; solo a un paso (pegados)
  tapa(g,a,b){
    if(!g.nubes?.length)return false;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);if(l<HUMO.pegados)return false;
    const x=dx/l,y=dy/l,z=dz/l;let n=0;
    for(const u of g.nubes){
      const t=g.t-u.t0,k=smooth(t/HUMO.abre);if(k<.35||smooth((HUMO.dura-t)/HUMO.cierra)<.25)continue;let ma=0,mb=0;
      const cx=u.c.x-a.x,cy=u.c.y-a.y,cz=u.c.z-a.z,m=clamp(cx*x+cy*y+cz*z,0,l);
      if((cx-x*m)**2+(cy-y*m)**2+(cz-z*m)**2>(HUMO.radio+1.6)**2)continue;
      for(const q of u.L){
        const px=cx+q.x*k,py=cy+q.y*k,pz=cz+q.z*k,s=px*x+py*y+pz*z,rr=(q.r*.85)**2;
        if(px*px+py*py+pz*pz<rr&&++ma>=HUMO.dentro||(px-dx)**2+(py-dy)**2+(pz-dz)**2<rr&&++mb>=HUMO.dentro)return true;
        if(s<.3||s>l-.3)continue;
        if((px-x*s)**2+(py-y*s)**2+(pz-z*s)**2<(q.r*.7)**2&&++n>=HUMO.tapan)return true;
      }
    }
    return false;
  },
  // ¿el humo le tapa a este bot a ese rival?
  oculto(g,e,o){return !!g.nubes?.length&&this.tapa(g,A.set(e.pos.x,e.pos.y+e.h-.18,e.pos.z),B.set(o.pos.x,o.pos.y+o.h*.66,o.pos.z));},

  // ---------- cegadora ----------
  // de 0 a 1 según la distancia y hacia dónde se mira; una pared o el humo la paran
  fuerza(g,e,p){
    A.set(e.pos.x,e.pos.y+(e.player?e.eye:e.h-.18),e.pos.z);const d=A.distanceTo(p);
    if(d>CIEGA.alcance)return 0;
    B.copy(p).setY(p.y+.15);if(!g.w.los(A,B)&&!g.w.los(A,B.setY(p.y+.6))||this.tapa(g,A,B))return 0;
    const cp=Math.cos(e.pitch||0);FW.set(-Math.sin(e.yaw)*cp,Math.sin(e.pitch||0),-Math.cos(e.yaw)*cp);
    const mira=d<.5?1:M.copy(p).sub(A).dot(FW)/d;
    const f=(.18+.82*smooth((mira+.15)/.75))*(1-.7*clamp((d-CIEGA.plena)/(CIEGA.alcance-CIEGA.plena),0,1));
    return f<CIEGA.minimo?0:f;
  },
  // a los compañeros no les afecta; a quien la tira, sí (menos a los bots, que saben apartar la vista)
  destello(g,p,by){
    let n=0,yo=0;
    for(const e of g.ents){
      if(!e.alive||e.z||e.tiro||e.prot>0||(e===by?!e.player:!g.enemies(by,e)))continue;
      const f=this.fuerza(g,e,p);if(!f)continue;
      if(e!==by)n++;
      if(e.player){yo=f;const s=CIEGA.dura*f;if(s>(e.ciega||0))e.ciega=e.ciegaT=s;}
      // la vida y la cabeza de los bots las lleva el anfitrión; el otro jugador se ciega en su propio juego
      else if(!e.rem&&!e.aj&&f>.25){e.ciega=Math.max(e.ciega||0,g.t+CIEGA.dura*f);Object.assign(e,{see:false,target:null,caza:null,cub:null,path:null,quieto:0,burst:0,seenT:0,last:e.last||e.pos.clone(),espera:e.ciega});}
    }
    g.fx.lamp(p,'#ffffff',160);g.fx.flash(p,false,4);
    for(let i=0;i<14;i++){const a=i/14*6.28;g.fx.spark.add(p.x,p.y+.1,p.z,Math.cos(a)*6,2+i%4,Math.sin(a)*6,2,2,1.8,1,.06,.35,9);}
    sfx.ciega(p,yo);
    if(by?.player&&n)g.ui.toast(n>1?n+' rivales cegados':'Rival cegado');
  },
  ciego:(g,e)=>!e.player&&e.ciega>g.t,
  // blanco de la pantalla, de 0 a 1: lleno al principio y luego se va aclarando
  blanco:p=>p.alive&&p.ciega>0?smooth(p.ciega/(p.ciegaT*.65))*Math.min(1,.35+p.ciegaT/2):0,
  // con la cámara dentro del humo también se nubla la pantalla
  bruma(g){
    let v=0;const c=g.cam.position;
    for(const n of g.nubes||[]){let k=0;const a=this.abierta(g,n);for(const q of n.L)if((n.c.x+q.x*a-c.x)**2+(n.c.y+q.y*a-c.y)**2+(n.c.z+q.z*a-c.z)**2<q.r*q.r)k++;v=Math.max(v,Math.min(1,k/7)*a);}
    return v*.6;
  },

  // ---------- cada fotograma ----------
  update(g,dt){
    const p=g.p;if(p.ciega>0)p.ciega=Math.max(0,p.ciega-dt);
    if(!g.humoM)return;
    for(let i=g.nubes.length;i--;)if(g.t-g.nubes[i].t0>HUMO.dura)g.nubes.splice(i,1);
    this.pinta(g);
  },
  pinta(g){
    const geo=g.humoM.geometry;if(!g.nubes.length&&!geo.instanceCount)return;
    const s=geo.attributes.sitio,o=geo.attributes.tono;let i=0;
    for(const n of g.nubes){
      const k=this.abierta(g,n),t=g.t-n.t0,r=smooth(t/HUMO.abre),f=smooth((HUMO.dura-t)/HUMO.cierra);
      for(const q of n.L){
        const b=Math.sin(t*.5+q.g)*.12;
        s.setXYZW(i,n.c.x+q.x*r+b,n.c.y+q.y*r+b*.5,n.c.z+q.z*r-b,q.r*(.3+.7*r)*(1.25-.25*f));
        o.setXYZ(i++,Math.min(1,t*6)*f*.92,q.t+clamp(q.y/9,-.12,.14),q.g+t*q.w);
      }
    }
    geo.instanceCount=i;s.needsUpdate=o.needsUpdate=true;
  }
};
