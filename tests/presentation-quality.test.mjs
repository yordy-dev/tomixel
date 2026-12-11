import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
await build({entryPoints:['shared/presentation-quality.ts'],outfile:'test-results/presentation-quality.cjs',bundle:true,platform:'node',format:'cjs'});
const {previewRenderWidth,presentationExportPlan}=createRequire(import.meta.url)('../test-results/presentation-quality.cjs');
await build({entryPoints:['shared/reframe.ts'],outfile:'test-results/presentation-quality-model.cjs',bundle:true,platform:'node',format:'cjs'});
const {defaultFormat,normalizeFormat,formatLayout}=createRequire(import.meta.url)('../test-results/presentation-quality-model.cjs');
const source={screen:{width:1920,height:1080},crop:{x:0,y:0,width:1,height:1}};
const horizontal=(design,preserveDetail=false)=>({...defaultFormat(),output:'horizontal',horizontal:{design,position:'bottom-left',background:{preset:'tiza',colors:['#fafafa','#d9dde2'],angle:130},title:'',preserveDetail}});
test('Horizontal preview follows visible physical pixels, with bounded playback and pause budgets',()=>{
 assert.equal(previewRenderWidth('horizontal',1920,1,true),1920);
 assert.equal(previewRenderWidth('horizontal',960,2,true),1920);
 assert.equal(previewRenderWidth('horizontal',3840,1,true),2560);
 assert.equal(previewRenderWidth('horizontal',3840,1,false),3840);
 assert.ok(previewRenderWidth('vertical',600,2,true)>=1200);
 assert.ok(previewRenderWidth('portrait',600,2,false)>=1200);
});
test('Horizontal export automatically retains source detail regardless of legacy switches',()=>{
 for(const design of ['esencial','estudio','ambiente','ventanas','esquina','presentacion']){
  const edit=horizontal(design),plan=presentationExportPlan(edit,'1080p',source);
  const detailed=horizontal(design,true),native=presentationExportPlan(detailed,'1080p',source),layout=formatLayout(detailed,native.width);
  assert.deepEqual(plan,native,'A saved false switch must not reduce clarity');
  assert.ok(native.width>=1920&&native.width<=3840);assert.equal(native.width/native.height,16/9);
  assert.ok(Math.min(layout.screen.width/1920,layout.screen.height/1080)>=1,design);
 }
});
test('Detail calculation respects cropped/ultrawide sources and exposes the 4K limit',()=>{
 const edit=horizontal('estudio',true);
 assert.equal(presentationExportPlan(edit,'1080p',source).width,2880);
 assert.equal(presentationExportPlan(edit,'1080p',{...source,crop:{...source.crop,width:.5,height:.5}}).width,1920);
 const large=presentationExportPlan(edit,'1080p',{...source,screen:{width:3840,height:2160}});assert.equal(large.width,3840);assert.equal(large.limited,true);
 const wide=presentationExportPlan(edit,'1080p',{...source,screen:{width:3440,height:1440}});assert.equal(wide.limited,true);
 const tall=presentationExportPlan(edit,'1080p',{...source,screen:{width:1080,height:1920}});assert.equal(tall.width,3840);assert.equal(tall.limited,true);
 assert.equal(presentationExportPlan({...edit,output:'vertical'},'1080p',source).width,1926);
});
test('Old drafts stay valid, invalid legacy flags are rejected and Original keeps its requested resolution',()=>{
 const old=horizontal('estudio');delete old.horizontal.preserveDetail;
 assert.equal(normalizeFormat(old,6).horizontal.preserveDetail,undefined);
 assert.equal(presentationExportPlan({...defaultFormat(),output:'horizontal'},'1080p',source).width,1920);
 assert.equal(normalizeFormat(horizontal('estudio',true),6).horizontal.preserveDetail,true);
 assert.throws(()=>normalizeFormat({...old,horizontal:{...old.horizontal,preserveDetail:'yes'}},6));
 const original={...defaultFormat(),verticalPreserveDetail:true};
 assert.deepEqual(presentationExportPlan(original,'1080p',{...source,screen:{width:7680,height:4320}}),presentationExportPlan(defaultFormat(),'1080p'));
});
