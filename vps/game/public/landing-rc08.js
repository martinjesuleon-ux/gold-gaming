'use strict';
(()=>{
    const form=document.getElementById('join');
    if(!form)return;

    form.classList.add('rc08-landing');
    form.parentElement.classList.add('rc08-shell');

    const header=document.createElement('header');
    header.id='rc08Header';
    header.innerHTML=`
      <strong>GOLD GAMING</strong>
      <span>MMO ESPACIAL / BETA 2026</span>`;

    const hero=document.createElement('section');
    hero.id='rc08Hero';
    hero.innerHTML=`
      <small>BIENVENIDO PILOTO</small>
      <h1>CONQUISTA<br>LA GALAXIA</h1>
      <p>Dos experiencias. Una sola cuenta.<br>
      Tu historia comienza en las estrellas.</p>`;

    const footer=document.createElement('footer');
    footer.id='rc08Footer';
    footer.textContent='GOLD GAMING 2026 | BETA ABIERTA';

    form.prepend(header,hero);
    form.append(footer);

    const pvp=form.querySelector('.rc07-pvp');
    if(pvp)pvp.innerHTML=`
      <strong>SERVER PRUEBA PVP</strong>
      <b>BETA POR TIEMPO LIMITADO</b>
      <p>Equipamiento completo, munici?n ilimitada
      y recursos desde el primer ingreso.</p>
      <small>1. Crea tu cuenta GOLD GAMING.<br>
      2. Inicia sesi?n.<br>
      3. Accede al servidor PVP desde el men? principal.</small>`;

    const cards=form.querySelectorAll('.rc07-card small');
    if(cards[0])cards[0].textContent=
      'Gr?ficos modernos, efectos exclusivos y una nueva generaci?n de combate.';
    if(cards[1])cards[1].textContent=
      'Regresa a los or?genes. La experiencia cl?sica para los veteranos.';
})();

(()=>{
const pvp=document.querySelector('.rc07-pvp');
if(!pvp)return;
pvp.innerHTML=`
<strong>SERVER PRUEBA PVP</strong>
<b>BETA POR TIEMPO LIMITADO</b>
<p>Equipamiento completo, municion ilimitada y recursos desde el primer ingreso.</p>
<p><strong>COMO INGRESAR</strong></p>
<small>
1. Crea tu cuenta GOLD GAMING.<br>
2. Ingresa al servidor PVP desde el menu principal.<br>
3. Abre Configuracion.<br>
4. Activa Texturas RETRO.
</small>`;
})();

