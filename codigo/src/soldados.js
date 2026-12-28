// Soldados rivales: uniforme de camuflaje, chaleco portaplacas y equipo por piezas. Usa el mismo esqueleto que character.js
import {THREE,clamp,rng} from './util.js';
const PI=Math.PI;
// [uniforme, chaleco, correajes, distintivo, casco, guantes y botas]
const PAL=[['#8b8462','#5f5a40','#4a4633','#c9a06a','#6d6749','#3b3226'],['#5c6573','#2d3138','#23262c','#7fa7d8','#33373e','#1c1d20'],['#a58d68','#7d6a4a','#5e4f38','#d8b070','#8f7b58','#4a3b2a'],['#5f6b52','#3a4232','#2e3428','#8fc27a','#454d3a','#26231d'],['#6e5a4e','#42332e','#332a26','#e07050','#4d3d37','#231d1a'],['#83878d','#4b4f55','#3a3d42','#d0d4da','#5b5f65','#222326'],['#565260','#34303c','#292630','#b79af0','#3d3946','#1d1b20'],['#58706b','#33443f','#283532','#62d0c0','#3d4e49','#20211f'],['#948b74','#635b49','#4c4638','#f0d080','#736a56','#332c23']];
const PIEL=['#b98a6c','#8d5f44','#d0a184','#6b452f','#c2947a'];
const C1=new THREE.Color(),C2=new THREE.Color(),mez=(a,b,t)=>C1.set(a).lerp(C2.set(b),t);
// operador: el aspecto predeterminado del jugador. Todo de negro con mascara rigida propia (hueso con dos franjas por los ojos)
const OPERADOR=['#1d1e21','#141518','#0f1012','#d9d4c7','#18191c','#0d0d0f'];
export function soldado(b,{limbs,torso,cabeza},i,team,op=false){
  const p=op?OPERADOR.slice():PAL[i%PAL.length].slice(),v=op?1:i%5;if(!op&&team===0){p[0]='#5b7396';p[1]='#2a3750';p[2]='#1f293c';p[3]='#58a6ff';p[4]='#3a4a68';}if(!op&&team===1){p[0]='#96584c';p[1]='#4a2c28';p[2]='#35211e';p[3]='#ff5a44';p[4]='#633a34';}
  const[UN,CH,CO,DI,CA,GU]=p,N='nailon',D='dura',G='goma',lad=f=>{f(1,'R');f(-1,'L');};
  limbs(b,{pants:UN,boot:GU,sleeve:UN,glove:GU,leg:1.07,arm:1.08,wr:.05,tela:'camo',cuero:G,sol:1});torso(b,UN,.03,'camo');
  // ---------- chaleco portaplacas ----------
  const placa=(y0,y1,w,z,d,m,c,rx=0)=>{const s=new THREE.Shape(),h=y1-y0,k=w/2;s.moveTo(-k+.02,-h/2);s.lineTo(k-.02,-h/2);s.quadraticCurveTo(k,-h/2,k,-h/2+.02);s.lineTo(k,h*.16);s.lineTo(k*.68,h/2);s.lineTo(-k*.68,h/2);s.lineTo(-k,h*.16);s.lineTo(-k,-h/2+.02);s.quadraticCurveTo(-k,-h/2,-k+.02,-h/2);const g=new THREE.ExtrudeGeometry(s,{depth:d-.016,bevelThickness:.008,bevelSize:.008,bevelOffset:-.008,bevelSegments:2,curveSegments:4,steps:1});g.translate(0,0,-(d-.016)/2);const P=g.attributes.position,sg=Math.sign(z);for(let q=0;q<P.count;q++)P.setZ(q,P.getZ(q)-sg*Math.pow(Math.abs(P.getX(q))/k,2)*.034);g.computeVertexNormals();g.rotateX(rx);g.translate(0,(y0+y1)/2,z);b.rig(g,'chest',m,c);};
  b.loft([[1.07,0,-.004,.172,.134,'spine'],[1.12,0,-.005,.178,.139,'spine'],[1.24,0,-.006,.184,.144,'spine','chest',.6],[1.33,0,-.006,.182,.14,'chest'],[1.345,0,-.006,.17,.13,'chest']],N,CO,{s:22,e:.72});
  placa(1.115,1.44,.292,-.158,.04,N,CH,-.03);placa(1.13,1.455,.292,.146,.04,N,CH,.03);
  // hombreras y cinchas MOLLE cosidas
  lad(s=>{b.loft([[1.405,s*.098,-.132,.03,.014,'chest'],[1.47,s*.106,-.088,.031,.013,'chest'],[1.505,s*.112,-.03,.032,.0125,'chest'],[1.508,s*.112,.03,.032,.0125,'chest'],[1.47,s*.106,.095,.031,.013,'chest'],[1.41,s*.098,.13,.03,.014,'chest']],N,CH,{s:12,e:.6});b.box('chest',D,CO,s*.099,1.428,-.139,.04,.018,.016);});
  for(let k=0;k<3;k++)b.box('chest',N,CO,0,1.335+k*.027,-.1815,.2-k*.03,.012,.006,-.03);for(let k=0;k<6;k++)b.box('chest',N,CO,0,1.17+k*.042,.171,.25,.014,.006,.03);
  // tres portacargadores con el cargador asomando
  for(const x of[-.09,0,.09]){const z=-.188+Math.abs(x)*.12,r=-x*1.3;b.box('spine',N,CO,x,1.165,z,.076,.118,.036,0,r);b.box('spine',G,'#17181a',x,1.234,z,.056,.05,.022,0,r);b.box('spine',G,'#101113',x,1.262,z,.06,.012,.026,0,r);b.box('spine',N,CH,x,1.195,z-.0185,.02,.062,.006,0,r);}
  b.box('chest',N,CO,-.062,1.338,-.187,.088,.056,.02,-.03);b.box('chest',N,DI,-.062,1.384,-.186,.062,.026,.006,-.03);b.box('chest',N,CO,.078,1.352,-.186,.052,.076,.028,-.03);
  // radio con antena, tijeras de trauma y linterna
  b.box('chest',G,'#16181b',.158,1.3,-.122,.044,.1,.036,0,-.5);b.box('chest',D,'#2a2d31',.158,1.355,-.122,.032,.016,.024,0,-.5);b.tubo('chest',G,'#0f1012',[[.166,1.36,-.118],[.17,1.45,-.108],[.176,1.55,-.09]],.0042);b.tubo('chest',G,'#0f1012',[[.146,1.362,-.12],[.12,1.42,-.15],[.09,1.45,-.13],[.075,1.5,-.075]],.003);
  // espalda: mochila de asalto o funda de agua
  if(v%2===0){b.box('chest',N,CH,0,1.305,.226,.245,.33,.115,.02);b.box('chest',N,CO,0,1.255,.292,.2,.17,.05,.02);b.box('chest',N,CH,0,1.415,.285,.19,.075,.035,.1);lad(s=>{b.box('chest',N,CO,s*.07,1.3,.319,.018,.25,.007);b.box('chest',D,'#1b1c1e',s*.07,1.345,.323,.024,.02,.01);b.box('chest',N,CO,s*.132,1.25,.225,.035,.15,.08);});b.tubo('chest',N,DI,[[-.1,1.475,.23],[0,1.49,.235],[.1,1.475,.23]],.018);}
  else{b.box('chest',N,CO,0,1.32,.185,.17,.26,.045,.03);b.box('spine',N,CH,0,1.13,.158,.21,.09,.05);b.tubo('chest',G,'#26282b',[[.05,1.44,.19],[.1,1.5,.12],[.125,1.5,.0],[.12,1.42,-.13],[.1,1.33,-.185]],.0055);}
  // ---------- cinturon, pistolera y bolsas ----------
  b.loft([[.945,0,0,.171,.129,'hips'],[.955,0,0,.176,.134,'hips'],[.995,0,0,.174,.132,'hips'],[1.002,0,0,.168,.126,'hips']],N,CO,{s:22});b.box('hips',D,'#1b1c1e',0,.973,-.135,.054,.04,.014);
  b.box('hips',N,CO,-.178,.95,-.03,.052,.11,.09);b.box('hips',N,CO,-.165,.945,.078,.07,.13,.06,0,.5);b.box('hips',N,CH,.12,.96,.118,.1,.085,.05,0,-.35);lad(s=>b.box('hips',N,CO,s*.085,.957,-.128,.05,.075,.03,0,-s*.35));
  b.box('hips',N,CO,.188,.93,-.01,.014,.1,.05,0,0,-.06);b.box('thR',D,'#1d1e20',.204,.81,-.012,.036,.15,.062,.1,0,-.04);b.box('thR',G,'#131416',.208,.892,.012,.026,.06,.036,.35);b.box('thR',D,'#202226',.206,.905,-.03,.024,.03,.075,.1);for(const y of[.845,.775])b.tor('thR',N,CO,.102,y,0,.106-(.845-y)*.12,.0085);
  b.box('thL',N,CO,-.198,.76,-.01,.038,.13,.1);b.box('thL',N,CH,-.2,.805,-.01,.042,.04,.105);
  // ---------- rodilleras, coderas y distintivos ----------
  lad((s,q)=>{b.concha('sh'+q,D,'#1d1e20',s*.11,.5,-.05,.064,.082,.058,-1);b.concha('sh'+q,D,CO,s*.11,.503,-.057,.045,.056,.062,-1);for(const y of[.535,.462])b.tor('sh'+q,N,CO,s*.111,y,.004,.092,.006);b.concha('fa'+q,D,'#1d1e20',s*.216,1.115,.022,.046,.056,.048,1);
    b.loft([[1.275,s*.211,0,.0745,.079,'ua'+q],[1.28,s*.211,0,.0765,.081,'ua'+q],[1.312,s*.21,0,.0775,.082,'ua'+q],[1.317,s*.21,0,.0755,.08,'ua'+q]],N,DI,{s:18});b.box('ua'+q,N,CO,s*.283,1.37,0,.01,.062,.056);b.box('fa'+q,G,'#121315',s*.222,.925,-.0,.098,.022,.1);});
  b.box('faL',D,'#17181a',-.222,.925,-.056,.044,.036,.014);b.box('faL','lente','#2b3f55',-.222,.925,-.0645,.034,.026,.004);
  // ---------- bolsillos, costuras y equipo menudo ----------
  // bolsillos de carga en el lateral del muslo (tapa con dos broches) y de manga con cierre de velcro
  lad((s,q)=>{if(!(s>0&&v%3===1)){b.box('th'+q,'camo',UN,s*.198,.645,-.012,.026,.13,.112,0,0,s*.04);b.box('th'+q,'camo',mez(UN,'#000',.12).getStyle(),s*.212,.712,-.012,.02,.036,.118,0,0,s*.04);for(const z of[-.042,.018])b.sph('th'+q,G,'#1a1a1a',s*.223,.706,z,.0055,.0055,.0035);}
    b.box('ua'+q,'camo',UN,s*.279,1.29,-.004,.016,.074,.07);b.box('ua'+q,N,mez(UN,'#000',.2).getStyle(),s*.285,1.318,-.004,.008,.022,.072);
    // costura lateral del pantalon y pliegue del tobillo
    b.box('sh'+q,'camo',mez(UN,'#000',.25).getStyle(),s*.188,.38,0,.006,.16,.008);});
  // torniquete en la hombrera izquierda, asa de arrastre y cuchillo de cinturon
  b.cyl('chest',G,'#141516',-.104,1.452,-.122,.017,.078,.32,0,.018,14);b.box('chest',D,'#2a2a2a',-.104,1.47,-.138,.03,.01,.012,.3);
  b.tubo('chest',N,CO,[[-.06,1.43,.17],[-.045,1.47,.175],[.045,1.47,.175],[.06,1.43,.17]],.009);
  b.box('hips',G,'#121314',-.118,.93,-.126,.03,.13,.016,0,.45,.12);b.box('hips',D,'#232527',-.118,1.005,-.127,.022,.03,.02,0,.45,.12);
  // bolsa de descarga plegada atras y cinchas del faldon
  b.box('hips',N,CO,0,.925,.142,.13,.07,.035,-.1);for(const x of[-.09,.09])b.box('hips',D,'#18191b',x,.963,-.13,.03,.012,.008,0,-x*3);
  if(v!==1&&v!==3){b.box('head',D,'#16171a',.05,1.79,.06,.022,.026,.022,.6,0,-.4);b.box('head','lente','#3a2220',.05,1.805,.068,.014,.006,.014,.6,0,-.4);}
  // ---------- cuello y cabeza ----------
  const SK=PIEL[(i*3+1)%5],MA=['#2b2a28','#1b1c1f','#7a6a4e','#33372e','#26211f'][v],ojos=(y0,y1,piel=SK,m=MA)=>cabeza(b,(x,y,z)=>y>y0&&y<y1&&z<.02?piel:m);
  b.loft([[1.45,0,.006,.105,.09,'chest'],[1.49,0,.01,.08,.078,'chest','neck',.5],[1.525,0,.012,.07,.072,'neck'],[1.555,0,.01,.066,.07,'neck','head',.5],[1.575,0,.008,.06,.064,'head']],'tela',MA,{s:18,wr:.06});
  // casco FAST: borde mas alto en las orejas y mas bajo en la nuca
  const casco=(c,funda)=>{const n=30,m=12,P=[],X=[],R=[.102,.105,.126],cy=1.692,cz=.008;for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){const a=k/n*PI*2,ca=Math.cos(a),sa=Math.sin(a),lado=Math.pow(Math.abs(sa),6),fr=Math.max(0,ca),bor=.004+lado*.012-Math.pow(Math.max(0,-ca),1.5)*.052+(fr>.6?.004:0),t=j/m,th=Math.asin(clamp(bor/R[1],-1,1)),e=th+(PI/2-th)*t,q=Math.cos(e),f=1+(j===0?.035:j===1?.012:0)+(t>.3&&t<.75&&Math.abs(sa)<.32?.012:0);P.push(sa*q*R[0]*f,cy+Math.sin(e)*R[1],cz-ca*q*R[2]*f);}
    for(let j=0;j<m;j++)for(let k=0;k<n;k++){const a=j*(n+1)+k,d=a+n+1;X.push(a,a+1,d,a+1,d+1,d);}for(let j=0,k=0;k<n;k++)X.push(k,k+1,k);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(X);g.computeVertexNormals();{const N=g.attributes.normal;if(N.getY(m*(n+1)-n)<0){for(let q=0;q<X.length;q+=3){const t=X[q];X[q]=X[q+1];X[q+1]=t;}g.setIndex(X);g.computeVertexNormals();}const M=g.attributes.normal;for(let j=0;j<=m;j++){const a=j*(n+1),z=a+n,x=M.getX(a)+M.getX(z),y=M.getY(a)+M.getY(z),w=M.getZ(a)+M.getZ(z),l=Math.hypot(x,y,w)||1;M.setXYZ(a,x/l,y/l,w/l);M.setXYZ(z,x/l,y/l,w/l);}}b.rig(g,'head',funda?'camo':D,c);
    // carriles laterales, soporte de vision nocturna, velcros y barboquejo
    lad(s=>{b.box('head',D,'#17181a',s*.105,1.722,.012,.012,.02,.105,0,-s*.03);b.box('head',D,'#17181a',s*.1,1.712,-.045,.014,.016,.05,.25,s*.32);b.tubo('head',N,CO,[[s*.094,1.7,-.05],[s*.083,1.63,-.042],[s*.05,1.565,-.052],[s*.012,1.545,-.06]],.0048);b.tubo('head',N,CO,[[s*.09,1.69,.06],[s*.084,1.63,-.0],[s*.08,1.612,-.034]],.0045);});
    b.box('head',D,'#141517',0,1.727,-.118,.042,.046,.012,-.35);b.box('head',D,'#1f2124',0,1.728,-.126,.026,.03,.01,-.35);b.box('head',N,DI,0,1.768,.082,.05,.03,.012,.95);},
  // gafas balisticas: marco de goma y lente envolvente
  gafas=(l='#1d2a33',y=1.6385)=>{const arco=(z0,al,an,c,m)=>{const g=new THREE.CylinderGeometry(an,an,al,22,1,true,PI-.98,1.96);g.scale(1,1,.92);g.translate(0,y,z0);b.rig(g,'head',m,c);};arco(-.012,.062,.0935,'#111214',G);arco(-.0135,.044,.0965,l,'lente');for(const o of[-.028,.028])b.tubo('head',G,'#131416',[[-.079,y+o*.8,-.066],[-.045,y+o,-.0975],[0,y+o*(o<0?.75:1),-.107],[.045,y+o,-.0975],[.079,y+o*.8,-.066]],.0052);b.loft([[y-.014,0,.006,.0865,.103,'head'],[y+.014,0,.006,.0875,.104,'head']],N,'#1a1b1d',{s:22,e:1});},
  cascos=()=>lad(s=>{b.sph('head',G,'#1c1e20',s*.088,1.632,.012,.024,.041,.034);b.box('head',D,'#2b2e31',s*.107,1.632,.012,.012,.05,.038);if(s<0)b.tubo('head',G,'#131416',[[-.1,1.605,-.01],[-.092,1.572,-.055],[-.052,1.558,-.098],[-.03,1.56,-.104]],.0034);});
  if(v===0){ojos(1.612,1.664);casco(CA);cascos();gafas();}
  if(v===1){ // encapuchado con mascara rigida
    ojos(9,9);if(op){// mascara del operador en dos colores partida por la mitad (grafito y arena), con una junta negra en el centro,
      // cuencas rasgadas y ojos rojos que brillan
      const ojo=(x,y)=>{const ax=Math.abs(x),u=(ax-.031)/.021,v=(y-1.636+(ax-.031)*.28)/.0085;return Math.hypot(u,v);};
      cabeza(b,(x,y,z)=>{const ax=Math.abs(x),o=ojo(x,y),junta=ax<.0028?1:0,borde=clamp((ax-.05)*10,0,.4),base=x<0?'#26282c':'#a38d66',hueco=clamp((1.35-o)*3,0,1);return mez(base,'#060607',Math.max(hueco,junta,borde));},D,1.035,(x,y,z)=>z<-.012&&y<1.695);
      lad(s=>{const g=new THREE.SphereGeometry(1,16,10);g.scale(.0185,.0058,.005);g.rotateZ(-s*.27);g.translate(s*.031,1.6365,-.0905);b.rig(g,'head','glow','#ff2414');});}
    else cabeza(b,(x,y,z)=>{const ax=Math.abs(x),o=Math.hypot((ax-.0305)/.0185,(y-1.637)/.0125),d=y<1.578&&y>1.55&&ax<.034&&(Math.abs(((ax*1000+2)%9)-4.5)>3.2);const h=d?1:clamp((1.3-o)*3.2,0,1),n=clamp(1.6-Math.hypot(ax/.0055,(y-1.59)/.0095),0,1),s=clamp((1.6-y)*6,0,.3)+clamp((ax-.045)*9,0,.35);return mez('#bdb9ae','#0b0b0c',Math.max(h,n,s));},D,1.035,(x,y,z)=>z<-.012&&y<1.695);
    if(!op)lad(s=>b.sph('head','lente','#1a0d0d',s*.0305,1.637,-.0875,.0135,.0085,.006));
    b.capucha('head','camo',UN,N);
    if(op){// cascos con microfono sobre la capucha y braga de malla al cuello
      lad(s=>{b.cyl('head',G,'#121315',s*.128,1.64,.008,.036,.026,0,PI/2,.036,18);b.cyl('head',D,'#26282b',s*.142,1.64,.008,.026,.006,0,PI/2,.026,18);});
      b.tubo('head',G,'#141517',[[-.128,1.67,.008],[-.11,1.76,.008],[0,1.812,.008],[.11,1.76,.008],[.128,1.67,.008]],.0075);
      b.tubo('head',G,'#0f1012',[[.13,1.62,-.012],[.11,1.585,-.07],[.06,1.565,-.108],[.032,1.568,-.114]],.0032);b.sph('head',G,'#0c0c0d',.03,1.568,-.115,.008,.008,.008);
      for(let k=0;k<4;k++)b.tor(k<2?'chest':'neck',N,k%2?'#121314':'#1a1b1d',0,1.462+k*.024,.006,.098-k*.009,.017,.08);}}
  if(v===2){ // mascara antigas y vision nocturna levantada
    ojos(9,9);casco(CA,true);cabeza(b,()=>'#1a1b1c',G,1.05,(x,y,z)=>z<-.02&&y<1.735&&y>1.55);lad(s=>{b.rueda('head',D,'#101113',s*.034,1.64,-.098,.0245,.014,s*.28);b.rueda('head','lente','#39504a',s*.0345,1.64,-.1035,.0205,.008,s*.28);b.rueda('head',D,'#25282a',s*.052,1.566,-.088,.027,.034,s*.62);b.rueda('head',D,'#3b3f41',s*.06,1.563,-.1005,.0215,.012,s*.62);});b.rueda('head',D,'#17181a',0,1.572,-.115,.0165,.018,0);
    b.box('head',D,'#17181a',0,1.752,-.133,.03,.034,.03,-.5);lad(s=>{const g=new THREE.CylinderGeometry(.0155,.017,.07,16);g.rotateX(PI/2-.65);g.translate(s*.022,1.782,-.158);b.rig(g,'head',D,'#1b1c1e');const l=new THREE.CylinderGeometry(.0125,.0125,.004,16);l.rotateX(PI/2-.65);l.translate(s*.022,1.8035,-.1865);b.rig(l,'head','lente','#1f5a3a');});}
  if(v===3){ // gorra, barba y gafas de sol
    const BA=['#2a1d15','#3d2a1c','#1a1412'][i%3];cabeza(b,(x,y,z)=>{const ax=Math.abs(x);if(y>1.7||z>.035&&y>1.6)return BA;const n=Math.sin(x*900)*Math.sin(y*760+x*310)*.12,q=ax<.02&&Math.abs(y-1.5645)<.0052,m=Math.max(clamp((1.5795-y)/.006,0,1),clamp((ax-.043)/.01,0,1)*clamp((1.628-y)/.014,0,1),ax<.024&&y>1.571&&y<1.583?.75:0);return q?'#8a5648':mez(SK,BA,clamp(m*.92+(m>.05?n:0),0,1));},'piel');b.loft([[1.47,0,.012,.058,.06,'neck'],[1.56,0,.01,.05,.054,'neck','head',.5]],'piel',SK,{s:16});
    b.loft([[1.688,0,.008,.0835,.105,'head'],[1.715,0,.006,.0855,.106,'head'],[1.752,0,.006,.079,.097,'head'],[1.782,0,.008,.056,.07,'head'],[1.794,0,.01,.012,.014,'head']],'camo',CA,{s:22});{const g=new THREE.CylinderGeometry(.078,.082,.007,26,1,false,PI-1.15,2.3);g.scale(1,1,1.15);g.rotateX(-.16);g.translate(0,1.686,-.092);b.rig(g,'head','camo',CA);}b.box('head',N,DI,0,1.728,-.098,.046,.028,.008,-.1);cascos();b.tubo('head',G,'#17181a',[[-.092,1.66,.012],[-.075,1.765,.012],[0,1.806,.012],[.075,1.765,.012],[.092,1.66,.012]],.0075);
    lad(s=>{b.sph('head','lente','#15181b',s*.031,1.6365,-.0915,.0235,.0165,.0085);b.tubo('head',D,'#111213',[[s*.05,1.642,-.082],[s*.074,1.64,-.045],[s*.08,1.636,.0]],.0026);});b.tubo('head',D,'#111213',[[-.052,1.6465,-.084],[0,1.6475,-.101],[.052,1.6465,-.084]],.0028);}
  if(v===4){ // casco pesado con visera y protector de mandibula
    ojos(9,9);casco(CA);b.loft([[1.545,0,-.012,.05,.074,'head'],[1.56,0,-.014,.066,.088,'head'],[1.6,0,-.012,.079,.096,'head'],[1.618,0,-.01,.0805,.0965,'head']],D,CO,{s:24,e:.9});for(let k=0;k<4;k++)b.box('head',G,'#08090a',0,1.568+k*.011,-.1005,.05-k*.004,.0045,.008,.08);const g=new THREE.CylinderGeometry(.103,.1,.078,26,1,true,PI-1.15,2.3);g.translate(0,1.66,-.018);b.rig(g,'head','lente','#1a232b');b.tubo('head',D,'#141517',[[-.095,1.7,-.06],[-.056,1.704,-.105],[0,1.706,-.122],[.056,1.704,-.105],[.095,1.7,-.06]],.0055);b.box('head',DI&&'nailon',DI,0,1.622,-.1105,.052,.006,.006);cascos();}
}
