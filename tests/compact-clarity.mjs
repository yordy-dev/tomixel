import {_electron as electron} from 'playwright';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {spawnSync,execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output=path.resolve(process.env.COMPACT_REUSE||`test-results/compact-clarity-${Date.now()}`),profile=path.join(output,process.env.COMPACT_UI_ONLY?`profile-ui-${Date.now()}`:'profile'),baseline='bf16c58';
await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,captureResolution:'1080p',shortcuts:Object.fromEntries(['record','pause','mic','zoom150','zoom200','cameraSmall','cameraMedium','cameraFullscreen','cameraImage'].map(k=>[k,'']))}}));
async function bundle(file,name,platform='browser',before=false){
 const options={bundle:true,platform,format:platform==='browser'?'iife':'cjs',outfile:path.join(output,name+(platform==='browser'?'.js':'.cjs')),external:platform==='node'?['electron']:[]};
 if(platform==='browser')options.globalName=name;
 if(before)options.stdin={contents:execFileSync('git',['show',`${baseline}:${file}`],{encoding:'utf8'}),resolveDir:path.resolve(path.dirname(file)),sourcefile:path.basename(file),loader:'ts'};else options.entryPoints=[file];
 await build(options);
}
for(const [file,name,platform,before] of [['src/services/presentation-render.ts','Paint'],['shared/presentation-quality.ts','Quality'],['shared/reframe.ts','Model'],['electron/main/presentation-export.ts','BeforeGraph','node',true],['electron/main/presentation-export.ts','AfterGraph','node'],['electron/main/vertical-export.ts','Commands','node']])await bundle(file,name,platform,before);
const require=createRequire(import.meta.url),beforeGraph=require(path.join(output,'BeforeGraph.cjs')),afterGraph=require(path.join(output,'AfterGraph.cjs')),{cropCommands,verticalGraph}=require(path.join(output,'Commands.cjs'));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const results=process.env.COMPACT_UI_ONLY?{...JSON.parse(await fs.readFile(path.join(output,'results.json'),'utf8')),runtime:[],passed:false}:{baseline,preview:[],exports:[],runtime:[]};
if(process.env.COMPACT_UI_ONLY)assert.equal(results.exports.length,35,'UI-only verification requires all 35 completed MP4 comparisons');
const run=(args,cwd=output)=>{const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{cwd,windowsHide:true,maxBuffer:64*1024*1024});assert.equal(r.status,0,r.stderr.toString());return r.stdout;};
let app=await electron.launch({args:['.'],env,chromiumSandbox:true});
try{
 let page=await app.firstWindow();page.setDefaultTimeout(30000);await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 for(const name of ['Paint','Quality','Model'])await page.evaluate((await fs.readFile(path.join(output,`${name}.js`),'utf8'))+`;window.${name}=${name};`);
 const fixture=await page.evaluate(()=>{
  const screen=document.createElement('canvas');screen.width=1920;screen.height=1080;const ctx=screen.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,1920,1080);ctx.fillStyle='#20252c';
  for(let y=32,row=0;y<1060;y+=24,row++)for(const x of [24,660,1296]){ctx.font=`${[14,16,18,20][row%4]}px Segoe UI`;ctx.fillText(`${row} 0123456789 const total = 137; Nitidez natural.`,x,y);}
  const camera=document.createElement('canvas');camera.width=640;camera.height=480;camera.getContext('2d').fillStyle='#b6c4d0';camera.getContext('2d').fillRect(0,0,640,480);
  for(const c of [screen,camera])Object.defineProperties(c,{videoWidth:{value:c.width},videoHeight:{value:c.height},readyState:{value:2}});
  window.fixture={screen,camera,meta:{version:1,duration:1.2,screen:{width:1920,height:1080},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:15,container:'mp4',cursor:[{time:0,x:0,y:.5},{time:.4,x:1,y:.5},{time:1.2,x:0,y:.5}]}};
  window.fitScore=(image,layout)=>{
   const r=layout.screen,k=Math.min(r.width/1920,r.height/1080),w=1920*k,h=1080*k,restored=document.createElement('canvas');restored.width=1920;restored.height=1080;
   const dst=restored.getContext('2d');dst.imageSmoothingQuality='high';dst.drawImage(image,r.x+(r.width-w)/2,r.y+(r.height-h)/2,w,h,0,0,1920,1080);
   const a=ctx.getImageData(640,216,640,540).data,b=dst.getImageData(640,216,640,540).data;let squared=0;
   for(let i=0;i<a.length;i+=4){const d=(a[i]+a[i+1]+a[i+2]-b[i]-b[i+1]-b[i+2])/3;squared+=d*d;}
   return 10*Math.log10(255*255/(squared/(a.length/4)||1e-10));
  };
  return {screen:screen.toDataURL().split(',')[1],camera:camera.toDataURL().split(',')[1]};
 });
 for(const name of ['screen','camera']){
  await fs.writeFile(path.join(output,`${name}.png`),Buffer.from(fixture[name],'base64'));
  run(['-loop','1','-framerate','15','-i',`${name}.png`,'-t','1.2','-c:v','libx264','-crf','12','-pix_fmt','yuv420p',`${name}.mp4`]);
 }
 run(['-i','screen.mp4','-f','lavfi','-i','sine=frequency=680:sample_rate=48000:duration=1.2','-c:v','copy','-c:a','aac','main.mp4']);
 const meta=await page.evaluate(()=>window.fixture.meta);
 const cases=await page.evaluate(()=>{
  const {defaultFormat,compactFormat}=window.Model;
  return [...[30,40,50].map(cameraShare=>({name:`vertical-${cameraShare}`,edit:{...defaultFormat(),output:'vertical',cameraShare}})),...['portrait','square'].flatMap(output=>['split','bubble'].map(composition=>({name:`${output}-${composition}`,edit:{...defaultFormat(),output,[output]:{...compactFormat(defaultFormat(),output),composition}}})))];
 });
 for(const item of process.env.COMPACT_UI_ONLY?[]:cases){
  const preview=await page.evaluate(({edit})=>{
   const {screen,camera,meta}=window.fixture,layout=window.Model.formatLayout(edit,1080),old=document.createElement('canvas'),next=document.createElement('canvas'),display=document.createElement('canvas');
   window.Paint.paintPresentation(old.getContext('2d'),screen,camera,meta,edit,0,720);
   window.Paint.paintPresentation(next.getContext('2d'),screen,camera,meta,edit,0,window.Quality.previewRenderWidth(edit.output,540,2,false));
   display.width=layout.width;display.height=layout.height;display.getContext('2d').drawImage(old,0,0,layout.width,layout.height);
   return {before:window.fitScore(display,layout),after:window.fitScore(next,layout),width:next.width,height:next.height};
  },item);
  assert.ok(preview.after>preview.before+.5,JSON.stringify({name:item.name,...preview}));results.preview.push({name:item.name,...preview});
  for(const mode of ['before','after','detail','fixed','follow']){
   const settings=await page.evaluate(({edit,mode})=>{
    const f=mode==='detail'?window.Quality.withPresentationDetail(edit,true):['fixed','follow'].includes(mode)?window.Model.withFraming(edit,{base:mode}):edit;
    return {edit:f,plan:window.Quality.presentationExportPlan(f,'1080p',window.fixture.meta)};
   },{edit:item.edit,mode});
   const edit=settings.edit,width=settings.plan.width,dir=path.join(output,`${item.name}-${mode}`);await fs.mkdir(dir,{recursive:true});
   const assets=await page.evaluate(async({edit,width})=>{const assets=await window.Paint.makePresentationAssets(edit,width);return Object.fromEntries(Object.entries(assets).map(([k,v])=>[k,v instanceof ArrayBuffer?Array.from(new Uint8Array(v)):v]));},{edit,width});
   for(const [key,name]of [['base','background.png'],['decoration','decoration.png'],['screenMask','screen-mask.png'],['cameraMask','camera-mask.png']])await fs.writeFile(path.join(dir,name),Buffer.from(assets[key]));
   await fs.writeFile(path.join(dir,'cursor.cmd'),cropCommands(meta,edit,width));
   await fs.writeFile(path.join(dir,'filters.txt'),(mode==='before'?beforeGraph:afterGraph).presentationGraph(meta,edit,width,[{start:0,end:.2},{start:.4,end:1}],true,''));
   const file=path.join(dir,'export.mp4');
   if(!process.env.COMPACT_REUSE||!await fs.stat(file).catch(()=>null))run(['-i',path.join(output,'main.mp4'),'-i',path.join(output,'screen.mp4'),'-i',path.join(output,'camera.mp4'),...afterGraph.presentationInputs(dir,15),'-filter_complex_threads','2','-filter_complex_script','filters.txt','-map','[vout]','-map','[aout]','-c:v','libx264','-threads','2','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac',file],dir);
   const info=spawnSync(ffmpeg,['-hide_banner','-i',file],{encoding:'utf8',windowsHide:true}).stderr;
   assert.match(info,new RegExp(`${settings.plan.width}x${settings.plan.height}`));assert.match(info,/15 fps/);assert.match(info,/Audio: aac/);assert.match(info,/Duration: 00:00:00\.80/);
   const sound=spawnSync(ffmpeg,['-hide_banner','-i',file,'-af','volumedetect','-vn','-f','null','-'],{encoding:'utf8',windowsHide:true}).stderr;
   assert.ok(Number(/max_volume: (-?[\d.]+)/.exec(sound)?.[1])>-25);
   let score=null;
   if(!['fixed','follow'].includes(mode)){
    const png=run(['-ss','0.1','-i',file,'-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1']).toString('base64');
    score=await page.evaluate(async({png,edit,width})=>{const img=new Image();img.src='data:image/png;base64,'+png;await img.decode();return window.fitScore(img,window.Model.formatLayout(edit,width));},{png,edit,width});
   }
   results.exports.push({name:item.name,mode,width,height:settings.plan.height,score});
  }
  const get=mode=>results.exports.find(x=>x.name===item.name&&x.mode===mode).score;
  assert.ok(get('after')>=get('before')-.25,`${item.name}: ${get('before')} -> ${get('after')}`);
  assert.ok(get('detail')>get('before')+2,`${item.name}: detail ${get('detail')} vs ${get('before')}`);
  await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));console.log('PASS quality, MP4, cuts, audible AAC and all framing modes',item.name);
 }
 // The legacy vertical graph also remains valid with the same resampling.
 const legacyDir=path.join(output,'legacy');await fs.mkdir(legacyDir,{recursive:true});await fs.writeFile(path.join(legacyDir,'cursor.cmd'),cropCommands(meta,cases[0].edit,1080));await fs.writeFile(path.join(legacyDir,'filters.txt'),verticalGraph(meta,cases[0].edit,1080,[{start:0,end:1}],true,''));
 run(['-i',path.join(output,'main.mp4'),'-i',path.join(output,'screen.mp4'),'-i',path.join(output,'camera.mp4'),'-filter_complex_threads','2','-filter_complex_script','filters.txt','-map','[vout]','-map','[aout]','-c:v','libx264','-threads','2','-preset','veryfast',path.join(legacyDir,'export.mp4')],legacyDir);
 await app.evaluate(({app})=>app.exit(0));await app.close();app=null;
 // Open those real sources in the editor and exercise each independently saved option.
 const id=randomUUID(),root=path.join(profile,'videos');await fs.mkdir(path.join(root,'.sources',id),{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
 for(const name of ['screen','camera'])await fs.copyFile(path.join(output,`${name}.mp4`),path.join(root,'.sources',id,`${name}.mp4`));
 run(['-i','main.mp4','-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-b:v','8M','-c:a','libopus','main.webm']);
 await fs.copyFile(path.join(output,'main.webm'),path.join(root,'recordings',`${id}.webm`));await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify(meta));
 await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Nitidez compacta',filename:`${id}.webm`,duration:1.2,size:100000,saved:true,hasSources:true,createdAt:new Date().toISOString(),cuts:[]}]));
 app=await electron.launch({args:['.'],env,chromiumSandbox:true});page=await app.firstWindow();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Nitidez compacta',exact:true}).click();await page.locator('.editor-loading').waitFor({state:'hidden'});
 await page.evaluate(()=>Object.defineProperty(window,'devicePixelRatio',{value:2,configurable:true}));
 for(const [outputName,key]of [['Vertical 9:16','vertical'],['Retrato 4:5','portrait'],['Cuadrado 1:1','square']]){
  await page.getByRole('button',{name:'Formato',exact:true}).click();await page.getByRole('button',{name:outputName,exact:true}).click();
  const toggle=page.getByRole('switch',{name:'Conservar detalle de pantalla'});assert.equal(await toggle.getAttribute('aria-checked'),'false');await toggle.click();
  await page.waitForFunction(async key=>{const f=(await window.desktop.library())[0]?.format;return key==='vertical'?f?.verticalPreserveDetail:f?.[key]?.preserveDetail;},key);
  await page.getByRole('button',{name:'Cerrar formato',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');
  await page.locator('.editor-player').evaluate(e=>e.requestFullscreen());await page.waitForFunction(()=>{const c=document.querySelector('.vertical-preview-canvas');return c.width>720&&c.getContext('2d').imageSmoothingQuality==='high';});
  const canvas=await page.locator('.vertical-preview-canvas').evaluate(c=>({width:c.width,height:c.height,cssWidth:c.clientWidth,cssHeight:c.clientHeight}));
  const ratio=key==='vertical'?9/16:key==='portrait'?4/5:1;assert.ok(Math.abs(canvas.width/canvas.height-ratio)<.001);assert.ok(Math.abs(canvas.cssWidth/canvas.cssHeight-ratio)<.001);assert.ok(canvas.width*canvas.height<=3840*2160);
  await page.locator('.final-video').evaluate(v=>v.play());await page.waitForFunction(()=>document.querySelector('.final-video').currentTime>.4);await page.locator('.final-video').evaluate(v=>v.pause());await page.evaluate(()=>document.exitFullscreen());
  const file=path.join(output,`ui-${key}.mp4`);await app.evaluate(({dialog},file)=>dialog.showSaveDialog=async()=>({canceled:false,filePath:file}),file);
  await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
  const info=spawnSync(ffmpeg,['-hide_banner','-i',file],{encoding:'utf8',windowsHide:true}).stderr;assert.match(info,/Audio: aac/);
  const dimensions=/Video: h264[^\n]*? (\d{3,4})x(\d{3,4})/.exec(info);assert.ok(dimensions,info);assert.ok(Number(dimensions[1])>1080,'The real editor must export with the enabled detail resolution');
  results.runtime.push({key,canvas,file,exportSize:[Number(dimensions[1]),Number(dimensions[2])]});
 }
 await page.getByRole('button',{name:'Volver',exact:true}).click();await page.getByRole('button',{name:'Reproducir Nitidez compacta',exact:true}).click();await page.getByRole('button',{name:'Formato',exact:true}).click();
 for(const name of ['Vertical 9:16','Retrato 4:5','Cuadrado 1:1']){await page.getByRole('button',{name,exact:true}).click();assert.equal(await page.getByRole('switch',{name:'Conservar detalle de pantalla'}).getAttribute('aria-checked'),'true');}
 assert.deepEqual(errors,[]);results.passed=true;await fs.writeFile(path.join(output,'results.json'),JSON.stringify(results,null,2));console.log('PASS compact clarity and editor:',output);
}finally{if(app){await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}}
