"""Synthetic-only entry-point QA; requires local sample-mode production Next server.
Run with explicit exclusive Chromium slot, BASE=http://127.0.0.1:8852.
No live provider or account request is permitted.
"""
import os,time,copy,json
from urllib.parse import urlsplit,parse_qs
from playwright.sync_api import sync_playwright
base=os.environ.get('BASE','http://127.0.0.1:8852').rstrip('/')
assert urlsplit(base).hostname=='127.0.0.1'
now=int(time.time()*1000)
asset={'id':'bitcoin','name':'Synthetic micro quote','symbol':'MICRO','glyph':'M','color':'#66D8FB','category':'Digital asset','description':'Synthetic fixture only','price':1.35e-8,'rank':1,'providerId':'1','timestamp':now,'cap':10000,'volume':0,'change':1e-8,'seven':0}
valid={'assets':[asset],'global':None,'stamp':now,'mode':'Live','source':'Synthetic QA fixture'}
points=[{'timestamp':now-i*60000,'price':asset['price']*(1-i*.02)} for i in range(8,-1,-1)]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
 for width in (390,1440):
  c=b.new_context(viewport={'width':width,'height':900});p=c.new_page();p.set_default_timeout(60000);state={'snapshot':valid,'count':0};outside=[];errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  def fixture(route):
   q=urlsplit(route.request.url)
   if q.netloc!=urlsplit(base).netloc:outside.append(route.request.url);return route.abort()
   if q.path.startswith('/api/market'):
    kind=parse_qs(q.query).get('kind',[''])[0]
    if kind=='snapshot':state['count']+=1;data=state['snapshot']
    elif kind=='history':data={'points':points,'source':'Synthetic QA fixture','issue':None}
    elif kind=='returns':data={'entry':1e-9,'exit':2e-9,'source':'Synthetic QA fixture','issue':None}
    else:data={'issue':'Fixture deliberately unavailable','source':'Synthetic QA fixture','points':[]}
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(data),headers={'Cache-Control':'no-store'})
   if q.path.startswith('/api/') or q.path=='/account':outside.append(route.request.url);return route.abort()
   return route.continue_()
  c.route('**/*',fixture)
  p.goto(base+'/');p.wait_for_function('()=>document.querySelector("[data-feed-state=live]")')
  assert '$1.35e-8' in p.locator('.market-registry-price').first.inner_text()
  p.wait_for_function('()=>document.querySelector(".chart-price strong")?.textContent.includes("1.35e-8")')
  assert p.locator('.chart-price strong').inner_text()=='$1.35e-8'
  p.get_by_role('button',name='Refresh quotes').wait_for()
  # Wait out shared snapshot cache, then offer malformed response.
  state['snapshot']={**valid,'assets':[None]};p.wait_for_timeout(15600)
  p.get_by_role('button',name='Refresh quotes').click();p.wait_for_function('()=>document.querySelector("[data-feed-state=delayed]")?.textContent.includes("refresh unavailable")');assert '$1.35e-8' in p.locator('.market-registry-price').first.inner_text()
  print('PASS exact tiny quote and malformed cache retention',width,flush=True)
  # Cross-route one-shot directory after stale response retains accepted asset.
  p.get_by_role('link',name='Returns calculator').count() # inspect route via direct same-origin link if available
  p.locator('a[href="/returnscalc"]').first.evaluate('n=>n.click()');p.wait_for_url('**/returnscalc')
  p.get_by_text('Using the previously accepted asset directory; latest refresh unavailable.',exact=True).wait_for()
  p.locator('#calc-units').fill('1');p.locator('#calc-buy').fill('0.00000001');p.locator('#calc-sell').fill('0.00000002');assert '$1e-8' in p.locator('.result-value').inner_text();assert '+100.00%' in p.locator('section[aria-labelledby="calculator-results"]').inner_text()
  p.locator('#calc-buy').fill('1');p.locator('#calc-sell').fill('1.000000001');assert 'e-' in p.locator('.result-value').inner_text() and 'e-' in p.locator('section[aria-labelledby="calculator-results"]').inner_text()
  for new_width in (1626,1366,1024,768,390,320,1440):
   p.set_viewport_size({'width':new_width,'height':900});assert p.locator('#calc-sell').input_value()=='1.000000001';assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not outside and not errors,(outside,errors)
  print('PASS synthetic tiny prices/chart, malformed retention and delayed status, cross-route directory, tiny dollar/ROI, responsive state',width,state['count'],flush=True);c.close()
 b.close()
