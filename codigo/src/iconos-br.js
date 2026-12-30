import {MUN,OBJ,CALIBRE,esPistola} from './botin.js';

const trazos={
  cerca:'M3 8l9-5 9 5v10l-9 4-9-4z M3 8l9 5 9-5 M12 13v9 M8 5l9 5v4',
  mochila:'M9 5V2h6v3 M4 20V10a8 7 0 0 1 16 0v10q0 2-2 2H6q-2 0-2-2 M7 20v-7h10v7 M8 9h8',
  casco:'M2 14a10 10 0 0 1 20 0v4h-7l-2-5H2z M5 14v4l7 3',
  chaleco:'M8 2l4 4 4-4 4 2-2 6 3 3-2 9H5l-2-9 3-3-2-6z M8 11h8v6H8z',
  venda:'M3 15L15 3a4 4 0 0 1 6 6L9 21a4 4 0 0 1-6-6z M7 11l6 6 M11 7l6 6',
  botiquin:'M3 7h18v14H3z M9 7V3h6v4 M12 10v8 M8 14h8',
  kit:'M8 2h8v6h6v8h-6v6H8v-6H2V8h6z',
  bebida:'M7 3h10v18H7z M7 6h10 M13 9l-3 4h4l-3 5',
  analgesico:'M4 13l9-9a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7-7z M8 9l7 7',
  adrenalina:'M3 21l5-5 M6 14l9-9 4 4-9 9z M13 3l8 8 M17 7l4-4 M19 1l4 4',
  granada:'M9 8V4h6v4 M12 4h6l4 7 M19 15a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M6 15h12 M12 9v12',
  humo:'M7 10h10v12H7z M7 14h10 M10 7Q5 4 11 2 M15 7q5-2 1-5',
  cegadora:'M12 2l2 7 7-3-5 6 6 5-8-2-2 7-2-7-8 2 6-5-5-6 7 3z',
  molotov:'M9 8h5v5l3 3v6H6v-6l3-3z M12 8l6-6 M14 6l5 1',
  gasolina:'M3 8l5-5h10l3 5v13H3z M9 6h7 M7 11l10 7 M7 18l10-7',
  mun:'M4 21V9l3-6 3 6v12z M14 21V9l3-6 3 6v12z M4 17h6 M14 17h6',
  punto:'M3 20h18 M5 17V9a7 7 0 0 1 14 0v8z M12 11v1',
  holo:'M3 5h18v15H3z M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  optic:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 1v6 M12 17v6 M1 12h6 M17 12h6',
  silenciador:'M2 9h20v6H2z M6 9v6',
  compensador:'M4 8h16v8H4z M10 8v5 M15 8v5',
  empunadura:'M4 5h16v4H4z M9 9l-2 12h6l2-12',
  laser:'M2 10h9v5H2z M11 12h11 M18 9l4 3-4 3',
  ampliado:'M7 2h9q-1 12 4 17l-8 3Q6 16 7 2z M10 6h3',
  rapido:'M5 4h9v16H5z M16 6l-4 6h6l-4 6',
  pistola:'M2 7h20v5H10l-2 8H3l2-8H2z M10 15h4l1-3',
  arma:'M1 9h14v4H9l-1 5H6l1-5H4l-3 2z M15 11h8 M10 13l2 5h3l-2-5 M7 7h6',
  usa:'M4 12l5 5L20 6',tira:'M12 3v13 M6 10l6 6 6-6 M3 17v4h18v-4',
  todo:'M8 3v12l-4-4 M8 15l4-4 M16 3v12l-4-4 M16 15l4-4 M3 20h18',
  muelle:'M12 21a5 5 0 1 0 0-10a5 5 0 0 0 0 10z M12 11V7 M9 4l3 3 3-3 M8 16h8',escudo:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M12 7v10',mina:'M4 15h16v3H4z M7 15l2-4h6l2 4 M12 11V8 M10 5l2 3 2-3',arbusto:'M12 20v-4 M6 16a4 4 0 0 1 1-7.5a5 5 0 0 1 10 0A4 4 0 0 1 18 16z',
  pon:'M4 12h16 M12 4v16',quita:'M5 5l14 14 M5 19L19 5'
};
export function icono(k){
  const arma=k in CALIBRE;
  const tipo=arma?(esPistola(k)?'pistola':'arma'):MUN[k]?'mun':k;
  const color=MUN[k]?.c||MUN[CALIBRE[k]]?.c||({cura:'#77e5ba',impulso:'#75cdfb',arrojable:'#ffa574',raro:'#9fd8ff'})[OBJ[k]?.t]||'currentColor';
  if(arma)return silueta(k,color);
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${trazos[tipo]||trazos.optic}"/></svg>`;
}

