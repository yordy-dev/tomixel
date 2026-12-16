import {_electron as electron} from 'playwright';
import {chooseOutput} from './helpers/format-controls.mjs';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';
const output=path.resolve(`test-results/captions-editor-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID(),sources=path.join(root,'.sources',id),sidecar=path.join(root,'.captions',id);
await fs.mkdir(sources,{recursive:true});await fs.mkdir(sidecar,{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
const run=args=>{const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{windowsHide:true,maxBuffer:32*1024*1024});assert.equal(r.status,0,r.stderr.toString());return r.stdout;};
try{await fs.access('test-results/subtitles-spanish.wav');}catch{const sample=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-File','tests/helpers/spanish-speech.ps1','-Destination',path.resolve('test-results/subtitles-spanish.wav')],{windowsHide:true,encoding:'utf8'});assert.equal(sample.status,0,sample.stderr);}
run(['-i','test-results/subtitles-spanish.wav','-af','adelay=2000:all=1,apad=whole_dur=9','-t','9','-c:a','libopus',path.join(sidecar,'microphone.webm')]);
await fs.writeFile(path.join(sidecar,'voice.json'),JSON.stringify({version:1,size:(await fs.stat(path.join(sidecar,'microphone.webm'))).size}));
run(['-f','lavfi','-i','color=c=0x174378:s=960x540:r=30:d=9','-c:v','libvpx','-deadline','realtime',path.join(sources,'screen.webm')]);
run(['-f','lavfi','-i','color=c=yellow:s=640x480:r=30:d=9','-c:v','libvpx','-deadline','realtime',path.join(sources,'camera.webm')]);
run(['-i',path.join(sources,'screen.webm'),'-i',path.join(sidecar,'microphone.webm'),'-map','0:v','-map','1:a','-c','copy',path.join(root,'recordings',`${id}.webm`)]);
await fs.writeFile(path.join(sources,'sources.json'),JSON.stringify({version:1,duration:9,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[]}));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Prueba de subtítulos',filename:`${id}.webm`,duration:9,size:100000,saved:true,hasSources:true,format:{output:'horizontal',cameraShare:30,base:'fit',ranges:[],horizontal:{design:'esencial',position:'bottom-left',background:{preset:'tiza',colors:['#fafafa','#d9dde2'],angle:130},title:'Título guardado',backgrounds:{presentacion:{preset:'tiza',colors:['#fafafa','#d9dde2'],angle:130}}}},createdAt:new Date().toISOString(),cuts:[]}]));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:20,captureResolution:'1080p'}}));
await build({entryPoints:['shared/captions.ts'],bundle:true,platform:'browser',format:'iife',globalName:'CaptionModel',outfile:path.join(output,'caption-model.js')});
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1',LOCAL_RECORDER_SPEECH_CACHE:path.resolve('test-results/speech-models')};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:[]}:{args:['.']};
const app=await electron.launch({...target,env,chromiumSandbox:true});const results={passed:false,events:[],exports:[]};
try{
 results.application=await app.evaluate(({app})=>({packaged:app.isPackaged,version:app.getVersion()}));if(process.env.TOMIXEL_EXECUTABLE){assert.equal(results.application.packaged,true);assert.equal(results.application.version,JSON.parse(await fs.readFile('package.json','utf8')).version);}
 const page=await app.firstWindow();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Prueba de subtítulos',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 await page.evaluate((await fs.readFile(path.join(output,'caption-model.js'),'utf8'))+';window.CaptionModel=CaptionModel;');
 await page.evaluate(()=>{window.captionEvents=[];window.desktop.onCaptions(s=>window.captionEvents.push({phase:s.phase,percent:s.percent,message:s.message}));});
 await page.getByRole('button',{name:'Presentación',exact:true}).click();
 // Exporting before completion asks explicitly, rather than silently omitting captions.
 await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByRole('dialog',{name:'Los subtítulos aún no están listos'}).waitFor();await page.getByRole('button',{name:'Seguir esperando',exact:true}).click();
 let recognized;for(let attempt=0;attempt<600;attempt++){recognized=await page.evaluate(id=>window.desktop.captions(id),id);if(['ready','empty','error'].includes(recognized.phase))break;await page.waitForTimeout(300);}results.events=await page.evaluate(()=>window.captionEvents);console.log('ASR_STATE',JSON.stringify({state:recognized,events:results.events}));
 assert.equal(recognized.phase,'ready',JSON.stringify(recognized));assert.equal(recognized.source,'microphone');assert.ok(recognized.document.cues.length);assert.ok(recognized.document.cues[0].start>=1.5,'Initial silence retains original timestamps');assert.match(recognized.document.cues.map(c=>c.text).join(' '),/funci[oó]n/i);results.recognized=recognized.document;
 await page.getByRole('button',{name:'Subtítulos',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Editar texto',exact:true}).count(),0);
 const original=recognized.document.cues[0],word=original.words[2];assert.ok(word,'Native word timestamps must exist');
 await page.locator('.final-video').evaluate((v,t)=>{v.pause();v.currentTime=t;},word.start+.01);await page.waitForTimeout(400);
 await page.getByRole('button',{name:'Editar subtítulo en el video',exact:true}).click();
 const first=page.getByRole('textbox',{name:'Texto del subtítulo en el video',exact:true}),prefix=original.text;
 assert.equal(await first.inputValue(),prefix);await first.fill('Saludos a Tomixel. '+original.words.slice(3).map(w=>w.text).join(' '));await first.press('Enter');
 let partial;for(let i=0;i<100;i++){partial=(await page.evaluate(id=>window.desktop.captions(id),id)).document;if(partial.cues[0].text.startsWith('Saludos a Tomixel.'))break;await page.waitForTimeout(100);}
 assert.equal(partial.cues[0].text,'Saludos a Tomixel. '+original.words.slice(3).map(w=>w.text).join(' '));assert.equal(await page.locator('.final-video').evaluate(v=>v.paused),true);
 await page.getByRole('button',{name:'Editar subtítulo en el video',exact:true}).click();await first.fill('Cambio cancelado');await first.press('Escape');assert.equal((await page.evaluate(id=>window.desktop.captions(id),id)).document.cues[0].text,partial.cues[0].text);
 await page.getByRole('button',{name:'Editar subtítulo en el video',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Frase completa',exact:true}).count(),0);
 const corrected='Bienvenidos a Tomixel. Aquí explicamos una función y su gráfica.';await first.fill(corrected);await first.press('Enter');
 for(let i=0;i<100;i++){if((await page.evaluate(id=>window.desktop.captions(id),id)).document?.cues[0].text===corrected)break;await page.waitForTimeout(100);}
 let state=await page.evaluate(id=>window.desktop.captions(id),id);assert.ok(state.document.revision>=2);
 async function ink(time){
  await page.locator('.final-video').evaluate((v,t)=>{v.pause();v.currentTime=t;},time);await page.waitForTimeout(350);
  return page.locator('.vertical-preview-canvas').evaluate(c=>{
   const format=window.currentCaptionFormat,z=window.CaptionModel.captionZone(format,c.width),data=c.getContext('2d').getImageData(Math.floor(z.x),Math.floor(z.y),Math.floor(z.width),Math.floor(z.height)).data;let count=0;const white=window.CaptionModel.captionColor(format)==='#ffffff';for(let i=0;i<data.length;i+=4)if(white?data[i]>210&&data[i+1]>210&&data[i+2]>210:data[i]<90&&data[i+1]<90&&data[i+2]<90)count++;return {count,width:c.width,height:c.height,zone:z};
  });
 }
 await page.evaluate(async id=>{window.currentCaptionFormat=(await window.desktop.library()).find(r=>r.id===id).format;},id);
 const silence=await ink(.5),speaking=await ink(state.document.cues[0].start+.4);assert.ok(silence.count<10,JSON.stringify(silence));assert.ok(speaking.count>100,JSON.stringify(speaking));results.preview={silence,speaking};
 // Hide/re-enable reuses edited text and preserves the stored title and geometry.
 await page.getByRole('switch',{name:'Mostrar subtítulos'}).click();assert.equal(await page.getByRole('switch',{name:'Mostrar subtítulos'}).getAttribute('aria-checked'),'false');const titleInk=await ink(.5);assert.ok(titleInk.count>100,'The saved title reappears when captions are hidden');await page.getByRole('switch',{name:'Mostrar subtítulos'}).click();
 await page.waitForTimeout(350);state=await page.evaluate(id=>window.desktop.captions(id),id);assert.equal(state.document.cues[0].text,corrected);assert.equal(state.document.revision,recognized.document.revision+2);
 await page.getByRole('button',{name:'Cámara',exact:true}).click();await page.getByRole('button',{name:'A la derecha',exact:true}).click();await page.getByRole('button',{name:'Fondo',exact:true}).click();await page.getByRole('button',{name:'Fondo Grafito',exact:true}).click();
 for(let i=0;i<100;i++){const f=(await page.evaluate(()=>window.desktop.library()))[0].format;if(f.horizontal.position.endsWith('right')&&f.horizontal.background.preset==='grafito')break;await page.waitForTimeout(100);}
 await page.evaluate(async id=>{window.currentCaptionFormat=(await window.desktop.library()).find(r=>r.id===id).format;},id);
 const rightSilence=await ink(.5),rightSpeech=await ink(state.document.cues[0].start+.4);assert.ok(rightSilence.count<10);assert.ok(rightSpeech.count>100);results.previewRight={silence:rightSilence,speaking:rightSpeech};
 assert.equal((await page.evaluate(()=>window.desktop.library()))[0].format.horizontal.title,'Título guardado');
 // Real export uses original caption timestamps before trimming the composition.
 const cuts=[{start:0,end:.7},{start:4,end:4.4}];await page.evaluate(async({id,cuts})=>{await window.desktop.saveEdits(id,cuts);},{id,cuts});
 await page.getByRole('button',{name:'Volver',exact:true}).click();await page.reload();await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Prueba de subtítulos',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');
 const destination=path.join(output,'presentacion-subtitulos.mp4');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
 await page.getByRole('button',{name:'Descargar MP4 editado',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
 const info=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;assert.match(info,/Video: h264/);assert.match(info,/Audio: aac/);assert.match(info,/Duration: 00:00:07\.9/);
 const cueTime=state.document.cues[0].start+.4-.7,frame=run(['-ss',String(cueTime),'-i',destination,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1']);
 const f=(await page.evaluate(()=>window.desktop.library()))[0].format,z=await page.evaluate(f=>window.CaptionModel?.captionZone(f,1920),f).catch(()=>null);
 // Reloaded page has no test bundle; evaluate the same safe-area ratios directly.
 const zone=z||{x:1920*(f.horizontal.position.endsWith('right')?.12:.26),y:1080*.815,width:1920*.62,height:1080*.16},luminance=f.horizontal.background.colors.reduce((sum,c)=>sum+parseInt(c.slice(1,3),16)*.2126+parseInt(c.slice(3,5),16)*.7152+parseInt(c.slice(5,7),16)*.0722,0)/2,white=luminance<=145;let exportedInk=0;
 for(let y=Math.ceil(zone.y);y<zone.y+zone.height;y++)for(let x=Math.ceil(zone.x);x<zone.x+zone.width;x++){const at=(y*1920+x)*3;if(white?frame[at]>210&&frame[at+1]>210&&frame[at+2]>210:frame[at]<90&&frame[at+1]<90&&frame[at+2]<90)exportedInk++;}
 assert.ok(exportedInk>300,`Subtitles are burned into MP4: ${exportedInk}`);results.exports.push({file:destination,ink:exportedInk,cutDuration:7.9});
 const reopened=await page.evaluate(id=>window.desktop.captions(id),id);assert.equal(reopened.document.cues[0].text,corrected);
 await chooseOutput(page,'vertical');assert.equal(await page.getByRole('button',{name:'Subtítulos',exact:true}).count(),1);await app.evaluate(({dialog})=>{dialog.showMessageBox=async()=>({response:1,checkboxChecked:false});});await page.evaluate(id=>window.desktop.remove(id),id);assert.equal(await fs.stat(sidecar).then(()=>true,()=>false),false);
 assert.deepEqual(errors,[]);results.passed=true;await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));console.log('PASS real Spanish ASR, automatic captions, edit/cache, safe area, cuts, MP4 and deletion:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
