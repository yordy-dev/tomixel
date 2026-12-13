import {chooseOutput} from './helpers/format-controls.mjs';
import {_electron as electron} from 'playwright';
import fs from 'node:fs/promises';import path from 'node:path';import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
const output=path.resolve(`test-results/design-miniatures-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID();
await fs.mkdir(path.join(root,'.sources',id),{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
const fixture=(await fs.readdir('test-results')).filter(p=>p.startsWith('vertical-export-')).sort().at(-1);assert.ok(fixture);
for(const name of ['screen','camera'])await fs.copyFile(path.join('test-results',fixture,`${name}.webm`),path.join(root,'.sources',id,`${name}.webm`));
await fs.copyFile(path.join('test-results',fixture,'main.webm'),path.join(root,'recordings',`${id}.webm`));
await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify({version:1,duration:6,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[{time:0,x:0,y:.5},{time:6,x:1,y:.5}]}));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Inspector de prueba',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,cuts:[{start:.25,end:.5}],createdAt:new Date().toISOString()}]));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,shortcuts:Object.fromEntries(['record','pause','mic','zoom150','zoom200','cameraSmall','cameraMedium','cameraFullscreen','cameraImage'].map(k=>[k,'']))}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const target=process.env.TOMIXEL_EXECUTABLE?{executablePath:path.resolve(process.env.TOMIXEL_EXECUTABLE),args:[]}:{args:['.']};
const app=await electron.launch({...target,env,chromiumSandbox:true}),results=[],errors=[];
try{
 const page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Inspector de prueba',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);

 const application=await app.evaluate(({app})=>({packaged:app.isPackaged,version:app.getVersion()}));
 if(process.env.TOMIXEL_EXECUTABLE){assert.equal(application.packaged,true);assert.equal(application.version,JSON.parse(await fs.readFile('package.json','utf8')).version);}
 const measurements=[],anchors=new Map();
 for(const corner of ['Abajo a la izquierda','Arriba a la derecha','Arriba a la izquierda','Abajo a la derecha']){
  await page.getByRole('button',{name:'Cámara',exact:true}).click();await page.getByRole('button',{name:corner,exact:true}).click();await page.getByRole('button',{name:'Diseño',exact:true}).click();
 for(const key of ['Home','End']){
  const divider=page.getByRole('separator',{name:'Ancho de Formato'});await divider.focus();await page.keyboard.press(key);
  for(const name of ['Esencial','Ambiente','Esquina']){
   const value=await page.getByRole('button',{name,exact:true}).locator('.format-mini-camera').evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {width:r.width,height:r.height,radius:s.borderTopLeftRadius,left:el.style.left,top:el.style.top};});
   measurements.push({corner,key,name,...value});const anchor=`${corner}/${name}`;if(anchors.has(anchor))assert.deepEqual([value.left,value.top],anchors.get(anchor));else anchors.set(anchor,[value.left,value.top]);assert.ok(Math.abs(value.width-value.height)<.5,JSON.stringify({name,...value}));assert.equal(value.radius,'50%',JSON.stringify({name,...value}));
  }
  const sizes=measurements.filter(m=>m.key===key&&m.corner===corner);assert.ok(sizes.every(m=>Math.abs(m.width-sizes[0].width)<.5),JSON.stringify(sizes));
 }
 }
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,application,measurements},null,2));console.log('PASS design miniature circles:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
