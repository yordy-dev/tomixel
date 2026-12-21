import {_electron as electron} from 'playwright';
import {chooseOutput} from './helpers/format-controls.mjs';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';
const output=path.resolve(`test-results/caption-formats-drag-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID(),sources=path.join(root,'.sources',id),sidecar=path.join(root,'.captions',id);
await fs.mkdir(sources,{recursive:true});await fs.mkdir(sidecar,{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
const run=args=>{const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{windowsHide:true,maxBuffer:32*1024*1024});assert.equal(r.status,0,r.stderr.toString());return r.stdout;};
try{await fs.access('test-results/subtitles-spanish.wav');}catch{const sample=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-File','tests/helpers/spanish-speech.ps1','-Destination',path.resolve('test-results/subtitles-spanish.wav')],{windowsHide:true,encoding:'utf8'});assert.equal(sample.status,0,sample.stderr);}
run(['-i','test-results/subtitles-spanish.wav','-af','adelay=2000:all=1,apad=whole_dur=6','-t','6','-c:a','libopus',path.join(sidecar,'microphone.webm')]);
await fs.writeFile(path.join(sidecar,'voice.json'),JSON.stringify({version:1,size:(await fs.stat(path.join(sidecar,'microphone.webm'))).size}));
run(['-f','lavfi','-i','color=c=0x174378:s=960x540:r=30:d=6','-c:v','libvpx','-deadline','realtime',path.join(sources,'screen.webm')]);
run(['-f','lavfi','-i','color=c=yellow:s=640x480:r=30:d=6','-c:v','libvpx','-deadline','realtime',path.join(sources,'camera.webm')]);
run(['-i',path.join(sources,'screen.webm'),'-i',path.join(sidecar,'microphone.webm'),'-map','0:v','-map','1:a','-c','copy',path.join(root,'recordings',`${id}.webm`)]);
await fs.writeFile(path.join(sources,'sources.json'),JSON.stringify({version:1,duration:6,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[]}));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Prueba de subtítulos',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,format:{captionStyle:{preset:'label',opacity:1},output:'horizontal',cameraShare:30,base:'fit',ranges:[],horizontal:{design:'presentacion',position:'bottom-left',background:{preset:'tiza',colors:['#fafafa','#d9dde2'],angle:130},title:'Título guardado',backgrounds:{presentacion:{preset:'tiza',colors:['#fafafa','#d9dde2'],angle:130}}}},createdAt:new Date().toISOString(),cuts:[]}]));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:20,captureResolution:'1080p'}}));

const text='Hoy vamos a aprender con Tomixel.',tokens=text.split(' '),doc={version:1,revision:1,source:'microphone',language:'es',cues:[{id:'c1',start:1,end:5.8,text,words:tokens.map((text,i)=>({text,start:1+i*.7,end:i===tokens.length-1?5.8:1+(i+1)*.7}))}]};await fs.writeFile(path.join(sidecar,'captions.json'),JSON.stringify(doc));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:[]}:{args:['.']};const app=await electron.launch({...target,env,chromiumSandbox:true}),results=[];

try{
 const page=await app.firstWindow();page.setDefaultTimeout(30000);
 await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 await page.evaluate(()=>{
  const devices=[{kind:'audioinput',deviceId:'mic-auditoria',label:'Micrófono de prueba'},{kind:'videoinput',deviceId:'cam-auditoria',label:'Cámara de prueba'}];
  navigator.mediaDevices.enumerateDevices=async()=>devices;
  navigator.mediaDevices.dispatchEvent(new Event('devicechange'));
 });
 const camera=page.getByRole('button',{name:'Seleccionar cámara',exact:true});
 await camera.click();
 await page.getByRole('button',{name:'Cámara de prueba',exact:true}).click();
 await page.waitForFunction(async()=>(await window.desktop.config()).settings.cameraId==='cam-auditoria');
 const mic=page.getByRole('button',{name:'Seleccionar micrófono',exact:true});
 await mic.click();
 await page.getByRole('button',{name:'Micrófono de prueba',exact:true}).click();
 await page.waitForFunction(async()=>(await window.desktop.config()).settings.micId==='mic-auditoria');
 assert.equal(await page.getByRole('meter').getAttribute('aria-valuetext'),'Apagado');
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();
 const recording=page.getByRole('button',{name:'Reproducir Prueba de subtítulos',exact:true});
 await recording.waitFor();
 const search=page.getByRole('textbox',{name:'Buscar grabaciones',exact:true});
 await search.fill('  SUBTITULOS  prueba ');
 assert.equal(await recording.isVisible(),true);
 await search.fill('ninguna coincidencia');
 await page.getByRole('heading',{name:'Sin resultados',exact:true}).waitFor();
 await page.getByRole('button',{name:'Limpiar búsqueda',exact:true}).click();
 assert.equal(await search.inputValue(),'');
 assert.equal(await search.evaluate(el=>el===document.activeElement),true);
 await search.fill('otra búsqueda');
 await search.press('Escape');
 assert.equal(await search.inputValue(),'');
 await recording.click();
 await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');
 const saved=async()=>(JSON.parse(await fs.readFile(path.join(root,'recordings.json'),'utf8')))[0].format;
 const position={};
 const sample=async()=>page.locator('.vertical-preview-canvas').evaluate(c=>{const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let minX=c.width,maxX=-1,minY=c.height,maxY=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(Math.abs(data[i]-23)<4&&Math.abs(data[i+1]-33)<4&&Math.abs(data[i+2]-43)<4){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}return {x:(minX+maxX)/2/c.width,y:(minY+maxY)/2/c.height,width:(maxX-minX)/c.width,height:(maxY-minY)/c.height};});
 for(const format of (process.env.CAPTION_TEST_FORMATS||'vertical,portrait,square,horizontal').split(',')){
  await chooseOutput(page,format);await page.waitForTimeout(350);await page.locator('.final-video').evaluate(v=>{v.pause();v.currentTime=2.5;});await page.waitForTimeout(250);
  if(!await page.getByRole('switch',{name:'Mostrar subtítulos'}).isVisible())await page.getByRole('button',{name:'Subtítulos',exact:true}).click();
  for(const name of ['Clásico','Acento','Etiqueta','Una palabra','Personalizar'])assert.equal(await page.getByRole('button',{name,exact:true}).count(),1);
  const before=await saved(),hit=page.getByRole('button',{name:'Editar subtítulo en el video',exact:true}),box=await hit.boundingBox(),canvas=await page.locator('.vertical-preview-canvas').boundingBox();assert.ok(box&&canvas);
  await page.mouse.move(box.x+box.width/2,box.y+Math.min(5,box.height/4));await page.mouse.down();await page.mouse.move(canvas.x+canvas.width*.48,canvas.y+canvas.height*.47,{steps:12});await page.mouse.up();await page.waitForTimeout(400);
  assert.equal(await page.getByRole('textbox',{name:'Texto del subtítulo en el video'}).count(),0,'Dragging must not open editing');
  const after=await saved(),dragPosition=after.captionPositions[format];assert.ok(dragPosition.y<.65&&dragPosition.y>.3);assert.notDeepEqual(after.captionPositions,before.captionPositions);assert.equal(await page.locator('.final-video').evaluate(v=>v.paused),true);
  const horizontal=page.getByRole('slider',{name:'Ubicación horizontal del subtítulo'});
  await horizontal.press('Home');
  await horizontal.press('ArrowRight');
  const vertical=page.getByRole('slider',{name:'Ubicación vertical del subtítulo'});
  await vertical.scrollIntoViewIfNeeded();
  const track=await vertical.boundingBox();
  assert.ok(track);
  await vertical.click({position:{x:track.width*.43,y:track.height/2}});
  await page.waitForTimeout(350);
  position[format]=(await saved()).captionPositions[format];
  assert.notEqual(position[format].x,dragPosition.x,'El teclado debe poder desplazar el subtítulo horizontalmente');
  assert.notEqual(position[format].y,dragPosition.y,'Un clic debe poder desplazar el subtítulo verticalmente');
  await hit.click();assert.equal(await page.getByRole('textbox',{name:'Texto del subtítulo en el video'}).inputValue(),text);await page.keyboard.press('Escape');
  const preview=await sample();assert.ok(preview.width>0&&preview.y<.65,JSON.stringify(preview));
  const start=await hit.boundingBox();await page.mouse.move(start.x+start.width/2,start.y+start.height/2);await page.mouse.down();await page.mouse.move(canvas.x+canvas.width*.5,canvas.y+canvas.height*.2,{steps:4});await page.keyboard.press('Escape');await page.mouse.up();await page.waitForTimeout(200);assert.deepEqual((await saved()).captionPositions[format],position[format],'Canceled drag must not save');
  const destination=path.join(output,`${format}.mp4`);await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(`MP4 exportado: ${destination}`,{exact:true}).waitFor({timeout:180000});
  const ratio={horizontal:9/16,vertical:16/9,portrait:5/4,square:1}[format],width=format==='horizontal'?1920:1080,height=Math.round(width*ratio),raw=run(['-ss','2.5','-i',destination,'-vf',`scale=${width}:${height}`,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','pipe:1']);let minX=width,maxX=-1,minY=height,maxY=-1;
  for(let y=Math.max(0,Math.floor((preview.y-preview.height/2-.04)*height));y<Math.min(height,(preview.y+preview.height/2+.04)*height);y++)for(let x=0;x<width;x++){const i=(y*width+x)*3;if(Math.abs(raw[i]-23)<8&&Math.abs(raw[i+1]-33)<8&&Math.abs(raw[i+2]-43)<8){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
  const mp4={x:(minX+maxX)/2/width,y:(minY+maxY)/2/height,width:(maxX-minX)/width,height:(maxY-minY)/height};assert.ok(mp4.width>0&&Math.abs(mp4.y-preview.y)<.025&&Math.abs(mp4.x-preview.x)<.025,JSON.stringify({preview,mp4}));results.push({format,position:position[format],preview,mp4});console.log('PASS format',format);
 }
 for(const format of Object.keys(position)){await chooseOutput(page,format);await page.waitForTimeout(250);assert.deepEqual((await saved()).captionPositions[format],position[format]);}
 await page.reload();await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Prueba de subtítulos',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.vertical-preview-canvas')?.dataset.ready==='true');
 for(const [format,point] of Object.entries(position))assert.deepEqual((await saved()).captionPositions[format],point);
 if(position.vertical){await chooseOutput(page,'vertical');await page.getByRole('button',{name:'Subtítulos',exact:true}).click();await page.getByRole('button',{name:'Restablecer ubicación',exact:true}).click();await page.waitForTimeout(350);const reset=await saved();assert.equal(reset.captionPositions.vertical,undefined);for(const format of Object.keys(position).filter(f=>f!=='vertical'))assert.deepEqual(reset.captionPositions[format],position[format]);}
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,results},null,2));console.log('PASS positions persist across formats/reopen; drag, click editing, cancel and MP4',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}

