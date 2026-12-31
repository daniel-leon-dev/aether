# Aether

Shooter en primera persona contra bots, estilo Call of Duty, con mi personaje (el Nómada Astral) y sus dos armas: el rifle **Aether** y la pistola **Vectra**.

## Especiales y clases

Abre la **Armería** con B o desde el menú. Elige un arma normal o una de las **Principales especiales** y, si quieres, una clase. Son gratuitas y se guardan por separado. Puedes usar cualquier arma principal o secundaria con cualquier clase. El arma cambia al equiparla y la clase al reaparecer. En el campo de tiro se aplican al instante, las especiales tienen cargas ilimitadas y las bajas no dan rango.

**1** selecciona la principal, **2** la secundaria y la rueda alterna entre ambas. Bastión y las especiales sustituyen al arma principal. Las cargas vuelven al reaparecer. Las especiales y Bastión están disponibles fuera de Zombis.

| Especial | Cómo se usa |
| --- | --- |
| Cénit · arco compuesto | Mantén el botón izquierdo para tensar hasta 0,95 s. Suelta para lanzar una flecha explosiva. |
| Gavilán · tomahawk | Lanza con el izquierdo y acércate al punto de impacto para recogerlo. |
| Aguja · cuchillo balístico | El izquierdo dispara la hoja. El derecho apuñala sin gastar munición. |
| M79 · lanzagranadas | Eleva la mira para compensar la caída. La explosión también te daña. |
| Atlas · mortero | Marca una superficie a cielo abierto entre 8 y 65 m. El proyectil cae tras 1,6 s. |
| C4 | Lanza con el izquierdo. Vuelve a sacar el detonador y pulsa el derecho para detonar tus cargas. |
| Claymore | Coloca en suelo firme. Se arma tras 0,8 s y solo se activa hacia delante. |
| Géminis · pistolas duales | Cada botón controla una pistola con 12 balas. Puedes mantener ambos. |
| Pulso · táser | Inmoviliza a un enemigo a 9 m o menos durante 1,25 s. Tras soltarse queda inmune 3 s. |
| Alba · katana | Encadena tres cortes con el izquierdo. Con el derecho, embiste desde suelo firme hasta tres veces por vida. |

**Mayús + clic de rueda** activa la habilidad de tu clase. En modos sin marcas también basta con pulsar la rueda. El indicador sobre el arma muestra cuánto falta para volver a usarla. En Armería → Clases puedes quitar la clase o consultar cada mejora.

- **Asalto** recupera vida y acelera durante unos segundos.
- **Médico** cura al equipo en 6 m y levanta al compañero caído en Zombis.
- **Ingeniero** repara armadura, prolonga drones y torretas aliados y desactiva dispositivos enemigos cercanos.
- **Reconocimiento** marca en el minimapa a los enemigos cercanos durante 8 s.
- **Apoyo** deja una caja durante 18 s. Cada jugador aliado puede usarla una vez.
- **Juggernaut** absorbe daño con una armadura que reduce la velocidad mientras dure.
- **Infiltrado** silencia los pasos al correr. Los disparos todavía se oyen.
- **Demoliciones** repone granadas y una carga de especial explosiva.

Cada clase tiene su propio contador de bajas. Empiezas en Bronce. A las 10 bajas llegas a Plata, a las 20 a Oro (10 % menos de espera), a las 30 a Platino (mejora de habilidad) y a las 40 a Élite (brazalete luminoso).

## Movimiento

- Corre y pulsa C o Ctrl para deslizarte. Gira con A y D o salta con Espacio para conservar impulso. Si vas rápido, pulsa C o Ctrl justo antes de aterrizar para enlazar otro deslizamiento.
- Mantén W y Espacio frente a una cornisa baja para subir. En el aire, mantén A o D hacia una pared lateral y vuelve a pulsar Espacio para impulsarte en sentido contrario. Solo puedes usar un apoyo hasta tocar el suelo.

## Cómo se juega

- **Bastión · escudo antidisturbios** disponible fuera de Zombis. Equípalo como principal en la Armería. De frente para las balas al torso. Mantén el botón derecho para ampliar la cobertura y proteger la cabeza. Agáchate en guardia para tapar también las piernas.
- Con el botón izquierdo o V golpeas a menos de dos metros e interrumpes el disparo de los bots. Pierdes la cobertura al golpear, correr, deslizarte, lanzar granadas o interactuar con objetivos. Flanquea al portador o usa explosivos para contrarrestarlo.

Doble clic en `Jugar.bat` (en Mac, `Jugar.command`). Abre el juego en su propia ventana y pide a Windows que use la gráfica NVIDIA. El oro y las compras se guardan en esa ventana, así que ábrelo siempre desde ahí. No necesita internet.

