#!/usr/bin/env python3
import pathlib,subprocess,sys
source=pathlib.Path(sys.argv[1]);target=pathlib.Path(sys.argv[2]);s=source.read_text()
marker="function shipFxDraw168(c,p,r,t,code,level,alpha=1,heading=0,phase=null){"
anchor=" c.save();try{c.translate(p.x,p.y);c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';"
insert=" const retro=window.ggVisualTheme?.current()==='classic'&&window.ggLocalPack;\n if(retro?.has('impact:ability:'+code)&&retro.drawExact){\n  c.save();try{c.translate(p.x,p.y);c.globalAlpha*=Math.min(1,alpha);const opts={width:R*2,height:R*2,time:t};if(retro.drawExact(c,'impact:ability:'+code,opts))return;}finally{c.restore();}\n }\n"
start=s.index(marker);pos=s.index(anchor,start)
if pos-start>600:raise SystemExit('Punto de integración incompatible')
if insert not in s:s=s[:pos]+insert+s[pos:]
target.write_text(s)
subprocess.run(['node','--check',str(target)],check=True)
print('RC80 habilidades: sintaxis OK')
