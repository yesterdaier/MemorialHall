import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import fs from 'node:fs';import path from 'node:path';import http from 'node:http';import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'C:/Users/23514/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(fileURLToPath(new URL('..',import.meta.url)));
const out=path.join(root,'tmp','qa');fs.mkdirSync(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.pdf':'application/pdf'};
const server=http.createServer((req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);const f=path.resolve(root,'.'+(p==='/'?'/index.html':p));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile()){res.writeHead(404).end();return;}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));}catch{res.writeHead(404).end();}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
async function waitUntil(check){const end=Date.now()+10000;while(!(await check())){if(Date.now()>end)throw new Error('Timed out waiting for persisted state');await new Promise(r=>setTimeout(r,100));}}
let browser;const errors=[];let checks=0;
try{
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const visit=async route=>{await page.goto(base+'/index.html'+route);await page.locator('.site-header').waitFor();assert.equal(await page.locator('.error-panel').count(),0,route);assert.ok(await page.locator('h1').count(),route);checks++;};
 await visit('#/chronicle');assert.equal(await page.locator('.generation-card').count(),3);await page.screenshot({path:path.join(out,'home-desktop.png'),fullPage:true});
 await visit('#/chronicle?view=timeline');assert.equal(await page.locator('.timeline-section').count(),3);
 const data=JSON.parse(fs.readFileSync(path.join(root,'data.json')));
 for(const [type,key]of [['generation','generations'],['volume','volumes'],['period','periods'],['event','events']])for(const x of data[key])await visit('#/chronicle/'+type+'/'+x.id);
 await visit('#/chronicle/event/vol2-maocao');
 const catArticle=page.locator('.reader .article-body');
 assert.deepEqual(await page.locator('.breadcrumbs a').allTextContents(),['群史总目','第二代领导集体','卷二 · 洗涤剂量子时期','休养生息时期','键海遨游']);
 assert.deepEqual(await catArticle.locator('h2').allTextContents(),['猫槽的建立与早期岁月（2025.8—9）','暗流涌动的“独立王国”（2025.10）','反指导事件和第一次清左（2025.10.13）','素槽群友在猫槽（2025.11）']);
 assert.match(await catArticle.locator('p').first().evaluate(el=>getComputedStyle(el).fontFamily),/方正锐正黑_GBK/);
 assert.equal(await catArticle.locator('h2').first().evaluate(el=>getComputedStyle(el).textAlign),'center');
 assert.equal(await page.locator('.reader h1.event-heading').count(),1);
 assert.equal(await page.locator('.reader h1.event-heading').evaluate(el=>getComputedStyle(el).textAlign),'center');
 assert.equal(await page.locator('.reader h1').innerText(),'【要乐奈吐槽吧见闻】');
 assert.ok(await page.locator('.reader .timeline-event').count()===0);
 assert.equal(await catArticle.locator('.manuscript-blank').count()>0,true);
 assert.equal(await page.locator('.reader-toc .event-link').filter({hasText:'素槽群友在猫槽'}).count(),0);
 await page.screenshot({path:path.join(out,'formal-maocao-desktop.png'),fullPage:true});
 await visit('#/chronicle/event/vol2-shantou-six');
 assert.ok(await page.locator('.article-body span[style*=color]').evaluateAll(spans=>spans.some(el=>getComputedStyle(el).color==='rgb(192, 0, 0)')));
 assert.ok(await page.locator('.article-body em').count());
 await visit('#/chronicle/event/night-talk');
 assert.ok(await page.locator('h1 .manuscript-heading').evaluate(el=>[el,...el.querySelectorAll('span')].some(span=>getComputedStyle(span).color==='rgb(238, 0, 0)')));
 await visit('#/chronicle/period/jianhai');
 assert.equal(await page.locator('.reader .pending').count(),0);
 assert.ok(await page.locator('.reader a.timeline-event').filter({hasText:'要乐奈吐槽吧见闻'}).count()>=1);
 assert.ok(await page.locator('.reader a.timeline-event').filter({hasText:'偷摸零吐槽吧见闻'}).count()>=1);
 for(const e of data.events){await visit('#/chronicle/event/'+e.id);assert.equal(await page.locator('.reader .event-heading').evaluate(el=>getComputedStyle(el).textAlign),'center',e.id);if(e.sourceHeadingHtml?.includes('【'))assert.ok((await page.locator('.reader .event-heading').innerText()).replace(/\\s/g,'').startsWith('【'+e.title+'】'),e.id+' event title mismatch');else assert.doesNotMatch(await page.locator('.reader .event-heading').innerText(),/20\d\d[.\-]/,e.id+' heading retains date');}
 await visit('#/chronicle/event/election');assert.match(await page.locator('.reader').innerText(),/绩溪选举/);await page.screenshot({path:path.join(out,'article-desktop.png'),fullPage:true});
 const articleScroll=await page.evaluate(()=>{window.scrollTo({top:500,behavior:'instant'});return window.scrollY;});assert.ok(articleScroll>0);await page.reload();await page.waitForFunction(y=>document.querySelector('.reader')&&Math.abs(window.scrollY-y)<=2,articleScroll);await page.locator('.prev-next a').last().click();await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('肃清大锤哥'));await page.goBack();await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('绩溪选举'));await page.goForward();await page.waitForFunction(()=>document.querySelector('h1')?.textContent.includes('肃清大锤哥'));checks++;
 await visit('#/people');assert.equal(await page.locator('.portrait').count(),data.characters.length);await page.locator('input[name=q]').fill('梦指导');await page.locator('#people-filter button').click();await page.waitForFunction(()=>location.hash.includes('q=')&&document.querySelectorAll('.portrait').length===1);assert.equal(await page.locator('.portrait').count(),1);
 for(const c of data.characters){await visit('#/person/'+c.id);assert.match(await page.locator('.article-header-title').innerText(),/列传/);assert.equal(await page.locator('.article-content').count(),1);}
 await visit('#/person/im');await page.screenshot({path:path.join(out,'memorial-desktop.png'),fullPage:true});await page.locator('.notice-item').filter({hasText:'群友挽诗三首'}).click();await page.waitForFunction(()=>location.hash.endsWith('/article/poems')&&document.querySelectorAll('.poem-line').length>0);assert.ok(await page.locator('.poem-line').count()>0);
 for(const cat of ['main','night','shantou']){
  await visit('#/tables/'+cat);
  assert.deepEqual(await page.locator('thead th').allTextContents(),['群序','历史群名','起止时间','群主','沿革与说明']);
  assert.equal(await page.locator('tbody tr td:nth-child(4):has(a[href^="#/person/"])').count(),data.groupStages.filter(s=>s.category===cat).length);
 }
 assert.equal(await page.locator('#record-groupS-cb47b8ee-05a .stage-owners').innerText(),'Imagedunuage → 心上秋');
 await visit('#/tables/shantou?q='+encodeURIComponent('秋'));
 assert.deepEqual(await page.locator('tbody strong').allTextContents(),['乌斯藏青年茶话会','中关村科技园','大中华橡胶厂']);
 await visit('#/tables/night');
 assert.deepEqual(await page.locator('#record-s-night2 .stage-owners,#record-s-huaming .stage-owners').allTextContents(),['清角吹寒','清角吹寒']);
 await visit('#/tables/main');
 assert.deepEqual(await page.locator('tbody tr').filter({hasText:/素槽(?:18|19|2[0-5])群/}).locator('.stage-owners').allTextContents(),['心上秋','心上秋','心上秋','心上秋 → 珺宁','心上秋 → 珺宁','珺宁','珺宁','珺宁']);
 assert.equal(await page.locator('#record-s21 .stage-time').innerText(),'2026-05-12 — 2026-05-22\n2026-07-23 — 2026-08-05');
 await visit('#/tables/admins');assert.deepEqual(await page.locator('thead th').allTextContents(),['人物','所属群聊／体系','职务','任期','备注与史料']);
 await visit('#/tables/main?group=g1');assert.equal(await page.locator('tbody tr').count(),2);await visit('#/tables/admins?record=term-1');assert.equal(await page.locator('tbody tr').count(),1);
 await visit('#/gazetteers');for(const t of data.treatises)await visit('#/gazetteers/'+t.id);
 for(const [id,count,oldChapter] of [['xicao',7,'chapter-threeletters'],['maocao',4,'chapter-maocao'],['toucao',4,'chapter-toucao'],['pubar',8,'chapter-pubar']]){
  await visit('#/gazetteers/'+id+'?chapter='+oldChapter);
  assert.equal(await page.locator('.reader section[id^="chapter-"]').count(),count);
  assert.equal(await page.locator('#chapter-'+oldChapter).count(),1);
  assert.equal(await page.locator('.reader h1 .manuscript-heading').count(),1);
  assert.equal(await page.locator('.reader .source-note').count(),0);
  assert.ok(await page.locator('.article-body h3').evaluateAll(hs=>hs.every(el=>parseFloat(getComputedStyle(el).fontSize)>=26)));
  assert.equal(await page.locator('.article-body h3').first().evaluate(el=>getComputedStyle(el).textAlign),id==='pubar'?'justify':'center');
  assert.ok(await page.locator('.article-body p.manuscript-paragraph').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>=18));
  assert.equal(await page.locator('.reader .pending').count(),0);
 }
 await visit('#/search?q='+encodeURIComponent('梦指导'));assert.ok(await page.locator('.result').count()>0);await visit('#/about');
 const sanitized=await page.evaluate(async()=>{const {sanitize}=await import('/assets/core.js');return sanitize('<p onclick="alert(1)">ok<script>alert(1)</script><img src="images/im.jpg" onerror="alert(1)"><a href="javascript:alert(1)">x</a><div style="position:fixed;background-image:url(https://evil.example/x)">x</div></p>');});assert.ok(!/onclick|onerror|<script|javascript:|position:|background-image/.test(sanitized));checks++;
 await page.setViewportSize({width:390,height:844});for(const route of ['#/chronicle','#/chronicle/event/election','#/chronicle/event/vol2-maocao','#/people','#/person/im','#/tables/main','#/tables/night','#/tables/shantou','#/gazetteers/xicao','#/search?q=山头']){await visit(route);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflows');}
 for(const id of ['xicao','maocao','toucao','pubar']){
  await visit('#/gazetteers/'+id);
  assert.equal(await page.locator('.reader .source-note').count(),0);
  assert.ok(await page.locator('.article-body h3').evaluateAll(hs=>hs.every(el=>parseFloat(getComputedStyle(el).fontSize)>=24)));
 }
 await visit('#/chronicle/volume/vol1');
 assert.match(await page.locator('.manuscript-cover').evaluate(el=>getComputedStyle(el).fontFamily),/华文中宋/);
 assert.match(await page.locator('.manuscript-cover + h2').evaluate(el=>getComputedStyle(el).fontFamily),/方正锐正黑_GBK/);
 await visit('#/chronicle/event/shantou');
 const shantouBody=page.locator('.reader .article-body');
 assert.match(await shantouBody.locator('strong[style*="color"]').filter({hasText:'梦指导'}).first().evaluate(el=>getComputedStyle(el).color),/^rgb\(112, 48, 160\)$/);
 assert.match(await shantouBody.locator('span[style*="color"]').filter({hasText:'根鸟'}).first().evaluate(el=>getComputedStyle(el).color),/^rgb\(0, 106, 166\)$/);
 const directQuote=shantouBody.locator('em[style*="color"]').filter({hasText:'素槽吧群呢？'}).first();
 assert.deepEqual(await directQuote.evaluate(el=>{const s=getComputedStyle(el);return [s.color,s.fontStyle];}),['rgb(167, 42, 38)','italic']);
 assert.ok(await shantouBody.locator('strong').filter({hasText:'水电站遭受重创'}).count());
 const cdp=await context.newCDPSession(page);
 await cdp.send('DOM.enable');await cdp.send('CSS.enable');
 for(const route of ['#/chronicle/event/shantou','#/chronicle/event/vol2-maocao']){
   await visit(route);
   await page.locator('.reader').evaluate(el=>el.style.setProperty('--manuscript-sans','"方正锐正黑_GBK", sans-serif'));
   await page.evaluate(()=>document.fonts.ready);
   const {root:dom}=await cdp.send('DOM.getDocument');
   const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:dom.nodeId,selector:'.reader .article-body p.manuscript-paragraph'});
   const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
   assert.ok(fonts.some(f=>f.isCustomFont&&f.glyphCount>0),route+' should render with the downloaded font when Founder is absent');
   await page.screenshot({path:path.join(out,route.endsWith('shantou')?'vol1-shantou-mobile.png':'formal-maocao-mobile.png'),fullPage:true});
 }
 await cdp.detach();
 await visit('#/chronicle');await page.screenshot({path:path.join(out,'home-mobile.png'),fullPage:true});await visit('#/chronicle/event/election');await page.locator('#toc-trigger').click();assert.equal(await page.locator('#reader-toc.open').count(),1);await page.locator('#drawer-backdrop').click({position:{x:370,y:20}});await page.screenshot({path:path.join(out,'article-mobile.png'),fullPage:true});
 await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/admin.html');await page.locator('.stats').waitFor();await page.screenshot({path:path.join(out,'admin-dashboard.png'),fullPage:true});
 for(const space of ['chronicle','people','tables','gazetteers','settings']){await page.locator('[data-space="'+space+'"]').click();await page.locator('#editor,.record-editor').first().waitFor();assert.equal(await page.locator('.empty').count(),0);checks++;}
 await page.locator('[data-space="chronicle"]').click();await page.locator('[data-action=select][data-id=election]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='election');const oldTitle=await page.locator('[data-field=title]').inputValue();await page.locator('[data-field=title]').fill(oldTitle+'（测试草稿）');await waitUntil(()=>page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return (await readState())?.data.events.find(e=>e.id==='election').title.endsWith('（测试草稿）');}));await page.reload();await page.locator('.stats').waitFor();await page.locator('[data-space=chronicle]').click();await page.locator('[data-id=election][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='election');assert.equal(await page.locator('[data-field=title]').inputValue(),oldTitle+'（测试草稿）');await page.locator('[data-field=title]').fill(oldTitle);
 const rich=page.locator('.ql-editor').first();await rich.click();await page.keyboard.press('Control+End');await page.keyboard.type(' E2E_EDIT');await waitUntil(()=>page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return (await readState())?.data.events.find(e=>e.id==='election').body.includes('E2E_EDIT');}));checks++;
 await page.locator('[data-action=preview]').click();await page.locator('#preview-frame').waitFor();const frame=page.frameLocator('#preview-frame');await frame.locator('.reader').waitFor();assert.match(await frame.locator('.reader').innerText(),/E2E_EDIT/);await page.locator('[data-action=close-dialog]').click();
 await page.locator('[data-space=people]').click();await page.locator('[data-id=im][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='im');assert.equal(await page.locator('[data-field=defaultArticleKey]').inputValue(),'biography');const articleBefore=await page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return (await readState()).data.characters.find(c=>c.id==='im').articles.find(a=>a.key==='poems').body;});await page.locator('[data-action=subrecord][data-id=poems]').click();await page.locator('[data-space=dashboard]').click();const articleAfter=await page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return (await readState()).data.characters.find(c=>c.id==='im').articles.find(a=>a.key==='poems').body;});assert.equal(articleAfter,articleBefore,'viewing old poems must not rewrite content');checks++;
 await page.locator('[data-space=settings]').click();await page.locator('[data-action=upload]').click();await page.locator('#upload-file').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==','base64')});await waitUntil(()=>page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return Object.keys((await readState())?.pendingMedia||{}).length===1;}));
 await page.locator('[data-space=chronicle]').click();await page.locator('[data-id=election][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='election');await page.locator('[data-action=insert-media]').first().click();await page.locator('[data-action=pick-media]').last().click();await page.locator('.ql-editor img[data-local-path]').waitFor();assert.ok(await page.locator('.ql-editor img').first().evaluate(img=>img.complete&&img.naturalWidth>0));
 await waitUntil(()=>page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return (await readState()).data.events.find(e=>e.id==='election').body.includes('images/upload-');}));const imageBody=await page.evaluate(async()=>{const {readState}=await import('/assets/store.js');return (await readState()).data.events.find(e=>e.id==='election').body;});assert.ok(!imageBody.includes('data:image'),'image embeds must keep stable published paths');checks++;
 await page.locator('[data-action=preview]').click();await page.frameLocator('#preview-frame').locator('.reader img').waitFor();assert.ok(await page.frameLocator('#preview-frame').locator('.reader img').evaluate(img=>img.complete&&img.naturalWidth>0));await page.locator('[data-action=close-dialog]').click();
 await page.locator('[data-space=people]').click();await page.locator('[data-id=im][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='im');const biographyEditor=page.locator('.editor-rich').filter({hasText:'文章正文'}).locator('.ql-editor');assert.ok(await biographyEditor.locator('[style*=color]').count()>0,'red manuscript text is editable');await biographyEditor.click();await page.keyboard.press('Control+End');await page.keyboard.type(' EDIT_COLOR');await waitUntil(()=>page.evaluate(async()=>{const {readState}=await import('/assets/store.js');const body=(await readState()).data.characters.find(c=>c.id==='im').articles[0].body;return body.includes('EDIT_COLOR')&&body.includes('color:');}));checks++;
 await page.locator('[data-field=generationIds]').selectOption(['gen1','gen2','gen3']);await waitUntil(()=>page.evaluate(async()=>{const {readState}=await import('/assets/store.js');const d=(await readState()).data;return d.generations.find(g=>g.id==='gen3').characterIds.includes('im');}));await page.locator('[data-field=generationIds]').selectOption(['gen1','gen2']);checks++;
 const dlPromise=page.waitForEvent('download');await page.locator('[data-action=backup]').first().click();const dl=await dlPromise,backupPath=path.join(out,'backup-test.json');await dl.saveAs(backupPath);const backup=JSON.parse(fs.readFileSync(backupPath));assert.equal(Object.keys(backup.pendingMedia).length,1);assert.ok(!JSON.stringify(backup).includes('test-token'));checks++;
 await page.locator('[data-space=dashboard]').click();await page.locator('[data-action=import]').first().click();await page.locator('#import-file').setInputFiles(backupPath);await page.locator('[data-action=confirm-import]').click();await page.locator('.stats').waitFor();
 await page.locator('[data-space=chronicle]').click();await page.locator('[data-id=november][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='november');await page.locator('[data-action=delete]').click();assert.match(await page.locator('#dialog').innerText(),/仍被引用/);await page.locator('[data-action=close-dialog]').click();await page.locator('[data-id=vol2][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='vol2');await page.locator('[data-action=move-down]').click();assert.match(await page.locator('#dialog').innerText(),/卷号重排/);await page.locator('[data-action=close-dialog]').click();
 await page.locator('[data-id=election][data-action=select]').click();await page.waitForFunction(()=>document.querySelector('.editor-heading code')?.textContent==='election');await page.screenshot({path:path.join(out,'admin-editor.png'),fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'admin-mobile.png'),fullPage:true});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'admin mobile overflows');
 await page.locator('[data-space=dashboard]').click();await page.locator('.stats').waitFor();await page.route('**/data.json*',route=>route.abort());await page.reload();await page.locator('.stats').waitFor();assert.match(await page.locator('#toast').textContent(),/恢复本机工作区/);await page.unroute('**/data.json*');checks++;
 assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,pageErrors:errors,screenshots:out}));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
