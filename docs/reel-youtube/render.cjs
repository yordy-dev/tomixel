const {chromium}=require('../../node_modules/playwright');
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{pathToFileURL}=require('url');
const root=__dirname,ffmpeg=require('../../node_modules/ffmpeg-static');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:"C:/Users/yodrf/AppData/Local/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-win64/chrome-headless-shell.exe"});const page=await browser.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.join(root,'index.html')).href+'?clean=1');await page.waitForFunction(()=>window.OPENER?.ready);await page.evaluate(()=>document.fonts.ready);await fs.promises.mkdir(path.join(root,'qa'),{recursive:true});
const times=[0,2.5,5.7,7.5,9.5,12,15,18,20.8,22.5,25,28.5];
for(const t of times){await page.evaluate(t=>window.OPENER.seekFrame(t),t);await page.screenshot({path:path.join(root,'qa',String(t)+'.png')});}
fs.writeFileSync(path.join(root,'qa/results.json'),JSON.stringify({errors,duration:await page.evaluate(()=>window.OPENER.DURATION),frames:times},null,2));
if(process.argv.includes('--qa')){await browser.close();return}
const out=path.join(root,'Tomixel-Short-30s.mp4');const enc=spawn(ffmpeg,['-y','-hide_banner','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-i',path.join(root,fs.existsSync(path.join(root,'assets/mezcla-alberto.wav'))?'assets/mezcla-alberto.wav':'assets/music.wav'),'-map','0:v','-map','1:a','-c:v','libx264','-preset','fast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-t','30','-movflags','+faststart',out],{windowsHide:true});let log='';enc.stderr.on('data',d=>log+=d);const done=new Promise((res,rej)=>{enc.on('error',rej);enc.on('close',code=>code?rej(new Error(log)):res())});
for(let i=0;i<900;i++){await page.evaluate(t=>window.OPENER.seekFrame(t),i/30);const frame=await page.screenshot({type:'jpeg',quality:95});if(!enc.stdin.write(frame))await new Promise(r=>enc.stdin.once('drain',r));if(i%90===0)console.log('Rendered '+i+'/900 frames');}enc.stdin.end();await done;await browser.close();fs.writeFileSync(path.join(root,'qa/encode.log'),log);console.log(out);
})().catch(e=>{console.error(e);process.exit(1)});


