"""Use single cover images between an explicit title and its unique catalogue code.
Skip ambiguous layouts and retain any supplied retailer cover."""
import json,re,collections
from pathlib import Path
import fitz
from PIL import Image
root=Path(__file__).resolve().parent.parent
books=json.loads((root/'sources/catalogue.json').read_text())
doc=fitz.open(root/'public/catalogue-2018.pdf')
lookup=collections.defaultdict(list)
for i,b in enumerate(books):
 if b.get('code'):lookup[b['code']].append(i)
matches=collections.defaultdict(list)
for page in doc:
 lines=[]
 for block in page.get_text('dict',flags=fitz.TEXTFLAGS_TEXT)['blocks']:
  if block['type']!=0:continue
  for line in block['lines']:
   s=''.join(x['text'] for x in line['spans'])
   r=fitz.Rect(line['bbox'])
   if r.width<1:continue
   col=min(range(4),key=lambda i:abs(r.x1-(137+131*i)))
   code=re.search(r'(?<!\d)(0\d{4})(?!\d)\s*$',s.strip())
   lines.append((r,col,s,code[1] if code else None))
 for r,col,s,code in lines:
  if not code or len(lookup[code])!=1:continue
  i=lookup[code][0]
  if i<9 or not any(a['page']==page.number+1 for a in books[i].get('archive',[])):continue
  if not re.search(r'❖|¤',s):continue
  prev=[(rr,ss,cc) for rr,c,ss,cc in lines if c==col and rr.y0<r.y0-1 and ('■' in ss or cc)]
  if not prev:continue
  title,ts,pc=max(prev,key=lambda v:v[0].y0)
  if '■' not in ts or r.y0-title.y0>420:continue
  candidates=[]
  for im in page.get_image_info(xrefs=True):
   b=fitz.Rect(im['bbox']);ratio=b.width/max(1,b.height)
   if not im['xref'] or b.height<52 or b.width<38 or not .48<=ratio<=1.30:continue
   if not 49+131*col<= (b.x0+b.x1)/2 <= 137+131*col:continue
   if b.y0>=title.y1-4 and b.y1<=r.y0+3:
    candidates.append(b)
  if len(candidates)==1:
   matches[i].append((page.number,candidates[0]))
target=root/'public'/'archive-covers';target.mkdir(exist_ok=True)
manifest={}
for i,v in matches.items():
 if len(v)!=1:continue
 n,r=v[0]
 # Render the original bounded image at 2x for clean catalogue thumbnail.
 pix=doc[n].get_pixmap(matrix=fitz.Matrix(2,2),clip=r,alpha=False)
 Image.frombytes('RGB',[pix.width,pix.height],pix.samples).save(target/f'{i}.webp','WEBP',quality=86)
 manifest[str(i)]={'image':f'archive-covers/{i}.webp','page':n+1,'code':books[i]['code']}
(root/'sources'/'archive-covers.json').write_text(json.dumps(manifest,indent=2))
print(len(manifest),'unambiguous matches', 'size',sum(x.stat().st_size for x in target.iterdir()))
for i in [13,632,656,1344,1412,9,10,11,12,15,20]:print(i,books[i]['title'],manifest.get(str(i)))
