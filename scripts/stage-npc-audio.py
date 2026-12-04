#!/usr/bin/env python3
"""Stage six publicly available CC0 preview recordings. No login bypass."""
import html, pathlib, re, sys, urllib.request
from urllib.parse import urlparse
dest=pathlib.Path(sys.argv[1]);dest.mkdir(parents=True,exist_ok=True)
sources={'light':('tiagusilva37',737667),'medium':('xkeril',701996),'space':('klcisa',325356),'mortar':('magnuswaker',522094),'cannon':('doudar41',728519),'titan':('TommasoMotteran',880742)}
def fetch(url,limit):
    req=urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 GOLD Gaming audio asset installer','Accept':'*/*'})
    with urllib.request.urlopen(req,timeout=25) as r:
        data=r.read(limit+1)
        if len(data)>limit:raise ValueError('Archivo demasiado grande')
        return data
for name,(author,id) in sources.items():
    page=f'https://freesound.org/people/{author}/sounds/{id}/'
    body=html.unescape(fetch(page,5000000).decode('utf-8','replace')).replace('\\/','/')
    urls=re.findall(r'https?://(?:cdn|www)\.freesound\.org/previews/\d+/'+str(id)+r'_\d+-hq\.mp3',body)
    if not urls:raise SystemExit(f'No se encontró muestra pública HQ: {page}. No instalar; obtener original desde Freesound.')
    url=urls[0]
    data=fetch(url,4000000)
    if len(data)<1000 or not (data.startswith(b'ID3') or (data[0]==255 and data[1]&224==224)):raise SystemExit('Respuesta no es MP3: '+name)
    (dest/(name+'.mp3')).write_bytes(data)
    print(name, id, len(data),'bytes',flush=True)
(dest/'SOURCES.txt').write_text('Public preview sources: five CC0; titan CC BY 4.0 (TommasoMotteran, Sci-Fi Heavy Cannon Blast; trimmed, pitch and volume adapted; https://creativecommons.org/licenses/by/4.0/)\n'+'\n'.join(f'{name}: https://freesound.org/people/{author}/sounds/{id}/' for name,(author,id) in sources.items())+'\n')