- Partidas contra bots, con cinco modos y todos los mapas en cada uno (la Ciudad en Ruinas es la grande).
- Modos de Partida: se elige el modo y luego cualquier mapa. Además de Todos contra todos y Duelo por equipos:
  - **Dominio**: tres banderas (A, B y C). Se toman estando 10 segundos dentro del círculo (menos si sois varios). Cada bandera da un punto cada 5 segundos, hasta 200. A mitad de partida se cambia de lado.
  - **Buscar y destruir**: por rondas de 2 minutos y con una sola vida. Los que atacan ponen la bomba en A o en B (mantener F, 5 segundos) y explota a los 45; los que defienden la quitan (mantener F, 7,5 segundos). Se cambia de lado en cada ronda y gana el primero a 3, 4 o 6. Al morir ves a tus compañeros; con clic cambias de uno a otro.
  - **Capturar la bandera**: roba la bandera rival y llévala a tu base con la tuya en su sitio. Si cae, los suyos la devuelven tocándola o vuelve sola a los 30 segundos. Gana quien llegue a 3 o quien más lleve al acabar. A mitad de partida se cambia de lado.
- Modos fiesta (en Partida y en Dos jugadores; en `codigo\src\fiesta.js`). No hay rachas, clases ni granadas:
  - **Escalada de armas**: cada baja te da el arma siguiente (`ESCALA`): 16 armas y el último nivel, a cuchillo. Gana quien haga esa baja a cuchillo. Si te matan a cuchillo o te eliminas tú, bajas un nivel.
  - **Infección**: un bot empieza infectado. Los infectados van a cuchillo, tienen más vida y corren un poco más (`INFECTADO`). Quien cae se pasa a su bando. Si aguantas hasta el final, ganas. Si caen todos, ganan los infectados.
  - **Una bala**: todos llevan la Cobra .50 con una bala que mata de un tiro, y no se recarga. Cada baja te da otra bala. Sin balas, queda el cuchillo (V). Tienes tres vidas y gana el último en pie.
- Perfiles de los bots (`codigo\src\perfiles.js`): cada bot juega a su manera y su perfil sale en la tabla y al morir. **Soldado**: equilibrado. **Asaltante**: escopeta o subfusil, va directo a por ti. **Francotirador**: busca sitios altos y se aposta vigilando la línea más larga. **Campero**: se agacha y vigila la esquina por la que te fuiste. **Cuchillero**: solo cuchillo, pero rápido (uno por partida, y no sale con otra persona).
- Dónde se nace (`codigo\src\nacer.js`): por equipos se sale en formación desde la base, sin ver al rival. Al reaparecer se busca un sitio lejos de los rivales, donde nadie te vea, y lejos de donde acabas de morir. En Duelo por equipos los lados se dan la vuelta si el rival ocupa tu base; en Dominio se nace junto a las banderas propias; en Capturar la bandera, siempre en tu lado. La protección al nacer se quita al disparar.
- Granadas de humo (tecla G) y cegadoras (tecla X), en todos los modos menos en zombis. Llevas una de cada por vida; con la Bandolera, dos. Los bots también las tiran. Se ajustan en `HUMO` y `CIEGA`, en `codigo\src\tacticas.js`.
  - Humo: una nube de 14 segundos que no cruza las paredes. Si estás dentro o detrás, los bots, la torreta y el dron no te ven, salvo a un paso de ti, y los bots van a donde te vieron por última vez. Las balas la atraviesan, y disparar o correr sigue haciendo ruido.
  - Cegadora: deja la pantalla en blanco hasta 3,8 segundos, según lo cerca que estalle y si la estás mirando. De espaldas apenas se nota, y una pared o el humo la paran. A ti también te ciega; a tus compañeros, no. Los bots cegados dejan de disparar.
