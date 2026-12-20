"""Run with Python 3 and PyMuPDF after replacing the publisher CSV exports."""
import csv
import json
import re
from pathlib import Path
import fitz

root = Path(__file__).resolve().parent
data = root / "sources"
dist = root / "public"
def read(name, marker, fields):
    with (data / name).open(encoding="utf-8-sig", newline="") as source:
        rows = csv.reader(source)
        next(row for row in rows if row and row[0].strip() == marker)
        for row in rows:
            if not row or not row[0].strip():
                continue
            assert len(row) == len(fields), (name, rows.line_num)
            yield dict(zip(fields, [v.strip() for v in row]))

general = list(read("general.csv","كود","code title author topic generalPrice".split()))
children = list(read("children.csv","item","code isbn title series author level subject age juniorPrice pages year summary".split()))
records = {}
for row in general + children:
    code = row["code"]
    key = code
    if key in records and records[key]["title"] != row["title"]:
        key = code + "-junior"
    entry = records.setdefault(key,{})
    if entry and ("juniorPrice" in entry or "generalPrice" in row):
        raise ValueError(f"Duplicate row {code}")
    if entry and entry["author"] != row["author"]:
        entry["generalAuthor"] = entry["author"]
    entry.update(row)
    entry["price"] = float(entry.get("generalPrice",entry.get("juniorPrice")))
    entry["topic"] = entry.get("topic") or entry.get("subject","")

# Keep old URL and cart indexes stable even if the sheet order changes.
registry = data / "ids.json"
ids = json.loads(registry.read_text()) if registry.exists() else [
    "06604","00211","01404","01112","01132","06864","01312","00990","voltaire"]
records["voltaire"] = dict(code="",title="القدر",author="فولتير",topic="روايات و قصص",price=12.75,demo=True)
for key in records:
    if key not in ids:
        ids.append(key)
missing = set(ids)-records.keys()
if missing:
    raise ValueError(f"Review removed codes before republishing: {missing}")
registry.write_text(json.dumps(ids,indent=1))
with fitz.open(dist/"catalogue-2018.pdf") as pdf:
    for page in pdf:
        for line in page.get_text().splitlines():
            match = re.search(r'(?<!\d)(0\d{4})(?!\d)',line)
            if not match or match[1] not in records or match[1]+"-junior" in records:
                continue
            item = records[match[1]]
            ref = dict(page=page.number+1)
            pages = re.search(r'ص\s*(\d+)',line)
            size = re.search(r'(\d+(?:\.\d+)?)\s*\*\s*(\d+(?:\.\d+)?)',line)
            if pages:
                ref['pages'] = pages[1]
            if size:
                ref['size'] = size[1]+' × '+size[2]+' cm'
            if 'غالف' in line:
                ref['binding'] = 'غلاف مقوّى' if 'مقو' in line else 'غلاف'
            elif 'مجلد' in line:
                ref['binding'] = 'مجلد'
            item.setdefault('archive',[]).append(ref)
items=[records[k] for k in ids]
for key, item in zip(ids,items):
    if re.fullmatch('[A-Za-z0-9_-]+',key) and (dist/'covers'/f'{key}.jpg').exists():
        item['image']='covers/'+key+'.jpg'
(data/'catalogue.json').write_text(json.dumps(items,ensure_ascii=False))
print(len(items),'records,',sum('archive' in item for item in items),'PDF matches')

# Each source phrase maps to [Arabic, English]. Keep record IDs language-neutral.
translations=json.loads((data/'translations.json').read_text())
fields=('title','author','generalAuthor','summary','topic','subject','age','level','series')
localized={}
for record in items:
    for field in fields:
        original=record.get(field,'')
        if not original:
            continue
        arabic,english=translations.get(original,[original,original])
        if (not arabic.strip() or not english.strip() or re.search('[A-Za-z]',arabic)
            or re.search('[ء-ي]',english)):
            raise ValueError(f"Check both translations of {record['code']} {field}: {original[:75]}")
        if arabic != original or english != original:
            localized[original]=[arabic,english]
print('Translations checked')
