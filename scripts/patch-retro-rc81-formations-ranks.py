#!/usr/bin/env python3
import pathlib,sys,re,subprocess
src=pathlib.Path(sys.argv[1]);dest=pathlib.Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
def rep(s,a,b):
 if b in s:return s
 if s.count(a)!=1:raise SystemExit('Ancla incompatible: '+a[:100])
 return s.replace(a,b,1)
p=(src/'local-pack-v274.js').read_text()
if 'drawRC81:draw,' not in p:p=rep(p,'root.ggLocalPack={','root.ggLocalPack={drawRC81:draw,')
r=(src/'rank-visual-v164.js').read_text()
r=rep(r,'function drawBadge(ctx,image,rank,x,y,time){',"""function drawBadge(ctx,image,rank,x,y,time){
  const local=root.ggLocalPack,key='ui:rank:'+Number(rank);
  if(local?.has(key)&&local.drawRC81){ctx.save();try{ctx.translate(x+9,y+9);if(local.drawRC81(ctx,key,{width:18,height:18}))return;}finally{ctx.restore();}}""")
r=rep(r,"if(img)c.getContext('2d').drawImage(img,0,0);return c;","if(img)c.getContext('2d').drawImage(img,0,0);const local=root.ggLocalPack,key='ui:rank:'+Number(rank);if(local?.has(key))local.paintArt(c.getContext('2d'),key,c.width,c.height);return c;")
g=(src/'gold-v13.js').read_text()
g=rep(g,'function formationArt195(f){',"function retroFormation81(canvas,id){\n const pack=window.ggLocalPack,key='ui:formation:'+id,icon='shop:formations:'+id;\n if(!pack?.has(key)||!pack.drawRC81){if(pack?.has(icon))pack.paintArt(canvas.getContext('2d'),icon,canvas.width,canvas.height);return;}\n const buffer=el('canvas');buffer.width=canvas.width;buffer.height=canvas.height;\n const b=buffer.getContext('2d'),c=canvas.getContext('2d');if(!b||!c)return;\n let last=-1000,first=true;const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;\n function frame(t){\n  if(!canvas.isConnected||!pack.has(key))return;\n  if(t-last>=83){last=t;const scale=Math.min(buffer.width/128,buffer.height/104);b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,buffer.width,buffer.height);b.translate(buffer.width/2,buffer.height/2);\n   if(pack.drawRC81(b,key,{width:128*scale,height:104*scale,time:reduced?0:t})){c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(buffer,0,0);c.restore();first=false;}\n  }\n  if(!reduced||first)requestAnimationFrame(frame);\n }\n requestAnimationFrame(frame);\n}\nfunction formationArt195(f){")
g=rep(g,"g.draw(c,g.droneKind('iris',6),g.droneColor());c.restore();}return canvas;","g.draw(c,g.droneKind('iris',6),g.droneColor());c.restore();}const key='shop:formations:'+f.id,local=window.ggLocalPack;if(local?.has(key))local.paintArt(c,key,canvas.width,canvas.height);return canvas;")
g=rep(g,"tile.append(preview,el('h3',f.name+(selected?' · ACTIVA':''))","retroFormation81(preview,f.id);tile.append(preview,el('h3',f.name+(selected?' · ACTIVA':''))")
h=(src/'index.html').read_text()
for name in ['local-pack-v274.js','rank-visual-v164.js','gold-v13.js']:
 pattern=r'('+re.escape(name)+r'\?[^"\']+)'
 h,n=re.subn(pattern,lambda m:m.group(1) if 'retro81=1' in m.group(1) else m.group(1)+'&amp;retro81=1',h,count=1)
 if n!=1:raise SystemExit('No se encontro script '+name)
for name,data in [('local-pack-v274.js',p),('rank-visual-v164.js',r),('gold-v13.js',g),('index.html',h)]:
 out=dest/name;out.write_text(data)
 if name.endswith('.js'):subprocess.run(['node','--check',str(out)],check=True)
 print('OK',name)
