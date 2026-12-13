import {useId,useState,type CSSProperties,type ReactNode} from 'react';
import {ChevronDown,UserRound} from 'lucide-react';
import {activeFraming,compactFormat,formatLayout,frameNames,withFraming,type EditorFormat,type FrameMode} from '../../shared/reframe';
import {backgroundCss,changeHorizontalDesign,cornersAllowed,defaultHorizontal,designBackground,gradients,horizontalDesigns,presetBackground,type Background,type CameraPosition,type HorizontalLayout,type Rect} from '../../shared/presentation';
import {GradientEditor} from './GradientEditor';
import {OutputSelector} from './OutputSelector';
import '../presentation.css';

const modes:FrameMode[]=['fixed','follow','fit'];
export function ModeChoices({active,disabled,tracking,choose}:{active?:FrameMode;disabled:boolean;tracking:boolean;choose:(mode:FrameMode)=>void}) {
  return <div className="format-modes">{modes.map(mode=><button key={mode} aria-pressed={active===mode} disabled={disabled||mode==='follow'&&!tracking} onClick={()=>choose(mode)}>{frameNames[mode]}</button>)}</div>;
}
function rectStyle(r:Rect,width:number,height:number):CSSProperties {return {left:`${r.x/width*100}%`,top:`${r.y/height*100}%`,width:`${r.width/width*100}%`,height:`${r.height/height*100}%`};}
function miniatureLayout(format:EditorFormat) {
  const layout=formatLayout(format,320),h=format.horizontal||defaultHorizontal();
  if((format.output!=='original'&&format.output!=='horizontal')||!cornersAllowed(h.design))return layout;
  const diameter=formatLayout({...format,horizontal:{...h,design:'esquina'}},320).camera.width,r=layout.camera;
  const camera={width:diameter,height:diameter,x:h.position.endsWith('left')?r.x:r.x+r.width-diameter,y:h.position.startsWith('top')?r.y:r.y+r.height-diameter};
  return {...layout,camera,cameraRadius:diameter/2};
}
function LayoutMiniature({format}:{format:EditorFormat}) {
  const layout=miniatureLayout(format),camera=rectStyle(layout.camera,layout.width,layout.height),screen=rectStyle(layout.screen,layout.width,layout.height);
  return <span className="format-miniature" style={{background:backgroundCss(layout.background),aspectRatio:`${layout.width}/${layout.height}`}} aria-hidden="true"><span className="format-mini-screen" style={{...screen,borderRadius:layout.screenRadius/4}}><svg viewBox="0 0 120 68" preserveAspectRatio="none"><rect width="120" height="9" fill="#edf0f4"/><circle cx="6" cy="4.5" r="1.4" fill="#aeb8c6"/><circle cx="11" cy="4.5" r="1.4" fill="#c6ced8"/><rect x="10" y="19" width="58" height="4" rx="2" fill="#6f87a8"/><rect x="10" y="29" width="45" height="2.5" rx="1" fill="#c2ccd8"/><rect x="10" y="36" width="37" height="2.5" rx="1" fill="#c2ccd8"/><rect x="10" y="47" width="43" height="12" rx="2" fill="#edf2f7"/><path d="M76 54V23M76 54h33M79 47l8-10 7 5 13-18" fill="none" stroke="#8097b7" strokeWidth="2"/></svg></span><span className="format-mini-camera" style={{...camera,borderRadius:`${layout.cameraRadius/layout.camera.width*100}% / ${layout.cameraRadius/layout.camera.height*100}%`}}><UserRound/></span></span>;
}
function positionLabel(position:CameraPosition,corners:boolean) {return (corners?(position.startsWith('top')?'Arriba a la ':'Abajo a la '):'A la ')+(position.endsWith('left')?'izquierda':'derecha');}
function PositionMap({position,corners,choose}:{position:CameraPosition;corners:boolean;choose:(next:CameraPosition)=>void}) {
  const edge=position.startsWith('top')?'top':'bottom',label=positionLabel(position,corners);
  const choices=corners?(['top-left','top-right','bottom-left','bottom-right'] as const):([`${edge}-left`,`${edge}-right`] as const);
  return <div className="format-position"><div className="format-position-map" role="group" aria-label="Posición de cámara"><span className="format-position-screen" aria-hidden="true"><i/><i/><i/></span>{choices.map(p=><button key={p} aria-pressed={position===p} aria-label={positionLabel(p,corners)} title={positionLabel(p,corners)} data-position={p} data-corner={corners} onClick={()=>choose(p)}><UserRound size={19}/></button>)}</div><span className="format-position-description">{label}</span></div>;
}
type ControlsProps={value:EditorFormat;change:(next:EditorFormat)=>boolean;tracking:boolean};
function HorizontalDesigns({value,change}:ControlsProps) {
  const h=value.horizontal||defaultHorizontal();
  function update(next:HorizontalLayout){change({...value,output:'horizontal',horizontal:next});}
  return <div className="format-catalog">{horizontalDesigns.map(d=>{const next=changeHorizontalDesign(h,d.id),edit={...value,output:'horizontal' as const,horizontal:next};return <button key={d.id} aria-pressed={value.output==='horizontal'&&h.design===d.id} aria-label={d.name} onClick={()=>update(next)}><LayoutMiniature format={edit}/><span>{d.name}</span></button>;})}</div>;
}
function CompactChoices({value,change}:ControlsProps) {
  if(value.output!=='portrait'&&value.output!=='square')return null;const output=value.output,c=compactFormat(value,output),share=output==='portrait'?40:50;
  return <><div className="format-catalog format-reframed-designs">{(['split','bubble'] as const).map(composition=>{const edit={...value,[output]:{...c,composition}};return <button key={composition} aria-label={composition==='split'?'Cámara y pantalla':'Pantalla protagonista'} aria-pressed={c.composition===composition} onClick={()=>change(edit)}><LayoutMiniature format={edit}/><span>{composition==='split'?'Cámara y pantalla':'Pantalla protagonista'}<small>{composition==='split'?`${share} / ${100-share}`:'Cámara circular'}</small></span></button>;})}</div></>;
}
function compactOutput(value:EditorFormat) {return value.output==='portrait'||value.output==='square'?value.output:null;}
function reframedBackground(value:EditorFormat) {const output=compactOutput(value);return output?compactFormat(value,output).background:value.verticalBackground||presetBackground('grafito');}
function withBackground(value:EditorFormat,background:Background):EditorFormat {const output=compactOutput(value);return output?{...value,[output]:{...compactFormat(value,output),background}}:{...value,verticalBackground:background};}
function VerticalRatios({value,change}:ControlsProps) {
  if(value.output!=='vertical')return null;
  return <><div className="format-catalog format-reframed-designs" role="group" aria-label="Diseños de Vertical">{([30,40,50] as const).map(share=><button key={share} aria-label={`${share} / ${100-share}`} aria-pressed={value.cameraShare===share} onClick={()=>change({...value,cameraShare:share})}><LayoutMiniature format={{...value,cameraShare:share}}/><span>{share} / {100-share}</span></button>)}</div></>;
}
function CompactPosition({value,change}:ControlsProps) {
  const output=compactOutput(value);if(!output)return null;const compact=compactFormat(value,output);if(compact.composition!=='bubble')return null;
  return <PositionMap position={compact.position} corners choose={position=>change({...value,[output]:{...compact,position}})}/>;
}
const isHorizontal=(value:EditorFormat)=>value.output==='original'||value.output==='horizontal';
function BackgroundControls({value,change}:ControlsProps) {
  const h=value.horizontal||defaultHorizontal();
  if(isHorizontal(value))return <GradientEditor key={h.design} value={h.background} change={background=>change({...value,output:'horizontal',horizontal:{...h,background}})} reset={()=>change({...value,output:'horizontal',horizontal:{...h,background:designBackground(h.design)}})}/>;
  return <GradientEditor key={value.output} value={reframedBackground(value)} change={background=>change(withBackground(value,background))} reset={()=>change(withBackground(value,presetBackground(value.output==='portrait'?'tiza':value.output==='square'?'plata':'grafito')))}/>;
}
function CameraControls(props:ControlsProps) {
  const {value,change}=props,h=value.horizontal||defaultHorizontal();
  if(!isHorizontal(value))return <CompactPosition {...props}/>;
  return <PositionMap position={h.position} corners={cornersAllowed(h.design)} choose={position=>change({...value,output:'horizontal',horizontal:{...h,position}})}/>;
}
function FramingControls({value,change,tracking}:ControlsProps) {
  return <><ModeChoices active={activeFraming(value).base} disabled={false} tracking={tracking} choose={base=>change(withFraming(value,{base}))}/>{!tracking&&<p className="format-note">Sin trayectoria del cursor. Usa Fijo o Mostrar todo.</p>}</>;
}
type MenuProps={value:EditorFormat;change:(next:EditorFormat)=>boolean;available:boolean;disabled:boolean;tracking:boolean};
function OutputChoices({value,change,available,disabled}:MenuProps) {return <OutputSelector value={value.output==='original'?'horizontal':value.output} available={available} disabled={disabled} change={output=>change({...value,output:available?output:'original'})}/>;}

