/** Optional mic-only sidecar. Failure never interrupts the existing recording. */
export class VoiceCapture {
  private recorder:MediaRecorder;
  private queue=Promise.resolve();private pending=0;private failed=false;
  private stopped:Promise<void>;private resolveStop:()=>void=()=>{};
  constructor(private id:string,stream:MediaStream,private warn:(message:string)=>void){
    this.recorder=new MediaRecorder(stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:96000});
    this.stopped=new Promise(resolve=>this.resolveStop=resolve);
    this.recorder.ondataavailable=event=>{
      if(!event.data.size||this.failed)return;this.pending+=event.data.size;
      this.queue=this.queue.then(async()=>{if(!this.failed)for(let i=0;i<event.data.size;i+=4*1024*1024)await window.desktop.appendVoice(id,await event.data.slice(i,i+4*1024*1024).arrayBuffer());}).catch(()=>this.fail()).finally(()=>this.pending-=event.data.size);
      if(this.pending>8*1024*1024)this.fail();
    };
    this.recorder.onerror=()=>this.fail();this.recorder.onstop=()=>this.resolveStop();
  }
  private fail(){if(this.failed)return;this.failed=true;this.warn('No se pudo conservar la voz separada para subtítulos. El video y su audio siguen grabándose.');if(this.recorder.state!=='inactive')this.recorder.stop();}
  start(){try{this.recorder.start(1000);}catch{this.fail();this.resolveStop();}}
  pause(){if(this.recorder.state==='recording')this.recorder.pause();}
  resume(){if(this.recorder.state==='paused')this.recorder.resume();}
  stop(){if(this.recorder.state!=='inactive')this.recorder.stop();}
  async finish(){this.stop();await this.stopped;await this.queue;if(this.failed)await window.desktop.abortVoice(this.id);else await window.desktop.finishVoice(this.id);}
  dispose(){if(this.recorder.state!=='inactive')this.recorder.stop();}
}
