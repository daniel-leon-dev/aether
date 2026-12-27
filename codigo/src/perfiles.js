// Perfiles de los bots: cada uno juega a su manera, con su arma y su distancia preferida.
// ideal: metros a los que quiere pelear; corre: velocidad al moverse; caza: lo a menudo que va a por el enemigo más cercano;
// aposta: segundos que se queda quieto vigilando al llegar a un sitio; puntería: menos es mejor desde lejos.
export const PERFILES={
  soldado:{n:'Soldado',d:'Equilibrado. Pelea a media distancia y se mueve por todo el mapa.',armas:null},
  asaltante:{n:'Asaltante',d:'Va directo a por ti con escopeta o subfusil y no se agacha.',armas:['trueno','trituradora','vibora','susurro'],ideal:5,corre:1.12,caza:.9},
  tirador:{n:'Francotirador',d:'Busca sitios altos y despejados, se queda vigilando y no falla de lejos.',armas:['halcon','llanero','awp'],ideal:30,corre:.92,caza:.25,aposta:[7,14],alto:.7,punteria:.7},
  campero:{n:'Campero',d:'Se agacha en una esquina y espera a que pases por delante.',armas:['m250','ak47','scar'],ideal:14,corre:.9,caza:.3,aposta:[9,18],agacha:.6},
  cuchillero:{n:'Cuchillero',d:'Solo lleva cuchillo, pero corre más que nadie y se te echa encima.',armas:['cuchillo'],ideal:0,corre:1.18,caza:.95}
};
// reparto en una partida: el cuchillero sale una sola vez y siempre hay soldados de sobra
export const REPARTO=['soldado','asaltante','tirador','campero','soldado','cuchillero','asaltante','soldado','tirador','campero','soldado','asaltante','soldado','tirador','soldado'];
export const perfil=e=>PERFILES[e?.perfil]||PERFILES.soldado;
// arma de cada bot: la de su perfil o, si es soldado, la de la lista general
export const armaDe=(k,general,az=Math.random)=>{const L=PERFILES[k]?.armas;return L?L[az()*L.length|0]:general;};
// a qué distancia quiere pelear con el arma que lleva
export const ideal=(e,st)=>{const q=PERFILES[e.perfil]?.ideal;return q??(st.pel?6:e.wid==='halcon'?24:13);};
