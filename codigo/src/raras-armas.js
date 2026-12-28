// Armas especiales de zombis: solo salen en la caja misteriosa. Aqui, sus datos y sus modelos; lo que hacen esta en raras.js.
// No son enumerables en WEAPONS: no aparecen en la Armeria ni en ninguna lista.
const S=(pitch,body)=>({pitch,body,arc:1}),NO=['optic','boca','bajo','carg'],c={cls:'lanzadores',slot:1,price:0,dmg:60,sp:.01,rng:40,sin:NO};
export const RARAS={
 centella:{...c,name:'Centella',type:'Un rayo que salta de zombi en zombi',raro:'rayo',rof:52,mag:3,res:15,rel:2.6,rec:2.6,mv:.95,ads:.24,haz:'#7fd0ff',snd:S(1.5,1.6)},
 vendaval:{...c,name:'Vendaval',type:'Una ráfaga de aire que los manda volando',raro:'viento',rof:46,mag:2,res:12,rel:2.9,rec:4.4,mv:.92,ads:.26,haz:'#bfeee0',snd:S(.5,2)},
 escarcha:{...c,name:'Escarcha',type:'Los congela; luego se rompen de un golpe',raro:'hielo',rof:100,mag:6,res:36,rel:2.5,rec:1.2,mv:.96,ads:.22,haz:'#9fe6ff',snd:S(1.9,.8)},
 abismo:{...c,name:'Abismo',type:'Abre un agujero negro que se los traga',raro:'hueco',rof:40,mag:2,res:10,rel:3.1,rec:3.2,mv:.92,ads:.26,haz:'#a05aff',snd:S(.7,1.8)},
 menguante:{...c,name:'Menguante',type:'Los encoge: pásales por encima y saldrán volando',raro:'mini',rof:80,mag:5,res:30,rel:2.3,rec:1.4,mv:1,ads:.2,haz:'#ff7ad0',snd:S(2.1,.7)},
 // revolver de vapor: dispara balas de verdad y cada 6 tiros la caldera revienta en una nube que quema (mixto: bala normal y efecto)
 vaporera:{cls:'pistolas',slot:2,price:0,sin:NO,name:'Caldera',type:'Cada 6 tiros suelta una nube de vapor hirviendo',raro:'vapor',mixto:1,dmg:150,rof:150,mag:6,res:48,rel:2.2,sp:.012,rec:3,rng:40,mv:1,ads:.18,haz:'#ffb36a',snd:{pitch:.82,body:1.45}}
};
export const TINTE_RARAS={centella:{b:'#4b3a2a',o:'#c9923f',g:'#5cc4ff'},vendaval:{b:'#5a6a62',o:'#c8b070',g:'#8ff0d0'},escarcha:{b:'#8fa9b8',o:'#e2edf2',g:'#8fe8ff'},abismo:{b:'#1d1828',o:'#7a5a9a',g:'#a24dff'},menguante:{b:'#a83a5a',o:'#e8d6b0',g:'#ff6ad0'},vaporera:{b:'#4a3220',o:'#c9923f',g:'#ffb36a'}};
export const modelosRaras=(B,grip)=>{
  const lados=fn=>{for(const s of[-1,1])fn(s);};
  const culata=g=>{g.ex([[-.12,.094],[-.12,.036],[-.3,-.02],[-.35,-.03],[-.35,.086]],.036,'base',{b:.01});g.box(-.366,-.348,-.036,.09,.04,'dark');};
  B.centella=g=>{
    g.ex([[-.13,.03],[-.04,.014],[.16,.014],[.2,.034],[.2,.092],[-.1,.1],[-.13,.084]],.05,'base',{b:.01});culata(g);
    // tres bombillas de vacio entre dos varillas de laton
    for(const x of[-.02,.02])g.tube(.19,.58,.046,.006,'gold',{x});
    for(let i=0;i<3;i++){const f=.05+i*.055;g.disc(f,.104,.02,.034,'gold');g.torno([[f-.018,0],[f-.018,.012],[f,.019],[f+.018,.012],[f+.018,0]],.128,'glow');}
    g.tube(.19,.6,.074,.011,'metal');for(let i=0;i<6;i++)g.ring(.24+i*.055,.074,.021+(i%2)*.007,.0045,i%2?'glow':'gold');
    for(const a of[0,1,2]){const t=a*2.094+.52;g.tube(.58,.68,.074+Math.sin(t)*.024,.0045,'metal',{x:Math.cos(t)*.024});}
    g.torno([[.6,0],[.605,.012],[.62,.016],[.635,.012],[.64,0]],.074,'glow');
    g.ex([[.06,.016],[.13,.016],[.128,-.075],[.062,-.075]],.036,'gold',{g:'mag',b:.006});g.box(.075,.115,-.06,.0,.04,'glow',{g:'mag',b:.002});
    g.guard(-.012,.05,.016,.042);grip(g,-.04,.018,'wood',1.05);
    return{muzzle:[.68,.074],rail:[0,.15],sight:.165,under:[.3,.05],fore:[.28,.03],grip:[-.054,-.026],mag:[.095,-.03],charm:[-.13,.03],eject:[.02,.08]};
  };
  B.vendaval=g=>{
    g.ex([[-.13,.024],[.14,.012],[.18,.03],[.18,.1],[-.1,.108],[-.13,.088]],.06,'base',{b:.012});culata(g);
    // deposito de aire y trompeta
    g.torno([[-.08,0],[-.075,.02],[-.05,.032],[.1,.032],[.125,.02],[.13,0]],.138,'gold');for(const f of[-.03,.03,.09])g.ring(f,.138,.033,.004,'metal');
    g.torno([[.17,0],[.17,.034],[.28,.03],[.36,.034],[.44,.05],[.5,.078],[.505,.084],[.5,.08],[.44,.045],[.42,0]],.072,'metal');g.ring(.502,.072,.082,.006,'gold');
    for(let i=0;i<4;i++)g.ring(.2+i*.045,.072,.035,.004,i%2?'glow':'gold');
    g.torno([[.4,0],[.41,.026],[.425,.03],[.43,0]],.072,'glow');
    lados(s=>g.tube(.1,.3,.118,.006,'metal',{x:s*.02}));
    g.torno([[.05,0],[.05,.022],[.13,.022],[.13,0]],-.02,'glow',{g:'mag'});g.box(.045,.135,-.012,.02,.04,'dark',{g:'mag'});
    g.guard(-.02,.04,.014,.042);grip(g,-.05,.018,'wood',1.05);
    g.ex([[.22,.036],[.26,.036],[.25,-.05],[.215,-.05]],.032,'wood',{b:.009});
    return{muzzle:[.5,.072],rail:[0,.172],sight:.186,under:[.3,.03],fore:[.237,-.01],vert:1,grip:[-.064,-.026],mag:[.09,-.02],charm:[-.13,.03],eject:[.02,.09]};
  };
  B.escarcha=g=>{
    g.ex([[-.12,.03],[-.03,.016],[.15,.016],[.2,.038],[.2,.094],[-.09,.102],[-.12,.086]],.046,'base',{b:.01});culata(g);
    g.tube(.19,.44,.066,.014,'metal');g.ex([[.19,.03],[.36,.04],[.36,.052],[.19,.054]],.034,'gold',{b:.005});
    // cristales de hielo que salen del cañon
    for(const[f,h,x]of[[.2,.05,0],[.25,.07,.01],[.3,.055,-.008],[.35,.04,.006]])g.ex([[f,.076],[f+.03,.076],[f+.045,.076+h],[f+.012,.076+h*.62]],.016,'glow',{x,b:.003});
    lados(s=>{for(const f of[.23,.31])g.ex([[f,.05],[f+.03,.056],[f+.05,.04]],.008,'glow',{x:s*.022,b:.002});g.ex([[-.08,.05],[.1,.046],[.12,.06],[-.08,.068]],.004,'glow',{x:s*.0235,b:0});});
    g.torno([[.43,0],[.43,.02],[.48,.03],[.485,.026],[.47,0]],.066,'metal');g.ring(.482,.066,.028,.003,'glow');
    g.torno([[.05,0],[.05,.02],[.06,.026],[.12,.026],[.13,.02],[.13,0]],-.022,'glow',{g:'mag'});for(const f of[.056,.122])g.ring(f,-.022,.026,.003,'metal',{g:'mag'});g.box(.05,.13,.0,.024,.03,'dark',{g:'mag'});
    g.guard(-.016,.044,.016,.042);grip(g,-.044,.02,'dark',1.05);
    return{muzzle:[.485,.066],rail:[0,.112],sight:.15,under:[.28,.036],fore:[.27,.034],grip:[-.058,-.024],mag:[.09,-.03],charm:[-.12,.03],eject:[.02,.08]};
  };
  B.abismo=g=>{
    g.ex([[-.13,.024],[.14,.014],[.18,.034],[.18,.1],[-.1,.108],[-.13,.088]],.056,'base',{b:.012});culata(g);
    // dos garras que sujetan una esfera dentro de sus aros
    for(const y of[1,-1])g.ex([[.17,.066+y*.02],[.3,.066+y*.062],[.44,.066+y*.07],[.52,.066+y*.03],[.5,.066+y*.024],[.42,.066+y*.05],[.3,.066+y*.044],[.17,.066+y*.006]],.022,'gold',{b:.005});
    const n=9,L=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI;L.push([.37-Math.cos(a)*.034,Math.sin(a)*.034]);}g.torno(L,.066,'dark');
    g.ring(.37,.066,.044,.0035,'glow');g.ring(.37,.066,.043,.003,'glow',{side:1});
    g.tube(.17,.33,.066,.008,'glow');for(let i=0;i<3;i++)g.ring(.2+i*.04,.066,.016,.004,'metal');
    lados(s=>{for(let i=0;i<4;i++)g.ex([[-.08+i*.05,.044],[-.05+i*.05,.044],[-.04+i*.05,.08],[-.07+i*.05,.08]],.004,'glow',{x:s*.0285,b:0});});
    g.ex([[.05,.016],[.13,.016],[.12,-.06],[.06,-.06]],.04,'gold',{g:'mag',b:.008});g.disc(.09,-.024,.018,.044,'glow',{g:'mag'});
    g.guard(-.02,.04,.014,.042);grip(g,-.05,.018,'dark',1.05);
    return{muzzle:[.44,.066],rail:[0,.116],sight:.142,under:[.24,.03],fore:[.22,.02],grip:[-.064,-.026],mag:[.09,-.02],charm:[-.13,.03],eject:[.02,.09]};
  };
  // si el modelo de verdad no ha cargado, la Caldera se ve como una Cobra
  B.vaporera=g=>B.cobra(g);
  B.menguante=g=>{
    // pistola de rayos de tebeo: cuerpo de gota, aletas y aros cada vez mas pequeños
    g.torno([[-.13,0],[-.12,.022],[-.08,.04],[0,.048],[.08,.04],[.15,.022],[.16,0]],.07,'base');
    g.ex([[-.1,.1],[-.02,.114],[.02,.108],[-.13,.16]],.008,'gold',{b:.002});lados(s=>g.ex([[-.09,.066],[0,.074],[-.12,.05]],.03,'gold',{x:s*.052,b:.003}));
    g.tube(.14,.36,.07,.009,'metal');[.034,.028,.022,.017].forEach((r,i)=>g.ring(.18+i*.045,.07,r,.005,i%2?'glow':'gold'));
    g.torno([[.35,0],[.352,.012],[.366,.017],[.38,.012],[.385,0]],.07,'glow');
    lados(s=>g.disc(.0,.074,.018,.006,'glow',{x:s*.047}));
    g.torno([[-.02,0],[-.02,.014],[.04,.014],[.04,0]],.016,'glow',{g:'mag'});
    g.guard(-.012,.052,.03,.044);grip(g,-.045,.034,'gold',1.12);
    return{muzzle:[.385,.07],rail:[0,.12],sight:.135,under:[.1,.03],fore:[-.03,-.03],grip:[-.058,-.014],mag:[.01,.01],charm:[-.1,.03],eject:[.02,.1]};
  };
};
