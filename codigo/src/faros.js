// Faros de zombis: columnas de luz que se ven desde todo el mapa sobre la caja misteriosa, las mejoras, las armas,
// la munición y las bocas de metro que bajan a La Forja, y sus iconos con la distancia (tecla G).
import {THREE,clamp} from './util.js';
import {S,save} from './save.js';
import {WEAPONS} from './weapons.js';
import {MEJ,BOCAS} from './zombis.js';
const CAJA='#4a9dff',FORJA='#a98bff',MUN='#8fd16a',ARMA='#ffcf6b';
const ICONO={sen:'<path d="M17 2l1 1.500L12 7h9v13H3V7h6l8-5zM8 10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm6 .5v2h5v-2zm0 4v2h5v-2z"/>',doble:'<path d="M4 4h7v16H4zm9 0h7v16h-7z"/>',punteria:'<path d="M11 1h2v4a7 7 0 0 1 6 6h4v2h-4a7 7 0 0 1-6 6v4h-2v-4a7 7 0 0 1-6-6H1v-2h4a7 7 0 0 1 6-6zm1 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>',chispa:'<path d="M13 2 5 13h6l-2 9 9-12h-6z"/>',trampa:'<path d="M3 3h3v18H3zm15 0h3v18h-3zM7 7l4 4 2-3 4 4-4 4-2-3-4 4 2-5z"/>',caja:'<b>?</b>',forja:'<path d="M3 8h13c0 3-3 5-6 5v3h3v3H5v-3h3v-3C5 13 3 11 3 8zm14 0h4v2h-4z"/>',mun:'<path d="M5 20V10l2-5 2 5v10zm5 0V10l2-5 2 5v10zm5 0V10l2-5 2 5v10z"/>',arma:'<path d="M2 8h19v4h-6l-1 2h-3l-2 6H5l1-8H2z"/>',vida:'<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>',pies:'<path d="M13 2 5 13h6l-2 9 9-12h-6z"/>',manos:'<path d="M12 4a8 8 0 1 1-7.4 5l2.6 1A5.200 5.200 0 1 0 12 6.800V10L6.500 5.500 12 1z"/>',otra:'<path d="M12 21 4 12.500C1 9 3 4 7 4c2.300 0 4 1.500 5 3 1-1.500 2.700-3 5-3 4 0 6 5 3 8.500z"/>'};
const svg=k=>k==='caja'?ICONO.caja:`<svg viewBox="0 0 24 24">${ICONO[k]||ICONO.arma}</svg>`;
// columna: se ensancha con la distancia para que nunca quede mas fina que unos pixeles
const GEO=new THREE.CylinderGeometry(1,1,1,20,1,true).translate(0,.5,0);
function columna(c,alto,ancho,fuerza,T){const m=new THREE.Mesh(GEO,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)},K:{value:0},T,A:{value:new THREE.Vector3(ancho,alto,fuerza)}},
  vertexShader:'uniform vec3 A;varying float y,f,d;void main(){vec3 o=modelMatrix[3].xyz;d=distance(cameraPosition.xz,o.xz);y=position.y;float r=A.x*(.7+.5*y)*max(1.,d*.03);vec3 w=o+vec3(position.x*r,position.y*A.y,position.z*r);vec2 e=normalize(cameraPosition.xz-w.xz);f=abs(dot(normalize(position.xz),e));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader:'uniform vec3 c,A;uniform float K,T;varying float y,f,d;void main(){float p=.86+.14*sin(y*A.y*.55-T*3.2);float a=(f*f*.42+pow(f,9.)*.5)*pow(1.-y,1.5)*A.z*K*p*smoothstep(1.5,9.,d)*mix(.42,1.,smoothstep(6.,26.,d));gl_FragColor=vec4(mix(c,vec3(1.),pow(f,12.)*.3)*a,1.);}'}));m.frustumCulled=false;m.userData.keep=1;m.renderOrder=3;return m;}
// los dos brazos de luz que giran sobre la caja, como la linterna de un faro
function giro(c){const g=new THREE.CylinderGeometry(.12,1,1,18,1,true).translate(0,-.5,0).rotateZ(Math.PI/2),o=new THREE.Group(),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(c)},K:{value:0}},
  vertexShader:'varying float l,f;void main(){l=uv.y;vec4 w=modelMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelMatrix)*vec3(0.,position.y,position.z));f=abs(dot(n,normalize(cameraPosition-w.xyz)));gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform vec3 c;uniform float K;varying float l,f;void main(){gl_FragColor=vec4(c*f*f*l*l*.34*K,1.);}'});
  for(const s of[0,Math.PI]){const q=new THREE.Mesh(g,m);q.scale.set(26,2.3,2.3);q.rotation.y=s;q.frustumCulled=false;o.add(q);}o.userData.m=m;return o;}
