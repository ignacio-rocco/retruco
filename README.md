# ReTruco (P2P)

### ▶ [Jugar ahora: joaquinrok.github.io/retruco](https://joaquinrok.github.io/retruco/)

Juego de cartas con truco, envido y flor, de a 2, 4 o 6 jugadores, con CPUs. Sitio 100 % estático: no hay base de datos ni servidor propio.
Una persona crea la mesa (es el host) y las demás entran con el código o el link; los navegadores se conectan directo por WebRTC.

## Publicar

Es una carpeta de archivos estáticos, sin build.

- **GitHub Pages:** subí esta carpeta a un repo, Settings → Pages → Deploy from branch → `main` / root.
- **Vercel:** `vercel` dentro de la carpeta (o importá el repo). Framework: *Other*, sin build command, output directory `.`.
- Tiene que servirse por **HTTPS** (la criptografía del juego usa `crypto.subtle`). Los dos hosts de arriba ya lo hacen.

## Cómo funciona

- `p2p.js` reemplaza `window.claude.use('db' | 'room' | 'user')`, que es lo único que ataba el motor a claude.ai.
  - Cada asiento guarda sus jugadas en un documento; el host los retransmite y gana la copia más nueva (`n`).
  - El host solo acepta que cada conexión escriba en **su** asiento (o en las CPUs que hostea).
  - La identidad es un id al azar en `localStorage`; la clave privada de cada jugador también.
  - Los mensajes grandes se parten en trozos de 12 KB (los canales de datos pierden los de más de ~16 KB).
- `peerjs.min.js` (PeerJS 1.5.5, MIT) usa el servidor público `0.peerjs.com` solo para que los navegadores se encuentren.
  Las jugadas no pasan por ahí. Para usar uno propio: `window.RT_PEER={host,port,path,secure,key}` antes de cargar `p2p.js`.
- `engine.js` (reglas, mental poker, CPUs) y `ui.js` casi no cambiaron.

## Mesas públicas y espectadores

- **Lista de mesas:** sin servidor propio. El primer navegador que lo logra se queda con el id fijo `retruco-dir1` y hace de directorio; los hosts de mesas públicas le avisan y quien está en la pantalla de entrada se suscribe. Si ese navegador se va, los demás reintentan con un retraso al azar y otro toma su lugar. Si nadie está conectado, la lista está vacía y alcanza con el código.
- **Sentarse solo:** quien entra queda sentado en el equipo con menos gente; la flecha junto a tu nombre te pasa al otro equipo si tiene lugar.
- **Espectadores:** "Entrar solo a mirar" (o una mesa completa) deja mirar sin sentarse; después se puede tocar "Sentarme a jugar". Las cartas de los jugadores siguen ocultas para quien mira.

## Límites conocidos

- Si el host cierra la pestaña, la mesa se corta. Los demás ven un aviso y cualquiera puede **"Ser el nuevo host"**: la partida se conserva y el resto entra con el código nuevo.
- Algunas redes (datos móviles con CGNAT, redes de trabajo) bloquean las conexiones directas y harían falta un servidor TURN.
- Cada jugada reenvía el documento completo del asiento (~10–30 KB). Alcanza para jugar, pero se podría mandar solo lo nuevo.
- Sin cuentas: quien conozca el id de otro jugador podría hacerse pasar por él mientras esté desconectado. Las cartas siguen ocultas igual.
