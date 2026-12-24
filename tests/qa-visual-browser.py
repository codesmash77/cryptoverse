"""Actual synthetic-only responsive market desk, mounted logo pixels and motion.
Requires exact local sample-mode Next server at 127.0.0.1:8852. No live provider.
"""
import io,json,time
from urllib.parse import parse_qs,urlsplit
from PIL import Image
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8852';now=int(time.time()*1000)
asset={'id':'bitcoin','name':'Synthetic micro quote','symbol':'MICRO','glyph':'M','color':'#66D8FB','category':'Digital asset','description':'Synthetic fixture only','price':1.35e-8,'rank':1,'providerId':'1','timestamp':now,'cap':10000,'volume':0,'change':1e-8,'seven':0}
valid={'assets':[asset],'global':None,'stamp':now,'mode':'Live','source':'Synthetic QA fixture'}
points=[{'timestamp':now-i*60000,'price':asset['price']*(1-i*.02)} for i in range(8,-1,-1)]
def diff(a,b):
 aa=Image.open(io.BytesIO(a)).convert('RGB');bb=Image.open(io.BytesIO(b)).convert('RGB');assert aa.size==bb.size
 return sum(max(abs(x-y) for x,y in zip(v,w))>=12 for v,w in zip(aa.getdata(),bb.getdata()))/(aa.width*aa.height)
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2'])
 for width,tone,motion in [(390,'dark','no-preference'),(390,'light','reduce'),(1440,'dark','reduce'),(1440,'light','no-preference')]:
  c=b.new_context(viewport={'width':width,'height':844 if width<600 else 900},has_touch=width<600,reduced_motion=motion,color_scheme=tone);p=c.new_page();p.set_default_timeout(60000);outside=[];errors=[];pending=[];ready=[False]
  p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:errors.append(m.text) if m.type=='error' and 'Content Security Policy' in m.text else None)
  def fixture(route):
   q=urlsplit(route.request.url)
   if q.netloc!=urlsplit(base).netloc:outside.append(route.request.url);return route.abort()
   if q.path.startswith('/api/market'):
    kind=parse_qs(q.query).get('kind',[''])[0]
    if kind=='snapshot' and not ready[0]:pending.append(route);return
    data=valid if kind=='snapshot' else {'points':points,'source':'Synthetic QA fixture','issue':None} if kind=='history' else {'issue':'Synthetic fixture only','points':[]}
    return route.fulfill(status=200,content_type='application/json',body=json.dumps(data),headers={'Cache-Control':'no-store'})
   if q.path.startswith('/api/') or q.path=='/account':outside.append(route.request.url);return route.abort()
   route.continue_()
  c.route('**/*',fixture);p.goto(base+'/',wait_until='domcontentloaded');p.wait_for_function('()=>document.querySelector("[data-metrics-pending=true]")');assert p.locator('.metrics .metric').count()==7;assert all(x=='—' for x in p.locator('.metrics .metric>strong').all_inner_texts());assert p.locator('.hero').count()==1;assert 'Connecting' in p.locator('[data-feed-state]').inner_text()
  if p.locator('html').get_attribute('data-cv-theme')!=tone:p.get_by_role('button',name=f'Switch to {tone} mode').click()
  p.wait_for_function('(tone)=>document.documentElement.dataset.cvTheme===tone',arg=tone)
  assert p.evaluate('localStorage.getItem("cryptoverse-motion")') is None
  p.wait_for_function('()=>document.querySelector(".brand-mark").dataset.brandActive==="true" && document.querySelector(".cv-brand-orbit").getAnimations()[0]?.currentTime>300')
  logo=p.locator('.brand-mark');read=lambda:logo.evaluate('''n=>Object.fromEntries([...n.querySelectorAll('[data-logo-layer]')].map(e=>{let s=getComputedStyle(e);return [e.dataset.logoLayer,[s.transform,s.opacity,s.animationName,s.animationPlayState]]}))''')
  before=read();a=logo.screenshot(animations='allow');p.wait_for_timeout(1150);bb=logo.screenshot(animations='allow');after=read();pixels=diff(a,bb);assert pixels>=.025,(width,tone,motion,pixels,before,after)
  if motion=='reduce':
   assert all(before[k][0]==after[k][0] for k in ('orbit','core','contact')) and any(before[k][1]!=after[k][1] for k in ('orbit','core','contact')),(before,after)
  else:assert before['orbit'][0]!=after['orbit'][0] and before['core'][0]!=after['core'][0],(before,after)
  print('PASS mounted logo pixels',width,tone,motion,round(pixels*100,2),'percent changed',flush=True)
  # Release the intentionally held provider snapshot. No fake sample quote or zero appeared.
  ready[0]=True
  for route in pending:route.fulfill(status=200,content_type='application/json',body=json.dumps(valid))
  p.wait_for_function('()=>document.querySelector("[data-feed-state=live]")');assert p.locator('.metrics .metric').count()==7 and p.locator('.hero').count()==1;assert '$1.35e-8' in p.locator('.market-registry-price').first.inner_text()
  chart=p.locator('.cv-chart-touch');chart.wait_for();assert p.locator('.chart-axis-summary').count()==1;assert 'UTC span' in p.locator('.chart-axis-summary').inner_text();assert '$1.35e-8' in p.locator('.chart-readout').inner_text()
  if width<600:assert p.locator('.chart-axis-summary').evaluate('n=>n.getBoundingClientRect().height>=32 && parseFloat(getComputedStyle(n).fontSize)>=13');assert chart.evaluate('n=>n.getBoundingClientRect().height>=150');assert p.locator('.cv-chart-svg-label').first.evaluate('n=>getComputedStyle(n).display')=='none'
  chart.scroll_into_view_if_needed();r=chart.bounding_box();prior=p.locator('.chart-readout').inner_text();
  if width<600:p.touchscreen.tap(r['x']+r['width']*.24,r['y']+r['height']*.45)
  else:p.mouse.move(r['x']+r['width']*.24,r['y']+r['height']*.45)
  p.wait_for_function('()=>document.querySelector(".chart-readout")?.textContent.includes("Selected observation")');assert p.locator('.chart-readout').inner_text()!=prior
  chart.focus();p.keyboard.press('End');assert '$1.35e-8' in p.locator('.chart-readout').inner_text();p.keyboard.press('Escape')
  for target,height in [(1626,900),(1366,768),(1024,768),(768,844),(390,844),(320,560),(662,360),(1440,900)]:
   p.set_viewport_size({'width':target,'height':height});p.evaluate('window.scrollTo(0,0)');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(target,height)
  p.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)');p.wait_for_function('()=>document.querySelector(".brand-mark").dataset.brandActive==="false" && document.querySelector("[data-orbit=network]").dataset.orbitActive==="false"');assert logo.locator('.cv-brand-orbit').evaluate('n=>getComputedStyle(n).animationPlayState')=='paused';p.wait_for_function('()=>document.querySelector(".cv-footer").dataset.footerMotionActive==="true"')
  assert not errors and not outside,(errors,outside);print('PASS truthful connecting→verified state, accessible chart axis/pointer/keyboard, eight-width reflow and offscreen pause',width,tone,motion,flush=True);c.close()
 b.close()