const v=new THREE.Vector3();
export const Fa={
  empieza(g){const T={value:0},L=[],s=g.w.scene,pon=(k,q,x,y,z,zn,c,al,an,fu,n,ver)=>{const m=columna(c,al,an,fu,T);m.position.set(x,y,z);s.add(m);L.push({k,q,m,zn,c,n,ver,o:new THREE.Vector3(x,y+(k==='forja'?2.600:1.700),z),a:0});};
    this.quita(g);
    for(const q of g.w.puestos){if(q.t==='forja')for(const[a,b,e,f]of BOCAS)pon('forja',q,(a+b)/2,0,(e+f)/2,'metro',FORJA,34,.55,.9,'La Forja','fuera');
      if(q.t==='forja'){pon('forja',q,q.x,q.y,q.z,'metro',FORJA,3,.4,0,'La Forja','metro');continue;}
      if(q.t==='caja')continue;const c=q.t==='mej'?MEJ[q.id].c:q.t==='mun'?MUN:q.t==='sen'?'#ff8a6a':ARMA;pon(q.t==='mej'?q.id:q.t,q,q.x,q.y,q.z,q.zn,c,q.y<0?3:q.t==='arma'?17:27,q.t==='arma'?.32:.42,q.y<0?0:q.t==='arma'?.6:.85,q.t==='mej'?MEJ[q.id].n:q.t==='mun'?'Munición':q.t==='sen'?'Radios trampa':WEAPONS[q.id].name,q.y<0?'metro':'');}
    for(const t of g.w.trampas||[])pon('trampa',null,t.x,0,t.z,'centro','#7fd0ff',11,.22,.5,'Trampa','');
    pon('caja',null,0,0,0,null,CAJA,60,.7,1.4,'Caja misteriosa','');const caja=L.at(-1);caja.gi=giro(CAJA);s.add(caja.gi);
    let d=document.querySelector('#faros');if(!d){d=document.createElement('div');d.id='faros';document.querySelector('#hud').prepend(d);}
    d.innerHTML='';for(const f of L){const e=f.e=document.createElement('div');e.style.setProperty('--c',f.c);e.innerHTML=`<i>${svg(f.k)}</i><span></span>`;f.tx=e.lastChild;d.append(e);}
    g.faros={T,L,d,t:0};},
  quita(g){if(g.faros){g.faros.d.innerHTML='';g.faros=null;}},
  cambia(g){if(!g.z)return;S.set.faros=S.set.faros===0?1:0;save();g.ui.toast(S.set.faros?'Iconos de los puestos: sí':'Iconos de los puestos: no · la luz de los faros sigue');},
  paso(g,dt){const F=g.faros;if(!F)return;F.T.value=g.t;const z=g.z,p=g.p,bajo=p.pos.y<-2,W=innerWidth,H=innerHeight,cam=g.cam,ver=S.set.faros!==0&&p.alive&&!g.killcam.clip&&g.state==='play',pocas=p.st&&!p.st.rocket&&p.am[p.slot]&&p.am[p.slot].r<p.st.mag;cam.updateMatrixWorld();
    // de las bocas de metro solo lleva icono la mas cercana
    let boca=null,bd=1e9;for(const f of F.L)if(f.ver==='fuera'){const d=f.o.distanceTo(p.pos);if(d<bd){bd=d;boca=f;}}
    for(const f of F.L){let on=f.k==='caja'?true:z.abre.has(f.zn);
      if(f.k==='caja'){const c=z.caja,q=c.q;f.m.position.set(q.x,q.y+.6,q.z);f.o.set(q.x,q.y+2.900,q.z);on=c.st!=='huye'&&z.abre.has(q.zn);f.gi.position.set(q.x,q.y+15,q.z);f.gi.rotation.y=g.t*.8;}
      if(f.k==='mun'&&pocas)f.m.material.uniforms.A.value.z=1.3+Math.sin(g.t*6)*.5;else if(f.k==='mun')f.m.material.uniforms.A.value.z=.85;
      const comprado=f.q&&f.q.t==='mej'&&z.per[f.q.id];f.a+=clamp((on&&!comprado?1:0)-f.a,-dt*1.4,dt*1.4);f.m.material.uniforms.K.value=f.a;f.m.visible=f.a>.01&&!bajo&&f.m.material.uniforms.A.value.z>0;if(f.gi){f.gi.visible=f.m.visible;f.gi.userData.m.uniforms.K.value=f.a;}
      // icono: la caja, la Forja y la municion siempre; el resto, de cerca o si te llega el dinero
      const d=v.copy(f.o).sub(p.pos).length();let o=0;
      if(ver&&f.a>.5&&(f.ver==='metro')===(bajo&&f.ver!=='')&&(f.ver!=='fuera'||f===boca)&&!(bajo&&f.ver===''&&f.k!=='caja')){const fijo=f.k==='caja'||f.k==='forja'||f.k==='mun';if(d>9&&(fijo||d<34))o=fijo?.92:clamp((34-d)/8,0,.8);
        v.copy(f.o).project(cam);let x=v.x,y=v.y;if(v.z>1)o=0;else if(Math.abs(x)>.97||Math.abs(y)>.95)o=0;else{const X=(x*.5+.5)*W,Y=(.5-y*.5)*H,c=Math.hypot(X-W/2,Y-H/2)/H;o*=clamp((c-.03)*9,.22,1);f.e.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.15-d*.007,.72,1).toFixed(2)})`;const tx=Math.round(d)+' m';if(f.tx.textContent!==tx)f.tx.textContent=tx;}}
      const q=o.toFixed(2);if(f.op!==q){f.op=q;f.e.style.opacity=q;f.e.style.visibility=o?'visible':'hidden';}}}
};