- Mapas nuevos, de diseño propio (`codigo\src\mapas2.js`): El Faro (pequeño, alrededor de la torre), El Acuario (interior de dos plantas) y La Estación (vestíbulo, andenes, tren abierto y pasarela). También salen en el 1 contra 1 y en el Duelo contra un bot. En El Acuario juegan 10 a la vez.
- Caer en zombis (entre dos): en vez de morir te quedas en el suelo 40 segundos con una pistola. Tu compañero te levanta manteniendo la F a tu lado. Si se acaba el tiempo, vuelves al acabar la ronda; si caéis los dos, se acaba la partida. Jugando solo no hay caída: usa Segunda vida.
- Sangre (`codigo\src\sangre.js`), en todos los modos: cada bala salpica paredes y suelo, los heridos gotean, los muertos dejan un charco que crece y quien lo pisa va dejando huellas. Tiros a la cabeza, cuchillazos y explosiones arrancan miembros. De cerca, también se mancha la pantalla.
- Radios trampa de zombis: 3 por 900 en su puesto, se tiran con la Z. Suenan 8 segundos, los zombis van detrás y luego estallan.
- Barricadas de zombis: tablones en las puertas de los edificios. Los zombis los arrancan para entrar (el jefe los revienta) y tú pasas entre ellos. Se reponen manteniendo la F: 10 de oro por tablón, hasta 150 por ronda.
- Trampas eléctricas de zombis: dos postes en cada avenida. Por 1000 de oro sueltan rayos 18 segundos y matan a los zombis que crucen (a ti también te hacen daño); luego se recargan. Cada disparo que acierta da 10 de oro. Mejoras nuevas: Doble impacto (metro), Puntería mortal y Recarga eléctrica. Potenciadores nuevos: Fuego rápido y Rebajas (la caja cuesta 10).
- Faros de zombis: una columna de luz marca desde lejos cada sitio útil de los barrios abiertos. Azul con dos focos que giran: caja misteriosa. Violeta: bocas de metro que bajan a La Forja. Verde: munición (parpadea si te quedan pocas balas). Dorado: armas. Rojo, amarillo, verde claro y celeste: mejoras. Los iconos con la distancia se quitan y se ponen con la G.
- Zombis (botón propio en el menú): la Ciudad en Ruinas de noche, por rondas. Con el oro de la partida se abren barrios, se cogen armas y mejoras en los puestos (tecla F). Se empieza solo con la P-19 y se llevan dos armas como mucho. La caja misteriosa (950) da un arma al azar y se muda de sitio; La Forja, la sala del metro, mejora el arma hasta tres veces. Jefe cada 5 rondas. A tu cuenta pasa la décima parte de lo ganado.
- Disparo clásico en todos los modos, incluido el 1 contra 1. Puedes disparar en movimiento.
- Campo de tiro (botón propio en el menú): bots que no disparan, a 10, 20 y 30 metros. Con F se elige práctica libre o una prueba (Fácil, Media, Difícil, Contrarreloj, Asomadas); guarda el récord de cada una. Todas las armas están prestadas y no da oro. A la derecha hay un muro para ver la ráfaga.
- Duelo (botón propio en el menú): tú contra un bot, por rondas, en tres arenas pequeñas (El Patio, Los Pasillos y La Larga). Se elige dificultad, a cuántas rondas (5, 10 o 13) y el arma del bot, y apunta los duelos ganados y perdidos en cada dificultad. Llevas tus armas, pero el equipamiento comprado (chaleco y demás) no cuenta. Si una ronda pasa de 25 segundos, el bot va a por ti y sale en el radar.
- Dificultad (en el menú): Recluta, Regular, Veterano y Élite. En Élite reaccionan antes, apuntan mejor, hacen el daño completo de Valorant a veces te esperan apuntando a la esquina, siguen mejor a quien corre de lado y oyen correr a menos de 16 metros (andando con Mayúsculas o agachado, no). Se mueven de lado entre ráfagas y, si les das al cuerpo sin rematarlos, se cubren y vuelven apuntando a la cabeza. En zombis, aguantan más.
- Borde de los enemigos (en Ajustes): rojo, amarillo, morado o sin borde. No se ve a través de las paredes. En zombis no hay borde.
- Quién gana (en el menú, en Partida): quien más bajas haga cuando acabe el tiempo (3, 5, 8, 10 o 15 minutos) o el primero en llegar a un número de bajas. En el 1 contra 1 se elige en su pantalla.
- Con otra persona (en el menú): dos jugadores en el mismo wifi. Se elige modo: Zombis (los dos juntos), Duelo por equipos, Dominio, Buscar y destruir o Capturar la bandera (en el mismo equipo o uno contra otro, con bots en los dos bandos), Todos contra todos, Escalada de armas, Infección, Una bala, 1 contra 1 o Duelo por rondas (a 5, 10 o 13 rondas en las arenas). En Una bala, si te quedas sin vidas, la partida sigue mientras tu compañero siga jugando. El juego enseña una dirección; la otra persona la escribe en Chrome o Edge en su ordenador, sin instalar nada. La primera vez Windows pregunta si se permite Node.js: hay que permitirlo. Los bots y los zombis los mueve el ordenador del anfitrión: si cierra o esconde la ventana, se paran. El progreso del invitado se guarda en su navegador.
- Batalla real (botón propio en el menú): 100 jugadores en la Isla Ceniza, un mapa de 8 × 8 km (o 4 × 4 km) con pueblos, base militar, río, puentes y carreteras. Se juega en solitario, por parejas, tríos o escuadras de 4; el resto de equipos son bots. Se salta del avión (F) donde quieras, se cae en picado y se abre el paracaídas con F (se abre solo si vas muy bajo). Se empieza sin nada: armas, munición, accesorios, cascos, chalecos, mochilas, curas y bebidas se recogen del suelo con F. Tab abre el inventario y M el mapa (clic para marcar). Pulsa la rueda o el botón lateral atrás del ratón para marcar donde apuntas. También funciona en los demás modos cooperativos. Repite sobre el punto para quitarlo. 1-4 cambian de arma, 5 la molotov, 7/8/9/0 las curas. Hay berlinas, todoterrenos, buggies, motos y lanchas (F para subir, 1-4 para cambiar de asiento). La zona azul se cierra por fases y quita vida fuera; la zona roja bombardea; las cajas de suministros caen con humo rojo y traen armas mejores (también con la pistola de bengalas). Por la isla hay torres de radio (antena azul en el mapa): mantén F 6 segundos en su consola y un rayo sube al cielo. Vuelven en paracaídas tus compañeros eliminados y, si no hay ninguno, te guardas un regreso para cuando te eliminen. Cada torre sirve una vez, se apagan en la fase 6 y el rayo se ve y se oye desde lejos. Dentro de algunos edificios grandes hay **cajas fuertes** (cuadrado dorado en el mapa): mantén F 5 segundos para forzarlas. Suena una alarma que se oye lejos y atrae a otras escuadras. Dentro hay un arma loca con su munición (RPG-7, Ballesta Nébula, Ciclón M134 o Eclipse), protección de nivel 3 y una adrenalina; los bots no saben usar esas armas (`brfuertes.js`). Para moverse rápido hay **tirolinas** entre azoteas del mismo pueblo, bajadas desde una azotea hacia las afueras y cables largos desde lo alto de las colinas (líneas amarillas en el mapa), y **cuerdas** en la fachada para subir a esas azoteas. Pulsa F junto a un poste o cerca del cable (también en el aire) para engancharte; vas hacia donde miras, puedes disparar colgado y Espacio te suelta (`brtirolinas.js`). Por pueblos y bases hay **coberturas que se rompen**: pilas de cajas y barricadas de tablones que ceden a balazos, y muros de sacos terreros que solo tumban los explosivos (`brcoberturas.js`). Los disparos sin silenciador atraen a otras escuadras, los bots empiezan flojos y se endurecen según se cierra la zona, y la última baja se repite a cámara lenta. Con compañeros, al caer quedas derribado y te pueden levantar manteniendo F. Gana el último equipo en pie. Con otra persona se puede jugar en el mismo equipo o uno contra otro. Las ventanas tienen cristales que se rompen con balas, explosiones o al saltar a través, y las puertas de casas, cabañas y naves se abren y cierran con F (los bots las abren al pasar; `codigo\src\aberturas.js`). Las armas del suelo siguen el reparto de PUBG, con más fusiles de cerrojo: además del Intervention y el Llanero salen el Kar98k y el M24, que solo existen en la isla; el AWP sigue saliendo solo en los suministros. Código en `codigo\src\br.js`, `brbots.js`, `brhud.js`, `brred.js`, `zona.js`, `isla.js`, `botin.js` y `vehiculos.js`.
- Batalla real, eventos: en cada fase de la zona pasa algo distinto, en orden sorteado. Un avión de carga cruza la zona y suelta cinco cajas seguidas con objetos raros; aparece el Loco del RPG (un bot con 300 de vida, protección de nivel 3 y un lanzacohetes, marcado en el mapa); se abre el búnker de hormigón con botín de primera hasta que cambia la fase; o llega una tormenta de dos minutos y medio con lluvia, rayos y niebla en la que los rivales te ven mucho menos. Objetos raros (Z para usar el último que cogiste, o Usar en la mochila): la granada de impulso lanza por los aires todo lo que pille, sin daño al caer; el escudo desplegable planta un muro de energía de 3 m durante 25 s; la mina de proximidad estalla cuando pasa un enemigo. También hay trampolines en los pueblos y helicópteros en las bases (Espacio subir, C bajar, W/S avanzar; si sales en vuelo, caes en paracaídas). Todo sale en el mapa.
- Batalla real, locuras: la lluvia de meteoritos es otro evento (busca techo; donde cae cada piedra queda un cristal morado que cura si te quedas al lado). Hay globos atados en los pueblos: F para subir, te dejan a 160 m y saltas en paracaídas. La ruleta del Loco (F en la máquina morada) puede darte un arma de caja fuerte, objetos raros, curas, un pollo que pone un huevo con premio... o un bidón que explota, una lluvia de granadas o un salto por los aires. Nuevo objeto raro: el disfraz de arbusto (60 s; quieto, los rivales solo te ven muy de cerca).
- Batalla real, tanque y modo «Todos con RPG»: en las bases militares hay tanques (uno en el mapa pequeño, dos en el grande). Son lentos y las balas casi no les hacen nada (los explosivos sí); el conductor mueve la torreta con la cámara y dispara el cañón con clic (recarga en 3,5 s). Cabe un segundo jugador arriba. En el menú de la partida, Armas → «Todos con RPG»: todo el botín de armas son RPG y cohetes y todos empiezan con uno.
- Batalla real, el tanque arrolla: tira vallas, árboles, setos, tapias, coches abandonados y aparcados, farolas, semáforos, marquesinas, sacos, hescos y muretes que tenga delante (o detrás si va marcha atrás), sin apenas frenar. La excavadora y las explosiones también rompen esas piezas del paisaje. El motor suena a diésel grande: retumbe grave, escape a golpes, silbido de turbina, traqueteo de las orugas según la velocidad y chirrido al girar.
- Batalla real, explosiones contra vehículos: un cohete, una granada, una mina o un barril que estalle cerca (dentro del 80 % de su radio) revienta cualquier coche, moto, lancha o helicóptero en el acto, con quien vaya dentro. El tanque y la excavadora son blindados y solo pierden vida. Las explosiones de otros vehículos no revientan a los de al lado, para que no salte un aparcamiento entero en cadena.
- Batalla real, duelo de tanques: un cañonazo de tanque que da de lleno en otro tanque le quita algo más de la mitad de la vida, así que dos impactos lo revientan. Si cae más lejos, hace el daño de siempre.
- Batalla real, el tren: va y viene por la carretera más larga de la isla, sobre raíles, y para un rato en cada punta. Lleva locomotora, dos plataformas y un vagón blindado. F junto a una plataforma para subirte de un salto; arriba viajas con él y puedes disparar. Mantén F en la cerradura del vagón blindado (desde la última plataforma) para forzarlo: suena una alarma y el botín, como el de una caja fuerte, cae junto a la vía. Ojo con quedarte en la vía: el tren atropella (y aparta los coches).
- Batalla real, la noche de los muertos: nuevo evento. Junto a un pueblo de la zona salen 30 zombis de la tierra durante 100 s (algunos corren). Persiguen a quien tengan más cerca, bots incluidos, y los bots también les disparan. Alguno deja una cajita con curas o una granada. Al acabar, los que quedan se deshacen en polvo.
- Batalla real, el OVNI y la estampida: dos eventos nuevos. Un platillo volante cruza la zona y se para encima de varios sitios (casi siempre donde hay gente); su rayo verde se lleva a quien pille al raso, ya sea jugador o bot, y lo suelta en paracaídas en otra parte de la zona con una Ballesta Nébula y virotes. Bajo techo o dentro de un vehículo no te pilla (`brovni.js`). En la estampida, una manada de 14 toros baja a la carrera por una carretera de la zona: a quien esté delante lo revuelcan (35 de daño y un empujón) y a los coches los apartan a cornadas. Con F junto a un toro te montas encima y vas con la manada, pudiendo disparar; Espacio para saltar (`brestampida.js`). Los dos salen en el mapa.
- Batalla real, excavadora: un vehículo nuevo de orugas, lento y muy duro, que sale a las afueras de algunos pueblos (dos en el mapa grande y una en el pequeño). Al avanzar tira los muros y árboles que tiene delante, así que puedes abrirte paso por dentro de las casas. Con clic da un golpe con la cuchara: tira también muros altos, hace 95 de daño a quien pille y destroza coches. Los bots no la conducen. Ahora los antepechos y dinteles de las ventanas también se pueden derribar, así que las explosiones abren del todo los muros con ventanas (`brexcavadora.js`, `excavadoramodelo.js`).
- Batalla real, el volcán: un evento nuevo. En el punto más alto de la zona se abre un cráter que retumba, echa una columna de humo y durante casi dos minutos escupe bolas de lava. Cada bola revienta donde cae (bajo techo no te alcanza) y deja un charco de lava que quema un rato. Por la ladera baja un río de lava que sigue la pendiente y quema a quien lo pise y a los coches. Al acabar, la lava se enfría y en la roca quedan cajas de «Cristal volcánico» con botín de suministro. Sale en el mapa (`brvolcan.js`).
- Batalla real, cañón humano y faro: en algunos pueblos hay un cañón de feria. F para meterte, apuntas con el ratón y disparas con clic: sales volando unos 250 m y al bajar se abre el paracaídas solo. En la costa hay un faro a rayas. Arriba vigila «El Farero», un francotirador con M24 que no se mueve de la galería, y hay una caja con el Eclipse (cañón de riel) y protección de nivel 3. Mantén F en la puerta para subir y en la trampilla para bajar.
- Batalla real, ruletas nuevas: máquina de feria con cartel luminoso, bombillas, palanca y una flecha que da golpecitos en los pivotes. Las bombillas de alrededor de la rueda marcan la recarga, que baja de 45 a 15 s. Once premios de distinto tamaño: arma de caja fuerte, curas, raros, pollo, disfraz de arbusto, ¡vuela!, granadas, bidón, nada y dos raros de verdad: el JACKPOT (caja fuerte, casco y chaleco de nivel 3, botiquín y adrenalina, con fuegos artificiales) y un tanque.
- Zombis: si disparas mucho a un brazo o a una pierna, el zombi lo pierde; sin una pierna sigue arrastrándose. Un tiro mortal en la cabeza se la arranca, y las granadas pueden llevarse varios miembros.
- Zombis: la munición se gasta. Se repone comprándola donde se vende tu arma (a mitad de precio), en la caja de munición del centro, con el premio Carga completa o al mejorar el arma en la Forja.
- Zombis, armas especiales: solo salen en la caja misteriosa y llevan poca munición. Centella (un rayo que salta de zombi en zombi), Vendaval (los manda volando), Escarcha (dos disparos los congelan y se rompen de un golpe), Abismo (un agujero negro que se los traga) y Menguante (los encoge y mueren al pasarles por encima). La Forja también las mejora.
- Zombis entre dos: salen más zombis y cada uno gana y gasta su oro. Las zonas abiertas y los premios valen para los dos. Si uno cae, el otro lo levanta manteniendo F a su lado; si no, vuelve al acabar la ronda. Se acaba cuando caen los dos.
- En Armería → Secundaria puedes equipar la Brisa Auto (mantén pulsado para disparar), Filo (tres cuchillos arrojadizos silenciosos, con caída, que matan de un golpe den donde den) o Posta (dos cartuchos para distancias muy cortas). Usa 2 para sacarlas y R para recargar. El cuchillo de la tecla 3 sigue disponible.
- En Armería → Accesorios puedes ver el rasgo de serie de cada arma. La placa lateral indica la munición con una barra que pasa de azul a ámbar y rojo. En la Trueno puedes interrumpir la recarga disparando y conservar los cartuchos ya introducidos.
- 30 armas, cada una con un papel distinto: 7 secundarias y la Vectra, 3 subfusiles, 3 escopetas, 5 fusiles y el Aether, 5 de precisión y 5 pesadas. Las que repetían el papel de otra se han quitado; si tenías alguna, al abrir el juego se te devuelve lo que costaron ella, sus piezas, camuflajes y amuletos. Las armas reales llevan su nombre; las demás son diseños propios. Parte de ellas está en `codigo\src\arsenal.js`.
- Todas las armas de precisión (Halcón, Llanero, Intervention, AWP y Eclipse) atraviesan a los enemigos que pillen en línea. Cada enemigo que cruza la bala le quita un 15 % de daño.
- Armería: cada arma tiene sus propios camuflajes, piezas y amuletos; lo comprado para una no sirve para otra. Al pulsar algo se ve puesto en el arma, y solo se gasta oro con el botón Comprar. Los camuflajes animados se desbloquean con bajas de esa arma. Cada arma tiene cuatro piezas especiales y se lleva una. Dos se compran con oro y dos se desbloquean gratis con 5 y 20 bajas de esa arma. Las bajas del campo de tiro no cuentan. Los efectos de baja valen para todas.
- Oro: 200 por baja, 500 si es en la cabeza (el daño depende del arma y la distancia), 100 por asistencia y un premio al acabar.
- Rachas (todos contra todos, equipos, 1 contra 1 y los modos con objetivo), por puntos sin morir. Cada baja suma 1, cada asistencia suma 1 y los objetivos también suman: poner la bomba 2, desactivarla 3, tomar una bandera de Dominio 1 (y 1 más si antes la neutralizas), robar la bandera rival 1, devolver la tuya 1, capturarla 3 y eliminar a quien lleva la bandera o la bomba 1 más. Los puntos se ajustan en `RACHA`, en `codigo\src\objetivos.js`, y los efectos, en `codigo\src\rachas-fx.js`.
  - 3, tecla 4: radar. Enseña a los enemigos 20 segundos.
  - 4, tecla 5: paquete de ayuda. Lo suelta un avión donde apuntas y, al recogerlo, da blindaje (absorbe 50 de daño) u otra racha al azar.
  - 5, tecla 6: mortero donde apuntes.
  - 7, tecla 7: torreta que dispara sola 25 segundos.
  - 9, tecla 8: dron que te sigue y dispara 20 segundos.
  - 12, tecla 9: supernova. A los 5 segundos elimina a todos los enemigos.
  - Asistencia: quitarle al menos 20 de vida a un enemigo que luego elimina otro. Da 100 de oro y tiene su columna en la clasificación. No cuenta si el enemigo se cura del todo antes, ni el daño de la torreta, el dron o la supernova. El mínimo se ajusta en `ASISTE`, en `codigo\src\rachas.js`.
  - Las bajas de la torreta, el dron y la supernova puntúan, pero no alargan la racha. Al morir pierdes el blindaje y el progreso, pero conservas las cargas sin usar hasta el final de la partida.
