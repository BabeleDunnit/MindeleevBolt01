import {useEffect,useRef,useState} from "react";
import type {PointerEvent as ReactPointerEvent,WheelEvent as ReactWheelEvent} from "react";
import * as THREE from "three";
import {rcCellAt,rcCellCoordinates,type RCBoard,type RCCell,type RCPoint} from "@/polytron/rc01Board";
import {assessRC02Move,rc02PawnAt,rc02TileAngle,type RC02Game} from "@/polytron/rc02Game";
import {makeRC3DPolytron,rcScreenWorld,rcVisualPawnRadius,rcVisualPawnHeight,RC_TILE_SURFACE_Z} from "@/experiments/rc01ThreeScene";
import {RC01RapierFlight,RC_RAPIER_FIXED_STEP} from "@/experiments/rc01RapierFlight";
import {createRC01CameraRig,type RCViewMode} from "@/experiments/rc01Camera";
import {releaseRC01Renderer} from "@/experiments/rc01WebGLContext";
import {rcDragAim} from "@/experiments/rc01TouchInput";
import {pawnPalette,type RCPawn} from "@/polytron/rc01Game";

type Command={id:number;mode:RCViewMode;key:string};
type Press={id:number;start:RCPoint;last:RCPoint;key:string|null;pointerType:string;drag:boolean;pawn:boolean};
type Props={
 board:RCBoard;game:RC02Game;selected:string|null;
 command:Command;onSelect:(key:string)=>void;
 onCommit:(from:string,to:string)=>void;onBusy:(busy:boolean)=>void;
 onMode:(mode:RCViewMode)=>void;
};
type Actor=ReturnType<typeof makeRC3DPolytron>;
function numberSprite(n:number,size:number,identity=false){
 const canvas=document.createElement("canvas");canvas.width=128;canvas.height=64;
 const ctx=canvas.getContext("2d");
 if(ctx){ctx.font="bold 35px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle=identity?"#1b4f64":"#244238";ctx.fillText((identity?"#":"")+n,64,32);}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false});
 const sprite=new THREE.Sprite(material);sprite.scale.set(size*.55,size*.275,1);
 return {sprite,dispose(){texture.dispose();material.dispose();}};
}
function createWorld(board:RCBoard,canvas:HTMLCanvasElement){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(1.7,window.devicePixelRatio||1));
 renderer.setSize(board.width,board.height,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.background=new THREE.Color("#edf0ee");
 const view=createRC01CameraRig(board);
 scene.add(new THREE.HemisphereLight(0xf8fff7,0x7e969a,2));
 const sun=new THREE.DirectionalLight(0xffffff,2.7);sun.position.set(-160,260,530);scene.add(sun);
 const rim=new THREE.DirectionalLight(0xa7d8ef,.65);rim.position.set(240,-120,350);scene.add(rim);
 const shape=new THREE.Shape();
 for(let i=0;i<6;i++){const a=i*Math.PI/3,r=board.size-1.6;
  if(i===0)shape.moveTo(r*Math.cos(a),r*Math.sin(a));
  else shape.lineTo(r*Math.cos(a),r*Math.sin(a));}
 shape.closePath();
 const hex=new THREE.ExtrudeGeometry(shape,{depth:2.8,steps:1,bevelEnabled:true,
  bevelSegments:1,bevelThickness:.45,bevelSize:.45});
 const outline=new THREE.BufferGeometry().setFromPoints(Array.from({length:6},(_,i)=>
  new THREE.Vector3(Math.cos(i*Math.PI/3)*(board.size-1.3),
   Math.sin(i*Math.PI/3)*(board.size-1.3),RC_TILE_SURFACE_Z+.12)));
 const materials=[
  new THREE.MeshStandardMaterial({color:"#f2f4f1",roughness:.96}),
  new THREE.MeshStandardMaterial({color:"#d2e9dd",roughness:.79})
 ];
 const border=new THREE.LineBasicMaterial({color:"#70817a"});
 const centerBorder=new THREE.LineBasicMaterial({color:"#318662"});
 const byKey=new Map(board.cells.map(c=>[c.key,c]));
 for(const cell of board.cells){
  const tile=new THREE.Mesh(hex,materials[cell.nucleus?1:0]);
  tile.position.copy(rcScreenWorld(board,cell));scene.add(tile);
  const line=new THREE.LineLoop(outline,cell.nucleus?centerBorder:border);
  line.position.copy(tile.position);scene.add(line);
 }
 const markerGeo=new THREE.CircleGeometry(board.size-2,6);
 const selectionMaterial=new THREE.MeshBasicMaterial({color:0x398ac9,transparent:true,opacity:.22,depthWrite:false});
 const targetMaterial=new THREE.MeshBasicMaterial({color:0x25b587,transparent:true,opacity:.38,depthWrite:false});
 const proxyMaterial=new THREE.MeshBasicMaterial({color:0x6da6bb,transparent:true,opacity:.29,depthWrite:false});
 const markers=[selectionMaterial,targetMaterial,proxyMaterial].map(material=>{
  const mesh=new THREE.Mesh(markerGeo,material);mesh.visible=false;scene.add(mesh);return mesh;
 });
 const [selection,target,proxy]=markers;
 const highlight=(m:THREE.Mesh,key:string|null)=>{
  const cell=key?byKey.get(key):undefined;m.visible=!!cell;
  if(cell)m.position.copy(rcScreenWorld(board,cell,RC_TILE_SURFACE_Z+.22));
 };
 const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),-RC_TILE_SURFACE_Z);
 const ground=(point:RCPoint):RCPoint|null=>{
  ray.setFromCamera(new THREE.Vector2(point.x/board.width*2-1,1-point.y/board.height*2),view.camera);
  const hit=ray.ray.intersectPlane(plane,new THREE.Vector3());
  return hit?{x:hit.x+board.width/2,y:board.height/2-hit.y}:null;
 };
 const hitCell=(point:RCPoint):RCCell|null=>{
  const g=ground(point);return g?rcCellAt(board,g.x,g.y):null;
 };
 const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const idleTilt=8*Math.PI/180;
 const idleRate=.32;
 let idleAngle=0;
 const actors=new Map<number,{model:Actor;label:ReturnType<typeof numberSprite>;signature:string;cellKey:string}>();
 let lastGame:RC02Game|null=null;
 const tileBaseGeo=new THREE.CircleGeometry(board.size*.86,6);
 const tiles=new Map<string,{actor:Actor;base:THREE.Mesh<THREE.CircleGeometry,THREE.MeshBasicMaterial>;label:ReturnType<typeof numberSprite>;signature:string}>();
 const clearTile=(key:string)=>{
  const t=tiles.get(key);if(!t)return;
  scene.remove(t.actor.root,t.base,t.label.sprite);t.actor.dispose();t.base.material.dispose();t.label.dispose();tiles.delete(key);
 };
 function sync(game:RC02Game){
  if(game===lastGame)return;
  lastGame=game;
  for(const [seal,a] of actors)if(!game.pawns.some(p=>p.seal===seal)){
   scene.remove(a.model.root,a.label.sprite);a.model.dispose();a.label.dispose();actors.delete(seal);
  }
  for(const p of game.pawns){
   const signature=[p.number,p.row,p.col].join(":");
   let a=actors.get(p.seal);
   if(!a||a.signature!==signature){
    const rotation=a?.model.root.quaternion.clone();
    const spinRotation=a?.model.spin.quaternion.clone();
    if(a){scene.remove(a.model.root,a.label.sprite);a.model.dispose();a.label.dispose();}
    const model=makeRC3DPolytron(p,rcVisualPawnRadius(board));
    if(rotation)model.root.quaternion.copy(rotation);
    if(spinRotation)model.spin.quaternion.copy(spinRotation);
    else model.spin.rotation.set(idleTilt,0,idleAngle,'ZYX');
    const label=numberSprite(p.seal,board.size,true);
    label.sprite.renderOrder=26;scene.add(model.root,label.sprite);
    a={model,label,signature,cellKey:p.cellKey};actors.set(p.seal,a);
   }
   a.cellKey=p.cellKey;
   const cell=byKey.get(p.cellKey)!;
   a.model.root.position.copy(rcScreenWorld(board,cell,rcVisualPawnHeight(board)));
   a.label.sprite.position.copy(rcScreenWorld(board,{x:cell.x,y:cell.y-board.size*.63},RC_TILE_SURFACE_Z+4));
  }
  for(const [key] of tiles)if(!game.tiles.some(t=>t.cellKey===key))clearTile(key);
  for(const t of game.tiles){
   const signature=[t.number,t.row,t.col].join(":");
   if(tiles.get(t.cellKey)?.signature===signature)continue;
   clearTile(t.cellKey);
   // A tile is a flattened, stationary projection of the SAME Conway mesh,
   // not another living Polytron or a second game pawn.
   const tilePawn:RCPawn={seal:1,...t,manifestations:[t]};
   const model=makeRC3DPolytron(tilePawn,board.size*.72);
   const cell=byKey.get(t.cellKey)!;
   model.root.scale.z=.06;
   // Stationary, flat tile: its orientation follows the cell, never the
   // living actor's random/physical pose or idle rotation.
   model.root.rotation.z=rc02TileAngle(cell);
   model.root.position.copy(rcScreenWorld(board,cell,RC_TILE_SURFACE_Z+3));
   const base=new THREE.Mesh(tileBaseGeo,new THREE.MeshBasicMaterial({
    color:new THREE.Color(pawnPalette(tilePawn).primary.hex).lerp(new THREE.Color("#e6ebe7"),.53)
   }));
   base.position.copy(rcScreenWorld(board,cell,RC_TILE_SURFACE_Z+.09));
   scene.add(base,model.root);
   const label=numberSprite(t.number,board.size);
   label.sprite.position.copy(rcScreenWorld(board,{x:cell.x,y:cell.y+board.size*.64},RC_TILE_SURFACE_Z+4));
   label.sprite.renderOrder=25;
   scene.add(label.sprite);tiles.set(t.cellKey,{actor:model,base,label,signature});
  }
 }
 function hitPawn(point:RCPoint){
  ray.setFromCamera(new THREE.Vector2(point.x/board.width*2-1,1-point.y/board.height*2),view.camera);
  let nearest=Infinity,key:string|null=null;
  for(const a of actors.values()){
   const hit=ray.intersectObject(a.model.root,true)[0];
   if(hit&&hit.distance<nearest){nearest=hit.distance;key=a.cellKey;}
  }
  return key;
 }
 return {view,renderer,scene,ground,hitCell,hitPawn,sync,
  idle:(dt:number)=>{
   if(!reducedMotion)idleAngle=(idleAngle+idleRate*dt)%(2*Math.PI);
   // Rotate only the visual child; root pose remains owned by Rapier and
   // the swap animation. Tiles are not in the actors collection.
   for(const a of actors.values())a.model.spin.rotation.set(idleTilt,0,idleAngle,'ZYX');
  },
  actor:(seal:number)=>actors.get(seal)?.model,
  pose:(pose:{seal:number;position:{x:number;y:number;z:number};rotation:{x:number;y:number;z:number;w:number}})=>{
   const a=actors.get(pose.seal);if(!a)return;
   a.model.root.position.set(pose.position.x,pose.position.y,pose.position.z);
   a.model.root.quaternion.set(pose.rotation.x,pose.rotation.y,pose.rotation.z,pose.rotation.w);
   a.label.sprite.position.set(pose.position.x,pose.position.y+board.size*.63,RC_TILE_SURFACE_Z+4);
  },
  selected:(key:string|null)=>highlight(selection,key),
  aim:(point:RCPoint|null,key:string|null,recover:boolean,fusion=false)=>{
   highlight(target,key);targetMaterial.color.set(fusion?0x9969c6:recover?0xe28b53:0x25b587);
   const g=point?ground(point):null;proxy.visible=!!g;
   if(g)proxy.position.copy(rcScreenWorld(board,g,RC_TILE_SURFACE_Z+.5));
  },
  dispose(){
   for(const key of [...tiles.keys()])clearTile(key);
   for(const a of actors.values()){scene.remove(a.model.root,a.label.sprite);a.model.dispose();a.label.dispose();}actors.clear();
   hex.dispose();outline.dispose();markerGeo.dispose();tileBaseGeo.dispose();
   for(const m of [...materials,border,centerBorder,selectionMaterial,targetMaterial,proxyMaterial])m.dispose();
   releaseRC01Renderer(renderer,canvas);
  }
 };
}
export default function RC02ThreeBoard(props:Props){
 const {board,command}=props;
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const worldRef=useRef<ReturnType<typeof createWorld>|null>(null);
 const latest=useRef(props);latest.current=props;
 const press=useRef<Press|null>(null);
 const contacts=useRef(new Map<number,RCPoint>());
 const gesture=useRef<{mid:RCPoint;distance:number}|null>(null);
 const suppress=useRef(false);
 const flightRef=useRef<RC01RapierFlight|null>(null);
 const swapRef=useRef<{
  from:string;to:string;elapsed:number;
  attacker:number;defender:number;
  start:THREE.Vector3;end:THREE.Vector3;
  aRotation:THREE.Quaternion;dRotation:THREE.Quaternion
 }|null>(null);
 const busy=useRef(false);
 const epoch=useRef(0);
 const [hint,setHint]=useState("");
 const [error,setError]=useState("");
 const coords=(e:{clientX:number;clientY:number;currentTarget:HTMLCanvasElement})=>{
  const r=e.currentTarget.getBoundingClientRect();
  return {x:(e.clientX-r.left)*board.width/r.width,y:(e.clientY-r.top)*board.height/r.height};
 };
 const resetPress=()=>{
  press.current=null;worldRef.current?.aim(null,null,false);setHint("");
 };
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return;
  let world:ReturnType<typeof createWorld>;
  try{world=createWorld(board,canvas);}
  catch{setError("WebGL is unavailable. Try reopening the game in your browser.");return;}
  setError("");worldRef.current=world;
  const ticket=++epoch.current;
  let raf=0,last=0,acc=0;
  const tick=(now:number)=>{
   if(epoch.current!==ticket)return;
   raf=requestAnimationFrame(tick);
   const dt=last?Math.min(.045,(now-last)/1000):0;last=now;
   world.view.step(dt);
   if(!busy.current){world.sync(latest.current.game);world.idle(dt);}
   world.selected(latest.current.selected);
   const swap=swapRef.current;
   if(swap){
    // Separate mirrored arcs avoid the RC01 capture-to-Home trajectory.
    // The logical swap and both new geometries commit atomically on arrival.
    swap.elapsed+=dt;
    const t=Math.min(1,swap.elapsed/.58),u=t*t*(3-2*t);
    const delta=swap.end.clone().sub(swap.start);
    const side=new THREE.Vector3(-delta.y,delta.x,0).normalize()
     .multiplyScalar(board.size*.29*Math.sin(Math.PI*u));
    const a=swap.start.clone().lerp(swap.end,u).add(side);
    const d=swap.end.clone().lerp(swap.start,u).sub(side);
    a.z+=board.size*.14*Math.sin(Math.PI*u);
    d.z+=board.size*.14*Math.sin(Math.PI*u);
    world.pose({seal:swap.attacker,position:a,rotation:swap.aRotation});
    world.pose({seal:swap.defender,position:d,rotation:swap.dRotation});
    if(t>=1){
     swapRef.current=null;latest.current.onCommit(swap.from,swap.to);
     busy.current=false;latest.current.onBusy(false);
    }
   }
   const flight=flightRef.current;
   if(flight){
    acc+=dt;
    while(acc>=RC_RAPIER_FIXED_STEP){
     acc-=RC_RAPIER_FIXED_STEP;
     const frame=flight.step();
     world.pose(frame.attacker);
     for(const other of frame.bystanders)world.pose(other);
     if(frame.done){
      flightRef.current=null;flight.dispose();acc=0;
      if(frame.success)latest.current.onCommit(flight.from,flight.to);
      busy.current=false;latest.current.onBusy(false);break;
     }
    }
   }else acc=0;
   world.renderer.render(world.scene,world.view.camera);
  };
  world.sync(latest.current.game);raf=requestAnimationFrame(tick);
  return ()=>{
   ++epoch.current;cancelAnimationFrame(raf);
   flightRef.current?.dispose();flightRef.current=null;swapRef.current=null;
   if(busy.current){busy.current=false;latest.current.onBusy(false);}
   world.dispose();worldRef.current=null;contacts.current.clear();press.current=null;
  };
 },[board]);
 useEffect(()=>{
  const world=worldRef.current;if(!world)return;
  const cell=board.cells.find(c=>c.key===command.key)??board.cells[0];
  if(command.mode==="map")world.view.overview();
  else world.view.focusOnCell(cell,command.mode);
 },[board,command]);
 const down=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
  if(e.pointerType==="mouse"&&e.button!==0)return;
  const world=worldRef.current;if(!world||busy.current)return;
  const p=coords(e);contacts.current.set(e.pointerId,p);
  e.currentTarget.setPointerCapture(e.pointerId);
  if(contacts.current.size>=2){
   resetPress();suppress.current=true;
   const [a,b]=[...contacts.current.values()];
   gesture.current={mid:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
   return;
  }
  if(suppress.current)return;
  const hit=world.hitPawn(p)??world.hitCell(p)?.key??null;
  press.current={id:e.pointerId,start:p,last:p,key:hit,pointerType:e.pointerType,drag:false,
   pawn:!!hit&&!!rc02PawnAt(latest.current.game,hit)&&world.view.getMode()!=="subjective"};
  e.preventDefault();
 };
 const move=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
  const world=worldRef.current;if(!world||!contacts.current.has(e.pointerId))return;
  const p=coords(e);contacts.current.set(e.pointerId,p);
  if(contacts.current.size>=2){
   const [a,b]=[...contacts.current.values()];
   const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},distance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
   if(gesture.current){
    const from=world.ground(gesture.current.mid),to=world.ground(mid);
    if(from&&to)world.view.panWorld(from.x-to.x,to.y-from.y);
    world.view.zoomAt(distance/gesture.current.distance,to??undefined);
    latest.current.onMode(world.view.getMode());
   }
   gesture.current={mid,distance};e.preventDefault();return;
  }
  const active=press.current;
  if(!active||active.id!==e.pointerId||suppress.current||busy.current)return;
  if(!active.drag&&Math.hypot(p.x-active.start.x,p.y-active.start.y)<9)return;
  active.drag=true;
  if(!active.pawn){
   if(world.view.getMode()==="subjective")world.view.orbit(p.x-active.last.x,p.y-active.last.y);
   else{const a=world.ground(active.last),b=world.ground(p);if(a&&b)world.view.panWorld(a.x-b.x,b.y-a.y);}
   active.last=p;return;
  }
  const aim=rcDragAim(p,active.pointerType,board.height,e.currentTarget.getBoundingClientRect().height);
  const cell=world.hitCell(aim),check=cell?assessRC02Move(latest.current.game,active.key!,cell.key,board):null;
  world.aim(aim,check?.allowed?cell!.key:null,!!check?.recovered,!!check?.fusion);
  setHint(check?.allowed?rcCellCoordinates(cell!)+" · "+check.reason:check?.reason??"Aim at an adjacent cell.");
  e.preventDefault();
 };
 const up=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
  contacts.current.delete(e.pointerId);
  if(contacts.current.size<2)gesture.current=null;
  const active=press.current,world=worldRef.current;
  if(suppress.current){resetPress();if(!contacts.current.size)suppress.current=false;return;}
  if(!active||active.id!==e.pointerId||!world)return;
  const p=coords(e);
  const dragged=active.drag||Math.hypot(p.x-active.start.x,p.y-active.start.y)>=9;
  const aim=rcDragAim(p,active.pointerType,board.height,e.currentTarget.getBoundingClientRect().height);
  const cell=world.hitCell(aim);resetPress();
  if(!dragged){if(active.key)latest.current.onSelect(active.key);return;}
  if(!active.pawn||!cell||!active.key||busy.current)return;
  const g=latest.current.game,assessment=assessRC02Move(g,active.key,cell.key,board);
  if(!assessment.allowed){setHint(assessment.reason);return;}
  const from=board.cells.find(c=>c.key===active.key)!;
  // The actual 3D Polytron starts moving ONLY on a legal drop. Stationary
  // manifestation tiles are not collidable living actors.
  busy.current=true;latest.current.onBusy(true);
  const ticket=epoch.current;
  const attacker=rc02PawnAt(g,active.key)!;
  const orientation=world.actor(attacker.seal)?.root.quaternion;
  if(assessment.fusion){
   const defender=rc02PawnAt(g,cell.key)!;
   swapRef.current={
    from:from.key,to:cell.key,elapsed:0,attacker:attacker.seal,defender:defender.seal,
    start:rcScreenWorld(board,from,rcVisualPawnHeight(board)),
    end:rcScreenWorld(board,cell,rcVisualPawnHeight(board)),
    aRotation:orientation?.clone()??new THREE.Quaternion(),
    dRotation:world.actor(defender.seal)?.root.quaternion.clone()??new THREE.Quaternion()
   };
   return;
  }
  const others=g.pawns.filter(p=>p.seal!==attacker.seal).map(p=>({
   pawn:p,cell:board.cells.find(c=>c.key===p.cellKey)!,
   rotation:world.actor(p.seal)?.root.quaternion
  }));
  void RC01RapierFlight.create({board,from,to:cell,attacker,victim:null,others,
   attackerRotation:orientation?{x:orientation.x,y:orientation.y,z:orientation.z,w:orientation.w}:undefined
  }).then(flight=>{
   if(epoch.current!==ticket){flight.dispose();return;}
   flightRef.current=flight;
  }).catch(()=>{
   if(epoch.current!==ticket)return;
   busy.current=false;latest.current.onBusy(false);setHint("Movement could not start. Try again.");
  });
 };
 const cancel=(e:ReactPointerEvent<HTMLCanvasElement>)=>{
  contacts.current.delete(e.pointerId);if(contacts.current.size<2)gesture.current=null;
  if(!contacts.current.size)suppress.current=false;resetPress();
 };
 const wheel=(e:ReactWheelEvent<HTMLCanvasElement>)=>{
  const world=worldRef.current;if(!world||busy.current)return;
  world.view.zoomAt(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.002),world.ground(coords(e))??undefined);
  latest.current.onMode(world.view.getMode());
 };
 return <>
  <canvas className="rc01-three-board" ref={canvasRef} aria-label="Mutatron radius 2: drag a Polytron one neighbouring cell"
   onPointerDown={down} onPointerMove={move} onPointerUp={up}
   onPointerCancel={cancel} onLostPointerCapture={cancel} onWheel={wheel}/>
  {hint&&<div className="rc01-touch-drag-hint" role="status">{hint}</div>}
  {error&&<div className="rc02-webgl-error" role="alert">{error}</div>}
 </>;
}
