#!/usr/bin/env python3
"""Merge reviewed, authorized PNG sequences into an existing GG MOD. No SWF execution."""
import argparse,base64,io,json,math,pathlib,re,sys
from PIL import Image
def natural(p):return [int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)',p.name)]
def merge(base,manifest,output):
    pack=json.loads(base.read_text()); rows=json.loads(manifest.read_text())
    if pack.get('version')!=1 or not isinstance(pack.get('assets'),list):raise ValueError('MOD base incompatible')
    if not isinstance(rows,list) or not rows:raise ValueError('Manifest vacío')
    assets={a['key']:a for a in pack['assets']}
    if len(assets)!=len(pack['assets']):raise ValueError('Claves duplicadas')
    seen=set()
    for row in rows:
        k=row['key'];mode=row['mode']
        if not re.fullmatch(r'(npc|impact|projectile):[A-Za-z0-9:_-]{1,110}',k) or k in seen:raise ValueError('Clave inválida '+k)
        seen.add(k)
        if row.get('reviewed') is not True or not str(row.get('permission','')).strip():raise ValueError('Falta revisión gráfica o autorización '+k)
        if mode not in ('static','directional','animated'):raise ValueError('Modo inválido')
        root=(manifest.parent/row['folder']).resolve()
        fs=sorted(root.glob('*.png'),key=natural)
        if not fs or len(fs)>120 or (mode=='static' and len(fs)!=1) or (mode=='directional' and len(fs)<8):raise ValueError('Número de fotogramas inválido '+k)
        frames=[]
        for f in fs:
            with Image.open(f) as im:
                if im.width*im.height>4096*4096:raise ValueError('Fotograma demasiado grande')
                frames.append(im.convert('RGBA'))
        if len({im.size for im in frames})!=1:raise ValueError('Fotogramas deben compartir lienzo: '+k)
        if not any(im.getchannel('A').getbbox() for im in frames):raise ValueError('Animación vacía '+k)
        w,h=frames[0].size
        if mode=='directional':
            offset=int(row['first_right_frame'])
            if not 0<=offset<len(frames):raise ValueError('Índice dirección inválido')
            step=-1 if row.get('reverse') else 1
            frames=[frames[(offset+i*step)%len(frames)] for i in range(len(frames))]
        maxcell=512 if mode=='directional' else 384
        cols=min(len(frames),8);nr=math.ceil(len(frames)/cols)
        scale=min(1,maxcell/max(w,h),8192/(w*cols),8192/(h*nr),math.sqrt(16000000/(w*h*cols*nr)))
        cw,ch=max(1,int(w*scale)),max(1,int(h*scale))
        sheet=Image.new('RGBA',(cw*cols,ch*nr))
        for i,im in enumerate(frames):
            if im.size!=(cw,ch):im=im.resize((cw,ch),Image.Resampling.LANCZOS)
            sheet.paste(im,((i%cols)*cw,(i//cols)*ch))
        buf=io.BytesIO();sheet.save(buf,'WEBP',lossless=True,method=4)
        url='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
        if len(url)>12*1024*1024:raise ValueError('Textura excede límite '+k)
        width=float(row['width']);height=width*ch/cw;fps=int(row.get('fps',24))
        if not 1<=width<=2048 or not 1<=height<=2048 or not 1<=fps<=60:raise ValueError('Dimensiones o FPS inválidos')
        assets[k]={'key':k,'source':str(row['source']),'mode':mode,'frames':len(frames),'columns':cols,'heading':0,'width':width,'height':height,'fps':fps,'data':url}
        print(k,len(frames),cw,ch)
    pack['assets']=list(assets.values())
    if len(assets)>500:raise ValueError('Demasiados recursos')
    blob=json.dumps(pack,ensure_ascii=False,separators=(',',':')).encode()
    if len(blob)>64*1024*1024:raise ValueError('MOD excede 64 MiB')
    if output.resolve()==base.resolve():raise ValueError('No sobrescribir MOD original')
    output.write_bytes(blob);print('MOD creado',output,len(assets),len(blob))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('base',type=pathlib.Path);p.add_argument('manifest',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args();merge(a.base,a.manifest,a.output)
