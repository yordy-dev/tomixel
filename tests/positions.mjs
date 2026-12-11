import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';

const output=path.resolve(`test-results/positions-${Date.now()}`),profile=path.join(output,'profile');await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'window-positions.json'),JSON.stringify({main:{x:600,y:230},controller:{x:700,y:350},camera:{x:.5,y:.5}}));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,countdown:3}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:[]}:{args:['.']};
const results=[],errors=[];let app,page;
const pass=(name,details=true)=>{results.push({name,details});console.log('PASS',name);};
const read=async()=>JSON.parse(await fs.readFile(path.join(profile,'window-positions.json'),'utf8'));
const native=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')&&!w.webContents.getURL().includes('#')).getBounds());
const camera=()=>app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel Camera');return w?{id:w.id,bounds:w.getBounds(),visible:w.isVisible()}:null;});
async function launch(){
 app=await electron.launch({...target,env,chromiumSandbox:true});page=await app.firstWindow();page.setDefaultTimeout(25000);page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async c=>{
  if(!c.video)return get(c);const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;const ctx=canvas.getContext('2d');const draw=()=>{ctx.fillStyle='#24ce80';ctx.fillRect(0,0,640,360);};draw();const timer=setInterval(draw,33),stream=canvas.captureStream(30);
  for(const track of stream.getTracks()){const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();};}return stream;
 };window.positionEvents=[];document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(b)window.positionEvents.push(b.getAttribute('aria-label')||b.textContent);},true);});
 await page.reload();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('.preparation-status'));
}
async function drag(dx,dy){
 const points=await app.evaluate(({BrowserWindow,screen},{dx,dy})=>{
  const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')&&!w.webContents.getURL().includes('#')),b=w.getBounds();w.show();w.focus();w.moveTop();
  const start=screen.dipToScreenRect(w,{x:b.x+150,y:b.y+24,width:1,height:1}),end=screen.dipToScreenRect(w,{x:b.x+150+dx,y:b.y+24+dy,width:1,height:1});return {start,end};
 },{dx,dy});
 const r=spawnSync(path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe'),['-NoProfile','-Command',`
 Add-Type 'using System;using System.Runtime.InteropServices;public static class PositionMouse{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);[DllImport("user32.dll")]public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e);}';
 [PositionMouse]::SetCursorPos(${points.start.x},${points.start.y})|Out-Null;Start-Sleep -Milliseconds 80;[PositionMouse]::mouse_event(2,0,0,0,[UIntPtr]::Zero);
 for($i=1;$i -le 12;$i++){[PositionMouse]::SetCursorPos([int](${points.start.x}+(${points.end.x-points.start.x})*$i/12),[int](${points.start.y}+(${points.end.y-points.start.y})*$i/12))|Out-Null;Start-Sleep -Milliseconds 20};Start-Sleep -Milliseconds 120;[PositionMouse]::mouse_event(4,0,0,0,[UIntPtr]::Zero);
 `],{windowsHide:true,encoding:'utf8'});assert.equal(r.status,0,r.stderr);await page.waitForTimeout(250);
}
async function trayRoundTrip(){await page.evaluate(()=>window.desktop.close());await app.evaluate(({app})=>app.emit('second-instance'));await page.waitForTimeout(200);}
try{
 await launch();const initial=await native(),area=await app.evaluate(({screen})=>screen.getPrimaryDisplay().workArea);
 assert.equal(initial.x+initial.width-10,area.x+area.width-32);assert.equal(initial.y+8,area.y+32);assert.equal((await read()).version,2);
 pass('Migración única: Inicio arriba/derecha con margen visual, sin heredar el centro',initial);
 await drag(-220,90);const moved=await native();assert.ok(moved.x<initial.x-100&&moved.y>initial.y+30,JSON.stringify({message:'El arrastre nativo debe mover el panel',initial,moved}));
 const manual=(await read()).views.home;assert.equal(manual.right,area.x+area.width-(moved.x+moved.width-10));assert.equal(manual.top,moved.y+8-area.y);
 pass('Arrastre real de Windows persiste la ubicación manual',moved);
 for(let i=0;i<3;i++){
  await page.getByRole('button',{name:'Ajustes',exact:true}).click();await page.getByRole('heading',{name:'Grabación',exact:true}).waitFor();await page.waitForTimeout(220);
  await trayRoundTrip();await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();assert.deepEqual(await native(),moved);
  await page.locator('.source-card').click();await page.getByRole('heading',{name:'Elige tu escenario'}).waitFor();await trayRoundTrip();await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();assert.deepEqual(await native(),moved);
 }
 pass('Ajustes y selector, cierre a bandeja y regreso no sobrescriben Inicio');
 await page.getByRole('button',{name:'Ajustes',exact:true}).click();await page.getByRole('heading',{name:'Grabación',exact:true}).waitFor();await drag(-80,20);const settings=await native();
 await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();assert.deepEqual(await native(),moved);
 await page.getByRole('button',{name:'Ajustes',exact:true}).click();await page.getByRole('heading',{name:'Grabación',exact:true}).waitFor();assert.deepEqual(await native(),settings);
 await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 pass('Ajustes recuerda su propia ubicación sin mover Inicio');
 await page.evaluate(async()=>{const c=await window.desktop.config();await window.desktop.setSettings({...c.settings,cameraEnabled:true});});
 await page.waitForFunction(async()=>{return (await window.desktop.config()).settings.cameraEnabled;});let bubble;for(let i=0;i<80;i++){bubble=app.windows().find(w=>w.url().endsWith('#bubble'));if(bubble)break;await page.waitForTimeout(100);}assert.ok(bubble);await bubble.locator('[data-camera-video-state="playing"]').waitFor();
 const before=await camera();assert.equal(before.bounds.x+1,area.x+32);assert.equal(area.y+area.height-(before.bounds.y+before.bounds.width-1),32);
 await page.evaluate(()=>window.desktop.moveBubble({x:200,y:-90}));await page.waitForTimeout(200);const small=await camera();
 await page.evaluate(()=>window.desktop.cameraAction('medium'));await bubble.waitForFunction(()=>document.querySelector('.bubble-surface')!=null);await page.waitForTimeout(200);const medium=await camera();
 assert.equal(small.bounds.x,medium.bounds.x);assert.equal(small.bounds.y+small.bounds.width,medium.bounds.y+medium.bounds.width);
 await page.evaluate(()=>window.desktop.cameraAction('fullscreen'));await bubble.locator('.fullscreen-camera').waitFor();await page.evaluate(()=>window.desktop.cameraAction('small'));await page.waitForTimeout(200);assert.deepEqual((await camera()).bounds,small.bounds);
 pass('Círculo visible abajo/izquierda; arrastre, tamaños y pantalla completa conservan su anclaje',small);
 const normalized=await page.evaluate(()=>window.desktop.bubblePosition());assert.ok(normalized.x>0&&normalized.y<1);
 // A synthetic backdrop prevents recording personal desktop contents during this test.
 await app.evaluate(async({BrowserWindow,screen})=>{const b=new BrowserWindow({...screen.getPrimaryDisplay().bounds,title:'Tomixel position fixture',frame:false,show:false,skipTaskbar:true});await b.loadURL('data:text/html,<title>Tomixel position fixture</title><body style="background:%23163048;margin:0">Prueba Tomixel</body>');b.showInactive();const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')&&!w.webContents.getURL().includes('#'));w.show();w.focus();w.moveTop();});
  await page.getByRole('button',{name:'Iniciar grabación',exact:true}).click();await page.getByRole('timer').waitFor();await page.getByRole('button',{name:'Pausar',exact:true}).waitFor({timeout:25000}).catch(async e=>{console.log('RECORDING DIAGNOSTIC',await page.evaluate(()=>({body:document.body.innerText,events:window.positionEvents})));throw e;});
 const controller=await native();assert.equal(controller.x+controller.width-7,area.x+area.width-32,JSON.stringify({controller,area,windows:await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().map(w=>({id:w.id,title:w.getTitle(),bounds:w.getBounds()})))}));assert.equal(controller.y+5,area.y+32);
 await drag(-160,70);const draggedController=await native();assert.notDeepEqual(draggedController,controller);
 await page.getByRole('button',{name:'Más opciones',exact:true}).click();await page.getByRole('menuitem',{name:'Ajustes',exact:true}).click();await page.getByRole('heading',{name:'Audio',exact:true}).waitFor();
 await trayRoundTrip();await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();assert.deepEqual(await native(),draggedController);
 await page.getByRole('button',{name:'Zoom 100%',exact:true}).click();await page.getByRole('button',{name:'Zoom 150%',exact:true}).waitFor();
 const zoom=await native();assert.equal(zoom.x+zoom.width,draggedController.x+draggedController.width);assert.equal(zoom.y,draggedController.y);
 await page.getByRole('button',{name:'Detener',exact:true}).click();await page.getByRole('heading',{name:'Así quedó tu grabación'}).waitFor();
 pass('Controlador independiente, Ajustes durante grabación y zoom respetan el borde elegido',draggedController);
 await app.evaluate(({app})=>app.exit(0));await app.close().catch(()=>{});app=null;
 await launch();assert.deepEqual(await native(),moved);for(let i=0;i<80&&!await camera();i++)await page.waitForTimeout(100);
 assert.deepEqual((await camera()).bounds,small.bounds);assert.deepEqual(errors,[]);pass('Reiniciar restaura Inicio y cámara independientes de la última vista abierta');
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,results,errors},null,2));console.log('PASS positions:',output);
}finally{if(app){await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}}
