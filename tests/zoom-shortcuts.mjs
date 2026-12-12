import {_electron as electron} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';
const output=path.resolve(`test-results/zoom-shortcuts-${Date.now()}`),profile=path.join(output,'profile');await fs.mkdir(profile,{recursive:true});
const personal=JSON.parse(await fs.readFile(path.join(process.env.APPDATA,'local-recorder/settings.json'),'utf8'));
const shortcuts=personal.settings.shortcuts;assert.ok(shortcuts.zoom150&&shortcuts.zoom200);
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,systemAudio:false,onboardingVersion:5,countdown:0,cursorEffects:false,screenFps:30,shortcuts}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true}),samples=[];let start;
const powershell=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
function keys(accelerator){
 const parts=accelerator.split('+'),last=parts.pop(),modifiers=parts.map(x=>({Alt:18,Control:17,Ctrl:17,CommandOrControl:17,Shift:16}[x]));
 assert.ok(last.length===1&&modifiers.every(Boolean));
 const key=last.toUpperCase().charCodeAt(0),down=[...modifiers,key].map(k=>`[ZoomKeys]::keybd_event(${k},0,0,[UIntPtr]::Zero);`).join(''),up=[key,...modifiers.reverse()].map(k=>`[ZoomKeys]::keybd_event(${k},0,2,[UIntPtr]::Zero);`).join('');
 const result=spawnSync(powershell,['-NoProfile','-Command',`Add-Type 'using System;using System.Runtime.InteropServices;public static class ZoomKeys{[DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e);}';${down}Start-Sleep -Milliseconds 80;${up}`],{windowsHide:true,encoding:'utf8'});assert.equal(result.status,0,result.stderr);
}
async function moveCursor(fraction){
 const point=await app.evaluate(({screen,BrowserWindow},fraction)=>{const b=screen.getPrimaryDisplay().bounds,w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')&&!w.webContents.getURL().includes('#'));return screen.dipToScreenRect(w,{x:Math.round(b.x+b.width*fraction),y:Math.round(b.y+b.height*.5),width:1,height:1});},fraction);
 const r=spawnSync(powershell,['-NoProfile','-Command',`Add-Type 'using System.Runtime.InteropServices;public static class ZoomCursor{[DllImport("user32.dll")]public static extern bool SetCursorPos(int x,int y);}';[ZoomCursor]::SetCursorPos(${point.x},${point.y})|Out-Null`],{windowsHide:true,encoding:'utf8'});assert.equal(r.status,0,r.stderr);
}
function frames(file){
 // Decode sequentially: WebM input seeking must not bias a zoom assertion.
 const r=spawnSync(ffmpeg,['-v','error','-i',file,'-vf','fps=4,scale=800:450,crop=800:2:0:224,format=gray','-f','rawvideo','pipe:1'],{windowsHide:true,maxBuffer:8*1024*1024});assert.equal(r.status,0,r.stderr.toString());assert.ok(r.stdout.length>=1600);
 const result=[];for(let offset=0;offset+1600<=r.stdout.length;offset+=1600){const row=r.stdout.subarray(offset,offset+800),locations=[];for(let x=2;x<798;x++)if((row[x]>128)!==(row[x-1]>128)&&(!locations.length||x-locations.at(-1)>24))locations.push(x);result.push({time:result.length/4,edges:locations.length,row:[...row]});}return result;
}
function verifyRecording(file){
 const measured=frames(file),counts=measured.slice(0,10).map(s=>s.edges).filter(n=>n>=16&&n<=24).sort((a,b)=>a-b);assert.ok(counts.length,'El fondo debe verse antes del zoom');const baseline=counts[Math.floor(counts.length/2)],phases=[];let offset=0;
 for(const zoom of [100,150,100,200,100]){const expected=baseline*100/zoom;let found=-1;for(let i=offset;i<measured.length-1;i++)if(Math.abs(measured[i].edges-expected)<=2&&Math.abs(measured[i+1].edges-expected)<=2){found=i;break;}assert.ok(found>=0,JSON.stringify({file,zoom,expected,offset,frames:measured.map(s=>s.edges)}));phases.push({zoom,start:found/4});offset=found+2;}
 const panned=measured.filter(s=>s.time>=phases[1].start&&s.time<phases[2].start&&Math.abs(s.edges-baseline/1.5)<=2);assert.ok(panned.some(s=>s.row.filter((value,i)=>Math.abs(value-panned[0].row[i])>32).length>120),'El encuadre ampliado debe acompañar el desplazamiento del cursor');
 return {phases,frames:measured.map(({row,...s})=>s)};
}
try{
 const page=await app.firstWindow();page.setDefaultTimeout(30000);await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();await page.waitForFunction(()=>!document.querySelector('.preparation-status'));
 const config=await page.evaluate(()=>window.desktop.config());assert.ok(!config.shortcutErrors.includes(shortcuts.zoom150)&&!config.shortcutErrors.includes(shortcuts.zoom200),JSON.stringify(config.shortcutErrors));
 await app.evaluate(async({BrowserWindow,screen})=>{const b=screen.getPrimaryDisplay().bounds,w=new BrowserWindow({...b,frame:false,show:false,skipTaskbar:true,title:'Zoom fixture'});await w.loadURL('data:text/html,<title>Zoom fixture</title><body style="margin:0;width:100vw;height:100vh;background:repeating-linear-gradient(to right,%2313253a 0px,%2313253a 80px,%23e8edf3 80px,%23e8edf3 160px)"></body>');w.showInactive();const main=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html')&&!w.webContents.getURL().includes('#'));main.show();main.focus();});
 await page.getByRole('button',{name:'Iniciar grabación',exact:true}).click();await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();start=Date.now();
 await moveCursor(.2);
 for(const [key,zoom] of [[null,100],[shortcuts.zoom150,150],[shortcuts.zoom150,100],[shortcuts.zoom200,200],[shortcuts.zoom200,100]]){
  if(key)keys(key);await page.getByRole('button',{name:`Zoom ${zoom}%`,exact:true}).waitFor();await page.waitForTimeout(700);samples.push({zoom,time:(Date.now()-start)/1000});await page.waitForTimeout(250);
  if(zoom===150){await moveCursor(.8);await page.waitForTimeout(700);samples.push({zoom,time:(Date.now()-start)/1000,panned:true});}
 }
 await page.getByRole('button',{name:'Detener',exact:true}).click();await page.getByRole('heading',{name:'Así quedó tu grabación'}).waitFor();
 const take=(await page.evaluate(()=>window.desktop.library()))[0],file=path.join(profile,'videos','.pending',take.filename);
 const webm=verifyRecording(file),destination=path.join(output,'zoom.mp4');
 await app.evaluate(({dialog},destination)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:destination});},destination);
 await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
 const mp4=verifyRecording(destination);
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,shortcuts,samples,webm,mp4},null,2));console.log('PASS real keyboard shortcuts, controller, WebM and MP4 zoom:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
