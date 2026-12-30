import {sombraPersonajes} from './sombras.js';
import {GEO_Q,edificio} from './edificios-q.js';
import {THREE,clamp,rng} from './util.js';
import {pbr,texturaDesgaste,tileOf,glowTex} from './textures.js';
import {freno} from './materiales.js';
export const STEP=.55;
const CRZ=[];
const C4=4; // celda de la rejilla de colisiones
const PI2=Math.PI/2;
export class World{
  constructor(def,quality){
    this.def=def;this.half=def.half;this.q=quality;this.barrels=new Set();this.boxes=[];this.groups={};this.lights=[];this.glows=[];this.anim=[];this.bases=null;this.vis=[];this.doors=[];
    this.scene=new THREE.Scene();this.T=[{x:0,z:0,r:0,y:0}];this.rnd=rng(def.seed||7);
  }
  push(x,z,r=0,y=0){const p=this.T[this.T.length-1],q=this.tp(x,z,p);this.T.push({x:q[0],z:q[1],r:(p.r+r)&3,y:p.y+y});}
  pop(){this.T.pop();}
  tp(x,z,t=this.T[this.T.length-1]){const r=t.r;const a=r===0?[x,z]:r===1?[z,-x]:r===2?[-x,-z]:[-z,x];return[a[0]+t.x,a[1]+t.z];}
  // caja: centro x,z y base y. o: tint, nc (sin colision), nv (invisible)
  B(x,y,z,w,h,d,mat='adobe',o={}){
    const t=this.T[this.T.length-1],[X,Z]=this.tp(x,z);if(t.r&1)[w,d]=[d,w];y+=t.y;
    const b={x0:X-w/2,y0:y,z0:Z-d/2,x1:X+w/2,y1:y+h,z1:Z+d/2,m:o.fijo?'':mat,hueco:o.hueco,esc:o.esc};
    if(!o.nc)this.boxes.push(b);if(!o.nv){const k=mat+(o.tint||'')+(o.nc?1:0),q=this.eps||(this.eps=new Map());if(!q.has(k))q.set(k,q.size);const e=(o.nc?.004:0)+(q.get(k)%9)*.0014,c={x0:b.x0-e,y0:b.y0-(y>.03?e:0),z0:b.z0-e,x1:b.x1+e,y1:b.y1+(h>.1?e:0),z1:b.z1+e};this.faces(c,mat,o);this.vis.push([c,mat,o.tint]);}return b;}
  grp(m){return this.groups[m]||(this.groups[m]={p:[],n:[],u:[],c:[],i:[],far:[]});}
  faces(b,mat,o){
    const g=this.grp(mat),k=1/tileOf(mat),t=lum(mat,o.tint),F=[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]],lo=[b.x0,b.y0,b.z0],hi=[b.x1,b.y1,b.z1],seg=o.seg||1.1;
    for(const[ax,s]of F){
      if(ax===1&&s<0&&b.y0<=.02&&!o.techo)continue;
      const ua=ax===0?2:0,va=ax===1?2:1,lu=hi[ua]-lo[ua],lv=hi[va]-lo[va],nu=clamp(Math.ceil(lu/seg),1,80),nv=clamp(Math.ceil(lv/seg),1,80),base=g.p.length/3,n=[0,0,0];n[ax]=s;
      for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=[0,0,0];p[ax]=s>0?hi[ax]:lo[ax];p[ua]=lo[ua]+lu*i/nu;p[va]=lo[va]+lv*j/nv;g.p.push(p[0],p[1],p[2]);g.n.push(n[0],n[1],n[2]);g.u.push(p[ua]*k,(ax===1?-p[va]:p[va])*k);g.c.push(t[0],t[1],t[2]);}
      const flip=(ax===0?-1:ax===1?-1:1)*s<0;
      for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=base+j*(nu+1)+i,c=a+nu+1;flip?g.i.push(a,c,a+1,a+1,c,c+1):g.i.push(a,a+1,c,a+1,c+1,c);}
    }}
  // geometria decorativa sin colision
  G(geo,x,y,z,mat='blanco',o={}){
    const t=this.T[this.T.length-1],[X,Z]=this.tp(x,z),m=new THREE.Matrix4(),e=new THREE.Euler(o.rx||0,(o.ry||0)+t.r*Math.PI/2,o.rz||0,'YXZ'),s=o.s||[1,1,1];
    m.compose(new THREE.Vector3(X,y+t.y,Z),new THREE.Quaternion().setFromEuler(e),new THREE.Vector3(...s));
    geo=geo.clone().applyMatrix4(m);const g=this.grp(mat),base=g.p.length/3,P=geo.attributes.position,Nn=geo.attributes.normal,U=geo.attributes.uv,c=lum(mat,o.tint),k=1/tileOf(mat);
    for(let i=0;i<P.count;i++){const px=P.getX(i),py=P.getY(i),pz=P.getZ(i),nx=Nn.getX(i),ny=Nn.getY(i),nz=Nn.getZ(i);g.p.push(px,py,pz);g.n.push(nx,ny,nz);
      if(o.uv&&U)g.u.push(U.getX(i)*o.uv[0],U.getY(i)*o.uv[1]);else if(Math.abs(ny)>.7)g.u.push(px*k,-pz*k);else if(Math.abs(nx)>Math.abs(nz))g.u.push(pz*k,py*k);else g.u.push(px*k,py*k);
      if(o.col)g.c.push(o.col[i*3]*c[0],o.col[i*3+1]*c[1],o.col[i*3+2]*c[2]);else g.c.push(c[0],c[1],c[2]);}
    if(geo.index)for(let i=0;i<geo.index.count;i++)g.i.push(base+geo.index.getX(i));else for(let i=0;i<P.count;i++)g.i.push(base+i);
    if(o.box){const bb=new THREE.Box3().setFromBufferAttribute(P);this.boxes.push({x0:bb.min.x,y0:bb.min.y,z0:bb.min.z,x1:bb.max.x,y1:bb.max.y,z1:bb.max.z,m:mat});}}
  light(x,y,z,col,int=1,range=9,glow=1){const[X,Z]=this.tp(x,z);y+=this.T[this.T.length-1].y;const c=new THREE.Color(col);int*=this.def.lamp||1;this.lights.push({x:X,y,z:Z,r:c.r*int,g:c.g*int,b:c.b*int,range});if(glow)this.glows.push({x:X,y,z:Z,c,s:glow});}
  // muro con huecos. eje x: va de x a x+len en z ; eje z: idem. op: [centro,ancho,base,alto]
  wall(ax,x,z,len,h,t,op=[],mat,y=0,o={}){
    const put=(a,b,y0,y1)=>{if(b-a<.01||y1-y0<.01)return;const c=(a+b)/2;ax==='x'?this.B(x+c,y+y0,z,b-a,y1-y0,t,mat,o):this.B(x,y+y0,z+c,t,y1-y0,b-a,mat,o);const S=(yy,hh,e,q)=>ax==='x'?this.B(x+c,y+yy,z,b-a+.02,hh,t+e,'piedra',{nc:1,tint:q}):this.B(x,y+yy,z+c,t+e,hh,b-a+.02,'piedra',{nc:1,tint:q});if(o.plinth&&y0===0&&y1>.8)S(0,.38,.09,o.plinth);if(o.corn&&y1>h-.01&&h>2)S(h-.15,.13,.13,o.corn);};
    let at=0;for(const[c,w,b0,hh]of[...op].sort((p,q)=>p[0]-q[0])){put(at,c-w/2,0,h);put(c-w/2,c+w/2,0,b0);put(c-w/2,c+w/2,b0+hh,h);at=c+w/2;if(b0<.1&&hh>1.8){const q=ax==='x'?this.tp(x+c,z):this.tp(x,z+c),R=this.T[this.T.length-1];this.doors.push({x:q[0],z:q[1],y:R.y+y+b0,w,h:hh,nx:(ax==='x')===!(R.r&1)?0:1});}
      if((this.def.mode==='zom'&&y<4||this.vidrios)&&(b0>.5&&hh>1||o.vidrio&&b0>.2&&hh>.8)){
        const [X,Z]=ax==='x'?this.tp(x+c,z):this.tp(x,z+c),r=this.T.at(-1);
        (this.ventanas??=[]).push({x:X,y:r.y+y+b0+hh/2,z:Z,w,h:hh,giro:(ax==='z')!==!!(r.r&1)});
      }
      if(o.frame){const fr=(a,b,y0,y1)=>{const m=(a+b)/2;ax==='x'?this.B(x+m,y+y0,z,b-a,y1-y0,t+.12,o.frame,{nc:1,tint:o.ftint}):this.B(x,y+y0,z+m,t+.12,y1-y0,b-a,o.frame,{nc:1,tint:o.ftint});};
        fr(c-w/2-.12,c+w/2+.12,b0+hh,b0+hh+.16);if(b0>.1)fr(c-w/2-.12,c+w/2+.12,b0-.1,b0);else{fr(c-w/2-.12,c-w/2,b0,b0+hh);fr(c+w/2,c+w/2+.12,b0,b0+hh);}}
      if(o.shut&&b0>.5)for(const s of[-1,1]){const q=o.out*(t/2+.05),k=c+s*(w/2+.12+w*.24);if(k-w*.24<.1||k+w*.24>len-.1)continue;for(const[yy,h2,e]of[[0,hh,0],[.1,hh*.36,.025],[hh*.54,hh*.36,.025]])ax==='x'?this.B(x+k,y+b0+yy,z+q+Math.sign(q)*e,w*(e?.36:.48),h2,.05,'madera',{nc:1,tint:e?o.shut.map(v=>v*.75):o.shut}):this.B(x+q+Math.sign(q)*e,y+b0+yy,z+k,.05,h2,w*(e?.36:.48),'madera',{nc:1,tint:e?o.shut.map(v=>v*.75):o.shut});}}
    put(at,len,0,h);}
  stairs(x,z,dir,w,rise,steps,run,mat,y=0,o={}){ // sube hacia dir: 0 +x,1 -z,2 -x,3 +z ; x,z = pie
    this.push(x,z,dir);{const t=this.T[this.T.length-1],L=run*steps;(this.escaleras||(this.escaleras=[])).push({pie:this.tp(-.7,0),arriba:this.tp(L+.7,0),y:t.y+y,sube:rise,w});}
    for(let i=0;i<steps;i++){const h=rise*(i+1)/steps;o.open?this.B(run*(i+.5),y+h-.12,0,run+.02,.12,w,mat,o):this.B(run*(i+.5),y,0,run,h,w,mat,{...o,esc:1});}this.pop();}
  // casa de w x d, planta baja + arriba (habitacion o terraza). f1/f2: huecos por lado {n,s,e,w}
  house(w,d,o){
    const H=o.h||3.3,t=.35,m=o.mat,fr={frame:o.frame,ftint:o.ftint,tint:o.tint,plinth:o.plinth,corn:o.corn},f1=o.f1||{},f2=o.f2||{},w2=w/2,d2=d/2,MD=[.62,.5,.4];
    const ring=(y,h,f,sh)=>{const q=k=>({...fr,out:k,shut:sh&&o.shut});this.wall('x',-w2,-d2+t/2,w,h,t,f.n||[],m,y,q(-1));this.wall('x',-w2,d2-t/2,w,h,t,f.s||[],m,y,q(1));this.wall('z',-w2+t/2,-d2+t,d-2*t,h,t,f.w||[],m,y,q(-1));this.wall('z',w2-t/2,-d2+t,d-2*t,h,t,f.e||[],m,y,q(1));};
    ring(0,H,f1,1);const st=1.62,n=8,run=.48,ld=1.15,sl=n*run+ld,fl=o.floor||'madera',zs=d2-t-st,xt=-w2+t+sl;
    // forjado con hueco de escalera pegada al muro s
    this.B(0,H-.22,-st/2,w-2*t,.22,d-2*t-st,fl);const rest=w-2*t-sl;this.B(w2-t-rest/2,H-.22,d2-t-st/2,rest,.22,st,fl);
    this.stairs(-w2+t+ld,d2-t-st/2,0,st,H,n,run,o.smat||m,0,{tint:o.tint});
    // peldanos de madera, barandilla de la escalera y del hueco de arriba
    const rt=o.railTint||MD,rm=o.rail||'madera',a0=-w2+t+ld;
    for(let i=0;i<n;i++){const h=H*(i+1)/n,x=a0+run*(i+.5);this.B(x-.03,h-.04,d2-t-st/2-.03,run+.05,.055,st+.02,fl,{nc:1,tint:[.8,.72,.66]});if(i)this.B(x,h,zs+.04,run,.9,.07,m,{nv:1});if(i%2===1||i===n-1)this.B(x,h,zs+.04,.07,.86,.07,rm,{nc:1,tint:rt});}
    {const L=Math.hypot(n*run,H*(n-1)/n);this.G(GEO.box,a0+n*run/2+run*.45,H*(n+1)/n/2+.88+H/n*.45,zs+.04,rm,{s:[L*.88,.09,.1],rz:Math.atan2(H*(n-1)/n,(n-1)*run),tint:rt});}
    this.B((-w2+t+xt)/2,H,zs-.03,xt+w2-t,.95,.07,m,{nv:1});for(let x=-w2+t+.06;x<=xt+.01;x+=(xt+w2-t-.12)/5)this.B(x,H,zs-.03,.08,.95,.08,rm,{nc:1,tint:rt});for(const y of[.45,.9])this.B((-w2+t+xt)/2,H+y,zs-.03,xt+w2-t,.08,.07,rm,{nc:1,tint:rt});
    // vigas del techo
    for(let x=-w2+1.3;x<w2-.8;x+=1.9){this.B(x,H-.42,-st/2,.2,.21,d-2*t-st-.02,fl,{nc:1,tint:MD});this.B(x,H-.42,-st/2,.2,.21,d-2*t-st-.02,fl,{nv:1});}
    if(o.suelo)this.B(0,0,0,w-2*t+.1,.035,d-2*t+.1,o.suelo,{nc:1,tint:[.95,.88,.8]});
    // muebles, solo donde no estorban a puertas ni ventanas
    const wins=(f,x,off)=>(f||[]).every(q=>Math.abs(q[0]-off-x)>q[1]/2+1);
    const fz=-d2+t+.24;for(let x=-w2+1.4,k=0;x<w2-1.3&&k<2;x+=.5)if(wins(f1.n,x,w2)&&this.clear(x,fz,1.8,.5)){this.shelf(x,fz);k++;x+=2;}
    for(const[x,z]of[[.6,-.6],[-1.6,-1.2],[2.2,-.4],[-.4,-2]])if(this.clear(x,z,2.6,2.2)){this.B(x,.035,z,3,.018,2.2,'blanco',{nc:1,tint:o.rug||[.42,.12,.1]});this.B(x,.035,z,2.7,.024,1.9,'blanco',{nc:1,tint:(o.rug||[.42,.12,.1]).map(v=>v*1.7)});this.B(x,.035,z,2.4,.03,1.6,'blanco',{nc:1,tint:o.rug||[.42,.12,.1]});this.table(x,z);break;}
    if(o.top==='room'){ring(H,2.9,f2,1);const y=H+2.9;this.B(0,y,0,w-.02,.2,d-.02,'madera');for(let x=-w2+1.3;x<w2-.8;x+=1.9){this.B(x,y-.2,0,.2,.21,d-2*t,'madera',{nc:1,tint:MD});this.B(x,y-.2,0,.2,.21,d-2*t,'madera',{nv:1});}this.light(0,H+2.4,0,o.lc||'#ffcf9c',1,9,.5);
      // tejado a dos aguas con alero
      const R=1.7,ov=.55,hd=d2+ov,an=Math.atan2(R,hd),L=Math.hypot(R,hd);for(const q of[-1,1]){this.G(GEO.box,0,y+.2+R/2,q*hd/2,o.roof||m,{s:[w+1.1,.16,L+.08],rx:q*an,tint:o.rtint});this.tilt(0,y+.2+R/2,q*hd/2,w+1.1,.16,L+.08,q*an);}this.G(gable(w-.04,d+.1,R*(d2+.05)/hd),0,y+.19,0,m,{tint:o.tint});this.B(0,y+.2+R-.04,0,w+1.2,.16,.34,o.roof||m,{nc:1,tint:[.75,.7,.7]});for(let x=-w2-.3;x<=w2+.31;x+=(w+.6)/9)for(const q of[-1,1])this.B(x,y+.02,q*(d2+.2),.14,.14,.6,'madera',{nc:1,tint:MD});
      this.B(0,y+.2,0,w,.7,d*.6,m,{nv:1});this.B(0,y+.9,0,w,.7,d*.22,m,{nv:1});}
    else{ring(H,.95,f2);const cp=(ax,x,z,len,f)=>{let at=0;for(const[c,q]of[...(f||[])].sort((a,b)=>a[0]-b[0]).concat([[len+.5,1]])){const b=Math.min(len,c-q/2);if(b-at>.05){const k=(at+b)/2;ax==='x'?this.B(x+k,H+.95,z,b-at,.1,t+.16,'piedra',{nc:1,tint:[1,.95,.88]}):this.B(x,H+.95,z+k,t+.16,.1,b-at,'piedra',{nc:1,tint:[1,.95,.88]});}at=c+q/2;}};cp('x',-w2,-d2+t/2,w,f2.n);cp('x',-w2,d2-t/2,w,f2.s);cp('z',-w2+t/2,-d2+t,d-2*t,f2.w);cp('z',w2-t/2,-d2+t,d-2*t,f2.e);
      if(o.pergola){const x0=.4,x1=w2-.9,z0=-d2+.8,z1=.9;for(const x of[x0,x1])for(const z of[z0,z1])this.B(x,H,z,.16,2.5,.16,'madera',{tint:MD});this.B((x0+x1)/2,H+2.5,(z0+z1)/2,x1-x0+.5,.34,z1-z0+.7,'madera',{nv:1});for(const z of[z0,z1])this.B((x0+x1)/2,H+2.5,z,x1-x0+.5,.16,.14,'madera',{nc:1,tint:MD});for(let x=x0;x<=x1+.01;x+=(x1-x0)/6)this.B(x,H+2.66,(z0+z1)/2,.1,.12,z1-z0+.7,'madera',{nc:1,tint:MD});for(let k=0;k<3;k++)this.B(x0+(x1-x0)*(.17+k*.33),H+2.79,(z0+z1)/2,(x1-x0)*.27,.03,z1-z0+.3,'blanco',{nc:1,tint:o.pergola});}}
    this.amuebla(w,d,H,t,o,f1,f2,zs,xt);
    this.G(GEO.cyl,1,H-.42,-1,'metal',{s:[.012,.3,.012],tint:[.2,.2,.2]});this.B(1,H-.66,-1,.24,.12,.24,'luz',{nc:1,tint:hex(o.lc||'#ffcf9c')});this.B(1,H-.66,-1,.24,.44,.24,'luz',{nv:1});this.light(1,H-.7,-1,o.lc||'#ffcf9c',1.15,9,.5);}
  // detalles de la casa: rodapie, cuadros, sofa, cocina, maceta y cama arriba; por fuera aire acondicionado, bajante y aplique junto a la puerta
  amuebla(w,d,H,t,o,f1,f2,zs,xt){
    const[X0,Z0]=this.tp(0,0);let sem=(Math.abs(X0*73+Z0*151+w*7+d*13)|0)%2147483646+1;const w2=w/2,d2=d/2,MD=[.62,.5,.4],R=()=>(sem=sem*16807%2147483647)/2147483647,pu=f=>(f||[]).filter(q=>q[2]<.3),
      libre=(f,c,m)=>(f||[]).every(q=>Math.abs(q[0]-c)>q[1]/2+m),libreP=(f,c,m)=>pu(f).every(q=>Math.abs(q[0]-c)>q[1]/2+m);
    // paredes por dentro: [huecos, eje, coordenada fija de la cara interior, hacia dentro, inicio del tramo, largo, desfase de los huecos]
    const P={n:[f1.n,'x',-d2+t,1,-w2+t,w-2*t,-w2],s:[f1.s,'x',d2-t,-1,-w2+t,w-2*t,-w2],w:[f1.w,'z',-w2+t,1,-d2+t,d-2*t,-d2+t],e:[f1.e,'z',w2-t,-1,-d2+t,d-2*t,-d2+t]};
    const pared=(k,a,y,h,g,mat,op)=>{const[,ax,f,dir]=P[k],c=f+dir*g/2;ax==='x'?this.B(a,y,c,h[0],h[1],g,mat,op):this.B(c,y,a,g,h[1],h[0],mat,op);};
    // rodapie oscuro por los tramos sin puerta
    for(const k in P){const[f,ax,,, a0,L,off]=P[k];let at=a0;for(const q of pu(f).map(q=>[q[0]+off-q[1]/2,q[0]+off+q[1]/2]).sort((x,y)=>x[0]-y[0]).concat([[a0+L,a0+L]])){const b=Math.min(a0+L,q[0]);if(b-at>.1)pared(k,(at+b)/2,0,[b-at,.13],.025,'madera',{nc:1,tint:[.32,.24,.18]});at=Math.max(at,q[1]);}}
    // cuadros en las paredes libres (no en la de las estanterias ni junto a la escalera)
    const LIENZO=[[.55,.32,.2],[.2,.36,.45],[.62,.52,.3],[.3,.42,.28],[.5,.2,.22]];
    for(const k of['s','e','w']){const[f,ax,,,a0,L,off]=P[k];
      for(let c=a0+1;c<a0+L-1;c+=.5){const loc=c-off;if(!libre(f,loc,.75))continue;if(k==='s'&&c<xt+.8)continue;if(k==='w'&&c>zs-.4)continue;
        const an=.7+R()*.4,al=.5+R()*.25;pared(k,c,1.25,[an+.08,al+.08],.035,'madera',{nc:1,tint:[.2,.14,.1]});const L1=LIENZO[(R()*5)|0],L2=LIENZO[(R()*5)|0].map(v=>v*.6+.25);pared(k,c,1.29,[an-.04,(al-.04)*.55],.045,'blanco',{nc:1,tint:L1});pared(k,c,1.29+(al-.04)*.55,[an-.04,(al-.04)*.45],.045,'blanco',{nc:1,tint:L2});pared(k,c+an*.18,1.29+(al-.04)*.68,[.09,.09],.05,'blanco',{nc:1,tint:[.95,.85,.55]});break;}}
    // sofa contra la pared e (o la w), mirando a la mesa
    const TELA=o.sofa||[[.36,.42,.5],[.55,.38,.28],[.4,.45,.34]][(R()*3)|0];
    sofa:for(const k of['e','w']){const[f,,fx,dir,a0,L,off]=P[k];
      for(let c=a0+1.4;c<a0+L-1.3;c+=.4){if(!libreP(f,c-off,1.3))continue;if(k==='w'&&c>zs-1.4)continue;const x=fx+dir*.45;if(!this.clear(x,c,.9,2.3))continue;
        this.B(x,0,c,.85,.45,2.1,'blanco',{nv:1});this.B(x,.12,c,.8,.3,2.1,'blanco',{nc:1,tint:TELA.map(v=>v*.8)});
        for(const q of[-.5,.5])this.B(x+dir*.04,.42,c+q,.68,.14,.98,'blanco',{nc:1,tint:TELA});
        this.B(fx+dir*.12,.12,c,.22,.78,2.1,'blanco',{nc:1,tint:TELA.map(v=>v*.9)});for(const q of[-1,1])this.B(x,.12,c+q*1.0,.85,.5,.16,'blanco',{nc:1,tint:TELA.map(v=>v*.85)});
        this.B(x+dir*.1,.56,c-.55,.22,.36,.4,'blanco',{nc:1,tint:[.9,.86,.78]});break sofa;}}
    // encimera de cocina con armarios contra la pared w (o la n), por debajo de las ventanas
    coc:for(const k of['w','n','e']){const[f,ax,fx,dir,a0,L,off]=P[k];
      for(let c=a0+1.3;c<a0+L-1.2;c+=.4){if(!libreP(f,c-off,1.2))continue;if(k==='w'&&c>zs-1.3)continue;const q=fx+dir*.32,[X,Z,W,D]=ax==='x'?[c,q,2.2,.62]:[q,c,.62,2.2];if(!this.clear(X,Z,W,D))continue;
        this.B(X,0,Z,W,.86,D,'madera',{tint:[.88,.86,.82]});this.B(X,.86,Z,W+.04,.05,D+.04,'piedra',{nc:1,tint:[.7,.68,.66]});
        for(let i=0;i<3;i++){const u=-.73+i*.73;ax==='x'?this.B(X+u,.1,Z+dir*.315,.66,.66,.02,'madera',{nc:1,tint:[.7,.66,.6]}):this.B(X+dir*.315,.1,Z+u,.02,.66,.66,'madera',{nc:1,tint:[.7,.66,.6]});}
        this.G(GEO.cyl,X+(ax==='x'?.5:0),.95,Z+(ax==='x'?0:.5),'metal',{s:[.12,.08,.12],tint:[.3,.3,.32]});this.B(X-(ax==='x'?.55:0),.91,Z-(ax==='x'?0:.55),.34,.08,.26,'madera',{nc:1,tint:[.75,.6,.45]});break coc;}}
    // maceta grande en una esquina libre
    for(const[x,z]of[[w2-t-.45,-d2+t+.45],[-w2+t+.45,-d2+t+.45],[w2-t-.45,zs-.5]])if(this.clear(x,z,.7,.7)){this.G(GEO.cyl,x,.25,z,'tejas',{s:[.26,.5,.26],tint:[.95,.7,.55]});this.B(x,0,z,.5,.5,.5,'arena',{nv:1});for(let i=0;i<5;i++)this.G(GEO.sph,x+Math.cos(i*1.3)*.16,.75+i*.13,z+Math.sin(i*1.3)*.16,'blanco',{s:[.26,.32,.26],tint:[.16,.32,.12]});break;}
    // cama en el piso de arriba
    if(o.top==='room'&&libreP(f2.e,d2-t-1.2,1.4)){const x=w2-t-1.05,z=-d2+t+1.15;this.B(x,H,z,1.9,.42,2.1,'madera',{nv:1});this.B(x,H,z,1.9,.32,2.1,'madera',{nc:1,tint:MD});this.B(x,H+.32,z+.05,1.8,.2,1.95,'blanco',{nc:1,tint:[.92,.9,.86]});this.B(x,H+.4,z+.35,1.82,.14,1.4,'blanco',{nc:1,tint:o.rug?o.rug.map(v=>v*1.8):[.5,.3,.25]});for(const q of[-.45,.45])this.B(x+q,H+.52,z-.75,.62,.14,.36,'blanco',{nc:1,tint:[.98,.97,.94]});this.B(x,H,z-1.07,1.9,1,.08,'madera',{nc:1,tint:MD});}
    // por fuera: bajante en una esquina, aplique junto a la primera puerta y aparato de aire al pie de la pared e
    const alto=o.top==='room'?H+2.9:H+.95;this.G(GEO.cyl,w2+.07,alto/2,d2+.07,'metal',{s:[.06,alto,.06],tint:[.55,.56,.58]});this.B(w2+.07,alto-.12,d2-.1,.1,.08,.4,'metal',{nc:1,tint:[.55,.56,.58]});
    const pn=pu(f1.n)[0];if(pn){const x=-w2+pn[0]+pn[1]/2+.35;if(libre(f1.n,pn[0]+pn[1]/2+.35,.15)){this.B(x,2.05,-d2-.06,.14,.24,.12,'metal',{nc:1,tint:[.18,.18,.2]});this.B(x,2.1,-d2-.13,.1,.14,.06,'luz',{nc:1,tint:hex(o.lc||'#ffcf9c')});this.light(x,2.1,-d2-.4,o.lc||'#ffcf9c',.8,6,.35);}}
    if(GEO_Q.AC_Unit)for(let c=1;c<d-2*t-1;c+=.4)if(libre(f1.e,c,.6)){const n=R()<.5?'AC_Unit':'AC_Unitx4',[an,al]=GEO_Q[n].dims;edificio(this,n,w2+.26,-d2+t+c,PI2,'light',{});this.B(w2+.26,0,-d2+t+c,.5,al,an,'metal',{nv:1});break;}
  }
  // true si un hueco de w x d (en coordenadas locales) no pisa puertas ni otras cosas
  clear(x,z,w,d){const[X,Z]=this.tp(x,z),t=this.T[this.T.length-1];if(t.r&1)[w,d]=[d,w];const a=X-w/2,b=X+w/2,c=Z-d/2,e=Z+d/2;for(const q of this.doors){if(Math.abs(q.y-t.y)>1)continue;const lx=q.nx?q.w/2+.3:1.75,lz=q.nx?1.75:q.w/2+.3;if((q.nx?Math.abs(q.x-X)<w/2+1.75&&Math.abs(q.z-Z)<d/2+q.w/2+.3:Math.abs(q.x-X)<w/2+q.w/2+.3&&Math.abs(q.z-Z)<d/2+1.75))return false;}
    for(const q of this.boxes)if(q.y1>t.y+.1&&q.y0<t.y+1.6&&q.x1>a&&q.x0<b&&q.z1>c&&q.z0<e)return false;return true;}
  shelf(x,z){const T=[.62,.5,.4];this.B(x,0,z,1.7,1.9,.4,'madera',{nv:1});for(const a of[-.82,.82])this.B(x+a,0,z,.06,1.9,.38,'madera',{nc:1,tint:T});for(const y of[.12,.7,1.28,1.84])this.B(x,y,z,1.62,.05,.36,'madera',{nc:1});this.B(x,0,z-.17,1.62,1.88,.03,'madera',{nc:1,tint:[.4,.33,.28]});const C=[[.15,.04,.035],[.045,.07,.09],[.16,.11,.045],[.07,.09,.05],[.2,.18,.15]];for(const y of[.17,.75,1.33])for(let i=0;i<4;i++){const w=.16+this.rnd()*.16;this.B(x-.58+i*.39,y,z,w,.2+this.rnd()*.24,.24,'blanco',{nc:1,tint:C[(i+(y*7|0)+(this.rnd()*3|0))%5]});}}
  table(x,z){const T=[.62,.5,.4];this.B(x,.72,z,1.7,.08,.95,'madera');this.B(x,0,z,1.5,.72,.75,'madera',{nv:1});for(const a of[-.75,.75])for(const b of[-.38,.38])this.B(x+a,0,z+b,.09,.72,.09,'madera',{nc:1,tint:T});this.B(x-.35,.8,z+.1,.4,.02,.3,'blanco',{nc:1,tint:[.85,.8,.66]});this.G(GEO.cyl,x+.3,.88,z-.1,'laton',{s:[.06,.16,.06]});this.G(GEO.cyl,x+.52,.86,z+.18,'metal',{s:[.05,.12,.05]});for(const b of[-.78,.78]){this.B(x-.2,.4,z+b,1.1,.07,.3,'madera',{nc:1});this.B(x-.2,0,z+b,1.1,.47,.3,'madera',{nv:1});for(const a of[-.45,.45])this.B(x-.2+a,0,z+b,.07,.4,.24,'madera',{nc:1,tint:T});}}
  // choque de un tejado, alero o toldo inclinado: tiras que siguen la pendiente (mismos datos que la pieza dibujada)
  tilt(x,y,z,w,th,L,rx,n=10){const s=Math.sin(rx),c=Math.cos(rx),h=th/c+Math.abs(s)*L/n;for(let i=0;i<n;i++){const t=(i+.5)/n-.5;this.B(x,y-t*L*s-h/2,z+t*L*c,w,h,L*c/n+.01,'madera',{nv:1});}}
  // cilindro solido: cuatro cajas que siguen el circulo
  // colision de una roca (GEO.rock escalada s, s*?, s con el centro en cy y alto sy): capas que se estrechan hacia arriba siguiendo
  // la forma real de la roca, en vez de un cilindro de toda la altura que deja esquinas invisibles por encima de la curva
  roca(x,z,s,cy,sy,y=0){const P=perfilRoca(),top=cy+sy*P.alto,n=5,h=(top-y)/n;if(h<=0)return;
    for(let j=0;j<n;j++){const v=(y+h*(j+.6)-cy)/sy,r=s*P.r(v);if(r<.06)continue;for(const a of[.26,.65,1.0,1.36])this.B(x,y+h*j,z,2*r*Math.cos(a),h,2*r*Math.sin(a),'piedra',{nv:1});}}
  round(x,z,r,h,y=0){for(const a of[.26,.65,1.0,1.36])this.B(x,y,z,2*r*Math.cos(a),h,2*r*Math.sin(a),'piedra',{nv:1});}
  crate(x,z,s=1.1,y=0,o={}){this.B(x,y,z,s,s,s,'madera',{tint:o.tint||[1,.93,.85],seg:.6});const e=.07;for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])this.B(x+a*(s/2-e/2),y,z+b*(s/2-e/2),e*1.7,s+.02,e*1.7,'madera',{nc:1,tint:[.6,.5,.42]});for(const yy of[0,s-.1])for(const a of[-1,1]){this.B(x,y+yy,z+a*s/2,s,.11,.06,'madera',{nc:1,tint:[.6,.5,.42]});this.B(x+a*s/2,y+yy,z,.06,.11,s,'madera',{nc:1,tint:[.6,.5,.42]});}}
  barrel(x,z,tint=[.7,.3,.2],y=0,inert=false){
    const box=this.B(x,y,z,.62,1,.62,'metal',{nv:1,hueco:.08});
    if(inert){this.G(GEO.barrel,x,y+.5,z,"metal",{tint});return box;}
    const mesh=new THREE.Group();
    mesh.position.set(box.x0+.31,box.y0+.5,box.z0+.31);
    const part=(geo,mat,h)=>{
      const m=new THREE.Mesh(geo,mat);
      m.userData.keep=true;m.position.y=h;mesh.add(m);return m;
    };
    part(GEO.barrel,redDrum,0);
    for(const h of [-.32,.32])part(drumBand,yellowBand,h);
    for(let i=0;i<4;i++){
      const sign=part(drumSign,yellowBand,0),a=i*Math.PI/2;
      sign.rotation.set(0,a,Math.PI/4,'YXZ');
      sign.position.set(.298*Math.sin(a),0,.298*Math.cos(a));
    }
    this.scene.add(mesh);this.barrels.add(box);box.drum=mesh;
    return box;
  }
  ignite(box,blast){
    if(!this.barrels.delete(box))return;
    this.quita(box);box.drum.removeFromParent();
    blast(box.drum.position.clone());
  }
  chain(p,r,blast){
    for(const box of this.barrels){
      const q=box.drum.position,d=q.distanceTo(p);
      // El rayo termina antes de tocar la propia chapa.
      if(d<r&&(d<.55||this.los(p,q.clone().lerp(p,.55/d))))this.ignite(box,blast);
    }
  }
  sandbags(x,z,len,rot=0,rows=4){this.push(x,z,rot);this.B(0,0,0,len,rows*.26,.5,'arena',{nv:1});for(let r=0;r<rows;r++){const n=Math.round(len/.62);for(let i=0;i<n-(r&1);i++)this.G(GEO.bag,-len/2+.31+i*len/n+(r&1?.31:0),r*.26+.14,0,'arena',{tint:[.78,.76,.66],ry:(this.rnd()-.5)*.2});}this.pop();}
  container(x,z,rot,tint,y=0,open=false){this.push(x,z,rot);const L=6.2,Wd=2.6,H=2.7;const o={tint};
    if(open){this.B(0,y,-Wd/2+.08,L,H,.16,'chapa',o);this.B(0,y,Wd/2-.08,L,H,.16,'chapa',o);this.B(0,y+H-.14,0,L,.14,Wd,'chapa',o);this.B(0,y,0,L,.06,Wd,'madera',{nc:1});this.light(0,y+H-.4,0,'#ffd9a0',.7,5,.3);}
    else this.B(0,y,0,L,H,Wd,'chapa',o);
    const f=tint.map(v=>v*.55);for(const a of[-1,1])for(const b of[-1,1]){this.B(a*(L/2-.06),y,b*(Wd/2-.06),.2,H+.02,.2,'metal',{nc:1,tint:f});}
    for(const b of[-1,1])for(const yy of[0,H-.16])this.B(0,y+yy,b*(Wd/2-.03),L,.18,.12,'metal',{nc:1,tint:f});
    const pieza=(x0,h,z0,s,mat,color)=>this.G(GEO.box,x0,y+h,z0,mat,{s,tint:color});
    const acero=[1.25,1.28,1.3],goma=[.14,.16,.17],ambar=[1,.52,.055];
    for(const lado of [-1,1]){
      const z0=lado*Wd/2;
      if(this.q>0)for(let i=-9;i<=9;i++)
        pieza(i*.3,H/2,z0,[.115,H-.36,.074],'chapa',tint);
      // Placa de carga y bandas reflectantes en las esquinas.
      pieza(2.27,1.91,z0*1.034,[.84,.52,.032],'metal',goma);
      for(let i=0;i<3;i++)pieza(2.15+i*.035,2.04-i*.12,z0*1.05,
        [.48-i*.07,.047,.018],'blanco',i?acero:ambar);
      for(const extremo of [-1,1]){
        pieza(extremo*2.99,2.34,z0*1.04,[.16,.33,.02],'blanco',ambar);
        pieza(extremo*2.99,2.34,z0*1.053,[.16,.075,.02],'blanco',goma);
      }
      if(open){
        pieza(lado*L/2,H-.09,0,[.08,.16,Wd],'metal',f);
        for(let i=-3;i<=3;i++)pieza(lado*(L/2+.05),H-.09,i*.31,[.025,.12,.16],'blanco',ambar);
      }
    }
    if(!open){
      const frente=L/2;
      pieza(frente,H/2,0,[.065,H-.04,.055],'metal',goma);
      for(const lado of [-1,1]){
        for(const h of [.4,1.35,2.3])
          pieza(frente+.04,h,lado*1.12,[.08,.105,.32],'metal',acero);
        for(const z0 of [.25,.78]){
          pieza(frente+.04,H/2,lado*z0,[.065,H-.3,.065],'metal',acero);
          for(const h of [.24,1.02,2.46])
            pieza(frente+.07,h,lado*z0,[.065,.11,.14],'metal',f);
          pieza(frente+.11,1.02,lado*(z0+.11),[.055,.052,.32],'metal',acero);
        }
      }
    }
    this.pop();}
  lamp(x,z,col='#ffc27a',h=3.8,int=1.3){{const[X,Z]=this.tp(x,z);(this.farolas||(this.farolas=[])).push([X,h-.26,Z]);}this.G(GEO.pole,x,h/2,z,'metal',{s:[1,h,1],tint:[.35,.35,.38]});this.B(x,0,z,.2,h,.2,'metal',{nv:1});this.B(x,h,z,.42,.12,.42,'metal',{nc:1,tint:[.3,.3,.32]});this.B(x,h-.26,z,.26,.26,.26,'luz',{nc:1,tint:hex(col)});this.light(x,h-.4,z,col,int,11,1);}
  // el suelo se tiende al final de la construccion, para dejar los huecos (piscinas) que pidan los edificios
  ground(mat,y=0,tint){this._suelo=[mat,y,tint];}
  hoyo(x,z,w,d){const[X,Z]=this.tp(x,z),t=this.T[this.T.length-1];if(t.r&1)[w,d]=[d,w];(this.hoyos||(this.hoyos=[])).push([X-w/2,X+w/2,Z-d/2,Z+d/2]);}
  // agua en la que se entra: superficie a la altura y, con su lamina dibujada
  agua(x,z,w,d,y){const[X,Z]=this.tp(x,z),t=this.T[this.T.length-1];this.B(x,y-.02,z,w,.02,d,'agua',{nc:1});if(t.r&1)[w,d]=[d,w];(this.aguas||(this.aguas=[])).push({x0:X-w/2,x1:X+w/2,z0:Z-d/2,z1:Z+d/2,y:y+t.y});}
  tiende(){const s=this._suelo;if(!s)return;this._suelo=null;const[mat,y,tint]=s,h=this.half,X0=-h.x-1,X1=h.x+1,Z0=-h.z-1,Z1=h.z+1,H=this.hoyos||[],o={seg:1.3,tint,fijo:1};
    if(!H.length){this.B(0,y-1,0,X1-X0,1,Z1-Z0,mat,o);return;}
    const den=(cx,cz)=>H.some(q=>cx>q[0]&&cx<q[1]&&cz>q[2]&&cz<q[3]),xs=[...new Set([X0,X1,...H.flatMap(q=>[q[0],q[1]])])].sort((a,b)=>a-b),zs=[...new Set([Z0,Z1,...H.flatMap(q=>[q[2],q[3]])])].sort((a,b)=>a-b);
    for(let j=0;j<zs.length-1;j++){const cz=(zs[j]+zs[j+1])/2;let i=0;while(i<xs.length-1){if(den((xs[i]+xs[i+1])/2,cz)){i++;continue;}let k=i+1;while(k<xs.length-1&&!den((xs[k]+xs[k+1])/2,cz))k++;
      this.B((xs[i]+xs[k])/2,y-1,cz,xs[k]-xs[i],1,zs[j+1]-zs[j],mat,o);i=k;}}}
  border(h=30){const a=this.half;for(const[x,z,w,d]of[[a.x+.5,0,1,a.z*2+2],[-a.x-.5,0,1,a.z*2+2],[0,a.z+.5,a.x*2+2,1],[0,-a.z-.5,a.x*2+2,1]])this.B(x,-1,z,w,h,d,'blanco',{nv:1,fijo:1});}

  build(){this.def.build(this);this.tiende();this.index();return this;}
  index(){const h=this.half;this.ox=-h.x-4;this.oz=-h.z-4;this.gw=Math.ceil((h.x*2+8)/C4);this.gd=Math.ceil((h.z*2+8)/C4);this.cells=Array.from({length:this.gw*this.gd},()=>[]);
    this.boxes.forEach((b,i)=>{b.id=i;b.q=0;const x0=clamp((b.x0-this.ox)/C4|0,0,this.gw-1),x1=clamp((b.x1-this.ox)/C4|0,0,this.gw-1),z0=clamp((b.z0-this.oz)/C4|0,0,this.gd-1),z1=clamp((b.z1-this.oz)/C4|0,0,this.gd-1);for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++)this.cells[z*this.gw+x].push(b);});this.stamp=0;}
  // cajas que se ponen y quitan durante la partida (cortinas de niebla)
  celdas(b,f){const c=(v,o,m)=>clamp((v-o)/C4|0,0,m-1);for(let z=c(b.z0,this.oz,this.gd);z<=c(b.z1,this.oz,this.gd);z++)for(let x=c(b.x0,this.ox,this.gw);x<=c(b.x1,this.ox,this.gw);x++)f(this.cells[z*this.gw+x]);return b;}
  pon(b){b.q=0;return this.celdas(b,l=>l.push(b));}
  quita(b){this.celdas(b,l=>{const i=l.indexOf(b);if(i>=0)l.splice(i,1);});}
  near(x,z,r,out){out.length=0;const s=++this.stamp,x0=clamp((x-r-this.ox)/C4|0,0,this.gw-1),x1=clamp((x+r-this.ox)/C4|0,0,this.gw-1),z0=clamp((z-r-this.oz)/C4|0,0,this.gd-1),z1=clamp((z+r-this.oz)/C4|0,0,this.gd-1);
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++)for(const b of this.cells[j*this.gw+i])if(b.q!==s){b.q=s;out.push(b);}return out;}
  // rayo contra el mapa. Devuelve distancia o Infinity; normal en this.hn
  ray(ox,oy,oz,dx,dy,dz,max=200){
    this.hitBox=null;let best=max,hit=false;const s=++this.stamp,ix=1/(dx||-1e-9),iy=1/(dy||1e-9),iz=1/(dz||-1e-9),n=this.hn||(this.hn=[0,0,0]);
    let cx=Math.floor((ox-this.ox)/C4),cz=Math.floor((oz-this.oz)/C4);const sx=dx>0?1:-1,sz=dz>0?1:-1;
    let tx=((cx+(dx>0?1:0))*C4+this.ox-ox)*ix,tz=((cz+(dz>0?1:0))*C4+this.oz-oz)*iz;const ddx=Math.abs(C4*ix),ddz=Math.abs(C4*iz);let t=0;
    for(let k=0;k<90;k++){
      if(cx>=0&&cz>=0&&cx<this.gw&&cz<this.gd)for(const b of this.cells[cz*this.gw+cx]){if(b.q===s)continue;b.q=s;
        const a0=(b.x0-ox)*ix,a1=(b.x1-ox)*ix,b0=(b.y0-oy)*iy,b1=(b.y1-oy)*iy,c0=(b.z0-oz)*iz,c1=(b.z1-oz)*iz;
        const nx=a0<a1?a0:a1,ny=b0<b1?b0:b1,nz=c0<c1?c0:c1,t0=Math.max(nx,ny,nz),t1=Math.min(a0>a1?a0:a1,b0>b1?b0:b1,c0>c1?c0:c1);
        if(t1>=t0&&t0>0&&t0<best){best=t0;this.hitBox=b;hit=true;n[0]=n[1]=n[2]=0;if(t0===nx)n[0]=-sx;else if(t0===ny)n[1]=dy>0?-1:1;else n[2]=-sz;}}
      t=Math.min(tx,tz);if(t>best)break;if(tx<tz){tx+=ddx;cx+=sx;}else{tz+=ddz;cz+=sz;}
      if((cx<0&&sx<0)||(cz<0&&sz<0)||(cx>=this.gw&&sx>0)||(cz>=this.gd&&sz>0))break;}
    return hit?best:Infinity;}
  // una bala que ha dado en algo a la distancia t: por donde sale y cuanta potencia le cuesta. null si se queda dentro.
  // Sigue mientras haya otra caja pegada (un muro con su zocalo cuenta como uno solo)
  cruza(o,d,t,fuerza){let gasto=0,eje=0;const t0=t;
    for(let k=0;k<8;k++){const e=t+.004,x=o.x+d.x*e,y=o.y+d.y*e,z=o.z+d.z*e;let sale=0,coste=0;
      for(const b of this.near(x,z,.01,CRZ)){if(x<b.x0||x>b.x1||y<b.y0||y>b.y1||z<b.z0||z>b.z1)continue;
        const ax=d.x?((d.x>0?b.x1:b.x0)-o.x)/d.x:Infinity,ay=d.y?((d.y>0?b.y1:b.y0)-o.y)/d.y:Infinity,az=d.z?((d.z>0?b.z1:b.z0)-o.z)/d.z:Infinity,s=Math.min(ax,ay,az);
        const c=freno(b,s-t);if(c===Infinity)return null;if(s>sale){sale=s;eje=s===ax?0:s===ay?1:2;}coste=Math.max(coste,c);}
      if(!sale)break;gasto+=coste;t=sale;if(gasto>=fuerza||t-t0>4)return null;}
    if(t===t0)return null;const n=[0,0,0];n[eje]=Math.sign([d.x,d.y,d.z][eje]);return{t:t+.01,gasto,n};}
  los(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz);return l<.01||this.ray(a.x,a.y,a.z,dx/l,dy/l,dz/l,l)===Infinity;}
  free(x,y,z,r,h){for(const b of this.near(x,z,r,TMP))if(b.x1>x-r&&b.x0<x+r&&b.z1>z-r&&b.z0<z+r&&b.y1>y+.001&&b.y0<y+h)return false;return true;}
  // mueve un cuerpo (p = pies) con escalones
  move(e,dt){const p=e.pos,v=e.vel,r=e.r,h=e.h;let left=dt;
    // en el agua: frena al caer, se anda mas despacio cuanto mas hondo y salpica al entrar y al moverse
    let ag=null;if(this.aguas)for(const q of this.aguas)if(p.x>q.x0&&p.x<q.x1&&p.z>q.z0&&p.z<q.z1&&p.y<q.y+.05){ag=q;break;}
    const hondo=ag?ag.y-p.y:0,fr=hondo>.35?Math.max(.5,1-(hondo-.35)*.5):1;
    if(ag&&!(e.agua>0))this.chapotea?.(e,ag,Math.max(1,-v.y));else if(ag&&Math.hypot(v.x,v.z)>1.5&&(e.olaT=(e.olaT||0)-dt)<=0){e.olaT=.32;this.chapotea?.(e,ag,0);}
    e.agua=hondo;if(ag&&v.y<-3)v.y+=(-3-v.y)*Math.min(1,dt*7);
    while(left>1e-5){const d=Math.min(left,.02);left-=d;
      for(const ax of['x','z']){const dl=v[ax]*d*fr;if(!dl)continue;p[ax]+=dl;let up=0,block=false,lim=0;
        for(const b of this.near(p.x,p.z,r,TMP)){if(!(b.x1>p.x-r&&b.x0<p.x+r&&b.z1>p.z-r&&b.z0<p.z+r&&b.y1>p.y+.001&&b.y0<p.y+h))continue;
          if(b.y1-p.y<=(b.esc?STEP*1.6:STEP)&&(e.ground||v.y<=0))up=Math.max(up,b.y1-p.y);else{const e0=dl>0?b[ax+'0']-r-.001:b[ax+'1']+r+.001;lim=block?(dl>0?Math.min(lim,e0):Math.max(lim,e0)):e0;block=true;}}
        if(!block&&up>0){if(this.free(p.x,p.y+up+.002,p.z,r,h)){p.y+=up+.001;e.stepUp=(e.stepUp||0)+up;if(v.y<0)v.y=0;}else{p[ax]-=dl;v[ax]=0;}}
        else if(block){const back=p[ax]-dl;p[ax]=dl>0?Math.max(back-.2,Math.min(lim,back+.0001)):Math.min(back+.2,Math.max(lim,back-.0001));v[ax]=0;}}
      v.y-=20*d;let ny=p.y+v.y*d;const was=e.ground;let baja=-1e9;e.ground=false;
      for(const b of this.near(p.x,p.z,r,TMP)){if(!(b.x1>p.x-r&&b.x0<p.x+r&&b.z1>p.z-r&&b.z0<p.z+r))continue;
        if(v.y<=0&&b.y1<=p.y+.02&&ny<=b.y1){ny=b.y1;e.ground=true;}else if(v.y>0&&b.y0>=p.y+h-.05&&ny+h>b.y0){ny=b.y0-h-.001;v.y=0;}
        else if(v.y<=0&&was&&!e.jumped&&e.snap!==false&&b.y1<p.y&&p.y-b.y1<=STEP)baja=Math.max(baja,b.y1);}
      // bajar un escalon solo si no hay nada mas alto que ya te sostenga (si no, la vista y los cuerpos subian sin parar)
      if(!e.ground&&baja>-1e9){e.stepUp=(e.stepUp||0)-(p.y-baja);ny=baja;e.ground=true;}
      if(e.ground){if(v.y<-2)e.land=-v.y;v.y=0;}p.y=ny;if(p.y<-20){p.y=5;v.y=0;}}
  }
  // ---- malla de navegacion por capas (permite plantas y puentes) ----
  nav(){
    const h=this.half,W=h.x*2|0,D=h.z*2|0,cols=Array.from({length:W*D},()=>[]),nodes=[];const list=[];
    for(let j=0;j<D;j++)for(let i=0;i<W;i++){const x=-h.x+i+.5,z=-h.z+j+.5;const ys=new Set();this.near(x,z,.4,list);for(const b of list)if(b.x0<=x&&b.x1>=x&&b.z0<=z&&b.z1>=z&&b.y1<9)ys.add(b.y1);
      for(const y of ys)if(this.free(x,y+STEP,z,.36,1.25)&&this.free(x,y+.01,z,.05,1.8)){const n={x,y,z,i:nodes.length,e:[],c:[],g:0,f:0,st:0,p:null,ok:false};nodes.push(n);cols[j*W+i].push(n);}}
    for(let j=0;j<D;j++)for(let i=0;i<W;i++)for(const n of cols[j*W+i])for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=W||b>=D)continue;
      for(const m of cols[b*W+a]){const dy=m.y-n.y;if(dy>STEP*1.75||dy<-4)continue;const diag=di&&dj;if(diag&&Math.abs(dy)>.05)continue;const y=Math.max(n.y,m.y);let ok=true;for(const t of diag?[.25,.5,.75]:[.35,.65])if(!this.free(n.x+di*t,y+STEP,n.z+dj*t,.34,1.2)){ok=false;break;}
        if(ok&&dy<-STEP){ // dejarse caer: sin barandilla ni suelo por medio
          for(const t of[.2,.35,.5,.65,.8,1])if(!this.free(n.x+di*t,n.y+.05,n.z+dj*t,.3,1.6)){ok=false;break;}if(ok&&!this.free(m.x,m.y+STEP,m.z,.3,n.y-m.y))ok=false;}
        if(ok&&dy>STEP){ // comprobar que hay un peldano intermedio de verdad
          ok=false;for(const q of this.near((n.x+m.x)/2,(n.z+m.z)/2,.3,list))if(q.y1>n.y+.05&&q.y1<m.y-.05&&q.x0<Math.max(n.x,m.x)&&q.x1>Math.min(n.x,m.x)&&q.z0<=Math.max(n.z,m.z)&&q.z1>=Math.min(n.z,m.z))ok=true;}
        if(ok){n.e.push(m);n.c.push(Math.hypot(di,dj)+(dy<-.8?3:Math.abs(dy)));}}}
    // zona alcanzable: el mayor grupo desde el que se puede ir y volver
    const seen=(s,rev)=>{const q=[s],S=new Set(q);while(q.length){const n=q.pop();for(const m of rev?n.r:n.e)if(!S.has(m)){S.add(m);q.push(m);}}return S;};
    for(const n of nodes)n.r=[];for(const n of nodes)for(const m of n.e)m.r.push(n);
    let best=new Set();for(let k=0;k<14&&nodes.length;k++){const s=nodes[(k*7919+31)%nodes.length];if(best.has(s))continue;const a=seen(s,false),b=seen(s,true),c=new Set([...a].filter(n=>b.has(n)));if(c.size>best.size)best=c;}
    this.nodes=[...best];for(const n of this.nodes)n.ok=true;this.cols=cols;this.W=W;this.D=D;this.qid=0;}
  nodeAt(p){const h=this.half,i=Math.floor(p.x+h.x),j=Math.floor(p.z+h.z);let b=null,bd=1e9;for(let r=0;r<4&&!b;r++)for(let y=j-r;y<=j+r;y++)for(let x=i-r;x<=i+r;x++){if(x<0||y<0||x>=this.W||y>=this.D)continue;for(const n of this.cols[y*this.W+x]){if(!n.ok)continue;const d=Math.hypot(n.x-p.x,n.z-p.z)+Math.abs(n.y-p.y)*3;if(d<bd){bd=d;b=n;}}}return b;}
  path(a,b){const s=this.nodeAt(a),g=this.nodeAt(b);if(!s||!g)return null;if(s===g)return[g];const id=++this.qid,H=[];
    const up=n=>{let i=H.length;H.push(n);while(i){const p=(i-1)>>1;if(H[p].f<=n.f)break;H[i]=H[p];i=p;}H[i]=n;},pop=()=>{const t=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=i*2+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1].f<H[c].f)c++;if(H[c].f>=l.f)break;H[i]=H[c];i=c;}H[i]=l;}return t;};
    s.g=0;s.f=0;s.st=id;s.p=null;s.cl=0;up(s);let it=0;
    while(H.length&&it++<24000){const n=pop();if(n===g){const o=[];for(let q=n;q;q=q.p)o.push(q);return o.reverse();}if(n.cl===id)continue;n.cl=id;
      for(let k=0;k<n.e.length;k++){const m=n.e[k];if(!m.ok||m.cl===id)continue;let c=n.g+n.c[k]*(1+((m.i*7+id*13)%10)*.03);if(this.veto&&this.veto.get(n.i*65536+m.i)>this.vt)c+=60;if(m.st!==id||c<m.g){m.st=id;m.g=c;m.p=n;m.f=c+Math.hypot(m.x-g.x,m.z-g.z)+Math.abs(m.y-g.y);up(m);}}}
    return null;}

  // ---- luz precalculada por vertice: oclusion ambiental + lamparas ----
  finish(){
    const dirs=[],K=18;for(let i=0;i<K;i++){const u=(i+.5)/K,ph=i*2.39996,r=Math.sqrt(u);dirs.push([r*Math.cos(ph),Math.sqrt(1-u),r*Math.sin(ph)]);}
    const list=[],R=7,h=this.half,amb=this.def.amb??.3;
    for(const name in this.groups){const g=this.groups[name],nV=g.p.length/3,bake=new Float32Array(nV*3),ao=new Float32Array(nV).fill(1),P=g.p,Nn=g.n;
      if(name!=='luz')for(let i=0;i<nV;i++){const nx=Nn[i*3],ny=Nn[i*3+1],nz=Nn[i*3+2],px=P[i*3]+nx*.04,py=P[i*3+1]+ny*.04,pz=P[i*3+2]+nz*.04;
        if(Math.abs(px)>h.x+3||Math.abs(pz)>h.z+3)continue;
        this.near(px,pz,R*.8,list);let occ=0;const ax=Math.abs(nx)>.9;let ux=ax?0:1,uy=ax?1:0;let tx=uy*nz,ty=-ux*nz,tz=ux*ny-uy*nx;const l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;const bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;
        for(const d of dirs){const dx=tx*d[0]+nx*d[1]+bx*d[2],dy=ty*d[0]+ny*d[1]+by*d[2],dz=tz*d[0]+nz*d[1]+bz*d[2],t=anyHit(list,px,py,pz,dx,dy,dz,R);if(t<R)occ+=1-t/R*.75;}
        ao[i]=1-(1-amb)*Math.min(1,occ/K*1.25);
        for(const L of this.lights){let dx=L.x-px,dy=L.y-py,dz=L.z-pz;const d2=dx*dx+dy*dy+dz*dz;if(d2>L.range*L.range)continue;const d=Math.sqrt(d2)||.01;dx/=d;dy/=d;dz/=d;const nl=(dx*nx+dy*ny+dz*nz)*.85+.15;if(nl<=0)continue;if(anyHit(list,px,py,pz,dx,dy,dz,d-.3)<d-.3)continue;const f=1-d/L.range,q=nl*f*f*1.7;bake[i*3]+=L.r*q;bake[i*3+1]+=L.g*q;bake[i*3+2]+=L.b*q;}}
      const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));geo.setAttribute('bake',new THREE.BufferAttribute(bake,3));geo.setAttribute('ao',new THREE.BufferAttribute(ao,1));geo.setIndex(g.i);
      const m=new THREE.Mesh(geo,worldMat(name==='lejos'?'blanco':name,this.q));if(name==='agua'){m.onBeforeRender=()=>{AGUA_T.value=performance.now()/1000;};m.renderOrder=2;}m.castShadow=name!=='luz'&&name!=='agua'&&name!=='lejos';m.receiveShadow=true;m.matrixAutoUpdate=false;this.scene.add(m);}
    this.groups=null;
    if(this.glows.length){const n=this.glows.length,p=new Float32Array(n*3),c=new Float32Array(n*3),s=new Float32Array(n);this.glows.forEach((g,i)=>{p.set([g.x,g.y,g.z],i*3);c.set([g.c.r,g.c.g,g.c.b],i*3);s[i]=g.s;});
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('sz',new THREE.BufferAttribute(s,1));this.scene.add(new THREE.Points(g,glowMat()));}
  }
  dispose(){this.scene.traverse(o=>{if(o.geometry&&!o.userData.keep)o.geometry.dispose();});}
}
const TMP=[],lum=(m,t=[1,1,1])=>{if(m!=='luz')return t;const x=Math.max(1,...t);return t.map(v=>v/x);};
function anyHit(L,ox,oy,oz,dx,dy,dz,max){let best=max;const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9);for(let i=0;i<L.length;i++){const b=L[i];let a=(b.x0-ox)*ix,c=(b.x1-ox)*ix,t0,t1;if(a<c){t0=a;t1=c;}else{t0=c;t1=a;}a=(b.y0-oy)*iy;c=(b.y1-oy)*iy;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0>t1)continue;a=(b.z0-oz)*iz;c=(b.z1-oz)*iz;if(a>c){const q=a;a=c;c=q;}if(a>t0)t0=a;if(c<t1)t1=c;if(t0<=t1&&t0>-.001&&t0<best)best=Math.max(0,t0);}return best;}
export const hex=c=>{const q=new THREE.Color(c);return[q.r,q.g,q.b];};
const mats={};
export function clearMats(){for(const k in mats){mats[k].dispose();delete mats[k];}}
// Posición global para que el desgaste atraviese juntas entre módulos.
// El detalle usa las UV originales para seguir la orientación de cada cara.
function superficie(s){
  s.uniforms.uDesgaste={value:texturaDesgaste()};
  s.vertexShader='varying vec3 vSuperficie;\n'+s.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\nvSuperficie=position;');
  s.fragmentShader='uniform sampler2D uDesgaste;varying vec3 vSuperficie;\n'+s.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec2 plano=vSuperficie.xz+vSuperficie.y*vec2(.73,-.56);
      vec3 clima=texture2D(uDesgaste,plano*.037).rgb;
      vec3 grano=texture2D(uDesgaste,vMapUv*3.71).rgb;
      float polvo=smoothstep(.35,.68,clima.r*.65+clima.g*.35);
      float pared=1.-abs((transpose(mat3(viewMatrix))*vNormal).y);
      float reguero=texture2D(uDesgaste,vSuperficie.xz*.61+vSuperficie.y*.035).g;
      float zocalo=pared*(1.-smoothstep(.0,.18+reguero*.95,abs(vSuperficie.y)));
      float mancha=zocalo*.48+pared*smoothstep(.55,.78,reguero)*.16;
      diffuseColor.rgb*=mix(vec3(.77,.81,.86),vec3(1.23,1.15,1.04),polvo);
      diffuseColor.rgb*=1.+dot(grano-vec3(.5),vec3(.14,.28,.16));
      diffuseColor.rgb*=mix(vec3(1.),vec3(.35,.29,.23),mancha);
    `)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      #ifdef USE_NORMALMAP
        roughnessFactor=clamp(roughnessFactor+(grano.g-.5)*.32+(polvo-.5)*.19+mancha*.16,.1,1.);
      #endif
    `);
}
const AGUA_T={value:0};let OLAS;
// mapa de normales de olas, repetible: suma de senos de frecuencia entera (sin costuras al repetirse)
export function olasTex(){if(OLAS)return OLAS;const N=128,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),T=Math.PI*2,W=[[1,2,.5,.3],[3,1,.3,1.1],[2,-3,.22,2],[5,2,.14,.7],[-4,5,.1,2.6],[7,-3,.07,1.4]];
  const H=(u,v)=>W.reduce((s,[a,b,k,f])=>s+Math.sin(T*(a*u+b*v)+f)*k,0);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N,e=1/N,dx=(H(u+e,v)-H(u-e,v))*N*.06,dz=(H(u,v+e)-H(u,v-e))*N*.06,l=Math.hypot(dx,dz,1),k=(j*N+i)*4;
    im.data[k]=(-dx/l*.5+.5)*255;im.data[k+1]=(-dz/l*.5+.5)*255;im.data[k+2]=(1/l*.5+.5)*255;im.data[k+3]=255;}
  x.putImageData(im,0,0);OLAS=new THREE.CanvasTexture(c);OLAS.wrapS=OLAS.wrapT=THREE.RepeatWrapping;OLAS.generateMipmaps=true;return OLAS;}
