#!/usr/bin/env python3
import pathlib,sys,subprocess,json,copy
root=pathlib.Path('/opt/goldgaming')
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
for mode in ('game','classic'):
    src=root/mode/'public'
    target=out/mode;target.mkdir(exist_ok=True)
    s=(src/'shop-visual-v163.js').read_text()
    if 'function drawRetroPlayer(' not in (src/'graphics-v161.js').read_text():raise SystemExit(mode+': primero instala RETRO_HIBRIDO')
    if 'function art(category,p,textureFallback=false,forceGold=false)' not in s:
        for a,b in [["function art(category,p,textureFallback=false){","function art(category,p,textureFallback=false,forceGold=false){\n if(!forceGold&&window.ggVisualTheme?.current()==='classic'&&['ships','designs'].includes(category)){\n  const ship=String(category==='ships'?p.id:p.ship||'').toLowerCase(),skin=category==='designs'?String(p.id):'',key='sprite:classic-ship-'+ship+(skin&&skin!=='base'?':'+skin:'');\n  const local=window.ggLocalPack,atlas=window.ggLocalGoliath;\n  if(local?.has(key)&&local.paintArt){\n   const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Ilustración de '+(p.name||p.id));\n   const c=canvas.getContext('2d');if(!c)return art(category,p,textureFallback,true);\n   c.fillStyle='#101a24';c.fillRect(0,0,288,192);\n   local.paintArt(c,key,288,192);return canvas;\n  }\n  if(!skin&&ship==='goliath'&&atlas?.loaded()){\n   const canvas=document.createElement('canvas');canvas.width=288;canvas.height=192;canvas.className='gg-item-art';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Ilustración de '+(p.name||p.id));const c=canvas.getContext('2d');if(c){c.fillStyle='#101a24';c.fillRect(0,0,288,192);c.translate(144,96);if(atlas.draw(c,0,false,216))return canvas;}\n  }\n  return art(category,p,textureFallback,true);\n }"],["if(!textureFallback&&(window.ggVisualTheme?.current()!=='classic'||(category==='designs'","if(!textureFallback&&(forceGold||window.ggVisualTheme?.current()!=='classic'||(category==='designs'"],["g?.playerStyle(category==='ships'?p.id:p.ship,category==='designs'?p.id:null,true)","g?.playerStyle(category==='ships'?p.id:p.ship,category==='designs'?p.id:null,true,forceGold)"],["img.replaceWith(art(category,p,true));};const vengeanceFilter","img.replaceWith(art(category,p,true,forceGold));};const vengeanceFilter"],["if(!(category==='shields'||category==='lasers'&&p.id==='LF-4')","if(!forceGold&&!(category==='shields'||category==='lasers'&&p.id==='LF-4')"],["&&window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.goliathPortrait","&&!forceGold&&window.ggVisualTheme?.current()==='classic'&&window.ggClassicArt?.goliathPortrait"],["if(['ships','designs'].includes(category)&&window.ggVisualTheme?.current()!=='classic')","if(['ships','designs'].includes(category)&&(forceGold||window.ggVisualTheme?.current()!=='classic'))"],["g.playerStyle(category==='ships'?id:p.ship,category==='designs'?id:null,true)","g.playerStyle(category==='ships'?id:p.ship,category==='designs'?id:null,true,forceGold)"],["&&window.ggVisualTheme?.current()!=='classic'&&g.goliathPortrait188","&&(forceGold||window.ggVisualTheme?.current()!=='classic')&&g.goliathPortrait188"],["&&window.ggVisualTheme?.current()!=='classic'&&g.nostromoPortrait183","&&(forceGold||window.ggVisualTheme?.current()!=='classic')&&g.nostromoPortrait183"],["g.draw(c,model.kind,model.color,0,category==='drones'&&p.design==='Spartan'?'sprite:'+model.kind+':Spartan':undefined);","g.draw(c,model.kind,model.color,0,category==='drones'&&p.design==='Spartan'?'sprite:'+model.kind+':Spartan':undefined,forceGold);"]]:
            if s.count(a)!=1:raise SystemExit(mode+': ancla incompatible '+a[:100])
            s=s.replace(a,b,1)
    file=target/'shop-visual-v163.js';file.write_text(s)
    subprocess.run(['node','--check',str(file)],check=True)
    print('OK tienda y hangar',mode)
gold=json.loads((root/'game/data/catalog-v13.json').read_text())
pvp=json.loads((root/'classic/data/catalog-v13.json').read_text())
before=copy.deepcopy(pvp)
for category in ('ships','designs'):
    def key(x):return (x.get('ship',''),x['id'])
    g={key(x):x for x in gold[category]};p={key(x):x for x in pvp[category]}
    if len(g)!=len(gold[category]) or len(p)!=len(pvp[category]):raise SystemExit('Catalogo duplicado: '+category)
    for k,source in g.items():
        if k not in p:
            pvp[category].append(copy.deepcopy(source));continue
        dest=p[k]
        for field in ('price','currency','retired','acquisition'):
            if field in source:dest[field]=source[field]
            else:dest.pop(field,None)
    for k,dest in p.items():
        if k not in g:
            dest.update(retired=True,price=None,currency=None,acquisition='admin')
    final={key(x):x for x in pvp[category]}
    for k,v in g.items():
        for field in ('price','currency','retired','acquisition'):
            assert final[k].get(field)==v.get(field)
    for k,v in final.items():
        if k not in g:assert v['retired'] and v['price'] is None
    print('OK catalogo',category,'GOLD',len(g),'PVP',len(final),'retirados',sum(x.get('retired') is True for x in final.values()))
for k in before:
    if k not in ('ships','designs'):assert before[k]==pvp[k]
(out/'classic'/'catalog-v13.json').write_text(json.dumps(pvp,ensure_ascii=False,indent=2)+'\n')
print('CAMBIOS_CATALOGO',int(before!=pvp))
