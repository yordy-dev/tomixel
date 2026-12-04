import { EncodedPacket, EncodedVideoPacketSource, Mp4OutputFormat, Output, StreamTarget, type StreamTargetChunk } from 'mediabunny';

type ProcessorConstructor = new (options: {track:MediaStreamTrack;maxBufferSize:number}) => {readable:ReadableStream<VideoFrame>};
interface PendingPacket { chunk: EncodedVideoChunk; meta?: EncodedVideoChunkMetadata }

/** Native frames get the primary recorder's clock before encoding. No independent pause clock. */
export class SourceVideo {
  private reader: ReadableStreamDefaultReader<VideoFrame> | null=null;
  private last: VideoFrame | null=null;
  private encoder: VideoEncoder | null=null;
  private output: Output | null=null;
  private packets: EncodedVideoPacketSource | null=null;
  private pending: PendingPacket | null=null;
  private queue=Promise.resolve();private pendingBytes=0;
  private alive=true;private active=false;private first=true;private lastTime=-1;private keyTime=-1e6;
  private shown=true;private blank:OffscreenCanvas|null=null;private size={width:2,height:2};
  constructor(private track: MediaStreamTrack,private kind:'screen'|'camera',private fps:number,private clock:()=>number,private fail:(reason:unknown)=>void) {}
  async prepare(width:number,height:number,bitrate:number) {
    this.size={width,height};
    const Processor=(globalThis as unknown as {MediaStreamTrackProcessor?:ProcessorConstructor}).MediaStreamTrackProcessor;
    if(!Processor)throw new Error('La captura nativa de fotogramas no está disponible.');
    const config: VideoEncoderConfig={codec:width*height>1920*1080?'avc1.420033':'avc1.42002a',width,height,bitrate,framerate:this.fps,hardwareAcceleration:'prefer-hardware',latencyMode:'realtime',avc:{format:'avc'}};
    const supported=await VideoEncoder.isConfigSupported(config);if(!supported.supported)throw new Error('Este equipo no admite la codificación de las fuentes del vertical.');
    this.encoder=new VideoEncoder({output:(chunk,meta)=>this.encoded(chunk,meta),error:this.fail});this.encoder.configure(config);
    this.reader=new Processor({track:this.track,maxBufferSize:1}).readable.getReader();
    void this.read().catch(reason=>{if(this.alive)this.fail(reason);});
  }
  private async read() {
    while(this.alive&&this.reader){const item=await this.reader.read();if(item.done)return;this.last?.close();this.last=item.value;if(this.active)this.encode(item.value);}
  }
  async open(id:string) {
    const target=new StreamTarget(new WritableStream<StreamTargetChunk>({write:chunk=>this.write(id,chunk)}),{chunked:true,chunkSize:256*1024});
    this.output=new Output({target,format:new Mp4OutputFormat({fastStart:'fragmented',minimumFragmentDuration:1})});
    this.packets=new EncodedVideoPacketSource('avc');this.output.addVideoTrack(this.packets);await this.output.start();
  }
  private async write(id:string,chunk:StreamTargetChunk) {
    for(let offset=0;offset<chunk.data.byteLength;offset+=4*1024*1024){const data=chunk.data.slice(offset,offset+4*1024*1024);await window.desktop.appendSource(id,this.kind,data.buffer,chunk.position+offset);}
  }
  resume() {this.active=true;if(!this.shown)this.encode(this.blankFrame(),true);else if(this.last)this.encode(this.last);}
  pause() {this.active=false;}
  visible(on:boolean) {if(this.shown===on)return;this.shown=on;this.track.enabled=on;this.last?.close();this.last=null;if(this.active&&!on)this.encode(this.blankFrame(),true);}
  private blankFrame() {
    if(!this.blank){this.blank=new OffscreenCanvas(this.size.width,this.size.height);const context=this.blank.getContext('2d')!;context.fillStyle='#000';context.fillRect(0,0,this.size.width,this.size.height);}
    return this.blank;
  }
  private mayEncode(time:number,force:boolean,queue:number) {return time>this.lastTime&&(force||this.first||time-this.lastTime>=1e6/this.fps*.85)&&(force||queue<=2);}
  private encode(raw:VideoFrame|OffscreenCanvas,force=false,timestamp?:number) {
    const encoder=this.encoder;if(!encoder||!this.output||encoder.state!=='configured')return;
    const time=this.first?0:timestamp??Math.round(this.clock()*1e6);
    if(!this.mayEncode(time,force,encoder.encodeQueueSize))return;
    const frame=new VideoFrame(this.shown?raw:this.blankFrame(),{timestamp:time}),keyFrame=force||time-this.keyTime>=1e6;
    try{encoder.encode(frame,{keyFrame});this.first=false;this.lastTime=time;if(keyFrame)this.keyTime=time;}finally{frame.close();}
  }
  private encoded(chunk:EncodedVideoChunk,meta?:EncodedVideoChunkMetadata) {
    if(this.pending)this.enqueue(this.pending,(chunk.timestamp-this.pending.chunk.timestamp)/1e6);
    this.pending={chunk,meta};
  }
  private enqueue(packet:PendingPacket,duration:number) {
    const source=this.packets;if(!source)return;
    const encoded=EncodedPacket.fromEncodedChunk(packet.chunk).clone({duration:Math.max(.000001,duration)});
    this.pendingBytes+=packet.chunk.byteLength;
    if(this.pendingBytes>16*1024*1024){this.fail(new Error('El disco no mantiene el ritmo de las fuentes.'));return;}
    this.queue=this.queue.then(()=>source.add(encoded,packet.meta)).catch(this.fail).finally(()=>{this.pendingBytes-=packet.chunk.byteLength;});
  }
  async finish(duration:number) {
    this.active=false;this.alive=false;await this.reader?.cancel().catch(()=>{});
    this.sealDuration(duration);this.last?.close();this.last=null;
    if(this.encoder?.state==='configured')await this.encoder.flush();
    if(this.pending){this.enqueue(this.pending,duration-this.pending.chunk.timestamp/1e6);this.pending=null;}
    await this.queue;this.packets?.close();await this.output?.finalize();this.encoder?.close();this.track.stop();
  }
  private sealDuration(duration:number) {
    const frame=this.shown?this.last:this.blankFrame(),end=Math.max(0,Math.round((duration-1/this.fps)*1e6));
    if(frame&&end>this.lastTime)this.encode(frame,true,end);
  }
  dispose() {
    this.active=false;this.alive=false;void this.reader?.cancel().catch(()=>{});this.last?.close();this.last=null;
    if(this.encoder?.state!=='closed')this.encoder?.close();void this.output?.cancel().catch(()=>{});this.track.stop();
  }
}
