import {chooseOutput} from './helpers/format-controls.mjs';
import {_electron as electron} from 'playwright';
import fs from 'node:fs/promises';import path from 'node:path';import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
const output=path.resolve(`test-results/editor-fit-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID();
await fs.mkdir(path.join(root,'.sources',id),{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
const fixture=(await fs.readdir('test-results')).filter(p=>p.startsWith('vertical-export-')).sort().at(-1);assert.ok(fixture);
for(const name of ['screen','camera'])await fs.copyFile(path.join('test-results',fixture,`${name}.webm`),path.join(root,'.sources',id,`${name}.webm`));
await fs.copyFile(path.join('test-results',fixture,'main.webm'),path.join(root,'recordings',`${id}.webm`));
await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify({version:1,duration:6,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[{time:0,x:0,y:.5},{time:6,x:1,y:.5}]}));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Inspector de prueba',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,cuts:Array.from({length:12},(_,i)=>({start:.1+i*.2,end:.18+i*.2})),createdAt:new Date().toISOString()}]));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,shortcuts:Object.fromEntries(['record','pause','mic','zoom150','zoom200','cameraSmall','cameraMedium','cameraFullscreen','cameraImage'].map(k=>[k,'']))}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true}),results=[],errors=[];
try{
 const page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Inspector de prueba',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);


 const combo=page.getByRole('combobox',{name:'Formato de salida',exact:true});
 const measurements=[];
 async function fits(label){await page.waitForTimeout(100);const value=await page.evaluate(()=>{const main=document.querySelector('.preview-content'),box=selector=>{const el=document.querySelector(selector);if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,height:r.height,width:r.width};};return {window:[innerWidth,innerHeight],client:main.clientHeight,scroll:main.scrollHeight,overflow:main.scrollWidth>main.clientWidth,video:box('.editor-player'),timeline:box('.timeline-editor'),frame:box('.framing-lane'),context:box('.framing-context'),main:box('.preview-content')};});
  assert.ok(value.scroll<=value.client+1,JSON.stringify({label,...value}));assert.equal(value.overflow,false,label);assert.ok(value.timeline.bottom<=value.main.bottom+1,JSON.stringify({label,...value}));assert.ok(value.video.height>=170,JSON.stringify({label,...value}));measurements.push({label,...value});
 }
 assert.equal(await page.locator('.format-output-select select').count(),0,'El selector no debe abrir el menú nativo');
 assert.equal(await page.locator('.format-section-summary .format-miniature').count(),0,'Sin miniatura diminuta en la cabecera');
 await combo.focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await page.waitForFunction(async()=>(await window.desktop.library())[0].format?.output==='vertical');
 await combo.click();await page.keyboard.press('End');await page.keyboard.press('Enter');await page.waitForFunction(async()=>(await window.desktop.library())[0].format?.output==='square');
 await combo.click();await page.keyboard.press('Home');await page.keyboard.press('Escape');assert.equal(await combo.getAttribute('aria-expanded'),'false');assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('role')),'combobox');
 await combo.click();await page.keyboard.press('Tab');assert.equal(await combo.getAttribute('aria-expanded'),'false');
 await combo.click();await page.getByRole('heading',{name:'Así quedó tu grabación'}).click();assert.equal(await combo.getAttribute('aria-expanded'),'false');
 for(const [width,height] of [[1440,860],[1280,720],[1024,768],[760,820]]){
  await app.evaluate(({BrowserWindow},{width,height})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').setSize(width,height),{width,height});await page.waitForFunction(({width,height})=>innerWidth===width&&innerHeight===height,{width,height});
  for(const outputName of ['horizontal','vertical','portrait','square']){
   await chooseOutput(page,outputName);await fits(`${width}x${height}/${outputName}`);
   if(outputName==='horizontal')continue;
   const lane=await page.locator('.framing-lane').boundingBox();await page.mouse.move(lane.x+lane.width*.35,lane.y+15);await page.mouse.down();await page.mouse.move(lane.x+lane.width*.55,lane.y+15,{steps:6});await page.mouse.up();await fits(`${width}x${height}/${outputName}/encuadre seleccionado`);
   await page.locator('.framing-context summary').click();await fits(`${width}x${height}/${outputName}/tiempos exactos`);await page.getByRole('button',{name:'Cerrar selección de encuadre'}).click();
   const track=await page.locator('.visual-timeline').boundingBox();await page.mouse.move(track.x+track.width*.5,track.y+20);await page.mouse.down();await page.mouse.move(track.x+track.width*.7,track.y+20,{steps:6});await page.mouse.up();await fits(`${width}x${height}/${outputName}/corte seleccionado`);await page.getByRole('button',{name:'Cancelar',exact:true}).click();
  }
 }
 assert.deepEqual(errors,[]);
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,measurements},null,2));console.log('PASS editor fit, custom selector and selections:',output);

}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
