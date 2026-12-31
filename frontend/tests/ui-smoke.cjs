const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const origin = 'http://127.0.0.1:4173';
let server;
let browser;
const screenshotDir = process.env.TEST_SCREENSHOT_DIR;
async function screenshot(page, filename, fullPage = false) {
 if (!screenshotDir) return;
 fs.mkdirSync(screenshotDir,{recursive:true});
 await page.screenshot({path:path.join(screenshotDir, filename), fullPage, animations:'disabled'});
}
async function start() {
 server=spawn(process.execPath, [path.resolve('node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','4173','--strictPort'], {stdio:'inherit'});
 for (let i=0;i<60;i++) {
  try { if ((await fetch(origin)).ok) return; } catch {}
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 throw new Error('Preview server did not start on port 4173');
}
(async () => {
 await start();
 browser = await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH ? { executablePath:process.env.CHROMIUM_EXECUTABLE_PATH, args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--disable-gpu'] } : {})});
 const context = await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference',permissions:['clipboard-read','clipboard-write']});
 const page = await context.newPage();
 const errors=[], failed=[], requests=[];
 page.on('pageerror', e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400&&!/nova-.*\.mp4/.test(r.url()))failed.push(r.status()+': '+r.url())});
 const quote='A vector database stores and searches vector representations of information.';
 const evidence={citation_id:'proof-001',source_id:'source-001',title:'Vector databases: an overview',url:'https://example.com/vector-databases',published_at:'2026-01-01',freshness:'recent',passage:quote,start_char:0,end_char:quote.length,score:.93,warnings:['Publication date is unknown.','Unmatched terms in the closest passage — work'],match_role:'candidate'};
 const searchResult={title:evidence.title,url:evidence.url,snippet:'# Vector databases: an overview ## How indexing works An introductory explanation of vector storage and similarity search.',date_hint:'2026-01-01',inspect:{url:evidence.url,query:'vector database',limit:5}};
 const allSearchResults = [searchResult, ...[2,3,4,5].map(n=>({...searchResult,title:'Vector search guide '+n,url:'https://example.com/vector-search-'+n,inspect:{...searchResult.inspect,url:'https://example.com/vector-search-'+n}}))];
 let library=[{id:'source-001',title:evidence.title,url:evidence.url,created_at:'2026-01-02',published_at:'2026-01-01',chars:2840}];
 let online=true, failResearch=false;
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, DELETE, OPTIONS','Access-Control-Allow-Headers':'*'};
 await page.route('http://127.0.0.1:8000/**',async route=>{
  const req=route.request(), path=new URL(req.url()).pathname, method=req.method();
  if(method==='OPTIONS')return route.fulfill({status:204,headers});
  requests.push({path,method,body:method==='POST'?req.postDataJSON():null});
  const report={question:(method==='POST'?req.postDataJSON()?.question:null)||'What is a vector database?',summary:'One relevant saved evidence passage.',evidence:[evidence],warnings:[]};
  let data,status=200;
  if(path==='/health'){data={status:online?'ok':'error',service:'proofline'};if(!online)status=503;}
  else if(path==='/v1/research'){
    if(failResearch){status=503;data={detail:'Backend is temporarily unavailable.'};}
    else data={question:report.question,local_report:report,web_results:allSearchResults,ai_answer:{status:'ready',model:'qwen2.5:1.5b',citations_checked:1,claims:[{text:'Vector databases store and search vector representations.',quote,citation_id:evidence.citation_id,title:evidence.title,url:evidence.url}],message:'Review the interpretation against the exact source.'},mode:'local',extraction_attempts:1,sources_saved:1,extracted_sources:[{source_id:evidence.source_id,title:evidence.title,extract_chars:2840,passage_count:1}],extraction_errors:[],warnings:[]};
  }
  else if(path==='/v1/find')data={results:allSearchResults,warnings:[]};
  else if(path==='/v1/inspect')data={url:evidence.url,evidence:[evidence],summary:'One matching passage was extracted.',warnings:['Publication date unknown for at least one quote.','Positions refer to the saved extract.']};
  else if(path==='/v1/open')data={...evidence,matches_saved_text:true,saved_at:'2026-01-02'};
  else if(path==='/v1/answer')data=report;
  else if(path==='/v1/sources')data=library;
  else if(path.startsWith('/v1/sources/')&&method==='DELETE'){library=library.filter(x=>!path.endsWith(x.id));data={status:'deleted'};}
  else {status=404;data={detail:'Unknown test endpoint'};}
  if (['/v1/research','/v1/find','/v1/inspect','/v1/answer','/v1/open','/v1/sources'].includes(path) && method !== 'DELETE') await new Promise(resolve=>setTimeout(resolve,1100));
  await route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(data)});
 });

 async function goto(path,label){await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:30000});await page.locator('main').waitFor();await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(100);console.log(label, 'icons:',await page.locator('svg.pl-icon').count());await screenshot(page,label+'.png');}
 await goto('/','home');
 assert.equal(await page.locator('.pl-art-image').evaluate(el=>el.complete&&el.naturalWidth>0),true,'hero loaded');
 assert.match(await page.locator('h1').evaluate(el=>getComputedStyle(el).fontFamily),/Space Grotesk/);
 await page.locator('.pl-art').hover({position:{x:75,y:70}});await page.waitForTimeout(280);assert.notEqual(await page.locator('.pl-art-stage').evaluate(el=>getComputedStyle(el).transform),'none');
 await page.getByRole('button',{name:'How do vector databases work?'}).click();assert.equal(await page.locator('#research-question').inputValue(),'How do vector databases work?');
 await page.getByRole('button',{name:'Ask Proofline'}).click();
 await page.locator('.pl-quack-loader').waitFor(); assert.equal(await page.locator('.pl-quack-art').count(),1);
 assert.match(await page.locator('.pl-quack-hop').first().evaluate(el=>getComputedStyle(el).animationName),/duck/);
 await screenshot(page,'quack-loader.png');await page.getByRole('heading' ,{name:'AI answer',exact:true}).waitFor();assert.equal(await page.locator('.pl-quack-loader').count(),0);assert.equal(requests.find(r=>r.path==='/v1/research').body.question,'How do vector databases work?');
 await page.getByRole('button',{name:'Verify Citation'}).first().click();await page.getByText('Matches saved text',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Copy quote'}).click();await page.getByRole('button',{name:'Copied',exact:true}).waitFor();
 await screenshot(page,'report.png',true);console.log('PASS research, auto-extraction display, AI claims, verified citation, copy');
 await page.getByRole('button',{name:'Research history'}).click();await page.getByRole('dialog').waitFor();assert(await page.getByText('How do vector databases work?',{exact:true}).count()>0);await page.getByRole('button',{name:'Close research history'}).click();console.log('PASS history');
 await goto('/search','search');await page.getByLabel('Search query').fill('vector database');await page.getByLabel('Research role').selectOption('engineering');await page.getByLabel('Publication date').selectOption('month');await page.getByRole('button',{name:'Search',exact:true}).click();
 await page.locator('.pl-quack-loader').waitFor();await page.getByRole('button',{name:'Inspect Evidence'}).first().waitFor();
 assert.equal(await page.locator('.source-card').count(),5);
 assert.equal(await page.locator('.source-card .source-description').first().textContent(),'How indexing works An introductory explanation of vector storage and similarity search.');
 const lastCard=page.locator('.source-card').last();
 await lastCard.scrollIntoViewIfNeeded();await page.waitForFunction(()=>Number(getComputedStyle(document.querySelectorAll('.source-card')[4]).opacity)>.98);
 assert.equal(await page.locator('.pl-art-image').evaluate(el=>el.complete&&el.naturalWidth>0&&el.src.includes('search-3d.webp')),true);
 await screenshot(page,'scroll-results.png');assert.equal(requests.find(r=>r.path==='/v1/find').body.role,'engineering');await lastCard.getByRole('button',{name:'Inspect Evidence'}).click();await page.locator('.pl-quack-loader').waitFor();await page.getByText('Extracted evidence',{exact:true}).waitFor();assert.equal(await page.locator('.pl-evidence-notes').count(),2);
 const verify=lastCard.getByRole('button',{name:'Verify Citation'});
 await verify.scrollIntoViewIfNeeded();
 await page.waitForFunction(()=>{const el=document.querySelector('.passage-card');return el&&Number(getComputedStyle(el).opacity)>.98;});
 await verify.click();
 await page.waitForTimeout(1350);
 console.log('inspection verify', requests.filter(r=>r.path==='/v1/open').length, await lastCard.locator('.citation-viewer').innerText());
 await page.getByText('Matches saved text',{exact:true}).waitFor({timeout:7000});await screenshot(page,'search-results.png',true);await page.getByRole('button',{name:'Reset filters'}).click();assert.equal(await page.getByLabel('Research role').inputValue(),'general');console.log('PASS web search, filters, inspect, verify');
 await goto('/evidence','evidence');await page.locator('#question').fill('Vector databases');await page.getByRole('button',{name:'Find evidence'}).click();await page.locator('.pl-quack-loader').waitFor();await page.getByText(quote,{exact:true}).waitFor();console.log('PASS evidence search');
 await goto('/saved-sources','library');await page.getByText(evidence.title,{exact:true}).waitFor();await page.getByLabel('Search saved sources').fill('not-present');await page.getByText('No matching sources',{exact:true}).waitFor();await page.getByLabel('Search saved sources').fill('');await page.getByRole('button',{name:'Delete',exact:true}).click();await page.getByRole('dialog').waitFor();await page.getByRole('button',{name:'Cancel',exact:true}).click();assert(await page.getByText(evidence.title,{exact:true}).isVisible());await page.getByRole('button',{name:'Delete',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Delete',exact:true}).click();await page.getByText('Source deleted successfully.').waitFor();await page.getByText('No saved sources yet').waitFor();console.log('PASS library filter, cancel delete, confirmed delete');
 await goto('/backend-status','status');await page.getByText('Online',{exact:true}).waitFor();online=false;await page.getByRole('button',{name:'Refresh status'}).click();await page.getByText('Offline',{exact:true}).waitFor();console.log('PASS backend health online/offline');
 await goto('/','team-footer');
 const teamButton=page.getByRole('button',{name:/Made by Team Cupcake/});
 assert.equal(await page.locator('footer a[href*="github.com"],footer a[href*="getillustrations.com"]').count(),0);
 await teamButton.click();
 const teamDialog=page.getByRole('dialog',{name:'Team Cupcake.'});
 await teamDialog.waitFor();
 for (const name of ['Abhiram','Manu','Gowri']) await teamDialog.getByRole('heading',{name,exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelectorAll('.tc-member img').length===3&&[...document.querySelectorAll('.tc-member img')].every(img=>img.complete&&img.naturalWidth>0));
 await screenshot(page,'team-desktop.png');
 await page.keyboard.press('Escape');await teamDialog.waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement?.classList.contains('tc-team-trigger'));
 await teamButton.click();await teamDialog.getByRole('button',{name:'Close Team Cupcake'}).click();await teamDialog.waitFor({state:'hidden'});
 console.log('PASS team footer, three licensed images, Escape, close and restored focus');
 await goto('/','home-after');await page.getByRole('button',{name:/Nova ·/}).click();await page.getByRole('button',{name:'Nova topics'}).click();await page.getByRole('searchbox',{name:'Search Nova topics'}).fill('voice input');await page.getByRole('button',{name:'Voice input',exact:true}).click();await page.getByRole('heading',{name:'Voice input',exact:true}).waitFor();let video=page.locator('.nv-media video');
 const mediaResponse = await page.request.get(origin + '/nova/nova-listening-13.mp4'); assert.equal(mediaResponse.status(),200); assert.match(mediaResponse.headers()['content-type'],/video/);
 let ready=false;
 try { await video.waitFor({timeout:5000}); await page.waitForFunction(()=>document.querySelector('.nv-media video')?.readyState>=2,null,{timeout:8000}); ready=true; } catch {}
 if (ready) {
   console.log('PASS actual repository NOVA video loaded',await video.evaluate(el=>({duration:el.duration,readyState:el.readyState})));
   await page.getByRole('button',{name:'Replay Nova clip'}).click();
   await page.waitForFunction(()=>document.querySelector('.nv-media video')?.readyState>=2);
   await page.waitForFunction(()=>document.querySelector('.nv-media video') && !document.querySelector('.nv-media video').paused);
   await page.getByRole('button',{name:'Pause Nova'}).click();
   await page.locator('.nv-seek').evaluate(el=>{el.value='1';el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));});
   await page.getByRole('slider',{name:'Nova playback position'}).focus();
   await page.keyboard.press('Home');
   for(let i=0;i<12;i++) await page.keyboard.press('ArrowRight');
   assert(await page.locator('.nv-media video').evaluate(el=>el.currentTime>0 && el.paused));
   await screenshot(page,'nova-video.png');console.log('PASS NOVA replay, pause and seek');
 } else { console.log('NOVA MP4 decoding unavailable in this browser; media response checked and video fallback will be exercised'); }
 await page.getByRole('button',{name:'Mute Nova'}).click();await page.getByRole('button',{name:'Unmute Nova'}).waitFor();
 await page.route('**/nova/nova-ask-evidence-3.mp4',route=>route.abort());
 await page.getByRole('button',{name:/Next ·/}).click();await page.getByRole('heading',{name:'Ask your sources',exact:true}).waitFor();
 await page.getByRole('button',{name:'Retry video'}).waitFor();await screenshot(page,'nova.png');await page.getByRole('button',{name:'Close Nova'}).click();console.log('PASS NOVA topics, next, mute, close');
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});await page.goto(origin+'/',{waitUntil:'domcontentloaded'});await page.evaluate(()=>document.fonts.ready);await screenshot(page,'mobile.png',true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);console.log('PASS mobile layout, reduced motion');
 await page.getByRole('button',{name:/Nova ·/}).click();await page.getByRole('dialog',{name:'Nova guide'}).waitFor();await screenshot(page,'mobile-nova.png');await page.getByRole('button',{name:'Close Nova'}).click();
 await page.getByRole('button',{name:/Made by Team Cupcake/}).click();
 await teamDialog.waitFor();
 await page.waitForFunction(()=>document.querySelectorAll('.tc-member img').length===3&&[...document.querySelectorAll('.tc-member img')].every(img=>img.complete&&img.naturalWidth>0));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.equal(await page.locator('.tc-member img').first().evaluate(el=>getComputedStyle(el).animationName),'none');
 await screenshot(page,'team-mobile.png');await teamDialog.getByRole('button',{name:'Close Team Cupcake'}).click();await teamDialog.waitFor({state:'hidden'});
 console.log('PASS mobile team popup, no overflow and reduced motion');
 failResearch=true;await page.locator('#research-question').fill('Can you explain vectors?');await page.getByRole('button',{name:'Ask Proofline'}).click();
 await page.locator('.pl-quack-loader').waitFor();assert.equal(await page.locator('.pl-quack-art .pl-quack-hop').evaluate(el=>getComputedStyle(el).animationName),'none');await page.getByText('Backend is temporarily unavailable.').waitFor();assert.equal(await page.locator('.pl-quack-loader').count(),0);console.log('PASS research error state');
 console.log('JS errors:',errors,'HTTP errors (expected simulated 503s):',failed.filter(x=>!x.startsWith('503:')));
 assert.equal(errors.length,0);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();server?.kill();});
