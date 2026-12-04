#!/usr/bin/env python3
import pathlib,sys,subprocess,re
src=pathlib.Path(sys.argv[1]);dst=pathlib.Path(sys.argv[2]);dst.mkdir(parents=True,exist_ok=True)
p=(src/'local-pack-v274.js').read_text()
if 'drawRC82:draw,' not in p:
 if p.count('root.ggLocalPack={')!=1:raise SystemExit('MOD incompatible')
 p=p.replace('root.ggLocalPack={','root.ggLocalPack={drawRC82:draw,',1)
g=(src/'game.js').read_text()
def inject(anchor,addition):
 global g
 if addition in g:return
 if g.count(anchor)!=1:raise SystemExit('Ancla incompatible: '+anchor[:80])
 g=g.replace(anchor,addition+anchor,1)
inject(" premiumBlast144(ctx,e,q,f,t,level,classic,targets);", """ if(classic&&e.code==='EMP-01'&&window.ggLocalPack?.has('impact:EMP-01:rc82')&&window.ggLocalPack.drawRC82){
  ctx.save();try{ctx.translate(q.x,q.y);const d=Math.max(12,2*e.radius);if(window.ggLocalPack.drawRC82(ctx,'impact:EMP-01:rc82',{width:d,height:d,time:(Math.min(27,Math.floor(f*28))+.01)*40}))return;}finally{ctx.restore();}
 }
""")
# Prioritize the exact Spartan sprite over the legacy atlas, only in RETRO.
anchor="if(!graphics.drawVant204?.(ctx,appearance.kind,color)"
addition="if(drone?.design==='Spartan'&&window.ggLocalPack?.has(appearance.assetKey)&&window.ggLocalPack.drawRC82?.(ctx,appearance.assetKey,{width:32,height:32})){}else "
inject(anchor,addition)
h=(src/'index.html').read_text()
for name in ['local-pack-v274.js','game.js']:
 h,n=re.subn(r'('+re.escape(name)+r'\?[^"\']+)',lambda m:m.group(1) if 'rc82fx=1' in m.group(1) else m.group(1)+'&amp;rc82fx=1',h,count=1)
 if not n and name not in h:raise SystemExit('Script ausente: '+name)
for name,data in [('local-pack-v274.js',p),('game.js',g),('index.html',h)]:
 out=dst/name;out.write_text(data)
 if name.endswith('.js'):subprocess.run(['node','--check',str(out)],check=True)
 print('OK',name)