- Vida: 75 para ti y para los bots (el chaleco suma 25). En zombis sigues teniendo 100.
- Jugada de la partida: al acabar la partida (todos contra todos, equipos, modos fiesta, 1 contra 1 y Duelo) se repite a cámara lenta la mejor baja, no la última. Puntúan las bajas seguidas (la serie entera entra en la repetición), a través de la pared, a cuchillo, de lejos, a la cabeza, en el aire, por los pelos o cortando una racha. Debajo del título sale el motivo. Con F se salta. Los puntos están en `valora`, en `codigo\src\killcam.js`.
- Balas que atraviesan: cada bala tiene una potencia según el arma y pierde fuerza con el grosor y la dureza de lo que cruza. Una pistola pasa tablas finas; un subfusil, cajas de madera; un fusil, además chapa y adobe finos; una ametralladora, ladrillo; un fusil de precisión, hormigón. Al otro lado llegan con menos daño. La roca, el suelo y los límites del mapa no se atraviesan. La Armería dice qué cruza cada arma. Se ajusta en `codigo\src\materiales.js`.
- Sensibilidad al apuntar: en Ajustes > Control hay un ajuste para las miras normales y otro para las telescópicas (Óptica Aether, 4x y 8x). 100 % es lo normal.
- Al acabar una partida puedes pasar al siguiente mapa o repetir el mismo.
- Ratón al revés: en Ajustes se invierte por separado arriba y abajo o a los lados.
- Pantalla de inicio: se maneja con el ratón o con las flechas, Intro y Esc. «Jugar ya» repite lo último que preparaste.
- Música en los menús: un tema propio que se calla al empezar la partida. En Ajustes > Imagen y sonido tiene su volumen; a cero se quita.
- Tecla Y: mirar el arma de cerca.
- Teclas: menú principal > Controles.

