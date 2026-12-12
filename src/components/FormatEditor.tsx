import {useEffect,useRef,useState,type CSSProperties,type RefObject} from 'react';
import {RectangleVertical,UserRound,X} from 'lucide-react';
import {activeFraming,compactFormat,formatLayout,frameNames,withFraming,type EditorFormat,type FrameMode} from '../../shared/reframe';
import {backgroundCss,changeHorizontalDesign,cornersAllowed,defaultHorizontal,designBackground,horizontalDesigns,outputNames,outputRatios,presetBackground,type Background,type CameraPosition,type HorizontalLayout,type PresentationOutput,type Rect} from '../../shared/presentation';
import {GradientEditor} from './GradientEditor';
import '../presentation.css';

const modes:FrameMode[]=['fixed','follow','fit'];
export function ModeChoices({active,disabled,tracking,choose}:{active?:FrameMode;disabled:boolean;tracking:boolean;choose:(mode:FrameMode)=>void}) {
  return <div className="format-modes">{modes.map(mode=><button key={mode} aria-pressed={active===mode} disabled={disabled||mode==='follow'&&!tracking} onClick={()=>choose(mode)}>{frameNames[mode]}</button>)}</div>;
}
function rectStyle(r:Rect,width:number,height:number):CSSProperties {return {left:`${r.x/width*100}%`,top:`${r.y/height*100}%`,width:`${r.width/width*100}%`,height:`${r.height/height*100}%`};}
function LayoutMiniature({format}:{format:EditorFormat}) {
  const layout=formatLayout(format,320),camera=rectStyle(layout.camera,layout.width,layout.height),screen=rectStyle(layout.screen,layout.width,layout.height);
  return <span className="format-miniature" style={{background:backgroundCss(layout.background),aspectRatio:`${layout.width}/${layout.height}`}} aria-hidden="true"><span className="format-mini-screen" style={{...screen,borderRadius:layout.screenRadius/4}}/><span className="format-mini-camera" style={{...camera,borderRadius:layout.cameraRadius/4}}><UserRound/></span></span>;
}
function positionLabel(position:CameraPosition,corners:boolean) {return (corners?(position.startsWith('top')?'Arriba a la ':'Abajo a la '):'A la ')+(position.endsWith('left')?'izquierda':'derecha');}
function PositionMap({position,corners,choose}:{position:CameraPosition;corners:boolean;choose:(next:CameraPosition)=>void}) {
  const edge=position.startsWith('top')?'top':'bottom',label=positionLabel(position,corners);
  const choices=corners?(['top-left','top-right','bottom-left','bottom-right'] as const):([`${edge}-left`,`${edge}-right`] as const);
  return <div className="format-position"><span>Posición de cámara<small>{label}</small></span><div className="format-position-map" role="group" aria-label="Posición de cámara">{choices.map(p=><button key={p} aria-pressed={position===p} aria-label={positionLabel(p,corners)} title={positionLabel(p,corners)} data-position={p} data-corner={corners} onClick={()=>choose(p)}/>)}</div></div>;
}
type ControlsProps={value:EditorFormat;change:(next:EditorFormat)=>boolean;tracking:boolean};
function HorizontalControls({value,change}:ControlsProps) {
  const h=value.horizontal||defaultHorizontal();
  function update(next:HorizontalLayout){change({...value,output:'horizontal',horizontal:next});}
  return <><span className="format-label">Diseño</span><div className="format-catalog">{horizontalDesigns.map(d=>{const next=changeHorizontalDesign(h,d.id),edit={...value,output:'horizontal' as const,horizontal:next};return <button key={d.id} aria-pressed={value.output==='horizontal'&&h.design===d.id} aria-label={d.name} onClick={()=>update(next)}><LayoutMiniature format={edit}/><span>{d.name}</span></button>;})}</div>
    {h.design!=='esencial'&&<GradientEditor key={h.design} value={h.background} change={background=>update({...h,background})} reset={()=>update({...h,background:designBackground(h.design)})}/>}
    <PositionMap position={h.position} corners={cornersAllowed(h.design)} choose={position=>update({...h,position})}/>
  </>;
}
function CompactChoices({value,change}:ControlsProps) {
  if(value.output!=='portrait'&&value.output!=='square')return null;const output=value.output,c=compactFormat(value,output),share=output==='portrait'?40:50;
  return <><span className="format-label">Diseño</span><div className="format-catalog format-reframed-designs">{(['split','bubble'] as const).map(composition=>{const edit={...value,[output]:{...c,composition}};return <button key={composition} aria-label={composition==='split'?'Cámara y pantalla':'Pantalla protagonista'} aria-pressed={c.composition===composition} onClick={()=>change(edit)}><LayoutMiniature format={edit}/><span>{composition==='split'?'Cámara y pantalla':'Pantalla protagonista'}<small>{composition==='split'?`${share} / ${100-share}`:'Cámara circular'}</small></span></button>;})}</div></>;
}
function compactOutput(value:EditorFormat) {return value.output==='portrait'||value.output==='square'?value.output:null;}
function reframedBackground(value:EditorFormat) {const output=compactOutput(value);return output?compactFormat(value,output).background:value.verticalBackground||presetBackground('grafito');}
function withBackground(value:EditorFormat,background:Background):EditorFormat {const output=compactOutput(value);return output?{...value,[output]:{...compactFormat(value,output),background}}:{...value,verticalBackground:background};}
function VerticalRatios({value,change}:ControlsProps) {
  if(value.output!=='vertical')return null;
  return <><span className="format-label">Diseño</span><div className="format-catalog format-reframed-designs" role="group" aria-label="Diseños de Vertical">{([30,40,50] as const).map(share=><button key={share} aria-label={`${share} / ${100-share}`} aria-pressed={value.cameraShare===share} onClick={()=>change({...value,cameraShare:share})}><LayoutMiniature format={{...value,cameraShare:share}}/><span>{share} / {100-share}</span></button>)}</div></>;
}
function CompactPosition({value,change}:ControlsProps) {
  const output=compactOutput(value);if(!output)return null;const compact=compactFormat(value,output);if(compact.composition!=='bubble')return null;
  return <PositionMap position={compact.position} corners choose={position=>change({...value,[output]:{...compact,position}})}/>;
}
function ReframedControls(props:ControlsProps) {
  const {value,change,tracking}=props,output=value.output,background=reframedBackground(value);
  function chooseBackground(next:Background){change(withBackground(value,next));}
  return <><VerticalRatios {...props}/><CompactChoices {...props}/>
    <span className="format-label">Encuadre</span><ModeChoices active={activeFraming(value).base} disabled={false} tracking={tracking} choose={base=>change(withFraming(value,{base}))}/>
    {!tracking&&<p className="format-note">Sin trayectoria del cursor. Usa Fijo o Mostrar todo.</p>}
    <GradientEditor key={output} value={background} change={chooseBackground} reset={()=>chooseBackground(presetBackground(output==='portrait'?'tiza':output==='square'?'plata':'grafito'))}/>
    <CompactPosition {...props}/>
  </>;
}
const choices:Exclude<PresentationOutput,'original'>[]=['horizontal','vertical','portrait','square'];
type MenuProps={value:EditorFormat;change:(next:EditorFormat)=>boolean;available:boolean;disabled:boolean;tracking:boolean};
function OutputChoices({value,change,available}:MenuProps) {return <div className="format-output-choices" role="group" aria-label="Formato de salida">{choices.map(output=>{const ratio=outputRatios[output];return <button key={output} aria-label={`${outputNames[output]} ${ratio[0]}:${ratio[1]}`} aria-pressed={output===value.output||output==='horizontal'&&value.output==='original'} disabled={!available&&output!=='horizontal'} onClick={()=>change({...value,output:available?output:'original'})}><span className="format-ratio-shape" style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}}/><span>{outputNames[output]}<small>{ratio[0]}:{ratio[1]}</small></span></button>;})}</div>;}
function FormatFields(props:MenuProps) {
  const {value,change,available,disabled,tracking}=props,horizontal=value.output==='original'||value.output==='horizontal';
  return <fieldset className="format-fields" disabled={disabled}><OutputChoices {...props}/>
    {!available?<p className="format-note">Para separar cámara y pantalla, graba una toma nueva con cámara activada. Esta grabación conserva el original.</p>:horizontal?<HorizontalControls value={value} change={change} tracking={tracking}/>:<ReframedControls value={value} change={change} tracking={tracking}/>}
  </fieldset>;
}
export function FormatMenu({open,toggle,disabled,button}:{open:boolean;toggle:()=>void;disabled:boolean;button:RefObject<HTMLButtonElement|null>}) {
  return <button ref={button} className="secondary format-toggle" aria-label="Formato" aria-expanded={open} aria-controls="editor-format-panel" disabled={disabled&&!open} onClick={toggle}><RectangleVertical size={17}/>Formato</button>;
}
export function FormatPanel(props:MenuProps&{open:boolean;close:()=>void}) {
  const [retained,setRetained]=useState(props.open),close=useRef(props.close);close.current=props.close;
  useEffect(()=>{
    if(props.open){setRetained(true);return;}
    const timer=window.setTimeout(()=>setRetained(false),220);return()=>window.clearTimeout(timer);
  },[props.open]);
  useEffect(()=>{
    if(!props.open)return;
    const escape=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();close.current();}};
    document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);
  },[props.open]);
  return <div className="format-panel-slot" aria-hidden={!props.open} inert={!props.open}><aside id="editor-format-panel" className="format-menu format-panel" role="region" aria-label="Formato de salida">{(props.open||retained)&&<>
    <div className="format-title"><strong>Formato</strong><button className="icon-button" aria-label="Cerrar formato" onClick={props.close}><X size={17}/></button></div>
    <div className="format-popover"><FormatFields {...props}/></div>
  </>}</aside></div>;
}
