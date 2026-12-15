import fs from 'node:fs/promises';
import path from 'node:path';
import {nativeImage} from 'electron';
import {fillRect,formatLayout,type EditorFormat,type ReframeSources} from '../../shared/reframe';
import type {CutRange,PresentationAssets} from '../../shared/types';
import {exportFramingAt,trimComposition} from './vertical-export';

const num=(n:number)=>String(Number(n.toFixed(6)));
function imageBuffer(input:unknown,width:number,height:number) {
  if(!(input instanceof ArrayBuffer)||input.byteLength<32||input.byteLength>24*1024*1024)throw new Error('La imagen del formato no es válida.');
  const data=Buffer.from(input);validateImageHeader(data,width,height);
  const image=nativeImage.createFromBuffer(data),size=image.getSize();if(image.isEmpty()||size.width!==width||size.height!==height)throw new Error('No se pudo leer la imagen del formato.');return data;
}
function validateImageHeader(data:Buffer,width:number,height:number) {if(data.toString('hex',0,8)!=='89504e470d0a1a0a'||data.readUInt32BE(16)!==width||data.readUInt32BE(20)!==height)throw new Error('Las dimensiones del formato no coinciden.');}
export async function writePresentationAssets(directory:string,format:EditorFormat,width:number,input:unknown,source?:ReframeSources) {
  const layout=formatLayout(format,width,source),assets=input as PresentationAssets;
  if(!assets||assets.width!==layout.width||assets.height!==layout.height)throw new Error('No se pudo preparar el formato para exportar. Vuelve a intentarlo.');
  const buffers=[imageBuffer(assets.base,layout.width,layout.height),imageBuffer(assets.decoration,layout.width,layout.height),imageBuffer(assets.screenMask,layout.screen.width,layout.screen.height),imageBuffer(assets.cameraMask,layout.camera.width,layout.camera.height)];
  await Promise.all(['background.png','decoration.png','screen-mask.png','camera-mask.png'].map((name,i)=>fs.writeFile(path.join(directory,name),buffers[i])));
}
export function presentationInputs(directory:string,fps:number) {
  return ['background.png','screen-mask.png','camera-mask.png','decoration.png'].flatMap(name=>['-threads','1','-loop','1','-framerate',String(fps),'-i',path.join(directory,name)]);
}
export function presentationGraph(meta:ReframeSources,edit:EditorFormat,width:number,segments:CutRange[],audio:boolean,audioFilter:string,captions=false) {
  const layout=formatLayout(edit,width,meta),screen=layout.screen,camera=layout.camera,fps=Math.min(60,Math.max(1,meta.fps||30)),end=num(meta.duration);
  const sw=Math.round(meta.screen.width*meta.crop.width),sh=Math.round(meta.screen.height*meta.crop.height),sx=Math.round(meta.screen.width*meta.crop.x),sy=Math.round(meta.screen.height*meta.crop.y);
  const rect=fillRect(sw,sh,screen.width,screen.height,{x:.5,y:.5}),opacity=1-exportFramingAt(edit,meta,0).fit;
  const sampling=':flags=lanczos+accurate_rnd+full_chroma_int';
  const filters=[
    `[1:v]setpts=PTS-STARTPTS,fps=${fps},tpad=stop_mode=clone:stop_duration=${end},trim=duration=${end},crop=${sw}:${sh}:${sx}:${sy}:exact=1,split=2[sfill][sfit]`,
    `[3:v]setpts=PTS-STARTPTS,trim=duration=${end},split=2[base][fitcanvas]`,
    `[fitcanvas]crop=${screen.width}:${screen.height}:${screen.x}:${screen.y}:exact=1[fitbg]`,
    `[sfill]sendcmd=f=cursor.cmd,crop@view=${num(rect.width)}:${num(rect.height)}:exact=1,scale=${screen.width}:${screen.height}${sampling},setsar=1[fill]`,
    `[sfit]scale=${screen.width}:${screen.height}:force_original_aspect_ratio=decrease:force_divisible_by=2${sampling},setsar=1[fitimage]`,
    '[fitbg][fitimage]overlay=(W-w)/2:(H-h)/2:shortest=1:format=auto[fit]',
    `[fill][fit]blend@layout=all_mode=normal:all_opacity=${opacity}:shortest=1[screen]`,
    '[4:v]format=gray[smask]',
    '[screen][smask]alphamerge[screen-alpha]',
    `[base][screen-alpha]overlay=${screen.x}:${screen.y}:shortest=1:format=auto[with-screen]`,
    '[with-screen][6:v]overlay=0:0:shortest=1:format=auto[decorated]',
    `[2:v]setpts=PTS-STARTPTS,fps=${fps},tpad=stop_mode=clone:stop_duration=${end},trim=duration=${end},${meta.mirror?'hflip,':''}scale=${camera.width}:${camera.height}:force_original_aspect_ratio=increase${sampling},crop=${camera.width}:${camera.height},setsar=1[camera]`,
    '[5:v]format=gray[cmask]',
    '[camera][cmask]alphamerge[camera-alpha]',
    `[decorated][camera-alpha]overlay=${camera.x}:${camera.y}:shortest=1:format=auto[${captions?'before-captions':'vertical'}]`
  ];
  if(captions)filters.push('[before-captions]ass=subtitles.ass:fontsdir=.[vertical]');
  return trimComposition(filters,segments,audio,audioFilter);
}
