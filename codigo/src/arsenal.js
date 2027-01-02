// Armas de otros juegos, cada una con su apartado en la armeria. Los modelos y los nombres inventados son propios; solo las armas reales llevan su nombre.
// jg = apartado. Numeros: los de WEAPONS (clasico y zombis) y, en DISPARO, los de la vida de 150 y el disparo de Valorant
export const JUEGOS=[['aether','Aether'],['val','Tipo Valorant'],['cod','Tipo Call of Duty'],['otros','Otros shooters']];
const P=(pitch,body,o)=>({pitch,body,...o});
export const ARMAS2={
 // ---------- Valorant ----------
 brisa:{jg:'val',name:'Brisa Auto',cls:'pistolas',slot:2,type:'Automática compacta · mantén pulsado',price:300,dmg:19,rof:855,mag:18,rel:1.55,sp:.032,rec:1.1,rng:11,mv:1.05,ads:.12,auto:1,snd:P(1.5,.6)},
 filo:{jg:'otros',name:'Filo',cls:'pistolas',slot:2,type:'Tres cuchillos arrojadizos · matan de un golpe, con caída',price:600,dmg:175,rof:115,mag:3,rel:1.4,sp:.004,rec:.1,rng:30,mv:1.1,ads:.12,hoja:1,sup:1,snd:P(1,.3),sin:['optic','boca','bajo','carg']},
 posta:{jg:'otros',name:'Posta',cls:'pistolas',slot:2,type:'Recortada · dos tiros a quemarropa',price:900,dmg:14,pel:9,rof:180,mag:2,rel:2,sp:.081,rec:3,rng:6,mv:1.02,ads:.15,snd:P(.82,1.4),sin:['optic','boca','bajo','carg']},
 susurro:{jg:'val',name:'Susurro',sup:1,cls:'subfusiles',slot:1,type:'Subfusil silencioso',price:2600,dmg:25,rof:845,mag:30,rel:1.9,sp:.028,rec:.6,rng:16,auto:1,mv:1.04,ads:.15,snd:P(1.3,.55)},
 trituradora:{jg:'val',name:'Trituradora',cls:'escopetas',slot:1,type:'Escopeta automática',price:3200,dmg:11,pel:9,rof:210,mag:7,rel:2.2,sp:.044,rec:2.2,rng:9,auto:1,mv:1,ads:.19,snd:P(.8,1.4)},
 niebla:{jg:'val',name:'Niebla',sup:1,cls:'asalto',slot:1,type:'Fusil de asalto con silenciador de serie',price:4000,dmg:31,rof:660,mag:30,rel:2.1,sp:.026,rec:.95,rng:33,auto:1,mv:.97,ads:.2,snd:P(1.16,.7)},
 // cad: desde la cadera, como la Marshal: quieto casi no se abre; cadMov: lo que se abre al moverte (rad a toda velocidad)
 llanero:{jg:'val',name:'Llanero',cls:'precisión',slot:1,type:'Francotirador ligero de palanca',price:2800,dmg:80,rof:120,mag:5,rel:2.4,sp:.07,cad:.07,cadMov:.034,rec:3,rng:50,mv:.98,ads:.26,snd:P(.84,1.5),optic:'x4',bolt:1},
 // ---------- Call of Duty ----------
 m4a1:{jg:'cod',name:'M4A1',cls:'asalto',slot:1,type:'Fusil de asalto para todo',price:3400,dmg:29,rof:680,mag:30,rel:1.9,sp:.025,rec:.75,rng:41,auto:1,mv:.98,ads:.18,snd:P(1.12,1)},
 scar:{jg:'cod',name:'SCAR-H',cls:'asalto',slot:1,type:'Fusil pesado · pocas balas y mucho daño',price:4200,dmg:37,rof:560,mag:20,rel:2.2,sp:.03,rec:1.2,rng:58,auto:1,mv:.94,ads:.22,snd:P(.86,1.35)},
 interv:{jg:'cod',name:'Intervention',cls:'precisión',slot:1,type:'Francotirador de cerrojo · para los quickscopes',price:6000,dmg:106,rof:64,mag:5,rel:2.8,sp:.1,rec:4.2,rng:22,mv:.95,ads:.22,snd:P(.66,2.1),optic:'x8',bolt:1},
 pulsar:{jg:'cod',name:'Púlsar',cls:'pistolas',slot:2,type:'Pistola de energía',price:25000,dmg:54,rof:230,mag:8,rel:2.3,sp:.012,rec:1.3,rng:28,mv:1,ads:.16,haz:'#b06bff',snd:P(1.7,1,{arc:1}),sin:['optic','boca']},
 // ---------- Otros ----------
 orion:{jg:'otros',name:'Orión',cls:'asalto',slot:1,type:'Fusil espacial de cargador enorme',price:4000,dmg:25,rof:720,mag:60,rel:2.4,sp:.038,rec:.6,rng:28,auto:1,mv:.97,ads:.2,snd:P(1.05,1)},
 mandibula:{jg:'otros',name:'Mandíbula',cls:'escopetas',slot:1,type:'Dos cañones, dos cartuchos a la vez',price:9000,dmg:17,pel:20,rof:60,mag:2,rel:1.7,sp:.065,rec:5,rng:13,mv:1.02,ads:.2,snd:P(.55,2.3),sin:['boca','bajo']},
 awp:{jg:'otros',name:'AWP',cls:'precisión',slot:1,type:'Francotirador de cerrojo',price:6200,dmg:115,rof:43,mag:5,rel:3.3,sp:.1,rec:4.5,rng:165,mv:.9,ads:.3,snd:P(.63,2.3),optic:'x8',bolt:1},
};
// Las de Valorant copian los datos del juego. Las demas mantienen su caracter: las de Call of Duty pierden menos punteria al moverte, pero la cabeza
// premia menos; todas matan en tiempos parecidos para que elegir una u otra sea cuestion de gusto
export function disparo(V){const c=id=>({...V[id]}),PIS=V.p19.e,PRE=V.eclipse.e,ESC=V.trueno.e,CR=[.5,.4,2.2,7],CS=[.3,.2,1.3,5],OR=[.9,.6,3.6,8];return{
 brisa:{auto:1,rof:855,mag:18,rel:1.55,run:.88,eq:.5,fb:[.65,.45],e:PIS,up:5,n:6,sd:1,gr:1.65,az:1.1,ar:1,d:[[11,48,22,18],[22,38,18,15],[1e9,30,15,12]]},
 filo:{rof:115,mag:3,rel:1.4,run:.96,eq:.4,fb:[.24,.06],e:[.1,.08,.42,2],up:.25,n:1,sd:.05,gr:0,az:1.12,ar:1,d:[[1e9,175,175,175]]},
 posta:{rof:180,mag:2,rel:2,run:.84,eq:.6,pel:9,fb:[4.3,3.8],e:ESC,up:6,n:1,sd:.6,gr:0,az:1.1,ar:1,d:[[5,26,20,16],[9,17,12,10],[1e9,8,6,5]]},
 susurro:{...c('px90'),rof:835,mag:28,rel:1.95,fb:[.35,.2],gr:1.25},
 niebla:{...c('aether'),rof:635,rel:2.25,gr:.85},
 trituradora:{como:'Judge',rof:210,mag:5,rel:2.2,run:.75,eq:1,pel:12,fb:[1.95,1.7],e:ESC,up:5,n:4,sd:.8,gr:.6,az:1.15,ar:1,d:[[7,30,15,13],[14,22,11,9],[1e9,14,7,6]]},
 llanero:{como:'Marshal',rof:125,mag:5,rel:2.5,run:.81,eq:1.25,fb:[.1,0],e:PRE,up:3,n:1,sd:.2,gr:0,az:2.5,ar:1,d:[[1e9,202,101,85]]},
 m4a1:{rof:780,mag:30,rel:2.2,run:.82,eq:.9,fb:[.3,.12],e:CR,up:4.6,n:10,sd:1.3,gr:1,az:1.3,ar:1,d:[[28,96,32,28],[1e9,74,27,23]]},
 scar:{rof:555,mag:20,rel:2.4,run:.78,eq:1.1,fb:[.28,.1],e:CR,up:6.4,n:8,sd:1.7,gr:1.2,az:1.3,ar:1,d:[[34,110,43,36],[1e9,90,36,30]]},
 interv:{rof:64,mag:5,rel:3,run:.8,eq:1.2,fb:[5,0],e:PRE,up:3.4,n:1,sd:.2,gr:0,az:3.2,ar:1,d:[[18,225,150,100],[1e9,210,138,94]]},
 pulsar:{rof:181,mag:8,rel:2.6,run:.82,eq:.9,fb:[.12,.08],e:CS,up:3.5,n:3,sd:.5,gr:.4,az:1.2,ar:1,d:[[16,110,75,60],[1e9,96,59,48]]},
 orion:{rof:930,mag:60,rel:2.7,run:.8,eq:1,fb:[.6,.45],e:OR,up:4.5,n:14,sd:1.7,gr:1.6,az:1.2,ar:1,d:[[18,78,26,23],[1e9,58,21,17]]},
 mandibula:{rof:120,mag:2,rel:1.9,run:.8,eq:1,pel:20,fb:[2.9,2.5],e:ESC,up:7,n:1,sd:.4,gr:0,az:1.1,ar:1,d:[[9,27,15,13],[14,17,10,8],[1e9,6,3.5,3]]},
 awp:{rof:38,mag:4,rel:3.7,run:.76,eq:1.4,fb:[5,0],e:PRE,up:3,n:1,sd:.2,gr:0,az:2.5,ar:1,d:[[1e9,400,150,86]]}};}
