export type CameraSize='small'|'medium'|'large';
export interface RecordedCameraBubble {size:CameraSize;heightRatio:number}
export interface BubblePosition {x:number;y:number;cameraBubble?:RecordedCameraBubble}
export const CAMERA_WINDOW_SIZES={small:202,medium:290,large:360} as const;
const limit=(ratio:number)=>Math.max(.01,Math.min(.95,ratio));
export function cameraBubbleAtHeight(size:CameraSize,height:number,diameter=CAMERA_WINDOW_SIZES[size]-2):RecordedCameraBubble {
  return {size,heightRatio:limit(diameter/(height>0?height:1080))};
}
export function cameraBubbleForSize(size:CameraSize,previous?:RecordedCameraBubble):RecordedCameraBubble {
  if(!previous)return cameraBubbleAtHeight(size,1080);
  return {size,heightRatio:limit(previous.heightRatio*(CAMERA_WINDOW_SIZES[size]-2)/(CAMERA_WINDOW_SIZES[previous.size]-2))};
}
export function normalizeCameraBubble(input:unknown):RecordedCameraBubble {
  const value=input as RecordedCameraBubble;
  if(!value||!['small','medium','large'].includes(value.size)||typeof value.heightRatio!=='number'||!Number.isFinite(value.heightRatio)||value.heightRatio<.01||value.heightRatio>.95)throw new Error('El tamaño de cámara grabado no es válido.');
  return {size:value.size,heightRatio:value.heightRatio};
}
