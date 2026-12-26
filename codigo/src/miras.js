// Grabar la escala una sola vez al equipar. El centro queda libre para ver el blanco.
export function visor(op){
  const n=op.scope===2, largo=op.zoom>=8;
  const paso=largo?16:22, marcas=[];
  for(let i=1;i*paso<256;i++){
    const d=i*paso,h=i%5===0?10:i%2===0?6:3;
    marcas.push(`M${d} -${h}v${2*h} M-${d} -${h}v${2*h} M-${h} ${d}h${2*h}`);
    if(largo&&i%2===0&&i<14)marcas.push(`M-2 -${d}h4`);
  }
  const ticks=Array.from({length:120},(_,i)=>
    `<path transform="rotate(${i*3})" d="M0 -389v${i%10===0?15:i%5===0?9:4}"/>`).join('');
  return `<svg viewBox="-400 -400 800 800" fill="none" aria-hidden="true">
    <g stroke="currentColor" opacity=".72" stroke-width="1.5">${ticks}</g>
    <circle r="393" stroke="currentColor" opacity=".55"/>
    <g stroke="#071018" stroke-width="1.55">
      <path d="M-400 0H-10 M10 0H400 M0 -400V-12 M0 12V400 ${marcas.join(' ')}"/>
      <path stroke-width="7" d="M-400 0H-268 M268 0H400 M0 268V400"/>
    </g>
    <g stroke="currentColor" stroke-width="2.4">
      ${n?'<path d="M-48 -12L-33 -36H-15 M15 -36H33L48 -12 M-44 19L-30 38H-14 M14 38H30L44 19 M-12 10L0 3L12 10"/>':largo?'<path d="M-18 0H-6 M6 0H18 M0 -18V-6 M0 6V18"/>':'<path d="M-26 -9A28 28 0 0 1 -9 -26 M9 -26A28 28 0 0 1 26 -9 M26 9A28 28 0 0 1 9 26 M-9 26A28 28 0 0 1 -26 9"/>'}
    </g>
    <circle r="3" fill="currentColor" stroke="#15191e" stroke-width="1.4"/>
    <text x="0" y="338" fill="currentColor" text-anchor="middle" font-family="monospace" font-size="15" letter-spacing="3">${n?'AETHER  ·  ':''}${op.zoom.toLocaleString('es-ES')}×</text>
  </svg>`;
}