// dos piezas especiales por arma
const e=(k,name,note,v,o)=>[k,{name,note,v,...o}],D=(...L)=>Object.fromEntries(L),pct={
 balas:(n=.4)=>e('largo','Cargador largo',`+${n*100} % balas · recarga más lenta`,'tambor',{m:{mag:1+n,rel:1.15}}),
 rapido:(n=.15)=>e('gatillo','Gatillo fino',`+${Math.round(n*100)} % cadencia · más retroceso`,'gatillo',{m:{rof:1+n,rec:1.12}}),
 lejos:()=>e('canon','Cañón largo','+40 % alcance · −20 % dispersión','canon',{m:{rng:1.4,sp:.8}}),
 dura:()=>e('dura','Munición dura','+12 % daño · −8 % cadencia','bala',{m:{dmg:1.12,rof:.92}}),
 perfora:()=>e('perfora','Punta perforante','Atraviesa a un rival','canon',{perf:1}),
 cerrojo:()=>e('cerrojo','Cerrojo suave','+30 % cadencia','gatillo',{m:{rof:1.3}}),
 pluma:()=>e('pluma','Armazón ligero','Apuntas un 25 % antes · +6 % movilidad','gatillo',{m:{ads:.75,mv:1.06}}),
 suave:()=>e('suave','Muelle suave','−35 % retroceso','canon',{m:{rec:.65}})};
