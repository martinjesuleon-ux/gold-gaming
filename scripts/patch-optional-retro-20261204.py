#!/usr/bin/env python3
import pathlib,sys,subprocess
src=pathlib.Path(sys.argv[1]); dest=pathlib.Path(sys.argv[2]); dest.mkdir(parents=True,exist_ok=True)
def patch(name, changes):
    s=(src/name).read_text()
    for a,b in changes:
        if b in s: continue
        if s.count(a)!=1: raise SystemExit(name+': punto de integracion no encontrado: '+a[:100])
        s=s.replace(a,b,1)
    (dest/name).write_text(s)
    if name.endswith('.js'):subprocess.run(['node','--check',str(dest/name)],check=True)
    print('OK',name)
patch('gold-hud.js',[
 ("themeLabel.textContent='Tema visual';const theme=", "themeLabel.textContent='Servidor de juego';const theme="),
 ("theme.setAttribute('aria-label','Tema visual');","theme.setAttribute('aria-label','Servidor de juego');"),
 ("['gold','GOLD GAMING · Original'],['classic','Server Prueba PvP']","['gold','GOLD GAMING'],['classic','Server Prueba PVP']"),
 ("['General','Audio','Atajos']","['General','Texturas','Audio','Atajos']"),
 ("const sound=settingsSections.get('Audio').panel;", """const textures=settingsSections.get('Texturas').panel;
 const visualLabel=document.createElement('label');visualLabel.textContent='Estilo visual (sin cambiar de servidor)';
 const visualSelect=document.createElement('select');visualSelect.setAttribute('aria-label','Tema visual');
 for(const [value,label] of [['gold','GOLD GAMING · Actual'],['classic','RETRO CLASSIC · MOD opcional']]){const op=document.createElement('option');op.value=value;op.textContent=label;visualSelect.append(op);}
 visualSelect.value=window.ggVisualTheme.current();visualSelect.onchange=()=>window.ggVisualTheme.set(visualSelect.value);visualLabel.append(visualSelect);
 const textureHint=document.createElement('p');textureHint.textContent='Cada jugador puede elegir sus propios gráficos. El servidor, la cuenta y las estadísticas no cambian. Importa solamente archivos que tengas autorización para usar. El MOD queda guardado en este navegador.';
 textures.append(visualLabel,textureHint);
 if(window.ggLocalPack)textures.append(window.ggLocalPack.controls(document));
 else {const warning=document.createElement('p');warning.textContent='Importador no disponible en esta versión.';textures.append(warning);}
 const sound=settingsSections.get('Audio').panel;""")
])
patch('game.js',[
 ("if((titan||miniTitan)&&drawTitanTexture()){}else if(npc&&graphics.drawNpc220?.(ctx,o.name,o.type)){}", """if(window.ggVisualTheme?.current()==='classic'&&window.ggClassicPack&&(()=>{const key=npc?'npc:'+String(o.name||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').replace(/^ubber-/,'uber-'):'sprite:classic-ship-'+String(o.ship||'');const design=!npc&&o.design&&o.design!=='base'?key+':'+o.design:null;const opts={angle:v.a,rotated:true,time:performance.now()};return (design&&window.ggClassicPack.draw(ctx,design,opts))||window.ggClassicPack.draw(ctx,key,opts);})()){}else if((titan||miniTitan)&&drawTitanTexture()){}else if(npc&&graphics.drawNpc220?.(ctx,o.name,o.type)){}""")
])
patch('texture-audit.html',[
 ('<button id="stored">Leer MOD guardado en el navegador</button>','<button id="new-pack" type="button">Crear MOD vacío</button><button id="stored">Leer MOD guardado en el navegador</button>')
])
patch('texture-audit-ui-v127.js',[
 ("||!data.assets.length)throw Error('Selecciona el MOD completo, no un complemento.');"," )throw Error('Selecciona el MOD completo, no un complemento.');"),
 (" $('stored').onclick=async()=>"," $('new-pack').onclick=()=>{if(edits.size&&!confirm('Descartar cambios pendientes y crear MOD nuevo?'))return;setPack({version:1,assets:[]});};\n $('stored').onclick=async()=>")
])
patch('texture-audit-v127.js',[
 ("||!pack.assets.length)throw Error('Primero carga tu MOD completo.');",")throw Error('Primero carga o crea tu MOD completo.');")
])
