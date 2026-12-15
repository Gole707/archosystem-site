from pathlib import Path
from urllib.parse import urlsplit,unquote
import json,hashlib,subprocess
from bs4 import BeautifulSoup
import fitz,pikepdf
ROOT=Path(__file__).resolve().parents[3];OUT=ROOT/'magazine/downloads';P=Path(__file__).parent
errors=[];links=0
files=[ROOT/'magazine/index.html',*(ROOT/'magazine/issue-02').rglob('index.html')]
for f in files:
 s=BeautifulSoup(f.read_text(),'html.parser')
 if len(s.select('h1'))!=1:errors.append(f'{f}: heading count')
 for tag,att in [('a','href'),('img','src'),('link','href'),('script','src')]:
  for el in s.find_all(tag):
   value=el.get(att,'');u=urlsplit(value)
   if u.scheme or u.netloc or not u.path:continue
   target=(ROOT/u.path.lstrip('/')) if u.path.startswith('/') else f.parent/u.path
   if target.is_dir():target=target/'index.html'
   if not target.exists():errors.append(f'{f.relative_to(ROOT)}: missing {value}')
   elif u.fragment and target.suffix=='.html':
    dest=BeautifulSoup(target.read_text(),'html.parser')
    if not dest.find(id=unquote(u.fragment)):errors.append(f'{f}: broken anchor {value}')
   links+=1
pdfs=[]
for name,n in [('ARCHO_Issue_02_The_Hidden_Resource.pdf',17),('ARCHO_Issue_02_LinkedIn_Carousel.pdf',6),('ARCHO_Issue_02_Decision_Desk_Worksheet.pdf',1)]:
 f=OUT/name;d=fitz.open(f)
 if len(d)!=n:errors.append(f'{name}: {len(d)} pages instead of {n}')
 for i,pg in enumerate(d):
  if not pg.get_text().strip():errors.append(f'{name}: page {i+1} lacks text')
  for link in pg.get_links():
   if link['kind']==fitz.LINK_GOTO and not 0<=link.get('page',-1)<len(d):errors.append(f'{name}: invalid PDF target')
  if n==17 and i>0:
   for b in pg.get_text('dict')['blocks']:
    for line in b.get('lines',[]):
     for sp in line['spans']:
      if sp['bbox'][3]>728 and sp['bbox'][1]<742:errors.append(f'{name}: page {i+1} footer proximity: {sp["text"]}')
 with pikepdf.open(f) as q:
  tagged=bool(q.Root.get('/StructTreeRoot'));lang=str(q.Root.get('/Lang',''))
  if not tagged or lang!='en':errors.append(f'{name}: missing tags or language')
 pdfs.append(dict(file=name,pages=len(d),bytes=f.stat().st_size,tagged=tagged,language=lang,bookmarks=len(d.get_toc()),links=sum(len(x.get_links()) for x in d),sha256=hashlib.sha256(f.read_bytes()).hexdigest()))
# Confirm issued material did not change.
old_name='magazine/downloads/ARCHO_Issue_01_The_World_Behind_AI.pdf'
baseline=subprocess.check_output(['git','show','1b864f71f3055b572609226f30dc166a2017c490:'+old_name],cwd=ROOT)
assert hashlib.sha256(baseline).digest()==hashlib.sha256((ROOT/old_name).read_bytes()).digest()
lock_path=P/'release-lock.json'
if lock_path.exists():
 lock=json.loads(lock_path.read_text())
 for path,expected in lock['locked_files'].items():
  if hashlib.sha256((ROOT/path).read_bytes()).hexdigest()!=expected:errors.append('Editorial lock mismatch: '+path)
 issue=fitz.open(OUT/'ARCHO_Issue_02_The_Hidden_Resource.pdf')
 if 'PREVIEW R02' in issue[0].get_text() or 'Preview' in issue.metadata.get('title',''):errors.append('Release PDF still has preview label')

report=dict(status='pass' if not errors else 'fail',web_pages=len(files),local_links_checked=links,pdfs=pdfs,issue_01_pdf_unchanged=True,errors=errors,limits=['Independent PDF/UA certification not performed.','Public Issue 02 URLs are pending deployment.','Vancouver December 15 Council outcome needs a pre-release check.'])
(P/'validation.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
if errors:raise SystemExit(1)
