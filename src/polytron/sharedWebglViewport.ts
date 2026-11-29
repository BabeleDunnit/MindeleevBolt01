/**
 * Maps a DOM target's visible portion to the shared Three.js canvas.
 *
 * iOS WebKit can size CSS `100vh` differently from `window.innerHeight`
 * and move the visual viewport as its browser chrome collapses. Both the
 * canvas and each Polytron cell must therefore be measured in the SAME
 * DOM coordinate space on every frame, then translated to canvas-local
 * WebGL coordinates (whose Y axis points upward).
 *
 * The full viewport is deliberately NOT clipped: only its scissor is.
 * Otherwise partially visible Polytrons stretch and shift while scrolling.
 */
export type WebglRect={
 left:number;right:number;top:number;bottom:number;
 width:number;height:number;
};
export type WebglBox={x:number;y:number;width:number;height:number};
export type SharedWebglRegion={
 viewport:WebglBox;
 scissor:WebglBox;
};
export function canvasWebglSize(canvas:WebglRect){
 return {
  width:Math.max(0,Math.round(canvas.width)),
  height:Math.max(0,Math.round(canvas.height))
 };
}
export function webglRegionForCell(
 canvas:WebglRect,cell:WebglRect
):SharedWebglRegion|null{
 const {width:canvasWidth,height:canvasHeight}=canvasWebglSize(canvas);
 if(canvasWidth<=0||canvasHeight<=0)return null;
 // DOM boxes use top-left coordinates; GL viewports use bottom-left.
 const viewport:WebglBox={
  x:Math.round(cell.left-canvas.left),
  y:Math.round(canvas.bottom-cell.bottom),
  width:Math.round(cell.width),
  height:Math.round(cell.height)
 };
 if(viewport.width<12||viewport.height<12)return null;
 const x=Math.max(0,viewport.x);
 const y=Math.max(0,viewport.y);
 const right=Math.min(canvasWidth,viewport.x+viewport.width);
 const top=Math.min(canvasHeight,viewport.y+viewport.height);
 if(right<=x||top<=y)return null;
 return {
  viewport,
  scissor:{x,y,width:right-x,height:top-y}
 };
}
