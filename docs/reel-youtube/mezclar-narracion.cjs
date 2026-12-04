const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const ffmpeg=require('../../node_modules/ffmpeg-static');
const root=__dirname;
function run(args){const r=spawnSync(ffmpeg,['-y','-hide_banner',...args],{cwd:root,windowsHide:true,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr);return r.stderr;}
const segments=[
 {from:0,to:3.9,at:.4,speed:1,text:'Tu próxima idea merece verse. Conoce Tomixel.'},
 {from:3.9,to:8.34,at:5.35,speed:1,text:'Graba tu pantalla, tu cámara y tu voz desde una sola aplicación.'},
 {from:8.34,to:11.8,at:11.35,speed:1,text:'Sigue tu guion con el teleprompter, sin que aparezca en tu video.'},
 {from:11.8,to:16.38,at:17.35,speed:1,text:'Recorta lo que sobra y exporta en MP4, listo para compartir.'},
 {from:16.38,to:22.60,at:24.05,speed:1.1,text:'Sin cuentas, sin subir tus grabaciones a la nube. Tomixel: tu espacio, tu grabación.'},
];
// Decode each phrase separately and place actual PCM samples on a fixed 30s clock.
// Avoid timestamp-dependent padding/normalization across multiple split streams.
const sr=44100,voice=new Float32Array(sr*30);
function pcm(args){const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error',...args,'-f','f32le','-ar',String(sr),'-ac','1','pipe:1'],{cwd:root,windowsHide:true,maxBuffer:32*1024*1024});if(r.status!==0)throw Error(r.stderr.toString());const a=new Float32Array(r.stdout.length/4);for(let i=0;i<a.length;i++)a[i]=r.stdout.readFloatLE(i*4);return a;}
for(const s of segments){const a=pcm(['-ss',String(s.from),'-t',String(s.to-s.from),'-i','voces/alberto-narracion-original.mp3','-af',`atempo=${s.speed}`]);const offset=Math.round(s.at*sr);for(let i=0;i<a.length&&offset+i<voice.length;i++){const fade=Math.min(1,i/441,(a.length-1-i)/441);voice[offset+i]+=a[i]*Math.max(0,fade);}}
let peak=0;for(const v of voice)peak=Math.max(peak,Math.abs(v));if(peak<.01)throw Error('Narration is silent');const gain=.78/peak;for(let i=0;i<voice.length;i++)voice[i]*=gain;
function wav(name,a){const b=Buffer.alloc(44+a.length*2);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(a.length*2,40);for(let i=0;i<a.length;i++){if(!Number.isFinite(a[i]))throw Error('Invalid PCM sample');b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,a[i]))*32767),44+i*2);}fs.writeFileSync(path.join(root,name),b);}
wav('assets/narracion-alberto.wav',voice);
const music=pcm(['-i','assets/music.wav']);const mixed=new Float32Array(voice.length);for(let i=0;i<mixed.length;i++)mixed[i]=voice[i]+(music[i]||0)*.25;
wav('assets/mezcla-alberto.wav',mixed);
run(['-i','Tomixel-Short-30s.mp4','-i','assets/mezcla-alberto.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','192k','-t','30','-movflags','+faststart','Tomixel-Short-30s-Alberto-corregido.mp4']);
const validation=run(['-i','Tomixel-Short-30s-Alberto-corregido.mp4','-af','volumedetect','-f','null','NUL']);
fs.writeFileSync(path.join(root,'qa/validacion-alberto.log'),validation);
fs.writeFileSync(path.join(root,'voces/alberto-sincronizacion.json'),JSON.stringify(segments,null,2));
console.log('Narration mixed and complete MP4 decoded successfully');

