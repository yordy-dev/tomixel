export interface Bounds { x:number; y:number; width:number; height:number }
export const formatInspectorWidth=340,formatInspectorGap=12;
export function inspectorWidth(requested:number,workspace=Infinity) {
  const preferred=Number.isFinite(requested)?requested:formatInspectorWidth;
  return Math.round(Math.max(300,Math.min(440,preferred,workspace-480-formatInspectorGap)));
}
export interface PlacementDisplay { id:number; workArea:Bounds }
export interface PanelPlacement { displayId:number; right:number; top:number }
export interface CameraPlacement { displayId:number; horizontal:'left'|'right'; vertical:'top'|'bottom'; edgeX:number; edgeY:number }
export type PanelView='home'|'controller'|'settings'|'sources'|'library'|'preview'|'help';
export interface WindowPositions { version:2; views:Partial<Record<PanelView,PanelPlacement>>; camera?:CameraPlacement }
export const windowSizes:Record<string,[number,number]>={home:[380,462],'home-tutorial':[360,560],settings:[800,700],sources:[720,600],library:[800,700],preview:[1440,860],help:[720,700],controller:[450,175],'controller-zoom':[560,475]};
const views:PanelView[]=['home','controller','settings','sources','library','preview','help'];
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1000000;
const displayId=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v);
const unit=(v:number)=>Math.max(0,Math.min(1,v));
export function panelView(page:string):PanelView|undefined {return page.startsWith('controller')?'controller':page==='home-tutorial'?'home':views.includes(page as PanelView)?page as PanelView:undefined;}
export function panelInsets(page:string) {return page.startsWith('controller')?{right:7,top:5}:{right:10,top:8};}
function validPanel(p:PanelPlacement|undefined):p is PanelPlacement {return !!p&&displayId(p.displayId)&&[p.right,p.top].every(finite);}
function validCamera(c:CameraPlacement|undefined):c is CameraPlacement {return !!c&&displayId(c.displayId)&&[c.edgeX,c.edgeY].every(finite)&&['left','right'].includes(c.horizontal)&&['top','bottom'].includes(c.vertical);}
export function loadWindowPositions(input:unknown):WindowPositions {
  const value=input as WindowPositions,result:WindowPositions={version:2,views:{}};
  if(!value||value.version!==2)return result;
  for(const view of views){const p=value.views?.[view];if(validPanel(p))result.views[view]={displayId:p.displayId,right:p.right,top:p.top};}
  const c=value.camera;
  if(validCamera(c))result.camera={...c};
  return result;
}
export function placementDisplay(pref:{displayId:number}|undefined,displays:PlacementDisplay[],primary:PlacementDisplay) {return displays.find(d=>d.id===pref?.displayId)||primary;}
export function fitWindow(bounds:Bounds,area:Bounds):Bounds {
  const width=Math.min(bounds.width,area.width),height=Math.min(bounds.height,area.height);
  return {x:Math.round(Math.max(area.x,Math.min(bounds.x,area.x+area.width-width))),y:Math.round(Math.max(area.y,Math.min(bounds.y,area.y+area.height-height))),width,height};
}
export function panelBounds(page:string,pref:PanelPlacement|undefined,display:PlacementDisplay):Bounds {
  const [width,height]=windowSizes[page],area=display.workArea,inset=panelInsets(page);
  return fitWindow({x:area.x+area.width-(pref?.right??32)+inset.right-width,y:area.y+(pref?.top??32)-inset.top,width,height},area);
}
export function panelPreference(page:string,bounds:Bounds,display:PlacementDisplay):PanelPlacement {
  const inset=panelInsets(page),area=display.workArea;
  return {displayId:display.id,right:area.x+area.width-(bounds.x+bounds.width-inset.right),top:bounds.y+inset.top-area.y};
}
export function cameraBounds(pref:CameraPlacement|undefined,requested:number,display:PlacementDisplay):Bounds {
  const area=display.workArea,size=Math.max(32,Math.min(requested,area.width,area.height-24)),diameter=size-2;
  const p=pref||{horizontal:'left',vertical:'bottom',edgeX:32,edgeY:32};
  const x=p.horizontal==='left'?area.x+p.edgeX-1:area.x+area.width-p.edgeX-diameter-1;
  const y=p.vertical==='top'?area.y+p.edgeY-1:area.y+area.height-p.edgeY-diameter-1;
  return fitWindow({x,y,width:size,height:size+24},area);
}
export function cameraPreference(bounds:Bounds,display:PlacementDisplay):CameraPlacement {
  const area=display.workArea,diameter=bounds.width-2,left=bounds.x+1,top=bounds.y+1;
  const horizontal=left+diameter/2<area.x+area.width/2?'left':'right',vertical=top+diameter/2<area.y+area.height/2?'top':'bottom';
  return {displayId:display.id,horizontal,vertical,edgeX:horizontal==='left'?left-area.x:area.x+area.width-left-diameter,edgeY:vertical==='top'?top-area.y:area.y+area.height-top-diameter};
}
export function cameraNormalized(bounds:Bounds,display:PlacementDisplay) {
  const area=display.workArea,diameter=bounds.width-2;
  return {x:unit((bounds.x+1-area.x-32)/Math.max(1,area.width-diameter-64)),y:unit((bounds.y+1-area.y-32)/Math.max(1,area.height-diameter-64))};
}
