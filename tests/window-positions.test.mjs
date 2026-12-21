import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
await build({entryPoints:['shared/window-positions.ts'],outfile:'test-results/window-positions.cjs',bundle:true,platform:'node',format:'cjs'});
const p=createRequire(import.meta.url)('../test-results/window-positions.cjs');
const display={id:1,workArea:{x:0,y:0,width:1600,height:860}},other={id:2,workArea:{x:-1920,y:80,width:1920,height:1040}};
test('Independent defaults share a visual top/right margin and legacy positions reset once',()=>{
 const state=p.loadWindowPositions({main:{x:800,y:300},camera:{x:.5,y:.5}});assert.equal(state.version,2);assert.deepEqual(state.views,{});
 for(const view of ['home','controller','settings','sources']){
  const r=p.panelBounds(view,undefined,display),inset=p.panelInsets(view);
  assert.equal(display.workArea.width-(r.x+r.width-inset.right),32);assert.equal(r.y+inset.top,32);
 }
 assert.deepEqual(p.loadWindowPositions({...state,views:{home:{displayId:1,right:60,top:50}}}).views.home,{displayId:1,right:60,top:50});
 const windowsId=514651111,pref={displayId:windowsId,right:60,top:50},camera={displayId:windowsId,horizontal:'left',vertical:'bottom',edgeX:32,edgeY:80};
 assert.deepEqual(p.loadWindowPositions({version:2,views:{home:pref},camera}),{version:2,views:{home:pref},camera},'Windows monitor IDs are not limited to the coordinate range');
 const flush=p.panelBounds('home',{displayId:1,right:0,top:0},display);
 assert.equal(flush.x + flush.width,display.workArea.width);assert.equal(flush.y,0,'An intentional zero edge gap must not become the default margin');
});
test('Temporary clamping and independent auxiliary positions preserve the preferred anchor',()=>{
 const pref={displayId:1,right:32,top:600},snapshot=structuredClone(pref),large=p.panelBounds('settings',pref,display);
 assert.ok(large.y+large.height<=860);assert.deepEqual(pref,snapshot);
 const home=p.panelBounds('home',{...pref,top:50},display);assert.equal(home.y,42);
 const moved=p.panelPreference('settings',{x:200,y:70,width:800,height:700},display);
 assert.deepEqual(pref,snapshot);assert.notDeepEqual(p.panelBounds('settings',moved,display),home);
});
test('Camera anchors its visible circle and keeps the chosen edges through size changes',()=>{
 for(const size of [202,290,360]){
  const r=p.cameraBounds(undefined,size,display);assert.equal(r.x+1,32);assert.equal(860-(r.y+size-1),32);assert.ok(r.y+r.height<=860);
 }
 const r={x:180,y:470,width:202,height:226},pref=p.cameraPreference(r,display),larger=p.cameraBounds(pref,290,display);
 assert.equal(larger.x+1,r.x+1);assert.equal(larger.y+290-1,r.y+202-1);
 const normal=p.cameraNormalized(r,display);assert.ok(normal.x>0&&normal.x<1&&normal.y>0&&normal.y<1);
 for(const horizontal of ['left','right'])for(const vertical of ['top','bottom']){
  const edge={displayId:2,horizontal,vertical,edgeX:60,edgeY:70};
  const bounds=p.cameraBounds(edge,202,other);
  assert.equal(bounds.x,horizontal==='left'?-1861:-261);
  assert.equal(bounds.y,vertical==='top'?149:849);
  assert.deepEqual(p.cameraPreference(bounds,other),edge,'Each saved corner must round-trip on a monitor with a negative origin');
 }
});
test('Missing or scaled displays adapt temporarily without losing the saved monitor preference',()=>{
 const pref={displayId:2,right:44,top:55},saved=structuredClone(pref);
 assert.equal(p.placementDisplay(pref,[display,other],display).id,2);
 const fallback=p.placementDisplay(pref,[display],display);assert.equal(fallback.id,1);p.panelBounds('settings',pref,fallback);assert.deepEqual(pref,saved);
 assert.equal(p.placementDisplay(pref,[display,other],display).id,2);
 const small={id:2,workArea:{x:-800,y:0,width:640,height:480}},r=p.panelBounds('settings',pref,small);
 assert.ok(r.x>=-800&&r.y>=0&&r.x+r.width<=-160&&r.y+r.height<=480);
 const invalid=p.loadWindowPositions({version:2,views:{home:{displayId:2,right:NaN,top:Infinity}},camera:{edgeX:-99}});assert.deepEqual(invalid.views,{});assert.equal(invalid.camera,undefined);
});

test('Permanent editor stays within the active monitor without shrinking other windows',()=>{
 for(const area of [display.workArea,other.workArea,{x:0,y:0,width:1280,height:720}]){
  const r=p.panelBounds('preview',undefined,{id:1,workArea:area});
  assert.equal(r.width,Math.min(1440,area.width));assert.equal(r.height,Math.min(860,area.height));
  assert.ok(r.x>=area.x&&r.y>=area.y&&r.x+r.width<=area.x+area.width&&r.y+r.height<=area.y+area.height);
 }
 assert.deepEqual(p.windowSizes.home,[380,462]);assert.deepEqual(p.windowSizes.settings,[800,700]);
});
test('Inspector resizing limits retain useful video space and reject corrupt preferences',()=>{
 assert.equal(p.inspectorWidth(NaN),340);assert.equal(p.inspectorWidth(100),300);assert.equal(p.inspectorWidth(900),440);
 assert.equal(p.inspectorWidth(440,820),328);assert.equal(p.inspectorWidth(340,1200),340);
});
