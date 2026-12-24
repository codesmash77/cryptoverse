"""Synthetic-only local exact Next release: CRYPTO_DATA_MODE=sample npm run start -- -p 8852.
Requires exclusive Chromium slot. Every market response is intercepted, no account/provider egress.
"""
import os,time,json,io,re
from urllib.parse import urlsplit,parse_qs
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
base=os.environ.get('BASE','http://127.0.0.1:8852').rstrip('/');assert urlsplit(base).hostname=='127.0.0.1'
release=(Path(__file__).resolve().parents[1]/'.next/BUILD_ID').read_text().strip()
now=int(time.time()*1000)
asset={'id':'bitcoin','name':'Synthetic micro quote','symbol':'MICRO','glyph':'M','color':'#66D8FB','category':'Digital asset','description':'Synthetic fixture only','price':1.35e-8,'rank':1,'providerId':'1','timestamp':now,'cap':10000,'volume':0,'change':1e-8,'seven':0}
valid={'assets':[asset],'global':None,'stamp':now,'mode':'Live','source':'Synthetic QA fixture'}
points=[{'timestamp':now-i*60000,'price':asset['price']*(1-i*.02)} for i in range(8,-1,-1)]
def rgb(v):return tuple(float(x) for x in re.findall(r'\d+(?:\.\d+)?',v)[:3])
def lum(c):return sum(w*(x/255/12.92 if x/255<=.04045 else ((x/255+.055)/1.055)**2.4) for w,x in zip((.2126,.7152,.0722),c))
def ratio(a,b):a,b=sorted((lum(a),lum(b)));return (b+.05)/(a+.05)
def hit(loc):
 loc.evaluate("n=>n.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");assert loc.evaluate("n=>{let r=n.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return r.width>=44&&r.height>=44&&(n===h||n.contains(h))}"),str(loc)
def actual_status(p,state,w):
 loc=p.locator('[data-feed-state='+state+']');loc.wait_for();loc.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})")
 o=loc.evaluate("""n=>{let r=n.getBoundingClientRect(),s=getComputedStyle(n),label=getComputedStyle(n.querySelector('strong')),dot=getComputedStyle(n.querySelector('i'));return {bg:s.backgroundColor,fg:label.color,dot:dot.backgroundColor,detail:getComputedStyle(n.querySelector('span')).color,x:r.x,y:r.y,w:r.width,h:r.height}}""")
 assert len(re.findall(r'\d+(?:\.\d+)?',o['bg']))==3,o
 im=Image.open(io.BytesIO(p.screenshot(scale='css'))).convert('RGB');px=im.getpixel((int(o['x']+o['w']-6),int(o['y']+6)));assert all(abs(x-y)<=2 for x,y in zip(px,rgb(o['bg']))),(px,o)
 for label,minval in [('fg',4.5),('detail',4.5),('dot',3)]:
  value=ratio(rgb(o[label]),px);assert value>=minval,(state,w,label,value,o);print('MARKET LIGHT CONTRAST',state,w,label,round(value,2),flush=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
 for state in ['live','delayed','unavailable','neutral']:
  c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce');c.add_init_script("localStorage.setItem('cryptoverse-theme','light')");p=c.new_page();p.set_default_timeout(60000);err=[];outside=[];p.on('pageerror',lambda e:err.append(str(e)))
  def fixture(route):
   q=urlsplit(route.request.url)
   if q.netloc!=urlsplit(base).netloc:outside.append(route.request.url);return route.abort()
   if q.path.startswith('/api/market'):
    kind=parse_qs(q.query).get('kind',[''])[0]
    if kind=='snapshot':data={'issue':'Synthetic unavailable fixture'} if state=='unavailable' else {**valid,'mode':'Delayed'} if state=='delayed' else valid
    elif kind=='history':data={'points':points,'source':'Synthetic QA fixture','issue':None}
    else:data={'issue':'Synthetic fixture only','points':[]}
    return route.fulfill(status=503 if kind=='snapshot' and state=='unavailable' else 200,content_type='application/json',body=json.dumps(data),headers={'Cache-Control':'no-store'})
   if q.path.startswith('/api/') or q.path=='/account':outside.append(route.request.url);return route.abort()
   route.continue_()
  c.route('**/*',fixture);p.goto(base+'/');assert p.locator('meta[name=cv-build]').get_attribute('content')==release
  if state=='neutral':p.locator('[data-feed-state=live]').wait_for();p.get_by_role('button',name='View sample market').click()
  elif state=='unavailable':p.get_by_text('Quotes unavailable',exact=True).wait_for()
  else:p.locator('[data-feed-state='+state+']').wait_for()
  for w in [320,390,1440]:p.set_viewport_size({'width':w,'height':844});actual_status(p,state,w)
  if state=='live':
   d=p.locator('.cv-update');d.wait_for();assert not d.evaluate('n=>n.open');summary=d.locator('summary');assert summary.get_attribute('aria-label').startswith('App updates: ')
   for w,h in [(320,280),(390,844),(662,360),(1440,900)]:
    p.set_viewport_size({'width':w,'height':h});hit(summary);r=summary.bounding_box();assert r['width']<min(w,280) and r['height']>=44;summary.click();assert d.evaluate('n=>n.open');hit(d.get_by_role('button',name='Check for updates'));assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');p.keyboard.press('Escape');assert not d.evaluate('n=>n.open');assert summary.evaluate('n=>document.activeElement===n');print('COMPACT UPDATE PASS',w,h,flush=True)
  assert not err and not outside,(err,outside);c.close()
 b.close()