export const ESP2={
 filo:D(e('funda','Funda rápida','−25 % tiempo de recarga','nada',{m:{rel:.75}}),e('ligero','Hoja ligera','+25 % velocidad de lanzamiento','nada',{vel:1.25})),
 posta:D(e('choque','Choque cerrado','−18 % dispersión · apuntas más despacio','nada',{m:{sp:.82,ads:1.2}}),e('extractor','Extractor doble','−20 % tiempo de recarga','nada',{m:{rel:.8}})),
 brisa:D(e('rafaga','Selector turbo','+12 % cadencia · más retroceso','gatillo',{m:{rof:1.12,rec:1.3,sp:1.2}}),pct.balas(.5)),susurro:D(pct.balas(.5),pct.lejos()),
 trituradora:D(pct.balas(.6),e('dragon','Aliento de dragón','Prende fuego · −15 % daño','bala',{fuego:12,m:{dmg:.85}})),niebla:D(pct.lejos(),pct.rapido(.12)),llanero:D(pct.cerrojo(),e('perfora','Bala pesada','+12 % daño · −8 % cadencia','canon',{m:{dmg:1.12,rof:.92}})),
 m4a1:D(pct.suave(),pct.balas(.5)),scar:D(pct.balas(.5),pct.perfora()),
 interv:D(e('quick','Mira rápida','Apuntas un 35 % antes','gatillo',{m:{ads:.65}}),pct.cerrojo()),pulsar:D(e('pila','Pila doble','El doble de rayos · recarga más lenta','bobina',{m:{mag:2,rel:1.2}}),e('perfora','Rayo pasante','Atraviesa a un rival','bobina',{perf:1})),
 orion:D(pct.lejos(),pct.rapido(.12)),mandibula:D(e('gancho','Bisagra suelta','Recargas un 40 % antes','gatillo',{m:{rel:.6}}),e('fuego','Postas incendiarias','Prenden fuego · −15 % daño','bala',{fuego:16,m:{dmg:.85}})),awp:D(pct.pluma(),pct.cerrojo())};
// color de fabrica: b cuerpo, o adornos, g brillo
const VA={b:'#3f4c56',o:'#c9b48a',g:'#37d6c0'};
export const TINTE={matador:{b:'#2c2e33',o:'#c9a46a'},avispa:{b:'#3a3f46',o:'#e0b23a',g:'#ffcc33'},bengala:{b:'#c4561e',o:'#e3c38a',g:'#ff7a2a'},filo:{b:"#a9b1b8",o:"#3a3632",g:"#d8dde2"},posta:{...VA,b:"#632d22"},brisa:VA,susurro:VA,trituradora:VA,niebla:{...VA,o:'#8f9aa8'},llanero:VA,
 m4a1:{b:'#2b2e33'},scar:{b:'#8c7450',o:'#8a7350'},interv:{b:'#454a38'},pulsar:{b:'#dfe3e8',o:'#3a4654',g:'#b06bff'},
 orion:{b:'#d6d2c6',o:'#27405e',g:'#ff9a3a'},mandibula:{b:'#5a5450',o:'#9a7a44',g:'#ffb13a'},awp:{b:'#3d4a2b',o:'#33402a'}};
