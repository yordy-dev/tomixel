import {chooseOutput} from './helpers/format-controls.mjs';
import {_electron as electron} from 'playwright';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';
const output=path.resolve(`test-results/vertical-recording-${Date.now()}`),profile=path.join(output,'profile');await fs.mkdir(profile,{recursive:true});
await build({entryPoints:['shared/presentation-quality.ts'],outfile:path.join(output,'quality.cjs'),bundle:true,platform:'node',format:'cjs'});
const {presentationExportPlan}=createRequire(import.meta.url)(path.join(output,'quality.cjs'));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{onboardingVersion:5,cameraEnabled:true,micEnabled:true,systemAudio:true,countdown:0,screenFps:30,cameraFps:30,cameraResolution:1080,cameraFrame:'normal',noiseSuppression:false,neuralNoiseSuppression:false,echoCancellation:false,cameraBackground:'none',autoSave:false}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:['--autoplay-policy=no-user-gesture-required']}:{args:['.','--autoplay-policy=no-user-gesture-required']};
const app=await electron.launch({...target,env,chromiumSandbox:true});
try{
 const page=await app.firstWindow();page.setDefaultTimeout(45000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.syntheticAudio=[]; const audio=async(frequency)=>{const context=new AudioContext(),oscillator=context.createOscillator(),gain=context.createGain(),output=context.createMediaStreamDestination();oscillator.frequency.value=frequency;gain.gain.value=.15;oscillator.connect(gain).connect(output);oscillator.start();await context.resume();window.syntheticAudio.push({context,oscillator,gain,output,frequency});const track=output.stream.getAudioTracks()[0],stop=track.stop.bind(track);track.stop=()=>{stop();oscillator.stop();void context.close();};return track;};
  const video=(desktop)=>{const canvas=document.createElement('canvas');canvas.width=desktop?1600:640;canvas.height=desktop?900:480;const paint=()=>{const ctx=canvas.getContext('2d');ctx.fillStyle=desktop?'#174378':'#ffff00';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='white';ctx.fillText(String(performance.now()),20,25);};paint();const timer=setInterval(paint,33),stream=canvas.captureStream(30),track=stream.getVideoTracks()[0],stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();};return stream;};
  navigator.mediaDevices.getUserMedia=async c=>c.video?video(false):new MediaStream([await audio(680)]);
  navigator.mediaDevices.getDisplayMedia=async c=>{const stream=video(true);if(c.audio)stream.addTrack(await audio(330));return stream;};
 });
 await page.reload();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 await page.waitForTimeout(1200);await page.getByRole('button',{name:'Iniciar grabación',exact:true}).click();await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();
 console.log('AUDIO_FIXTURE',await page.evaluate(()=>window.syntheticAudio.map(a=>({frequency:a.frequency,state:a.context.state,track:a.output.stream.getAudioTracks()[0]?.readyState})))); const metrics=[];for(let i=0;i<3;i++){await page.waitForTimeout(700);metrics.push(await app.evaluate(({app})=>app.getAppMetrics().map(m=>({type:m.type,cpu:m.cpu.percentCPUUsage,memory:m.memory.workingSetSize,privateMemory:m.memory.privateBytes}))));}
 await page.getByRole('button',{name:'Pausar',exact:true}).click();await page.waitForTimeout(800);await page.getByRole('button',{name:'Reanudar',exact:true}).click();await page.waitForTimeout(1000);
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').webContents.send('command','camera'));await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').webContents.send('command','mic'));await page.waitForTimeout(1100);
 await page.getByRole('button',{name:'Detener',exact:true}).click();await page.getByRole('heading',{name:'Así quedó tu grabación',exact:true}).waitFor();
 const [recording]=await page.evaluate(()=>window.desktop.library());
 if(!recording.hasSources) { console.log('CAPTURE_DIAGNOSTIC',await page.locator('body').innerText()); }
 assert.ok(recording.hasSources,'The real camera and screen must produce independent tracks');assert.ok(recording.duration>3.5&&recording.duration<7);
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 const sources=await page.evaluate(id=>window.desktop.editorSources(id),recording.id);assert.ok(sources.screen.width>=1280);assert.ok(sources.camera.width>=640);assert.ok(sources.cursor.length>1);assert.equal(sources.cameraBubble?.size,'small');assert.ok(sources.cameraBubble.heightRatio>0&&sources.cameraBubble.heightRatio<.4);assert.deepEqual(sources.cameraBubble,(await page.evaluate(()=>window.desktop.bubblePosition())).cameraBubble);
 const info={};for(const kind of ['main','screen','camera']){const file=kind==='main'?path.join(profile,'videos','.pending',recording.filename):path.join(profile,'videos','.sources',recording.id,`${kind}.${sources.container||'webm'}`);const result=spawnSync(ffmpeg,['-hide_banner','-i',file],{encoding:'utf8',windowsHide:true}).stderr;const match=/Duration: (\d+):(\d+):([\d.]+)/.exec(result);assert.ok(match,kind);info[kind]={duration:Number(match[1])*3600+Number(match[2])*60+Number(match[3]),video:result.split(/\r?\n/).find(s=>s.includes('Video:'))};if(kind==='main')assert.match(result,/Audio: opus/);}
 assert.ok(Math.abs(info.screen.duration-info.main.duration)<.2,'Screen remains aligned');assert.ok(Math.abs(info.camera.duration-info.main.duration)<.2,'Camera remains aligned across pause');
 const cameraFile=path.join(profile,'videos','.sources',recording.id,`camera.${sources.container||'webm'}`);
 const hidden=spawnSync(ffmpeg,['-v','error','-ss',String(recording.duration-.4),'-i',cameraFile,'-frames:v','1','-vf','scale=8:8','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{windowsHide:true});assert.equal(hidden.status,0);assert.ok(hidden.stdout.length===8*8*3&&[...hidden.stdout].every(v=>v<12),'Hiding the camera also hides it in the independent source');
 const originalSize=/ (\d+)x(\d+)/.exec(info.main.video),originalWidth=Number(originalSize?.[1]),originalHeight=Number(originalSize?.[2]);assert.ok(originalWidth&&originalHeight);
 const first=spawnSync(ffmpeg,['-v','error','-ss','0.5','-i',path.join(profile,'videos','.pending',recording.filename),'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{windowsHide:true,maxBuffer:32*1024*1024});assert.equal(first.status,0);let cameraPixels=0;
 for(let y=0;y<originalHeight;y++){let row=0;for(let x=0;x<originalWidth;x++){const at=(y*originalWidth+x)*3;if(first.stdout[at]>180&&first.stdout[at+1]>180&&first.stdout[at+2]<70)row++;}cameraPixels=Math.max(cameraPixels,row);}
 assert.ok(Math.abs(cameraPixels-originalHeight*sources.cameraBubble.heightRatio*(111.2/128))<=4,`Normal frame camera ${cameraPixels} must retain the saved small size including the Normal frame border and portrait margin`);
 await page.evaluate(async()=>{const c=await window.desktop.config();await window.desktop.setSettings({...c.settings,size:'large'});});assert.deepEqual((await page.evaluate(id=>window.desktop.editorSources(id),recording.id)).cameraBubble,sources.cameraBubble,'Later settings cannot resize an existing recording');
 const voice=path.join(profile,'videos','.captions',recording.id,'microphone.webm');assert.ok((await fs.stat(voice)).size>0);
 const volume=(file,frequency,offset=.5,length=.5)=>{const filter=frequency?`bandpass=f=${frequency}:width_type=h:width=30,volumedetect`:'volumedetect',r=spawnSync(ffmpeg,['-hide_banner','-ss',String(offset),'-t',String(length),'-i',file,'-af',filter,'-vn','-f','null','-'],{encoding:'utf8',windowsHide:true}).stderr;return Number(/max_volume: (-?[\d.]+)/.exec(r)?.[1]??'-100');};
 const spectral=(file,frequency)=>{const r=spawnSync(ffmpeg,['-v','error','-ss','0.5','-t','0.5','-i',file,'-vn','-ar','16000','-ac','1','-f','f32le','pipe:1'],{windowsHide:true,maxBuffer:1024*1024});assert.equal(r.status,0);const n=r.stdout.length/4;let real=0,imaginary=0,weight=0;for(let i=0;i<n;i++){const w=.5-.5*Math.cos(2*Math.PI*i/(n-1)),sample=r.stdout.readFloatLE(i*4)*w,phase=2*Math.PI*frequency*i/16000;real+=sample*Math.cos(phase);imaginary+=sample*Math.sin(phase);weight+=w;}return 20*Math.log10(Math.max(1e-9,2*Math.hypot(real,imaginary)/weight));};
 const originalAudio=path.join(profile,'videos','.pending',recording.filename),voiceMic=spectral(voice,680),voiceSystem=spectral(voice,330),mixedMic=spectral(originalAudio,680),mixedSystem=spectral(originalAudio,330),muted=volume(voice,0,recording.duration-.5,.35);
 assert.ok(voiceMic>-35&&mixedMic>-35&&mixedSystem>-45&&mixedSystem>voiceSystem+25,JSON.stringify({voiceMic,voiceSystem,mixedMic,mixedSystem}));assert.ok(voiceSystem<-60,`System tone must not contaminate mic subtitles: ${voiceSystem}`);assert.ok(muted<-50,`Muted mic sidecar stays silent: ${muted}`);

 const decodedVoice=spawnSync(ffmpeg,['-v','error','-i',voice,'-ar','16000','-ac','1','-f','s16le','pipe:1'],{windowsHide:true,maxBuffer:16*1024*1024});assert.equal(decodedVoice.status,0);const voiceDuration=decodedVoice.stdout.length/32000;assert.ok(Math.abs(voiceDuration-info.main.duration)<.15,JSON.stringify({voiceDuration,main:info.main.duration}));
 const main=path.join(profile,'videos','.pending',recording.filename),sound=spawnSync(ffmpeg,['-hide_banner','-i',main,'-af','volumedetect','-vn','-f','null','-'],{encoding:'utf8',windowsHide:true}).stderr;assert.ok(Number(/max_volume: (-?[\d.]+)/.exec(sound)?.[1])>-40,'Original audio stays audible');
 await chooseOutput(page,'vertical');await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');assert.equal(await page.locator('.framing-lane').count(),1);

 const destination=path.join(output,'captura-vertical.mp4');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
 await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
 const exported=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;const edit=(await page.evaluate(()=>window.desktop.library()))[0].format,plan=presentationExportPlan(edit,'1080p',sources);assert.ok(exported.includes(`${plan.width}x${plan.height}`),'Export keeps automatic detail resolution');assert.match(exported,/Audio: aac/);
 assert.deepEqual(errors,[]);await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,recording,sourceSize:sources.screen,cameraSize:sources.camera,cameraBubble:sources.cameraBubble,originalCameraPixels:cameraPixels,voice:{voiceMic,voiceSystem,mixedMic,mixedSystem,muted,voiceDuration},exportPlan:plan,cursorSamples:sources.cursor.length,media:info,metrics},null,2));console.log('PASS synthetic camera/screen through real capture, recorded bubble metadata, pause/resume and original audio:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
