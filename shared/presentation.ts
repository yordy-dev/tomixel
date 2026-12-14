export type PresentationOutput = 'original' | 'horizontal' | 'vertical' | 'portrait' | 'square';
export type HorizontalDesign = 'esencial' | 'estudio' | 'ambiente' | 'ventanas' | 'esquina' | 'presentacion';
export type CameraPosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type PaletteCollection = 'neutros' | 'academicos' | 'creativos';
export interface Background { preset: string; colors: [string,string]; angle: 90 | 130 | 180 }
export interface HorizontalLayout { design: HorizontalDesign; position: CameraPosition; background: Background; title: string; backgrounds?:Partial<Record<HorizontalDesign,Background>>; preserveDetail?:boolean }
export interface Rect { x: number; y: number; width: number; height: number }
export interface PresentationLayout {
  width: number; height: number; screen: Rect; camera: Rect; screenRadius: number; cameraRadius: number;
  border: number; shadow: number; background: Background; title: { text: string; x: number; y: number; size: number } | null;
}
export interface PresentationSpec {
  output: PresentationOutput; cameraShare: 30 | 40 | 50; cameraHeightRatio?:number; horizontal?: HorizontalLayout;
  composition?: 'split' | 'bubble'; position?: CameraPosition; background?: Background;
}
export const outputNames: Record<PresentationOutput,string> = {original:'Original',horizontal:'Horizontal',vertical:'Vertical',portrait:'Retrato',square:'Cuadrado'};
export const outputRatios = {horizontal:[16,9],vertical:[9,16],portrait:[4,5],square:[1,1]} as const;
export const horizontalDesigns: {id:HorizontalDesign;name:string}[] = [
  {id:'esencial',name:'Esencial'},{id:'estudio',name:'Estudio'},{id:'ambiente',name:'Ambiente'},
  {id:'ventanas',name:'Ventanas'},{id:'esquina',name:'Esquina'},{id:'presentacion',name:'Presentación'}
];
export const gradients: {id:string;name:string;group:PaletteCollection;colors:[string,string]}[] = [
  {id:'tiza',name:'Tiza',group:'neutros',colors:['#fafafa','#d9dde2']},
  {id:'plata',name:'Plata',group:'neutros',colors:['#e6eaee','#a5aeb8']},
  {id:'grafito',name:'Grafito',group:'neutros',colors:['#45494f','#191b1f']},
  {id:'contraste',name:'Contraste',group:'neutros',colors:['#f4f4f4','#202124']},
  {id:'aula',name:'Aula',group:'academicos',colors:['#e0e9f0','#9fb5c9']},
  {id:'pergamino',name:'Pergamino',group:'academicos',colors:['#f5f0e6','#c9bda6']},
  {id:'salvia',name:'Salvia',group:'academicos',colors:['#dfe6df','#8d9f94']},
  {id:'azul-noche',name:'Azul noche',group:'academicos',colors:['#34475b','#141e2b']},
  {id:'aurora',name:'Aurora',group:'creativos',colors:['#a7cece','#c4b7dc']},
  {id:'terracota',name:'Terracota',group:'creativos',colors:['#ead5c3','#b88272']},
  {id:'lila',name:'Lila',group:'creativos',colors:['#e2d9ef','#a5accb']},
  {id:'atardecer',name:'Atardecer',group:'creativos',colors:['#efc9b9','#b39cc0']}
];
const designBackgrounds: Record<HorizontalDesign,string> = {esencial:'tiza',estudio:'plata',ambiente:'aula',ventanas:'grafito',esquina:'tiza',presentacion:'grafito'};
export function presetBackground(id: string): Background {
  const item=gradients.find(g=>g.id===id)||gradients[0];return {preset:item.id,colors:[...item.colors],angle:130};
}
export const defaultPosition: CameraPosition = 'bottom-left';
export const defaultHorizontal = (): HorizontalLayout => ({design:'esencial',position:defaultPosition,background:presetBackground('tiza'),title:''});
export const designBackground = (design:HorizontalDesign) => presetBackground(designBackgrounds[design]);
export function normalizeBackground(input: unknown): Background {
  const bg=input as Background;
  if(!bg||![90,130,180].includes(bg.angle))throw new Error('El fondo no es válido.');
  if(bg.preset==='custom') {
    if(!Array.isArray(bg.colors)||bg.colors.length!==2||!bg.colors.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))throw new Error('Los colores del fondo no son válidos.');
    return {preset:'custom',colors:[bg.colors[0].toLowerCase(),bg.colors[1].toLowerCase()],angle:bg.angle};
  }
  if(!gradients.some(g=>g.id===bg.preset))throw new Error('El fondo elegido no existe.');
  return {...presetBackground(bg.preset),angle:bg.angle};
}
export function normalizePosition(input: unknown): CameraPosition {
  if(!['top-left','top-right','bottom-left','bottom-right'].includes(input as string))throw new Error('La posición de cámara no es válida.');return input as CameraPosition;
}
export function normalizeHorizontal(input: unknown): HorizontalLayout {
  if(input===undefined)return defaultHorizontal();const h=input as HorizontalLayout;
  if(!validHorizontalHeader(h))throw new Error('El diseño horizontal no es válido.');
  const result:HorizontalLayout={design:h.design,position:normalizePosition(h.position),background:normalizeBackground(h.background),title:h.title};
  if(h.preserveDetail!==undefined){if(typeof h.preserveDetail!=='boolean')throw new Error('La opción de nitidez no es válida.');result.preserveDetail=h.preserveDetail;}
  if(h.backgrounds!==undefined)result.backgrounds=normalizeDesignBackgrounds(h);
  return result;
}
function validHorizontalHeader(h:HorizontalLayout) { return h&&horizontalDesigns.some(d=>d.id===h.design)&&typeof h.title==='string'&&h.title.length<=80&&!/[\x00-\x1f]/.test(h.title); }
function normalizeDesignBackgrounds(h:HorizontalLayout) {
  const history=h.backgrounds;if(!history||typeof history!=='object'||Array.isArray(history)||Object.keys(history).some(key=>!horizontalDesigns.some(d=>d.id===key)))throw new Error('Los fondos del catálogo no son válidos.');
  const result:Partial<Record<HorizontalDesign,Background>>={};for(const {id} of horizontalDesigns)if(id!==h.design&&history[id])result[id]=normalizeBackground(history[id]);return result;
}
export function changeHorizontalDesign(current:HorizontalLayout,design:HorizontalDesign):HorizontalLayout {
  if(current.design===design)return current;
  const backgrounds={...current.backgrounds,[current.design]:current.background},background=backgrounds[design]||designBackground(design);delete backgrounds[design];
  return {...current,design,background,backgrounds};
}
export const cornersAllowed = (design:HorizontalDesign) => ['esencial','ambiente','esquina'].includes(design);
export function outputSize(width: number, output: PresentationOutput) {
  const ratio=outputRatios[output==='original'?'horizontal':output],step=ratio[0]*2;
  const w=Math.max(step,Math.round(width/step)*step);return {width:w,height:w/ratio[0]*ratio[1]};
}
const even = (n:number) => Math.round(n/2)*2;
type RelativeRect = [number,number,number,number];
const designs: Record<HorizontalDesign,{screen:RelativeRect;camera:RelativeRect;radius:number}> = {
  esencial:{screen:[0,0,100,100],camera:[2,66,18,32],radius:0},
  estudio:{screen:[3,16.5,67,67],camera:[72,26.888889,26,46.222222],radius:12},
  ambiente:{screen:[7,7,86,86],camera:[81,68,15.75,28],radius:12},
  ventanas:{screen:[3,14,73,73],camera:[79,25,18,50],radius:10},
  esquina:{screen:[3,3,80,80],camera:[83,71,15.1875,27],radius:10},
  presentacion:{screen:[12,2,76,76],camera:[12,80,10.125,18],radius:10}
};
function positionedHorizontal(h:HorizontalLayout) {
  const base=designs[h.design];let screen=[...base.screen] as RelativeRect,camera=[...base.camera] as RelativeRect;
  const swap=(camera[0]<50)!==h.position.endsWith('left');
  const mirror=(r:RelativeRect):RelativeRect=>[100-r[0]-r[2],r[1],r[2],r[3]];
  const flip=(r:RelativeRect):RelativeRect=>[r[0],100-r[1]-r[3],r[2],r[3]];
  if(swap){camera=mirror(camera);if(['estudio','ventanas','esquina'].includes(h.design))screen=mirror(screen);}
  if(cornersAllowed(h.design)&&h.position.startsWith('top')){camera=flip(camera);if(h.design==='esquina')screen=flip(screen);}
  return {screen,camera,radius:base.radius};
}
function pixels(r:RelativeRect,width:number,height:number):Rect { return {x:even(r[0]*width/100),y:even(r[1]*height/100),width:even(r[2]*width/100),height:even(r[3]*height/100)}; }
export function presentationLayout(spec: PresentationSpec, width:number):PresentationLayout {
  const size=outputSize(width,spec.output);
  if(spec.output==='horizontal'||spec.output==='original')return horizontalLayout(spec.horizontal||defaultHorizontal(),size,spec.cameraHeightRatio);
  if(spec.composition==='bubble'&&spec.output!=='vertical')return bubbleLayout(spec,size);
  return splitLayout(spec,size);
}
function cornerCamera(h:HorizontalLayout,rect:Rect,width:number,height:number,heightRatio?:number):Rect {
  if(!cornersAllowed(h.design))return rect;
  const ratio=heightRatio!==undefined&&h.design==='esquina'?.24:heightRatio;
  const diameter=even(ratio===undefined?designs.esquina.camera[2]*width/100:Math.min(height*ratio,width*.9,height*.9));
  return {width:diameter,height:diameter,x:h.position.endsWith('left')?rect.x:rect.x+rect.width-diameter,y:h.position.startsWith('top')?rect.y:rect.y+rect.height-diameter};
}
function horizontalLayout(h:HorizontalLayout,size:{width:number;height:number},cameraHeightRatio?:number):PresentationLayout {
  const rect=positionedHorizontal(h),scale=size.width/1280,screen=pixels(rect.screen,size.width,size.height),originalCamera=pixels(rect.camera,size.width,size.height);
  if(h.design!=='ventanas')originalCamera.height=originalCamera.width;
  const camera=cornerCamera(h,originalCamera,size.width,size.height,cameraHeightRatio);
  return {...size,screen,camera,screenRadius:rect.radius*scale,cameraRadius:h.design==='ventanas'?10*scale:camera.width/2,border:3*scale,shadow:h.design==='esencial'?0:20*scale,background:h.background,title:horizontalTitle(h,size)};
}
function horizontalTitle(h:HorizontalLayout,size:{width:number;height:number}) {
  if(h.design!=='presentacion'||!h.title)return null;
  return {text:h.title,x:size.width*(h.position.endsWith('left')?.26:.12),y:size.height*.89,size:size.width*.021};
}
function bubbleLayout(spec:PresentationSpec,size:{width:number;height:number}):PresentationLayout {
  const diameter=even(size.width*.22),position=spec.position||defaultPosition;
  return {...size,screen:{x:0,y:0,...size},camera:{x:position.endsWith('left')?even(size.width*.02):size.width-diameter-even(size.width*.02),y:position.startsWith('top')?even(size.height*.02):size.height-diameter-even(size.height*.02),width:diameter,height:diameter},screenRadius:0,cameraRadius:diameter/2,border:3*size.width/1280,shadow:10*size.width/1280,background:spec.background||presetBackground('grafito'),title:null};
}
function splitLayout(spec:PresentationSpec,size:{width:number;height:number}):PresentationLayout {
  const share=spec.output==='portrait'?40:spec.output==='square'?50:spec.cameraShare,background=spec.background||presetBackground('grafito');
  const cameraHeight=even(size.height*share/100);
  return {...size,screen:{x:0,y:cameraHeight,width:size.width,height:size.height-cameraHeight},camera:{x:0,y:0,width:size.width,height:cameraHeight},screenRadius:0,cameraRadius:0,border:0,shadow:0,background,title:null};
}
export function gradientLine(bg:Background,width:number,height:number) {
  const radians=bg.angle*Math.PI/180,dx=Math.sin(radians),dy=-Math.cos(radians),length=Math.abs(width*dx)+Math.abs(height*dy);
  return {x0:width/2-dx*length/2,y0:height/2-dy*length/2,x1:width/2+dx*length/2,y1:height/2+dy*length/2};
}
export function backgroundCss(bg:Background) { return `linear-gradient(${bg.angle}deg,${bg.colors.join(',')})`; }
export function exportPresentationWidth(resolution:string,output:PresentationOutput,source?:{width:number;height:number}) {
  const short=resolution==='2160p'?2160:resolution==='1440p'?1440:resolution==='native'&&source?Math.min(source.width,source.height):1080;
  return output==='horizontal'?short*16/9:short;
}
