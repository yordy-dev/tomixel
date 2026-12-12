import {_electron as electron} from 'playwright';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {spawnSync,execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output=path.resolve(process.env.CLARITY_REUSE||`test-results/horizontal-clarity-${Date.now()}`),profile=path.join(output,`profile-${Date.now()}`);await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,captureResolution:'1080p'}}));
const baseline='42ae6e2',require=createRequire(import.meta.url),old=file=>execFileSync('git',['show',`${baseline}:${file}`],{encoding:'utf8'});
async function bundle(file,name,previous=false,platform='browser'){
 const options={bundle:true,platform,format:platform==='browser'?'iife':'cjs',outfile:path.join(output,name+(platform==='browser'?'.js':'.cjs')),external:platform==='node'?['electron']:[]};
 if(platform==='browser')options.globalName=name;
 if(previous)options.stdin={contents:old(file),resolveDir:path.resolve(path.dirname(file)),sourcefile:path.basename(file),loader:'ts'};else options.entryPoints=[file];await build(options);
}
await bundle('src/services/presentation-render.ts','Before',true);await bundle('src/services/presentation-render.ts','After');await bundle('shared/reframe.ts','Model');
await bundle('electron/main/presentation-export.ts','beforeGraph',true,'node');await bundle('electron/main/presentation-export.ts','afterGraph',false,'node');await bundle('electron/main/vertical-export.ts','commands',false,'node');await bundle('shared/presentation-quality.ts','quality',false,'node');
const beforeGraph=require(path.join(output,'beforeGraph.cjs')),afterGraph=require(path.join(output,'afterGraph.cjs')),{cropCommands}=require(path.join(output,'commands.cjs')),{presentationExportPlan}=require(path.join(output,'quality.cjs'));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
let app=await electron.launch({args:['.'],env,chromiumSandbox:true});
const results=process.env.CLARITY_REUSE?JSON.parse(await fs.readFile(path.join(output,'results.json'),'utf8')):{baseline,preview:[],exports:[],runtime:{}};
const run=(args,cwd=output)=>{const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{cwd,windowsHide:true,maxBuffer:32*1024*1024});assert.equal(r.status,0,r.stderr.toString());return r.stdout;};
try {
 let page=await app.firstWindow();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 for(const name of ['Before','After','Model'])await page.evaluate((await fs.readFile(path.join(output,`${name}.js`),'utf8'))+`;globalThis.${name}=${name};`);
 const fixture=await page.evaluate(()=>{
  const screen=document.createElement('canvas');screen.width=1920;screen.height=1080;const ctx=screen.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1920,1080);
  ctx.fillStyle='#20252c';
  for(let y=32,row=0;y<1060;y+=24,row++)for(const x of [24,660,1296]){ctx.font=`${[14,16,18,20][row%4]}px Segoe UI`;ctx.fillText(`${row.toString().padStart(2,'0')} 0123456789 const total = 137; Nitidez y resolución.`,x,y);}
  const camera=document.createElement('canvas');camera.width=640;camera.height=480;camera.getContext('2d').fillStyle='#b6c4d0';camera.getContext('2d').fillRect(0,0,640,480);
  for(const c of [screen,camera]){Object.defineProperty(c,'videoWidth',{value:c.width});Object.defineProperty(c,'videoHeight',{value:c.height});Object.defineProperty(c,'readyState',{value:2});}
  window.clarityFixture={screen,camera,meta:{version:1,duration:2,screen:{width:1920,height:1080},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[]}};
  window.clarityScore=(image,layout)=>{
   const r=layout.screen,scale=Math.min(r.width/1920,r.height/1080),w=1920*scale,h=1080*scale,restored=document.createElement('canvas');restored.width=1920;restored.height=1080;
   const target=restored.getContext('2d');target.imageSmoothingQuality='high';target.drawImage(image,r.x+(r.width-w)/2,r.y+(r.height-h)/2,w,h,0,0,1920,1080);
   const a=screen.getContext('2d').getImageData(640,216,640,540).data,b=target.getImageData(640,216,640,540).data;let squared=0;
   for(let i=0;i<a.length;i+=4){const delta=(a[i]+a[i+1]+a[i+2]-b[i]-b[i+1]-b[i+2])/3;squared+=delta*delta;}
   return 10*Math.log10(255*255/(squared/(a.length/4)||1e-10));
  };
  return {screen:screen.toDataURL('image/png').split(',')[1],camera:camera.toDataURL('image/png').split(',')[1]};
 });
 for(const name of ['screen','camera'])await fs.writeFile(path.join(output,`${name}.png`),Buffer.from(fixture[name],'base64'));
 run(['-loop','1','-framerate','30','-i','screen.png','-t','2','-c:v','libx264','-crf','12','-pix_fmt','yuv420p','screen.mp4']);
 run(['-loop','1','-framerate','30','-i','camera.png','-t','2','-c:v','libx264','-crf','12','-pix_fmt','yuv420p','camera.mp4']);
 run(['-i','screen.mp4','-f','lavfi','-i','sine=frequency=680:sample_rate=48000:duration=2','-c:v','copy','-c:a','aac','main.mp4']);
 const meta=await page.evaluate(()=>window.clarityFixture.meta),designs=['esencial','estudio','ambiente','ventanas','esquina','presentacion'];
 for(const design of process.env.CLARITY_REUSE?[]:designs){
  const edit={output:'horizontal',cameraShare:30,base:'fit',ranges:[],horizontal:{design,position:'bottom-left',background:{preset:'tiza',colors:['#fafafa','#d9dde2'],angle:130},title:''}};
  const preview=await page.evaluate(edit=>{
   const {screen,camera,meta}=window.clarityFixture,prior=document.createElement('canvas'),next=document.createElement('canvas'),resized=document.createElement('canvas');
   window.Before.paintPresentation(prior.getContext('2d'),screen,camera,meta,edit,0,1280);window.After.paintPresentation(next.getContext('2d'),screen,camera,meta,edit,0,1920);
   resized.width=1920;resized.height=1080;resized.getContext('2d').drawImage(prior,0,0,1920,1080);
   const layout=window.Model.formatLayout(edit,1920),before=window.clarityScore(resized,layout),after=window.clarityScore(next,layout),times=[];
   for(let i=0;i<45;i++){const start=performance.now();window.After.paintPresentation(next.getContext('2d'),screen,camera,meta,edit,i/30,1920);times.push(performance.now()-start);}
   return {before,after,meanSubmitMs:times.reduce((s,n)=>s+n,0)/times.length,p95SubmitMs:times.sort((a,b)=>a-b)[42]};
  },edit);
  results.preview.push({design,...preview});assert.ok(preview.after>preview.before+.4,JSON.stringify({design,...preview}));
  for(const mode of ['before','after',...(design==='estudio'?['detail']:[])]){
   const format=edit,plan=mode==='detail'?presentationExportPlan(format,'1080p',meta):{width:1920,height:1080},width=plan.width,dir=path.join(output,`${design}-${mode}`);await fs.mkdir(dir);
   const assets=await page.evaluate(async({format,width})=>{const a=await window.After.makePresentationAssets(format,width);return Object.fromEntries(Object.entries(a).map(([k,v])=>[k,v instanceof ArrayBuffer?Array.from(new Uint8Array(v)):v]));},{format,width});
   for(const [key,file] of [['base','background.png'],['decoration','decoration.png'],['screenMask','screen-mask.png'],['cameraMask','camera-mask.png']])await fs.writeFile(path.join(dir,file),Buffer.from(assets[key]));
   await fs.writeFile(path.join(dir,'cursor.cmd'),cropCommands(meta,format,width));
   const graph=mode==='before'?beforeGraph:afterGraph,segments=[{start:0,end:.5},{start:1,end:2}];await fs.writeFile(path.join(dir,'filters.txt'),graph.presentationGraph(meta,format,width,segments,true,''));
   const destination=path.join(dir,'export.mp4');run(['-i',path.join(output,'main.mp4'),'-i',path.join(output,'screen.mp4'),'-i',path.join(output,'camera.mp4'),...afterGraph.presentationInputs(dir,30),'-filter_complex_threads','2','-filter_complex_script','filters.txt','-map','[vout]','-map','[aout]','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac',destination],dir);
   const png=run(['-ss','0.1','-i',destination,'-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1']).toString('base64');
   const score=await page.evaluate(async({png,format,width})=>{const image=new Image();image.src='data:image/png;base64,'+png;await image.decode();return window.clarityScore(image,window.Model.formatLayout(format,width));},{png,format,width});
   const probe=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;assert.match(probe,/Audio: aac/);assert.match(probe,/Duration: 00:00:01\.50/);
   results.exports.push({design,mode,width,height:plan.height,score});await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));console.log('QUALITY',design,mode,score.toFixed(2));
  }
  const before=results.exports.find(x=>x.design===design&&x.mode==='before').score,after=results.exports.find(x=>x.design===design&&x.mode==='after').score;
  assert.ok(after>=before-.25,`${design}: resampling degraded ${before} -> ${after}`);
 }
 const detail=results.exports.find(x=>x.mode==='detail'),prior=results.exports.find(x=>x.design==='estudio'&&x.mode==='before');assert.ok(detail.score>prior.score+2,'Preserve detail must measurably retain more text information');
 await app.evaluate(({app})=>app.exit(0));await app.close();app=null;
 // Reopen the real editor with the exact full-HD media used above.
 const id=randomUUID(),root=path.join(profile,'videos');await fs.mkdir(path.join(root,'recordings'),{recursive:true});await fs.mkdir(path.join(root,'.sources',id),{recursive:true});
 for(const name of ['screen','camera'])await fs.copyFile(path.join(output,`${name}.mp4`),path.join(root,'.sources',id,`${name}.mp4`));
 run(['-i','main.mp4','-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-b:v','8M','-c:a','libopus','main.webm']);
 await fs.copyFile(path.join(output,'main.webm'),path.join(root,'recordings',`${id}.webm`));await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify({...meta,container:'mp4'}));
 await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Nitidez de prueba',filename:`${id}.webm`,duration:2,size:100000,saved:true,hasSources:true,createdAt:new Date().toISOString(),cuts:[]}]));
 app=await electron.launch({args:['.'],env,chromiumSandbox:true});page=await app.firstWindow();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Nitidez de prueba',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);await page.locator('.editor-loading').waitFor({state:'hidden'});await page.getByRole('button',{name:'Formato',exact:true}).click();await page.getByRole('button',{name:'Estudio',exact:true}).click();
 assert.equal(await page.getByRole('switch',{name:'Conservar detalle de pantalla'}).count(),0);await page.waitForFunction(async()=>((await window.desktop.library())[0]?.format?.horizontal?.design)==='estudio');await page.getByRole('button',{name:'Cerrar formato',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');
 await page.locator('.editor-player').evaluate(e=>e.requestFullscreen());await page.waitForFunction(()=>{const c=document.querySelector('.vertical-preview-canvas');return c.width>=Math.min(3840,Math.ceil(Math.min(innerWidth,innerHeight*16/9)*devicePixelRatio/32)*32);});
 results.runtime.fullscreen=await page.locator('.vertical-preview-canvas').evaluate(c=>({width:c.width,height:c.height,cssWidth:c.clientWidth,smoothing:c.getContext('2d').imageSmoothingQuality}));assert.equal(results.runtime.fullscreen.smoothing,'high');
 await page.locator('.final-video').evaluate(v=>v.play());await page.waitForFunction(()=>document.querySelector('.final-video').currentTime>.5);await page.locator('.final-video').evaluate(v=>v.pause());await page.evaluate(()=>document.exitFullscreen());
 const destination=path.join(output,'ui-detail.mp4');await app.evaluate(({dialog},file)=>dialog.showSaveDialog=async()=>({canceled:false,filePath:file}),destination);await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
 const probe=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;assert.match(probe,/2880x1620/);assert.match(probe,/Audio: aac/);
 await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Reproducir Nitidez de prueba',exact:true}).click();await page.getByRole('button',{name:'Formato',exact:true}).click();assert.equal(await page.getByRole('switch',{name:'Conservar detalle de pantalla'}).count(),0);await page.waitForFunction(async()=>((await window.desktop.library())[0]?.format?.horizontal?.design)==='estudio');assert.deepEqual(errors,[]);
 results.passed=true;await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));console.log('PASS horizontal clarity, automatic detail, real MP4, playback and fullscreen:',output);
}finally{if(app){await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}}
