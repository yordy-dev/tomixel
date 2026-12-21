import { assignFrameRange, cursorAt, frameSegments, type CursorSample, type EditorFormat, type FrameMode, type FrameRange, type Point } from '../../shared/reframe';

export interface FrameSelection { start: number; end: number; id?: string; mode?: FrameMode; center: Point }
export interface FramingContext {
  value: EditorFormat; change: (value: EditorFormat) => boolean; total: number; frame: number; time: number;
  cursor: CursorSample[]; seek: (time: number) => void; disabled: boolean;
}
type Pointer = React.PointerEvent<HTMLDivElement>;
type Gesture = { origin: number; kind: 'select' | 'start' | 'end'; hit?: FrameRange; moved: boolean; previous: FrameSelection | null; bounds: DOMRect };
function resize(selection: FrameSelection, edge: 'start' | 'end', value: number, frame: number): FrameSelection {
  const at = edge === 'start' ? Math.min(selection.end-frame,value) : Math.max(selection.start+frame,value);
  return { ...selection, [edge]: at };
}
function gestureTarget(target: EventTarget | null, parts: FrameRange[]) {
  const element=target as HTMLElement,edge=element.closest<HTMLElement>('[data-frame-edge]')?.dataset.frameEdge,index=element.closest<HTMLElement>('[data-frame-index]')?.dataset.frameIndex;
  const kind: Gesture['kind']=edge==='start'||edge==='end'?edge:'select';
  return {kind,hit:index===undefined?undefined:parts[Number(index)]};
}
/** One owner for a draft selection; committed edits stay in the parent history. */
export class FramingSelection {
  selection: FrameSelection | null = null;
  private drag: Gesture | null = null;
  constructor(private context: () => FramingContext, private notify: (value: FrameSelection | null) => void) {}
  clear() { this.set(null); }
  private set(next: FrameSelection | null) { this.selection=next;this.notify(next); }
  private bounded(n: number) { const {total,frame}=this.context();return Math.max(0,Math.min(total,Math.round(n/frame)*frame)); }
  private point(x: number,bounds: DOMRect) { return this.bounded((x-bounds.left)/bounds.width*this.context().total); }
  choose(part: FrameRange) {
    const {time,frame,seek}=this.context();
    this.set({...part,id:part.id.startsWith('base-')?undefined:part.id});seek(Math.min(Math.max(time,part.start),part.end-frame));
  }
  down(e: Pointer) {
    const {disabled,value,total,seek}=this.context();if(disabled||e.button!==0)return;
    e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
    const bounds=e.currentTarget.getBoundingClientRect(),origin=this.point(e.clientX,bounds);
    this.drag={origin,...gestureTarget(e.target,frameSegments(value,total)),moved:false,previous:this.selection,bounds};seek(origin);
  }
  move(clientX: number) {
    const active=this.drag;if(!active)return;
    const {frame,cursor,seek}=this.context(),next=this.point(clientX,active.bounds);
    active.moved ||= Math.abs(next-active.origin)>=frame;if(!active.moved)return;
    if(active.kind!=='select') { if(this.selection)this.set(resize(this.selection,active.kind,next,frame));return; }
    const start=Math.min(active.origin,next),end=Math.max(active.origin,next);
    this.set({start,end,center:cursorAt(cursor,start)});seek(start);
  }
  end(e: Pointer) {
    const active=this.drag;this.drag=null;
    if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
    if(!active)return;
    if(e.type==='pointercancel'){this.set(active.previous);return;}
    this.finishDrag(active);
  }
  private finishDrag(active: Gesture) {
    if(!active.moved){if(active.hit)this.choose(active.hit);return;}
    const current=this.selection;
    if(active.kind!=='select'&&current?.mode&&current.id)this.apply(current.mode);
  }
  apply(mode: FrameMode,current=this.selection) {
    const {frame,value,change,seek}=this.context();
    if(!current||current.end-current.start<frame*.9)return;
    const next={...current,id:current.id||crypto.randomUUID(),mode};
    if(change(assignFrameRange(value,next,current.id))){this.set(next);seek(next.start);}
  }
  adjust(edge: 'start' | 'end',n: number) {
    if(!this.selection||!Number.isFinite(n))return;
    const next=resize(this.selection,edge,this.bounded(n),this.context().frame);
    if(next.id&&next.mode)this.apply(next.mode,next);else this.set(next);
  }
  key(edge: 'start' | 'end',e: React.KeyboardEvent) {
    if(!['ArrowLeft','ArrowRight'].includes(e.key)||!this.selection)return;
    e.preventDefault();this.adjust(edge,this.selection[edge]+(e.key==='ArrowLeft'?-1:1)*this.context().frame);
  }
}
