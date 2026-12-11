import {activeFraming,compactFormat,formatLayout,type EditorFormat,type ReframeSources} from './reframe';
import {defaultHorizontal,exportPresentationWidth,outputRatios,outputSize,type PresentationOutput} from './presentation';

type Source=Pick<ReframeSources,'screen'|'crop'>;
function widthBudget(output:PresentationOutput,playing:boolean) {
  const [w,h]=outputRatios[output==='original'?'horizontal':output],edge=playing?2560:3840,pixels=playing?2560*1440:3840*2160,step=w*2;
  return Math.floor(Math.min(edge,edge*w/h,Math.sqrt(pixels*w/h))/step)*step;
}
export function previewRenderWidth(output:PresentationOutput,visibleWidth:number,pixelRatio:number,playing:boolean) {
  const step=outputRatios[output==='original'?'horizontal':output][0]*2;
  const physical=Math.max(320,visibleWidth)*Math.max(1,Math.min(3,pixelRatio));
  const minimum=output==='horizontal'?320:720;
  return Math.min(widthBudget(output,playing),Math.ceil(Math.max(minimum,physical)/step)*step);
}
export function presentationDetailEnabled(edit:EditorFormat) {
  if(edit.output==='horizontal')return !!edit.horizontal?.preserveDetail;
  if(edit.output==='vertical')return !!edit.verticalPreserveDetail;
  if(edit.output==='portrait'||edit.output==='square')return !!edit[edit.output]?.preserveDetail;
  return false;
}
export function withPresentationDetail(edit:EditorFormat,preserveDetail:boolean):EditorFormat {
  if(edit.output==='horizontal')return {...edit,horizontal:{...(edit.horizontal||defaultHorizontal()),preserveDetail}};
  if(edit.output==='vertical')return {...edit,verticalPreserveDetail:preserveDetail};
  if(edit.output==='portrait'||edit.output==='square')return {...edit,[edit.output]:{...compactFormat(edit,edit.output),preserveDetail}};
  return edit;
}
function sourceScale(edit:EditorFormat,width:number,source:Source) {
  const target=formatLayout(edit,width).screen,profile=activeFraming(edit);
  const fit=edit.output==='horizontal'||profile.base==='fit'||profile.ranges.some(range=>range.mode==='fit');
  const x=target.width/(source.screen.width*source.crop.width),y=target.height/(source.screen.height*source.crop.height);
  return fit?Math.min(x,y):Math.max(x,y);
}
export function presentationExportPlan(edit:EditorFormat,resolution:string,source?:Source) {
  const requested=outputSize(exportPresentationWidth(resolution,edit.output,source?.screen),edit.output);
  const detail=presentationDetailEnabled(edit)?source:undefined;
  let width=requested.width;
  if(detail){
    const step=outputRatios[edit.output==='original'?'horizontal':edit.output][0]*2;
    const needed=Math.ceil(requested.width/sourceScale(edit,requested.width,detail)/step)*step;
    width=Math.max(requested.width,Math.min(widthBudget(edit.output,false),needed));
  }
  const size=outputSize(width,edit.output);
  return {...size,requestedWidth:requested.width,requestedHeight:requested.height,limited:!!detail&&sourceScale(edit,size.width,detail)<1};
}
