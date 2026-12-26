// Cada fila combina un rasgo de serie con dos alternativas al accesorio especial.
const perfiles={
  aether:['pulso','bobina','ancla'],
  vectra:['desenfunde','muelle','duelo'],
  p19:['tactica','duelo','corredera'],
  cobra:['pausa','ancla','muelle'],
  vibora:['carrera','pista','bobina'],
  px90:['reserva','cinta','pista'],
  trueno:['cadera','cono','corredera'],
  ak47:['pulso','ancla','cinta'],
  arc6:['apoyo','bobina','pista'],
  halcon:['pausa','duelo','apoyo'],
  boreal:['apoyo','lente','cerrojo'],
  m250:['sostenido','cinta','apoyo'],
  rpg:['vacio','propulsor','arnes'],
  gemelas:['cadera','pista','cinta'],
  eclipse:['vacio','bobina','lente'],
  ciclon:['apoyo','rotor','cinta'],
  ballesta:['desenfunde','vuelo','arnes'],
  dragon:['carrera','valvula','cinta'],
  brisa:['pulso','pista','bobina'],
  filo:['carrera','vuelo','funda'],
  posta:['desenfunde','cono','arnes'],
  coyote:['vacio','muelle','ancla'],
  susurro:['pausa','duelo','pista'],
  trituradora:['sostenido','cono','cinta'],
  cuervo:['pausa','lente','duelo'],
  niebla:['carrera','bobina','duelo'],
  llanero:['desenfunde','cerrojo','lente'],
  coloso:['vacio','apoyo','cerrojo'],
  m1911:['reserva','corredera','ancla'],
  mp5:['tactica','pista','muelle'],
  m4a1:['pulso','duelo','bobina'],
  scar:['apoyo','ancla','lente'],
  spas:['pausa','corredera','cono'],
  interv:['desenfunde','lente','arnes'],
  pulsar:['apoyo','bobina','duelo'],
  ascua:['tactica','muelle','duelo'],
  avispon:['cadera','bobina','pista'],
  caldera:['sostenido','cinta','ancla'],
  centinela:['pausa','apoyo','duelo'],
  buitre:['reserva','cerrojo','ancla'],
  orion:['carrera','pista','cinta'],
  meteoro:['pulso','lente','muelle'],
  mandibula:['vacio','cono','arnes'],
  rompehielos:['reserva','apoyo','bobina'],
  awp:['tactica','arnes','lente']
};
const rasgos={
  pulso:'Primeros tres tiros de cada ráfaga con un 20 % menos de retroceso.',
  desenfunde:'Desenfundas un 25 % antes.',
  tactica:'Recargas un 18 % antes si aún queda munición.',
  vacio:'Recargas un 16 % antes al vaciar el arma.',
  pausa:'Tras 0,6 s sin disparar, el primer tiro se dispersa un 25 % menos.',
  apoyo:'Agachado en tierra, reduces un 24 % la dispersión.',
  carrera:'En movimiento por el suelo, reduces un 18 % la dispersión.',
  reserva:'El último tercio del cargador tiene un 22 % menos de retroceso.',
  cadera:'Sin apuntar, reduces un 16 % la dispersión.',
  sostenido:'A partir del quinto disparo seguido, el retroceso baja un 20 %.'
};
const piezas={
  bobina:['Regulador de ciclo','+8 % cadencia · +18 % retroceso',{rof:1.08,rec:1.18}],
  ancla:['Contrapeso de tungsteno','−24 % retroceso · tardas un 12 % más en apuntar',{rec:.76,ads:1.12}],
  muelle:['Muelle corto','−18 % tiempo de recarga · +12 % retroceso',{rel:.82,rec:1.12}],
  duelo:['Alza de duelo','Apuntas un 20 % antes · −10 % alcance',{ads:.8,rng:.9}],
  corredera:['Corredera aligerada','+10 % cadencia · +12 % dispersión',{rof:1.1,sp:1.12}],
  pista:['Empuñadura de carrera','+6 % movilidad · +14 % retroceso',{mv:1.06,rec:1.14}],
  cinta:['Depósito de reserva','+25 % capacidad · recarga un 16 % más lenta',{mag:1.25,rel:1.16}],
  cono:['Aro de concentración','−22 % dispersión · −12 % cadencia',{sp:.78,rof:.88}],
  apoyo:['Apoyo de precisión','−18 % dispersión y retroceso · −6 % movilidad',{sp:.82,rec:.82,mv:.94}],
  lente:['Enfoque rápido','Apuntas un 24 % antes · recarga un 14 % más lenta',{ads:.76,rel:1.14}],
  cerrojo:['Cierre de carrera corta','+13 % cadencia · −6 % movilidad',{rof:1.13,mv:.94}],
  arnes:['Arnés de asalto','+8 % movilidad · apuntas un 12 % más despacio',{mv:1.08,ads:1.12}],
  propulsor:['Impulsor de alta presión','+25 % velocidad del cohete · recarga un 15 % más lenta',{rel:1.15},{vel:1.25}],
  rotor:['Rotor de arranque','Alcanza el giro un 35 % más rápido · −8 % cadencia',{rof:.92},{giro:1.35}],
  vuelo:['Estabilizador de vuelo','+35 % velocidad de vuelo · −12 % cadencia',{rof:.88},{vel:1.35}],
  valvula:['Válvula de largo alcance','+25 % alcance · −15 % capacidad',{rng:1.25,mag:.85}],
  funda:['Funda de cuatro hojas','Un cuchillo más · recarga un 20 % más lenta',{mag:4/3,rel:1.2}]
};
export const DOMINIO=Object.fromEntries(Object.entries(perfiles).map(([id,[rasgo,...opciones]])=>{
  const extras=opciones.map((clave,i)=>{
    const [name,note,m,extra]=piezas[clave];
    return {name,note,m,...extra,baj:i?20:5,price:0,v:i?'elite':'serie'};
  });
  return [id,{rasgo,nota:rasgos[rasgo],extras}];
}));
export function manejo(s,p,am,t){
  const r=DOMINIO[s.id]?.rasgo;
  const pausa=t-(am.ultimo??-Infinity);
  const serie=pausa>Math.max(.32,90/s.rof)?1:(am.serie||0)+1;
  const preciso=r==='pausa'&&pausa>=.6?.75:
    r==='apoyo'&&p.ground&&p.crouch?.76:
    r==='carrera'&&p.ground&&Math.hypot(p.vel.x,p.vel.z)>1?.82:
    r==='cadera'?1-.16*(1-p.ads):1;
  const retro=r==='pulso'&&serie<=3?.8:r==='sostenido'&&serie>=5?.8:
    r==='reserva'&&am.n<=Math.ceil(s.mag/3)?.78:1;
  return {serie,preciso,retro};
}
export function tiempoRecarga(s,n){
  const r=DOMINIO[s.id]?.rasgo;
  return s.rel*(r==='tactica'&&n>0?.82:r==='vacio'&&n===0?.84:1);
}
export const tiempoDesenfunde=s=>DOMINIO[s.id]?.rasgo==='desenfunde'?.75:1;

// La primera inserción incluye el tiempo de colocar la escopeta.
// Una recarga completa de serie sigue durando exactamente s.rel.
export function cargaTubular(s,inicio,progreso){
  const paso=(s.rel-.24)/s.mag;
  const duracion=.24+paso*(s.mag-inicio);
  const metidos=Math.max(0,Math.floor((duracion*progreso-.24)/paso+1e-6));
  return {duracion,n:Math.min(s.mag,inicio+metidos)};
}
