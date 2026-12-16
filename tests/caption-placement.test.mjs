import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
await build({entryPoints:{captions:'shared/captions.ts',reframe:'shared/reframe.ts','caption-export':'electron/main/caption-export.ts'},outExtension:{'.js':'.cjs'},bundle:true,platform:'node',format:'cjs',external:['electron'],outdir:'test-results/caption-placement'});
const require=createRequire(import.meta.url),{captionZone,captionsEnabled,withCaptionPosition}=require('../test-results/caption-placement/captions.cjs'),{normalizeFormat}=require('../test-results/caption-placement/reframe.cjs'),{subtitleASS}=require('../test-results/caption-placement/caption-export.cjs');
const base={output:'vertical',cameraShare:30,base:'fit',ranges:[]},ratios={horizontal:9/16,vertical:16/9,portrait:5/4,square:1};
test('All composed formats support legible captions, Original stays unchanged',()=>{
 for(const [output,ratio] of Object.entries(ratios)){const f={...base,output},z=captionZone(f,1080);assert.equal(captionsEnabled(f),true);assert.equal(z.frameHeight,1080*ratio);assert.ok(z.fontSize>=24);assert.ok(z.x>=0&&z.y>=0&&z.x+z.width<=1080&&z.y+z.height<=z.frameHeight);}
 assert.equal(captionsEnabled({...base,output:'original'}),false);assert.equal(captionsEnabled({...base,captionsEnabled:false}),false);
});
test('Dragged captions stay inside the image, preserve other format positions and survive saving',()=>{
 for(const [output,ratio] of Object.entries(ratios))for(const point of [{x:0,y:0},{x:1,y:1},{x:.4,y:.3}]){const f=withCaptionPosition({...base,output},point),saved=normalizeFormat(f,10);assert.deepEqual(saved.captionPositions[output],point);for(const width of [540,1080,2160]){const z=captionZone(saved,width);assert.ok(z.x>=0&&z.y>=0&&z.x+z.width<=width&&z.y+z.height<=width*ratio);}}
 const moved=withCaptionPosition(withCaptionPosition(base,{x:.4,y:.2}),{x:.6,y:.7},'square');assert.deepEqual(moved.captionPositions.vertical,{x:.4,y:.2});assert.deepEqual(moved.captionPositions.square,{x:.6,y:.7});
 for(const captionPositions of [{vertical:{x:NaN,y:.5}},{square:{x:2,y:.5}},{original:{x:.5,y:.5}}])assert.throws(()=>normalizeFormat({...base,captionPositions},10));
});
test('MP4 captions use the format height and the same moved anchor as preview geometry',()=>{
 const doc={version:1,revision:1,source:'microphone',language:'es',cues:[{id:'c1',start:0,end:2,text:'Hola mundo.'}]},plan={revision:1,entries:[{id:'c1',pages:[['Hola mundo.']]}]};
 for(const [output,ratio] of Object.entries(ratios)){const f=withCaptionPosition({...base,output},{x:.5,y:.25}),z=captionZone(f,1080),ass=subtitleASS(f,1080,doc,plan);assert.ok(ass.includes(`PlayResY: ${1080*ratio}`));assert.ok(ass.includes(`\\pos(${z.x+z.width/2},${z.y+(z.height-z.lineHeight)/2})`));}
});
