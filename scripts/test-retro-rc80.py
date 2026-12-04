import base64,hashlib,importlib.util,io,json,pathlib,sys,tempfile
from PIL import Image,ImageDraw
spec=importlib.util.spec_from_file_location('builder',pathlib.Path(__file__).with_name('build-retro-rc80.py'))
builder=importlib.util.module_from_spec(spec);spec.loader.exec_module(builder)
base=pathlib.Path(sys.argv[1])
with tempfile.TemporaryDirectory() as t:
 p=pathlib.Path(t);f=p/'frames';f.mkdir();b=json.loads(base.read_text());original=hashlib.sha256(base.read_bytes()).hexdigest()
 for i in range(8):
  im=Image.new('RGBA',(64,64));ImageDraw.Draw(im).rectangle((20,20,40,40),fill=(i*30,120,255,255));im.save(f/f'frame{i}.png')
 r={'key':'npc:test-rc80','mode':'directional','reviewed':True,'permission':'Synthetic test only','folder':'frames','first_right_frame':3,'reverse':True,'width':80,'source':'synthetic test','fps':24}
 m=p/'manifest.json';m.write_text(json.dumps([r]));out=p/'test.ggmod';builder.merge(base,m,out)
 o=json.loads(out.read_text());assert o['atlas']==b['atlas'];assert o['assets'][:-1]==b['assets'];assert len(o['assets'])==len(b['assets'])+1
 im=Image.open(io.BytesIO(base64.b64decode(o['assets'][-1]['data'].split(',')[1])));assert im.getpixel((30,30))[:3]==(90,120,255);assert im.getpixel((94,30))[:3]==(60,120,255);assert im.getpixel((0,0))[3]==0
 assert hashlib.sha256(base.read_bytes()).hexdigest()==original
 r['permission']='';m.write_text(json.dumps([r]))
 try:builder.merge(base,m,out);raise AssertionError('authorization must be required')
 except ValueError:pass
 print('PASS preservation, frame orientation, alpha, no overwrite, missing authorization rejection')
