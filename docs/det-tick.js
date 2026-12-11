/* ShinyDex : métronome de la détection automatique.
   Un « worker » n'est presque pas ralenti quand l'onglet est en arrière-plan, contrairement à la page :
   il envoie un signal toutes les N millisecondes et la page analyse alors l'image. */
let t = 0;
onmessage = e => { clearInterval(t); const ms = +e.data; if (ms > 0) t = setInterval(() => postMessage(0), ms); };
