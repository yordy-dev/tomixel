import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
await build({entryPoints:['shared/camera-size.ts'],outfile:'test-results/camera-size.cjs',bundle:true,platform:'node',format:'cjs'});
const {cameraBubbleAtHeight,cameraBubbleForSize,normalizeCameraBubble}=createRequire(import.meta.url)('../test-results/camera-size.cjs');
test('Recorded bubble proportions use native display DIP dimensions rather than output resolution',()=>{
 for(const height of [720,900,1080,1440])for(const [size,diameter] of [['small',200],['medium',288],['large',358]])assert.equal(cameraBubbleAtHeight(size,height).heightRatio,diameter/height);
 const small=cameraBubbleAtHeight('small',900);assert.equal(cameraBubbleForSize('medium',small).heightRatio,288/900);assert.equal(cameraBubbleForSize('large',small).heightRatio,358/900);
 assert.equal(cameraBubbleAtHeight('small',900,148).heightRatio,148/900);
 for(const height of [0,-1])assert.equal(cameraBubbleAtHeight('small',height).heightRatio,200/1080);
 assert.equal(cameraBubbleAtHeight('small',.5).heightRatio,.95);
});
test('Recording camera metadata rejects unknown sizes and invalid proportions',()=>{
 const original={size:'small',heightRatio:200/900};assert.deepEqual(normalizeCameraBubble(original),original);assert.notEqual(normalizeCameraBubble(original),original);
 for(const heightRatio of [.01,.95])assert.equal(normalizeCameraBubble({size:'small',heightRatio}).heightRatio,heightRatio);
 for(const value of [null,{}, {size:'huge',heightRatio:.2},{size:'small',heightRatio:NaN},{size:'small',heightRatio:Infinity},{size:'small',heightRatio:0},{size:'small',heightRatio:2}])assert.throws(()=>normalizeCameraBubble(value));
});
