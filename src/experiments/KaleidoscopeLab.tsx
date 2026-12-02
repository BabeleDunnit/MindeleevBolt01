import {useEffect,useMemo,useRef,useState} from "react";
import {SharedPeriodic3D} from "@/experiments/PolytronPeriodicLab";
import ResonancePlayground from "@/experiments/ResonancePlayground";
import ResonanceReviewLab from "@/experiments/ResonanceReviewLab";
import ResonanceCompositionExplorer from "@/experiments/ResonanceCompositionExplorer";
import PotentialLaboratory from "@/experiments/PotentialLaboratory";
import type {ResonanceCalibrationPreset} from "@/polytron/resonanceCalibration";
import {gradientPair,LATIN_SOURCES,GREEK_DESTINATIONS} from "@/polytron/gradientPalettes";
import {rcAxial,rcPolygon} from "@/polytron/rc01Board";
import {
 generateKaleidoscope,kaleidoCellCount,
 KALEIDOSCOPE_FAMILIES,KALEIDOSCOPE_SYMMETRIES,
 type KaleidoFamily,type KaleidoSymmetry,type KaleidoParams,type KaleidoTile,
 type KaleidoLayout
} from "@/polytron/kaleidoscopeGenerator";
import {
 evolveKaleidoscopeAtomically,type KaleidoMutationRecord,
 type KaleidoEvolutionMode
} from "@/polytron/kaleidoscopeMutations";
import {
 evolveKaleidoscopeOrganically,kaleidoEffectiveSymmetry,kaleidoLocalSubgroups,
 type KaleidoSymmetryDiscipline
} from "@/polytron/kaleidoscopeOrganic";
import {kaleidoGuideCoherence} from "@/polytron/kaleidoscopeCoherence";
import "./KaleidoscopeLab.css";

const FAMILY_LABELS:Record<KaleidoFamily,{name:string;summary:string}>={
 metatron:{name:"Metatron",summary:"Stelle a sei punte, triangoli, connessioni e costellazioni"},
 crystal:{name:"Cristalli",summary:"Crescita cellulare per orbite esagonali e ramificazioni"},
 rosette:{name:"Rosette",summary:"Anelli ritmici e motivi ricorsivi a petali"},
 roots:{name:"Radici",summary:"Reti concentriche ispirate ad A2 e G2"}
};
const SYMMETRY_LABELS:Record<KaleidoSymmetry,string>={
 D6:"D6 · rotazioni + specchi",C6:"C6 · sei bracci",
 C3:"C3 · tre bracci",C2:"C2 · due bracci"
};
/** Monotone lab build revision. Increment by 1 for EVERY future code revision
 * published to the Kaleidoscope experiment. All mode buttons display the
 * same build number so stale browser sessions are immediately recognizable.
 * This is independent of the Review archive DATA schema version.
 */