// ---------- MODELOS ----------
export const modelos=(B,grip,THREE)=>{
  // cerrojo con su bola, para los francotiradores
  const bolt=(g,f,y)=>{g.tube(f-.02,f,y,.012,'metal',{g:'slide'});const b=new THREE.CylinderGeometry(.005,.005,.05,8);b.rotateZ(-1.1);b.translate(.04,y-.012,-(f-.025));g.add(b,'metal','slide');const s=new THREE.SphereGeometry(.011,10,8);s.translate(.063,y-.024,-(f-.025));g.add(s,'dark','slide');};
  const miras=(g,a,b,y,h=.026)=>{for(const x of[-.012,.012])g.box(a,a+.01,y,y+h,.005,'dark',{b:0,x});g.box(b,b+.006,y,y+h-.002,.004,'dark',{b:0});};
  const lados=(fn)=>{for(const s of[-1,1])fn(s);};
  B.filo=g=>{
    // cuchillo de lanzar normal: hoja recta de acero (la que se pinta con el camuflaje), filo biselado delante,
    // lomo recto con la punta recortada y mango fino envuelto en cordel. Sin nada que brille: así la Doppler zafiro se nota
    g.ex([[-.014,.054],[.015,.054],[.016,.17],[.011,.214],[.0,.25],[-.006,.222],[-.014,.2]],.0055,'base',{r:.001});
    g.ex([[.01,.056],[.015,.054],[.016,.17],[.011,.214],[.0,.25],[.002,.222],[.008,.2],[.011,.17]],.0063,'metal',{r:.0007});
    g.ex([[-.009,.075],[-.0065,.075],[-.0065,.185],[-.009,.178]],.0062,'dark',{r:0});
    // guarda pequeña y mango con cordel
    g.ex([[-.022,.044],[.022,.044],[.022,.055],[-.022,.055]],.02,'dark',{b:.002});
    g.ex([[-.011,-.068],[.011,-.068],[.012,.044],[-.012,.044]],.018,'dark',{b:.003});
    for(let i=0;i<9;i++)g.box(-.0125,.0125,-.06+i*.0115,-.053+i*.0115,.0195,'goma',{b:.001});
    g.ex([[-.013,-.068],[.013,-.068],[.009,-.082],[-.009,-.082]],.02,'metal',{b:.002});g.disc(0,-.075,.004,.021,'dark',{s:10});
    return {muzzle:[.02,.2],rail:[0,.05],sight:.1,under:[0,0],fore:[.05,-.16],grip:[0,-.01],mag:[0,-.05],charm:[-.01,-.1],eject:[0,.05],anilla:[0,-.08]};
  };
  B.posta=g=>{
    grip(g,-.04,.035,'base',1.2);
    g.box(-.09,.075,.026,.097,.06,'dark',{b:.008});
    for(const x of [-.016,.016]){
      g.tube(.055,.29,.075,.015,'metal',{x,s:14});
      g.ring(.29,.075,.014,.002,'gold',{x});
      g.tube(.29,.291,.075,.012,'dark',{x});
    }
    g.box(.07,.22,.036,.065,.058,'base',{b:.007});
    g.box(.27,.28,.09,.099,.005,'gold');
    g.guard(-.012,.055,.028,.04);
    return{muzzle:[.29,.075],rail:[0,.098],sight:.098,under:[.12,.036],fore:[.14,.04],grip:[-.052,-.015],mag:[.05,.05],charm:[-.08,.03],eject:[.06,.08]};
  };
  B.brisa=g=>{g.box(-.09,-.045,-.126,-.08,.031,'dark',{g:'mag'});g.box(-.092,-.043,-.131,-.122,.034,'gold',{g:'mag'});g.ex([[-.085,.054],[.128,.054],[.134,.062],[.122,.09],[-.075,.092],[-.09,.078]],.031,'base',{g:'slide',b:.005});for(let i=0;i<5;i++)g.ex([[-.07+i*.009,.058],[-.066+i*.009,.058],[-.06+i*.009,.088],[-.064+i*.009,.088]],.033,'dark',{g:'slide',b:.0008});lados(s=>g.ex([[.0,.068],[.1,.068],[.106,.075],[.0,.075]],.003,'gold',{g:'slide',x:s*.0155,b:0}));
    g.ex([[-.075,.026],[.11,.03],[.12,.054],[-.08,.054]],.028,'dark');g.guard(-.004,.056,.03,.042);grip(g,-.032,.034,'dark',1.02);g.ex([[-.055,.0],[-.03,.0],[-.045,-.06],[-.068,-.06]],.035,'gold',{b:.002});g.tube(.12,.142,.074,.0085,'metal');g.box(.112,.118,.09,.099,.004,'white',{g:'slide',b:0});lados(s=>g.box(-.074,-.066,.09,.1,.005,'dark',{g:'slide',b:0,x:s*.006}));g.box(-.09,-.042,-.082,-.072,.032,'dark',{g:'mag'});g.box(-.08,-.046,-.074,-.01,.018,'metal',{g:'mag'});
    return{muzzle:[.142,.074],rail:[-.02,.092],sight:.099,under:[.085,.026],fore:[-.03,-.03],grip:[-.045,-.012],mag:[-.06,-.03],charm:[-.078,.0],eject:[.02,.08]};};
  B.susurro=g=>{g.ex([[-.12,.028],[-.04,.014],[.12,.014],[.17,.03],[.17,.098],[-.1,.102],[-.125,.084]],.042,'base',{b:.007});g.tube(.165,.4,.064,.0235,'dark',{s:8});g.tube(.17,.2,.064,.026,'gold',{s:8});for(let i=0;i<5;i++)g.ring(.23+i*.034,.064,.0235,.0016,'metal',{s:8});g.tube(.395,.405,.064,.014,'metal');g.rail(-.09,.15,.105);
    g.ex([[.13,.018],[.24,.03],[.24,.044],[.13,.04]],.036,'base');g.guard(-.002,.062,.016,.04);grip(g,-.028,.018);g.ex([[.074,.012],[.112,.012],[.112,-.15],[.076,-.155]],.024,'metal',{g:'mag',b:.004});g.ex([[.068,.016],[.12,.016],[.118,-.03],[.07,-.03]],.034,'dark');lados(s=>g.ex([[-.07,.05],[.08,.05],[.09,.06],[-.07,.06]],.003,'gold',{x:s*.0215,b:0}));
    g.ex([[-.12,.088],[-.28,.088],[-.29,-.03],[-.27,-.03],[-.262,.07],[-.12,.07]],.018,'dark');g.box(-.302,-.284,-.035,.095,.03,'dark');miras(g,-.07,.13,.112);return{muzzle:[.405,.064],rail:[.02,.113],sight:.136,under:[.2,.03],fore:[.18,.026],grip:[-.042,-.028],mag:[.094,-.06],charm:[-.12,.03],eject:[.01,.075]};};
  B.trituradora=g=>{g.ex([[-.13,.02],[.12,.008],[.17,.024],[.17,.1],[-.1,.106],[-.13,.09]],.054,'base',{b:.01});g.tube(.16,.4,.074,.018,'metal');g.ex([[.17,.026],[.32,.034],[.32,.056],[.17,.058]],.044,'dark',{b:.008});g.ex([[.17,.09],[.36,.092],[.35,.106],[.17,.108]],.03,'base');g.tube(.38,.42,.074,.023,'dark',{s:8});for(let i=0;i<4;i++)lados(s=>g.ex([[.2+i*.03,.064],[.216+i*.03,.064],[.222+i*.03,.084],[.206+i*.03,.084]],.004,'gold',{x:s*.018,b:0}));
    g.disc(.105,-.045,.058,.062,'dark',{g:'mag'});lados(s=>{g.ring(.105,-.045,.046,.005,'gold',{side:1,x:s*.032,g:'mag'});g.disc(.105,-.045,.016,.004,'metal',{x:s*.033,g:'mag'});});g.guard(-.03,.036,.012,.04);grip(g,-.055,.016);g.ex([[-.13,.092],[-.13,.034],[-.2,.026],[-.35,-.04],[-.37,-.036],[-.37,.088]],.036,'base',{b:.009});g.box(-.386,-.368,-.045,.093,.04,'dark');g.rail(-.08,.14,.109);miras(g,-.06,.12,.115,.02);
    return{muzzle:[.42,.074],rail:[.02,.117],sight:.133,under:[.27,.03],fore:[.25,.034],grip:[-.07,-.03],mag:[.1,-.01],charm:[-.13,.03],eject:[.03,.075]};};
  B.niebla=g=>{g.ex([[-.12,.034],[-.04,.018],[.07,.018],[.084,.0],[.13,.0],[.16,.034],[.16,.098],[-.09,.106],[-.125,.09]],.04,'base',{b:.007});g.ex([[.155,.036],[.36,.044],[.36,.096],[.155,.102]],.042,'base',{b:.009});for(let i=0;i<6;i++)lados(s=>g.ex([[.18+i*.028,.056],[.192+i*.028,.056],[.202+i*.028,.084],[.19+i*.028,.084]],.004,'dark',{x:s*.0205,b:0}));
    g.tube(.355,.58,.07,.021,'dark');g.tube(.36,.38,.07,.0235,'gold');for(let i=0;i<4;i++)g.ring(.42+i*.036,.07,.021,.0015,'metal');g.tube(.578,.585,.07,.012,'metal');g.ex([[.078,.004],[.124,.004],[.134,-.07],[.14,-.14],[.094,-.148],[.084,-.07]],.025,'dark',{g:'mag',b:.004});g.box(.09,.143,-.15,-.135,.03,'gold',{g:'mag',b:.003});g.guard(-.004,.062,.02,.042);grip(g,-.032,.022);
    g.tube(-.22,-.11,.082,.013,'metal');g.ex([[-.18,.104],[-.35,.104],[-.36,-.03],[-.335,-.034],[-.29,.032],[-.18,.05]],.034,'base',{b:.008});g.box(-.374,-.356,-.036,.108,.037,'dark');lados(s=>g.box(-.09,.05,.074,.082,.003,'gold',{x:s*.0205,b:0}));g.rail(-.09,.34,.107);miras(g,-.07,.32,.114);g.screws([[-.09,.05],[.03,.034],[.13,.05]],.021);
    return{muzzle:[.585,.07],rail:[.03,.115],sight:.138,under:[.29,.04],fore:[.27,.04],grip:[-.046,-.022],mag:[.105,-.05],charm:[-.12,.034],eject:[.015,.075]};};
  B.llanero=g=>{g.ex([[-.1,.03],[.12,.022],[.15,.036],[.15,.088],[-.08,.094],[-.1,.08]],.036,'base',{b:.006});g.tube(.14,.66,.07,.0105,'metal',{r2:.0125});g.tube(.14,.42,.046,.009,'metal');g.ex([[.15,.024],[.36,.032],[.37,.044],[.36,.056],[.15,.062]],.038,'wood',{b:.01});for(const f of[.38,.42])g.tube(f,f+.012,.06,.019,'dark',{s:10});g.tube(.65,.7,.07,.0155,'dark',{s:8});
    // palanca de carga alrededor del gatillo
    g.ex([[-.02,.024],[.066,.024],[.062,-.026],[.03,-.034],[-.03,-.03],[-.09,-.06],[-.1,-.05],[-.04,-.018],[-.018,-.012]],.012,'metal',{b:.002,h:[[[-.008,.016],[.056,.016],[.053,-.02],[.028,-.026],[-.006,-.022]]]});g.ex([[.018,.02],[.028,.02],[.03,-.012],[.024,-.012]],.006,'dark',{b:.001});g.ex([[-.1,.082],[-.1,.034],[-.15,.014],[-.2,-.02],[-.4,-.06],[-.4,.066],[-.2,.076]],.036,'wood',{b:.01});g.box(-.418,-.398,-.064,.07,.038,'dark');lados(s=>g.ex([[-.07,.05],[.1,.046],[.11,.056],[-.06,.062]],.003,'gold',{x:s*.0185,b:0}));
    g.ex([[.07,.024],[.12,.024],[.118,-.02],[.074,-.022]],.026,'dark',{g:'mag'});bolt(g,-.05,.074);g.rail(-.06,.12,.096,.018);return{muzzle:[.7,.07],rail:[.03,.103],sight:.13,under:[.3,.026],fore:[.26,.028],grip:[-.13,-.01],mag:[.095,.0],charm:[-.1,.03],eject:[.04,.08]};};
  // ---------- Call of Duty ----------
  B.m4a1=g=>{g.ex([[-.11,.056],[.16,.056],[.16,.096],[-.1,.1],[-.11,.092]],.034,'base');g.ex([[-.11,.056],[-.11,.034],[-.05,.02],[.06,.02],[.066,-.01],[.122,-.01],[.13,.056]],.03,'base');g.tube(.155,.36,.075,.0255,'dark',{s:14,r2:.022});for(let i=0;i<8;i++)g.ring(.175+i*.023,.075,.0258-i*.0004,.0018,'dark');g.tube(.155,.17,.075,.029,'metal');g.tube(.35,.53,.072,.0085,'metal');g.tube(.52,.565,.072,.0115,'dark');
    // torreta de mira delantera y asa de transporte
    g.ex([[.365,.064],[.41,.064],[.396,.13],[.386,.13]],.014,'dark',{h:[[[.379,.08],[.397,.08],[.392,.112],[.387,.112]]]});g.ex([[-.09,.1],[-.075,.1],[-.062,.132],[.075,.132],[.095,.1],[.112,.1],[.086,.146],[-.074,.146]],.018,'dark',{b:.003});for(const x of[-.009,.009])g.box(-.078,-.056,.14,.156,.005,'dark',{b:.001,x});g.box(-.05,.075,.1,.106,.02,'dark',{b:.001});
    g.guard(-.002,.062,.02,.042);grip(g,-.03,.022);g.ex([[.07,-.006],[.118,-.006],[.128,-.08],[.146,-.15],[.1,-.162],[.08,-.085]],.023,'metal',{g:'mag',b:.004});for(let i=0;i<3;i++)g.box(.092+i*.004,.12+i*.004,-.055-i*.03,-.05-i*.03,.0255,'dark',{g:'mag',b:.001});g.tube(-.24,-.1,.082,.0135,'metal');g.ex([[-.18,.1],[-.33,.1],[-.345,-.02],[-.325,-.024],[-.27,.05],[-.18,.06]],.034,'dark',{b:.008});g.box(-.356,-.34,-.024,.103,.036,'dark');g.box(-.02,.05,.066,.082,.036,'metal');g.disc(-.03,.07,.008,.044,'dark');
    g.screws([[-.08,.045],[.02,.03],[.11,.03]],.0165);return{muzzle:[.565,.072],rail:[.01,.147],sight:.157,under:[.28,.05],fore:[.27,.046],grip:[-.045,-.022],mag:[.105,-.05],charm:[-.11,.036],eject:[.015,.075]};};
  B.scar=g=>{g.ex([[-.12,.062],[.34,.062],[.35,.07],[.35,.112],[-.11,.112],[-.12,.104]],.044,'base',{b:.006});g.ex([[-.11,.062],[-.11,.034],[-.05,.02],[.06,.02],[.066,-.004],[.134,-.004],[.14,.062]],.036,'dark',{b:.005});g.ex([[.14,.03],[.33,.034],[.33,.062],[.14,.062]],.04,'base',{b:.006});for(let i=0;i<4;i++)lados(s=>g.disc(.18+i*.038,.05,.006,.003,'dark',{x:s*.0205,s:10}));g.rail(-.1,.34,.115);g.rail(.17,.32,.03,.022);
    g.tube(.345,.54,.08,.01,'metal');g.box(.35,.39,.066,.108,.026,'dark');g.tube(.53,.6,.08,.015,'dark',{s:8});for(let i=0;i<3;i++)g.ring(.545+i*.018,.08,.015,.002,'metal',{s:8});g.guard(-.002,.062,.02,.042);grip(g,-.03,.022);g.ex([[.07,.0],[.13,.0],[.136,-.06],[.142,-.115],[.082,-.122],[.076,-.06]],.028,'base',{g:'mag',b:.004});for(let i=0;i<3;i++)g.box(.088,.13,-.04-i*.024,-.034-i*.024,.0305,'dark',{g:'mag',b:.001});
    g.ex([[-.12,.108],[-.32,.112],[-.34,.1],[-.35,-.03],[-.32,-.036],[-.27,.03],[-.12,.046]],.038,'base',{b:.008,h:[[[-.3,.034],[-.26,.054],[-.17,.062],[-.17,.08],[-.3,.08]]]});g.box(-.366,-.346,-.036,.112,.04,'dark');g.box(-.31,-.2,.108,.122,.026,'dark');miras(g,-.08,.32,.122,.028);g.tube(.02,.04,.09,.005,'metal',{x:-.028});g.screws([[-.09,.045],[.03,.034],[.12,.04]],.019);
    return{muzzle:[.6,.08],rail:[.03,.123],sight:.148,under:[.27,.022],fore:[.25,.032],grip:[-.045,-.022],mag:[.108,-.04],charm:[-.12,.04],eject:[.015,.088]};};
  B.interv=g=>{g.ex([[-.13,.034],[-.05,.016],[.2,.016],[.26,.034],[.26,.064],[-.13,.068]],.042,'base',{b:.009});g.tube(-.12,.26,.082,.019,'metal');g.tube(.25,.84,.082,.0145,'dark');for(let i=0;i<6;i++){const a=i*Math.PI/3;g.box(.3,.78,.082+Math.sin(a)*.0135-.002,.082+Math.sin(a)*.0135+.002,.004,'metal',{x:Math.cos(a)*.0135,b:0});}
    g.tube(.83,.95,.082,.021,'dark');for(let i=0;i<5;i++)g.box(.845+i*.02,.855+i*.02,.066,.098,.046,'metal',{b:.001});g.rail(-.1,.24,.104);g.guard(-.002,.062,.016,.042);grip(g,-.034,.02);g.ex([[.07,.018],[.13,.018],[.13,-.07],[.072,-.074]],.03,'dark',{g:'mag',b:.004});
    // culata de tubos
    g.tube(-.3,-.12,.07,.011,'metal');g.ex([[-.13,.036],[-.13,.02],[-.3,-.04],[-.3,-.022]],.014,'metal',{b:.002});g.ex([[-.29,.09],[-.37,.09],[-.38,-.056],[-.3,-.05]],.034,'base',{b:.009});g.box(-.4,-.378,-.06,.094,.038,'dark');g.box(-.31,-.2,.082,.098,.03,'dark');lados(s=>g.ex([[.23,.026],[.246,.026],[.4,-.03],[.4,-.018]],.01,'metal',{x:s*.022}));bolt(g,-.06,.082);g.screws([[.0,.04],[.17,.04]],.0205);
    return{muzzle:[.95,.082],rail:[.04,.112],sight:.136,under:[.24,.026],fore:[.2,.026],grip:[-.048,-.022],mag:[.1,-.03],charm:[-.13,.034],eject:[.04,.088]};};
  B.pulsar=g=>{g.ex([[-.1,.036],[.05,.03],[.07,.05],[.07,.104],[-.07,.112],[-.1,.09]],.042,'base',{b:.01});for(const y of[.054,.094])g.ex([[.06,y-.008],[.25,y-.006],[.265,y],[.25,y+.006],[.06,y+.008]],.026,'base',{b:.004});for(let i=0;i<5;i++)g.box(.085+i*.032,.099+i*.032,.06,.088,.016,'metal',{b:.002});g.tube(.06,.24,.074,.0055,'glow');g.box(.236,.25,.056,.092,.03,'gold',{b:.003});
    lados(q=>{g.ex([[-.07,.06],[.03,.056],[.04,.066],[-.07,.072]],.004,'glow',{x:q*.0215,b:0});g.ex([[-.08,.082],[.05,.08],[.05,.096],[-.07,.1]],.004,'gold',{x:q*.0215,b:0});});g.box(-.05,.03,.016,.042,.03,'glow',{g:'mag',b:.004});g.box(-.056,.036,.01,.02,.034,'metal',{g:'mag',b:.003});g.guard(-.004,.054,.02,.044);grip(g,-.05,.03,'dark',1.05);g.rail(-.05,.05,.114,.016);miras(g,-.05,.24,.1,.036);
    return{muzzle:[.265,.074],rail:[0,.122],sight:.134,under:[.12,.046],fore:[-.04,-.03],grip:[-.065,-.016],mag:[-.01,.0],charm:[-.1,.04],eject:[0,.1]};};
  // ---------- Otros ----------
  B.orion=g=>{g.ex([[-.16,.03],[-.04,.018],[.12,.018],[.2,.04],[.2,.1],[-.12,.108],[-.16,.088]],.048,'base',{b:.012});g.ex([[.19,.04],[.42,.05],[.44,.06],[.42,.07],[.19,.066]],.04,'gold',{b:.007});g.ex([[.19,.092],[.38,.094],[.36,.108],[.19,.108]],.034,'base',{b:.006});g.tube(.19,.5,.08,.0115,'metal');for(let i=0;i<4;i++)g.ring(.23+i*.04,.08,.013,.0035,'glow');g.tube(.48,.54,.08,.018,'dark',{s:6});
    g.guard(-.004,.062,.018,.042);grip(g,-.032,.02);g.ex([[-.16,.09],[-.16,.034],[-.36,-.02],[-.38,.0],[-.38,.09]],.042,'base',{b:.012,h:[[[-.33,.024],[-.2,.05],[-.2,.066],[-.33,.066]]]});g.box(-.398,-.376,-.024,.094,.044,'dark');g.ex([[.07,.02],[.14,.02],[.15,-.06],[.13,-.12],[.06,-.12],[.064,-.05]],.034,'gold',{g:'mag',b:.008});lados(s=>{g.ex([[-.11,.06],[.12,.056],[.13,.066],[-.11,.072]],.004,'gold',{x:s*.0245,b:0});g.box(.08,.13,-.09,-.03,.004,'glow',{x:s*.0175,g:'mag',b:0});});g.rail(-.1,.16,.111);miras(g,-.08,.35,.108,.036);g.screws([[-.12,.05],[.03,.036],[.15,.09]],.025);
    return{muzzle:[.54,.08],rail:[.03,.119],sight:.142,under:[.3,.046],fore:[.29,.044],grip:[-.046,-.024],mag:[.105,-.05],charm:[-.16,.04],eject:[.03,.09]};};
  B.mandibula=g=>{for(const x of[-.0165,.0165]){g.tube(.03,.46,.07,.0165,'metal',{x});g.tube(.44,.465,.07,.0195,'dark',{x});g.tube(.462,.4665,.07,.012,'dark',{x});g.tube(.0,.045,.07,.0125,'red',{g:'mag',x,s:12});g.tube(-.008,.002,.07,.0135,'gold',{g:'mag',x,s:12});}g.box(.06,.44,.086,.093,.012,'dark',{b:.001});g.ex([[-.1,.028],[.03,.02],[.05,.036],[.05,.09],[-.04,.1],[-.1,.08]],.058,'base',{b:.011});for(const x of[-.014,.014])g.ex([[-.07,.088],[-.05,.096],[-.066,.122],[-.082,.116]],.01,'metal',{x});
    g.ex([[.08,.022],[.3,.03],[.32,.046],[.3,.06],[.08,.056]],.062,'wood',{b:.013});for(let i=0;i<5;i++)g.box(.11+i*.036,.118+i*.036,.022,.05,.064,'dark',{b:.002});g.guard(-.03,.044,.02,.044);g.ex([[-.1,.082],[-.1,.03],[-.14,.0],[-.18,-.075],[-.225,-.07],[-.2,.0],[-.2,.05],[-.14,.082]],.042,'wood',{b:.012});g.disc(.03,.036,.014,.062,'gold');lados(s=>{g.ex([[-.07,.05],[-.02,.07],[.02,.05],[-.02,.04]],.004,'gold',{x:s*.03,b:0});});g.box(.447,.453,.09,.106,.005,'glow',{b:0});
    return{muzzle:[.467,.07],rail:[.1,.095],sight:.109,under:[.2,.01],fore:[.24,.02],grip:[-.16,-.03],mag:[.02,.07],charm:[-.1,.02],eject:[0,.09]};};
  B.awp=g=>{g.ex([[-.15,.034],[-.05,.012],[.18,.012],[.38,.034],[.38,.066],[-.15,.07]],.048,'base',{b:.012});g.tube(-.13,.22,.084,.02,'dark');g.tube(.21,.78,.084,.014,'dark',{r2:.0125});g.tube(.77,.86,.084,.0205,'dark');for(let i=0;i<3;i++)g.box(.787+i*.024,.8+i*.024,.07,.098,.044,'metal',{b:.001});g.rail(-.08,.16,.106);g.guard(-.002,.064,.014,.044);
    g.ex([[-.15,.068],[-.15,.034],[-.05,.012],[-.062,-.084],[-.108,-.086],[-.128,-.02],[-.2,-.036],[-.44,-.05],[-.44,.078],[-.33,.092],[-.2,.09]],.044,'base',{b:.012,h:[[[-.2,-.006],[-.13,.006],[-.13,.042],[-.2,.042]]]});g.box(-.462,-.438,-.054,.084,.046,'dark');g.ex([[.06,.014],[.13,.014],[.132,-.044],[.064,-.05]],.032,'dark',{g:'mag'});bolt(g,-.05,.084);lados(s=>g.ex([[.32,.026],[.336,.026],[.48,.0],[.48,.012]],.01,'dark',{x:s*.02}));g.screws([[.02,.036],[.16,.034],[-.3,.03],[-.38,.03]],.0235,'gold');
    return{muzzle:[.86,.084],rail:[.03,.114],sight:.138,under:[.32,.024],fore:[.25,.024],grip:[-.078,-.032],mag:[.095,-.02],charm:[-.15,.03],eject:[.04,.09]};};
};
