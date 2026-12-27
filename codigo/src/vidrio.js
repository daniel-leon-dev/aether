// Mezcla los fragmentos en una sola voz por ventana. Las variantes se reutilizan.
export function roturaVidrio(ac){
  const hz=ac.sampleRate,buffer=ac.createBuffer(1,Math.ceil(hz*1.1),hz);
  const data=buffer.getChannelData(0);
  // Cada golpe excita dos resonancias inarmónicas. El contacto dura menos que el tintineo.
  function golpe(inicio,f,vol,cola){
    const desde=Math.round(inicio*hz),fin=Math.min(data.length,desde+Math.ceil(cola*6*hz));
    const paso=2*Math.PI*f/hz,otro=paso*(1.59+Math.random()*.32);
    const caida=Math.exp(-1/(hz*cola)),clic=Math.exp(-1/(hz*.0018));
    let env=vol,ruido=vol,prev=0;
    for(let i=desde;i<fin;i++){
      const n=i-desde,r=Math.random()-.5;
      data[i]+=ruido*(r-prev)+env*(.52*Math.sin(n*paso)+.27*Math.sin(n*otro));
      prev=r;env*=caida;ruido*=clic;
    }
  }
  // Golpe de la hoja y grietas que se propagan en una ráfaga densa.
  golpe(0,320+Math.random()*160,.65,.012);
  for(let i=0;i<64;i++){
    const t=.14*Math.random()**2;
    golpe(t,850+Math.random()*3900,.22/(1+24*t),.005+Math.random()*.013);
  }
  // Al rebotar, cada trozo conserva su timbre y pierde energía y altura.
  for(let i=0;i<38;i++){
    let t=.12+.59*Math.random()**2,vol=.035+.11*Math.random();
    const f=1250+Math.random()*4050,cola=.012+.024*Math.random();
    for(let salto=.045+.115*Math.random();vol>.018;salto*=.55){
      golpe(t,f,vol,cola);t+=salto;vol*=.42;
    }
  }
  let pico=0;
  for(const x of data)pico=Math.max(pico,Math.abs(x));
  for(let i=0;i<data.length;i++)data[i]*=.95/pico;
  return buffer;
}