function worldMat(name,q){const key=name+q;if(mats[key])return mats[key];let m;
  if(name==='luz')m=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  else if(name==='agua'){// olas de dos capas que se cruzan, reflejo segun el angulo y algo transparente (se ve el fondo de la piscina)
    m=new THREE.MeshStandardMaterial({color:'#1f5866',roughness:.06,metalness:0,transparent:true,opacity:.84,envMapIntensity:1.4});
    m.onBeforeCompile=s=>{s.uniforms.aT=AGUA_T;s.uniforms.aN={value:olasTex()};
      s.vertexShader='varying vec3 vAW;\n'+s.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvAW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader='uniform float aT;uniform sampler2D aN;varying vec3 vAW;\n'+s.fragmentShader
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec2 q=vAW.xz;vec3 n1=texture2D(aN,q*.29+vec2(aT*.035,aT*.022)).xyz*2.-1.,n2=texture2D(aN,q*.53-vec2(aT*.028,-aT*.041)).xyz*2.-1.,n3=texture2D(aN,q*1.4+vec2(-aT*.07,aT*.055)).xyz*2.-1.;
          vec3 wn=normalize(vec3((n1.x+n2.x)*.5+n3.x*.25,1.,(n1.y+n2.y)*.5+n3.y*.25)*vec3(.55,1.,.55));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`)
        .replace('#include <opaque_fragment>',`float fre=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);outgoingLight=mix(outgoingLight,outgoingLight*1.15+vec3(.03,.05,.06),fre);diffuseColor.a=mix(diffuseColor.a,1.,fre*.8);
          #include <opaque_fragment>`);};}
  else{const t=pbr(name);m=q>0?new THREE.MeshStandardMaterial({map:t.map,normalMap:name==='blanco'?null:t.normalMap,roughnessMap:t.orm,aoMap:name==='blanco'?null:t.orm,metalnessMap:t.metalness>.2?t.orm:null,roughness:1,metalness:t.metalness>.2?1:0,vertexColors:true}):new THREE.MeshLambertMaterial({map:t.map,vertexColors:true});
    m.onBeforeCompile=s=>{if(q>0&&name!=='blanco')superficie(s);if(q>0&&!['madera','arena'].includes(name))s.defines={...s.defines,SUELO:1};s.vertexShader='attribute vec3 bake;attribute float ao;varying vec3 vBake;varying float vAo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBake=bake;vAo=ao;');s.fragmentShader='varying vec3 vBake;varying float vAo;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vBake*mix(.6,1.,vAo);')
      // oclusion precalculada: apaga sobre todo la luz del cielo en rincones y bajo voladizos; al sol solo deja un poco de sombra de contacto
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=vAo;reflectedLight.indirectSpecular*=vAo*vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.35);reflectedLight.directSpecular*=mix(1.,vAo,.5);');sombraPersonajes(s);};m.customProgramCacheKey=()=>'mundo'+q+(name==='blanco'?'b':'')+(['madera','arena'].includes(name)?'':'s');}
  return mats[key]=m;}
