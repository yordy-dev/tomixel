import { _electron as electron } from 'playwright';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import ffmpeg from 'ffmpeg-static';

const output=path.resolve(`test-results/camera-start-position-${Date.now()}`),profile=path.join(output,'profile');
const position={x:.08,y:.92};
await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'window-positions.json'),JSON.stringify({camera:position}));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{onboardingVersion:5,cameraEnabled:true,micEnabled:false,systemAudio:false,countdown:0,screenFps:30,cameraFps:30,cameraResolution:720,cameraAutoLight:false,cameraBrightness:0,cameraContrast:0,cameraTemperature:0,cameraSaturation:0,cameraBackground:'none',cameraFrame:'normal',position:'top-right',size:'small',cursorEffects:false,autoSave:false}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const results=[];

async function check(file,expected,name) {
  const decoded=spawnSync(ffmpeg,['-v','error','-i',file,'-vf','fps=30,scale=160:90','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{windowsHide:true,maxBuffer:64*1024*1024});
  assert.equal(decoded.status,0,decoded.stderr.toString());
  const stride=160*90*3,centers=[],size=90*.25,margin=90*.025;
  const target={x:(margin+expected.x*(160-size-margin*2)+size/2)/160,y:(margin+expected.y*(90-size-margin*2)+size/2)/90};
  for(let at=0;at+stride<=decoded.stdout.length;at+=stride){
    let x=0,y=0,count=0;
    for(let pixel=0;pixel<160*90;pixel++){const index=at+pixel*3,r=decoded.stdout[index],g=decoded.stdout[index+1],b=decoded.stdout[index+2];if(g>145&&r<90&&b<160){x+=pixel%160;y+=Math.floor(pixel/160);count++;}}
    assert.ok(count>180,`${name}: frame ${centers.length} lost the camera (${count} pixels)`);
    centers.push({time:centers.length/30,x:x/count/160,y:y/count/90});
  }
  assert.ok(centers.length>=150,`${name}: needs at least five seconds`);
  const maxError=Math.max(...centers.map(p=>Math.max(Math.abs(p.x-target.x),Math.abs(p.y-target.y))));
  results.push({name,target,first:centers[0],last:centers.at(-1),maxError,frames:centers.length});
  await fs.writeFile(path.join(output,'results.json'),JSON.stringify({results},null,2));
  assert.ok(maxError<.035,`${name}: camera jumps before reaching its saved position: ${JSON.stringify(results.at(-1))}`);
}

async function run(name,expected) {
  const app=await electron.launch({args:['.'],env,chromiumSandbox:true});
  try{
    const page=await app.firstWindow();page.setDefaultTimeout(40000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async constraints=>{
      if(!constraints.video)return get(constraints);
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
      const draw=()=>{const context=canvas.getContext('2d');context.fillStyle='#24d278';context.fillRect(0,0,640,360);};
      draw();const timer=setInterval(draw,33),stream=canvas.captureStream(30);
      for(const track of stream.getTracks()){const stop=track.stop.bind(track);track.stop=()=>{clearInterval(timer);stop();};}return stream;
    };});
    await page.reload();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
    if(name==='first-start'){
      let delta;for(let i=0;i<80;i++){delta=await app.evaluate(({BrowserWindow,screen},p)=>{const w=BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel Camera');if(!w)return null;const b=w.getBounds(),a=screen.getDisplayMatching(b).workArea;return {x:Math.round(a.x+31+p.x*(a.width-b.width-62))-b.x,y:Math.round(a.y+31+p.y*(a.height-b.width-62))-b.y};},position);if(delta)break;await page.waitForTimeout(100);}
      assert.ok(delta);await page.evaluate(delta=>window.desktop.moveBubble(delta),delta);await page.waitForTimeout(200);
    }
    await page.waitForFunction(()=>document.querySelector('.source-card strong')?.textContent&&!document.querySelector('.source-card strong')?.textContent.includes('Elegir'));
    await app.evaluate(async({BrowserWindow,screen})=>{
      const backdrop=new BrowserWindow({...screen.getPrimaryDisplay().bounds,show:false,frame:false,skipTaskbar:true,webPreferences:{sandbox:true}});
      await backdrop.loadURL('data:text/html,<title>Camera position fixture</title><body style="margin:0;background:%23153041;height:100vh"></body>');backdrop.showInactive();BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').show();
    });
    await page.getByRole('button',{name:'Iniciar grabación',exact:true}).click();await page.getByRole('button',{name:'Pausar',exact:true}).waitFor();await page.waitForTimeout(6200);
    await page.getByRole('button',{name:'Detener',exact:true}).click();await page.getByRole('heading',{name:'Así quedó tu grabación'}).waitFor();
    const item=(await page.evaluate(()=>window.desktop.library()))[0],source=path.join(profile,'videos','.pending',item.filename);
    await check(source,expected,`${name} WebM`);
    await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
    assert.equal(await page.locator('.final-video').evaluate(v=>v.currentTime),0,'Preview opens at exactly 00:00');
    const destination=path.join(output,`${name}.mp4`);await app.evaluate(({dialog},file)=>{dialog.showSaveDialog=async()=>({canceled:false,filePath:file});},destination);
    await page.getByRole('button',{name:'Descargar MP4',exact:true}).click();await page.getByText(/MP4 exportado:/).waitFor({timeout:90000});await check(destination,expected,`${name} MP4`);
    assert.deepEqual(errors,[]);
  }finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
}
await run('first-start',position);
await run('reopened',position);
console.log('PASS camera stays at its saved position from the first frame, WebM and MP4, including app restart:',output);
