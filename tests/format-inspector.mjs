import {chooseOutput} from './helpers/format-controls.mjs';
import {_electron as electron} from 'playwright';
import fs from 'node:fs/promises';import path from 'node:path';import {randomUUID} from 'node:crypto';import assert from 'node:assert/strict';
const output=path.resolve(`test-results/format-inspector-${Date.now()}`),profile=path.join(output,'profile'),root=path.join(profile,'videos'),id=randomUUID();
await fs.mkdir(path.join(root,'.sources',id),{recursive:true});await fs.mkdir(path.join(root,'recordings'),{recursive:true});
const fixture=(await fs.readdir('test-results')).filter(p=>p.startsWith('vertical-export-')).sort().at(-1);assert.ok(fixture);
for(const name of ['screen','camera'])await fs.copyFile(path.join('test-results',fixture,`${name}.webm`),path.join(root,'.sources',id,`${name}.webm`));
await fs.copyFile(path.join('test-results',fixture,'main.webm'),path.join(root,'recordings',`${id}.webm`));
await fs.writeFile(path.join(root,'.sources',id,'sources.json'),JSON.stringify({version:1,duration:6,screen:{width:960,height:540},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,fps:30,cursor:[{time:0,x:0,y:.5},{time:6,x:1,y:.5}]}));
await fs.writeFile(path.join(root,'recordings.json'),JSON.stringify([{id,title:'Inspector de prueba',filename:`${id}.webm`,duration:6,size:100000,saved:true,hasSources:true,cuts:[{start:.25,end:.5}],createdAt:new Date().toISOString()}]));
await fs.writeFile(path.join(profile,'settings.json'),JSON.stringify({schemaVersion:12,settings:{cameraEnabled:false,micEnabled:false,onboardingVersion:5,shortcuts:Object.fromEntries(['record','pause','mic','zoom150','zoom200','cameraSmall','cameraMedium','cameraFullscreen','cameraImage'].map(k=>[k,'']))}}));
const env={...process.env,LOCAL_RECORDER_TEST_DIR:profile,LOCAL_RECORDER_PACKAGED_TEST:'1'};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({args:['.'],env,chromiumSandbox:true}),results=[],errors=[];
try{
 const page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));
 await page.getByRole('button',{name:'Biblioteca',exact:true}).click();await page.getByRole('button',{name:'Reproducir Inspector de prueba',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.final-video')?.readyState>=2);
 const bounds=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').getBounds());
 const before=await bounds(),videoWidth=await page.locator('.editor-player').evaluate(e=>e.clientWidth);
 await page.evaluate(()=>window.inspectorMaster=document.querySelector('.final-video'));
 assert.equal(await page.getByRole('button',{name:'Formato',exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Cerrar formato',exact:true}).count(),0);
 assert.equal(await page.getByRole('combobox',{name:'Formato de salida',exact:true}).count(),1,'El inspector debe tener un selector único de formato');
 const section=name=>page.getByRole('button',{name,exact:true}),select=page.getByRole('combobox',{name:'Formato de salida',exact:true});
 const saved=async predicate=>{const until=Date.now()+10000;while(Date.now()<until){const r=(await page.evaluate(()=>window.desktop.library()))[0];if(predicate(r.format))return r;await page.waitForTimeout(60);}throw new Error('No se guardó el cambio');};
 await section('Estudio').click();await saved(f=>f?.horizontal?.design==='estudio');
 await section('Fondo').click();assert.equal(await section('Diseño').getAttribute('aria-expanded'),'false');assert.equal(await section('Fondo').getAttribute('aria-expanded'),'true');
 assert.equal(await section('Personalizar').locator('.format-color-wheel').count(),1);
 await section('Personalizar').click();await section('Editar primer color').click();await page.getByRole('textbox',{name:'Código hexadecimal del color'}).fill('#17385A');await page.keyboard.press('Escape');
 await saved(f=>f.horizontal.background.colors[0]==='#17385a');assert.equal(await page.locator('.format-panel').isVisible(),true);
 await section('Diseño').click();await section('Ambiente').click();await section('Cámara').click();assert.equal(await section('Fondo').getAttribute('aria-expanded'),'false');assert.equal(await page.getByRole('group',{name:'Posición de cámara'}).getByRole('button').count(),4);
 await section('Arriba a la derecha').click();await saved(f=>f.horizontal.position==='top-right');
 await section('Diseño').click();await section('Ventanas').click();await section('Cámara').click();assert.equal(await page.getByRole('group',{name:'Posición de cámara'}).getByRole('button').count(),2);
 for(const output of ['vertical','portrait','square']){
  await chooseOutput(page,output);if(await section('Diseño').getAttribute('aria-expanded')!=='true')await section('Diseño').click();
  if(output==='vertical'){for(const share of [30,40,50]){await section(`${share} / ${100-share}`).click();await saved(f=>f.cameraShare===share);}}
  else{await section('Pantalla protagonista').click();await section('Cámara').click();assert.equal(await page.getByRole('group',{name:'Posición de cámara'}).getByRole('button').count(),4);}
  await section('Encuadre').click();await section('Seguir').click();await saved(f=>output==='vertical'?f.base==='follow':f[output]?.base==='follow');
 }
 await chooseOutput(page,'horizontal');if(await section('Diseño').getAttribute('aria-expanded')!=='true')await section('Diseño').click();await section('Estudio').click();
 assert.equal(await page.evaluate(()=>window.inspectorMaster===document.querySelector('.final-video')),true);
 assert.deepEqual((await page.evaluate(()=>window.desktop.library()))[0].cuts,[{start:.25,end:.5}]);
 const work=await app.evaluate(({screen,BrowserWindow})=>screen.getDisplayMatching(BrowserWindow.getAllWindows().find(w=>w.getTitle()==='Tomixel').getBounds()).workArea);
 assert.equal(before.width,Math.min(1440,work.width));assert.equal(before.height,Math.min(860,work.height));
 const divider=page.getByRole('separator',{name:'Ancho de Formato'});await divider.focus();await page.keyboard.press('ArrowLeft');assert.equal(await divider.getAttribute('aria-valuenow'),'350');await page.keyboard.press('Home');assert.equal(await divider.getAttribute('aria-valuenow'),'300');await page.keyboard.press('End');assert.equal(await divider.getAttribute('aria-valuenow'),'440');
 await page.waitForTimeout(180);const handle=await divider.boundingBox();await page.mouse.move(handle.x+handle.width/2,handle.y+handle.height/2);await page.mouse.down();await page.mouse.move(handle.x+handle.width/2+80,handle.y+handle.height/2,{steps:8});await page.waitForTimeout(100);assert.equal(await divider.getAttribute('aria-valuenow'),'360');await page.keyboard.press('Escape');await page.mouse.up();assert.equal(await divider.getAttribute('aria-valuenow'),'440');
 await divider.focus();await page.keyboard.press('Home');
 assert.equal(await page.evaluate(()=>document.querySelector('.final-video')===window.inspectorMaster),true);
 const geometry=await page.evaluate(()=>{const box=s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};return {video:box('.editor-player'),panel:box('.format-panel'),timeline:box('.visual-timeline'),actions:box('.trim-actions')};});
 assert.ok(geometry.panel.x>=geometry.video.right);assert.ok(geometry.video.width>600);assert.ok(geometry.timeline.height>=54&&geometry.timeline.height<=68);assert.ok(geometry.actions.bottom<geometry.timeline.y);assert.ok(geometry.timeline.width>geometry.video.width);
 await page.locator('.editor-player').hover();await section('Reproducir o pausar').click();await page.waitForFunction(()=>!document.querySelector('.final-video').paused);
 await page.getByRole('slider',{name:'Posición de reproducción'}).fill('1');await page.waitForFunction(()=>!document.querySelector('.final-video').paused);
 await section('Reproducir o pausar').click();await page.getByRole('slider',{name:'Posición de reproducción'}).fill('2');assert.equal(await page.locator('.final-video').evaluate(v=>v.paused),true);
 const controls=await page.locator('.player-control-bar').evaluate(el=>Array.from(el.children).map(c=>c.className));assert.deepEqual(controls,['editor-transport','player-progress','icon-button player-fullscreen']);
 await section('Pantalla completa').click();await page.waitForFunction(()=>!!document.fullscreenElement);await page.waitForFunction(()=>{const r=document.fullscreenElement.getBoundingClientRect();return Math.abs(r.width-innerWidth)<2&&Math.abs(r.height-innerHeight)<2;});await section('Salir de pantalla completa').click();await page.waitForFunction(()=>!document.fullscreenElement);
 await page.getByRole('textbox',{name:'Nombre de grabación'}).fill('Clase renombrada');await section('Guardar nombre').click();await page.waitForFunction(async()=>(await window.desktop.library())[0].title==='Clase renombrada');
 const timeline=await page.locator('.visual-timeline').boundingBox();await page.mouse.move(timeline.x+timeline.width*.4,timeline.y+25);await page.mouse.down();await page.mouse.move(timeline.x+timeline.width*.6,timeline.y+25,{steps:8});await page.mouse.up();await section('Eliminar tramo').click();await page.waitForFunction(async()=>(await window.desktop.library())[0].cuts.length===2);await section('Deshacer').click();await page.waitForFunction(async()=>(await window.desktop.library())[0].cuts.length===1);await section('Rehacer').click();await page.waitForFunction(async()=>(await window.desktop.library())[0].cuts.length===2);await section('Deshacer').click();
 await section('Volver').click();await page.getByRole('heading',{name:'Tus grabaciones',exact:true}).waitFor();await page.getByRole('button',{name:'Reproducir Clase renombrada',exact:true}).click();assert.deepEqual(await bounds(),before);assert.equal(await divider.getAttribute('aria-valuenow'),'300');
 results.push({geometry,controls});
 assert.deepEqual(errors,[]);results.push('Selector único, acordeones, colores, posiciones, cuatro formatos, persistencia, DOM, cortes, ancho y restauración');
 await fs.writeFile(path.join(output,'results.json'),JSON.stringify({passed:true,results},null,2));console.log('PASS format inspector B:',output);
}finally{await app.evaluate(({app})=>app.exit(0)).catch(()=>{});await app.close().catch(()=>{});}
