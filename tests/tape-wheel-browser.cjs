const a=require('node:assert/strict'),req=require('node:module').createRequire(process.env.BROWSER_PACKAGE||'/tmp/cv-chromium/package.json'),{chromium}=req('playwright-core'),pkg=req('@sparticuz/chromium').default;
const base=process.env.CV_URL||'http://127.0.0.1:8862';
(async()=>{const b=await chromium.launch({executablePath:await pkg.executablePath(),args:pkg.args.filter(x=>!['--single-process','--in-process-gpu'].includes(x)).concat('--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding')});try{
for(const width of [390,1440]){
 const c=await b.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),p=await c.newPage(),errors=[],outside=[];p.setDefaultTimeout(90000);
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/content security policy|hydration/i.test(m.text()))errors.push(m.text())});
 c.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('blob:'))outside.push(r.url())});
 await p.goto(base+'/',{waitUntil:'domcontentloaded'});const sample=p.getByRole('button',{name:'View sample market'});if(await sample.count())await sample.click();
 const tape=p.getByRole('region',{name:'Market tape, scroll horizontally for more quotes'});await tape.waitFor();
 const rootColor=()=>p.locator('html').evaluate(n=>getComputedStyle(n).scrollbarColor),dark=await rootColor();a.equal(dark,'rgb(130, 116, 159) rgb(26, 27, 39)');
 a.equal(await tape.evaluate(n=>getComputedStyle(n).scrollbarColor),dark);await p.getByRole('button',{name:'Switch to light mode'}).click();
 a.equal(await rootColor(),'rgb(102, 128, 108) rgb(226, 233, 223)');await p.getByRole('button',{name:'Switch to dark mode'}).click();a.equal(await rootColor(),dark);
 const before=await tape.evaluate(n=>({max:n.scrollWidth-n.clientWidth,left:n.scrollLeft}));const box=await tape.boundingBox();
 await p.mouse.move(box.x+Math.min(box.width/3,80),box.y+box.height/2);const y=await p.evaluate(()=>scrollY);
 await p.mouse.wheel(0,90);await p.waitForTimeout(800);
 if(before.max>1){
  await p.waitForFunction(()=>document.querySelector('.market-tape-scroll').scrollLeft>0);a.equal(await p.evaluate(()=>scrollY),y);
  const synthetic=await tape.evaluate(n=>{const result={};const send=(target,init)=>{const e=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:50,...init});const before=n.scrollLeft;target.dispatchEvent(e);return{cancel:e.defaultPrevented,unchanged:n.scrollLeft===before}};result.zoom=send(n,{ctrlKey:true});result.horizontal=send(n,{deltaX:20});const control=document.createElement('button');n.append(control);result.control=send(control,{});control.remove();n.scrollLeft=n.scrollWidth;result.end=send(n,{});return result;});
  for(const [key,v]of Object.entries(synthetic)){a.equal(v.cancel,false,key);a.equal(v.unchanged,true,key)}
  const y2=await p.evaluate(()=>scrollY);await p.mouse.wheel(0,90);await p.waitForFunction(v=>scrollY>v,y2); // boundary releases page
  await tape.evaluate(n=>n.scrollIntoView({block:'center'}));await tape.focus();a.equal(await tape.evaluate(n=>n===document.activeElement),true);
 }else{
  await p.waitForFunction(v=>scrollY>v,y);a.equal(await tape.evaluate(n=>n.scrollLeft),0);
 }
 a.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.goto(base+'/pricetracker',{waitUntil:'domcontentloaded'});const sm=p.getByRole('button',{name:'View sample market'});if(await sm.count())await sm.click();await p.locator('.cv-chart-touch').waitFor();
 const ch=p.locator('.cv-chart-touch');await ch.scrollIntoViewIfNeeded();const chbox=await ch.boundingBox();await p.mouse.move(chbox.x+chbox.width*.5,chbox.y+chbox.height*.5);const prev=await p.evaluate(()=>scrollY);await p.mouse.wheel(0,100);await p.waitForFunction(v=>scrollY>v,prev);
 a.deepEqual(errors,[]);a.deepEqual(outside,[]);console.log('PASS',width,'theme-matched native scrollbars, tape overflow',before.max,'wheel boundary/modifier/control checks, charts normal vertical scrolling, no CSP/errors/egress');
 await c.close();
}
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
