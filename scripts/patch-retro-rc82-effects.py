#!/usr/bin/env python3
"""Visual-only RC82 effects. Stage files, validate anchors and JS before installation."""
import pathlib,sys,re,subprocess
src=pathlib.Path(sys.argv[1]);dst=pathlib.Path(sys.argv[2]);dst.mkdir(parents=True,exist_ok=True)
def replace(s,a,b):
 if b in s:return s
 if s.count(a)!=1:raise SystemExit('Ancla incompatible: '+a[:120])
 return s.replace(a,b,1)
p=(src/'local-pack-v274.js').read_text()
if 'drawRC82:draw,' not in p:p=replace(p,'root.ggLocalPack={','root.ggLocalPack={drawRC82:draw,')
g=(src/'game.js').read_text()
def rep(a,b):
 global g
 g=replace(g,a,b)
helper="""function drawRetroEffect82(c,key,x,y,size,time,angle=0,opacity=1){
 const pack=window.ggLocalPack;if(!pack?.has(key)||!pack.drawRC82)return false;
 c.save();try{c.translate(x,y);c.rotate(angle);c.globalCompositeOperation='lighter';c.globalAlpha*=opacity;return pack.drawRC82(c,key,{width:size,height:size,time});}finally{c.restore();}
}
function retroFrame82(f,count,fps){return (Math.max(0,Math.min(count-1,Math.floor(f*count)))+.01)*1000/fps;}
"""
rep("function specialBlast143(e,q,f,t){",helper+"function specialBlast143(e,q,f,t){")
# EMP and Spartan: retain existing effects if the RC82 asset is unavailable.
if "window.ggLocalPack?.has('impact:EMP-01:rc82')" not in g:
 rep(" premiumBlast144(ctx,e,q,f,t,level,classic,targets);"," if(e.code==='EMP-01'&&drawRetroEffect82(ctx,'impact:EMP-01:rc82',q.x,q.y,Math.max(12,2*e.radius),retroFrame82(f,28,25)))return;\n premiumBlast144(ctx,e,q,f,t,level,classic,targets);")
if "if(drone?.design==='Spartan'&&window.ggLocalPack?.has(appearance.assetKey)" not in g:
 a="if(!graphics.drawVant204?.(ctx,appearance.kind,color)"
 rep(a,"if(drone?.design==='Spartan'&&window.ggLocalPack?.has(appearance.assetKey)&&window.ggLocalPack.drawRC82?.(ctx,appearance.assetKey,{width:32,height:32})){}else "+a)
# Persistent aura: no changes to drain beams, stats or gameplay.
a="for(const code of activeTech){if(mode===2&&volume156.draw"
rep(a,"for(const code of activeTech){if(code==='energy-leech'&&drawRetroEffect82(ctx,'impact:energy-leech:rc82',p.x,p.y,Math.max(72,layout.ring*3.2),stamp,0,.82))continue;if(mode===2&&volume156.draw")
# One-shot reserve: normalized over existing event lifetime.
a="const color=e.code==='backup-shields'?'#65dcff'"
rep(a,"if(e.code==='backup-shields'&&drawRetroEffect82(ctx,'impact:backup-shields:rc82',p.x,p.y,218,retroFrame82(f,40,20)))continue;\n  "+a)
# Shield skill impact: keep the GOLD mirror silhouette for tier 2, add local light.
a="  const radius=mirror?76+f*38:41+f*13;"
rep(a,a+"\n  const retroHit=drawRetroEffect82(ctx,'impact:shield-skill:rc82',at.x,at.y,radius*2.4,retroFrame82(f,14,20),Math.sin(hit.born*.023)*Math.PI,mirror?.55:1);if(retroHit&&!mirror)continue;")
# Kronos only, preserving all other portal visuals and the countdown.
a="window.ggGraphics161.portal(ctx,color,t,portal.kind==='arrival'?undefined:portal.kind);"
rep(a,"if(!(portal.gate==='kronos'&&drawRetroEffect82(ctx,'portal:kronos:rc82',0,0,132,t)))"+a)
a="if(fx)drawPortalTransit239(q,scale,fx,t);"
rep(a,"if(fx){if(portal.gate==='kronos')drawRetroEffect82(ctx,'impact:kronos-jump:rc82',q.x,q.y,138*scale,retroFrame82(Math.max(0,Math.min(1,(t-fx.start)/fx.duration)),30,15));drawPortalTransit239(q,scale,fx,t);}")
# Decloak only after the server changes visible state; do not expose hidden players.
a="const pilotShieldImpacts=[];"
rep(a,a+"\nconst retroDecloak82=[];")
a="for(const p of next.players||[]){if(!visibleShip168(p,p.id===meId,now))continue;"
rep(a,a+"\n  if(old.get(p.id)?.cloaked&&!p.cloaked){if(retroDecloak82.length>=32)retroDecloak82.shift();retroDecloak82.push({id:p.id,born:t});}")
a="function drawPilotShieldImpacts(t){"
rep(a,a+"\n pruneEffects(retroDecloak82,t,1000);for(const e of retroDecloak82){const v=entities.get('p'+e.id),f=(t-e.born)/1000;if(!v||v.data.deadUntil||v.data.cloaked||f<0||f>=1)continue;const q=screen(v.x,v.y);if(intersectsViewport(q,100))drawRetroEffect82(ctx,'impact:decloak:rc82',q.x,q.y,140,retroFrame82(f,20,20));}")
a="mineEffects=[];techEffects153=[];leechTrails154.clear();"
reset="mineEffects=[];techEffects153=[];retroDecloak82.length=0;leechTrails154.clear();"
if a in g:
 if g.count(a)!=2:raise SystemExit('Anclas de reinicio incompatibles')
 g=g.replace(a,reset)
elif g.count(reset)!=2:raise SystemExit('Anclas de reinicio ausentes')
h=(src/'index.html').read_text()
for name in ['local-pack-v274.js','game.js']:
 pattern=r'((?:\./)?'+re.escape(name)+r')(\?[^"\']*)?(?=["\'])'
 def bump(m):
  q=m.group(2) or ''
  return m.group(0) if 'rc82tech=1' in q else m.group(1)+(q+'&amp;' if q else '?')+'rc82tech=1'
 h,n=re.subn(pattern,bump,h,count=1)
 if n!=1:raise SystemExit('Script ausente: '+name)
for name,data in [('local-pack-v274.js',p),('game.js',g),('index.html',h)]:
 out=dst/name;out.write_text(data)
 if name.endswith('.js'):subprocess.run(['node','--check',str(out)],check=True)
 print('OK',name)
