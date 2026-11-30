/**
 * Model-aware monetary interpretation of the fixed Difficulty Analyzer
 * sample. Runs synchronously from stored samples when the dropdown changes.
 *
 * The sampling/greedy search, quality and Polytron energy are unchanged.
 * Quality-worsening counts are invariant under a change of economy, whereas
 * monetary losses and insufficient free ENERGY depend on the selected mode.
 */
import type {KaleidoLayout} from "@/polytron/kaleidoscopeGenerator";
import type {PlacementRisk,PoorPlacement,PoorRelocation} from "@/polytron/resonanceDifficulty";
import {
 commissionEnergyChange,planResonanceSettlement,
 type ResonanceEconomyMode
} from "@/polytron/resonanceEconomyModels";

export type EconomicRiskPlacement=PoorPlacement&{
 /** Signed final commission payout if this move is accepted. */
 afterChange:number;
 /** Unlike the delta, this includes a negative absolute settlement. */
 canPresent:boolean;
 shortage:number
};
export type EconomicRiskRelocation=PoorRelocation&{
 afterChange:number;canPresent:boolean;shortage:number
};
export type EconomicRiskSummary={
 mode:ResonanceEconomyMode;
 /** Signed commission payout on the unmodified board. */
 beforeChange:number;
 sampledPlacements:number;
 lowYieldPlacements:number;
 negativeSettlementPlacements:number;
 unaffordableSettlementPlacements:number;
 negativeMarginalPlacements:number;
 negligibleQualityPlacements:number;
 worseningQualityPlacements:number;
 sampledRelocations:number;
 negativeMarginalRelocations:number;
 worseningQualityRelocations:number;
 worstPlacement:EconomicRiskPlacement|null;
 worstRelocation:EconomicRiskRelocation|null
};

export function inspectEconomicRisks(
 layout:KaleidoLayout,risk:PlacementRisk,
 mode:ResonanceEconomyMode,baselineQuality:number,
 treasury:number,committedEnergy:number
):EconomicRiskSummary{
 const beforeChange=commissionEnergyChange(
  layout,mode,risk.currentQuality,baselineQuality);
 let lowYieldPlacements=0,negativeSettlementPlacements=0,
  unaffordableSettlementPlacements=0,negativeMarginalPlacements=0;
 let negligibleQualityPlacements=0,worseningQualityPlacements=0;
 let sampledPlacements=0;
 let worstPlacement:EconomicRiskPlacement|null=null;
 for(const sample of risk.placementSamples){
  // A sample from a different board/budget must not crash rendering.
  // Moves whose new reservation exceeds treasury are *not placeable*,
  // so omit them rather than calling a settlement on an invalid state.
  if(committedEnergy+sample.energy>treasury)continue;
  sampledPlacements++;
  if(Math.abs(sample.scoreGain)<.01)negligibleQualityPlacements++;
  if(sample.scoreGain<-.000001)worseningQualityPlacements++;
  const afterChange=commissionEnergyChange(
   layout,mode,sample.quality,baselineQuality);
  const rewardGain=afterChange-beforeChange;
  const yieldPerEnergy=rewardGain/sample.energy;
  if(yieldPerEnergy<.2)lowYieldPlacements++;
  if(afterChange<0)negativeSettlementPlacements++;
  if(rewardGain<0)negativeMarginalPlacements++;
  // A move commits energy, but never spends it. A negative commission can
  // only be submitted if the remaining free energy covers its full cost.
  const projectedCommitment=committedEnergy+sample.energy;
  const settlement=planResonanceSettlement(
   treasury,projectedCommitment,afterChange);
  if(!settlement.canPresent)unaffordableSettlementPlacements++;
  const candidate:EconomicRiskPlacement={
   pawn:sample.pawn,scoreGain:sample.scoreGain,
   rewardGain,energy:sample.energy,yield:yieldPerEnergy,
   afterChange,canPresent:settlement.canPresent,
   shortage:settlement.shortage
  };
  if(!worstPlacement||candidate.yield<worstPlacement.yield||
   (candidate.yield===worstPlacement.yield&&
    candidate.afterChange<worstPlacement.afterChange))
   worstPlacement=candidate;
 }
 let negativeMarginalRelocations=0;
 let worstRelocation:EconomicRiskRelocation|null=null;
 for(const sample of risk.relocationSamples){
  const afterChange=commissionEnergyChange(
   layout,mode,sample.quality,baselineQuality);
  const rewardChange=afterChange-beforeChange;
  if(rewardChange<0)negativeMarginalRelocations++;
  const settlement=planResonanceSettlement(
   treasury,committedEnergy,afterChange);
  const candidate:EconomicRiskRelocation={
   from:sample.from,to:sample.to,
   scoreChange:sample.scoreChange,rewardChange,
   afterChange,canPresent:settlement.canPresent,
   shortage:settlement.shortage
  };
  if(!worstRelocation||
   candidate.rewardChange<worstRelocation.rewardChange||
   (candidate.rewardChange===worstRelocation.rewardChange&&
    candidate.scoreChange<worstRelocation.scoreChange))
   worstRelocation=candidate;
 }
 return {
  mode,beforeChange,
  sampledPlacements,
  lowYieldPlacements,negativeSettlementPlacements,
  unaffordableSettlementPlacements,negativeMarginalPlacements,
  negligibleQualityPlacements,
  worseningQualityPlacements,
  sampledRelocations:risk.relocationSamples.length,
  negativeMarginalRelocations,
  worseningQualityRelocations:risk.worseningRelocations,
  worstPlacement,worstRelocation
 };
}