## Zombis · Parkour

Desde el monumento de la plaza hay tres rutas hechas con piezas de la ciudad: al norte, un andamio de obra junto al parque; al sur, palés, una caseta y el lastre de la grúa torre; al este, después del puente, una jardinera, una furgoneta, una marquesina, un quiosco y un transformador que llevan a la pasarela de una valla publicitaria. Cada ruta tiene seis saltos y termina en un mirador a 5,1 metros. No hay que comprar acceso.

Avanza con W y pulsa Espacio antes del borde. Un trapo blanco cuelga en la cara de cada pieza que toca saltar. Suelta Espacio entre saltos y frena en cada pieza para apuntar a la siguiente. Se pueden completar con la P-19 inicial, sin esprintar ni comprar ventajas. La escalera de mano apoyada en el mirador marca el lado por el que los zombis pueden subir, de uno en uno. Para volver a la calle, salta por un lateral.

## Zombis · Proyecto Aether

Puedes seguir jugando por rondas sin iniciar la historia. Para investigar la señal, busca el primer fusible de color ámbar cerca del monumento de la plaza. Pulsa **H** junto a las pistas. El panel indica la dirección y la distancia al siguiente objetivo. Al entrar en el portal se cierra el camino de vuelta. Si sois dos, tenéis que confirmar los dos.