type Section='design'|'background'|'camera'|'framing';
function InspectorSection({label,summary,open,toggle,children}:{label:string;summary:ReactNode;open:boolean;toggle:()=>void;children:ReactNode}) {
  const id=useId();
  return <section className="format-section"><h3><button id={`${id}-title`} className="format-section-toggle" aria-label={label} aria-expanded={open} aria-controls={id} onClick={toggle}><strong>{label}</strong><span className="format-section-summary">{summary}</span><ChevronDown size={16} className={open?'expanded':''} aria-hidden="true"/></button></h3><div id={id} className="format-section-content" role="region" aria-labelledby={`${id}-title`} hidden={!open}>{children}</div></section>;
}
function designName(value:EditorFormat) {
  if(isHorizontal(value))return horizontalDesigns.find(d=>d.id===(value.horizontal||defaultHorizontal()).design)?.name;
  if(value.output==='vertical')return `${value.cameraShare} / ${100-value.cameraShare}`;
  return compactFormat(value,value.output==='square'?'square':'portrait').composition==='bubble'?'Pantalla protagonista':'Cámara y pantalla';
}
function InspectorSections(props:MenuProps) {
  const {value}=props,[selected,setSelected]=useState<Section|null>('design'),h=value.horizontal||defaultHorizontal(),horizontal=isHorizontal(value),compact=compactOutput(value);
  const background=horizontal?h.background:reframedBackground(value),hasBackground=!horizontal||h.design!=='esencial';
  const hasCamera=horizontal||!!compact&&compactFormat(value,compact).composition==='bubble';
  const sections:{id:Section;label:string;summary:ReactNode;content:ReactNode}[]=[{id:'design',label:'Diseño',summary:<span>{designName(value)}</span>,content:horizontal?<HorizontalDesigns {...props}/>:<><VerticalRatios {...props}/><CompactChoices {...props}/></>}];
  if(hasBackground)sections.push({id:'background',label:'Fondo',summary:<><i className="format-background-chip" style={{background:backgroundCss(background)}}/><span>{gradients.find(g=>g.id===background.preset)?.name||'Personalizado'}</span><i className="format-color-wheel"/></>,content:<BackgroundControls {...props}/>});
  if(hasCamera)sections.push({id:'camera',label:'Cámara',summary:<><UserRound size={18}/><span>{positionLabel(horizontal?h.position:compactFormat(value,compact!).position,horizontal?cornersAllowed(h.design):true)}</span></>,content:<CameraControls {...props}/>});
  if(!horizontal)sections.push({id:'framing',label:'Encuadre',summary:<span>{frameNames[activeFraming(value).base]}</span>,content:<FramingControls {...props}/>});
  const active=selected===null?null:sections.some(s=>s.id===selected)?selected:'design';
  return <div className="format-inspector-sections">{sections.map(s=><InspectorSection key={s.id} label={s.label} summary={s.summary} open={active===s.id} toggle={()=>setSelected(active===s.id?null:s.id)}>{s.content}</InspectorSection>)}</div>;
}
function FormatFields(props:MenuProps) {
  return <fieldset className="format-fields" disabled={props.disabled}><OutputChoices {...props}/>
    {!props.available?<p className="format-note">Para separar cámara y pantalla, graba una toma nueva con cámara activada. Esta grabación conserva el original.</p>:<InspectorSections {...props}/>}
  </fieldset>;
}
export function FormatPanel(props:MenuProps) {
  return <aside id="editor-format-panel" className="format-menu format-panel" role="region" aria-label="Formato de salida"><div className="format-title"><strong>Formato</strong></div><div className="format-popover"><FormatFields {...props}/></div></aside>;
}
