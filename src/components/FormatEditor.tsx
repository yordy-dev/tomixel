import {useEffect,useRef,useState,type CSSProperties,type RefObject} from 'react';
import {RectangleVertical,UserRound,X} from 'lucide-react';
import {activeFraming,compactFormat,formatLayout,frameNames,withFraming,type EditorFormat,type EditorSources,type FrameMode} from '../../shared/reframe';
import {presentationDetailEnabled,presentationExportPlan,withPresentationDetail} from '../../shared/presentation-quality';
import type {Settings} from '../../shared/types';
import {Toggle} from './ui';
import {backgroundCss,changeHorizontalDesign,cornersAllowed,defaultHorizontal,designBackground,horizontalDesigns,outputNames,outputRatios,presetBackground,type Background,type CameraPosition,type HorizontalLayout,type PresentationOutput,type Rect} from '../../shared/presentation';
import {GradientEditor} from './GradientEditor';
import '../presentation.css';

const modes:FrameMode[]=['fixed','follow','fit'];
function formatListeners(details:RefObject<HTMLDetailsElement|null>,close:()=>void,locate:()=>void) {
  const outside=(e:PointerEvent)=>{if(details.current&&!details.current.contains(e.target as Node))close();};
  const escape=(e:KeyboardEvent)=>closeFormatOnEscape(e,details,close);
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);window.addEventListener('resize',locate);window.addEventListener('scroll',locate,true);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);window.removeEventListener('resize',locate);window.removeEventListener('scroll',locate,true);};
}
function closeFormatOnEscape(event:KeyboardEvent,details:RefObject<HTMLDetailsElement|null>,close:()=>void) {if(event.key==='Escape'&&!event.defaultPrevented){close();details.current?.querySelector('summary')?.focus();}}
function useFormatMenu() {
  const details=useRef<HTMLDetailsElement>(null),[open,setOpen]=useState(false),[position,setPosition]=useState({top:100,right:16,maxHeight:500});
  function locate(){const r=details.current?.getBoundingClientRect();if(!r)return;const top=Math.max(12,Math.min(r.bottom+8,window.innerHeight-420)),width=Math.min(440,window.innerWidth-24),right=Math.min(window.innerWidth-width-12,Math.max(12,window.innerWidth-r.right));setPosition({top,right,maxHeight:window.innerHeight-top-12});}
  function toggle(){if(!open)locate();setOpen(!open);}
  useEffect(()=>{if(open)return formatListeners(details,()=>setOpen(false),locate);},[open]);
  return {details,open,position,toggle,close:()=>setOpen(false)};
}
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
    {h.design==='presentacion'&&<label className="format-title-input">Texto opcional<input aria-label="Texto de presentación" maxLength={80} value={h.title} onChange={e=>update({...h,title:e.target.value})}/></label>}
    {h.design!=='esencial'&&<GradientEditor key={h.design} value={h.background} change={background=>update({...h,background})} reset={()=>update({...h,background:designBackground(h.design)})}/>}
    <PositionMap position={h.position} corners={cornersAllowed(h.design)} choose={position=>update({...h,position})}/>
  </>;
}
function CompactChoices({value,change}:ControlsProps) {
  if(value.output!=='portrait'&&value.output!=='square')return null;const output=value.output,c=compactFormat(value,output),share=output==='portrait'?40:50;
  return <><span className="format-label">Diseño</span><div className="format-compositions">{(['split','bubble'] as const).map(composition=>{const edit={...value,[output]:{...c,composition}};return <button key={composition} aria-label={composition==='split'?'Cámara y pantalla':'Pantalla protagonista'} aria-pressed={c.composition===composition} onClick={()=>change(edit)}><LayoutMiniature format={edit}/><span>{composition==='split'?'Cámara y pantalla':'Pantalla protagonista'}<small>{composition==='split'?`Reparto ${share} / ${100-share}`:'Cámara circular'}</small></span></button>;})}</div></>;
}
function compactOutput(value:EditorFormat) {return value.output==='portrait'||value.output==='square'?value.output:null;}
function reframedBackground(value:EditorFormat) {const output=compactOutput(value);return output?compactFormat(value,output).background:value.verticalBackground||presetBackground('grafito');}
function withBackground(value:EditorFormat,background:Background):EditorFormat {const output=compactOutput(value);return output?{...value,[output]:{...compactFormat(value,output),background}}:{...value,verticalBackground:background};}
function VerticalRatios({value,change}:ControlsProps) {
  if(value.output!=='vertical')return null;
  return <><span className="format-label">Diseño</span><div className="format-catalog format-vertical-designs" role="group" aria-label="Diseños de Vertical">{([30,40,50] as const).map(share=><button key={share} aria-label={`${share} / ${100-share}`} aria-pressed={value.cameraShare===share} onClick={()=>change({...value,cameraShare:share})}><LayoutMiniature format={{...value,cameraShare:share}}/><span>{share} / {100-share}</span></button>)}</div></>;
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
type MenuProps={value:EditorFormat;change:(next:EditorFormat)=>boolean;available:boolean;disabled:boolean;tracking:boolean;source:EditorSources|null;resolution:Settings['captureResolution']};
function ExportQuality({value,change,source,resolution}:MenuProps) {
  if(value.output==='original'||!source)return null;
  const enabled=presentationDetailEnabled(value),plan=presentationExportPlan(value,resolution,source);
  return <div className="format-export-quality"><div><span>Nitidez del MP4<small>Conservar detalle de pantalla</small></span><Toggle checked={enabled} onChange={preserveDetail=>change(withPresentationDetail(value,preserveDetail))} label="Conservar detalle de pantalla"/></div><p>Salida: <strong>{plan.width} × {plan.height}</strong>{plan.width!==plan.requestedWidth?` · Resolución elegida: ${plan.requestedWidth} × ${plan.requestedHeight}`:''}</p>{enabled&&<small>{plan.limited?'Límite de resolución: la pantalla aún se reduce. ':'Mayor resolución cuando hace falta. '}Puede tardar más y generar archivos más grandes.</small>}</div>;
}
function OutputChoices({value,change,available}:MenuProps) {return <div className="format-output-choices" role="group" aria-label="Formato de salida">{choices.map(output=>{const ratio=outputRatios[output];return <button key={output} aria-label={`${outputNames[output]} ${ratio[0]}:${ratio[1]}`} aria-pressed={output===value.output||output==='horizontal'&&value.output==='original'} disabled={!available&&output!=='horizontal'} onClick={()=>change({...value,output:available?output:'original'})}><span className="format-ratio-shape" style={{aspectRatio:`${ratio[0]}/${ratio[1]}`}}/><span>{outputNames[output]}<small>{ratio[0]}:{ratio[1]}</small></span></button>;})}</div>;}
function FormatFields(props:MenuProps) {
  const {value,change,available,disabled,tracking}=props,horizontal=value.output==='original'||value.output==='horizontal';
  return <fieldset className="format-fields" disabled={disabled}><OutputChoices {...props}/>
    {!available?<p className="format-note">Para separar cámara y pantalla, graba una toma nueva con cámara activada. Esta grabación conserva el original.</p>:horizontal?<HorizontalControls value={value} change={change} tracking={tracking}/>:<ReframedControls value={value} change={change} tracking={tracking}/>}
    <ExportQuality {...props}/>
    {value.output==='original'&&available&&<p className="format-note">Elige un diseño o conserva tu grabación original.</p>}
    {value.output!=='original'&&<><button className="text-button format-original" onClick={()=>change({...value,output:'original'})}>Usar original</button><p className="format-note">El original conserva el zoom y los marcos grabados.</p></>}
  </fieldset>;
}
export function FormatMenu(props:MenuProps) {
  const menu=useFormatMenu();
  return <details className="format-menu" ref={menu.details} open={menu.open}><summary className="secondary" role="button" aria-label="Formato" aria-expanded={menu.open} onClick={e=>{e.preventDefault();if(!props.disabled||menu.open)menu.toggle();}}><RectangleVertical size={17}/>Formato</summary>
    {menu.open&&<section className="format-popover" aria-label="Formato de salida" style={menu.position}><div className="format-title"><strong>Formato</strong><button className="icon-button" aria-label="Cerrar formato" onClick={menu.close}><X size={17}/></button></div>
      <FormatFields {...props}/>
    </section>}
  </details>;
}
