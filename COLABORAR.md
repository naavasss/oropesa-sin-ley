# Trabajar varios a la vez en Oropesa Sin Ley

- `main` es lo que se ve en la web. Ahí solo entra lo que ya está probado. Ahora es la v19.
- Cada uno trabaja en su rama y pide unirla (pull request). Así nadie pisa a nadie.

## Multijugador
`red.js`, `online.js` y los tres `batalla_*.js` van juntos: si se cambia un mensaje de red, hay que subir `VER` en `red.js` para que nadie se mezcle con una versión anterior.

Libres para trabajar: misiones y diálogos (`misiones.js`, `mod.js`, `extras.js`), personajes (`caras.js`, `vecindad.js`), coches (`vehiculos.js`, `manejo.js`) o un archivo nuevo propio.

## Reglas para no romper nada
- Los scripts comparten nombres: antes de crear una variable global, comprobar que no existe.
- El orden de carga está en `index.html`. Un archivo nuevo va al final de la lista que carga `escena.js`.
- No cambiar las claves de guardado que empiezan por `sinley-`: se perderían las partidas.
- `THREE` es ahora la r188. `texture.encoding` sigue valiendo.
- Conservar los créditos (IGN, Catastro, OpenStreetMap, Wikimedia Commons, Mapillary).
