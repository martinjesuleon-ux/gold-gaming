#!/usr/bin/env python3
import pathlib,sys,re,subprocess
src=pathlib.Path(sys.argv[1]);dest=pathlib.Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
p=src/'quick-arsenal-v234.js';s=p.read_text()
a="   if(art){art.setAttribute('aria-hidden','true');"
b="   if(id.startsWith('formation:')&&art?.tagName==='CANVAS'){const local=root.ggLocalPack,key='shop:formations:'+code;if(local?.has(key))local.paintArt(art.getContext('2d'),key,art.width,art.height);}\n   if(art){art.setAttribute('aria-hidden','true');"
if b not in s:
 if s.count(a)!=1:raise SystemExit('Barra rapida incompatible: no se modifico el juego')
 s=s.replace(a,b,1)
h=(src/'index.html').read_text()
h,n=re.subn(r'(quick-arsenal-v234\.js\?[^"\']+)',lambda m:m.group(1) if 'retro81quick=1' in m.group(1) else m.group(1)+'&amp;retro81quick=1',h,count=1)
if n!=1:raise SystemExit('No se encontro la etiqueta del script')
out=dest/p.name;out.write_text(s);subprocess.run(['node','--check',str(out)],check=True)
(dest/'index.html').write_text(h)
print('OK iconos de formaciones RETRO y fallback GOLD')
