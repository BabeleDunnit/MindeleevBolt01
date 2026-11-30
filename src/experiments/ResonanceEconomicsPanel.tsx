import type {DifficultyReport,DifficultyScenario} from "@/polytron/resonanceDifficulty";
import type {KaleidoLayout,KaleidoPoint} from "@/polytron/kaleidoscopeGenerator";
import {
 commissionEnergyChange,signedEnergy,type ResonanceEconomyMode
} from "@/polytron/resonanceEconomyModels";
import {inspectEconomicRisks} from "@/polytron/resonanceEconomicRisk";
import "./ResonanceEconomicsPanel.css";

const fmt=(n:number)=>n.toFixed(1);
type Props={
 report:DifficultyReport;selectedId:string;showPlan:boolean;
 layout:KaleidoLayout;mode:ResonanceEconomyMode;baselineQuality:number;
 treasury:number;committedEnergy:number;
 onSelect:(id:DifficultyScenario["id"])=>void;
 onToggle:(show:boolean)=>void;
 cells:Map<string,KaleidoPoint>;
 section:"strategies"|"frontier"|"risks"
};
export default function ResonanceEconomicsPanel({
 report,selectedId,showPlan,onSelect,onToggle,cells,section,
 layout,mode,baselineQuality,treasury,committedEnergy
}:Props){
 // Quality samples are computed once by the worker. All signed payouts,
 // loss counts and liquidity risk update immediately on mode selection.
 const risk=section==="risks"?inspectEconomicRisks(
  layout,report.placementRisk,mode,baselineQuality,
  treasury,committedEnergy):null;
 const amount=(quality:number)=>commissionEnergyChange(
  layout,mode,quality,baselineQuality);
 const modeLabel=mode==="current"?"Attuale":mode==="threshold"?
  "Soglia 50%":"Miglioramento";
 const selected=report.scenarios.find(s=>s.id===selectedId)??report.scenarios[0];
 const place=(key:string)=>{
  const cell=cells.get(key);
  return cell?"("+cell.ring+","+cell.idx+")":key;
 };
 return <>
  {section==="strategies"&&<>
  <h3 className="resonance-econ-title">
   Cinque strategie · capacità {report.budget} E</h3>
  <p className="resonance-econ-copy">
   Confronto fra cinque configurazioni simulate a parità di energia
   totale disponibile. L'energia intrinseca dei Polytroni è
   <b> impegnata, non spesa</b>: torna libera a Home e non si consuma
   con Evolve. Gli esiti mostrati seguono il modello <b>{modeLabel}</b>
   selezionato, ma il solver propone ancora le stesse strategie euristiche
   basate sulla qualità, senza ottimizzarle nuovamente per ogni economia.
  </p>
  <div className="resonance-econ-scenarios">
   {report.scenarios.map(s=>
    <button type="button" key={s.id}
     className={"resonance-econ-scenario"+
      (selected.id===s.id&&showPlan?" is-selected":"")}
     aria-pressed={selected.id===s.id&&showPlan}
     onClick={()=>onSelect(s.id)}>
     <span className="resonance-econ-scenario-head">
      <strong>{s.name}</strong>
      <span>{s.pieces} Polytroni · {fmt(s.quality)}%</span>
     </span>
     <span className="resonance-econ-values">
      <span><small>Energia impegnata</small><b>{s.energy} E</b></span>
      <span><small>Esito · {modeLabel}</small>
       <b className={amount(s.quality)<0?
        "resonance-negative":amount(s.quality)>0?"resonance-positive":""}>
        {signedEnergy(amount(s.quality))}</b></span>
      <span><small>Resa teorica</small><b>
       {s.energy?(amount(s.quality)/s.energy).toFixed(2)+" E/E":"—"}
       </b></span>
     </span>
     <span className="resonance-econ-description">{s.description}</span>
    </button>)}
  </div>
  <label className="resonance-econ-show">
   <input type="checkbox" checked={showPlan}
    onChange={e=>onToggle(e.target.checked)}/>
   Mostra sulla plancia lo scenario selezionato
  </label>
  {showPlan&&selected&&<p className="resonance-econ-overlay">
   <b>{selected.name}</b>: gli esagoni tratteggiati indicano
   posizioni simulate, senza consumare energia o aggiungere Polytroni.
  </p>}
  </>}
  {section==="frontier"&&<>
  <h3 className="resonance-econ-title">Frontiera: qualità vs energia impegnata</h3>
  <div className="resonance-econ-frontier">
   {report.bands.map(b=>
    <div key={b.budget} className="resonance-econ-frontier-item">
     <strong>Capacità {b.budget} E · Qualità {fmt(b.score)}%</strong>
     <span>{b.pieces} Polytroni · Energia impegnata {b.energy} E</span>
     <span>Esito {modeLabel}: {signedEnergy(amount(b.score))} · Resa
      {" "}{b.energy?(amount(b.score)/b.energy).toFixed(2)+" E/E":"—"}</span>
    </div>)}
  </div>
  </>}
  {section==="risks"&&risk&&<>
  <h3 className="resonance-econ-title">
   Rischi economici · modello {modeLabel}</h3>
  <p className="resonance-econ-copy">
   Sulla risposta attuale l'esito è <b>{signedEnergy(risk.beforeChange)}</b>.
   Ogni campione confronta una mossa con questa stessa plancia.
   I valori economici cambiano col modello; le variazioni di qualità no.
  </p>
  <div className="resonance-econ-risks">
   <div>
    <strong>{risk.negativeSettlementPlacements}/{risk.sampledPlacements}</strong>
    <span>Piazzamenti dopo i quali presentare la risposta comporterebbe
     una <b>perdita di ENERGY</b> con {modeLabel}</span>
   </div>
   <div>
    <strong>{risk.unaffordableSettlementPlacements}/{risk.sampledPlacements}</strong>
    <span>Piazzamenti dopo i quali la presentazione sarebbe
     <b> bloccata</b>: ENERGY libera insufficiente per coprire la perdita</span>
   </div>
   <div>
    <strong>{risk.negativeMarginalPlacements}/{risk.sampledPlacements}</strong>
    <span>Piazzamenti che <b>riducono l'esito economico</b> rispetto
     alla configurazione attuale</span>
   </div>
   <div>
    <strong>{risk.lowYieldPlacements}/{risk.sampledPlacements}</strong>
    <span>Piazzamenti con Δ esito inferiore a 0,2 E per
     unità di energia impegnata (resa marginale bassa)</span>
   </div>
   <div>
    <strong>{risk.negativeMarginalRelocations}/{risk.sampledRelocations}</strong>
    <span>Spostamenti che <b>riducono l'esito economico</b> nel modello
     selezionato</span>
   </div>
  </div>
  <h3 className="resonance-econ-title">Rischi di qualità · invarianti fra modelli</h3>
  <div className="resonance-econ-risks">
   <div>
    <strong>{risk.negligibleQualityPlacements}/{risk.sampledPlacements}</strong>
    <span>Piazzamenti quasi inutili: Δ qualità inferiore a 0,01 punti</span>
   </div>
   <div>
    <strong>{risk.worseningQualityPlacements}/{risk.sampledPlacements}</strong>
    <span>Piazzamenti che peggiorano la qualità della risposta</span>
   </div>
   <div>
    <strong>{risk.worseningQualityRelocations}/{risk.sampledRelocations}</strong>
    <span>Spostamenti che peggiorano la qualità della risposta</span>
   </div>
  </div>
  {risk.worstPlacement&&<p className="resonance-econ-example">
   <strong>Piazzamento con peggior resa marginale:</strong>
   {" "}manifestazione {risk.worstPlacement.pawn.number}
   {" "}in {place(risk.worstPlacement.pawn.key)}.
   Impegno {risk.worstPlacement.energy} E, non speso;
   {" "}Δ qualità {fmt(risk.worstPlacement.scoreGain)} punti,
   {" "}Δ esito <b>{signedEnergy(risk.worstPlacement.rewardGain)}</b>,
   {" "}esito finale <b>{signedEnergy(risk.worstPlacement.afterChange)}</b>,
   {" "}resa {risk.worstPlacement.yield.toFixed(2)} E/E.
   {!risk.worstPlacement.canPresent&&
    " Presentazione bloccata: mancano "+
    risk.worstPlacement.shortage+" E libere."}
  </p>}
  {risk.worstRelocation&&<p className="resonance-econ-example">
   <strong>Spostamento con peggior Δ esito:</strong>
   {" "}{place(risk.worstRelocation.from)} →
   {" "}{place(risk.worstRelocation.to)}.
   {" "}Δ qualità {fmt(risk.worstRelocation.scoreChange)} punti,
   {" "}Δ esito <b>{signedEnergy(risk.worstRelocation.rewardChange)}</b>,
   {" "}esito finale <b>{signedEnergy(risk.worstRelocation.afterChange)}</b>.
   {!risk.worstRelocation.canPresent&&
    " Presentazione bloccata: mancano "+
    risk.worstRelocation.shortage+" E libere."}
  </p>}
  <p className="resonance-econ-disclaimer">
   Analisi su un campione euristico, non su tutte le mosse possibili.
   Il modello attivo modifica l'esito energetico ma non la qualità:
   per questo alcuni indicatori restano identici.
   La qualità è calcolata prima delle conseguenze economiche.
   Nessun costo per i Polytroni o per l'evoluzione del Mutatron.
  </p>
  </>}
 </>;
}
