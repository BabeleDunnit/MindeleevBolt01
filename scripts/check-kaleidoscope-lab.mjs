import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const root=await mkdtemp(join(process.cwd(),".kaleidoscope-check-"));
try{
 const outfile=join(root,"generator.mjs");
 await build({
  entryPoints:["src/polytron/kaleidoscopeGenerator.ts"],
  outfile,bundle:true,format:"esm",platform:"node",packages:"external",
  tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const k=await import(pathToFileURL(outfile).href);
 const viewportFile=join(root,"webgl-viewport.mjs");
 await build({
  entryPoints:["src/polytron/sharedWebglViewport.ts"],
  outfile:viewportFile,bundle:true,format:"esm",platform:"node",
  packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
 });
 const screen=await import(pathToFileURL(viewportFile).href);
 const rect=(left,top,width,height)=>({
  left,top,width,height,right:left+width,bottom:top+height
 });
 // Regression: CSS 100vh can be taller than innerHeight on mobile Safari.
 // WebGL geometry MUST use the CSS canvas bounding box, not innerHeight.
 const canvas=rect(0,0,390,900);
 const tile=rect(130,320,64,64);
 assert.deepEqual(screen.canvasWebglSize(canvas),
  {width:390,height:900});
 const cellRegion=screen.webglRegionForCell(canvas,tile);
 assert.deepEqual(cellRegion,{
  viewport:{x:130,y:516,width:64,height:64},
  scissor:{x:130,y:516,width:64,height:64}
 });
 // Browser toolbar relocation moves both DOM boxes in the same coordinate
 // space: this must not displace any Polytron against its SVG hex.
 assert.deepEqual(screen.webglRegionForCell(
  rect(0,85,390,900),rect(130,405,64,64)
 ),cellRegion,"Shared mobile viewport offsets must cancel out");
 // Scrolling only the content must move the full viewport naturally.
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(130,200,64,64)
 ),{
  viewport:{x:130,y:636,width:64,height:64},
  scissor:{x:130,y:636,width:64,height:64}
 });
 // The scissor clips at screen edges but the projection viewport keeps the
 // full tile dimensions: otherwise cells stretch while entering the screen.
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(130,-30,64,64)
 ),{
  viewport:{x:130,y:866,width:64,height:64},
  scissor:{x:130,y:866,width:64,height:34}
 });
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(130,878,64,64)
 ),{
  viewport:{x:130,y:-42,width:64,height:64},
  scissor:{x:130,y:0,width:64,height:22}
 });
 assert.deepEqual(screen.webglRegionForCell(
  canvas,rect(-22,320,64,64)
 ),{
  viewport:{x:-22,y:516,width:64,height:64},
  scissor:{x:0,y:516,width:42,height:64}
 });
 assert.equal(screen.webglRegionForCell(canvas,rect(130,-80,64,64)),null);
 assert.equal(screen.webglRegionForCell(canvas,rect(130,950,64,64)),null);
 // Different mobile bar states may resize 100vh. The coordinates must
 // reproject from the newly measured canvas bounds on *every* frame.
 assert.equal(screen.webglRegionForCell(
  rect(0,0,390,830),rect(130,320,64,64)
 ).viewport.y,446);
 const labels=[7,19,37,61,91];
 for(let radius=1;radius<=5;radius++){
  assert.equal(k.kaleidoCellCount(radius),labels[radius-1]);
  const cells=k.kaleidoPoints(radius);
  assert.equal(cells.length,labels[radius-1]);
  assert.equal(new Set(cells.map(c=>c.key)).size,cells.length);
  assert(cells.every(c=>c.ring<=radius));
  assert.equal(cells.filter(c=>c.ring===radius).length,6*radius);
 }
 for(const bad of [-1,0,1.5,6,NaN,Infinity])
  assert.throws(()=>k.kaleidoCellCount(bad));
 const vector={q:3,r:-1};
 let rotated=vector;
 for(let n=0;n<6;n++)rotated=k.kaleidoRotate60(rotated);
 assert.deepEqual(rotated,vector);
 assert.deepEqual(k.kaleidoReflect(k.kaleidoReflect(vector)),vector);
 for(const family of k.KALEIDOSCOPE_FAMILIES){
  for(const symmetry of k.KALEIDOSCOPE_SYMMETRIES){
   for(let radius=1;radius<=5;radius++){
    const params={radius,family,symmetry,seed:137,generation:0};
    let layout=k.generateKaleidoscope(params);
    assert.deepEqual(layout,k.generateKaleidoscope(params),
     "A seed must deterministically generate one layout");
    assert.equal(layout.cells.length,k.kaleidoCellCount(radius));
    assert(layout.tiles.length>0);
    assert(layout.tiles.length<=layout.cells.length-1);
    assert.equal(layout.params.radius,radius);
    for(const tile of layout.tiles)assert.equal(tile.dna.length>0,true);
    for(let generation=1;generation<=4;generation++){
     const next=k.generateKaleidoscope({...params,generation},layout);
     assert.equal(next.params.generation,generation);
     assert.equal(next.params.radius,radius);
     const before=layout.tiles.map(t=>t.key+"="+t.number+"="+t.paletteRow).join("|");
     const after=next.tiles.map(t=>t.key+"="+t.number+"="+t.paletteRow).join("|");
     assert.notEqual(after,before,
      "Evolve must visually change even smallest fully symmetric radius");
     layout=next;
    }
    const occupied=new Map(layout.tiles.map(t=>[t.key,t]));
    assert.equal(occupied.size,layout.tiles.length);
    const available=new Map(layout.cells.map(c=>[c.key,c]));
    const shifts=symmetry==="C2"?[0,3]:
     symmetry==="C3"?[0,2,4]:[0,1,2,3,4,5];
    const reflected=symmetry==="D6"?[false,true]:[false];
    for(const tile of layout.tiles){
     assert(tile.ring<=radius);
     assert.equal(tile.ring,Math.max(Math.abs(tile.q),Math.abs(tile.r),Math.abs(-tile.q-tile.r)));
     for(const reflection of reflected)for(const rotation of shifts){
      const target=k.kaleidoTransform(tile,rotation,reflection);
      const matching=occupied.get(target.q+","+target.r);
      assert(matching,"Symmetric partner is missing");
      assert.equal(matching.number,tile.number,"Group orbit cannot change DNA");
      assert.equal(matching.paletteRow,tile.paletteRow);
      assert.equal(matching.paletteCol,tile.paletteCol);
      assert.equal(matching.orbit,tile.orbit);
     }
    }
    const valid=new Set(layout.cells.map(c=>c.key));
    for(const edge of layout.edges){
     assert(valid.has(edge.from)&&valid.has(edge.to));
     assert(occupied.has(edge.from)||edge.from==="0,0");
     assert(occupied.has(edge.to)||edge.to==="0,0");
    }
    const energy=layout.tiles.reduce((sum,t)=>sum+
     (2+Math.floor((t.number-1)/5)+((t.number-1)%5)),0);
    assert.equal(layout.totalIntrinsicEnergy,energy);
    assert.equal(layout.usedManifestations,
     new Set(layout.tiles.map(t=>t.number)).size);
   }
  }
 }
 const app=await readFile("src/App.tsx","utf8");
 const ui=await readFile("src/experiments/KaleidoscopeLab.tsx","utf8");
 const renderer=await readFile("src/experiments/PolytronPeriodicLab.tsx","utf8");
 const css=await readFile("src/experiments/KaleidoscopeLab.css","utf8");
 assert(renderer.includes("canvas.getBoundingClientRect()")&&
  renderer.includes("canvasWebglSize(canvasRect)")&&
  renderer.includes("webglRegionForCell(canvasRect,rect)")&&
  renderer.includes("renderer.setViewport(x,y,width,height)")&&
  renderer.includes("renderer.setScissor(scissor.x,scissor.y,scissor.width,scissor.height)")&&
  !renderer.includes("window.innerWidth,h=window.innerHeight"),
  "WebGL must align to the measured CSS canvas on scrolling iOS browsers");
 assert(app.includes('experiment") === "kaleidoscope-lab"')&&
  app.includes("<KaleidoscopeLab />"),
  "The standalone experiment must be routable, not called RC02");
 assert(ui.includes("Raggio del caleidoscopio")&&
  ui.includes('type="range"')&&ui.includes('min="1" max="5"')&&
  ui.includes("kaleidoCellCount(radius)")&&
  ui.includes("generateKaleidoscope("),
  "The radius must control generation and not be a zoom-only setting");
 assert(ui.includes('data-view-kind="flat-z"')&&
  ui.includes("data-kaleido-angle")&&
  ui.includes("data-kaleido-mirror")&&
  renderer.includes('cell.dataset.kaleidoAngle')&&
  renderer.includes('cell.dataset.kaleidoMirror')&&
  renderer.includes("data-kaleido-row"),
  "The exact canonical flattened-Z geometry must render per-cell variants");
 assert(ui.includes("Evolve")&&ui.includes("Nuova origine")&&
  css.includes(".kaleido-radius-picker")&&
  css.includes("@media(max-width:530px)"),
  "Evolution and mobile-first radius controls must be visible");
 assert(css.includes("grid-template-columns:minmax(320px,40%) minmax(0,1fr)")&&
  css.includes("column-width:245px;column-count:4;column-gap:12px")&&
  css.includes("break-inside:avoid-column")&&
  css.includes("position:sticky;top:12px"),
  "Desktop labs must show sticky board beside automatically flowing horizontal cards");
 assert(css.includes("@media(max-width:870px)")&&
  css.includes("grid-template-columns:minmax(0,1fr)")&&
  css.includes("column-count:1;column-width:auto"),
  "Narrow touch layouts must remain vertically stacked without horizontal overflow");
 console.log("PASS Kaleidoscope Lab: 4 families × 4 symmetries × 5 radii × 5 generations,"+
  " exact orbit symmetry, deterministic lineage, real flat-Z viewports and UI");
}finally{
 await rm(root,{recursive:true,force:true});
}
