import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
await build({entryPoints:['shared/presentation-quality.ts'],outfile:'test-results/compact-quality.cjs',bundle:true,platform:'node',format:'cjs'});
await build({entryPoints:['shared/reframe.ts'],outfile:'test-results/compact-quality-model.cjs',bundle:true,platform:'node',format:'cjs'});
const require=createRequire(import.meta.url),quality=require('../test-results/compact-quality.cjs'),model=require('../test-results/compact-quality-model.cjs');
const {defaultFormat,compactFormat,normalizeFormat,formatLayout,withFraming}=model;
const source={screen:{width:1920,height:1080},crop:{x:0,y:0,width:1,height:1}};
const cases=[... [30,40,50].map(cameraShare=>({...defaultFormat(),output:'vertical',cameraShare})),...['portrait','square'].flatMap(output=>['split','bubble'].map(composition=>({...defaultFormat(),output,[output]:{...compactFormat(defaultFormat(),output),composition}})))];

test('Compact preview follows physical pixels and respects the same area and long-edge budgets',()=>{
 for(const output of ['vertical','portrait','square']){
  assert.ok(quality.previewRenderWidth(output,900,2,false)>=1800,output);
  for(const playing of [true,false]){
   const width=quality.previewRenderWidth(output,7680,3,playing),layout=formatLayout({...defaultFormat(),output},width);
   const edge=playing?2560:3840,pixels=playing?2560*1440:3840*2160;
   assert.ok(Math.max(layout.width,layout.height)<=edge,JSON.stringify(layout));
   assert.ok(layout.width*layout.height<=pixels,JSON.stringify(layout));
  }
 }
});
test('Each compact layout has independent persistent detail without changing composition or framing',()=>{
 assert.equal(quality.presentationDetailEnabled({...defaultFormat(),verticalPreserveDetail:true,horizontal:{preserveDetail:true}}),false,'Original must ignore detail flags retained for other outputs');
 for(const edit of cases){
  const enabled=quality.withPresentationDetail(edit,true),saved=normalizeFormat(enabled,4);
  assert.equal(quality.presentationDetailEnabled(saved),true);
  assert.deepEqual(formatLayout(enabled,1080),formatLayout(edit,1080));
  assert.equal(quality.presentationDetailEnabled({...enabled,output:'horizontal'}),false);
  const other=edit.output==='vertical'?'portrait':'vertical';
  assert.equal(quality.presentationDetailEnabled({...enabled,output:other}),false);
  assert.equal(quality.presentationDetailEnabled(quality.withPresentationDetail(saved,false)),false);
 }
 assert.throws(()=>normalizeFormat({...defaultFormat(),verticalPreserveDetail:'true'},4));
 for(const output of ['portrait','square'])assert.throws(()=>normalizeFormat({...defaultFormat(),output,[output]:{...compactFormat(defaultFormat(),output),preserveDetail:'true'}},4));
});
test('Detail preserves source pixels in fit, avoids pointless enlargement in fill, and includes fit intervals',()=>{
 for(const edit of cases){
  const normal=quality.presentationExportPlan(edit,'1080p',source);assert.equal(normal.width,1080);
  const enabled=quality.withPresentationDetail(edit,true),plan=quality.presentationExportPlan(enabled,'1080p',source),layout=formatLayout(enabled,plan.width);
  assert.ok(Math.min(layout.screen.width/1920,layout.screen.height/1080)>=1,JSON.stringify({edit,plan}));
  assert.ok(plan.width*plan.height<=3840*2160);assert.equal(plan.limited,false);
  const fill=withFraming(enabled,{base:'follow'}),filled=quality.presentationExportPlan(fill,'1080p',source);
  assert.ok(filled.width<=plan.width);
  const mixed=withFraming(fill,{ranges:[{id:'fit',start:1,end:2,mode:'fit',center:{x:.5,y:.5}}]});
  assert.equal(quality.presentationExportPlan(mixed,'1080p',source).width,plan.width);
 }
});
test('Compact detail respects crops, 4K budgets and explicit native resolution',()=>{
 for(const edit of cases){
  const enabled=quality.withPresentationDetail(edit,true),huge={...source,screen:{width:7680,height:4320}};
  const limited=quality.presentationExportPlan(enabled,'1080p',huge);assert.equal(limited.limited,true);
  assert.ok(limited.width*limited.height<=3840*2160);assert.ok(Math.max(limited.width,limited.height)<=3840);
  const native=quality.presentationExportPlan(enabled,'native',huge),original=quality.presentationExportPlan(edit,'native',huge);assert.equal(native.width,original.width);assert.equal(native.height,original.height);
  const crop={...source,crop:{x:.25,y:.25,width:.5,height:.5}};
  assert.ok(quality.presentationExportPlan(enabled,'1080p',crop).width<=quality.presentationExportPlan(enabled,'1080p',source).width);
 }
});
