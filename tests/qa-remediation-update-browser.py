"""Local two-genuine-build successor gate; never run against production.
Requires sample-mode Next servers at 127.0.0.1 ports 8852 (candidate A) and 8853 (synthetic B).
Both builds use exact generated CSP. Simulate publication lag and one stale reload via local proxy.
"""
import http.client,json,time,re,threading
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
state={'new':False,'route_ready':False,'stale_nav':1,'stale_served':0,'verified_route':0}
A,B=8852,8853
class Proxy(BaseHTTPRequestHandler):
 def do_GET(self):
  path=urlsplit(self.path).path;mode=self.headers.get('Sec-Fetch-Mode','');accept=self.headers.get('Accept','');nav=mode=='navigate' or self.headers.get('Sec-Fetch-Dest')=='document' or accept.startswith('text/html,');port=A
  if state['new']:
   if path=='/sw.js' or path=='/offline.html':port=B
   elif path.startswith('/_next/static/'):port=B
   elif path=='/returnscalc' or path=='/':
    if nav and state['route_ready']:
     if state['stale_nav'] and path=='/':state['stale_nav']-=1;state['stale_served']+=1
     else:port=B
    elif not nav and state['route_ready']:port=B;state['verified_route']+=1
   else:port=B if state['route_ready'] else A
  def load(port):
   conn=http.client.HTTPConnection('127.0.0.1',port,timeout=20)
   try:
    headers={k:v for k,v in self.headers.items() if k.lower() not in ['host','connection','accept-encoding']};headers['Host']=f'127.0.0.1:{port}';headers['Accept-Encoding']='identity';conn.request('GET',self.path,headers=headers);r=conn.getresponse();return r.status,r.getheaders(),r.read()
   finally:conn.close()
  if path in ('/','/returnscalc','/sw.js') and state['new']:print('proxy',path,mode,accept[:80],nav,port,state,flush=True)
  try:
   status,headers,body=load(port)
   if status==404 and port==B and path.startswith('/_next/static/'):status,headers,body=load(A)
   self.send_response(status)
   for k,v in headers:
    if k.lower() not in ('connection','transfer-encoding','content-length','cache-control','keep-alive'):self.send_header(k,v)
   self.send_header('Content-Length',str(len(body)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(body)
  except (OSError,http.client.HTTPException):self.send_error(502)
 def log_message(self,*_):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Proxy);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
try:
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2']);c=b.new_context(viewport={'width':390,'height':900},reduced_motion='reduce');outside=[];errors=[]
  c.on('request',lambda r:outside.append(r.url) if not r.url.startswith((base,'blob:','data:')) else None)
  c.on('page',lambda p:p.on('pageerror',lambda e:errors.append(str(e))))
  def open_page(path):
   p=c.new_page();p.set_default_timeout(90000);p.goto(base+path);p.wait_for_function('()=>!!navigator.serviceWorker.controller');p.locator('[data-app-build]').wait_for(state='attached');return p
  def build(p):return p.locator('[data-app-build]').get_attribute('data-app-build')
  dirty=open_page('/returnscalc');a=build(dirty);assert re.fullmatch('[a-f0-9]{16}',a)
  qty=dirty.locator('#historical-units');assert qty.input_value()=='1';qty.fill('7.125');qty.blur();idle=open_page('/');assert build(idle)==a
  print('A controlled and dirty sibling ready',a,flush=True);state['new']=True;idle.bring_to_front();idle.evaluate('()=>window.dispatchEvent(new Event("focus"))')
  idle.wait_for_function('''async()=>{const r=await navigator.serviceWorker.getRegistration();return !!r?.waiting}''',timeout=100000)
  print('B waiting',flush=True);idle.wait_for_timeout(18000);assert build(idle)==a and state['stale_served']==0,'worker alone not enough to reload unpublished route'
  print('route proof still old, no reload',flush=True);state['route_ready']=True;idle.wait_for_function('()=>JSON.parse(sessionStorage.getItem("cv-auto-refresh-v1")||"null")?.attempts===1',timeout=120000);idle.wait_for_timeout(4000);assert build(idle)==a and state['stale_served']==1,(build(idle),a,state)
  idle.wait_for_function('([a])=>document.querySelector("[data-app-build]")?.getAttribute("data-app-build")!==a && JSON.parse(sessionStorage.getItem("cv-auto-refresh-v1")||"null")?.attempts>=2',arg=[a],timeout=120000)
  successor=build(idle);assert re.fullmatch('[a-f0-9]{16}',successor) and successor!=a;assert state['verified_route']>=2;assert build(dirty)==a and qty.input_value()=='7.125'
  dirty.bring_to_front();dirty.evaluate('()=>window.dispatchEvent(new Event("focus"))');dirty.wait_for_timeout(14000);assert build(dirty)==a and qty.input_value()=='7.125';qty.fill('1');qty.blur()
  dirty.wait_for_function('(target)=>document.querySelector("[data-app-build]")?.getAttribute("data-app-build")===target',arg=successor,timeout=120000)
  assert not outside and not errors,(outside,errors);print('PASS actual two-build route publication lag, stale reload cooldown retry, dirty sibling protected and reverted input auto-upgrades',a,successor,flush=True)
  c.close();b.close()
finally:server.shutdown()
