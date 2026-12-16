import {retimeCaption} from '../../shared/caption-words';
import {useEffect,useRef,useState} from 'react';
import type {CaptionDocument,CaptionState} from '../../shared/captions';
export function useCaptions(id:string,active:boolean){
  const [state,setState]=useState<CaptionState>({id,phase:'idle',message:'',document:null,source:'mixed'}),[document,setDocument]=useState<CaptionDocument|null>(null),[saving,setSaving]=useState(false),[saveError,setSaveError]=useState('');
  const activeId=useRef(id);activeId.current=id;
  const draft=useRef<CaptionDocument|null>(null),revision=useRef(0),dirty=useRef(false),queue=useRef<Promise<unknown>>(Promise.resolve()),alive=useRef(true);
  function replace(value:CaptionDocument|null){draft.current=value;setDocument(value);}
  function accept(value:CaptionState){if(!alive.current||value.id!==activeId.current)return;setState(value);if(value.document&&!dirty.current){revision.current=value.document.revision;replace(value.document);}}
  useEffect(()=>{alive.current=true;dirty.current=false;revision.current=0;replace(null);setSaveError('');let events=0;const off=window.desktop.onCaptions(value=>{if(value.id===id){events++;accept(value);}});const mark=events;void window.desktop.captions(id).then(value=>{if(events===mark)accept(value);}).catch(reason=>setSaveError(String(reason)));return()=>{alive.current=false;off();};},[id]);
  useEffect(()=>{if(!active)return;let valid=true,seen=false;const off=window.desktop.onCaptions(value=>{if(value.id===id)seen=true;});void window.desktop.ensureCaptions(id).then(value=>{if(valid&&!seen)accept(value);}).catch(reason=>{if(valid)setState(current=>({...current,phase:'error',message:String(reason)}));});return()=>{valid=false;off();void window.desktop.cancelCaptions(id).catch(()=>{});};},[id,active]);
  function flush():Promise<CaptionDocument|null>{
    const result=queue.current.catch(()=>{}).then(async()=>{
      if(activeId.current!==id)return null;const current=draft.current;if(!current||!dirty.current)return current;setSaving(true);
      try{const saved=await window.desktop.saveCaptions(id,{...current,revision:revision.current});if(activeId.current!==id)return saved;revision.current=saved.revision;setSaveError('');if(draft.current===current){dirty.current=false;replace(saved);}else if(draft.current)replace({...draft.current,revision:saved.revision});return draft.current;}
      catch(error){setSaveError('No se pudieron guardar los cambios. Reintenta antes de salir.');throw error;}
      finally{if(alive.current)setSaving(false);}
    });queue.current=result;return result;
  }
  useEffect(()=>{if(!dirty.current)return;const timer=window.setTimeout(()=>void flush().catch(()=>{}),500);return()=>window.clearTimeout(timer);},[document,id]);
  function edit(cueId:string,text:string){const current=draft.current;if(!current)return;dirty.current=true;replace({...current,cues:current.cues.map(c=>c.id===cueId?retimeCaption(c,text):c)});}
  function remove(cueId:string){const current=draft.current;if(!current)return;dirty.current=true;replace({...current,cues:current.cues.filter(c=>c.id!==cueId)});}
  async function retry(){setSaveError('');try{await flush();accept(await window.desktop.retryCaptions(id));}catch(reason){setSaveError(String(reason));}}
  return {state,document,saving,saveError,edit,remove,flush,retry};
}
