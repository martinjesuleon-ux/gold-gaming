#!/usr/bin/env python3
"""Merge reviewed formation icons into a local GGMOD without touching the original."""
import argparse,base64,io,json,pathlib,zipfile
from PIL import Image
p=argparse.ArgumentParser()
p.add_argument("base",type=pathlib.Path)
p.add_argument("images",type=pathlib.Path)
p.add_argument("output",type=pathlib.Path)
p.add_argument("--authorized",action="store_true",required=True)
a=p.parse_args()
codes={"ring":"rg","drill":"dr","veteran":"vt","dome":"dm","wheel":"wl","wave":"wv"}
data=json.loads(a.base.read_text(encoding="utf-8"))
assert data["version"]==1
old={e["key"]:e for e in data["assets"]}
assert len(old)==len(data["assets"])
for name,code in codes.items():
 key="shop:formations:"+name
 f=a.images/("f-3d-"+code+"_100x100.png")
 with Image.open(f) as im:
  if im.format!="PNG" or im.size!=(100,100):raise ValueError("Invalid icon: "+str(f))
  buf=io.BytesIO();im.convert("RGBA").save(buf,format="WEBP",lossless=True)
 if key in old:raise ValueError("Existing asset: "+key)
 old[key]={"key":key,"mode":"static","frames":1,"columns":1,"heading":0,"width":100,"height":100,"fps":12,"source":"User-authorized official formation icon "+f.name,"data":"data:image/webp;base64,"+base64.b64encode(buf.getvalue()).decode("ascii")}
data["assets"]=list(old.values())
assert len(old)<=500
assert sum(len(e["data"]) for e in data["assets"])+len(data.get("atlas",""))<=64*1024*1024
with a.output.open("x",encoding="utf-8") as f:json.dump(data,f,ensure_ascii=False,separators=(",",":"))
print("OK",len(old),"assets")