let gm;export function glowMat(){return gm||(gm=new THREE.ShaderMaterial({uniforms:{t:{value:glowTex()},h:{value:900}},vertexShader:'attribute float sz;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sz*1.5*h/-p.z,300.);}',fragmentShader:'uniform sampler2D t;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(t,gl_PointCoord).a*.75,1.);}',blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));}
const lathe=(p,s=14)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),s);
const gable=(w,d,h)=>{const s=new THREE.Shape();s.moveTo(-d/2,0);s.lineTo(d/2,0);s.lineTo(0,h);const g=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);g.rotateY(Math.PI/2);return g;};
// radio de la roca (GEO.rock) segun la altura, de -1 abajo a 1 arriba: el 70 % de los vertices de cada franja queda dentro
let PR;function perfilRoca(){if(PR)return PR;const p=GEO.rock.attributes.position,B=[];let alto=0;for(let i=0;i<p.count;i++){const y=p.getY(i),k=Math.min(15,Math.max(0,Math.floor((y+1.25)/2.5*16)));(B[k]||(B[k]=[])).push(Math.hypot(p.getX(i),p.getZ(i)));alto=Math.max(alto,y);}
  const R=B.map(L=>{if(!L)return 0;L.sort((a,b)=>a-b);return L[Math.floor(L.length*.7)];});
  PR={alto,r:v=>{const f=clamp((v+1.25)/2.5*16-.5,0,15),i=Math.floor(f),t=f-i,a=R[i]||0,b=R[Math.min(15,i+1)]||0;return v>alto?0:a+(b-a)*t;}};return PR;}
