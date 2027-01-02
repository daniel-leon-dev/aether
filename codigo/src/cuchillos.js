// formas del cuchillo (el del 3). Todas van igual en la mano: mango abajo (y de -0,07 a 0,05),
// hoja hacia arriba y el filo hacia delante. Solo cambia cómo se ve: el daño es el mismo.
// El karambit está en weapons.js (B.cuchillo); aquí van las demás. Sin forma elegida sale el recto.

// mango recto de goma con relieve, guarda y pomo dorados
const mango=(g,ancho=.017,guarda=.034)=>{
  g.ex([[-ancho,-.07],[ancho,-.07],[ancho+.002,.044],[-ancho-.002,.044]],.024,'goma',{b:.004});
  for(let i=0;i<5;i++)g.box(-ancho-.0015,ancho+.0015,-.058+i*.02,-.053+i*.02,.0255,'dark',{b:.0008});
  g.ex([[-guarda+.002,.044],[guarda,.044],[guarda,.056],[-guarda+.002,.056]],.026,'gold',{b:.002});
  g.ex([[-ancho-.002,-.07],[ancho+.002,-.07],[ancho-.002,-.086],[-ancho+.002,-.086]],.026,'gold',{b:.002});
  for(const y of[-.03,.02])g.disc(.0,y,.004,.027,'gold',{s:10});
};
// hoja: cuerpo oscuro, filo de metal por delante y una linea que brilla junto al lomo
const hoja=(g,cuerpo,filo,brillo)=>{
  g.ex(cuerpo,.0055,'dark',{r:.001});
  g.ex(filo,.0062,'metal',{r:.0008});
  if(brillo)g.ex(brillo,.0058,'glow',{r:0});
};
const AN=[0,-.08];
const puntos=(anilla=AN)=>({muzzle:[.02,.2],rail:[0,.05],sight:.1,under:[0,0],fore:[.05,-.16],grip:[0,-.01],mag:[0,-.05],charm:[-.01,-.1],eject:[0,.05],anilla});

