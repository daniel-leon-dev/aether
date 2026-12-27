// El Nómada Astral (tu personaje): abrigo largo azul noche con ribetes dorados, capucha, embozo y guantelete. Usa el esqueleto de character.js
import {THREE,smooth,clamp,lerp,rng} from './util.js';
const PI=Math.PI,V=(x,y,z)=>new THREE.Vector3(x,y,z),lad=f=>{f(1,'R');f(-1,'L');};
const AZ='#1d2c5c',AZ2='#141f44',FORRO='#2f56b8',NEGRO='#191c28',CUERO='#292831',BOTA='#191a22',ORO='#d8a04e',LUZ='#6db4ff';
const tramo=(y,a,b)=>smooth((y-a)/(b-a));
// ---------- PESOS: de que hueso tira cada punto ----------
const W={
  torso(x,y){const a=tramo(y,1.0,1.12),b=tramo(y,1.17,1.31),c=tramo(y,1.47,1.56);return{hips:1-a,spine:a*(1-b),chest:b*(1-c),neck:c};},
  brazo:(q)=>(x,y)=>{const h=tramo(Math.abs(x),.12,.2),e=1-tramo(y,1.09,1.19),m=1-tramo(y,.88,.91);return{chest:1-h,['ua'+q]:h*(1-e),['fa'+q]:h*e*(1-m),['ha'+q]:h*e*m};},
  pierna:(q)=>(x,y)=>{const c=tramo(y,.84,1),k=1-tramo(y,.45,.57);return{hips:c,['th'+q]:(1-c)*(1-k),['sh'+q]:(1-c)*k};},
  bota:(q)=>(x,y)=>{const f=1-tramo(y,.08,.15);return{['ft'+q]:f,['sh'+q]:1-f};},
  // el faldon sigue a los muslos por delante y a la cola de tres huesos por detras
  faldon(x,y,z){const f=clamp((1-y)/.28,0,1.99),i=f|0,t=f-i,del=tramo(-z,-.07,.09)*tramo(1-y,-.02,.16)*.85,l=smooth(x/.12+.5),o={hips:0};o['c'+i]=(1-t)*(1-del);o['c'+(i+1)]=t*(1-del);o.thR=del*l;o.thL=del*(1-l);const c=tramo(y,.96,1.03);for(const k in o)o[k]*=1-c;o.hips+=c;return o;},
  manto(x,y){const k=tramo(Math.abs(x),.09,.24)*.85;return{chest:1-k,[x>0?'uaR':'uaL']:k};},
};
const fijo=h=>()=>({[h]:1});
export function nomada(b,{BI,punto,cara}){
  // ---------- HERRAMIENTAS ----------
  // une una geometria al esqueleto; w(x,y,z) reparte el peso y col puede ser un color o una funcion
  const pesa=(g,mat,col,w)=>{const P=g.attributes.position,n=P.count,C=new Float32Array(n*3),I=new Uint16Array(n*4),Q=new Float32Array(n*4),c=new THREE.Color();
    for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),e=Object.entries(w(x,y,z)).filter(q=>q[1]>.002).sort((p,q)=>q[1]-p[1]).slice(0,4),t=e.reduce((s,q)=>s+q[1],0);e.forEach((q,k)=>{I[i*4+k]=BI[q[0]];Q[i*4+k]=q[1]/t;});c.set(typeof col==='function'?col(x,y,z):col);C.set([c.r,c.g,c.b],i*3);}
    g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('skinIndex',new THREE.BufferAttribute(I,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(Q,4));if(g.index)g=g.toNonIndexed();if(mat!=='face')g.deleteAttribute('uv');b.put(g,mat);};
  // tela: una lamina f(u,v) con cara, forro y normales suaves. c es un punto que queda por dentro
  const lamina=(nu,nv,f,w,mat,col,forro,o={})=>{const P=[],X=[],m=nu+1,c=o.c||V(0,1.2,0);for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(...f(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*m+i,d=a+m;X.push(a,d,a+1,a+1,d,d+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);g.computeVertexNormals();const N=g.attributes.normal;let s=0;for(let i=0;i<N.count;i++)s+=N.getX(i)*(P[i*3]-c.x)+(o.y?N.getY(i)*(P[i*3+1]-c.y):0)+N.getZ(i)*(P[i*3+2]-c.z);
    const vuelta=q=>{const x=q.index.array;for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t;}const n=q.attributes.normal.array;for(let i=0;i<n.length;i++)n[i]*=-1;};if(s<0)vuelta(g);
    if(o.cose)for(let j=0;j<=nv;j++){const a=j*m,e=a+nu,n=V(N.getX(a)+N.getX(e),N.getY(a)+N.getY(e),N.getZ(a)+N.getZ(e)).normalize();N.setXYZ(a,n.x,n.y,n.z);N.setXYZ(e,n.x,n.y,n.z);}
    if(forro){const h=g.clone(),p=h.attributes.position,k=o.g||.005;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)-N.getX(i)*k,p.getY(i)-N.getY(i)*k,p.getZ(i)-N.getZ(i)*k);vuelta(h);pesa(h,mat,forro,w);}
    pesa(g,mat,col,w);};
  const cordon=(pts,r,w,mat='metal',col=ORO,cerrado=false,s=6)=>pesa(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),cerrado),pts.length*(pts.length>20?2:4),r,s,cerrado),mat,col,w);
  const linea=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
  // tubo cerrado por anillos [y,cx,cz,rx,rz] unidos por una curva; e: 1 redondo, menos es mas cuadrado
  const curvaA=(A,t)=>{const q=t*(A.length-1),i=Math.min(A.length-2,q|0),k=q-i,p=n=>A[clamp(n,0,A.length-1)];return A[i].map((v,m)=>{const a=p(i-1)[m],c=p(i+1)[m],d=p(i+2)[m];return v+.5*k*(c-a+k*(2*a-5*v+4*c-d+k*(3*(v-c)+d-a)));});};
  const tubo=(A,mat,col,w,o={})=>lamina(o.s||28,(A.length-1)*(o.k||4),(u,v)=>{const[y,cx,cz,rx,rz]=curvaA(A,v),a=u*PI*2,p=1+(o.p?o.p(a,y):0),e=o.e||1,ca=-Math.cos(a),sa=Math.sin(a);return[cx+Math.sign(sa)*Math.abs(sa)**e*Math.max(rx,0)*p,y,cz+Math.sign(ca)*Math.abs(ca)**e*Math.max(rz,0)*p];},w,mat,col,null,{cose:1,c:V(A[0][1],0,A[0][2])});
  const aro=(y,cx,cz,rx,rz,r,w,mat,col)=>cordon(linea(23,t=>[cx+Math.sin(t*PI*2*.9583)*rx,y,cz-Math.cos(t*PI*2*.9583)*rz]),r,w,mat,col,true);
  // estrella de la bandera, en relieve; mira hacia -z y m la coloca
  const estrella=(r,h,m,w,col=ORO)=>{const s=new THREE.Shape();for(let i=0;i<16;i++){const a=i*PI/8,q=i%2?r*.27:i%4?r*.58:r;s[i?'lineTo':'moveTo'](Math.sin(a)*q,Math.cos(a)*q);}s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:h*.3,bevelThickness:h*.7,bevelSize:r*.05,bevelSegments:1});g.applyMatrix4(m);pesa(g,'metal',col,w);};
  const pon=(x,y,z,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1));
  const bola=(x,y,z,a,c,d,w,mat,col)=>{const g=new THREE.SphereGeometry(1,18,12);g.scale(a,c,d);g.translate(x,y,z);pesa(g,mat,col,w);};
  // ---------- PIERNAS Y BOTAS ----------
  lad((s,q)=>{const w=W.pierna(q),t=W.bota(q),x=s*.108,sf=fijo('sh'+q),pf=fijo('ft'+q);
    tubo([[.4,s*.111,.006,.05,.056],[.5,s*.11,-.004,.054,.06],[.58,s*.108,-.004,.059,.066],[.7,s*.103,0,.07,.078],[.82,s*.095,.002,.08,.09],[.92,s*.077,.004,.08,.094],[1,s*.066,.004,.07,.09]],'pano',NEGRO,w,{p:(a,y)=>(Math.sin(y*95+a*2)*.6+Math.sin(y*52-a))*.012*Math.exp(-(((y-.53)/.09)**2))});
    // caña alta, empeine y puntera
    tubo([[.09,s*.112,.012,.041,.05],[.13,s*.112,.01,.0405,.047],[.2,s*.112,.012,.048,.053],[.3,s*.111,.017,.058,.064],[.38,s*.111,.011,.058,.063],[.45,s*.11,.002,.061,.066],[.468,s*.11,.002,.063,.068],[.47,s*.11,.002,.05,.055]],'cuero',BOTA,t,{p:(a,y)=>Math.sin(y*110+Math.cos(a)*2)*.02*Math.exp(-(((y-.15)/.045)**2))});
    tubo([[.02,x,-.035,.04,.125],[.024,x,-.036,.046,.134],[.045,x,-.035,.047,.134],[.065,x,-.026,.045,.118],[.085,x,-.012,.043,.088],[.108,x,.002,.041,.06],[.13,x,.008,.036,.046]],'cuero',BOTA,t,{e:.92});
    tubo([[0,x,-.036,.001,.001],[.001,x,-.036,.046,.134],[.012,x,-.036,.05,.139],[.022,x,-.036,.049,.138],[.025,x,-.036,.04,.128]],'cuero','#0a0a0d',pf,{e:.9,k:2});
    lamina(18,8,(u,v)=>{const a=(u-.5)*2.5,k=1-v;return[x+Math.sin(a)*lerp(.0535,.0525,v),.026+.034*v,-.036-Math.cos(a)*lerp(.142,.1345,v)];},pf,'metal',ORO,'#5a3d1a',{c:V(x,0,-.03)});
    aro(.468,s*.11,.002,.0635,.0685,.0042,sf);
    for(const y of[.165,.235]){tubo([[y-.009,s*.112,.012,.03,.03],[y-.009,s*.112,.012,.049+(y-.165)*.09,.0545+(y-.165)*.09],[y+.009,s*.112,.012,.051+(y-.165)*.09,.0565+(y-.165)*.09],[y+.009,s*.112,.012,.03,.03]],'cuero','#2b2420',sf,{k:2});b.box('sh'+q,'metal',ORO,s*(.164+(y-.165)*.09),y,.008,.008,.026,.024);}
    // rodillera y espinillera de una pieza, en punta
    const rod=(u,v)=>{const k=u*2-1,an=Math.sin(PI*Math.min(1,.12+v*.98))**.7*.95,a=k*an,y=lerp(.565,.27,v)-Math.abs(k)*(.5-v)*.03,r=lerp(.064,.066,v)+.011*Math.exp(-(((v-.22)/.14)**2))+.007*(1-Math.abs(k));return[s*.11+Math.sin(a)*r,y,.008-Math.cos(a)*(r+.008)];};lamina(16,16,rod,sf,'coraza','#26304f','#0b0d14',{c:V(s*.11,.4,.03)});
    cordon([...linea(16,v=>rod(0,v)),...linea(16,v=>rod(1,1-v)).slice(1)],.0026,sf);
  });
  // ---------- CUERPO ----------
  const CU=[[.96,0,.002,.137,.108],[1.03,0,0,.127,.099],[1.09,0,-.001,.12,.093],[1.16,0,-.004,.128,.1],[1.25,0,-.007,.148,.114],[1.34,0,-.006,.163,.119],[1.42,0,-.001,.155,.106],[1.47,0,.006,.105,.084],[1.51,0,.01,.062,.064]];
  tubo(CU,'pano',AZ,W.torso,{s:40,p:(a,y)=>Math.sin(y*70+Math.sin(a*2)*2)*.008*Math.exp(-(((y-1.1)/.08)**2))});
  // punto sobre el abrigo: a es el giro desde el frente
  const sob=(y,a,o=0)=>{let t=0;for(let i=0;i<CU.length-1;i++)if(y>=CU[i][0]){t=(i+clamp((y-CU[i][0])/(CU[i+1][0]-CU[i][0]),0,1))/(CU.length-1);}const c=curvaA(CU,t);return[Math.sin(a)*(c[3]+o),y,c[2]-Math.cos(a)*(c[4]+o)];};
  // pechera cruzada: solapa, ribete y dos filas de botones
  lamina(16,22,(u,v)=>{const y=lerp(1.055,1.4,v),h=lerp(.42,.78,v);return sob(y,lerp(-h,h,u),.006);},W.torso,'pano',AZ2,NEGRO);
  lad(s=>{cordon(linea(18,v=>sob(lerp(1.055,1.4,v),s*lerp(.42,.78,v),.007)),.0032,W.torso);for(let i=0;i<4;i++){const y=1.095+i*.055,p=sob(y,s*lerp(.24,.46,(y-1.055)/.345),.009);bola(...p,.0088,.0088,.0045,W.torso,'metal',ORO);}});
  // cinturon
  tubo([[1.0,0,0,.1,.08],[1.0,0,0,.139,.111],[1.004,0,0,.142,.114],[1.044,0,0,.138,.11],[1.048,0,0,.134,.106],[1.048,0,0,.1,.08]],'cuero','#2a2220',fijo('hips'),{s:36,k:3});
  aro(1.004,0,0,.142,.114,.0024,fijo('hips'));aro(1.045,0,0,.138,.11,.0024,fijo('hips'));
  {const g=new THREE.CylinderGeometry(.036,.038,.01,28);g.rotateX(PI/2);g.translate(0,1.024,-.117);pesa(g,'coraza','#17203f',fijo('hips'));const t=new THREE.TorusGeometry(.037,.0045,8,32);t.translate(0,1.024,-.121);pesa(t,'metal',ORO,fijo('hips'));estrella(.032,.006,pon(0,1.024,-.128),fijo('hips'));}
  lad(s=>{const m=s>0?.95:1.05,x=Math.sin(m)*.155,z=-Math.cos(m)*.128;b.box('hips','cuero','#2a2220',x,.985,z,.062,.075,.036,0,-s*m,0);b.box('hips','cuero','#332925',x*1.03,1.004,z*1.05,.066,.036,.04,0,-s*m,0);b.sph('hips','metal',ORO,Math.sin(m)*.183,.992,-Math.cos(m)*.156,.006);});
  // ---------- FALDON DEL ABRIGO ----------
  // abierto por delante, con vuelo y pliegues hondos que nacen en la cintura
  const fal=(u,v,o=0)=>{const op=lerp(.2,.8,v**.8),a=lerp(op,PI*2-op,u),at=(1-Math.cos(a))/2,k=v**1.15,pl=(Math.cos(a*9)*.6+Math.cos(a*5+1)*.4)*.034*k,y=lerp(1.012,lerp(.4,.27,at),v),cad=.036*smooth(v/.12)*(1-k*.6),rx=lerp(.134,.24,k)+cad+pl+o,rz=lerp(.107,.205,k)+cad*.7+pl+o;return[Math.sin(a)*rx,y,-Math.cos(a)*rz+.02*k];};
  lamina(96,26,(u,v)=>fal(u,v),W.faldon,'pano',(x,y)=>'#'+new THREE.Color(AZ).lerp(new THREE.Color(AZ2),tramo(1.02-y,.1,.7)*.7).getHexString(),FORRO,{g:.006});
  cordon(linea(70,u=>fal(u,1)),.0042,W.faldon);for(const u of[0,1])cordon(linea(24,v=>fal(u,v)),.0042,W.faldon);
  cordon(linea(70,u=>fal(u,.945,.002)),.0018,W.faldon);
  // ---------- BRAZOS ----------
  lad((s,q)=>{const w=W.brazo(q),f=fijo('fa'+q),A=[[1.455,s*.14,0,.02,.036],[1.445,s*.172,0,.036,.046],[1.415,s*.192,0,.047,.054],[1.36,s*.204,0,.053,.058],[1.28,s*.209,0,.053,.057],[1.2,s*.212,0,.049,.053],[1.14,s*.215,.002,.048,.052],[1.07,s*.216,0,.047,.05],[.98,s*.218,0,.041,.044],[.9,s*.22,0,.033,.036]];
    tubo(A,'pano',AZ2,w,{p:(a,y)=>(Math.sin(y*105+a)*.7+Math.sin(y*60-a*2)*.5)*.026*Math.exp(-(((y-1.15)/.075)**2))});
    // guantelete acampanado, con puño vuelto
    tubo([[.885,s*.22,0,.027,.031],[.9,s*.22,0,.035,.039],[.95,s*.219,0,.041,.045],[1.02,s*.217,0,.049,.053],[1.075,s*.216,0,.058,.062],[1.08,s*.216,0,.057,.061],[1.072,s*.216,0,.044,.047]],'cuero',CUERO,f);
    aro(1.077,s*.216,0,.058,.062,.0038,f);aro(.905,s*.22,0,.037,.041,.0032,f);
    // chapa del antebrazo por fuera
    lamina(14,12,(u,v)=>{const k=u*2-1,a=k*Math.sin(PI*lerp(.2,.86,v))**.6*.95,y=lerp(1.105,.915,v),r=lerp(.064,.042,v)+.005*(1-Math.abs(k));return[s*(.217+Math.cos(a)*r),y,-Math.sin(a)*(r+.004)];},f,'coraza','#26304f','#0b0d14',{c:V(s*.21,1,0)});
    cordon(linea(10,v=>[s*(.217+lerp(.0645,.045,v)+.005),lerp(1.09,.93,v),0]),q==='R'?.0042:.0028,f,q==='R'?'glow':'metal',q==='R'?LUZ:ORO);
    // mano cerrada sobre el arma
    const h=fijo('ha'+q);tubo([[.905,s*.22,0,.029,.034],[.885,s*.2205,-.001,.0245,.031],[.86,s*.221,-.002,.0235,.037],[.832,s*.219,-.004,.0215,.0385],[.816,s*.216,-.006,.016,.034],[.812,s*.215,-.006,.002,.01]],'cuero',CUERO,h,{s:18});
    for(let k=0;k<4;k++){
      const z=.025-k*.019,r=[.008,.0092,.0096,.009][k],y=[.804,.797,.795,.798][k];
      const punta=[s*.172,y+.023,z-.004];
      cordon([[s*.222,.838,z],[s*.22,y+.013,z],[s*.209,y,z-.002],[s*.183,y,z-.004],punta],r,h,'cuero',CUERO,false,10);
      bola(...punta,r,r,r,h,'cuero',CUERO);
      bola(s*.236,.834,z,.007,.012,r,h,'coraza','#34415b');
    }
    cordon([[s*.212,.872,-.028],[s*.197,.851,-.041],[s*.179,.833,-.039]],.0098,h,'cuero',CUERO);bola(s*.179,.833,-.039,.0096,.0096,.0096,h,'cuero',CUERO);
  });
  // ---------- MANTO Y CAPUCHA ----------
  const man=(u,v,o=0)=>{const a=u*PI*2,sn=Math.sin(a),cs=Math.cos(a),fr=Math.max(0,cs),es=Math.max(0,-cs),q=v*PI/2,sv=Math.sin(q)**.85,cv=1-Math.cos(q),pl=(Math.cos(a*7+.6+v*1.6)*.6+Math.cos(a*12-v*2)*.4)*.021*smooth(v*1.5)*(1-.6*Math.abs(sn)**4),rx=lerp(.07,.281,sv)+pl+o,rz=lerp(.07,cs>0?.155:.17,sv)+pl+o,bajo=.212+.071*fr**3+.13*es**2;return[sn*rx,1.535-bajo*cv,.008-cs*rz];};
  lamina(96,18,(u,v)=>man(u,v),W.manto,'pano',AZ,FORRO,{cose:1,c:V(0,1.3,0),y:1});
  cordon(linea(63,u=>man(u*63/64,1)),.0042,W.manto,'metal',ORO,true);cordon(linea(63,u=>man(u*63/64,.9,.002)),.0018,W.manto,'metal',ORO,true);
  // Costuras radiales y dos correas de cuero que sujetan el broche.
  lad(s=>{
    for(const a of [.115,.335])cordon(linea(26,v=>man(s*a,.21+.68*v,.001)),.0016,W.manto,'pano','#43527a');
    const tira=(u,v)=>man(s*(.012+.164*v),.47+.17*Math.sin(v*PI)-.12*v+(u-.5)*.068,.006);
    lamina(6,32,tira,W.manto,'cuero','#49362c',NEGRO);
    for(const u of [.1,.9])cordon(linea(32,v=>tira(u,v)),.0011,W.manto,'cuero','#b48a58');
    for(const v of [.08,.87])bola(...tira(.5,v),.006,.006,.006,W.manto,'metal',ORO);
  });
  // hombrera derecha: tres chapas solapadas, montadas sobre la propia tela para que se muevan con ella
  for(const[v0,v1,an,o]of[[.66,.93,.088,.012],[.47,.75,.1,.017],[.3,.56,.095,.023]]){const ch=(u,v)=>{const k=u*2-1;return man(.25+k*an*(1-.2*v),lerp(v0,v1,v)-Math.abs(k)**2.5*(v-.15)*.13,o-.007*Math.abs(k)**4);};lamina(22,8,ch,W.manto,'coraza','#26304f','#0b0d14',{c:V(.1,1.3,0),y:1});cordon([...linea(10,v=>ch(0,v)),...linea(22,u=>ch(u,1)).slice(1),...linea(10,v=>ch(1,1-v)).slice(1)],.003,W.manto);}
  // cuello caido de la capucha
  tubo([[1.468,0,.004,.07,.07],[1.462,0,.004,.112,.104],[1.478,0,.006,.13,.12],[1.505,0,.01,.13,.12],[1.535,0,.014,.112,.108],[1.55,0,.016,.092,.092],[1.535,0,.014,.075,.076],[1.5,0,.012,.066,.066]],'pano',AZ,()=>({chest:.75,neck:.25}),{s:44,p:(a,y)=>(Math.sin(a*3+y*40)+Math.sin(a*5-y*70))*.022});
  // broche
  {const g=new THREE.CylinderGeometry(.019,.021,.012,24);g.rotateX(PI/2);g.translate(0,1.478,-.12);pesa(g,'coraza','#17203f',fijo('chest'));estrella(.034,.007,pon(0,1.478,-.131),fijo('chest'));bola(0,1.478,-.139,.0068,.0068,.0045,fijo('chest'),'glow',LUZ);}
  estrella(.062,.004,pon(0,1.335,.178,-.32,PI),fijo('chest'));
  // amplia, con pico sobre la frente, caida por la nuca y pliegues que salen de la sien
  const cap=(u,v,o=0)=>{const t=u*2-1,a=t*2.62,k=Math.sqrt(Math.max(0,1-v**3)),ca=Math.cos(a),ab=Math.abs(a),br=(1-v)**2,pico=Math.exp(-((a/.55)**2)),pl=Math.sin(ab*4.2+v*6.5)*.0045*Math.min(1,v*5)*k,x=Math.sin(a)*(.114+o+pl)*k*(1-.1*pico*br),y=1.652+ca*((ca>0?.15:.155)+o+pl)*k+pico*.014*br-.022*v*v;return[x,y,lerp(-.1,.165,v)-br*(.03*Math.max(0,ca)-.045*Math.max(0,-ca)+.014*pico)];};
  lamina(56,28,(u,v)=>cap(u,v),fijo('head'),'pano',AZ,'#0a0e1c',{c:V(0,1.65,.02),y:1,g:.007});
  cordon(linea(44,u=>cap(u,0)),.0046,fijo('head'));cordon(linea(44,u=>cap(u,.07,.002)),.0017,fijo('head'));
  // ---------- CARA, EMBOZO Y FLEQUILLO ----------
  // solo la parte de la cara que se ve; el resto lo cubre un casquete de pelo
  {const g=cara().toNonIndexed(),P=g.attributes.position,q={position:[],normal:[],uv:[]};for(let i=0;i<P.count;i+=3)if([0,1,2].every(c=>P.getY(i+c)<1.725&&P.getZ(i+c)<.02))for(const n in q){const m=g.attributes[n].itemSize;q[n].push(...g.attributes[n].array.slice(i*m,(i+3)*m));}const c=new THREE.BufferGeometry();for(const n in q)c.setAttribute(n,new THREE.Float32BufferAttribute(q[n],n==='uv'?2:3));b.rig(c,'head','face','#fff');}
  lamina(40,16,(u,v)=>{const a=(u*2-1)*PI,y=lerp(1.7805,lerp(1.56,1.705,Math.max(0,Math.cos(a*.72))**1.5),v),p=punto(y,a),l=Math.hypot(p[0],p[1])||1,m=1+.006/l;return[p[0]*m,y+.005*(1-v),p[1]*m];},fijo('head'),'pelo','#111017',null,{c:V(0,1.68,0),y:1});
  tubo([[1.45,0,.012,.06,.06],[1.53,0,.012,.052,.054],[1.59,0,.012,.048,.052]],'pano',NEGRO,(x,y)=>{const k=tramo(y,1.52,1.58);return{neck:1-k,head:k};});
  // fondo oscuro de la capucha: cierra el hueco de la nuca
  tubo([[1.5,0,.05,.088,.06],[1.56,0,.055,.09,.07],[1.63,0,.06,.09,.075]],'pano','#0a0e1c',(x,y)=>{const k=tramo(y,1.5,1.58);return{neck:1-k,head:k};});
  const emb=(u,v,o=.004)=>{const a=(u*2-1)*2,c=Math.max(0,Math.cos(a)),y=lerp(1.536,1.6+.021*c**5,v),p=[0,1].map(k=>[-.02,-.007,.007,.02].reduce((q,d)=>q+punto(clamp(y+d*(1-v),1.536,1.64),a)[k]/4,0)),l=Math.hypot(p[0],p[1])||1,m=1+(o+.003*(1-v)+.0048*Math.sin(v*14+Math.abs(a)*3.4)*Math.min(1,(1-v)*4))/l;return[p[0]*m,y,p[1]*m];};
  lamina(48,22,(u,v)=>emb(u,v),fijo('head'),'pano',NEGRO,null,{c:V(0,1.57,0)});
  cordon(linea(36,u=>emb(u,1,.0045)),.0017,fijo('head'));
  // mechones: cintas curvas que acaban en punta [giro, largo, ancho, caida lateral]
  const r=rng(5),pelo=(a0,y1,an,la,o=0)=>{const n=12,L=linea(n,t=>{const a=a0+la*t*t,y=lerp(1.765,y1,t),p=punto(Math.min(y,1.77),a),l=Math.hypot(p[0],p[1])||1,m=1+(.009+o+.011*Math.sin(PI*Math.min(1,t*.95)))/l;return[V(p[0]*m,y,p[1]*m),a];});
    lamina(6,n,(u,v)=>{const i=Math.round(v*n),[p,a]=L[i],w=an*(v<.55?lerp(.75,1,v/.55):1-((v-.55)/.45)**1.5),k=u*2-1;return[p.x+Math.cos(a)*w*k,p.y,p.z+Math.sin(a)*w*k-Math.cos(a)*(1-k*k)*w*.45];},fijo('head'),'pelo',['#15131a','#1b1820','#211d26'][r()*3|0],'#0c0b10',{c:V(0,1.68,.02),g:.002});};
  for(const m of[[-1.2,1.588,.014,-.1],[-1,1.607,.0155,.14],[-.78,1.634,.016,.26],[-.55,1.622,.0165,.3],[-.33,1.652,.014,.24],[-.12,1.618,.0165,.26],[.14,1.655,.013,-.2],[.3,1.648,.0145,.3],[.5,1.626,.016,.28],[.74,1.63,.015,.2],[.95,1.598,.015,-.12],[1.18,1.58,.0135,.12]])pelo(...m);
  for(const m of[[-.9,1.66,.014,.35],[-.62,1.676,.015,.4],[-.4,1.638,.013,.42],[-.02,1.67,.0155,.34],[.2,1.632,.0125,.3],[.44,1.672,.015,.36],[.7,1.655,.014,.3]])pelo(...m,.007);
}