export const GEO={
  barrel:lathe([[0,-.5],[.28,-.5],[.3,-.47],[.29,-.18],[.315,-.16],[.29,-.14],[.29,.14],[.315,.16],[.29,.18],[.3,.47],[.28,.5],[.26,.47],[0,.47]]),
  bag:new THREE.SphereGeometry(.34,8,6).scale(1,.42,.72),pole:new THREE.CylinderGeometry(.05,.07,1,8),
  cyl:new THREE.CylinderGeometry(1,1,1,16),cone:new THREE.ConeGeometry(1,1,9),sph:new THREE.SphereGeometry(1,14,10),rock:(()=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.22*Math.sin(x*3.1+z*2)+.16*Math.cos(y*4+x*2);p.setXYZ(i,x*k,y*k,z*k);}g.computeVertexNormals();return g;})(),
  box:new THREE.BoxGeometry(1,1,1),torus:new THREE.TorusGeometry(1,.08,8,28),
  pot:lathe([[0,0],[.22,0],[.36,.3],[.34,.55],[.18,.75],[.24,.85],[.2,.86],[.14,.75],[0,.7]]),
  gear:(()=>{const s=new THREE.Shape(),n=14;for(let i=0;i<n*4;i++){const a=i/(n*4)*Math.PI*2,r=(i%4<2)?1:.84;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(r,0);}const h=new THREE.Path();h.absarc(0,0,.62,0,Math.PI*2,true);s.holes.push(h);return new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:false,curveSegments:16});})(),
};

const redDrum=new THREE.MeshStandardMaterial({color:0xe32a16,roughness:.52,metalness:.22});
const yellowBand=new THREE.MeshStandardMaterial({color:0xffcb24,emissive:0x502500});
const drumBand=new THREE.CylinderGeometry(.304,.304,.085,20);
const drumSign=new THREE.BoxGeometry(.185,.185,.014);
