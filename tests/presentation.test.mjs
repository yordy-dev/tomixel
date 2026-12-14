import {test} from 'node:test';
import assert from 'node:assert/strict';
const overlaps=(a,b)=>Math.min(a.x+a.width,b.x+b.width)>Math.max(a.x,b.x)&&Math.min(a.y+a.height,b.y+b.height)>Math.max(a.y,b.y);
import {build} from 'esbuild';
import {createRequire} from 'node:module';
await build({entryPoints:['shared/reframe.ts'],outfile:'test-results/presentation-model.cjs',bundle:true,platform:'node',format:'cjs'});
const {defaultFormat,normalizeFormat,compactFormat,activeFraming,withFraming,assignFrameRange,formatLayout,normalizeSources}=createRequire(import.meta.url)('../test-results/presentation-model.cjs');
await build({entryPoints:['shared/presentation.ts'],outfile:'test-results/presentation-geometry.cjs',bundle:true,platform:'node',format:'cjs'});
const {gradients,presetBackground,normalizeBackground,defaultHorizontal,changeHorizontalDesign,horizontalDesigns}=createRequire(import.meta.url)('../test-results/presentation-geometry.cjs');

test('Vertical 40/60 is preserved through saving, alongside old 30/70 and 50/50',()=>{
  for(const share of [30,40,50])assert.equal(normalizeFormat({...defaultFormat(),output:'vertical',cameraShare:share},8).cameraShare,share);
});
test('The approved output proportions survive the storage boundary',()=>{
  for(const output of ['horizontal','vertical','portrait','square'])assert.equal(normalizeFormat({...defaultFormat(),output},8).output,output);
});
test('Compact framing never overwrites vertical intervals or the other compact output',()=>{
  const original={...defaultFormat(),output:'portrait',ranges:[{id:'vertical',start:1,end:2,mode:'fixed',center:{x:.5,y:.5}}]};
  const changed=assignFrameRange(withFraming(original,{base:'follow'}),{id:'portrait',start:3,end:4,mode:'fit',center:{x:1,y:0}});
  const saved=normalizeFormat(changed,8);assert.equal(saved.ranges[0].id,'vertical');assert.equal(activeFraming(saved).ranges[0].id,'portrait');assert.equal(activeFraming(saved).base,'follow');
  assert.deepEqual(activeFraming({...saved,output:'square'}).ranges,[]);assert.equal(compactFormat(saved,'square').base,'fit');assert.equal(activeFraming({...saved,output:'vertical'}).ranges[0].id,'vertical');
});
test('Output geometry has exact proportions and split heights, without deforming circular cameras',()=>{
  for(const [output,ratio,share] of [['vertical',9/16,40],['portrait',4/5,40],['square',1,50]]){
    const edit=normalizeFormat({...defaultFormat(),output,cameraShare:40},8),layout=formatLayout(edit,1080);
    assert.equal(layout.width/layout.height,ratio);assert.ok(Math.abs(layout.camera.height/layout.height-share/100)<.002);assert.equal(layout.screen.y,layout.camera.height);assert.equal(layout.screen.height+layout.camera.height,layout.height);
    if(output==='vertical')continue;
    const bubble=formatLayout({...edit,[output]:{...compactFormat(edit,output),composition:'bubble'}},1080);assert.equal(bubble.camera.width,bubble.camera.height);assert.equal(bubble.screen.height,bubble.height);
  }
});

test('Split compositions retain their own custom background rather than another output palette',()=>{
  const background={preset:'custom',colors:['#17385a','#eddfcc'],angle:90};
  for(const output of ['vertical','portrait','square']){
    const input={...defaultFormat(),output,verticalBackground:background};
    if(output!=='vertical')input[output]={...compactFormat(input,output),background};
    assert.deepEqual(formatLayout(normalizeFormat(input,8),720).background,background);
  }
});
test('All horizontal corner and side choices remain inside the frame; separated designs never overlap',()=>{
  for(const {id} of horizontalDesigns)for(const side of ['left','right'])for(const edge of ['top','bottom']){
    const layout=formatLayout({...defaultFormat(),output:'horizontal',horizontal:{...defaultHorizontal(),design:id,position:`${edge}-${side}`}},1920);
    assert.equal(layout.width/layout.height,16/9);
    for(const r of [layout.screen,layout.camera]){assert.ok(r.x>=0&&r.y>=0);assert.ok(r.x+r.width<=layout.width&&r.y+r.height<=layout.height);}
    assert.equal(layout.camera.x<layout.width/2,side==='left');
    if(['esencial','ambiente','esquina'].includes(id))assert.equal(layout.camera.y<layout.height/2,edge==='top');
    if(['estudio','ventanas','esquina','presentacion'].includes(id))assert.equal(overlaps(layout.screen,layout.camera),false);
    if(id!=='ventanas')assert.equal(layout.camera.width,layout.camera.height);
  }
});
test('Changing horizontal designs remembers each background and retains the chosen camera corner',()=>{
  const h={...defaultHorizontal(),position:'top-right',background:presetBackground('aula')};
  const studio={...changeHorizontalDesign(h,'estudio'),background:presetBackground('grafito')};
  const back=changeHorizontalDesign(studio,'esencial');assert.equal(back.background.preset,'aula');assert.equal(back.position,'top-right');assert.equal(changeHorizontalDesign(back,'estudio').background.preset,'grafito');
});
test('Palette and storage reject invalid colors, angles, layouts and nested intervals',()=>{
  assert.equal(gradients.length,12);for(const g of gradients)assert.equal(normalizeBackground(presetBackground(g.id)).preset,g.id);
  for(const bg of [{preset:'missing',angle:130},{preset:'custom',angle:Infinity,colors:['#ffffff','#000000']},{preset:'custom',angle:90,colors:['red','url(x)']}])assert.throws(()=>normalizeBackground(bg));
  for(const patch of [{horizontal:{...defaultHorizontal(),title:'x'.repeat(81)}},{horizontal:{...defaultHorizontal(),position:'outside'}},{portrait:{...compactFormat(defaultFormat(),'portrait'),ranges:[{id:'bad',start:0,end:Infinity,mode:'fit',center:{x:0,y:0}}]}},{square:{...compactFormat(defaultFormat(),'square'),composition:'injected'}}])assert.throws(()=>normalizeFormat({...defaultFormat(),...patch},8));
});


