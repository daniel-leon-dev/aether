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
  pon:'M4 12h16 M12 4v16',quita:'M5 5l14 14 M5 19L19 5'
};
export function icono(k){
  const arma=k in CALIBRE;
  const tipo=arma?(esPistola(k)?'pistola':'arma'):MUN[k]?'mun':k;
  const color=MUN[k]?.c||MUN[CALIBRE[k]]?.c||({cura:'#77e5ba',impulso:'#75cdfb',arrojable:'#ffa574'})[OBJ[k]?.t]||'currentColor';
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${trazos[tipo]||trazos.optic}"/></svg>`;
}
