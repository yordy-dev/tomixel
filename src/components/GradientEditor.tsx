import {useEffect,useRef,useState} from 'react';
import {X} from 'lucide-react';
import {backgroundCss,gradients,presetBackground,type Background,type PaletteCollection} from '../../shared/presentation';
import {hexToHsv,hsvToHex,type HSV} from '../services/editor-colors';

function ColorPicker({value,change,close}:{value:string;change:(color:string)=>void;close:()=>void}) {
  const [hsv,setHsv]=useState(()=>hexToHsv(value)),[hex,setHex]=useState(value),[invalid,setInvalid]=useState(false),input=useRef<HTMLInputElement>(null);
  useEffect(()=>{input.current?.focus();},[]);
  function choose(next:HSV){const color=hsvToHex(next);setHsv(next);setHex(color);setInvalid(false);change(color);}
  function point(event:React.PointerEvent<HTMLDivElement>) {const r=event.currentTarget.getBoundingClientRect();choose({...hsv,s:Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),v:1-Math.max(0,Math.min(1,(event.clientY-r.top)/r.height))});}
  return <section className="format-color-picker" aria-label="Selector de color" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}}}>
    <div className="format-picker-title"><strong>Elegir color</strong><button className="icon-button" aria-label="Cerrar selector de color" onClick={close}><X size={15}/></button></div>
    <div className="format-color-plane" aria-hidden="true" style={{background:`linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(${hsv.h} 100% 50%)`}} onPointerDown={e=>{e.preventDefault();input.current?.focus();e.currentTarget.setPointerCapture(e.pointerId);point(e);}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))point(e);}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}><span style={{left:`${hsv.s*100}%`,top:`${(1-hsv.v)*100}%`}}/></div>
    <label className="format-hue-label">Tono<input type="range" className="format-hue" aria-label="Tono del color" min="0" max="359" value={Math.round(hsv.h)} onChange={e=>choose({...hsv,h:Number(e.target.value)})}/></label>
    <label className="format-hex-label">HEX<input ref={input} aria-label="Código hexadecimal del color" aria-invalid={invalid} maxLength={7} value={hex.toUpperCase()} spellCheck={false} onChange={e=>{const next=e.target.value;setHex(next);setInvalid(false);if(/^#[0-9a-f]{6}$/i.test(next))choose(hexToHsv(next));}} onBlur={()=>setInvalid(!/^#[0-9a-f]{6}$/i.test(hex))}/><span style={{background:value}} aria-hidden="true"/></label>
    {invalid&&<small role="alert">Usa un color como #AABBCC.</small>}
  </section>;
}
function CustomGradient({value,change,reset}:{value:Background;change:(next:Background)=>void;reset:()=>void}) {
  const [color,setColor]=useState<0|1|null>(null),chips=useRef<(HTMLButtonElement|null)[]>([]);
  function close(){const index=color;setColor(null);if(index!==null)chips.current[index]?.focus();}
  function choose(hex:string){if(color===null)return;const colors:[string,string]=[...value.colors];colors[color]=hex;change({preset:'custom',colors,angle:value.angle});}
  return <div className="format-gradient-custom"><div className="format-gradient-sample" style={{background:backgroundCss(value)}} aria-label="Fondo personalizado"/>
    <div className="format-color-chips">{([0,1] as const).map(index=><button ref={node=>{chips.current[index]=node;}} className="format-color-chip" key={index} aria-label={index===0?'Editar primer color':'Editar segundo color'} onClick={()=>setColor(index)}><span style={{background:value.colors[index]}}/><span><small>Color {index+1}</small><b>{value.colors[index].toUpperCase()}</b></span></button>)}<button className="text-button" onClick={()=>{setColor(null);reset();}}>Restablecer</button></div>
    <div className="format-directions" role="group" aria-label="Dirección del gradiente"><span>Dirección</span>{([{angle:130,name:'Diagonal'},{angle:90,name:'Horizontal'},{angle:180,name:'Vertical'}] as const).map(item=><button key={item.angle} aria-pressed={value.angle===item.angle} onClick={()=>change({...value,angle:item.angle})}>{item.name}</button>)}</div>
    {color!==null&&<ColorPicker key={color} value={value.colors[color]} change={choose} close={close}/>}
  </div>;
}
export function GradientEditor({value,change,reset}:{value:Background;change:(next:Background)=>void;reset:()=>void}) {
  const selected=gradients.find(g=>g.id===value.preset),[collection,setCollection]=useState<PaletteCollection>(selected?.group||'neutros'),[custom,setCustom]=useState(false);
  useEffect(()=>{if(selected)setCollection(selected.group);},[value.preset]);
  return <div className="format-background"><div className="format-field-heading"><span className="format-current-background">{selected?.name||'Personalizado'}</span><button className="text-button format-customize" aria-expanded={custom} onClick={()=>setCustom(!custom)}>{!custom&&<i className="format-color-wheel" aria-hidden="true"/>}{custom?'Ver fondos':'Personalizar'}</button></div>
    {custom?<CustomGradient value={value} change={change} reset={reset}/>:<><div className="format-collections" role="group" aria-label="Colecciones de fondos">{([{id:'neutros',name:'Neutros'},{id:'academicos',name:'Académicos'},{id:'creativos',name:'Creativos'}] as const).map(c=><button key={c.id} aria-pressed={collection===c.id} onClick={()=>setCollection(c.id)}>{c.name}</button>)}</div><div className="format-swatches">{gradients.filter(g=>g.group===collection).map(g=><button key={g.id} aria-label={`Fondo ${g.name}`} aria-pressed={g.id===value.preset} onClick={()=>change(presetBackground(g.id))}><span style={{background:backgroundCss(presetBackground(g.id))}}/>{g.name}</button>)}</div></>}
  </div>;
}