export const CUCHILLOS={
  // el de base: cuchillo recto de acero con el filo biselado delante, punta recortada y mango con cordel
  recto:{name:'Cuchillo',note:'Hoja recta de acero',b:g=>{
    g.ex([[-.014,.054],[.015,.054],[.016,.17],[.011,.214],[.0,.25],[-.006,.222],[-.014,.2]],.0055,'base',{r:.001});
    g.ex([[.01,.056],[.015,.054],[.016,.17],[.011,.214],[.0,.25],[.002,.222],[.008,.2],[.011,.17]],.0063,'metal',{r:.0007});
    g.ex([[-.009,.075],[-.0065,.075],[-.0065,.185],[-.009,.178]],.0062,'dark',{r:0});
    g.ex([[-.022,.044],[.022,.044],[.022,.055],[-.022,.055]],.02,'dark',{b:.002});
    g.ex([[-.011,-.068],[.011,-.068],[.012,.044],[-.012,.044]],.018,'dark',{b:.003});
    for(let i=0;i<9;i++)g.box(-.0125,.0125,-.06+i*.0115,-.053+i*.0115,.0195,'goma',{b:.001});
    g.ex([[-.013,-.068],[.013,-.068],[.009,-.082],[-.009,-.082]],.02,'metal',{b:.002});g.disc(0,-.075,.004,.021,'dark',{s:10});
    return puntos();}},
  karambit:{name:'Karambit',note:'Garra curva con anilla'},
  bayoneta:{name:'Bayoneta',note:'Hoja recta con sierra en el lomo',b:g=>{
    hoja(g,[[-.016,.056],[.017,.056],[.019,.16],[.014,.205],[.003,.245],[-.006,.228],[-.016,.205]],
      [[.009,.058],[.017,.056],[.019,.16],[.014,.205],[.003,.245],[.005,.205],[.01,.16]],
      [[-.012,.07],[-.009,.07],[-.009,.19],[-.012,.19]]);
    // dientes de sierra en el lomo
    for(let i=0;i<7;i++){const y=.072+i*.013;g.ex([[-.0155,y],[-.022,y+.0045],[-.0155,y+.009]],.005,'dark',{r:0});}
    mango(g);return puntos();}},
  mariposa:{name:'Mariposa',note:'Dos mangos que se abren',b:g=>{
    hoja(g,[[-.011,.058],[.012,.058],[.013,.17],[.004,.205],[.0,.218],[-.011,.18]],
      [[.006,.06],[.012,.058],[.013,.17],[.004,.205],[.0,.218],[.003,.17]],
      [[-.007,.07],[-.005,.07],[-.005,.17],[-.007,.17]]);
    // los dos mangos, cada uno a un lado, con ranuras. Van en grupos aparte (mangoA, el que se queda
    // en la mano, y mangoB) para que el truco de la Y los abra y cierre girando en el pasador de arriba
    for(const s of[-1,1]){const gr=s<0?'mangoA':'mangoB';g.ex([[-.014,-.078],[.014,-.078],[.014,.05],[-.014,.05]],.0065,'dark',{x:s*.0085,b:.0015,g:gr,
      h:[[[-.006,-.064],[.006,-.064],[.006,-.03],[-.006,-.03]],[[-.006,-.018],[.006,-.018],[.006,.034],[-.006,.034]]]});
      g.disc(.0,-.072,.0045,.009,'gold',{s:10,x:s*.0085,g:gr});}
    g.disc(.0,.046,.0045,.026,'gold',{s:10});
    // el pestillo de abajo va con el mango B
    g.box(-.012,.012,-.09,-.078,.006,'gold',{b:.001,x:.0085,g:'mangoB'});g.ex([[-.012,.05],[.012,.05],[.012,.058],[-.012,.058]],.012,'gold',{b:.001});
    return puntos([0,-.084]);}},
  machete:{name:'Machete',note:'Hoja ancha y pesada',b:g=>{
    hoja(g,[[-.021,.058],[.025,.058],[.027,.18],[.018,.235],[.0,.262],[-.007,.243],[-.005,.222],[-.021,.2]],
      [[.015,.06],[.025,.058],[.027,.18],[.018,.235],[.0,.262],[.004,.235],[.015,.18]],
      [[-.016,.072],[-.012,.072],[-.012,.19],[-.016,.19]]);
    // cruz de guarda larga con bolas en las puntas
    g.ex([[-.042,.046],[.046,.046],[.046,.058],[-.042,.058]],.03,'gold',{b:.002});for(const f of[-.045,.049])g.disc(f,.052,.008,.03,'gold',{s:12});
    // mango de madera con pasadores y pomo de latón
    g.ex([[-.018,-.07],[.018,-.07],[.02,.046],[-.02,.046]],.026,'wood',{b:.005});
    for(const y of[-.045,-.01,.025])g.disc(.0,y,.0045,.029,'gold',{s:10});
    g.ex([[-.02,-.07],[.02,-.07],[.016,-.088],[-.016,-.088]],.028,'gold',{b:.003});
    return puntos([0,-.082]);}},
  daga:{name:'Daga',note:'Doble filo con anilla',b:g=>{
    g.ex([[-.015,.058],[.015,.058],[.017,.12],[.011,.19],[.0,.238],[-.011,.19],[-.017,.12]],.0055,'dark',{r:.001});
    // los dos filos y el nervio del centro
    for(const s of[-1,1])g.ex([[s*.009,.06],[s*.015,.058],[s*.017,.12],[s*.011,.19],[.0,.238],[s*.006,.19],[s*.011,.12]],.0062,'metal',{r:.0006});
    g.ex([[-.0025,.064],[.0025,.064],[.002,.2],[.0,.226],[-.002,.2]],.0068,'glow',{r:0});
    g.ex([[-.028,.05],[.0,.044],[.028,.05],[.0,.062]],.024,'gold',{b:.002});
    // mango fino con cuerda enrollada en diagonal y la anilla abajo
    g.ex([[-.012,-.074],[.012,-.074],[.012,.047],[-.012,.047]],.018,'goma',{b:.003});
    for(let i=0;i<7;i++){const y=-.066+i*.016;g.ex([[-.0135,y],[.0135,y+.008],[.0135,y+.0135],[-.0135,y+.0055]],.0205,'dark',{r:0});}
    g.ex([[-.012,-.074],[.012,-.074],[.008,-.082],[-.008,-.082]],.02,'gold',{b:.002});
    g.ring(0,-.097,.017,.0045,'metal',{side:1});
    return puntos([0,-.097]);}}
};