// Perfiles laterales. El color del arma coincide con el de sus cartuchos.
const perfiles={
  p19:'M25 9H69V19H46L41 34H28L32 19H25Z',
  avispa:'M31 10H65V21H48L44 33H32L36 21H31Z',
  brisa:'M22 8H69V18H46L43 36H28L31 18H22Z M69 11H79V16H69Z',
  cobra:'M18 7H77L81 14V19H45L40 35H25L30 19H18Z',
  matador:'M16 12H30V7H48V10H86V17H49V22H33L28 35H13L21 19H16Z',
  bengala:'M26 5H66V20H45L41 34H27L32 19H26Z',
  px90:'M5 10H72L79 16H92V20H74L63 27H9Z M24 16H42L34 23H24Z M51 16H62L58 22H51Z',
  m250:'M2 14H21V10H65V15H98V18H60V21H49V33H30V21H25L21 30H15L18 20H2Z M69 19H73L80 34H76Z',
  trueno:'M1 14L30 11H99V15H83V19H68V22H42V17H27L3 26Z',
  mandibula:'M2 13H24V9H96V17H46V20H25L19 29H12L14 21H2Z',
  trituradora:'M2 12H22V9H74V14H97V18H55L58 32H45L41 20H29L25 29H18L21 19H2Z',
  llanero:'M1 14L25 11H99V15H66V18H30L4 26Z M23 19H40L36 24H23Z',
  kar98:'M1 15L24 11H44V9H52V11H99V14H72V17H34L28 20L4 27Z M38 17H46L43 24H38Z M48 9L50 5H53L51 9Z',
  // las de las cajas fuertes
  rpg:'M2 15H70V20H2Z M70 12L84 13V22L70 23Z M84 13L98 17.5L84 22Z M30 20H36L34 31H28Z M46 20H52L50 31H44Z M38 10H50V15H38Z',
  ballesta:'M2 14H62V19H32L26 29H18L22 19H2Z M62 15.5H88V17.5H62Z M71 3H75L80 16.5L75 33H71L75 16.5Z',
  ciclon:'M4 10H40V27H4Z M40 11H97V14H40Z M40 16H97V19H40Z M40 21H97V24H40Z M18 27H27L24 35H15Z M8 5H32V10H8Z',
  eclipse:'M2 12H24V18H14L3 24Z M22 10H60V20H36L31 30H24L27 20H22Z M60 10.5H98V13H60Z M60 17H98V19.5H60Z M28 3H54V9H28Z'
};
function silueta(id,color){
  const precision=['halcon','interv','awp','m24'].includes(id),corta=['vibora','susurro'].includes(id);
  const mira=precision?'M24 4H49V2H56V10H49V8H38V13H33V8H24V10H19V2H24Z':'';
  const culata=id==='ak47'?'M1 17L23 12V19L3 28Z':id==='orion'?'M2 10H27V24H2Z':'M2 12H24V18H14L3 24Z';
  const cargador=id==='ak47'?'M39 18Q41 31 52 35L59 30Q49 25 48 18Z':id==='orion'?'M13 18H23L26 32H17Z':precision?'M38 18H47V25H38Z':'M38 18H47L50 32H41Z';
  const tubo=corta?'M51 13H72V18H51Z':precision?'M52 13H99V16H52Z':'M52 13H90V17H52Z';
  const extra=id==='susurro'?'M65 11H87V20H65Z':id==='interv'?'M59 16H63L70 32H66Z':id==='scar'?'M22 8H70V13H22Z':id==='niebla'?'M56 10H81V20H56Z':id==='m4a1'?'M26 12V6H42V12H38V9H30V12Z':'';
  const ruta=perfiles[id]||culata+' M22 11H55V19H31L27 29H20L23 19H22Z '+cargador+tubo+mira+extra;
  return `<svg class="perfil" aria-hidden="true" viewBox="0 0 100 38"><path fill="${color}" fill-rule="${id==='px90'?'evenodd':'nonzero'}" d="${ruta}"/></svg>`;
}
