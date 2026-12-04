#!/usr/bin/env python3
import pathlib,sys,subprocess
src=pathlib.Path(sys.argv[1]);dest=pathlib.Path(sys.argv[2]);dest.mkdir(parents=True,exist_ok=True)
def replace(s,a,b):
 if b in s:return s
 if s.count(a)!=1:raise SystemExit('Integracion no compatible: '+a[:90])
 return s.replace(a,b,1)
p=(src/'local-pack-v274.js').read_text()
if 'drawExact:draw,' not in p:raise SystemExit('Instalar primero RETRO_HIBRIDO')
p=replace(p,'drawExact:draw,','drawProgress(c,key,progress,o={}){const e=entries.get(key);if(!e)return false;const f=Math.max(0,Math.min(1,Number(progress)||0));return draw(c,key,{...o,time:(Math.floor(f*(e.frames-1))+.01)*1000/e.fps});},drawExact:draw,')
g=(src/'game.js').read_text()
marker="function shipFxDraw168(c,p,r,t,code,level,alpha=1,heading=0,phase=null){"
anchor=" c.save();try{c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';"
start=g.index(marker);pos=g.index(anchor,start)
if pos-start>1600:raise SystemExit('Ancla habilidades incompatible')
insert=" const retro80=window.ggVisualTheme?.current()==='classic'&&window.ggLocalPack;\n if(retro80?.has('impact:ability:'+code)&&retro80.drawExact){\n  c.save();try{c.translate(p.x,p.y);c.globalAlpha*=Math.min(1,alpha);const opts={width:R*2,height:R*2,time:t};const key='impact:ability:'+code;const rendered=Number.isFinite(phase)?retro80.drawProgress(c,key,phase,opts):retro80.drawExact(c,key,opts);if(rendered)return;}finally{c.restore();}\n }\n"
if insert not in g:g=g[:pos]+insert+g[pos:]
for a,b in [[" premiumBlast144(ctx,e,q,f,t,level,classic,targets);"," if(classic&&e.code==='SMB-01'&&window.ggLocalPack?.has('impact:SMB-01')){ctx.save();try{ctx.translate(q.x,q.y);const diameter=Math.max(12,2*e.radius);if(window.ggLocalPack.drawProgress(ctx,'impact:SMB-01',f,{width:diameter,height:diameter}))return;}finally{ctx.restore();}}\n premiumBlast144(ctx,e,q,f,t,level,classic,targets);"],[" premiumShield144(ctx,p,r,t,left,level,classic,hits);"," if(classic&&window.ggLocalPack?.has('impact:ISH-01')){ctx.save();try{ctx.translate(p.x,p.y);const diameter=Math.max(76,2*(r+15));if(window.ggLocalPack.drawProgress(ctx,'impact:ISH-01',Math.max(0,Math.min(1,(3000-left)/3000)),{width:diameter,height:diameter}))return;}finally{ctx.restore();}}\n premiumShield144(ctx,p,r,t,left,level,classic,hits);"]]:g=replace(g,a,b)
for name,source in [('local-pack-v274.js',p),('game.js',g)]:
 out=dest/name;out.write_text(source)
 subprocess.run(['node','--check',str(out)],check=True)
 print('OK',name)
