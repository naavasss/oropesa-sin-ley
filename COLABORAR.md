# Trabajar varios a la vez en Oropesa Sin Ley

- `main` es lo que se ve en la web. Ahí solo entra lo que ya está probado.
- `v17` es la versión en obras: motor gráfico nuevo (Three.js r188), árboles, luz y materiales. No está publicada.
- Cada uno trabaja en su rama y pide unirla (pull request). Así nadie pisa a nadie.

## Quién toca qué ahora mismo (rama v17)
En obras, mejor no tocarlos hasta que se una: `grafica.js`, `arboles.js`, `cieloabierto.js`, `escena.js`, `pueblo.js`, `three.min.js`, `campo.js`, `orozco.js`, `index.html`.

Libres para trabajar: misiones y diálogos (`misiones.js`, `mod.js`, `extras.js`), personajes (`caras.js`, `vecindad.js`), coches (`vehiculos.js`, `manejo.js`) o un archivo nuevo propio.

## Reglas para no romper nada
- Los scripts comparten nombres: antes de crear una variable global, comprobar que no existe.
- El orden de carga está en `index.html`. Un archivo nuevo va al final, antes de `juego.js`.
- No cambiar las claves de guardado que empiezan por `sinley-`: se perderían las partidas.
- `THREE` es ahora la r188. `texture.encoding` sigue valiendo.
- Conservar los créditos (IGN, Catastro, OpenStreetMap, Wikimedia Commons, Mapillary).
