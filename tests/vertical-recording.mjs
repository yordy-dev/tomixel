import {_electron as electron} from 'playwright';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';
const output=path.resolve(`test-results/vertical-recording-${Date.now()}`),profile=path.join(output,'profile');await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{onboardingVersion:5,cameraEnabled:true,micEnabled:true,systemAudio:false,countdown:0,screenFps:30,cameraFps:30,cameraResolution:1080,noiseSuppression:false,neuralNoiseSuppression:false,echoCancellation:false,cameraBackground:'none',autoSave:false}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:['--autoplay-policy=no-user-gesture-required']}:{args:['.','--autoplay-policy=no-user-gesture-required']};
const app=await electron.launch({...target,env,chromiumSandbox:true});
try{
 const page=await app.firstWindow();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  navigator.mediaDevices.getUserMedia=async c=>{
   if(!c.audio)return get(c);
   const context=new AudioContext(),oscillator=context.createOscillator(),gain=context.createGain(),output=context.createMediaStreamDestination();
   oscillator.frequency.value=680;gain.gain.value=.15;oscillator.connect(gain).connect(output);oscillator.start();await context.resume();
   output.stream.getTracks().forEach(track=>{const stop=track.stop.bind(track);track.stop=()=>{stop();oscillator.stop();void context.close();};});return output.stream;
  };
 });
 await page.reload();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 await app.evaluate(async({BrowserWindow,screen})=>{const w=new BrowserWindow({...screen.getPrimaryDisplay().bounds,frame:false,show:false,skipTaskbar:true,webPreferences:{sandbox:true}});await w.loadURL('data:text/html,<title>Vertical recording test</title><body style="margin:0;background:%23294a65;color:white;font:32px Arial"><p>Prueba de grabación</p><div id="m" style="width:60px;height:60px;background:coral"></div><script>let x=0;setInterval(()=>{document.getElementById("m").style.marginLeft=((x++*15)%1200)+"px"},33)</script>');w.showInactive();BrowserWindow.getAllWindows().find(x=>x.getTitle()==='Tomixel')?.show();});
 await page.waitForTimeout(1200);await page.getByRole('button',{name:'Iniciar grabación',exact:true}).click();await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();
 const metrics=[];for(let i=0;i<3;i++){await page.waitForTimeout(700);metrics.push(await app.evaluate(({app})=>app.getAppMetrics().map(m=>({type:m.type,cpu:m.cpu.percentCPUUsage,memory:m.memory.workingSetSize,privateMemory:m.memory.privateBytes}))));}
 await page.getByRole('button',{name:'Pausar',exact:true}).click();await page.waitForTimeout(800);await page.getByRole('button',{name:'Reanudar',exact:true}).click();await page.waitForTimeout(1000);
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').webContents.send('command','camera'));await page.waitForTimeout(1100);
 await page.getByRole('button',{name:'Detener',exact:true}).click();await page.getByRole('heading',{name:'Así quedó tu grabación',exact:true}).waitFor();
 const [recording]=await page.evaluate(()=>window.desktop.library());
 if(!recording.hasSources) { console.log('CAPTURE_DIAGNOSTIC',await page.locator('body').innerText()); }
 assert.ok(recording.hasSources,'The real camera and screen must produce independent tracks');assert.ok(recording.duration>3.5&&recording.duration<7);
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 const sources=await page.evaluate(id=>window.desktop.editorSources(id),recording.id);assert.ok(sources.screen.width>=1280);assert.ok(sources.camera.width>=640);assert.ok(sources.cursor.length>1);
 const info={};for(const kind of ['main','screen','camera']){const file=kind==='main'?path.join(profile,'videos','.pending',recording.filename):path.join(profile,'videos','.sources',recording.id,`${kind}.${sources.container||'webm'}`);const result=spawnSync(ffmpeg,['-hide_banner','-i',file],{encoding:'utf8',windowsHide:true}).stderr;const match=/Duration: (\d+):(\d+):([\d.]+)/.exec(result);assert.ok(match,kind);info[kind]={duration:Number(match[1])*3600+Number(match[2])*60+Number(match[3]),video:result.split(/\r?\n/).find(s=>s.includes('Video:'))};if(kind==='main')assert.match(result,/Audio: opus/);}
 assert.ok(Math.abs(info.screen.duration-info.main.duration)<.2,'Screen remains aligned');assert.ok(Math.abs(info.camera.duration-info.main.duration)<.2,'Camera remains aligned across pause');
 const cameraFile=path.join(profile,'videos','.sources',recording.id,`camera.${sources.container||'webm'}`);
 const hidden=spawnSync(ffmpeg,['-v','error','-ss',String(recording.duration-.4),'-i',cameraFile,'-frames:v','1','-vf','scale=8:8','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{windowsHide:true});assert.equal(hidden.status,0);assert.ok(hidden.stdout.length===8*8*3&&[...hidden.stdout].every(v=>v<12),'Hiding the camera also hides it in the independent source');
 const main=path.join(profile,'videos','.pending',recording.filename),sound=spawnSync(ffmpeg,['-hide_banner','-i',main,'-af','volumedetect','-vn','-f','null','-'],{encoding:'utf8',windowsHide:true}).stderr;assert.ok(Number(/max_volume: (-?[\d.]+)/.exec(sound)?.[1])>-40,'Original audio stays audible');
 await page.getByRole('button',{name:'Formato',exact:true}).click();await page.getByRole('button',{name:'Vertical 9:16',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.width===720);assert.equal(await page.locator('.framing-lane').count(),1);
 await page.getByRole('button',{name:'Cerrar formato',exact:true}).click();
 const destination=path.join(output,'captura-vertical.mp4');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
 await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
 const exported=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;assert.match(exported,/1080x1920/);assert.match(exported,/Audio: aac/);
 assert.deepEqual(errors,[]);await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,recording,sourceSize:sources.screen,cameraSize:sources.camera,cursorSamples:sources.cursor.length,media:info,metrics},null,2));console.log('PASS real camera/screen capture, auxiliary tracks, pause/resume, timeline alignment and original audio:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
