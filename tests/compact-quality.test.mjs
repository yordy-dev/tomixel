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

test('Compact preview keeps source detail before display scaling without exceeding playback budgets',()=>{
 const native={...source,screen:{width:1600,height:900}};
 for(const edit of cases)for(const playing of [false,true]){
  const width=quality.presentationPreviewWidth(edit,native,315,1,playing),layout=formatLayout(edit,width);
  assert.ok(width>quality.previewRenderWidth(edit.output,315,1,playing),'A full screen must not first collapse into the old small intermediate canvas');
  assert.ok(layout.width*layout.height<=(playing?2560*1440:3840*2160));
  assert.ok(Math.max(layout.width,layout.height)<=(playing?2560:3840));
 }
 const horizontal={...defaultFormat(),output:'horizontal'};
 assert.equal(quality.presentationPreviewWidth(horizontal,native,900,1,true),quality.previewRenderWidth('horizontal',900,1,true));
 assert.equal(quality.presentationPreviewWidth(defaultFormat(),native,315,1,false),quality.previewRenderWidth('original',315,1,false));
});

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
test('Automatic compact detail ignores old switches without changing saved composition or framing',()=>{
 for(const edit of cases){
  const plan=quality.presentationExportPlan(edit,'1080p',source);
  for(const legacy of [false,true]){
   const old={...edit,verticalPreserveDetail:legacy,...(edit.output==='vertical'?{}:{[edit.output]:{...edit[edit.output],preserveDetail:legacy}})},saved=normalizeFormat(old,4);
   assert.deepEqual(quality.presentationExportPlan(saved,'1080p',source),plan,'Old switches must not disable automatic detail');
   assert.deepEqual(formatLayout(saved,1080),formatLayout(edit,1080));
  }
 }
 assert.throws(()=>normalizeFormat({...defaultFormat(),verticalPreserveDetail:'true'},4));
 for(const output of ['portrait','square'])assert.throws(()=>normalizeFormat({...defaultFormat(),output,[output]:{...compactFormat(defaultFormat(),output),preserveDetail:'true'}},4));
});
test('Automatic detail preserves source pixels in fit and includes fit intervals without needless fill enlargement',()=>{
 for(const edit of cases){
  const plan=quality.presentationExportPlan(edit,'1080p',source),layout=formatLayout(edit,plan.width);
  assert.ok(Math.min(layout.screen.width/1920,layout.screen.height/1080)>=1,JSON.stringify({edit,plan}));
  assert.ok(plan.width*plan.height<=3840*2160);assert.equal(plan.limited,false);
  const fill=withFraming(edit,{base:'follow'}),filled=quality.presentationExportPlan(fill,'1080p',source);
  assert.ok(filled.width<=plan.width);
  const mixed=withFraming(fill,{ranges:[{id:'fit',start:1,end:2,mode:'fit',center:{x:.5,y:.5}}]});
  assert.equal(quality.presentationExportPlan(mixed,'1080p',source).width,plan.width);
 }
 assert.equal(quality.presentationExportPlan(cases[0],'1080p',{...source,screen:{width:640,height:360}}).width,1080);
 assert.equal(quality.presentationExportPlan(cases[0],'1080p').width,1080,'Missing sources must retain the requested dimensions');
});
test('Compact detail respects crops, 4K budgets and explicit native resolution',()=>{
 for(const edit of cases){
  const huge={...source,screen:{width:7680,height:4320}};
  const limited=quality.presentationExportPlan(edit,'1080p',huge);assert.equal(limited.limited,true);
  assert.ok(limited.width*limited.height<=3840*2160);assert.ok(Math.max(limited.width,limited.height)<=3840);
  const native=quality.presentationExportPlan(edit,'native',huge);assert.equal(native.requestedWidth,native.width);assert.equal(native.requestedHeight,native.height);
  const crop={...source,crop:{x:.25,y:.25,width:.5,height:.5}};
  assert.ok(quality.presentationExportPlan(edit,'1080p',crop).width<=quality.presentationExportPlan(edit,'1080p',source).width);
 }
});
