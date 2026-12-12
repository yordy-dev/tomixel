import {_electron as electron} from 'playwright';
import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const output=path.resolve(`test-results/preview-native-detail-${Date.now()}`),profile=path.join(output,'profile');await fs.mkdir(profile,{recursive:true});
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{onboardingVersion:5,cameraEnabled:false,micEnabled:false}}));
for(const [file,name]of [['src/services/presentation-render.ts','Paint'],['shared/presentation-quality.ts','Quality'],['shared/reframe.ts','Model']])await build({entryPoints:[file],outfile:path.join(output,`${name}.js`),bundle:true,platform:'browser',format:'iife',globalName:name});
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true});
try{
 const page=await app.firstWindow();await page.getByRole('button',{name:'Iniciar grabación',exact:true}).waitFor();
 for(const name of ['Paint','Quality','Model'])await page.evaluate((await fs.readFile(path.join(output,`${name}.js`),'utf8'))+`;window.${name}=${name};`);
 const scores=await page.evaluate(()=>{
  const source=document.createElement('canvas');source.width=1600;source.height=900;const c=source.getContext('2d');c.fillStyle='white';c.fillRect(0,0,1600,900);c.fillStyle='#263340';
  for(let y=25;y<890;y+=21){c.font=`${[14,16,18][Math.floor(y/21)%3]}px Segoe UI`;for(const x of [12,540,1068])c.fillText('Texto natural 0123456789 · detalle de pantalla',x,y);}
  const camera=document.createElement('canvas');camera.width=640;camera.height=480;camera.getContext('2d').fillRect(0,0,640,480);
  for(const s of [source,camera])Object.defineProperties(s,{videoWidth:{value:s.width},videoHeight:{value:s.height},readyState:{value:2}});
  const meta={screen:{width:1600,height:900},crop:{x:0,y:0,width:1,height:1},cursor:[],duration:1,mirror:false},reference=c.getImageData(80,100,1400,700).data,results=[];
  function score(edit,width){
   const canvas=document.createElement('canvas');window.Paint.paintPresentation(canvas.getContext('2d'),source,camera,meta,edit,0,width);
   const r=window.Model.formatLayout(edit,width).screen,k=Math.min(r.width/1600,r.height/900),restored=document.createElement('canvas');restored.width=1600;restored.height=900;
   const ctx=restored.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,r.x+(r.width-1600*k)/2,r.y+(r.height-900*k)/2,1600*k,900*k,0,0,1600,900);
   const data=ctx.getImageData(80,100,1400,700).data;let error=0;for(let i=0;i<data.length;i+=4)error+=((data[i]+data[i+1]+data[i+2]-reference[i]-reference[i+1]-reference[i+2])/3)**2;
   const psnr=10*Math.log10(255**2/(error/(data.length/4)||1e-10));canvas.width=0;restored.width=0;return psnr;
  }
  for(const output of ['vertical','portrait','square']){
   const edit={...window.Model.defaultFormat(),output},beforeWidth=window.Quality.previewRenderWidth(output,315,1,false),afterWidth=window.Quality.presentationPreviewWidth(edit,meta,315,1,false);
   results.push({output,beforeWidth,afterWidth,before:score(edit,beforeWidth),after:score(edit,afterWidth)});
  }
  return results;
 });
 for(const result of scores)assert.ok(result.after>result.before+1,JSON.stringify(result));
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,scores},null,2));console.log(JSON.stringify({output,scores}));
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