| Tecla | Acción |
| --- | --- |
| F | Comprar, abrir barrios, mejorar el arma o reanimar al compañero manteniendo la tecla. |
| H | Investigar, usar un objeto de la historia o confirmar la entrada al portal. |
| L | Encender o apagar la linterna. |
| J / K | Elegir y colocar una mina, señuelo o barricada. Cerca de una defensa fija, K activa esa defensa. |
| 4 / 5 | Activar la habilidad con 15 bajas o cambiarla antes de la primera baja. Resurrección es exclusiva del cooperativo. |
| 6 / 7 | Elegir y aplicar un elemento por 1500 de oro junto a La Forja, sin gastar niveles de mejora. |
| X | Solicitar una evacuación al superar la ronda 10 y después cada cinco rondas. Acumula 90 segundos dentro de la baliza de la avenida sur. |

- Las defensas fijas incluyen alta tensión, lanzallamas, torretas, campanas, tren y barricadas. También puedes disparar a los coches señalizados.
- Hay siete eventos, cinco objetivos secundarios y cinco tipos especiales de infectados. Los jefes se alternan cada cinco rondas. Las señales luminosas y los sonidos avisan antes de los ataques.
- La caja puede entregar Singularidad (atrae enemigos), Leviatán (onda expansiva) y Tempestad (descargas en cadena y sobrecalentamiento). Son variantes de Eclipse, Mandíbula y Ciclón. La Forja permite cambiar su elemento.
- En el menú de Zombis puedes elegir habilidad y abrir Registro y desafíos. El progreso, los documentos, las marcas en solitario y en pareja y las últimas ocho partidas se guardan en este dispositivo. Cada 500 PX subes de nivel y después del nivel 100 se suma un prestigio.
- Evacuar da 3000 de oro de partida. Completar la historia da 5000, la insignia Guardián de la brecha, una corona para el orbe del personaje, el camuflaje Brecha y Singularidad en tu primera apertura de caja de las siguientes partidas.