test('Esencial and Ambiente design icons retain Esquina camera diameter',()=>{
 for(const width of [720,1920,3840])for(const position of ['top-left','top-right','bottom-left','bottom-right']){
  const layout=design=>formatLayout({...defaultFormat(),output:'horizontal',horizontal:{...defaultHorizontal(),design,position}},width),reference=layout('esquina');
  for(const design of ['esencial','ambiente']){
   const result=layout(design);assert.equal(result.camera.width,reference.camera.width,`${design}/${width}/${position}`);assert.equal(result.camera.height,result.camera.width);assert.equal(result.cameraRadius,result.camera.width/2);
   if(width===1920){const edgeX=position.endsWith('left')?result.camera.x:result.width-result.camera.x-result.camera.width,edgeY=position.startsWith('top')?result.camera.y:result.height-result.camera.y-result.camera.height;assert.deepEqual([edgeX,edgeY],design==='esencial'?[38,22]:[62,44]);}
  }
 }
});


test('Esencial and Ambiente retain the recorded small, medium and large proportions',()=>{
 for(const [size,pixels] of [['small',200],['medium',288],['large',358]])for(const design of ['esencial','ambiente']){
  const edit={...defaultFormat(),output:'horizontal',horizontal:{...defaultHorizontal(),design}},source={cameraBubble:{size,heightRatio:pixels/900}};
  for(const width of [1600,1920,3840]){const result=formatLayout(edit,width,source);assert.ok(Math.abs(result.camera.width-result.height*pixels/900)<=1);assert.equal(result.camera.width,result.camera.height);}
 }
});
test('Older Esencial and Ambiente sources use a stable small size without changing icons',()=>{
 for(const design of ['esencial','ambiente']){
  const edit={...defaultFormat(),output:'horizontal',horizontal:{...defaultHorizontal(),design}};
  assert.equal(formatLayout(edit,1920,{}).camera.width,200);assert.equal(formatLayout(edit,1920).camera.width,292);
 }
});

test('Source camera metadata survives normalization without being inferred from current settings',()=>{
 const input={version:1,duration:6,screen:{width:1920,height:1080},camera:{width:640,height:480},crop:{x:0,y:0,width:1,height:1},mirror:false,cursor:[],cameraBubble:{size:'small',heightRatio:200/900}};
 assert.deepEqual(normalizeSources(input,6).cameraBubble,input.cameraBubble);
 assert.equal(normalizeSources({...input,cameraBubble:undefined},6).cameraBubble,undefined);
 assert.throws(()=>normalizeSources({...input,cameraBubble:{size:'small',heightRatio:Infinity}},6));
});


test('Esquina uses an intermediate template camera while preserving icons, screen and corner anchors',()=>{
 for(const width of [720,1600,1920,3840])for(const position of ['top-left','top-right','bottom-left','bottom-right']){
  const edit={...defaultFormat(),output:'horizontal',horizontal:{...defaultHorizontal(),design:'esquina',position}},icon=formatLayout(edit,width);
  for(const source of [{},...['small','medium','large'].map((size,i)=>({cameraBubble:{size,heightRatio:[200,288,358][i]/900}}))]){
   const layout=formatLayout(edit,width,source);assert.ok(Math.abs(layout.camera.width-layout.height*.24)<=1);assert.equal(layout.camera.height,layout.camera.width);assert.equal(layout.cameraRadius,layout.camera.width/2);assert.deepEqual(layout.screen,icon.screen);
   const edges=l=>[position.endsWith('left')?l.camera.x:l.width-l.camera.x-l.camera.width,position.startsWith('top')?l.camera.y:l.height-l.camera.y-l.camera.height];assert.deepEqual(edges(layout),edges(icon));
   assert.equal(overlaps(layout.screen,layout.camera),false);if(width===1600)assert.equal(layout.camera.width,216);
  }
 }
});
