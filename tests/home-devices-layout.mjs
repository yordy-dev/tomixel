import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const output=path.resolve(`test-results/home-devices-layout-${Date.now()}`),profile=path.join(output,'profile');
await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{onboardingVersion:5,cameraEnabled:false,micEnabled:false,shortcuts:Object.fromEntries(['record','pause','mic','zoom150','zoom200','cameraSmall','cameraMedium','cameraFullscreen','cameraImage'].map(key=>[key,'']))}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'],env,chromiumSandbox:true}),results=[];
try{
 const page=await app.firstWindow();page.setDefaultTimeout(25000);
 await page.addInitScript(()=>{
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async constraints=>{await new Promise(resolve=>setTimeout(resolve,400));return get(constraints);};
 });
 await page.reload();await page.waitForFunction(()=>document.querySelector('[data-tour="record"]')?.disabled===false);
 assert.equal(await page.evaluate(()=>innerWidth),380);
 for(const theme of ['light','dark']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  await page.waitForTimeout(200);
  for (const name of ['cámara','micrófono']) {
   const choice=page.getByRole('button',{name:`Seleccionar ${name}`,exact:true});
   await page.mouse.move(0,0);
   const resting=await choice.locator('strong').evaluate(element=>getComputedStyle(element).color);
   await choice.hover();
   assert.equal(await choice.locator('strong').evaluate(element=>getComputedStyle(element).color),resting,`${name} cambia de color al pasar el mouse en tema ${theme}`);
  }
  for(const device of ['cámara','cámara','micrófono','micrófono']){
   await page.waitForTimeout(200);
   await page.evaluate(()=>{
    window.homeSamples=[];window.sampleHome=true;
    const sample=()=>{const p=document.querySelector('.recorder-panel');if(p){const f=p.querySelector('.panel-footer').getBoundingClientRect(),r=p.getBoundingClientRect();window.homeSamples.push({height:p.clientHeight,scroll:p.scrollHeight,width:p.clientWidth,scrollWidth:p.scrollWidth,footer:f.bottom,bottom:r.bottom,preparing:p.querySelector('[data-tour="record"]').disabled});}if(window.sampleHome)requestAnimationFrame(sample);};requestAnimationFrame(sample);
   });
   const toggle=page.getByRole('switch',{name:`Activar ${device}`,exact:true}),before=await toggle.getAttribute('aria-checked');
   await toggle.click();
   await page.waitForFunction(({name,before})=>document.querySelector(`[aria-label="${name}"]`)?.getAttribute('aria-checked')!==before,{name:`Activar ${device}`,before});
   await page.waitForFunction(()=>document.querySelector('[data-tour="record"]')?.disabled===false);await page.waitForTimeout(80);
   const samples=await page.evaluate(()=>{window.sampleHome=false;return window.homeSamples;});
   if(before==='false')assert.ok(samples.some(s=>s.preparing),'Debe comprobarse también el estado transitorio');
   const overflow=samples.filter(s=>s.scroll>s.height||s.scrollWidth>s.width||s.footer>s.bottom+1);
   results.push({theme,device,on:before==='false',frames:samples.length,overflow});
  }
 }
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:results.every(r=>!r.overflow.length),results},null,2));
 assert.ok(results.every(r=>!r.overflow.length),JSON.stringify(results.map(r=>({...r,overflow:r.overflow.slice(0,1)}))));console.log('PASS device toggles without home scrolling:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
