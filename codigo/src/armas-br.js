// Fusiles de cerrojo que solo salen en el suelo de la Batalla real.
// No son enumerables en WEAPONS: no aparecen en la Armería ni en las listas de los demás modos.
const P=(pitch,body)=>({pitch,body});
export const ARMAS_BR={
 kar98:{name:'Kar98k',cls:'precisión',slot:1,type:'Fusil de cerrojo clásico · cinco balas',price:0,dmg:79,rof:48,mag:5,rel:3.6,sp:.085,rec:3.9,rng:130,mv:.95,ads:.27,snd:P(.72,2.05),bolt:1,perf:9},
 m24:{name:'M24',cls:'precisión',slot:1,type:'Fusil de cerrojo de tirador · más rápido y preciso',price:0,dmg:76,rof:54,mag:5,rel:3.2,sp:.075,rec:3.5,rng:150,mv:.95,ads:.26,snd:P(.68,2.15),bolt:1,perf:9}
};
// color de fábrica: culata de nogal en el Kar98k y de fibra verde oliva en el M24
export const TINTE_BR={kar98:{b:'#5a4330',o:'#a88454'},m24:{b:'#465038',o:'#2b3026'}};
