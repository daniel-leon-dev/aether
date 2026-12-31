// Cada muestra ocupa el mismo espacio, incluso si representa una línea o una etiqueta.
const circulo=(color,relleno='none',extra='')=>`<circle cx="11" cy="11" r="8" stroke="${color}" fill="${relleno}" stroke-width="1.7" ${extra}/>`;
const punto=color=>`<circle cx="11" cy="11" r="5" fill="${color}"/>`;
const trazo=(color,d,ancho=2)=>`<path fill="none" stroke="${color}" stroke-width="${ancho}" d="${d}"/>`;
const forma=(color,d)=>`<path fill="${color}" d="${d}"/>`;
const letra=(color,t)=>`<text x="11" y="15" font-size="12" font-weight="bold" text-anchor="middle" fill="${color}">${t}</text>`;
const ruta=color=>trazo(color,'M0 11H5M16 11H22')+forma(color,'M5 5L17 11L5 17L8 11Z');
const vagon=color=>`<rect x="6" y="3" width="10" height="16" stroke="white" fill="${color}"/>`;
const bunker=color=>forma(color,'M2 18V10A9 9 0 0 1 20 10V18H14V11H8V18Z');
const caja=(color,borde)=>`<rect x="4" y="4" width="14" height="14" fill="${color}" stroke="${borde}"/><circle cx="11" cy="11" r="3" stroke="${borde}" fill="none"/>`;
const torre=color=>circulo(color,'#0b202e')+trazo(color,'M7 16L11 6L15 16M9 12H13',1.4);
const grupos=[
  ['Escuadra y marcas',[
    [forma('white','M11 1L19 19L11 15L3 19Z'),'Tu posición y orientación'],
    [forma('#f0b45a','M4 4H18L11 19Z'),'Tu marca'],
    [forma('#67dfff','M11 2L20 11L11 20L2 11Z'),'Marca del compañero'],
    [punto('#8cbcff'),'Compañero'],
    [punto('#ff6b57'),'Compañero derribado'],
    [punto('#ff6b5799'),'Disparo enemigo en el minimapa']
  ]],
  ['Zona y vuelos',[
    [circulo('#4f8dff'),'Zona actual'],
    [circulo('white'),'Siguiente zona'],
    [circulo('#ff5b47','#ff3b2f40'),'Zona roja de bombardeo'],
    [ruta('white'),'Avión de salto y sentido de vuelo'],
    [ruta('#ffae37'),'Avión de carga y sentido de vuelo'],
    ['<rect x="5" y="5" width="12" height="12" fill="#ff5b47" stroke="white"/>','Suministro']
  ]],
  ['Botín y lugares',[
    [circulo('#ffce79','#ffae372a')+letra('#ffce79','★'),'Botín de alto nivel'],
    [caja('#e9b949','#1d1a12'),'Caja fuerte cerrada'],
    [caja('#4a4f57','#7d8794'),'Caja fuerte abierta'],
    [bunker('#777f89'),'Búnker cerrado · F para abrir'],
    [bunker('#3cff6a'),'Búnker abierto'],
    [torre('#67dfff'),'Torre de radio activa'],
    [torre('#7d8794'),'Torre de radio inactiva'],
    [circulo('#e9b949','#4a2a6a')+trazo('#e9b949','M3 11H19M11 3V19M5 5L17 17M5 17L17 5',1),'Ruleta'],
    [circulo('#78eaff')+letra('#78eaff','T'),'Túnel numerado · prisión, supermercado y estaciones'],
    [forma('#f2efe6','M8 20L9 7H13L14 20Z')+forma('#ffe066','M11 2L21 0V8Z'),'Faro · francotirador y arma única']
  ]],
  ['Vehículos y movilidad',[
    [letra('#559aff','P'),'Patrulla cercana'],
    [letra('#ff842f','M'),'Monster truck cercano'],
    [forma('#c9d2e6','M4 7H18V15H4Z'),'Coche o lancha a menos de 350 m'],
    [punto('#ffad52'),'Moto de enduro cercana'],
    [punto('#59dfff'),'Moto deportiva cercana'],
    [circulo('#9fd8ff','#1b2433')+letra('#9fd8ff','H'),'Helicóptero'],
    [vagon('#5a6142')+trazo('#e8e6c0','M11 0V12',3),'Tanque'],
    ['<rect x="6" y="5" width="10" height="12" stroke="#1c1d1e" fill="#e3a51c"/>'+forma('#e3a51c','M10 17H12V22H10Z'),'Excavadora · tira muros y árboles'],
    ['<circle cx="11" cy="8" r="7" fill="#d8412d" stroke="white"/>'+forma('#8a6136','M8 16H14V20H8Z'),'Globo'],
    [trazo('#f2b21b','M1 17L21 5'),'Tirolina'],
    [circulo('#ffe066','#c8322a')+trazo('#ffe066','M11 11V2',3),'Cañón humano']
  ]],
  ['Tren',[
    [trazo('#3a3226','M0 11H22',6)+trazo('#c9c2b0','M0 11H5M9 11H14M18 11H22'),'Vía del tren'],
    [vagon('#b8322a'),'Locomotora'],
    [vagon('#7a5a3a'),'Vagón'],
    [vagon('#e3b02b'),'Vagón blindado cerrado'],
    [vagon('#6b7a5a'),'Vagón blindado abierto']
  ]],
  ['Eventos',[
    [circulo('#ffbb27','#ff1616'),'Botón rojo · regla aleatoria'],
    [circulo('white','#ff3b2f'),'El Loco del RPG'],
    [circulo('#ff7a2a','#ff7a2a33','stroke-dasharray="4 3"'),'Lluvia de meteoritos'],
    [forma('#b48bff','M11 2L17 11L11 20L5 11Z'),'Cristal curativo'],
    [circulo('#6bdc5a','#6bdc5a26','stroke-dasharray="4 3"'),'La noche de los muertos · zombis'],
    [forma('#aeb6c2','M2 12C2 9 20 9 20 12C20 15 2 15 2 12Z')+forma('#7ee8ff','M7 10C7 5 15 5 15 10Z'),'OVNI · su rayo abduce y te suelta lejos con arma'],
    [trazo('#d9a05b','M2 16L20 6',2)+punto('#7a4a24'),'Estampida · F para montarte en un toro'],
    [forma('#3a2418','M3 18L9 6H13L19 18Z')+'<circle cx="11" cy="6" r="3" fill="#ffae37"/>','Volcán · lava y cristales de botín al enfriarse']
  ]],
  ['Terreno',[
    [trazo('#d9d2c0','M0 15L22 7',3),'Carretera'],
    [trazo('#b9b29f','M0 15L22 7',1),'Calle'],
    [letra('#ff5343','×'),'Puente destruido'],
    [trazo('#ffce79','M1 11H21M2 6V16M20 6V16',3),'Puente'],
    [forma('#3a3632','M4 5H18V17H4Z'),'Edificio'],
    [forma('#36748c','M1 6H21V16H1Z'),'Agua'],
    [letra('#eef2fa','Aa'),'Población'],
    [letra('#ffc878','Aa'),'Base militar'],
    [letra('#d9e6c8','Aa'),'Lugar de interés en cursiva']
  ]]
];
export const leyenda=grupos.map(([titulo,filas])=>
  `<section><h3>${titulo}</h3><ul>${filas.map(([icono,nombre])=>
    `<li><svg aria-hidden="true" viewBox="0 0 22 22">${icono}</svg>${nombre}</li>`
  ).join('')}</ul></section>`
).join('');