## Cómo modificarlo

1. Baja el proyecto: `git clone https://github.com/daniel-leon-dev/aether.git` (o, solo para jugar, botón verde Code > Download ZIP).
2. Instala [Node.js](https://nodejs.org).
3. Cambia lo que quieras en `codigo\src` (abajo pone qué hay en cada archivo).
4. Doble clic en `Compilar.bat` y luego en `Jugar.bat` para probarlo.
5. Súbelo: `git pull`, `git add -A`, `git commit -m "qué has cambiado"` y `git push`. Para subir hay que ser colaborador del repo.

No cambies los nombres internos (`id`) de las armas que ya existen: las partidas guardadas los usan.

## Carpetas

- `index.html`: el juego ya montado (se genera, no se edita a mano).
- `codigo\src`: el código. `maps.js` mapas, `ciudad.js` la Ciudad en Ruinas, `zombis.js` el modo zombis, `weapons.js` armas, piezas y precios, `modelos.js` las armas con proporciones reales, `acabados.js` los materiales (metal, polímero, madera, tela, piel) y el desgaste, `tacto.js` el retroceso y el humo del cañón, `brazos.js` los brazos en primera persona, `soldados.js` los cinco soldados, `camos.js` camuflajes animados, `fx.js` efectos de baja, `character.js` personajes, `nomada.js` tu personaje (abrigo, capucha y guantelete), `game.js` partidas y bots, `modos.js` los modos de Partida, `objetivos.js` Dominio, Buscar y destruir y Capturar la bandera, `nacer.js` dónde nace cada uno y dónde van los objetivos, `duelo.js` la conexión y el 1 contra 1, `coop.js` los demás modos entre dos, `rachas.js` las rachas de bajas (radar, paquete, mortero, torreta, dron y supernova), `campo.js` el campo de tiro, `duelobot.js` el duelo contra un bot y sus arenas, `ui.js` menús.
- `codigo\src\portada.js`: el decorado de la pantalla de inicio (azotea, ciudad, sol y título). `TONOS` son los colores del cielo de cada modo y `PLANOS`, la cámara de cada vista.
- `codigo\src\musica.js`: la música de los menús. `TEMA` son los acordes y la melodía, y `OSCURO`, los de Zombis.
- `codigo\src\ui.js` y `estilo.css`: menús y marcador. Los colores están al principio de `estilo.css`.
- `codigo\recursos`: la letra (Saira, licencia OFL incluida) y las fotos de los mapas, sacadas del propio juego. `compilar.mjs` lo mete todo dentro de `index.html`. Un mapa nuevo necesita su foto en `recursos\mapas` y su línea en `src\mapas.js`.
- `codigo\red\servidor.mjs`: conecta a los dos jugadores del 1 contra 1. Lo arranca `Jugar.bat` (o `Jugar.command`) sin ventana (necesita Node) y se cierra solo. Solo se abre al wifi mientras se está en el 1 contra 1.
- `codigo\compilar.mjs`: vuelve a crear `index.html`. En la carpeta `codigo`: `npm install` (solo la primera vez) y `node compilar.mjs`.
- (no está en GitHub) `versiones\v1\` a `v20\`: copias de versiones anteriores, por si hay que volver atrás.
- (no está en GitHub) `extras\`: imágenes de referencia y capturas de prueba.

## Pruebas de armas

Desde `codigo`, ejecuta `npm ci` y `npm test`. Para imprimir los tiempos de baja ideales en milisegundos, usa `INFORME=1 node equilibrio.test.mjs` en Mac o Linux. Las columnas corresponden a 5, 10, 15, 20, 30, 40, 60 y 90 metros apuntando al torso. El primer bloque usa 150 de vida y el segundo, 100.

La comparación usa armas de serie y supone que todas las balas aciertan. El tiempo empieza con el primer disparo. Un cero indica una baja de un tiro. Las escopetas, el lanzallamas, los lanzadores y el Ciclón tienen pruebas aparte. Los resultados no predicen el porcentaje de victorias en partidas reales.
