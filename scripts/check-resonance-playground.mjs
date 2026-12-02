import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const root=await mkdtemp(join(process.cwd(),".resonance-test-"));
async function load(path,name){
 const outfile=join(root,name+".mjs");
 await build({entryPoints:[path],outfile,bundle:true,format:"esm",
  platform:"node",packages:"external",tsconfig:"tsconfig.app.json",
  logLevel:"warning"});
 return import(pathToFileURL(outfile).href);
}
try{
 const [k,r,d,names,numbers,dance,calibration,review,reviewStorage,explorer,explorerArchive,economy,economicRisk]=await Promise.all([
  load("src/polytron/kaleidoscopeGenerator.ts","generator"),
  load("src/polytron/resonanceField.ts","resonance"),
  load("src/polytron/resonanceDifficulty.ts","difficulty"),
  load("src/polytron/spectralFutures.ts","names"),
  load("src/polytron/politronicNumber.ts","numbers"),
  load("src/polytron/polytronDance.ts","dance"),
  load("src/polytron/resonanceCalibration.ts","calibration"),
  load("src/polytron/resonanceReviewCases.ts","review"),
  load("src/polytron/resonanceReviewStorage.ts","review-storage"),
  load("src/polytron/resonanceCompositionExplorer.ts","explorer"),
  load("src/polytron/resonanceExplorerArchive.ts","explorer-archive"),
  load("src/polytron/resonanceEconomyModels.ts","commission-economy"),
  load("src/polytron/resonanceEconomicRisk.ts","economic-risk")
 ]);
 // Calibration presets are ordinary generator recipes; baseline counts
 // and placement availability must not drift when the game evolves.
 const presetExpectations=[
  ["A",2,"metatron","D6",7,12,18],
  ["B",2,"metatron","D6",0,18,18],
  ["C",3,"crystal","D6",5,18,36],
  ["D",3,"crystal","D6",1,36,36],
  ["E",5,"rosette","D6",55,36,90],
  ["F",5,"rosette","D6",17,90,90],
  ["G",3,"crystal","C6",5,24,36],
  ["H",3,"crystal","C3",5,24,36],
  ["I",3,"crystal","C2",5,26,36]
 ];
 assert.deepEqual(calibration.RESONANCE_CALIBRATION_PRESETS.map(p=>p.id),
  ["A","B","C","D","E","F","G","H","I"]);
 for(const [id,radius,family,symmetry,seed,hints,slots] of presetExpectations){
  const preset=calibration.RESONANCE_CALIBRATION_PRESETS.find(p=>p.id===id);
  assert(preset);
  assert.deepEqual(preset.params,{family,symmetry,radius,seed});
  assert.equal(preset.expectedHints,hints);
  const target=k.generateKaleidoscope({...preset.params,generation:0});
  assert.equal(target.tiles.length,hints,"Preset "+id+" generator baseline changed");
  assert.equal(target.cells.length,slots+1);
  assert.equal(new Set(target.tiles.map(t=>t.key)).size,hints);
  assert.deepEqual(
   k.generateKaleidoscope({...preset.params,generation:0}),
   target,"Original artistic generator should still be deterministic");
  assert.equal(calibration.calibrationPresetFor(target.params).id,id);
  const diagnostic=calibration.inspectResonanceDensity(target,[]);
  assert.equal(diagnostic.playableCells,slots);
  assert.equal(diagnostic.hintCells,hints);
  assert.equal(diagnostic.withoutHintCells,slots-hints);
  assert.equal(diagnostic.freePlacementCells,slots,
   "An indizio must never block placement");
  assert.equal(diagnostic.playerOccupiedCells,0);
  assert.equal(diagnostic.playersOnHints,0);
  assert.equal(diagnostic.rings.length,radius);
  assert.equal(diagnostic.rings.reduce((n,x)=>n+x.slots,0),slots);
  assert.equal(diagnostic.rings.reduce((n,x)=>n+x.hints,0),hints);
  assert(Math.abs(diagnostic.hintPercent-100*hints/slots)<1e-8);
  assert.equal(diagnostic.occupiedOrbits,
   new Set(target.tiles.map(t=>t.orbit)).size);
  const playerKey=target.tiles[0].key;
  const withPlayer=calibration.inspectResonanceDensity(target,[playerKey]);
  assert.equal(withPlayer.freePlacementCells,slots-1);
  assert.equal(withPlayer.playersOnHints,1,
   "A player can occupy a cell that also has a hint");
  assert.equal(withPlayer.hintCells,hints,
   "Player moves must not change hint density");
  const evolved=k.generateKaleidoscope({...target.params,generation:1},target);
  assert.equal(calibration.calibrationPresetFor(evolved.params).id,id,
   "The benchmark's recipe identity must survive ordinary Evolve");
  assert.equal(evolved.params.generation,1);
  const responses=review.buildResonanceReviewAnswers(target);
  assert.deepEqual(responses.map(a=>a.id),["1","2","3","4"]);
  assert.equal(new Set(responses.map(a=>a.pawns.map(p=>p.key).join("|"))).size,3,
   "Responses 1 and 4 deliberately share placement geometry");
  const baselineEnergy=responses[0].pawns.reduce(
   (total,p)=>total+r.resonanceEnergy(p.number),0);
  for(const sample of responses){
   assert.equal(sample.pawns.length,3,"Human review uses three pieces");
   assert.equal(new Set(sample.pawns.map(p=>p.key)).size,3);
   assert.equal(sample.pawns.reduce(
    (total,p)=>total+r.resonanceEnergy(p.number),0),baselineEnergy,
    "Comparison must use the same energy for every response");
   assert(sample.pawns.every(p=>target.cells.some(c=>c.key===p.key&&c.ring>0)));
   assert(Number.isFinite(r.evaluateResonance(target,sample.pawns).quality));
   assert.equal(review.reviewCaseId(id,sample.id),id+"-"+sample.id);
  }
  assert.deepEqual(responses[0].pawns.map(p=>p.key),
   responses[3].pawns.map(p=>p.key));
  assert(responses[3].pawns.some(p=>
   p.paletteRow!==responses[0].pawns[0].paletteRow),
   "Answer 4 isolates palette from placement");
 }
 const reviewArchive=reviewStorage.makeResonanceReviewArchive({
  "A-1":{beauty:0,fit:10,note:"prova",savedAt:"2026-11-27T18:00:00.000Z"},
  "I-4":{beauty:7,fit:null,note:"non so",savedAt:"2026-11-27T18:00:00.000Z"}
 });
 assert.deepEqual(reviewStorage.parseResonanceReviewArchive(
  JSON.parse(JSON.stringify(reviewArchive))),reviewArchive);
 assert.throws(()=>reviewStorage.parseResonanceReviewArchive({
  ...reviewArchive,version:2
 }),/versione 1/);
 assert.throws(()=>reviewStorage.parseResonanceReviewArchive({
  ...reviewArchive,ratings:{"A-1":{...reviewArchive.ratings["A-1"],beauty:12}}
 }),/Gradevolezza/);
 assert.throws(()=>reviewStorage.parseResonanceReviewArchive({
  ...reviewArchive,ratings:{"J-2":reviewArchive.ratings["A-1"]}
 }),/sconosciuto/);

 // Independent composition sampler: varied, physically plausible, but never
 // filtered by the current quality formula. Pairwise data is stored in v2.
 for(const preset of calibration.RESONANCE_CALIBRATION_PRESETS){
  const q=k.generateKaleidoscope({...preset.params,generation:0});
  for(const size of [5,9,12,15]){
   for(const seed of [1,17,54]){
    const [a,b]=explorer.generateExplorerPair(q,size,seed);
    assert(explorer.validateExplorerComposition(q,a.pawns));
    assert(explorer.validateExplorerComposition(q,b.pawns));
    assert.equal(a.pawns.length,size);
    assert.equal(b.pawns.length,size);
    const energy=pawns=>pawns.reduce(
     (sum,p)=>sum+r.resonanceEnergy(p.number),0);
    assert.equal(energy(a.pawns),energy(b.pawns),
     "Controlled geometry pair must use an identical inventory");
    assert.deepEqual(explorer.generateExplorerPair(q,size,seed),[a,b],
     "Composition generation must be reproducible");
    assert(a.pawns.some((p,i)=>p.key!==b.pawns[i].key),
     "Initial pair should not repeat the same geometric pattern");
    assert(Number.isFinite(r.scoreResonance(q,a.pawns).quality));
    const geometry=explorer.varyExplorerComposition(
     q,a,seed+200,"geometria");
    const palette=explorer.varyExplorerComposition(
     q,a,seed+300,"palette");
    const free=explorer.varyExplorerComposition(
     q,a,seed+400,"libera");
    for(const v of [geometry,palette,free])
     assert(explorer.validateExplorerComposition(q,v.pawns));
    assert.deepEqual(
     palette.pawns.map(p=>p.key),a.pawns.map(p=>p.key),
     "Palette comparisons isolate color, not position");
    assert.deepEqual(
     geometry.pawns.map(p=>[p.number,p.paletteRow,p.paletteCol]),
     a.pawns.map(p=>[p.number,p.paletteRow,p.paletteCol]),
     "Geometry variations retain all manifestations and colors");
    assert.equal(energy(palette.pawns),energy(a.pawns));
    assert.equal(energy(geometry.pawns),energy(a.pawns));
    assert(geometry.pawns.some((p,i)=>p.key!==a.pawns[i].key));
    assert(palette.pawns.some((p,i)=>p.paletteRow!==a.pawns[i].paletteRow||
     p.paletteCol!==a.pawns[i].paletteCol));
   }
  }
 }
 const largeQuestion=k.generateKaleidoscope({
  radius:4,family:"crystal",symmetry:"C3",seed:17,generation:0
 });
 const [bigA,bigB]=explorer.generateExplorerPair(largeQuestion,12,41);
 assert(explorer.inspectExplorerComposition(bigA.pawns).palettes>=3,
  "Initial explorer compositions should offer several color palettes");
 assert(explorer.inspectExplorerComposition(bigA.pawns).groups>=2,
  "Initial explorer compositions should offer several Polytronic groups");
 const archive=explorerArchive.archiveExplorerData([
  {id:"cmp-1",createdAt:"2026-11-27T18:00:00Z",
   question:largeQuestion.params,a:bigA,b:bigB,
   verdict:{beauty:"A",fit:"nessuna",note:"esempio"}
  }
 ],[
  {id:"fav-1",createdAt:"2026-11-27T18:00:00Z",
   label:"Risposta interessante",question:largeQuestion.params,
   composition:bigA}
 ]);
 assert.equal(archive.version,2);
 assert.deepEqual(explorerArchive.parseExplorerArchive(
  JSON.parse(JSON.stringify(archive))),archive);
 assert.notEqual(explorerArchive.EXPLORER_STORAGE_KEY,
  reviewStorage.RESONANCE_REVIEW_STORAGE_KEY,
  "New pairwise research must not overwrite v1 human ratings");
 assert.throws(()=>explorerArchive.parseExplorerArchive({
  ...archive,version:1
 }),/Explorer v2/);
 assert.throws(()=>explorerArchive.parseExplorerArchive({
  ...archive,comparisons:[{
   ...archive.comparisons[0],verdict:{
    ...archive.comparisons[0].verdict,beauty:"invalid"
   }
  }]
 }),/Preferenza non valida/);
 assert.throws(()=>explorerArchive.parseExplorerArchive({
  ...archive,favorites:[{
   ...archive.favorites[0],composition:{
    ...archive.favorites[0].composition,pawns:[
     {...archive.favorites[0].composition.pawns[0],key:"99,99"}
    ]
   }
  }]
 }),/Polytroni fuori/);
 const samplerSource=await readFile(
  "src/polytron/resonanceCompositionExplorer.ts","utf8");
 assert(!samplerSource.includes("scoreResonance(")&&
  !samplerSource.includes("evaluateResonance("),
  "Sample selection must remain independent of current scoring");


 // Three model economics: old reward is preserved, new ones are signed.
 // Energy committed to existing Polytrons is never spent or confiscated.
 assert.deepEqual(economy.RESONANCE_ECONOMY_MODE_IDS,
  ["current","threshold","improvement"]);
 assert.equal(economy.ECONOMY_THRESHOLD_QUALITY,50);
 for(const preset of calibration.RESONANCE_CALIBRATION_PRESETS){
  const q=k.generateKaleidoscope({...preset.params,generation:0});
  const max=r.resonanceReward(q,100);
  for(const quality of [0,5,21.5,50,69.7,100]){
   assert.equal(
    economy.commissionEnergyChange(q,"current",quality,15),
    r.resonanceReward(q,quality),
    "Original commission reward must remain completely unchanged");
   assert.equal(
    economy.commissionEnergyChange(q,"improvement",quality,quality),
    0,"No action must never yield a passive improvement payout");
  }
  assert.equal(economy.commissionEnergyChange(q,"threshold",50,90),0);
  assert(economy.commissionEnergyChange(q,"threshold",0,30)<0,
   "A bad commission must be able to lose ENERGY");
  assert(economy.commissionEnergyChange(q,"threshold",100,30)>0);
  assert.equal(economy.commissionEnergyChange(q,"improvement",50,50),0);
  assert(economy.commissionEnergyChange(q,"improvement",35,50)<0);
  assert(economy.commissionEnergyChange(q,"improvement",65,50)>0);
  // Opposite quality deltas have equal and opposite integer settlements.
  const plus=economy.commissionEnergyChange(q,"improvement",63,43);
  const minus=economy.commissionEnergyChange(q,"improvement",43,63);
  assert.equal(plus,-minus);
  assert(Math.abs(plus)<=max);
 }
 let settled=economy.planResonanceSettlement(48,46,-5);
 assert.equal(settled.free,2);
 assert.equal(settled.canPresent,false);
 assert.equal(settled.shortage,3);
 assert.equal(settled.afterTreasury,null);
 settled=economy.planResonanceSettlement(48,39,-5);
 assert.equal(settled.canPresent,true);
 assert.equal(settled.afterTreasury,43);
 assert.equal(settled.afterFree,4);
 assert.equal(settled.afterTreasury-settled.committed,settled.afterFree);
 settled=economy.planResonanceSettlement(48,48,0);
 assert.equal(settled.canPresent,true);
 assert.equal(settled.afterFree,0);
 settled=economy.planResonanceSettlement(48,48,10);
 assert.equal(settled.afterTreasury,58);
 assert.equal(settled.afterFree,10);
 assert.throws(()=>economy.planResonanceSettlement(20,21,0),
  /Invalid Resonance/);
 assert.throws(()=>economy.planResonanceSettlement(20,10,-1.5),
  /Invalid Resonance/);
 assert.throws(()=>economy.commissionEnergyChange(
  k.generateKaleidoscope({
   radius:2,family:"metatron",symmetry:"D6",seed:7,generation:0
  }),"bogus",60,20
 ),/Unknown Resonance economy mode/);
 // After the new request and Dance, use that actual arrangement as baseline.
 const q0=k.generateKaleidoscope({
  radius:3,family:"crystal",symmetry:"C3",seed:8,generation:0
 });
 const occupiedForDance=q0.tiles.slice(0,3).map(tile=>({
  key:tile.key,number:tile.number,
  paletteRow:tile.paletteRow,paletteCol:tile.paletteCol
 }));
 const q1=k.generateKaleidoscope({...q0.params,generation:1},q0);
 const moved=dance.polytronDance(q1,occupiedForDance,{reach:2});
 const received=r.scoreResonance(q1,moved.pawns,{reach:2}).quality;
 assert.equal(economy.commissionEnergyChange(
  q1,"improvement",received,received),0,
  "Post-Dance starting board must earn nothing without player changes");
 // A reach change cannot by itself create a reward if the baseline is
 // recalculated from frozen actual starting pawns at the same reach.
 for(const reach of [1,2,3]){
  const starting=r.scoreResonance(q1,moved.pawns,{reach}).quality;
  assert.equal(economy.commissionEnergyChange(
   q1,"improvement",starting,starting),0);
 }

 const layout=k.generateKaleidoscope({
  radius:2,family:"metatron",symmetry:"C2",seed:137,generation:0
 });
 const zero=r.evaluateResonance(layout,[]);
 assert.equal(zero.quality,0);
 assert.equal(zero.local,0);
 assert.equal(zero.structural,0);
 assert.equal(zero.graphResults.length,0,
  "Structural graph has actual Polytron links, not target lines");
 assert.equal(zero.hintResults.length,layout.tiles.length);
 const hint=layout.tiles[0];
 const same={key:hint.key,number:hint.number,
  paletteRow:hint.paletteRow,paletteCol:hint.paletteCol};
 const counterpart=k.kaleidoTransform(hint,3);
 const pair={...same,key:counterpart.q+","+counterpart.r};
 const one=r.evaluateResonance(layout,[same]);
 const two=r.evaluateResonance(layout,[same,pair]);
 assert(one.quality>0&&one.quality<100);
 assert(two.symmetry>one.symmetry);
 assert(two.quality>one.quality);
 assert.equal(r.resonancePaletteAffinity(10,10,10,10),1);
 assert.equal(r.resonanceGroupAffinity(2,3),.07);
 assert.equal(r.resonanceGroupAffinity(4,5),.07);
 assert.equal(r.resonanceGroupAffinity(2,7),1);
 assert.equal(r.resonanceFalloff(2,{reach:1}),0);
 assert(r.resonanceFalloff(2,{reach:2})>0);
 const recolored=[same,pair].map(p=>({...p,number:1,
  paletteRow:0,paletteCol:0}));
 const altered=r.evaluateResonance(layout,recolored);
 assert.equal(altered.graph,two.graph);
 assert.equal(altered.symmetry,two.symmetry);
 assert.notEqual(altered.local,two.local,
  "Geometry must no longer double-count saturation/Chromatica");
 const other=layout.cells.find(c=>c.ring>0&&
  c.key!==same.key&&c.key!==pair.key);
 assert(other);
 assert(r.evaluateResonance(layout,
  [...recolored,{...recolored[0],key:other.key}]).symmetry<
  altered.symmetry,"Asymmetric extra pawn disrupts structural harmony");
 assert.throws(()=>r.evaluateResonance(layout,[same,same]),/one Polytron per cell/);
 assert.throws(()=>r.evaluateResonance(layout,[{...same,key:"invalid"}]),
  /outside/);
 assert.deepEqual(two,r.evaluateResonance(layout,[same,pair]));
 assert.equal(two.totalEnergy,
  r.resonanceEnergy(same.number)+r.resonanceEnergy(pair.number));
 assert(r.resonanceEnergy(1)>0);
 assert.equal(r.resonanceReward(layout,0),0);
 assert(r.resonanceReward(layout,100)>r.resonanceReward(layout,50));
 const economics=r.resonanceEconomics(layout,[same,pair]);
 assert.deepEqual(Object.keys(economics).sort(),
  ["efficiency","energy","pieces","quality","reward"].sort(),
  "No spent/upkeep/net fields may masquerade as an economic loss");
 assert.equal(economics.energy,two.totalEnergy);
 assert.equal(economics.reward,r.resonanceReward(layout,two.quality));
 assert.equal(economics.efficiency,economics.reward/economics.energy);
 assert.equal(r.resonanceEconomics(layout,[]).reward,0);
 assert.equal(r.resonanceEconomics(layout,[]).energy,0);
 assert.equal(r.resonanceEconomics(layout,[]).efficiency,null);

 const dancers=[
  {...same,seal:1,name:"A"},
  {...pair,seal:2,name:"B"}
 ];
 const evolved=k.generateKaleidoscope({...layout.params,generation:1},layout);
 const danced=dance.polytronDance(evolved,dancers,{reach:2});
 const dancedAgain=dance.polytronDance(evolved,dancers,{reach:2});
 assert.deepEqual(danced,dancedAgain,"Dance must be deterministic");
 assert.equal(danced.pawns.length,dancers.length);
 assert.equal(new Set(danced.pawns.map(p=>p.key)).size,dancers.length);
 assert.deepEqual(danced.pawns.map(p=>[p.seal,p.name,p.number,p.paletteRow,p.paletteCol]).sort(),
  dancers.map(p=>[p.seal,p.name,p.number,p.paletteRow,p.paletteCol]).sort(),
  "Dance must not mutate identity, group, period or palette");
 assert.equal(r.scoreResonance(evolved,danced.pawns).totalEnergy,
  r.scoreResonance(evolved,dancers).totalEnergy);
 assert(danced.moved>=1,"Dance must visibly move at least one of two Polytrons");
 assert.deepEqual(danced.pawns.map(p=>p.seal),dancers.map(p=>p.seal));
 assert(["target","relaxed","fallback"].includes(danced.status));
 if(danced.status==="target"){
  assert(danced.afterReward-danced.beforeReward<=0);
  assert(danced.afterReward-danced.beforeReward>=-1);
  assert(danced.afterSymmetry>=danced.beforeSymmetry,
   "A safe Dance should preserve or increase symmetry");
 }
 const single=dance.polytronDance(evolved,[dancers[0]],{reach:2});
 assert.equal(single.moved,1,"A lone Polytron must also move on Evolve");
 assert.notEqual(single.pawns[0].key,dancers[0].key);
 assert.equal(single.pawns[0].number,dancers[0].number);
 assert.equal(single.pawns[0].seal,dancers[0].seal);
 assert.equal(single.pawns[0].paletteRow,dancers[0].paletteRow);
 for(const symmetry of ["D6","C6","C3","C2"]){
  const scenario=k.generateKaleidoscope({
   radius:2,family:"metatron",symmetry,seed:0,generation:1
  });
  const a=scenario.cells.find(c=>c.ring===1);
  const b=scenario.cells.find(c=>c.ring===2);
  assert(a&&b);
  const sample=[
   {...dancers[0],key:a.key},
   {...dancers[1],key:b.key}
  ];
  const result=dance.polytronDance(scenario,sample,{reach:2});
  assert(result.moved>0,"Dance must move an ordinary two-Pawn board for "+symmetry);
  assert.equal(new Set(result.pawns.map(p=>p.key)).size,2);
  assert.equal(r.scoreResonance(scenario,result.pawns).totalEnergy,
   r.scoreResonance(scenario,sample).totalEnergy);
  if(result.status==="target")
   assert(result.afterReward-result.beforeReward>=-1&&
    result.afterReward-result.beforeReward<=0);
 }
 assert.equal(dance.polytronDance(evolved,[],{reach:2}).moved,0);
 const report=d.analyzeResonanceDifficulty(layout,22,{reach:2});
 assert.equal(report.method,"bounded-greedy-estimate");
 assert.equal(report.bands.length,4);
 assert(report.baselineSolution.length>0);
 assert.equal(report.energy,report.baselineSolution.reduce(
  (total,p)=>total+r.resonanceEnergy(p.number),0));
 assert.deepEqual(report.scenarios.map(x=>x.id),
  ["quality","efficient","literal","unplanned","incompatible"]);
 for(const scenario of report.scenarios){
  assert(scenario.energy<=scenario.budget,"Capacity is a hard boundary");
  assert.equal(scenario.energy,scenario.placements.reduce(
   (total,p)=>total+r.resonanceEnergy(p.number),0));
  const exact=r.evaluateResonance(layout,scenario.placements,{reach:2});
  assert(Math.abs(scenario.quality-exact.quality)<1e-9);
  assert.equal(scenario.reward,r.resonanceReward(layout,scenario.quality));
  assert.equal(scenario.efficiency,
   scenario.energy?scenario.reward/scenario.energy:null);
  assert(!("spent" in scenario)&&!("upkeep" in scenario)&&
   !("net" in scenario),"Costs are not part of the current game");
 }
 for(let i=0;i<report.bands.length;i++){
  const band=report.bands[i];
  assert(band.energy<=band.budget);
  assert(band.score>=0&&band.score<=100);
  assert.equal(band.reward,r.resonanceReward(layout,band.score));
  assert.equal(band.efficiency,
   band.energy?band.reward/band.energy:null);
  if(i)assert(band.score>=report.bands[i-1].score,
   "Increasing capacity must not lower the best feasible frontier");
 }
 const risk=report.placementRisk;
 assert(risk.placementsSampled>0);
 assert(risk.lowYieldPlacements>=0&&
  risk.lowYieldPlacements<=risk.placementsSampled);
 assert(risk.worseningPlacements>=0&&
  risk.worseningPlacements<=risk.placementsSampled);
 assert.equal(risk.relocationsSampled,0,"Empty board has no relocation");

 assert.equal(risk.placementSamples.length,risk.placementsSampled);
 assert.equal(risk.relocationSamples.length,risk.relocationsSampled);
 assert.equal(risk.currentQuality,0,
  "Initial risk samples record the same zero quality as the board");
 for(const sample of risk.placementSamples){
  assert(Number.isFinite(sample.quality));
  assert.equal(sample.quality,
   r.scoreResonance(layout,[sample.pawn],{reach:2}).quality);
 }
 const riskCurrent=economicRisk.inspectEconomicRisks(
  layout,risk,"current",35,22,0);
 assert.equal(riskCurrent.negativeSettlementPlacements,0,
  "Historical no-penalty model must never cause negative payout");
 assert.equal(riskCurrent.lowYieldPlacements,risk.lowYieldPlacements,
  "Current economy reproduces the original low-yield risk statistics");
 const riskThreshold=economicRisk.inspectEconomicRisks(
  layout,risk,"threshold",35,22,0);
 const riskImprovement=economicRisk.inspectEconomicRisks(
  layout,risk,"improvement",35,22,0);
 assert.equal(riskThreshold.sampledPlacements,riskCurrent.sampledPlacements);
 assert.equal(riskImprovement.sampledPlacements,riskCurrent.sampledPlacements);
 assert.equal(riskThreshold.worseningQualityPlacements,
  riskCurrent.worseningQualityPlacements,
  "Changing settlement rules never changes the geometric response");
 const fakeRisk={
  currentQuality:40,
  placementSamples:[
   {pawn:{key:layout.cells.find(c=>c.ring===1).key,
    number:1,paletteRow:0,paletteCol:0},
    energy:5,quality:45,scoreGain:5},
   {pawn:{key:layout.cells.find(c=>c.ring===2).key,
    number:1,paletteRow:0,paletteCol:0},
    energy:5,quality:60,scoreGain:20},
   {pawn:{key:layout.cells.find(c=>c.ring===2&&c.idx>0).key,
    number:1,paletteRow:0,paletteCol:0},
    energy:5,quality:35,scoreGain:-5}
  ],
  relocationSamples:[
   {from:"0,1",to:"1,0",quality:35,scoreChange:-5}
  ],
  placementsSampled:3,lowYieldPlacements:0,negligiblePlacements:0,
  worseningPlacements:1,worstPlacement:null,
  relocationsSampled:1,worseningRelocations:1,worstRelocation:null
 };
 const flat=economicRisk.inspectEconomicRisks(layout,fakeRisk,"current",50,15,10);
 const gated=economicRisk.inspectEconomicRisks(layout,fakeRisk,"threshold",50,15,10);
 const relative=economicRisk.inspectEconomicRisks(
  layout,fakeRisk,"improvement",50,15,10);
 assert.equal(flat.negativeSettlementPlacements,0);
 assert(gated.negativeSettlementPlacements>0,
  "Threshold economy must show penalties for identical response samples");
 assert(relative.negativeSettlementPlacements>0,
  "Improvement economy must show penalties relative to post-Dance baseline");
 assert(gated.unaffordableSettlementPlacements>0,
  "Samples whose commitments consume free ENERGY cannot pay their penalty");
 assert.equal(gated.worseningQualityPlacements,
  relative.worseningQualityPlacements);
 assert.equal(flat.worseningQualityPlacements,
  relative.worseningQualityPlacements);
 assert.equal(gated.worseningQualityRelocations,
  relative.worseningQualityRelocations);
 assert.equal(gated.sampledRelocations,1);
 assert.equal(gated.worstRelocation.scoreChange,-5);
 assert.equal(relative.worstRelocation.rewardChange,
  economy.commissionEnergyChange(layout,"improvement",35,50)-
  economy.commissionEnergyChange(layout,"improvement",40,50));
 // Regression from production: immediately after "Conferma piazzamento",
 // the React render may still hold the previous worker's difficulty report
 // (samples sized for the old board). Reusing them with the new reserved
 // ENERGY previously threw "Invalid Resonance treasury, commitment or change"
 // and destroyed the entire Playground.
 const stale=economicRisk.inspectEconomicRisks(
  layout,fakeRisk,"threshold",50,15,12);
 assert.equal(stale.sampledPlacements,0,
  "No previous-board candidate is affordable after the new placement");
 assert.equal(stale.worstPlacement,null);
 assert.equal(stale.negativeSettlementPlacements,0);
 assert.equal(stale.sampledRelocations,1);
 // Mixed fresh/stale samples: only valid additional reservations count.
 const mixed=economicRisk.inspectEconomicRisks(
  layout,{...fakeRisk,
   placementSamples:[
    {...fakeRisk.placementSamples[0],energy:2},
    {...fakeRisk.placementSamples[1],energy:6},
    {...fakeRisk.placementSamples[2],energy:4}
   ]
  },"improvement",50,15,12);
 assert.equal(mixed.sampledPlacements,1);
 assert.equal(mixed.worstPlacement?.energy,2);
 assert.equal(mixed.worseningQualityPlacements,0);


 const withPawns=d.analyzeResonanceDifficulty(layout,22,{reach:2},[same,pair]);
 assert(withPawns.placementRisk.relocationsSampled>0);
 if(withPawns.nextMove){
  assert.equal(withPawns.nextMoveEnergy,
   r.resonanceEnergy(withPawns.nextMove.number));
  assert.equal(withPawns.nextMoveYield,
   withPawns.nextMoveRewardGain/withPawns.nextMoveEnergy);
 }
 assert(names.sealName(1)!=="—"&&names.sealName(2)!=="—");
 assert.notEqual(names.sealName(1),names.sealName(2));
 assert.equal(numbers.dnaFromPolitronNumber(2),"C");

 const ui=await readFile("src/experiments/ResonancePlayground.tsx","utf8");
 const entry=await readFile("src/experiments/KaleidoscopeLab.tsx","utf8");
 const css=await readFile("src/experiments/ResonancePlayground.css","utf8");
 const analyzer=await readFile("src/experiments/ResonanceEconomicsPanel.tsx","utf8");
 const renderer=await readFile("src/experiments/PolytronPeriodicLab.tsx","utf8");
 const explorationUi=await readFile("src/experiments/ResonanceCompositionExplorer.tsx","utf8");
 const explorationCss=await readFile("src/experiments/ResonanceCompositionExplorer.css","utf8");
 assert(entry.includes('onClick={()=>setMode("explorer")}')&&
  entry.includes('mode==="explorer"&&<ResonanceCompositionExplorer')&&
  entry.includes('mode==="review"&&<ResonanceReviewLab/>'),
  "Keep the old votes accessible while introducing the explorer tab");
 assert(entry.includes('rotate={mode==="explorer"&&rotateExplorer}')&&
  entry.includes('rotatePolytrons={rotateExplorer}')&&
  entry.includes('onRotatePolytronsChange={setRotateExplorer}')&&
  entry.includes('prefers-reduced-motion'),
  "Only the explorer should animate solid Polytrons and respect reduced motion");
 assert(explorationUi.includes('checked={rotatePolytrons}')&&
  explorationUi.includes('onRotatePolytronsChange(e.target.checked)')&&
  explorationUi.includes("tile-indizio fermi e invariati")&&
  explorationCss.includes(".explorer-rotation-toggle"),
  "The user must be able to pause the rotation without changing target palettes");
 assert(renderer.includes('group.rotation.y=rotateRef.current?time*.00034:.42;')&&
  renderer.includes('if(kind==="solid")')&&
  renderer.includes('if(kind==="flat-z")'),
  "Shared 3D renderer must rotate solids while leaving flat-Z hints fixed");
 assert(explorationUi.includes("Nuova origine +1")&&
  explorationUi.includes("Genera nuova coppia")&&
  explorationUi.includes("Varia B partendo da A")&&
  explorationUi.includes("editCell(")&&
  explorationUi.includes("Salva risposta ")&&
  explorationUi.includes("Salva confronto e mostra analisi")&&
  explorationUi.includes('value={beauty}')&&
  explorationUi.includes('value={fit}')&&
  explorationUi.includes("Esporta JSON")&&
  explorationUi.includes("Importa JSON")&&
  explorationUi.includes("localStorage.setItem")&&
  explorationUi.includes("scoreResonance(layout,pair[0].pawns)")&&
  explorationUi.includes("revealed?["),
  "Rich exploratory comparisons, blind ratings and local archives are required");
 assert(explorationCss.includes(".explorer-boards")&&
  explorationCss.includes(".explorer-editor-fields")&&
  explorationUi.includes('data-view-kind="flat-z"')&&
  explorationUi.includes('data-view-kind="solid"'),
  "Explorer must show native Polytron views, not decorative substitutes");

 const reviewUi=await readFile("src/experiments/ResonanceReviewLab.tsx","utf8");
 const reviewCss=await readFile("src/experiments/ResonanceReviewLab.css","utf8");
 assert(entry.includes('onClick={()=>setMode("review")}')&&
  entry.includes('mode==="review"&&<ResonanceReviewLab/>')&&
  entry.includes('requested==="resonance"||requested==="review"'),
  "Review must be a third tab, without removing generator or Playground");
 assert(reviewUi.includes("localStorage")&&
  reviewUi.includes("writeLocalRatings")&&
  reviewUi.includes("Esporta JSON")&&reviewUi.includes("Importa JSON")&&
  reviewUi.includes("parseResonanceReviewArchive")&&
  reviewUi.includes("Non riesco ancora a giudicare")&&
  reviewUi.includes("Gradevolezza")&&reviewUi.includes("Appropriatezza")&&
  reviewUi.includes("Il punteggio calcolato dall'algoritmo è nascosto")&&
  reviewUi.includes("disabled={!saved||dirty}"),
  "Private two-axis blind human review requires saving, export and import");
 assert(reviewCss.includes(".review-boards")&&
  reviewCss.includes(".review-rating-buttons")&&
  reviewUi.includes('data-view-kind="flat-z"')&&
  reviewUi.includes('data-view-kind="solid"'),
  "Use authentic original 3D and flat tile views for request/response");

 assert(ui.includes('data-kaleido-palette-rule="number-palette-v2"'),
  "Resonance incremental mode must show the exact Polytronic palette class rule");
 assert(entry.includes("<ResonancePlayground key={calibrationSession} layout={scene.layout}")&&
  entry.includes("setScene({layout:generateKaleidoscope(params),origin:params,")&&
  entry.includes("history:[],undo:[]")&&
  entry.includes("setCalibrationSession(old=>old+1)"),
  "Preset loading must use the existing generator and remount a clean Playground");
 assert(ui.includes("Laboratorio preset")&&
  ui.includes("RESONANCE_CALIBRATION_PRESETS.map")&&
  ui.includes("onLoadPreset(selectedCalibration)")&&
  ui.includes("inspectResonanceDensity(")&&
  ui.includes("density.withoutHintCells")&&
  ui.includes("density.freePlacementCells")&&
  ui.includes("density.occupiedOrbits")&&
  ui.includes('className="kaleido-control-block resonance-calibration resonance-density-panel"')&&
  ui.indexOf("resonance-density-panel")>ui.indexOf("onLoadPreset(selectedCalibration)"),
  "Calibration selector and diagnostics must be separate compact panels");
 assert(css.includes("resonance-calibration-metrics")&&
  css.includes("resonance-calibration-rings"),
  "Density diagnostics should use compact responsive sidebar styles");
 assert(ui.includes("new Worker(")&&ui.includes("resonanceDifficulty.worker.ts"));
 assert(ui.includes('id="resonance-economy-mode"')&&
  ui.includes("RESONANCE_ECONOMY_MODE_IDS.map")&&
  ui.includes("changeEconomyMode(")&&
  ui.includes("setTreasury(initialBudget)")&&
  ui.includes("setCompletedRequests(0);setLedger([])")&&
  ui.includes('setBaseline({key:requestKey,pawns:result.pawns.map(p=>({...p}))})')&&
  ui.includes("scoreResonance(layout,baseline.pawns,settings)")&&
  ui.includes("planResonanceSettlement(")&&
  ui.includes("!settlement.canPresent")&&
  ui.includes("setTreasury(old=>old+change)")&&
  ui.includes("signedEnergy(currentReward)")&&
  ui.includes("Storico delle commissioni"),
  "Models must have signed actual settlements, post-Dance baseline and history");
 assert(!ui.includes("if(reward)setTreasury(old=>old+reward)"),
  "Do not retain legacy-only positive payout logic");
 assert(analyzer.includes("commissionEnergyChange(")&&
  analyzer.includes("mode:ResonanceEconomyMode")&&
  analyzer.includes("solver propone ancora le stesse strategie")&&
  css.includes(".resonance-economy-comparison")&&
  analyzer.includes("inspectEconomicRisks(")&&
  analyzer.includes("negativeSettlementPlacements")&&
  analyzer.includes("unaffordableSettlementPlacements")&&
  analyzer.includes("worseningQualityPlacements")&&
  analyzer.includes("signedEnergy(risk.worstPlacement.afterChange)")&&
  analyzer.includes("signedEnergy(risk.worstRelocation.rewardChange)"),
  "Analyzer must explain active-model monetary loss while separating unchanged quality");
 const modeSwitch=ui.slice(ui.indexOf("const changeEconomyMode="),
  ui.indexOf("const selectHint="));
 assert(modeSwitch.includes("setEconomyMode(mode)")&&
  !modeSwitch.includes("setTreasury")&&
  !modeSwitch.includes("setPawns")&&
  !modeSwitch.includes("setHome")&&
  !modeSwitch.includes("setBaseline")&&
  !modeSwitch.includes("setLedger")&&
  !modeSwitch.includes("onEvolve"),
  "Switching settlement modes must preserve the identical response, baseline, ledger and ENERGY");
 assert(ui.includes("difficultySnapshot?.signature===analysisSignature")&&
  ui.includes("requestKey,budget:plannerBudget,settings,pawns")&&
  ui.includes("setDifficultySnapshot({signature:analysisSignature,report:e.data.result})")&&
  ui.includes("setDifficultySnapshot(null)"),
  "The analyzer must not render stale worker samples after confirming a Polytron");
 assert(ui.includes("stessa domanda, risposta, ENERGY e storico")&&
  ui.includes("nextMoveEconomicGain")&&
  ui.includes("commissionEnergyChange(layout,economyMode,")&&
  ui.includes("treasury={treasury} committedEnergy={occupiedEnergy}"),
  "Current economy must update the next-move forecast and risk card immediately");
 assert(ui.includes("Risonanza locale")&&ui.includes("Armonia strutturale")&&
  ui.includes("Portata di risonanza")&&ui.includes("visual.graphResults.map"));
 assert(ui.includes("activeHint=candidate?tileByKey.get(candidate.key):undefined")&&
  ui.includes("Tile richiesto dal Mutatron")&&ui.includes("Numero polytronico")&&
  ui.includes("GROUP_LABELS[groupOf(activeHint.number)-1]"));
 assert(ui.includes("sealName(nextSeal)")&&ui.includes("name:selectedPawn!.name")&&
  ui.includes("seal:fromHome.seal,name:fromHome.name")&&
  ui.includes("Identità a Home")&&!ui.includes("72 Polytroni"));
 assert(ui.includes("polytronDance(layout,pawns,settings)")&&
  ui.includes("Conferma modifica di #")&&ui.includes("editFits")&&
  ui.includes("Gruppo")&&ui.includes("Periodo")&&
  ui.includes("resonance-board-editor")&&
  ui.indexOf("resonance-board-editor")<ui.indexOf("resonance-legend"),
  "The selected Pawn editor must appear immediately beneath the board");
 assert(css.includes(".resonance-board-editor .resonance-edit-grid select"),
  "The on-board editor must style editable controls");
 assert(ui.includes("Conferma piazzamento")&&ui.includes("Cancella piazzamento")&&
  ui.includes("Annulla spostamento")&&ui.includes("Annulla richiamo"));
 const cancel=ui.slice(ui.indexOf("const cancelPending=()=>"),
  ui.indexOf("const commit=()=>"));
 assert(!cancel.includes("setTreasury")&&!cancel.includes("setPawns"));
 const commit=ui.slice(ui.indexOf("const commit=()=>"),
  ui.indexOf("const sell=()=>"));
 const sell=ui.slice(ui.indexOf("const sell=()=>"),
  ui.indexOf("const reset=()=>"));
 const advance=ui.slice(ui.indexOf("const advance=(submit:boolean)=>"),
  ui.indexOf("const claim=()=>"));
 const reset=ui.slice(ui.indexOf("const reset=()=>"),
  ui.indexOf("const setBudget="));
 assert(!commit.includes("setTreasury"),
  "Manifestation/placement is free: no purchase debit");
 assert(!sell.includes("setTreasury"),
  "Home preserves energy without refund or loss");
 assert(!reset.includes("setTreasury"),
  "Moving all Polytrons Home does not mint energy");
 assert(advance.includes("const change=submit?currentReward:0")&&
  advance.includes("if(submit)")&&
  advance.includes("setTreasury(old=>old+change)")&&
  advance.includes("!settlement.canPresent")&&
  !advance.includes("upkeep")&&!advance.includes("resonanceEnergy")&&
  !advance.includes("setTreasury(old=>old-")&&
  advance.includes("onEvolve(pawns.map(p=>p.key))"),
  "Mutatron evolution stays free; a submitted commission alone debits or credits ENERGY");
 assert(ui.includes("committedEnergy+candidateEnergy<=treasury")&&
  ui.includes("freeEnergy=treasury-occupiedEnergy")&&
  ui.includes("Evolve senza presentare · gratuito"),
  "Energy must be reserved while deployed, never spent");
 assert(!ui.includes("Saldo del primo ciclo")&&
  !ui.includes("Costo obbligatorio ad ogni evoluzione")&&
  !ui.includes("Conferma acquisto"));
 assert(analyzer.includes("Energia impegnata")&&
  analyzer.includes("Esito")&&analyzer.includes("Resa")&&
  analyzer.includes("lowYieldPlacements")&&
  analyzer.includes("worseningQualityPlacements")&&
  analyzer.includes("negativeSettlementPlacements")&&
  !analyzer.includes("Acquisti iniziali")&&
  !analyzer.includes("Costo ogni Evolve"),
  "Historical no-purchase rules and new model-aware risks coexist");
 const boardHeaderOpen=ui.indexOf('<div className="resonance-stage-head">');
 const reachControl=ui.indexOf('id="resonance-reach"');
 const reachLabel=ui.indexOf('htmlFor="resonance-reach"');
 const freeMetric=ui.indexOf('<small>Energia libera</small>');
 const committedMetric=ui.indexOf('<small>Energia impegnata in plancia</small>');
 const sidebarOpen=ui.indexOf('<aside className="kaleido-controls resonance-sidebar">');
 assert(boardHeaderOpen>=0&&reachControl>boardHeaderOpen&&reachControl<sidebarOpen&&
  reachLabel>boardHeaderOpen&&reachLabel<sidebarOpen,
  "Resonance reach must be controlled from the Mutatron header");
 assert((ui.match(/id="resonance-reach"/g)||[]).length===1&&
  !ui.includes('resonance-rules'),
  "Remove the old Resonance rules panel and duplicate reach dropdown");
 assert(committedMetric>boardHeaderOpen&&committedMetric<sidebarOpen&&
  freeMetric>committedMetric&&freeMetric<sidebarOpen&&
  ui.includes('<strong>{freeEnergy} E')&&
  ui.includes('forecastScore&&<em> → {forecastFree} E</em>'),
  "Committed and free ENERGY must have equal headline status and forecasts");
 const sidebarClose=ui.indexOf('  </aside>',sidebarOpen);
 const analyzerOpen=ui.indexOf('<section className="kaleido-control-block resonance-analysis resonance-analysis-summary">');
 const strategiesOpen=ui.indexOf('resonance-analysis-strategies');
 const frontierOpen=ui.indexOf('resonance-analysis-frontier');
 const risksOpen=ui.indexOf('resonance-analysis-risks');
 const forecastOpen=ui.indexOf('<section className="kaleido-control-block resonance-forecast">');
 const metricsOpen=ui.indexOf('<section className="kaleido-control-block resonance-metrics">');
 const boardAction=ui.indexOf('className="resonance-board-action-panel"');
 const stageMarkup=ui.slice(boardHeaderOpen,sidebarOpen);
 const forecastMarkup=ui.slice(forecastOpen,metricsOpen);
 assert(boardAction>0&&boardAction<sidebarOpen&&
  stageMarkup.includes('!moveFrom&&candidate&&activePosition')&&
  stageMarkup.includes('Conferma piazzamento')&&
  !stageMarkup.includes('Conferma spostamento'),
  "Board actions are for placement/recall, not for moving a Polytron");
 assert(forecastMarkup.includes('resonance-move-actions')&&
  forecastMarkup.includes('Conferma spostamento')&&
  forecastMarkup.includes('Annulla spostamento')&&
  forecastMarkup.includes('disabled={!pinnedCandidate||!canPlace}')&&
  forecastMarkup.includes('onClick={commit}')&&
  forecastMarkup.includes('onClick={cancelPending}'),
  "Move confirm and cancel belong in the Polytron movement panel");
 assert(analyzerOpen>sidebarOpen&&analyzerOpen<sidebarClose,
  "Difficulty Analyzer must stay inside the sidebar, not under the Mutatron");
 assert(strategiesOpen>analyzerOpen&&strategiesOpen<sidebarClose&&
  frontierOpen>strategiesOpen&&risksOpen>frontierOpen&&risksOpen<sidebarClose,
  "Summary, strategies, frontier and risks must be four sidebar cards");
 assert(ui.includes('section="strategies"')&&ui.includes('section="frontier"')&&
  ui.includes('section="risks"')&&
  analyzer.includes('section==="strategies"')&&
  analyzer.includes('section==="frontier"')&&
  analyzer.includes('section==="risks"'),
  "All analyzer features must remain available, separated by panels");
 assert(!forecastMarkup.includes('Conferma piazzamento')&&
  !forecastMarkup.includes('Conferma richiamo'),
  "Forecast card must not duplicate placement or Home recall buttons");
 assert(ui.includes("const activeCell=previewKey??hoverKey;")&&
  ui.includes("pinnedCandidate")&&ui.includes("onClick={commit}")&&
  ui.includes("onClick={cancelPending}"),
  "Click must pin the drop target for reachable on-board confirm/cancel");
 assert(ui.includes("Saldo ENERGY attuale")&&
  ui.includes("Energia impegnata in plancia")&&
  ui.includes("Variazione alla presentazione")&&
  ui.includes("forecastReward")&&
  ui.includes("settlement.afterTreasury")&&
  ui.includes("forecastCommitted"),
  "Board header must distinguish treasury, committed capacity and predicted reward");
 assert(css.includes(".resonance-purchase-actions")&&
  css.includes(".resonance-cancel-purchase")&&
  css.includes(".resonance-head-energy")&&
  css.includes(".resonance-lab .resonance-sidebar>.resonance-analysis")&&
  !css.includes(".resonance-lab>.resonance-analysis{")&&
  css.includes("@media(max-width:530px)"));
 assert(css.includes("grid-template-columns:minmax(0,1fr)")&&
  css.includes("grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr))")&&
  css.includes("grid-column:1;width:100%;min-width:0;max-width:none")&&
  css.includes("resonance-forecast .resonance-move-actions"),
  "The Mutatron header must stretch across its full width with responsive ENERGY cards");
 assert(css.includes("column-width:270px;column-count:3")&&
  css.includes("display:inline-block;vertical-align:top")&&
  css.includes("break-inside:avoid-column")&&
  css.includes("resonance-head-reach select")&&
  !css.includes("grid-row:2 / span 2")&&
  !css.includes("grid-row:3;")&&
  !css.includes(".resonance-lab .resonance-sidebar{\n display:grid;"),
  "Sidebar cards must reflow vertically rather than reserve rigid grid rows");
 const economicsCss=await readFile("src/experiments/ResonanceEconomicsPanel.css","utf8");
 assert(economicsCss.includes(".resonance-econ-scenarios")&&
  economicsCss.includes(".resonance-econ-frontier")&&
  economicsCss.includes(".resonance-econ-risks")&&
  css.includes(".resonance-lab .resonance-sidebar .resonance-analysis .resonance-econ-scenarios"),
  "Analyzer comparisons must fit within separate compact sidebar cards");
 assert(renderer.includes("cell.dataset.kaleidoOpacity")&&
  renderer.includes("renderer.clearDepth()"));
 console.log("PASS Resonance conservation: no buy/move/evolve debits, "+
  "intrinsic E is reusable capacity, 5 budgeted strategies, "+
  "independent structural score, preserved Seal names, UI & worker.");
}finally{
 await rm(root,{recursive:true,force:true});
}
