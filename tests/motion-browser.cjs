const assert=require('node:assert/strict');
const {chromium}=require(process.env.CV_PLAYWRIGHT||'playwright');
const base=process.env.CV_URL||'http://127.0.0.1:8875';
const part=name=>`[data-motion-part="${name}"]`;
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CV_CHROMIUM?{executablePath:process.env.CV_CHROMIUM,args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']}:{})});
 try {
  // HTML alone already animates the SVG and logo. No hydration or market request is required.
  const nojs=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:900}});
  const raw=await nojs.newPage();
  await raw.goto(base+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await raw.locator(part('globe')).evaluate(e=>getComputedStyle(e).animationPlayState),'running');
  await nojs.close();
  for(const width of [320,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference'});
   const page=await context.newPage(),errors=[],external=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&/content security policy|hydration|react error #418/i.test(m.text()))errors.push(m.text());});
   context.on('request',r=>{if(!r.url().startsWith(base)&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))external.push(r.url());});
   await page.goto(base+'/',{waitUntil:'domcontentloaded'});
   const guide=page.getByRole('button',{name:'Skip',exact:true});if(await guide.count())await guide.click();
   const sample=page.getByRole('button',{name:'View sample market',exact:true});if(await sample.count())await sample.click();
   const read=()=>page.evaluate(()=>{
    const el=name=>document.querySelector('[data-motion-part="'+name+'"]');
    return{globe:getComputedStyle(el('globe')).transform,meridians:getComputedStyle(el('meridians')).transform,dial:getComputedStyle(el('dial')).transform,sigil:getComputedStyle(document.querySelector('.cv-brand-sigil')).transform,ambient:getComputedStyle(document.body,'::before').transform,satellite:el('satellites').querySelector('circle').getCTM()?.e??null,globeOpacity:getComputedStyle(el('globe')).opacity,meridiansOpacity:getComputedStyle(el('meridians')).opacity,dialOpacity:getComputedStyle(el('dial')).opacity,sigilOpacity:getComputedStyle(document.querySelector('.cv-brand-sigil')).opacity,ambientOpacity:getComputedStyle(document.body,'::before').opacity,fixedOpacity:getComputedStyle(el('fixed-satellites')).opacity,overflow:document.documentElement.scrollWidth>innerWidth};
   });
   for(const theme of ['dark','light']){
    const current=await page.locator('html').getAttribute('data-cv-theme');
    if(theme!==current)await page.getByRole('button',{name:'Switch to '+theme+' mode'}).click();
    await page.locator('[data-orbit="network"]').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('[data-orbit="network"]').dataset.orbitActive==='true');
    await page.waitForFunction(()=>document.querySelector('[data-motion-part=globe]').getAnimations()[0]?.currentTime>400);
    const a=await read();
    await page.waitForTimeout(1150);
    const b=await read();
    for(const key of ['globe','meridians','dial','sigil','ambient','satellite'])assert.notEqual(a[key],b[key],width+' '+theme+' '+key);
    assert(!b.overflow);
    console.log('PASS',width,theme,'6 independently advancing motion layers and no overflow');
   }
   await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:"instant"}));
   await page.waitForFunction(()=>document.querySelector('[data-orbit="network"]').dataset.orbitActive==='false');
   const a=await read();await page.waitForTimeout(400);const b=await read();
   for(const key of ['globe','meridians','dial','satellite'])assert.equal(a[key],b[key],'offscreen '+key);
   await page.locator('[data-orbit="network"]').scrollIntoViewIfNeeded();
   await page.waitForFunction(()=>document.querySelector('[data-orbit="network"]').dataset.orbitActive==='true');
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>document.documentElement.dataset.cvMotion==='gentle'&&document.querySelector('[data-orbit="network"]').dataset.orbitActive==='true');
   await page.waitForFunction(()=>document.querySelector('[data-motion-part=globe]').getAnimations()[0]?.currentTime>400);
   const c=await read();await page.waitForTimeout(1100);const d=await read();
   for(const key of ['globe','meridians','dial','sigil','ambient','satellite'])assert.equal(c[key],d[key],'gentle fixed geometry '+key);
   for(const key of ['globeOpacity','meridiansOpacity','dialOpacity','sigilOpacity','ambientOpacity','fixedOpacity'])assert.notEqual(c[key],d[key],'gentle nonspatial pulse '+key);
   assert.equal(await page.locator(part('satellites')).first().evaluate(e=>getComputedStyle(e).display),'none');assert.notEqual(await page.locator(part('fixed-satellites')).evaluate(e=>getComputedStyle(e).display),'none');assert.equal(await page.locator('[data-orbit=network] svg').evaluate(e=>e.animationsPaused()),true);
   if([390,1440].includes(width)){
    const cdp=await context.newCDPSession(page);
    const frame=async(i)=>{const {data}=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true});require('node:fs').writeFileSync('/tmp/cv-editorial-'+width+'-gentle-'+i+'.png',Buffer.from(data,'base64'));};
    if(width===390)await page.locator('[data-orbit="network"]').scrollIntoViewIfNeeded();else await page.evaluate(()=>scrollTo(0,0));await frame(0);await page.waitForTimeout(1100);await frame(1);
   }
   await page.getByRole('button',{name:'Restart full decorative motion'}).click();
   await page.waitForFunction(()=>document.documentElement.dataset.cvMotion==='full');assert.equal(await page.evaluate(()=>localStorage.getItem('cryptoverse-motion')),'full');
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.documentElement.dataset.cvMotion==='full');
   await page.getByRole('button',{name:'Follow device motion preference'}).click();await page.waitForFunction(()=>document.documentElement.dataset.cvMotion==='gentle');
   await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForFunction(()=>document.documentElement.dataset.cvMotion==='full');
   console.log('PASS',width,'gentle continuous motion, visible orbit nodes, persistent full restart and reset');
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1});
