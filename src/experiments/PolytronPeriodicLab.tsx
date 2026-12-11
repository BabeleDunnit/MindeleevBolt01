import {Fragment,useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import * as THREE from "three";
import {polytronGeometry} from "@/polytron/polytron";
import {PALETTES} from "@/polytron/palettes";
import {PALETTE_SETS} from "@/components/HexWorld";
import {SEEDS} from "@/polytron/mapping";
import {PERIODIC_OPERATORS as OPERATORS} from "@/polytron/politronicNumber";
import {ENUMERATION_ORDERS,ENUMERATION_LABELS,ENUMERATION_LAB_VERSION,enumerationOps,enumerationDNA,enumerationNumber,type EnumerationOrder} from "@/polytron/enumerationLab";
import {MAX_CATALOG_ROWS,type PeriodicEntry} from "@/polytron/periodicCatalog";
import {faceColorUsage} from "@/polytron/faceColorUsage";
import {gradientFaceUsage,type GradientSelection,type GradientOrder} from "@/polytron/gradientFacePalette";
import {gradientPair} from "@/polytron/gradientPalettes";
import PeriodicGradientPicker from "@/experiments/PeriodicGradientPicker";
import {intrinsicEnergy} from "@/polytron/mindeleevLife";

const ink="#e9f8ff",soft="#a6c4d3",mint="#80e3d2",line="#456a7b",bg="#071623",card="#102b3c";
const control:CSSProperties={background:"#153d51",color:ink,border:"1px solid #548195",padding:"9px 11px",borderRadius:9,fontSize:13};
const seedColors:Record<string,string>={T:"#e1acd6",C:"#8acfe7",O:"#edc18d",D:"#b8dc89",I:"#bab3f7"};
const groupNames:Record<string,string>={
 T:"Tetrahedra",C:"Cubes",O:"Octahedra",
 D:"Dodecahedra",I:"Icosahedra"
};
const clampRows=(x:number)=>Math.min(MAX_CATALOG_ROWS,Math.max(1,Math.trunc(x)));
const fmt=(n:number)=>n.toLocaleString("en-US");
// Only the perspective camera changes: the geometry and flat views remain unchanged.
// 1.4 vs the former 1.2 moves the solid ~17% closer in apparent size.
export const PERIODIC_SOLID_CAMERA_ZOOM=1.4;
// Shift the camera and its aim together so the solid appears a little higher
// without tilting its viewing angle or altering its rotation.
export const PERIODIC_SOLID_CAMERA_LIFT=.24;
// A little residual thickness avoids almost-coplanar front/back triangles
// competing for the same depth-buffer values after axial flattening.
export const PERIODIC_FLAT_FACTOR=.05;
export type PeriodicViewKind="solid"|"flat-x"|"flat-y"|"flat-z";
export function periodicViewScale(kind:PeriodicViewKind,scale:number){
 return {
  x:scale*(kind==="flat-x"?PERIODIC_FLAT_FACTOR:1),
  y:scale*(kind==="flat-y"?PERIODIC_FLAT_FACTOR:1),
  z:scale*(kind==="flat-z"?PERIODIC_FLAT_FACTOR:1)
 };
}
const flatViews=[
 {kind:"flat-x",label:"X",description:"Flattened along X · scale (0.05, 1, 1)"},
 {kind:"flat-y",label:"Y",description:"Flattened along Y · scale (1, 0.05, 1)"},
 {kind:"flat-z",label:"Z",description:"Flattened along Z · scale (1, 1, 0.05)"}
] as const;

/**
 * ONE WebGL canvas for the entire table, not hundreds of independent contexts.
 * Its transparent fixed canvas is scissored to only visible 3D viewport boxes.
 * All four views share the same real Conway geometry. Only the 3D solid
 * rotates; the three flattened previews use fixed orthographic cameras.
 */
function SharedPeriodic3D({palette,rotate,gradient}:{palette:number;rotate:boolean;gradient?:GradientSelection}){
 const root=useRef<HTMLCanvasElement>(null);
 const rotateRef=useRef(rotate);rotateRef.current=rotate;
 useEffect(()=>{
  const canvas=root.current;if(!canvas)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"low-power"});}
  catch{return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setClearColor(0x000000,0);
  renderer.autoClear=false;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  const group=new THREE.Group();
  scene.add(group);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.53,
   metalness:.08,flatShading:true,side:THREE.DoubleSide});
  const edgeMat=new THREE.LineBasicMaterial({color:0xb7dce7,transparent:true,opacity:.35});
  // Flattened views are graphic tiles rather than lit sculptures: display
  // exact face colors, keep front/back fragments depth-tested, and nudge only
  // the filled polygons back by a pixel-scale depth offset. This resolves
  // z-fighting against genuine face-border lines without revealing far edges.
  const flatMat=new THREE.MeshBasicMaterial({
   vertexColors:true,side:THREE.DoubleSide,depthTest:true,depthWrite:true,
   polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
  });
  const flatEdgeMat=new THREE.LineBasicMaterial({
   color:0xc3e5e8,transparent:true,opacity:.77,
   depthTest:true,depthWrite:false
  });
  // The shared mesh switches between lit 3D and unlit flattened materials.
  const mesh=new THREE.Mesh<THREE.BufferGeometry,THREE.Material>(
   new THREE.BufferGeometry(),mat);
  const edges=new THREE.LineSegments(new THREE.BufferGeometry(),edgeMat);
  group.add(mesh,edges);
  scene.add(new THREE.HemisphereLight(0xd7f0ff,0x28485b,2.4));
  const lamp=new THREE.DirectionalLight(0xffffff,2.6);
  lamp.position.set(4,6,8);scene.add(lamp);
  const camera=new THREE.PerspectiveCamera(38,1,.05,60);
  camera.position.set(3,2.1,6.5).divideScalar(PERIODIC_SOLID_CAMERA_ZOOM);
  camera.position.y-=PERIODIC_SOLID_CAMERA_LIFT;
  camera.lookAt(0,-PERIODIC_SOLID_CAMERA_LIFT,0);
  // Flattened tiles never use perspective distortion.
  const flatCamera=new THREE.OrthographicCamera(-1.6,1.6,1.6,-1.6,.05,60);
  const cache=new Map<string,{solid:THREE.BufferGeometry;edges:THREE.BufferGeometry;scale:number}>();
  const CACHE_MAX=100;
  const getGeo=(dna:string)=>{
   let value=cache.get(dna);
   if(value){cache.delete(dna);cache.set(dna,value);return value;}
   const geos=polytronGeometry(dna,()=>palette,gradient);
   geos.solid.computeBoundingSphere();
   const radius=geos.solid.boundingSphere?.radius??2;
   value={...geos,scale:1.33/Math.max(.2,radius)};
   cache.set(dna,value);
   if(cache.size>CACHE_MAX){
    const first=cache.keys().next().value;
    if(first!==undefined){
     const expired=cache.get(first)!;
     cache.delete(first);
     expired.solid.dispose();expired.edges.dispose();
    }
   }
   return value;
  };
  let raf=0,alive=true,lastWidth=0,lastHeight=0;
  const frame=(time:number)=>{
   if(!alive)return;
   if(document.hidden){raf=requestAnimationFrame(frame);return;}
   const w=window.innerWidth,h=window.innerHeight;
   if(w!==lastWidth||h!==lastHeight){
    lastWidth=w;lastHeight=h;renderer.setSize(w,h,false);
   }
   renderer.setScissorTest(true);
   // Transparent full-frame clear; cells are individually rendered using scissors.
   renderer.setScissor(0,0,w,h);renderer.setViewport(0,0,w,h);
   renderer.clear(true,true,true);
   const cells=document.querySelectorAll<HTMLElement>("[data-polytron-viewport]");
   for(const cell of cells){
    const rect=cell.getBoundingClientRect();
    if(rect.bottom<=0||rect.top>=h||rect.right<=0||rect.left>=w)continue;
    const dna=cell.dataset.dna;
    if(!dna)continue;
    const x=Math.max(0,Math.round(rect.left));
    const y=Math.max(0,Math.round(h-rect.bottom));
    const right=Math.min(w,Math.round(rect.right));
    const top=Math.min(h,Math.round(h-rect.top));
    const width=right-x,height=top-y;
    if(width<12||height<12)continue;
    let geo;
    try{geo=getGeo(dna);}
    catch{continue;}
    mesh.geometry=geo.solid;edges.geometry=geo.edges;
    const kind=(cell.dataset.viewKind??"solid") as PeriodicViewKind;
    // The rotating 3D preview deliberately keeps its original lighting and
    // border style; only the three orthographic tile views change materials.
    mesh.material=kind==="solid"?mat:flatMat;
    edges.material=kind==="solid"?edgeMat:flatEdgeMat;
    const scale=periodicViewScale(kind,geo.scale);
    group.scale.set(scale.x,scale.y,scale.z);
    group.rotation.set(0,0,0);
    let activeCamera:THREE.Camera=camera;
    if(kind==="solid"){
     group.rotation.y=rotateRef.current?time*.00034:.42;
     group.rotation.x=rotateRef.current ? .23+Math.sin(time*.00024)*.09 : .23;
     camera.aspect=width/height;camera.updateProjectionMatrix();
    }else{
     // Look along the flattened axis. The other two axes preserve their
     // geometry and color, like an orthogonally projected 2D tile.
     flatCamera.up.set(0,0,1);
     if(kind==="flat-x")flatCamera.position.set(7,0,0);
     else if(kind==="flat-y")flatCamera.position.set(0,7,0);
     else{
      flatCamera.position.set(0,0,7);
      flatCamera.up.set(0,1,0);
     }
     flatCamera.lookAt(0,0,0);
     const half=1.57,aspect=width/height;
     flatCamera.left=-half*aspect;flatCamera.right=half*aspect;
     flatCamera.top=half;flatCamera.bottom=-half;
     flatCamera.updateProjectionMatrix();
     activeCamera=flatCamera;
    }
    renderer.setViewport(x,y,width,height);renderer.setScissor(x,y,width,height);
    renderer.render(scene,activeCamera);
   }
   raf=requestAnimationFrame(frame);
  };
  raf=requestAnimationFrame(frame);
  return ()=>{
   alive=false;cancelAnimationFrame(raf);
   for(const geo of cache.values()){geo.solid.dispose();geo.edges.dispose();}
   mesh.geometry=new THREE.BufferGeometry();edges.geometry=new THREE.BufferGeometry();
   mesh.geometry.dispose();edges.geometry.dispose();
   mat.dispose();edgeMat.dispose();flatMat.dispose();flatEdgeMat.dispose();
   renderer.dispose();
  };
 },[palette,gradient]);
 return <canvas ref={root} aria-hidden="true" style={{
  position:"fixed",inset:0,width:"100vw",height:"100vh",
  pointerEvents:"none",zIndex:100,background:"transparent"
 }}/>;
}

