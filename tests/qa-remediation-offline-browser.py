"""Synthetic local candidate offline retry must not reload a dirty calculator."""
from playwright.sync_api import sync_playwright
base='http://127.0.0.1:8852';errors=[];outside=[];nav=[]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=2']);c=b.new_context(viewport={'width':390,'height':900});p=c.new_page();p.set_default_timeout(45000)
 p.on('request',lambda r:outside.append(r.url) if not r.url.startswith((base,'blob:','data:')) else None);p.on('pageerror',lambda e:errors.append(str(e)));p.on('framenavigated',lambda f:nav.append(f.url) if f==p.main_frame else None)
 p.goto(base+'/returnscalc');p.wait_for_function('()=>!!navigator.serviceWorker.controller');q=p.locator('#historical-units');q.fill('7.125');q.blur();before=len(nav);c.set_offline(True)
 p.get_by_role('button',name='Retry connection').click();p.get_by_text('Still offline. Reconnect and your current work stays open.',exact=True).wait_for();assert q.input_value()=='7.125' and len(nav)==before
 c.set_offline(False);p.locator('.cv-offline-notice').wait_for(state='hidden');assert q.input_value()=='7.125' and len(nav)==before
 c.set_offline(True);p.goto(base+'/cryptocurrencies');p.get_by_role('heading',name='You’re offline.').wait_for();assert 'doesn’t save market quotes' in p.locator('main').inner_text();assert not errors and not outside,(errors,outside);print('PASS real offline retry preserves dirty input/no navigation, reconnect preserves state and offline route is honest fallback',flush=True);c.close();b.close()
