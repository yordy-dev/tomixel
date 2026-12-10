import {formatLayout,type EditorFormat,type ReframeSources} from './reframe';
import {exportPresentationWidth,outputSize,type PresentationOutput} from './presentation';

type Source=Pick<ReframeSources,'screen'|'crop'>;
export function previewRenderWidth(output:PresentationOutput,visibleWidth:number,pixelRatio:number,playing:boolean) {
  if(output!=='horizontal')return 720;
  const physical=Math.max(320,visibleWidth)*Math.max(1,Math.min(3,pixelRatio));
  return Math.min(playing?2560:3840,Math.ceil(physical/32)*32);
}
function sourceScale(edit:EditorFormat,width:number,source:Source) {
  const layout=formatLayout(edit,width);
  return Math.min(layout.screen.width/(source.screen.width*source.crop.width),layout.screen.height/(source.screen.height*source.crop.height));
}
function detailSource(edit:EditorFormat,source?:Source) {return edit.output==='horizontal'&&edit.horizontal?.preserveDetail?source:undefined;}
export function presentationExportPlan(edit:EditorFormat,resolution:string,source?:Source) {
  const requested=outputSize(exportPresentationWidth(resolution,edit.output,source?.screen),edit.output);
  const detail=detailSource(edit,source);
  let width=requested.width;
  if(detail){
    const needed=Math.ceil(requested.width/sourceScale(edit,requested.width,detail)/32)*32;
    width=Math.max(requested.width,Math.min(3840,needed));
  }
  const size=outputSize(width,edit.output);
  return {...size,requestedWidth:requested.width,requestedHeight:requested.height,limited:!!detail&&sourceScale(edit,size.width,detail)<1};
}