export function PeriodicCell({entry,showSpectrum,showEquivalent,palette,gradient,experimental=false}:{entry:PeriodicEntry;
 showSpectrum:boolean;showEquivalent:boolean;palette:number;gradient?:GradientSelection;experimental?:boolean}){
 // Use the same canonical calculation as Mindeleev Life, with Chromatica fixed at 0.
 const energy=intrinsicEnergy(entry.number,0);
 const usage=entry.faceClassIds?(gradient?
  gradientFaceUsage(entry.faceClassIds,gradient):
  faceColorUsage(entry.faceClassIds,palette)):null;
 const swatches=entry.faceClassIds?(gradient?
  gradientFaceUsage(entry.faceClassIds,gradient).colors:
  faceColorUsage(entry.faceClassIds,palette).colors.map(color=>
   "#"+color.toString(16).padStart(6,"0"))):[];
 return <article aria-label={"Polytron "+entry.number+" · "+entry.dna}
  style={{border:"1px solid "+(entry.equivalents.length?"#7aaead":line),
   background:card,borderRadius:10,minWidth:0,overflow:"hidden",
   display:"grid",gridTemplateRows:"auto 140px auto auto",boxShadow:"0 3px 12px #0002"}}>
  <div style={{padding:"10px 11px 5px",display:"flex",alignItems:"baseline",
   justifyContent:"space-between",gap:5}}>
   <strong style={{fontSize:21,fontVariantNumeric:"tabular-nums",color:ink}}>{fmt(entry.number)}</strong>
   <b style={{color:seedColors[entry.seed],fontSize:12}}>{entry.seed}</b>
  </div>
  {entry.renderable?
   <div data-polytron-viewport="" data-dna={entry.dna} data-view-kind="solid"
    style={{width:"100%",height:140,position:"relative",
     background:"radial-gradient(ellipse at center, #21495c 0%, #102b3c 70%)"}}
    aria-label={"Rotating 3D polyhedron "+entry.dna}/>:
   <div style={{height:140,display:"flex",alignItems:"center",justifyContent:"center",
    fontSize:12,color:"#f2c3ad",textAlign:"center",padding:8}}>
    {entry.status==="too-complex"?"Geometry too complex":"Operation unavailable"}
   </div>}
  <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",
   gap:5,margin:"6px 8px 9px"}}>
   {flatViews.map(view=><div key={view.kind} title={view.description}
    aria-label={view.description+" · "+entry.dna}
    style={{position:"relative",aspectRatio:"1 / 1",minWidth:0,
     border:"1px solid #406c7b",borderRadius:6,overflow:"hidden",
     background:"radial-gradient(circle, #244d5a, #102736)"}}>
    {entry.renderable?
     <div data-polytron-viewport="" data-dna={entry.dna}
      data-view-kind={view.kind}
      style={{position:"absolute",inset:0}}/>:
     <span style={{display:"grid",placeItems:"center",height:"100%",
      color:soft,fontSize:11}}>—</span>}
    <span aria-hidden="true" style={{position:"absolute",left:3,bottom:2,
     fontSize:9,fontWeight:800,color:"#c9efe9",pointerEvents:"none",
     textShadow:"0 1px 3px #061621"}}>{view.label}</span>
   </div>)}
  </div>
  <div style={{padding:"5px 11px 10px",display:"grid",gap:4,minHeight:65}}>
   <code style={{fontSize:14,fontWeight:700,color:ink}}>{entry.dna}</code>
   <div data-intrinsic-energy={energy}
    aria-label={"Intrinsic Energy: "+fmt(energy)+" units"}
    title={"E = 2 + (period "+(entry.row+1)+" − 1) + (group "+(entry.col+1)+" − 1). Chromatica: +0."}
    style={{display:"flex",alignItems:"center",justifyContent:"space-between",
     gap:8,padding:"7px 9px",borderRadius:7,
     background:"#1a423d",border:"1px solid #417f6c"}}>
    <span style={{fontSize:11,fontWeight:700,color:"#b8e5d1"}}>
     Intrinsic Energy
    </span>
    <strong style={{fontSize:17,color:"#d7f9c7",whiteSpace:"nowrap",
     fontVariantNumeric:"tabular-nums"}}>{fmt(energy)} E</strong>
   </div>
   <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}
    title="Distinct face types (edge lengths and angles) and actual RGB colors from the palette">
    <strong style={{fontSize:12,color:usage&&usage.colorsUsed>1?mint:ink}}>
     Colors used: {usage?usage.colorsUsed:"—"}
    </strong>
    <span style={{fontSize:10,color:soft}}>
     · Face types: {entry.faceTypeCount??"—"}
    </span>
   </div>
   {usage&&<div style={{display:"flex",gap:3,alignItems:"center"}}
    aria-label={"Colors actually used: "+usage.colorsUsed}>
    {swatches.slice(0,24).map((color,i)=><span key={i} title={color}
     style={{width:13,height:9,borderRadius:2,display:"inline-block",
      border:"1px solid #ffffff30",background:color}}/>)}
    {swatches.length>24&&<span style={{fontSize:9,color:soft}}>+{swatches.length-24}</span>}
   </div>}
   {experimental&&<div style={{fontSize:11,color:soft}}>Faces: {entry.faces??"—"} · Vertices: {entry.vertices??"—"}</div>}
   {showEquivalent&&<div style={{fontSize:11,color:entry.equivalents.length?mint:soft,
    wordBreak:"break-word"}}>
    {entry.equivalents.length?
     <>≡ earlier equivalents: {entry.equivalents.map((id,i)=><span key={id}>
      {i?", ":""}<a style={{color:mint,textDecoration:"underline"}}
       href={"#polytron-"+id}>{id}</a></span>)}</>:
     entry.verification==="incomplete"?"Geometric verification incomplete":
     "Equivalents: —"}
    {entry.unresolvedPrevious>0&&<div style={{color:"#e7bd93"}}>
     Partial verification: {entry.unresolvedPrevious} earlier entries not processed
    </div>}
   </div>}
   {showSpectrum&&<div style={{fontSize:10,color:soft,wordBreak:"break-word",
    maxHeight:46,overflow:"auto"}}>
    ShapeDNA v2: {entry.shapeDNA?.slice(1,6).map(x=>x.toFixed(2)).join(" · ")??"spectrum not computed"}
   </div>}
   {entry.error&&<span title={entry.error} style={{fontSize:10,color:"#dfab96"}}>
    {entry.error.length>70?entry.error.slice(0,70)+"…":entry.error}
   </span>}
  </div>
 </article>;
}
export default function PolytronPeriodicLab(){
 const worker=useRef<Worker|null>(null);
 const [workerError,setWorkerError]=useState("");
 const [labOpen,setLabOpen]=useState(()=>typeof window!=="undefined"&&new URLSearchParams(window.location.search).get("enumeration")==="lab");
 const [order,setOrder]=useState<EnumerationOrder>(()=>{
  if(typeof window==="undefined")return "linear";
  const q=new URLSearchParams(window.location.search);
  const requested=q.get("order") as EnumerationOrder;
  return q.get("enumeration")==="lab"&&ENUMERATION_ORDERS.includes(requested)?requested:"linear";
 });
 const [rows,setRows]=useState(100);
 const [rowInput,setRowInput]=useState("100");
 const [comparisonPage,setComparisonPage]=useState(0);
 const [entries,setEntries]=useState<PeriodicEntry[]>([]);
 const [paletteGroup,setPaletteGroup]=useState(0);
 const [paletteSlot,setPaletteSlot]=useState(2);
 const [paletteMode,setPaletteMode]=useState<"chromatica"|"legacy">("chromatica");
 const [palettesOpen,setPalettesOpen]=useState(()=>{
  try{return typeof window==="undefined"||
   window.localStorage.getItem("mindeleev-periodic-palettes")!=="closed";}
  catch{return true;}
 });
 const [gradientRow,setGradientRow]=useState(2);
 const [gradientCol,setGradientCol]=useState(labOpen?8:4);
 const [gradientOrder,setGradientOrder]=useState<GradientOrder>("linear");
 const [rotate,setRotate]=useState(true);
 const [showEquivalent,setShowEquivalent]=useState(true);
 const [showSpectrum,setShowSpectrum]=useState(false);
 const [lookup,setLookup]=useState("");
 const [lookupMessage,setLookupMessage]=useState("");
 const [currentFocus,setCurrentFocus]=useState<number|null>(null);
 useEffect(()=>{
  try{window.localStorage.setItem("mindeleev-periodic-palettes",
   palettesOpen?"open":"closed");}catch{/* Storage is optional. */}
 },[palettesOpen]);
 const palette=PALETTE_SETS[paletteGroup].offset+paletteSlot;
 const gradient=useMemo<GradientSelection|undefined>(()=>
  paletteMode==="chromatica"?
   {pair:gradientPair(gradientRow,gradientCol),order:gradientOrder}:undefined,
  [paletteMode,gradientRow,gradientCol,gradientOrder]);
 const rowTarget=Math.min(rows*5,MAX_CATALOG_ROWS*5);
 useEffect(()=>{
  let active=true;
  try{
   const instance=new Worker(new URL("../polytron/periodicCatalog.worker.ts",import.meta.url),
    {type:"module"});
   worker.current=instance;
   instance.onmessage=(event:MessageEvent<{
    kind:string;entries?:PeriodicEntry[];error?:string
   }>)=>{
    if(!active||worker.current!==instance)return;
    if(event.data.kind==="rows"&&event.data.entries){
     setEntries(previous=>{
      const updated=previous.slice();
      for(const entry of event.data.entries!)updated[entry.number-1]=entry;
      return updated;
     });
    }else if(event.data.kind==="error")setWorkerError(event.data.error??"Worker error");
   };
   instance.onerror=()=>setWorkerError("The enumeration worker is unavailable");
   instance.postMessage({kind:"order",order});
   instance.postMessage({kind:"target",rows});
  }catch(err){setWorkerError("Could not start the enumeration worker: "+String(err));}
  return ()=>{
   active=false;worker.current?.terminate();worker.current=null;
  };
 },[order]);
 useEffect(()=>{worker.current?.postMessage({kind:"target",rows});},[rows]);
 const visible=useMemo(()=>entries.slice(0,rowTarget),[entries,rowTarget]);
 // A number search may extend the catalog asynchronously. Navigate once the
 // requested cell has actually been generated and mounted in the document.
 useEffect(()=>{
  if(currentFocus!==null&&entries.length>=currentFocus&&currentFocus<=rowTarget){
   document.getElementById("polytron-"+currentFocus)
    ?.scrollIntoView({behavior:"smooth",block:"center"});
  }
 },[currentFocus,entries.length,rowTarget]);
 const stats=useMemo(()=>{
  const distribution=[0,0,0,0,0,0];
  let maxFaceTypes=0,maxColors=0,classified=0;
  for(const entry of visible)if(entry?.faceClassIds){
   const result=gradient?gradientFaceUsage(entry.faceClassIds,gradient):
     faceColorUsage(entry.faceClassIds,palette);
   distribution[Math.min(5,result.colorsUsed)]++;
   maxFaceTypes=Math.max(maxFaceTypes,result.faceTypes);
   maxColors=Math.max(maxColors,result.colorsUsed);
   classified++;
  }
  return {
   measured:visible.filter(e=>e?.shapeStatus==="measured").length,
   verified:visible.filter(e=>e?.verification==="verified").length,
   duplicates:visible.filter(e=>e?.equivalents.length>0).length,
   unknown:visible.filter(e=>e?.shapeStatus==="unmeasured").length,
   incomplete:visible.filter(e=>e?.verification==="incomplete").length,
   undiscovered:visible.filter(e=>e?.unresolvedPrevious>0).length,
   unrenderable:visible.filter(e=>e&&!e.renderable).length,
   classified,maxFaceTypes,maxColors,distribution
  };
 },[visible,palette,gradient]);
 const selectOrder=(next:EnumerationOrder)=>{
  if(next===order)return;
  worker.current?.terminate();worker.current=null;
  setEntries([]);setWorkerError("");setCurrentFocus(null);setLookupMessage("");setOrder(next);
 };
 const toggleLab=()=>{
  const next=!labOpen;
  setLabOpen(next);
  // Keep the requested catalog extent when entering or leaving the lab.
  // Switching order also preserves rows and the comparison window.
  setPaletteMode("chromatica");setGradientRow(2);setGradientCol(next?8:4);setGradientOrder("linear");
  if(!next)selectOrder("linear");
 };
 const comparisonSize=25;
 const comparisonPages=Math.max(1,Math.ceil(rows/comparisonSize));
 const comparisonIndex=Math.min(comparisonPage,comparisonPages-1);
 const comparisonStart=comparisonIndex*comparisonSize;
 const comparisonEnd=Math.min(rows,comparisonStart+comparisonSize);
 const periodStats=useMemo(()=>{
  // Preserve the opening metric, then compare increasingly deep bands.
  const ranges=[[1,1],[2,6],[7,20],[21,50],[51,100]];
  for(let first=101;first<=rows;first+=100)ranges.push([first,first+99]);
  return ranges.filter(([first])=>first<=rows).map(([first,last])=>{
   const end=Math.min(last,rows);
   const forms=visible.slice((first-1)*5,end*5);
   const measured=forms.filter(e=>e.faceTypeCount!==undefined);
   const meshFaces=forms.filter(e=>e.faces!==undefined);
   return {first,end,target:(end-first+1)*5,generated:forms.length,
    classified:measured.length,multi:measured.filter(e=>e.faceTypeCount!>=2).length,
    mean:measured.length?measured.reduce((sum,e)=>sum+e.faceTypeCount!,0)/measured.length:0,
    max:Math.max(0,...measured.map(e=>e.faceTypeCount??0)),
    meanFaces:meshFaces.length?meshFaces.reduce((sum,e)=>sum+e.faces!,0)/meshFaces.length:0,
    equivalent:forms.filter(e=>e.equivalents.length>0).length,
    incomplete:forms.filter(e=>e.verification==="incomplete").length};
  });
 },[visible,rows]);
 const changeRows=(value:string)=>{
  setRowInput(value);
  if(/^\d+$/.test(value)&&Number(value)>0)setRows(clampRows(Number(value)));
 };
 const applyLookup=()=>{
  try{
   let number:bigint;
   if(/^\d+$/.test(lookup.trim())){
    number=BigInt(lookup.trim());
    const dna=enumerationDNA(order,number);
    setLookupMessage("Polytronic Number "+number.toString()+" → ConwayDNA "+dna);
   }else{
    number=enumerationNumber(order,lookup.trim());
    setLookupMessage("ConwayDNA "+lookup.trim()+" → Polytronic Number "+number.toString());
   }
   if(number<=BigInt(rowTarget)){
    const n=Number(number);
    setCurrentFocus(n);
    document.getElementById("polytron-"+n)?.scrollIntoView({behavior:"smooth",block:"center"});
   }else{
    const targetRows=Number((number+4n)/5n);
    if(targetRows<=MAX_CATALOG_ROWS){
     setRows(targetRows);setRowInput(String(targetRows));setCurrentFocus(Number(number));
     setLookupMessage(old=>old+" · extending to "+targetRows+" periods");
    }else setLookupMessage(old=>old+" · exceeds the display limit ("+MAX_CATALOG_ROWS+" periods)");
   }
  }catch(e){setLookupMessage(String(e));}
 };
 return <main style={{background:bg,color:ink,minHeight:"100vh",
  fontFamily:"system-ui,sans-serif",padding:"clamp(10px,2vw,24px)"}}>
  <SharedPeriodic3D palette={palette} rotate={rotate} gradient={gradient}/>
  <header style={{maxWidth:1050,marginBottom:18}}>
   <div style={{color:mint,letterSpacing:2,fontSize:11}}>MINDELEEV · SPRINT 35 · CONWAY × SHAPEDNA</div>
   <h1 style={{fontSize:"clamp(26px,4vw,42px)",margin:"6px 0 9px"}}>
    Periodic Table of Polytrons
   </h1>
   <p style={{maxWidth:880,color:soft,fontSize:14,lineHeight:1.6,marginTop:0}}>
    {labOpen?"Compare alternative reversible Conway enumerations. A · Linear is the game standard; other orders are local comparisons.":"Five fundamental polyhedra and Conway operator sequences ordered by increasing length."}
    Every Polytronic Number identifies a geometric recipe, never a color palette.
    Geometric equivalences are verified even when ShapeDNA v2 spectra are unavailable.
    Enumeration runs in a worker in Polytronic Number order without blocking the 3D scene.
   </p>
   <p style={{maxWidth:880,color:"#b8e5d1",fontSize:12,lineHeight:1.5,marginTop:0}}>
    Intrinsic Energy for each Polytron: E = 2 + (period − 1) + (group − 1).
    The Chromatica contribution is fixed at 0. Mindeleev Life uses the same values.
   </p>
   <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap",marginBottom:14}}>
    <button type="button" onClick={toggleLab} aria-pressed={labOpen}
     style={{...control,cursor:"pointer",background:labOpen?"#257464":"#153d51",fontWeight:800}}>
     {labOpen?"Return to canonical table":"Open Enumeration Lab"}
    </button>
    {labOpen&&<strong style={{fontSize:12,color:mint}}>ENUMERATION LAB · v{String(ENUMERATION_LAB_VERSION).padStart(3,"0")}</strong>}
   </div>
   <div style={{display:"flex",gap:15,fontSize:12,flexWrap:"wrap"}}>
    <a style={{color:mint}} href={import.meta.env.BASE_URL+"?experiment=mindeleev-life"}>Mindeleev Life · Cellular Automaton</a>
    <a style={{color:mint}} href={import.meta.env.BASE_URL+"?experiment=mindeleev-spectral"}>Spectral Futures · Fusion and Fission</a>
     <a style={{color:mint}} href={import.meta.env.BASE_URL+"?experiment=orbital-mut"}>Orbital Mutatron</a>
    <a style={{color:mint}} href={import.meta.env.BASE_URL}>Original Hexagonal Catalog</a>
    <a style={{color:mint}} href={import.meta.env.BASE_URL+"?experiment=phenotype"}>ShapeDNA Lab</a>
   </div>
  </header>
  <section style={{padding:14,background:card,border:"1px solid "+line,
   borderRadius:13,display:"grid",gap:13,marginBottom:14}}>
   {labOpen&&<section aria-label="Enumeration Lab" style={{display:"grid",gap:10,paddingBottom:12,borderBottom:"1px solid "+line}}>
    <h2 style={{fontSize:20,margin:0,color:mint}}>Enumeration Lab</h2>
    <p style={{fontSize:12,color:soft,margin:0}}>Select an order to see its real Conway meshes in the table below. The same palette, rotation and display options are retained across orders. All numbers and equivalence links refer to the selected order only.</p>
    <div role="group" aria-label="Enumeration order" style={{display:"flex",gap:7,flexWrap:"wrap"}}>
     {ENUMERATION_ORDERS.map(id=><button key={id} type="button" aria-pressed={id===order} onClick={()=>selectOrder(id)}
      style={{...control,cursor:"pointer",background:id===order?"#257464":"#153d51",fontWeight:700}}>{ENUMERATION_LABELS[id]}</button>)}
    </div>
    <p style={{fontSize:12,color:soft,margin:0}}>The mapping is unbounded; this viewer uses the same {fmt(MAX_CATALOG_ROWS)}-period geometry budget as the canonical table. Numbers and DNA can still be converted beyond that limit.</p>
    <div style={{display:"flex",gap:7,flexWrap:"wrap",alignItems:"center"}}>
     <span style={{fontSize:12,color:soft}}>Periods:</span>
     {[50,100,250,500,1000,2000].map(n=><button type="button" key={n} aria-pressed={rows===n}
      onClick={()=>{setRows(n);setRowInput(String(n));}}
      style={{...control,cursor:"pointer",background:rows===n?"#257464":"#153d51"}}>{fmt(n)}</button>)}
    </div>
    <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
     <strong style={{fontSize:13,color:ink}}>Compare period sequences · {comparisonStart+1}–{comparisonEnd} of {fmt(rows)}</strong>
     <button type="button" disabled={comparisonIndex===0} onClick={()=>setComparisonPage(comparisonIndex-1)} style={control}>Previous</button>
     <button type="button" disabled={comparisonIndex+1>=comparisonPages} onClick={()=>setComparisonPage(comparisonIndex+1)} style={control}>Next</button>
     <label style={{fontSize:12,color:soft}}>Page <select aria-label="Comparison page" value={comparisonIndex} onChange={e=>setComparisonPage(Number(e.target.value))} style={control}>
      {Array.from({length:comparisonPages},(_,i)=><option key={i} value={i}>{i*comparisonSize+1}–{Math.min(rows,(i+1)*comparisonSize)}</option>)}
     </select></label>
    </div>
    <div style={{display:"grid",gap:5,overflowX:"auto"}}>
     <table style={{borderCollapse:"collapse",fontSize:12,minWidth:490,textAlign:"center"}}>
      <thead><tr><th style={{textAlign:"left",padding:6}}>Period</th>{ENUMERATION_ORDERS.map(id=><th key={id} style={{padding:6,color:id===order?mint:soft}}>{ENUMERATION_LABELS[id]}</th>)}</tr></thead>
      <tbody>{Array.from({length:comparisonEnd-comparisonStart},(_,offset)=>comparisonStart+offset).map(i=><tr key={i} style={{borderTop:"1px solid "+line}}>
       <th style={{padding:5,textAlign:"left",fontWeight:500}}><button type="button" title={"Jump to period "+(i+1)}
        onClick={()=>{setCurrentFocus(i*5+1);document.getElementById("polytron-"+(i*5+1))?.scrollIntoView({behavior:"smooth",block:"center"});}}
        style={{background:"none",border:0,color:mint,cursor:"pointer",textDecoration:"underline",fontSize:12}}>{i+1}</button></th>
       {ENUMERATION_ORDERS.map(id=><td key={id} style={{padding:5,background:id===order?"#214c48":"transparent",color:id===order?mint:ink}}><code>{enumerationOps(id,i)||"∅"}</code></td>)}
      </tr>)}</tbody>
     </table>
    </div>
    <div style={{overflowX:"auto"}}>
     <strong style={{fontSize:13,color:ink}}>Progression metrics · {ENUMERATION_LABELS[order]}</strong>
     <table aria-label="Progression metrics by period band" style={{borderCollapse:"collapse",fontSize:12,minWidth:720,textAlign:"right",width:"100%",marginTop:6}}>
      <thead><tr>{["Periods","Generated","Classified","Multi-class","Mean classes","Max classes","Mean faces","Earlier equivalents","Incomplete"].map((label,i)=><th key={label} style={{padding:6,color:soft,textAlign:i===0?"left":"right"}}>{label}</th>)}</tr></thead>
      <tbody>{periodStats.map(s=><tr key={s.first} style={{borderTop:"1px solid "+line}}>
       <th style={{textAlign:"left",padding:6}}>{s.first}–{s.end}</th>
       <td style={{padding:6}}>{s.generated}/{s.target}</td>
       <td style={{padding:6}}>{s.classified}/{s.generated}</td>
       <td style={{padding:6,color:mint}}>{s.classified?s.multi+"/"+s.classified+" ("+Math.round(100*s.multi/s.classified)+"%)":"—"}</td>
       <td style={{padding:6}}>{s.classified?s.mean.toFixed(2):"—"}</td>
       <td style={{padding:6}}>{s.max||"—"}</td>
       <td style={{padding:6}}>{s.meanFaces?s.meanFaces.toFixed(1):"—"}</td>
       <td style={{padding:6}}>{s.equivalent}</td>
       <td style={{padding:6}}>{s.incomplete}</td>
      </tr>)}</tbody>
     </table>
    </div>
    <p style={{fontSize:11,color:soft,margin:0}}>Statistics update as the worker generates the selected range. Multi-class percentages use classified forms only; incomplete geometries are reported separately.</p>
    <p style={{fontSize:11,color:soft,margin:0}}>These are geometric face classes, not an aesthetic score. A different recipe can have equivalent geometry. The game uses A · Linear.</p>
   </section>}
   <div style={{display:"flex",gap:15,flexWrap:"wrap",alignItems:"end"}}>
    <label style={{display:"grid",gap:5,color:soft,fontSize:12}}>
     Periods to enumerate (1–{fmt(MAX_CATALOG_ROWS)})
     <input type="number" min={1} max={MAX_CATALOG_ROWS} step={1} value={rowInput}
      onChange={e=>changeRows(e.target.value)}
      onBlur={()=>setRowInput(String(rows))}
      style={{...control,width:106,fontVariantNumeric:"tabular-nums"}}/>
    </label>
    {paletteMode==="legacy"&&palettesOpen&&<label style={{display:"grid",gap:5,color:soft,fontSize:12}}>
     Palette family · original catalog
     <select style={control} aria-label="Palette family" value={paletteGroup}
      onChange={e=>setPaletteGroup(Number(e.target.value))}>
      {PALETTE_SETS.map((set,i)=><option key={set.id} value={i}>{set.label}</option>)}
     </select>
    </label>}
    <label style={{display:"flex",gap:7,color:soft,fontSize:12,alignItems:"center",paddingBottom:8}}>
     <input type="checkbox" checked={rotate} onChange={e=>setRotate(e.target.checked)}/>
     3D rotation
    </label>
    <label style={{display:"flex",gap:7,color:soft,fontSize:12,alignItems:"center",paddingBottom:8}}>
     <input type="checkbox" checked={showEquivalent}
      onChange={e=>setShowEquivalent(e.target.checked)}/> Equivalents
    </label>
    <label style={{display:"flex",gap:7,color:soft,fontSize:12,alignItems:"center",paddingBottom:8}}>
     <input type="checkbox" checked={showSpectrum}
      onChange={e=>setShowSpectrum(e.target.checked)}/> ShapeDNA
    </label>
   </div>
   <div style={{display:"flex",alignItems:"center",gap:10,flexWrap:"wrap",
    borderTop:"1px solid "+line,paddingTop:10}}>
    <button type="button" aria-expanded={palettesOpen}
     aria-controls="periodic-palette-panel"
     onClick={()=>setPalettesOpen(open=>!open)}
     style={{...control,cursor:"pointer",background:"#235469",fontWeight:700}}>
     {palettesOpen?"▾ Hide palettes":"▸ Show palettes"}
    </button>
    <span style={{fontSize:12,color:soft}}>
     {paletteMode==="chromatica"?
      "Chromatica · "+gradientPair(gradientRow,gradientCol).name:
      "Original palette · "+palette}
    </span>
   </div>
   <div id="periodic-palette-panel" hidden={!palettesOpen}
    style={{display:palettesOpen?"grid":"none",gap:12}}>
   {paletteMode==="legacy"&&<div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
    {Array.from({length:10},(_,i)=>{
     const colors=PALETTES[PALETTE_SETS[paletteGroup].offset+i]??[];
     return <button key={i} onClick={()=>setPaletteSlot(i)}
      aria-label={"Palette "+String(PALETTE_SETS[paletteGroup].offset+i).padStart(2,"0")}
      title={"Palette "+String(PALETTE_SETS[paletteGroup].offset+i).padStart(2,"0")}
      style={{background:"#152d3c",padding:3,borderRadius:6,
       border:"2px solid "+(i===paletteSlot?mint:"#28485d"),cursor:"pointer"}}>
      <span style={{display:"flex",width:48,height:23,borderRadius:3,overflow:"hidden"}}>
       {colors.slice(0,5).map((c,j)=><span key={j}
        style={{background:"#"+c.toString(16).padStart(6,"0"),flex:1}}/>)}
      </span>
     </button>;
    })}
   </div>}
   <div style={{display:"flex",gap:10,alignItems:"center",flexWrap:"wrap"}}>
    <strong style={{fontSize:12,color:soft}}>Palette</strong>
    <button type="button" onClick={()=>setPaletteMode("chromatica")}
     aria-pressed={paletteMode==="chromatica"}
     style={{...control,cursor:"pointer",background:paletteMode==="chromatica"?"#257464":"#153d51"}}>Chromatica · 144 gradients</button>
    <button type="button" onClick={()=>setPaletteMode("legacy")}
     aria-pressed={paletteMode==="legacy"}
     style={{...control,cursor:"pointer",background:paletteMode==="legacy"?"#257464":"#153d51"}}>Original palettes</button>
   </div>
   {paletteMode==="chromatica"&&<PeriodicGradientPicker row={gradientRow}
    column={gradientCol} order={gradientOrder}
    onPairChange={(r,c)=>{setGradientRow(r);setGradientCol(c);}}
    onOrderChange={setGradientOrder} exampleFaceTypes={Math.max(2,stats.maxFaceTypes||5)}/>}
   </div>
   <div style={{display:"flex",gap:9,alignItems:"center",flexWrap:"wrap"}}>
    <label style={{fontSize:12,color:soft}} htmlFor="periodic-search">Find Polytronic Number or ConwayDNA</label>
    <input id="periodic-search" value={lookup} onChange={e=>setLookup(e.target.value)}
     onKeyDown={e=>{if(e.key==="Enter")applyLookup();}}
     placeholder="e.g. 137 or akT" style={{...control,width:205}}/>
    <button style={{...control,cursor:"pointer",background:"#257464"}}
     onClick={applyLookup}>Find</button>
    {lookupMessage&&<span style={{fontSize:12,color:mint}} role="status">{lookupMessage}</span>}
   </div>
   <div style={{fontSize:12,color:soft,display:"flex",gap:13,flexWrap:"wrap"}}>
    <span>Periods generated: <b style={{color:ink}}>{Math.min(rows,Math.floor(entries.length/5))}/{rows}</b></span>
    <span>Cells: <b style={{color:ink}}>{fmt(visible.length)}/{fmt(rowTarget)}</b></span>
    <span>Geometries verified: <b style={{color:ink}}>{fmt(stats.verified)}</b></span>
    <span>Equivalences: <b style={{color:mint}}>{fmt(stats.duplicates)}</b></span>
    <span>ShapeDNA v2 spectra: <b>{fmt(stats.measured)}</b></span>
    <span>Spectra not computed: <b>{fmt(stats.unknown)}</b></span>
    <span>Incomplete verifications: <b>{fmt(stats.incomplete)}</b></span>
    <span>With unverified predecessors: <b>{fmt(stats.undiscovered)}</b></span>
    <span>3D models not rendered: <b>{fmt(stats.unrenderable)}</b></span>
   </div>
   <div style={{display:"flex",gap:13,flexWrap:"wrap",fontSize:12,color:soft,
    borderTop:"1px solid "+line,paddingTop:11}}>
    <span>Colors used (max): <b style={{color:mint}}>{stats.maxColors||"—"}</b></span>
    <span>Face types (max): <b style={{color:ink}}>{stats.maxFaceTypes||"—"}</b></span>
    <span>{gradient?"Chromatica":"Original palette"}: <b style={{color:ink}}>
      {gradient?"one color per face class, no wrapping":(PALETTES[palette]?.length??0)+" cyclic colors"}</b></span>
    <span>Single-color: <b style={{color:ink}}>{fmt(stats.distribution[1])}</b></span>
    <span>Multi-color: <b style={{color:ink}}>
     {fmt(stats.classified-stats.distribution[1])}
    </b></span>
   </div>
   <div style={{display:"flex",gap:12,flexWrap:"wrap",fontSize:11,color:soft}}>
    {([1,2,3,4,5] as const).map(count=><span key={count}>
     {count===5?"5+":count} colors: <b style={{color:ink}}>
      {fmt(stats.distribution[count])}</b>
    </span>)}
    <span style={{opacity:.85}}>Face types do not depend on the palette. The colors used depend on the selected mode.
     Chromatica never reuses colors.</span>
   </div>
   {workerError&&<p style={{fontSize:12,color:"#efb7a2"}} role="alert">{workerError}</p>}
  </section>
  <div style={{overflowX:"auto",paddingBottom:30}}>
   <div style={{minWidth:850}}>
    <div style={{display:"grid",gridTemplateColumns:"76px repeat(5,minmax(0,1fr))",gap:7,
     marginBottom:8,position:"sticky",top:0,zIndex:110,background:bg,padding:"7px 0"}}>
     <div aria-label="Groups in columns, periods in rows"
      style={{padding:"7px 5px",fontSize:10,fontWeight:700,
       color:soft,background:"#193b4c",borderRadius:8,
       display:"flex",flexDirection:"column",justifyContent:"space-between",
       minHeight:69,gap:8}}>
      <span style={{textAlign:"right",color:mint}}>Groups →</span>
      <span style={{textAlign:"left"}}>↓ Periods</span>
     </div>
     {SEEDS.map(seed=><div key={seed}
      style={{textAlign:"center",borderTop:"3px solid "+seedColors[seed],
       background:"#193b4c",borderRadius:8,padding:"8px 2px"}}>
      <strong style={{color:seedColors[seed],fontSize:22}}>{seed}</strong>
      <div style={{fontSize:11,color:soft}}>{groupNames[seed]}</div>
     </div>)}
    </div>
    <div style={{display:"grid",gridTemplateColumns:"76px repeat(5,minmax(0,1fr))",
     gap:7,alignItems:"stretch"}}>
     {visible.map(entry=><Fragment key={entry.number}>
      {entry.col===0&&<div aria-label={"Period "+(entry.row+1)}
       style={{background:"#153544",border:"1px solid "+line,
        borderRadius:8,padding:"10px 5px",textAlign:"center",
        display:"flex",flexDirection:"column",alignItems:"center",
        justifyContent:"flex-start",gap:8}}>
       <strong style={{fontSize:16,color:mint}}>{fmt(entry.row+1)}</strong>
       <code style={{fontSize:10,color:soft,overflowWrap:"anywhere"}}>
        {entry.ops||"∅"}
       </code>
      </div>}
      <div id={"polytron-"+entry.number}
       style={{outline:currentFocus===entry.number?"2px solid "+mint:"none",
        outlineOffset:2,borderRadius:10,scrollMarginTop:75}}>
       <PeriodicCell entry={entry} showSpectrum={showSpectrum}
        showEquivalent={showEquivalent} palette={palette} gradient={gradient} experimental={labOpen}/>
      </div>
     </Fragment>)}
    </div>
   </div>
  </div>
  <footer style={{maxWidth:1000,fontSize:12,color:soft,lineHeight:1.65,
   borderTop:"1px solid "+line,paddingTop:15}}>
   <p>Chromatica: 144 gradients selected from a Latin × Greek matrix.
    Each geometry receives one RGB sample per face class, without modulo
    color reuse or changes to its DNA. The original mode instead uses
    traditional cyclic color palettes.</p>
   <p>{labOpen?<>Enumeration Lab: {ENUMERATION_LABELS[order]}. A · Linear is the canonical alphabet; Classic is the former order. Chromatic and Hybrid retain their curated initial words followed by the former shortlex, skipping those already enumerated.</>:<>Conway ordering: <code>{OPERATORS.join(" ")}</code>. The empty operator sequence
    comes first, followed by all sequences of length 1, 2, 3, and so on,
    in base {OPERATORS.length}.</>} Operations are composed in conventional
    Polyhedronisme order (applied right to left). A Polytronic Number is
    a reversible integer, even for very long DNA sequences.</p>
   <p>Face coloring: Polyhedronisme classifies faces by edge lengths and
    angles. The renderer assigns palette colors to these classes.
    “Face types” counts distinct geometric classes; “Colors used” counts
    the distinct RGB colors actually assigned by the selected palette.
    The latter depends on the palette, not on ShapeDNA.</p>
   <p>Geometric equivalence: comparisons use topology, local edge and face
    distributions, and full signatures of normalized distances.
    The ShapeDNA v2 spectrum is an optional measurement, not a duplicate
    detection filter. Meshes with more than 80 vertices can still have
    verified equivalences. Recipes exceeding the safety budget remain
    numbered and are explicitly marked as incomplete; later entries
    report any earlier candidates that have not yet been verified.</p>
  </footer>
 </main>;
}
