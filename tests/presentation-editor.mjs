import {chooseOutput} from './helpers/format-controls.mjs';
import {_electron as electron} from 'playwright';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output=path.resolve(`test-results/presentation-editor-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID();
await fs.mkdir(path.join(root,'.sources',id),{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,captureResolution:'1080p'}}));
const fixture=(await fs.readdir('test-results')).filter(p=>p.startsWith('vertical-export-')).sort().at(-1);assert.ok(fixture,'Run vertical-export first');
for(const kind of ['screen','camera'])await fs.copyFile(path.join('test-results',fixture,`${kind}.webm`),path.join(root,'.sources',id,`${kind}.webm`));
await fs.copyFile(path.join('test-results',fixture,'main.webm'),path.join(root,'recordings',`${id}.webm`));
const meta={version:1,duration:6,...(process.env.CAMERA_BUBBLE?{cameraBubble:JSON.parse(process.env.CAMERA_BUBBLE)}:{}),screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[{time:0,x:0,y:.5},{time:2,x:1,y:.5},{time:4,x:0,y:.5},{time:6,x:1,y:.5}]};
await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify(meta));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Catálogo de prueba',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,cuts:[{start:.5,end:1}],createdAt:new Date().toISOString()}]));
await build({entryPoints:['shared/reframe.ts'],outfile:path.join(output,'model.cjs'),bundle:true,platform:'node',format:'cjs'});
const {formatLayout}=createRequire(import.meta.url)(path.join(output,'model.cjs'));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:[]}:{args:['.']};
const app=await electron.launch({...target,env,chromiumSandbox:true}),results=[],cameraWidths=[];
try {
 const page=await app.firstWindow();page.setDefaultTimeout(30000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const application=await app.evaluate(({app})=>({packaged:app.isPackaged,version:app.getVersion()}));
 if(process.env.TOMIXEL_EXECUTABLE)assert.equal(application.packaged,true);
 results.push(`application ${application.version}, packaged=${application.packaged}`);
 const read=()=>page.evaluate(async()=> (await window.desktop.library())[0]);
 async function saved(predicate){const until=Date.now()+10000;while(Date.now()<until){const r=await read();if(predicate(r.format))return r.format;await new Promise(resolve=>setTimeout(resolve,50));}throw new Error('Format did not persist');}
 async function openMenu(){await page.locator('.format-panel').waitFor();}
 async function choose(name){
  await openMenu();const outputs={'Horizontal 16:9':'horizontal','Vertical 9:16':'vertical','Retrato 4:5':'portrait','Cuadrado 1:1':'square'};
  if(outputs[name]){await chooseOutput(page,outputs[name]);return;}
  const target=page.getByRole('button',{name,exact:true});
  if(!await target.isVisible()){
   const group=['Seguir','Fijo','Mostrar todo'].includes(name)?'Encuadre':['Esencial','Estudio','Ambiente','Ventanas','Esquina','Presentación','30 / 70','40 / 60','50 / 50','Cámara y pantalla','Pantalla protagonista'].includes(name)?'Diseño':'Fondo';
   if(await page.getByRole('button',{name:group,exact:true}).getAttribute('aria-expanded')!=='true')await page.getByRole('button',{name:group,exact:true}).click();
  }
  await target.click();
 }
 async function ready(){await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');}
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Catálogo de prueba',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 const designs=[['Esencial','esencial'],['Estudio','estudio'],['Ambiente','ambiente'],['Ventanas','ventanas'],['Esquina','esquina'],['Presentación','presentacion']];
 const formats=[];
 for(const [name,design] of designs){await choose(name);const f=await saved(f=>f?.output==='horizontal'&&f.horizontal?.design===design);await ready();formats.push({name:design,format:f});assert.equal(await page.locator('.framing-lane').count(),0);}
 results.push('six actual horizontal previews');
 await choose('Ambiente');await choose('Personalizar');await choose('Editar primer color');
 const hex=page.getByRole('textbox',{name:'Código hexadecimal del color'});await hex.fill('#17385A');await hex.press('Escape');
 assert.equal(await page.locator('.format-color-picker').count(),0);assert.equal(await page.locator('.format-popover').count(),1);
 await saved(f=>f.horizontal?.background.colors[0]==='#17385a');await choose('Esquina');await choose('Ambiente');
 await saved(f=>f.horizontal?.background.colors[0]==='#17385a');results.push('custom HEX, Escape, independent design backgrounds');
 await choose('Personalizar');await choose('Editar primer color');await choose('Cerrar selector de color');await choose('Restablecer');
 assert.equal(await page.locator('.format-color-picker').count(),0);await saved(f=>f.horizontal?.background.preset==='aula');
 await choose('Editar primer color');assert.equal(await hex.inputValue(),'#E0E9F0');await hex.press('Escape');results.push('reset restores the actual default color when reopening the picker');
 await choose('Vertical 9:16');
 for(const share of [30,40,50]){await choose(`${share} / ${100-share}`);const f=await saved(f=>f.output==='vertical'&&f.cameraShare===share);await ready();formats.push({name:`vertical-${share}`,format:f});}
 await choose('Seguir');const following=await saved(f=>f.base==='follow');formats.push({name:'vertical-follow',format:following});
 await choose('Retrato 4:5');await choose('Fijo');await saved(f=>f.portrait?.base==='fixed');
 for(const [name,key,ratio] of [['Retrato 4:5','portrait',.8],['Cuadrado 1:1','square',1]]){
   await choose(name);await choose('Cámara y pantalla');const f=await saved(f=>f.output===key&&f[key]?.composition==='split');await ready();formats.push({name:key,format:f});
   const dims=await page.locator('.vertical-preview-canvas').evaluate(c=>[c.width,c.height]);assert.ok(Math.abs(dims[0]/dims[1]-ratio)<.001);
   await choose('Pantalla protagonista');const b=await saved(f=>f.output===key&&f[key]?.composition==='bubble');formats.push({name:`${key}-bubble`,format:b});
 }
 await choose('Vertical 9:16');await saved(f=>f.base==='follow'&&f.portrait.base==='fixed'&&f.cameraShare===50);results.push('three vertical shares, portrait, square, bubble and independent framing');
 // Native-window popup bounds, keyboard access and both themes, without screenshots.
 for(const width of [360,736,1024]){
   await app.evaluate(({BrowserWindow},width)=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html'));w.setMinimumSize(320,400);w.setSize(width,736);},width);
   await openMenu();await page.waitForTimeout(250);const bounds=await page.locator('.format-panel').evaluate(e=>{const r=e.getBoundingClientRect(),v=document.querySelector('.editor-player').getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:innerWidth,height:innerHeight,videoRight:v.right,videoBottom:v.bottom};});
   assert.ok(bounds.left>=0&&bounds.right<=bounds.width+1,JSON.stringify(bounds));
   assert.ok(bounds.width<=820?bounds.top>=bounds.videoBottom-1:bounds.left>=bounds.videoRight-1,JSON.stringify(bounds));
   for(const theme of ['light','dark']){
     await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);await choose('Cuadrado 1:1');await choose('Pantalla protagonista');
     const sizes=[];
     for(const name of ['Vertical 9:16','Retrato 4:5','Cuadrado 1:1']){
       await choose(name);assert.equal(await page.getByRole('switch',{name:'Conservar detalle de pantalla'}).count(),0);
       const cards=await page.locator('.format-reframed-designs > button').evaluateAll(items=>items.map(el=>{
         const r=el.getBoundingClientRect(),image=el.querySelector('.format-miniature').getBoundingClientRect();
         return {width:r.width,height:r.height,imageHeight:image.height,fits:el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight};
       }));
       assert.equal(cards.length,name==='Vertical 9:16'?3:2);sizes.push(...cards);
     }
     assert.ok(sizes.every(s=>Math.abs(s.width-sizes[0].width)<1&&Math.abs(s.height-sizes[0].height)<1&&s.height>=140&&s.height<=148&&s.imageHeight>=86&&s.imageHeight<=90&&s.fits),JSON.stringify({width,theme,sizes}));
   }
 }
 results.push('native popup and equal intermediate compact cards at 360/736/1024 in light/dark; no clarity switches');
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().includes('index.html'));w.setSize(1024,800);});

 // Exercise the actual IPC export with Canvas PNG layers, cuts and the original audio.
 const selected=process.env.CATALOG_EXPORTS?.split(',');
 for(const item of formats.filter(item=>!selected||selected.includes(item.name))){
   await page.getByRole('button',{name:'Volver',exact:true}).click();
   const f={...item.format,captionsEnabled:false};await page.evaluate(async({id,f})=>{await window.desktop.saveFormat(id,f);},{id,f});
   // Reload the library after the external fixture update; its cards are a snapshot.
   await page.reload();await page.getByRole('button',{name:'Biblioteca',exact:true}).click();
   await page.getByRole('button',{name:'Reproducir Catálogo de prueba',exact:true}).click();await ready();
   const canvas=page.locator('.vertical-preview-canvas');
   const points=await canvas.evaluate((c,f)=>{
     // Geometry is supplied separately below; return dimensions for exact export-normalized probes.
     return {width:c.width,height:c.height};
   },f);
   const layout=formatLayout(f,points.width,meta),cx=layout.camera.x+layout.camera.width/2,cy=layout.camera.y+layout.camera.height/2;
   const samplePoints=[[cx,cy],[layout.screen.x+layout.screen.width/2,layout.screen.y+layout.screen.height/2],[3,3],[layout.camera.x+2,layout.camera.y+2]];
   const before=await canvas.evaluate((c,ps)=>ps.map(([x,y])=>[...c.getContext('2d').getImageData(Math.round(x),Math.round(y),1,1).data].slice(0,3)),samplePoints);
   assert.ok(before[0][0]>190&&before[0][1]>190&&before[0][2]<40,`${item.name}: camera preview ${before[0]}, canvas ${points.width}x${points.height}, camera ${cx},${cy}`);
   let previewCameraWidth;
   if(['esencial','ambiente','esquina'].includes(item.name)){
     previewCameraWidth=await canvas.evaluate((c,y)=>{const data=c.getContext('2d').getImageData(0,Math.round(y),c.width,1).data;let count=0;for(let x=0;x<c.width;x++)if(data[x*4]>180&&data[x*4+1]>180&&data[x*4+2]<70)count++;return count;},cy);
     assert.ok(Math.abs(previewCameraWidth-layout.camera.width)<=4,`${item.name}: actual preview camera ${previewCameraWidth}, expected ${layout.camera.width}`);
   }
   const destination=path.join(output,`${item.name}.mp4`);await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
   await page.getByRole('button',{name:'Descargar MP4 editado',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:120000});
   const info=spawnSync(ffmpeg,['-hide_banner','-i',destination],{encoding:'utf8',windowsHide:true}).stderr;
   assert.match(info,/Video: h264/);assert.match(info,/Audio: aac/);assert.match(info,/Duration: 00:00:05\.5/);
   const match=/Video: h264[^\n]*? (\d{3,4})x(\d{3,4})/.exec(info);assert.ok(match,info);const w=Number(match[1]),h=Number(match[2]);
   assert.ok(Math.abs(w/h-points.width/points.height)<.001,`${item.name}: output ratio`);
   const decoded=spawnSync(ffmpeg,['-v','error','-ss','0.1','-i',destination,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{windowsHide:true,maxBuffer:32*1024*1024});assert.equal(decoded.status,0,decoded.stderr.toString());
   samplePoints.forEach(([x,y],i)=>{const px=Math.round(x*w/points.width),py=Math.round(y*h/points.height),at=(py*w+px)*3,rgb=[...decoded.stdout.subarray(at,at+3)];assert.ok(rgb.every((v,j)=>Math.abs(v-before[i][j])<35),`${item.name}: sample ${i} export ${rgb} preview ${before[i]}`);});
   if(previewCameraWidth!==undefined){
     const row=Math.round(cy*h/points.height);let exportedCameraWidth=0;for(let x=0;x<w;x++){const at=(row*w+x)*3;if(decoded.stdout[at]>180&&decoded.stdout[at+1]>180&&decoded.stdout[at+2]<70)exportedCameraWidth++;}
     const expected=formatLayout(f,w,meta).camera.width;assert.ok(Math.abs(exportedCameraWidth-expected)<=4,`${item.name}: actual MP4 camera ${exportedCameraWidth}, expected ${expected}`);
     cameraWidths.push({design:item.name,previewCameraWidth,previewFrameWidth:points.width,exportedCameraWidth,exportFrameWidth:w,expected});
   }
   if(item.name==='vertical-follow'){
     const right=spawnSync(ffmpeg,['-v','error','-ss','1.3','-i',destination,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{windowsHide:true,maxBuffer:32*1024*1024});assert.equal(right.status,0,right.stderr.toString());
     const [x,y]=samplePoints[1],at=(Math.round(y*h/points.height)*w+Math.round(x*w/points.width))*3;
     assert.ok(decoded.stdout[at]>180&&decoded.stdout[at+2]<40,'Follow starts on the left');assert.ok(right.stdout[at+2]>180&&right.stdout[at]<40,'Follow reaches the right after the cut');
   }
   const audio=spawnSync(ffmpeg,['-hide_banner','-i',destination,'-af','volumedetect','-vn','-f','null','-'],{encoding:'utf8',windowsHide:true}).stderr;
   assert.ok(Number(/max_volume: (-?[\d.]+)/.exec(audio)?.[1])>-25,`${item.name}: audible audio`);
   results.push(`${item.name}: preview/export masks, geometry, H264/AAC, cuts and audible audio`);console.log('PASS export',item.name);
 }
 assert.deepEqual(errors,[]);await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,tests:results,cameraWidths},null,2));console.log('PASS complete presentation editor:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
