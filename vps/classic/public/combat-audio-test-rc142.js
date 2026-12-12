'use strict';
const s=document.getElementById('audio-status');if(window.ggCombatAudio){document.getElementById('audio-controls').append(window.ggCombatAudio.controls(document));s.textContent='Audio cargado. Pulsa un botón de prueba.';}else{s.textContent='No se cargó el módulo de audio. Recarga con Ctrl + F5.';}