export const KALEIDOSCOPE_LAB_BUILD_VERSION=5;
const BASE=import.meta.env.BASE_URL;
const DEFAULT_PARAMS:KaleidoParams={
 radius:2,family:"metatron",symmetry:"D6",seed:137,generation:0
};
function paramsFromUrl():KaleidoParams{
 if(typeof window==="undefined")return DEFAULT_PARAMS;
 const url=new URLSearchParams(window.location.search);
 const r=Number(url.get("radius")),s=Number(url.get("seed"));
 const f=url.get("family"),sym=url.get("symmetry");
 return {
  radius:Number.isInteger(r)&&r>=1&&r<=5?r:DEFAULT_PARAMS.radius,
  family:KALEIDOSCOPE_FAMILIES.find(x=>x===f)??DEFAULT_PARAMS.family,
  symmetry:KALEIDOSCOPE_SYMMETRIES.find(x=>x===sym)??DEFAULT_PARAMS.symmetry,
  seed:Number.isSafeInteger(s)&&s>=0?s:DEFAULT_PARAMS.seed,
  generation:0
 };
}
type KaleidoUndoSnapshot={
 layout:KaleidoLayout;history:KaleidoMutationRecord[]
};
function position(q:number,r:number,radius:number){
 // Entire radius is re-fit to the same preview area, not merely clipped.
 const unit=370/(Math.sqrt(3)*radius+1.12);
 const {x,y}=rcAxial(q,r,unit);
 return {x:400+x,y:400+y,size:unit};
}
export default function KaleidoscopeLab(){
 const [scene,setScene]=useState(()=>{
  const origin=paramsFromUrl();
  return {layout:generateKaleidoscope(origin),origin,
   history:[] as KaleidoMutationRecord[],
   undo:[] as KaleidoUndoSnapshot[]};
 });
 // Organic artwork has its own lineage and Undo stack. Playground and the
 // rigorous generator retain a separate, strictly symmetric session.
 const [organicScene,setOrganicScene]=useState(scene);
 const [symmetryDiscipline,setSymmetryDiscipline]=useState<KaleidoSymmetryDiscipline>(()=>{
  if(typeof window==="undefined")return "organic";
  return new URLSearchParams(window.location.search).get("discipline")==="strict"?
   "strict":"organic";
 });
 const [evolutionMode,setEvolutionMode]=useState<KaleidoEvolutionMode>(()=>{
  if(typeof window==="undefined")return "atomic";
  return new URLSearchParams(window.location.search).get("evolution")==="artistic"?
   "artistic":"atomic";
 });
 // An explicit new origin remounts ONLY the response session.
 // An atomic Evolve never does, even when radius/grammar/symmetry changes.
 const [calibrationSession,setCalibrationSession]=useState(0);
 const playerKeysRef=useRef<readonly string[]>([]);
 // Motion is enabled only in the composition explorer. Respect the user's
 // OS-level reduced-motion preference on first load, and allow manual override.
 const [rotateExplorer,setRotateExplorer]=useState(()=>{
  if(typeof window==="undefined"||typeof window.matchMedia!=="function")return true;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 });
 const [mode,setMode]=useState<"generator"|"resonance"|"potential"|"explorer"|"review">(()=>{
  if(typeof window==="undefined")return "generator";
  const requested=new URLSearchParams(window.location.search).get("mode");
  return requested==="resonance"||requested==="review"||requested==="explorer"||requested==="potential"?requested:"generator";
 });
 const organicGenerator=mode==="generator"&&symmetryDiscipline==="organic";
 const activeScene=organicGenerator?organicScene:scene;
 const setActiveScene=organicGenerator?setOrganicScene:setScene;
 const {layout,origin,history,undo}=activeScene;
 const effectiveSymmetry=kaleidoEffectiveSymmetry(layout);
 const guideCoherence=useMemo(()=>kaleidoGuideCoherence(layout),[layout]);
 const [selectedKey,setSelectedKey]=useState<string|null>(null);
 const [showNetwork,setShowNetwork]=useState(true);
 const {radius,family,symmetry,seed,generation}=layout.params;
 const byKey=useMemo(()=>new Map(layout.cells.map(c=>[c.key,c])),[layout.cells]);
 const tileByKey=useMemo(()=>new Map(layout.tiles.map(t=>[t.key,t])),[layout.tiles]);
 const selected=selectedKey?tileByKey.get(selectedKey):undefined;
 const params=layout.params;
 useEffect(()=>{
  const url=new URL(window.location.href);
  url.searchParams.set("experiment","kaleidoscope-lab");
  url.searchParams.set("mode",mode);
  url.searchParams.set("radius",String(radius));
  url.searchParams.set("family",family);
  url.searchParams.set("symmetry",symmetry);
  url.searchParams.set("seed",String(seed));
  url.searchParams.set("evolution",evolutionMode);
  url.searchParams.set("discipline",symmetryDiscipline);
  url.searchParams.delete("generation");
  window.history.replaceState(null,"",url.toString());
 },[radius,family,symmetry,seed,mode,evolutionMode,symmetryDiscipline]);
 const configure=(next:Partial<KaleidoParams>)=>{
  setActiveScene(old=>{
   const params={...old.layout.params,...next,generation:0};
   return {layout:generateKaleidoscope(params),origin:params,
    history:[],undo:[]};
  });
  setSelectedKey(null);
  if(!organicGenerator){
   playerKeysRef.current=[];
   setCalibrationSession(old=>old+1);
  }
 };
 const evolve=(occupiedKeys?:readonly string[])=>{
  const protectedKeys=occupiedKeys??playerKeysRef.current;
  setActiveScene(old=>{
   // Undo deliberately applies to the ARTISTIC GENERATOR canvas only.
   // Undoing a Playground request would also require reversing the Dance,
   // ENERGY settlement, the response baseline and the player's Polytrons.
   const undo=mode==="generator"?[...old.undo,{
    layout:old.layout,history:old.history
   }]:[];
   if(evolutionMode==="artistic"){
    const next=generateKaleidoscope({...old.layout.params,
     generation:old.layout.params.generation+1},old.layout);
    return {...old,layout:next,history:[],undo};
   }
   const result=organicGenerator?
    evolveKaleidoscopeOrganically(old.layout,
     old.history[old.history.length-1]??null):
    evolveKaleidoscopeAtomically(old.layout,{
     playerKeys:protectedKeys,
     previousMutation:old.history[old.history.length-1]??null
    });
   return {...old,layout:result.layout,undo,
    history:[...old.history,result.mutation]};
  });
  setSelectedKey(null);
 };
 const undoEvolve=()=>{
  setActiveScene(old=>{
   const snapshot=old.undo[old.undo.length-1];
   if(!snapshot)return old;
   return {...old,layout:snapshot.layout,history:snapshot.history,
    undo:old.undo.slice(0,-1)};
  });
  setSelectedKey(null);
 };
 const changeEvolutionMode=(next:KaleidoEvolutionMode)=>{
  if(next===evolutionMode)return;
  // Mode selection does not redraw the current request.
  // An artistic step interrupts the provable all-atomic lineage.
  setEvolutionMode(next);
  // A mode change alone does not touch the drawing or Undo history.
  // An artistic Evolve interrupts the all-atomic lineage.
  
 };
 const restartOrigin=()=>{
  setActiveScene(old=>({...old,
   layout:generateKaleidoscope(old.origin),history:[],undo:[]}));
  setSelectedKey(null);
  if(!organicGenerator){
   playerKeysRef.current=[];
   setCalibrationSession(old=>old+1);
  }
 };
 const genesis=()=>{configure({seed:seed+1});};
 const loadCalibrationPreset=(preset:ResonanceCalibrationPreset)=>{
  const params={...preset.params,generation:0};
  setScene({layout:generateKaleidoscope(params),origin:params,
   history:[],undo:[]});
  setSelectedKey(null);playerKeysRef.current=[];
  setCalibrationSession(old=>old+1);
  setMode("resonance");
 };
 const tileWidth=(370/(Math.sqrt(3)*radius+1.12))*1.5/800*100;
 const focal=position(0,0,radius);
 const familyInfo=FAMILY_LABELS[family];
 const visualFamily=layout.visualFamily??family;
 const lastMutation=history[history.length-1]??null;
 return <main className="kaleido-app">
  <SharedPeriodic3D palette={0} rotate={mode==="explorer"&&rotateExplorer}
   gradient={{pair:gradientPair(2,4),order:"contrast"}}/>
  <header className="kaleido-header">
   <div>
    <p className="kaleido-eyebrow">MINDELEEV · LABORATORIO GENERATIVO</p>
    <h1>Il caleidoscopio del Mutatron</h1>
    <p>Esplorazione di strutture esagonali simmetriche. Ogni <b>Evolve</b> modifica
     la composizione esistente secondo la grammatica scelta. I Polytroni sono
     rappresentati dalle autentiche proiezioni <b>flat-Z</b> della Tavola Polytronica.</p>
   </div>
   <a className="kaleido-back" href={BASE+"?experiment=polytron-periodic"}>
    Tavola Polytronica ↗
   </a>
  </header>
  <div className="kaleido-mode-switch">
   <button className={mode==="generator"?"active":""}
    aria-pressed={mode==="generator"} onClick={()=>setMode("generator")}>
    Generatore artistico <small className="kaleido-tab-version">v{String(KALEIDOSCOPE_LAB_BUILD_VERSION).padStart(3,"0")}</small></button>
   <button className={mode==="resonance"?"active":""}
    aria-pressed={mode==="resonance"} onClick={()=>setMode("resonance")}>
    Resonance Playground <small className="kaleido-tab-version">v{String(KALEIDOSCOPE_LAB_BUILD_VERSION).padStart(3,"0")}</small></button>
   <button className={mode==="potential"?"active":""}
    aria-pressed={mode==="potential"} onClick={()=>setMode("potential")}>
    Potential Laboratory <small className="kaleido-tab-version">v{String(KALEIDOSCOPE_LAB_BUILD_VERSION).padStart(3,"0")}</small></button>
   <button className={mode==="explorer"?"active":""}
    aria-pressed={mode==="explorer"} onClick={()=>setMode("explorer")}>
    Esplora e confronta <small className="kaleido-tab-version">v{String(KALEIDOSCOPE_LAB_BUILD_VERSION).padStart(3,"0")}</small></button>
   <button className={mode==="review"?"active":""}
    aria-pressed={mode==="review"} onClick={()=>setMode("review")}>
    Archivio voti v1 <small className="kaleido-tab-version">v{String(KALEIDOSCOPE_LAB_BUILD_VERSION).padStart(3,"0")}</small></button>
   <small>Versione build comune alle cinque schede; incrementata a ogni revisione.
    Il v1 dell’Archivio indica invece il formato dei dati salvati.</small>
  </div>
  <div style={{display:mode==="generator"?"block":"none"}}>
  <div className="kaleido-layout">
   <section className="kaleido-stage" aria-label="Mutatron caleidoscopico">
    <div className="kaleido-stage-head">
     <div><strong>{familyInfo.name}</strong><span>{familyInfo.summary}</span></div>
     <div className="kaleido-generation">EVOLUZIONE <b>{generation}</b></div>
    </div>
    <div className="kaleido-artboard">
     <svg className="kaleido-svg" viewBox="0 0 800 800"
      role="img" aria-label={`Caleidoscopio esagonale di raggio ${radius}, ${layout.tiles.length} manifestazioni, simmetria ${symmetry}`}>
      <defs>
       <radialGradient id="kaleido-back-glow">
        <stop offset="0%" stopColor="#244954" stopOpacity=".75"/>
        <stop offset="66%" stopColor="#102838" stopOpacity=".8"/>
        <stop offset="100%" stopColor="#091823" stopOpacity="1"/>
       </radialGradient>
       <radialGradient id="kaleido-nucleus-glow">
        <stop offset="0%" stopColor="#f5dfa2" stopOpacity=".35"/>
        <stop offset="100%" stopColor="#f5dfa2" stopOpacity="0"/>
       </radialGradient>
      </defs>
      <rect width="800" height="800" fill="url(#kaleido-back-glow)"/>
      <g aria-hidden="true">
       {layout.cells.filter(c=>c.ring>0).map(c=>{
        const p=position(c.q,c.r,radius);
        const tile=tileByKey.get(c.key);
        return <polygon key={c.key} points={rcPolygon(p.x,p.y,p.size*.97)}
         fill={tile?LATIN_SOURCES[tile.paletteRow].hex:"#142e3a"}
         fillOpacity={tile?.14:.16}
         stroke={tile?"#688c96":"#375361"}
         strokeWidth={tile?1.6:1} strokeOpacity={tile?.76:.45}/>;
       })}
      </g>
      {visualFamily==="metatron"&&radius>=2&&showNetwork&&(()=>{
       const anchors=layout.cells.filter(c=>c.ring===0||c.ring===1||
        c.ring===2&&c.idx%2===0);
       const links=[];
       for(let a=0;a<anchors.length;a++)for(let b=a+1;b<anchors.length;b++){
        const p=position(anchors[a].q,anchors[a].r,radius);
        const q=position(anchors[b].q,anchors[b].r,radius);
        links.push(<line key={a+"-"+b} x1={p.x} y1={p.y}
         x2={q.x} y2={q.y} stroke="#f0cf93" strokeOpacity=".065"
         strokeWidth="1.1"/>);
       }
       return <g aria-hidden="true">{links}</g>;
      })()}
      {showNetwork&&<g aria-hidden="true">
       {layout.edges.map(e=>{
        const a=byKey.get(e.from)!,b=byKey.get(e.to)!;
        const p=position(a.q,a.r,radius),q=position(b.q,b.r,radius);
        return <line key={e.from+"|"+e.to}
         x1={p.x} y1={p.y} x2={q.x} y2={q.y}
         stroke={e.kind==="star"?"#f9c984":e.kind==="spoke"?"#80ddc8":"#64acc4"}
         strokeWidth={e.kind==="star"?2.9:e.kind==="spoke"?2.3:1.4}
         strokeOpacity={e.kind==="star"?.67:e.kind==="spoke"?.55:.36}/>;
       })}
      </g>}
      <circle cx={focal.x} cy={focal.y} r={focal.size*1.2}
       fill="url(#kaleido-nucleus-glow)" pointerEvents="none"/>
      <polygon points={rcPolygon(focal.x,focal.y,focal.size*.82)}
       fill="#17383e" fillOpacity=".85" stroke="#dcc98b" strokeWidth="2.3"/>
      {Array.from({length:6},(_,i)=>{
       const angle=i*Math.PI/3;
       return <line key={i} x1={focal.x} y1={focal.y}
        x2={focal.x+Math.cos(angle)*focal.size*.65}
        y2={focal.y+Math.sin(angle)*focal.size*.65}
        stroke="#e4c886" strokeOpacity=".68"/>;
      })}
      <circle cx={focal.x} cy={focal.y}
       r={Math.max(4,focal.size*.13)} fill="#e9d9a7"/>
     </svg>
     <div className="kaleido-tile-layer">
      {layout.tiles.map(tile=>{
       const p=position(tile.q,tile.r,radius);
       return <div key={tile.key} className="kaleido-polytron"
        data-polytron-viewport="" data-view-kind="flat-z"
        data-dna={tile.dna}
        data-kaleido-row={tile.paletteRow}
        data-kaleido-col={tile.paletteCol}
        data-kaleido-angle={tile.angle}
        data-kaleido-mirror={tile.mirrored?"true":"false"}
        style={{left:p.x/8+"%",top:p.y/8+"%",
         width:tileWidth+"%",height:tileWidth+"%"}}/>;
      })}
     </div>
     <div className="kaleido-select-layer">
      {layout.tiles.map(tile=>{
       const p=position(tile.q,tile.r,radius);
       return <button key={tile.key} className={"kaleido-hotspot"+
        (selectedKey===tile.key?" is-selected":"")}
        style={{left:p.x/8+"%",top:p.y/8+"%",
         width:tileWidth+"%",height:tileWidth+"%"}}
        onClick={()=>setSelectedKey(tile.key===selectedKey?null:tile.key)}
        title={"Manifestazione "+tile.number+" · "+tile.dna}
        aria-label={"Seleziona manifestazione "+tile.number+
         " in posizione "+tile.ring+","+tile.idx}/>;
      })}
     </div>
    </div>
    <div className="kaleido-stage-foot">
     <span>{layout.tiles.length} manifestazioni · {layout.usedManifestations} tipi</span>
     <span>Guida {symmetry} · effettiva {effectiveSymmetry} · raggio {radius}</span>
    </div>
    <div className="kaleido-stage-actions">
     <button type="button" className="kaleido-evolve"
      onClick={()=>evolve()}>
      ✳ Evolve <small>{evolutionMode==="atomic"?
       "→ una modifica visibile · G"+(generation+1):
       "→ generazione "+(generation+1)}</small>
     </button>
     <button type="button" className="kaleido-undo"
      onClick={undoEvolve} disabled={undo.length===0}
      title="Ripristina l'intera configurazione precedente"
      aria-label="Undo ultimo Evolve">
      ↶ Undo Evolve
     </button>
    </div>
   </section>
   <aside className="kaleido-controls">
    <section className="kaleido-control-block kaleido-atomic-panel">
     <div className="kaleido-section-top">
      <h2>Modalità evolutiva</h2>
      <strong>{evolutionMode==="atomic"?"1 variazione":"Classica"}</strong>
     </div>
     <p>La modalità incrementale conserva la composizione e applica
      <b> una sola trasformazione visibile per Evolve</b>. Nella modalità
      organica i motivi possono seguire sottogruppi della simmetria guida;
      nella rigorosa tutti i tile rispettano la simmetria selezionata.
      L'evoluzione artistica originale resta disponibile.</p>
     <label htmlFor="kaleido-discipline">Regime di simmetria</label>
     <select id="kaleido-discipline" value={symmetryDiscipline}
      onChange={e=>{setSymmetryDiscipline(e.target.value as KaleidoSymmetryDiscipline);
       setSelectedKey(null);}}>
      <option value="organic">Organica · mutazioni per sottogruppi</option>
      <option value="strict">Rigorosa · simmetria globale esatta</option>
     </select>
     <small>Le due modalità hanno storie e Undo indipendenti. Il Resonance
      Playground mantiene sempre la propria evoluzione rigorosa.</small>
     <label htmlFor="kaleido-evolution-mode">Tipo di Evolve</label>
     <select id="kaleido-evolution-mode" value={evolutionMode}
      onChange={e=>changeEvolutionMode(e.target.value as KaleidoEvolutionMode)}>
      <option value="atomic">Incrementale · una mutazione</option>
      <option value="artistic">Artistica originale · più cambiamenti</option>
     </select>
     {evolutionMode==="atomic"&&<small data-kaleido-palette-rule="number-palette-v2">
      Palette atomica: una sola classe di tile con lo stesso numero polytronico
      e la stessa palette iniziale. Il colore da solo non basta.
     </small>}
     {evolutionMode==="atomic"&&<>
      <div className="kaleido-atomic-last">
       {lastMutation?<>
        <strong>{lastMutation.label} · distanza macro 1</strong>
        <span>{lastMutation.detail}</span>
       </>:<span>Pronto: il prossimo Evolve cambierà visibilmente la composizione.</span>}
      </div>
      <details className="kaleido-atomic-history">
       <summary>Storia delle mutazioni · {history.length} passi</summary>
       {history.slice().reverse().map(event=>
        <div key={event.generation}>
         <b>G{event.generation}: {event.label}</b>
         <span>{event.detail}</span>
        </div>)}
       <small>{history.length} passi visibili del percorso corrente.
        Un passo macro può combinare un cambio di contesto con una
        trasformazione visibile; non è la distanza minima di Levenshtein.</small>
      </details>
     </>}
     <button type="button" className="kaleido-atomic-restart"
      onClick={restartOrigin}>Riparti dalla stessa origine</button>
     <small>Il riavvio è esplicito: ripristina la richiesta originale e
      azzera la sessione del Playground. Cambiare soltanto modalità non
      modifica la plancia.</small>
    </section>
    <section className="kaleido-control-block">
     <div className="kaleido-section-top">
      <h2>Raggio del caleidoscopio</h2><strong>{radius} / 5</strong>
     </div>
     <p>Numero di anelli entro cui il generatore può collocare manifestazioni.
      La dimensione controlla la complessità effettiva, non soltanto lo zoom.</p>
     <div className="kaleido-radius-picker">
      <button type="button" disabled={radius<=1}
       onClick={()=>configure({radius:radius-1})} aria-label="Riduci raggio">−</button>
      <input aria-label="Raggio del caleidoscopio" type="range"
       min="1" max="5" step="1" value={radius}
       onChange={e=>configure({radius:Number(e.target.value)})}/>
      <button type="button" disabled={radius>=5}
       onClick={()=>configure({radius:radius+1})} aria-label="Aumenta raggio">+</button>
     </div>
     <div className="kaleido-radius-markers">
      {[1,2,3,4,5].map(r=><button key={r}
       onClick={()=>configure({radius:r})} className={radius===r?"active":""}
       aria-pressed={radius===r} title={kaleidoCellCount(r)+" celle"}>
       {r}</button>)}
     </div>
     <div className="kaleido-radius-foot">
      <span>{kaleidoCellCount(radius)} celle disponibili (con Nucleo)</span>
      <span>{layout.tiles.length} occupate</span>
     </div>
    </section>
    <section className="kaleido-control-block">
     <h2>Grammatica generativa</h2>
     <div className="kaleido-family-grid">
      {KALEIDOSCOPE_FAMILIES.map(f=><button
       key={f} type="button" className={family===f?"active":""}
       aria-pressed={family===f} onClick={()=>configure({family:f})}>
       {FAMILY_LABELS[f].name}</button>)}
     </div>
     <p>{familyInfo.summary}.</p>
    </section>
    <section className="kaleido-control-block">
     <label htmlFor="kaleido-symmetry" className="kaleido-field-label">
      {organicGenerator?"Simmetria guida":"Simmetria matematica (rigorosa)"}</label>
     <select id="kaleido-symmetry" value={symmetry}
      onChange={e=>configure({symmetry:e.target.value as KaleidoSymmetry})}>
      {KALEIDOSCOPE_SYMMETRIES.map(sym=><option key={sym} value={sym}>
       {SYMMETRY_LABELS[sym]}</option>)}
     </select>
     <label className="kaleido-check">
      <input type="checkbox" checked={showNetwork}
       onChange={e=>setShowNetwork(e.target.checked)}/>
      Mostra grafo e connessioni
     </label>
    </section>
    <section className="kaleido-actions">
     <button className="kaleido-genesis" onClick={genesis}>
      Nuova origine · seed {seed+1}
     </button>
    </section>
    <section className="kaleido-stats">
     <h2>Descrizione della configurazione</h2>
     <div><span>Simmetria guida</span><strong>{symmetry}</strong></div>
     <div><span>Simmetria effettiva</span><strong>{effectiveSymmetry}</strong></div>
     <div><span>Coerenza con la simmetria guida</span><strong>{guideCoherence.percent}%</strong></div>
     <div><span>Sottogruppi di mutazione</span><strong>{organicGenerator&&evolutionMode==="atomic"?
      kaleidoLocalSubgroups(symmetry).join(" · "):symmetry}</strong></div>
     <div><span>Orbite della simmetria guida</span><strong>{layout.symmetryOrbits}</strong></div>
     <div><span>Manifestazioni collocate</span><strong>{layout.tiles.length}</strong></div>
     <div><span>DNA distinti</span><strong>{layout.usedManifestations}</strong></div>
     <div><span>Σ energia intrinseca</span><strong>{layout.totalIntrinsicEnergy} E</strong></div>
     <p>La somma delle energie è solo un'indicazione per future regole
      di acquisto. Qui non esistono ancora budget, costi o ricompense.</p>
    </section>
    {selected&&<section className="kaleido-selected">
     <h2>Manifestazione selezionata</h2>
     <div><strong>#{selected.number}</strong><code>{selected.dna}</code></div>
     <p>Ring {selected.ring}, cella {selected.idx} ·
      { " " + LATIN_SOURCES[selected.paletteRow].name+
       " → "+GREEK_DESTINATIONS[selected.paletteCol].name}</p>
     <a href={BASE+"?experiment=polytron-periodic&polytron="+selected.number}>
      Apri nella Tavola Polytronica ↗</a>
    </section>}
   </aside>
  </div>
  </div>
  <div style={{display:mode==="resonance"?"block":"none"}}>
   <ResonancePlayground key={calibrationSession} layout={scene.layout}
    onEvolve={evolve} onGenesis={genesis}
    evolutionMode={evolutionMode} onEvolutionModeChange={changeEvolutionMode}
    lastAtomicMutation={scene.history[scene.history.length-1]??null}
    mutationHistory={scene.history}
    onRestartOrigin={restartOrigin}
    onPawnKeysChange={keys=>{playerKeysRef.current=keys;}}
    onLoadPreset={loadCalibrationPreset}/>
  </div>
  {mode==="potential"&&<PotentialLaboratory/>}
  {mode==="explorer"&&<ResonanceCompositionExplorer
   rotatePolytrons={rotateExplorer} onRotatePolytronsChange={setRotateExplorer}/>}
  {mode==="review"&&<ResonanceReviewLab/>}
  <footer className="kaleido-footer">
   <strong>Esperimento autonomo, non RC02.</strong> Il generatore usa il
   reticolo esagonale reale, orbite C2/C3/C6/D6, connessioni ispirate al
   Cubo di Metatron e le proiezioni piatte Z della Tavola Polytronica.
   Evolve conserva una linea evolutiva deterministica; Nuova origine cambia il seme.
   La simmetria esatta riguarda collocazione e proprietà delle manifestazioni:
   la silhouette interna di ogni tile può avere simmetrie proprie.
   La modalità organica distingue la simmetria guida da quella effettiva e
   permette motivi locali C2/C3 anche sotto C6. Il Resonance Playground
   continua a usare un percorso rigoroso distinto.
   Il Potential Laboratory è un esperimento separato: soluzione ideale virtuale,
   budget di capacità e compromessi strategici, senza accrediti ENERGY reali.
   Nel Resonance Playground i tiles sono indizi e i Polytroni acquistati
   costituiscono una composizione distinta; budget, ricompense e analisi della
   difficoltà sono ancora regole sperimentali, non una release candidate.
  </footer>
 </main>;
}
