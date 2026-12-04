import { _electron as electron } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const root=path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1'));
const directory=decodeURIComponent(root), assets=path.join(directory,'assets');
const profile=path.resolve('test-results',`demo-flow-${Date.now()}`,'profile');
await fs.mkdir(assets,{recursive:true});await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:true,systemAudio:false,neuralNoiseSuppression:false,noiseSuppression:false,echoCancellation:false,autoGainControl:false,countdown:3,cameraAutoLight:false,cameraBackground:'none',cameraFrame:'normal',position:'bottom-right',theme:'light'}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true});
const metadata={}, errors=[];
async function shot(name,page,selectors={}) {
 await page.waitForTimeout(180);metadata[name]=await page.evaluate(()=>({width:innerWidth,height:innerHeight}));
 metadata[name].targets={};
 for(const [key,selector] of Object.entries(selectors)){const element=page.locator(selector).first();if(!await element.count())continue;const b=await element.boundingBox();if(b)metadata[name].targets[key]={x:b.x+b.width/2,y:b.y+b.height/2};}
 await page.screenshot({path:path.join(assets,`${name}.png`),omitBackground:true});
}
try{
 const page=await app.firstWindow();page.setDefaultTimeout(30000);page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  navigator.mediaDevices.enumerateDevices=async()=>[
   {deviceId:'demo-camera',groupId:'demo',kind:'videoinput',label:'Cámara de ejemplo',toJSON(){return this;}},
   {deviceId:'demo-mic',groupId:'demo',kind:'audioinput',label:'Micrófono de ejemplo',toJSON(){return this;}}
  ];
  navigator.mediaDevices.getUserMedia=async constraints=>{
   if(constraints.audio){const ac=new AudioContext(),osc=ac.createOscillator(),gain=ac.createGain(),destination=ac.createMediaStreamDestination();osc.frequency.value=165;gain.gain.value=.015;osc.connect(gain).connect(destination);osc.start();await ac.resume();const stream=destination.stream;for(const track of stream.getTracks()){const stop=track.stop.bind(track);track.stop=()=>{osc.stop();void ac.close();stop();};}return stream;}
   const c=document.createElement('canvas');c.width=640;c.height=360;const ctx=c.getContext('2d');
   const paint=()=>{ctx.fillStyle='#dce5e6';ctx.fillRect(0,0,640,360);ctx.fillStyle='#cbd9dc';ctx.fillRect(0,260,640,100);ctx.fillStyle='#738b95';ctx.beginPath();ctx.ellipse(320,128,52,58,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#49636e';ctx.beginPath();ctx.ellipse(320,365,128,130,0,0,Math.PI*2);ctx.fill();};
   paint();const timer=setInterval(paint,33),stream=c.captureStream(30);for(const track of stream.getTracks()){const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();};}return stream;
  };
 });
 await page.reload();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 const fixture=await fs.readFile(path.join(directory,'documento.html'),'utf8');
 const backdropId=await app.evaluate(async({BrowserWindow,screen},html)=>{const backdrop=new BrowserWindow({...screen.getPrimaryDisplay().bounds,show:false,frame:false,skipTaskbar:true,webPreferences:{sandbox:true}});await backdrop.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));backdrop.showInactive();BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').show();return backdrop.id;},fixture);
 const documentPage=app.windows().find(w=>w.url().startsWith('data:text/html'));
 await shot('documento',documentPage);
 await page.evaluate(async()=>{const c=await window.desktop.config();await window.desktop.setSettings({...c.settings,cameraEnabled:true});});
 await page.waitForTimeout(500);
 await shot('inicio',page,{source:'.source-card',record:'.record-button'});
 await page.locator('.source-card').click();await page.locator('.source-tile').first().waitFor();
 await shot('fuentes',page,{screen:'.source-tile'});
 await page.locator('.source-tile').first().click();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 await page.getByRole('button',{name:'Iniciar grabación',exact:true}).click();await page.getByRole('timer').waitFor();
 await shot('cuenta',page);
 await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();
 await shot('control',page,{zoom:'button[aria-label="Zoom 100%"]',stop:'.stop'});
 await documentPage.evaluate(()=>{document.querySelector('.formula').classList.add('selected');});
 await page.waitForTimeout(800);
 await page.getByRole('button',{name:'Zoom 100%',exact:true}).click();await page.getByRole('button',{name:'Zoom 150%',exact:true}).waitFor();await page.waitForTimeout(450);
 await shot('zoom',page,{stop:'.stop'});
 await documentPage.evaluate(()=>{document.querySelector('.formula').classList.remove('selected');document.querySelector('.export-menu').hidden=false;});
 await page.waitForTimeout(1000);
 await page.getByRole('button',{name:'Detener',exact:true}).click();await page.getByRole('heading',{name:'Así quedó tu grabación'}).waitFor();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 const title=page.getByRole('textbox',{name:'Nombre de grabación'});await title.fill('Explicación de fórmula');
 await page.locator('.editor-player').hover();
 await shot('editor',page,{save:'.preview-save',download:'.preview-actions .primary'});
 const item=(await page.evaluate(()=>window.desktop.library()))[0];assert.ok(item);
 await fs.copyFile(path.join(profile,'videos','.pending',item.filename),path.join(assets,'grabacion-real.webm'));
 const destination=path.join(assets,'exportacion-real.mp4');await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
 await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor();
 assert.deepEqual(errors,[]);metadata.validation={recording:item.id,duration:item.duration,exported:true,errors,profile,backdropId};
 await fs.writeFile(path.join(assets,'interface.json'),JSON.stringify(metadata,null,2));
 console.log('PASS Interfaz actual, cuenta atrás, grabación, zoom y exportación real capturados en perfil aislado.',metadata.validation);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
