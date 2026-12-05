import {_electron as electron} from 'playwright';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';
const output=path.resolve(`test-results/vertical-editor-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID();
await fs.mkdir(path.join(root,'.pending'),{recursive:true});await fs.mkdir(path.join(root,'.sources',id),{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5}}));
const existing=(await fs.readdir('test-results')).filter(p=>p.startsWith('vertical-export-')).sort().at(-1);assert.ok(existing,'Run vertical-export first');
for(const kind of ['screen','camera'])await fs.copyFile(path.join('test-results',existing,`${kind}.webm`),path.join(root,'.sources',id,`${kind}.webm`));
await fs.copyFile(path.join('test-results',existing,'main.webm'),path.join(root,'.pending',`${id}.webm`));
const meta={version:1,duration:6,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[{time:0,x:0,y:.5},{time:2,x:1,y:.5},{time:4,x:0,y:.5},{time:6,x:1,y:.5}]};
await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify(meta));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Vertical de prueba',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,cuts:[],createdAt:new Date().toISOString()}]));
// Saved recordings live in recordings, not .pending.
await fs.mkdir(path.join(root,'recordings'),{recursive:true});await fs.rename(path.join(root,'.pending',`${id}.webm`),path.join(root,'recordings',`${id}.webm`));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true});
try{
 async function waitLibrary(predicate){const until=Date.now()+10000;while(Date.now()<until){const library=await page.evaluate(()=>window.desktop.library());if(predicate(library))return;await new Promise(resolve=>setTimeout(resolve,50));}throw new Error('The library did not reach the expected saved state');}
 const page=await app.firstWindow();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Vertical de prueba',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);await page.getByRole('button',{name:'Formato',exact:true}).click();
 await page.getByRole('button',{name:'Vertical 9:16',exact:true}).click();await page.locator('.vertical-preview-canvas').waitFor();
 await page.waitForFunction(()=>{const c=document.querySelector('.vertical-preview-canvas');return c?.width===720&&c.getContext('2d').getImageData(360,80,1,1).data[0]>150;});
 const lane=page.locator('.framing-lane');await lane.scrollIntoViewIfNeeded();
 async function select(a,b){const r=await lane.boundingBox(),total=await page.locator('.final-video').evaluate(v=>v.duration);await page.mouse.move(r.x+r.width*a/total,r.y+r.height/2);await page.mouse.down();await page.mouse.move(r.x+r.width*b/total,r.y+r.height/2,{steps:10});await page.mouse.up();}
 await select(1,2);await page.locator('.framing-context').getByRole('button',{name:'Seguir',exact:true}).click();
 await waitLibrary(([r])=>r.format?.ranges.length===1);
 const first=await page.evaluate(()=>window.desktop.library());assert.equal(first[0].format.ranges[0].mode,'follow');assert.ok(Math.abs(first[0].format.ranges[0].start-1)<.06);
 await page.getByRole('button',{name:'Deshacer encuadre',exact:true}).click();await waitLibrary(([r])=>r.format?.ranges.length===0);
 await select(2,1);await page.locator('.framing-context').getByRole('button',{name:'Fijo',exact:true}).click();
 await page.locator('.framing-handle.end').focus();await page.keyboard.press('ArrowRight');
 await waitLibrary(([r])=>(r.format?.ranges[0]?.end||0)>2.01);
 await page.locator('.framing-context summary').click();const exact=page.locator('.framing-times input').nth(1);await exact.fill('2.5');await exact.press('Enter');
 await waitLibrary(([r])=>Math.abs((r.format?.ranges[0]?.end||0)-2.5)<.06);
 await page.getByRole('button',{name:'Formato',exact:true}).click();await page.getByRole('button',{name:'Usar original',exact:true}).click();assert.equal(await lane.count(),0);assert.equal(await page.locator('.vertical-preview-canvas').count(),0);
 await page.getByRole('button',{name:'Vertical 9:16',exact:true}).click();await page.locator('.framing-lane').waitFor();assert.equal((await page.evaluate(()=>window.desktop.library()))[0].format.ranges.length,1);
 await page.getByRole('button',{name:'50 / 50',exact:true}).click();await page.getByRole('button',{name:'Cerrar formato',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.height===1280);
 const destination=path.join(output,'vertical.mp4');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
 await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
 const probe=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;assert.match(probe,/1080x1920/);assert.match(probe,/Audio: aac/);
 const library=await page.evaluate(()=>window.desktop.library());assert.equal(library[0].format.cameraShare,50);assert.equal(library[0].format.output,'vertical');
 await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Reproducir Vertical de prueba',exact:true}).click();await page.locator('.vertical-preview-canvas').waitFor();
 assert.equal(await page.locator('.framing-segment.custom').count(),1);assert.deepEqual(errors,[]);
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,tests:['real sources','canvas preview','drag and reverse drag','undo','keyboard resize','horizontal toggle','persistent intervals','50/50','real MP4 1080x1920 with audio','reopen']},null,2));console.log('PASS vertical editor flow:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
