export interface HSV {h:number;s:number;v:number}
export function hexToHsv(hex:string):HSV {
  const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
  let h=0;if(delta)h=max===r?((g-b)/delta)%6:max===g?(b-r)/delta+2:(r-g)/delta+4;
  return {h:(h*60+360)%360,s:max?delta/max:0,v:max};
}
export function hsvToHex({h,s,v}:HSV) {
  const hue=((h%360)+360)%360,c=v*s,x=c*(1-Math.abs((hue/60)%2-1)),m=v-c;
  const rgb=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(hue/60)];
  return '#'+rgb.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('');
}
