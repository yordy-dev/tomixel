export type CaptionPreset='classic'|'accent'|'label'|'word'|'custom';
export interface CaptionStyle {preset:CaptionPreset;reveal:'progressive'|'accent'|'word';size:number;weight:400|600|700;color:string;accent:string;outline:number;shadow:boolean;background:boolean;backgroundColor:string;opacity:number}
export const captionPresets=[{id:'classic',name:'Clásico'},{id:'accent',name:'Acento'},{id:'label',name:'Etiqueta'},{id:'word',name:'Una palabra'}] as const;
export function defaultCaptionStyle(preset:CaptionPreset='classic'):CaptionStyle{return {preset,reveal:preset==='word'?'word':preset==='accent'?'accent':'progressive',size:preset==='word'?58:44,weight:600,color:preset==='label'?'#ffffff':'auto',accent:'#ff674f',outline:0,shadow:true,background:preset==='label',backgroundColor:'#17212b',opacity:.78};}
export function normalizeCaptionStyle(input:unknown):CaptionStyle{
  if(input===undefined)return defaultCaptionStyle();const value=input as Partial<CaptionStyle>;
  if(!value||typeof value!=='object'||!['classic','accent','label','word','custom'].includes(value.preset||''))throw new Error('El estilo de subtítulos no es válido.');
  const style={...defaultCaptionStyle(value.preset),...value};const color=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
  if(!['progressive','accent','word'].includes(style.reveal)||!Number.isFinite(style.size)||style.size<28||style.size>64||![400,600,700].includes(style.weight)||!(style.color==='auto'||color(style.color))||!color(style.accent)||!color(style.backgroundColor)||!Number.isFinite(style.outline)||style.outline<0||style.outline>4||!Number.isFinite(style.opacity)||style.opacity<0||style.opacity>1||typeof style.shadow!=='boolean'||typeof style.background!=='boolean')throw new Error('La apariencia del subtítulo no es válida.');return style as CaptionStyle;
}
