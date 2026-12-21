import {chooseOutput} from './helpers/format-controls.mjs';
import {_electron as electron} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const output=path.resolve(`test-results/editor-workspace-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID();
await fs.mkdir(path.join(root,'.sources',id),{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
const fixture=(await fs.readdir('test-results')).filter(p=>p.startsWith('vertical-export-')).sort().at(-1);assert.ok(fixture);
for(const name of ['screen','camera'])await fs.copyFile(path.join('test-results',fixture,`${name}.webm`),path.join(root,'.sources',id,`${name}.webm`));
await fs.copyFile(path.join('test-results',fixture,'main.webm'),path.join(root,'recordings',`${id}.webm`));
await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify({version:1,duration:6,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[{time:0,x:0,y:.5},{time:6,x:1,y:.5}]}));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Prueba del editor',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,format:{output:'original',cameraShare:30,base:'fit',ranges:[],captionsEnabled:false},cuts:[{start:.25,end:.5}],createdAt:new Date().toISOString()}]));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,shortcuts:Object.fromEntries(['record','pause','mic','zoom150','zoom200','cameraSmall','cameraMedium','cameraFullscreen','cameraImage'].map(k=>[k,'']))}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true}),results=[],errors=[];
try{
 const page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Prueba del editor',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 console.log('OS reduced motion:',await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
 assert.equal(await page.locator('.preview-workspace').count(),1,'Formato debe convivir con el video en un espacio reservado');
 await page.evaluate(()=>{window.workspaceMaster=document.querySelector('.final-video');window.workspaceMaster.currentTime=1;});
 const nativeBounds=await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')).getBounds());
 await page.getByRole('region',{name:'Formato de salida',exact:true}).waitFor();await page.waitForTimeout(250);
 const boxes=()=>page.evaluate(()=>{const v=document.querySelector('.editor-player').getBoundingClientRect(),p=document.querySelector('.format-panel').getBoundingClientRect();return {video:{left:v.left,right:v.right,top:v.top,bottom:v.bottom},panel:{left:p.left,right:p.right,top:p.top,bottom:p.bottom},width:innerWidth};});
 let b=await boxes();assert.ok(b.panel.left>=b.video.right-1,JSON.stringify(b));
 assert.deepEqual(await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')).getBounds()),nativeBounds);
 await page.locator('.editor-player').hover();await page.getByRole('button',{name:'Reproducir o pausar',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.final-video').paused);
 assert.equal(await page.locator('.format-panel').isVisible(),true);
 await chooseOutput(page,'vertical');await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');
 assert.equal(await page.evaluate(()=>document.querySelector('.final-video')===window.workspaceMaster),true,'Abrir Formato y elegir diseño no debe remontar el video');
 await page.locator('.final-video').evaluate(v=>v.pause());
 for(const name of ['Horizontal 16:9','Vertical 9:16','Retrato 4:5','Cuadrado 1:1']){
  await chooseOutput(page,{'Horizontal 16:9':'horizontal','Vertical 9:16':'vertical','Retrato 4:5':'portrait','Cuadrado 1:1':'square'}[name]);
  if(name==='Horizontal 16:9'){const design=page.getByRole('button',{name:'Diseño',exact:true});if(await design.getAttribute('aria-expanded')!=='true')await design.click();await page.getByRole('button',{name:'Presentación',exact:true}).click();}
  const panel=page.getByRole('region',{name:'Formato de salida',exact:true});
  assert.equal(await panel.getByText('Salida MP4',{exact:true}).count(),0);assert.equal(await panel.getByRole('button',{name:'Usar original',exact:true}).count(),0);
  assert.equal(await panel.getByLabel('Texto de presentación').count(),0);assert.equal(await panel.getByText('Texto opcional',{exact:true}).count(),0);
 }
 assert.deepEqual((await page.evaluate(()=>window.desktop.library()))[0].cuts,[{start:.25,end:.5}]);
 results.push('Panel lateral sin superposición; reproducción, DOM del video y limpieza de los cuatro formatos conservados');
 const zoomGeometry=[],normalWidth=await page.evaluate(()=>innerWidth);
 for(const zoom of [1,1.25,1.5]){
  await app.evaluate(({BrowserWindow},value)=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')).webContents.setZoomFactor(value),zoom);
  await page.waitForFunction(width=>Math.abs(innerWidth-width)<=1,normalWidth/zoom);
  await page.waitForTimeout(250);
  const geometry=await page.evaluate(()=>({player:document.querySelector('.editor-player').clientHeight,inspector:document.querySelector('.format-popover').clientHeight}));
  assert.ok(geometry.player>=250&&geometry.inspector>=200,JSON.stringify({zoom,geometry}));
  await page.locator('.visual-timeline').scrollIntoViewIfNeeded();
  assert.ok(await page.locator('.visual-timeline').evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('.visual-timeline')===el;}));
  zoomGeometry.push({zoom,...geometry});
 }
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')).webContents.setZoomFactor(1));
 await page.locator('.preview-content').evaluate(el=>{el.scrollTop=0;});
 results.push('Video, inspector y línea de tiempo accesibles a 100 %, 125 % y 150 %');
 for(const width of [736,360]){
  await app.evaluate(({BrowserWindow},width)=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html'));w.setMinimumSize(320,400);w.setSize(width,820);},width);await page.waitForFunction(width=>innerWidth===width,width);await page.waitForTimeout(300);b=await boxes();
  assert.ok(b.panel.top>=b.video.bottom-1,JSON.stringify(b));assert.ok(b.panel.left>=0&&b.panel.right<=width+1,JSON.stringify(b));
 }
 await page.keyboard.press('Escape');await page.waitForTimeout(250);assert.equal(await page.locator('.format-panel').isVisible(),true);

 results.push('Inspector integrado en ventanas estrechas; Escape conserva el panel');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('.editor-player').evaluate(el=>{el.blur();document.activeElement?.blur();el.dispatchEvent(new MouseEvent('mouseleave',{bubbles:true}));});
 await page.mouse.move(2,2);await page.waitForTimeout(300);
 const player=page.locator('.editor-player');await player.scrollIntoViewIfNeeded();const r=await player.boundingBox();assert.ok(r);
 await page.mouse.move(r.x+r.width/2,r.y+r.height/2);
 const entrance=await page.evaluate(async()=>{const e=document.querySelector('.player-overlay'),a=[];for(let i=0;i<16;i++){a.push(Number(getComputedStyle(e).opacity));await new Promise(requestAnimationFrame);}return a;});
 assert.ok(entrance.some(x=>x>0&&x<1),JSON.stringify({entrance}));
 await page.mouse.move(2,2);
 const exit=await page.evaluate(async()=>{const e=document.querySelector('.player-overlay'),a=[];for(let i=0;i<16;i++){a.push(Number(getComputedStyle(e).opacity));await new Promise(requestAnimationFrame);}return a;});
 assert.ok(exit.some(x=>x>0&&x<1),JSON.stringify({exit}));results.push('Entrada y salida de controles con opacidades intermedias, sin saltos instantáneos');
 await page.emulateMedia({reducedMotion:'reduce'});await player.hover();
 const accessible=await page.locator('.player-overlay').first().evaluate(el=>({duration:getComputedStyle(el).transitionDuration,transform:getComputedStyle(el).transform}));
 assert.ok(accessible.duration.includes('0.12s'),JSON.stringify(accessible));assert.equal(accessible.transform,'none');results.push('Movimiento reducido conserva un desvanecido breve sin desplazamiento');
 assert.deepEqual(errors,[]);await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,results,zoomGeometry,entrance,exit},null,2));console.log('PASS editor workspace:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
