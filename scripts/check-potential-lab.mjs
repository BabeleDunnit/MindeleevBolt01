import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const root=await mkdtemp(join(process.cwd(),".potential-check-"));
try{
 async function load(path,name){
  const outfile=join(root,name+".mjs");
  await build({
   entryPoints:[path],outfile,bundle:true,format:"esm",platform:"node",
   packages:"external",tsconfig:"tsconfig.app.json",logLevel:"warning"
  });
  return import(pathToFileURL(outfile).href);
 }
 const k=await load("src/polytron/kaleidoscopeGenerator.ts","generator");
 const p=await load("src/polytron/potentialLaboratory.ts","potential");
 assert.equal(p.potentialKernel(0),0);
 assert.equal(p.potentialKernel(1),1);
 assert(p.potentialKernel(2)<0&&p.potentialKernel(3)<0);
 assert.throws(()=>p.potentialBudget(20,101),/Invalid/);
 assert.equal(p.potentialBudget(42,70),29);
 const samples=[];
 for(const symmetry of k.KALEIDOSCOPE_SYMMETRIES)
  for(const family of k.KALEIDOSCOPE_FAMILIES)
   for(const radius of [2,3])
    for(const complexity of [1,3,5]){
     const source=k.generateKaleidoscope({
      radius,family,symmetry,seed:137,generation:0
     });
     const request=p.calculatePotentialRequest(source,complexity);
     const again=p.calculatePotentialRequest(source,complexity);
     assert.deepEqual(request,again,
      "The field and quantizer must be deterministic and fully reproducible");
     assert.equal(request.cells.length,source.cells.length-1,
      "Potential must be defined on ALL non-nuclear cells");
     assert(request.cells.every(cell=>Number.isFinite(cell.potential)&&
      cell.groupScores.length===5&&cell.preferredGroup>=1&&
      cell.preferredGroup<=5&&cell.preferredPeriod>=1&&
      cell.paletteRow>=0&&cell.paletteRow<12&&
      cell.paletteCol>=0&&cell.paletteCol<12));
     assert(request.ideal.length>0&&request.ideal.length<=source.cells.length-1,
      "Ideal field quantization must never be empty or leave the board");
     const idealMap=new Map(request.ideal.map(t=>[t.key,t]));
     const orbitGroups=k.kaleidoOrbits(source.cells,symmetry)
      .filter(o=>o.ring>0);
     for(const orbit of orbitGroups){
      const on=orbit.cells.map(c=>idealMap.get(c.key));
      assert(on.every(Boolean)||on.every(x=>!x),
       "Potential quantization must preserve the WHOLE requested symmetry orbit");
      if(on[0])assert(on.every(t=>t.number===on[0].number&&
       t.paletteRow===on[0].paletteRow&&
       t.paletteCol===on[0].paletteCol),
       "An ideal orbit cannot break symmetry in group, period or palette");
     }
     assert.equal(request.idealEnergy,p.potentialCommittedEnergy(request.ideal));
     assert.equal(p.scorePotentialResponse(request,request.ideal).total,100,
      "The fully ideal projection must always score exactly 100");
     assert.equal(p.scorePotentialResponse(request,[]).total,0);
     const budget=p.potentialBudget(request.idealEnergy,70);
     assert(budget<request.idealEnergy,
      "The virtual ideal must genuinely exceed this ENERGY budget");
     if(request.ideal.length>1){
      const noFirst=request.ideal.slice(1);
      const lost=p.scorePotentialResponse(request,noFirst);
      assert(lost.total<100&&lost.total>=0,
       "Removing an ideal partner must reduce cooperation/occupancy score");
      assert(p.potentialCommittedEnergy(noFirst)<request.idealEnergy);
     }
     samples.push({
      symmetry,family,radius,complexity,tiles:request.ideal.length,
      idealEnergy:request.idealEnergy
     });
    }
 // Explicit #18 negotiation scenario. Both use exactly 30 E but different
 // group/period patterns, hence the evaluator MUST NOT be a cost-only greedy.
 const source=k.generateKaleidoscope({
  radius:2,family:"metatron",symmetry:"C6",seed:137,generation:0
 });
 const orbit=k.kaleidoOrbits(source.cells,"C6").find(o=>o.ring===1);
 assert(orbit&&orbit.cells.length===6);
 const ideal=orbit.cells.map(c=>({
  key:c.key,number:18,paletteRow:4,paletteCol:4
 }));
 const request={...p.calculatePotentialRequest(source,2),
  ideal,idealEnergy:p.potentialCommittedEnergy(ideal)};
 assert.equal(request.idealEnergy,42);
 const harmony=ideal.map(x=>({...x,number:8}));
 const concentration=ideal.map((x,i)=>({...x,number:i%3===0?18:3}));
 assert.equal(p.potentialCommittedEnergy(harmony),30);
 assert.equal(p.potentialCommittedEnergy(concentration),30);
 const harmonyScore=p.scorePotentialResponse(request,harmony);
 const concentratedScore=p.scorePotentialResponse(request,concentration);
 assert.notEqual(harmonyScore.total,concentratedScore.total,
  "Different cooperative compromises of equal ENERGY must score differently");
 assert(harmonyScore.total<100&&concentratedScore.total<100);
 const cheaper=ideal.slice(0,2).map(x=>({...x,number:3}));
 assert(p.scorePotentialResponse(request,cheaper).total<
  p.scorePotentialResponse(request,harmony).total);
 // The unused destination channel of a ONE-colour response must not
 // affect a potential score, even opposite a multi-colour ideal.
 const oneIdeal={...request,ideal:[{...ideal[0],number:12}],
  idealEnergy:p.potentialCommittedEnergy([{...ideal[0],number:12}])};
 const monochrome={...ideal[0],number:2,paletteCol:0};
 assert.equal(p.scorePotentialResponse(oneIdeal,[monochrome]).total,
  p.scorePotentialResponse(oneIdeal,[{...monochrome,paletteCol:11}]).total,
  "An invisible destination colour cannot change a mono Polytron score");
 assert.throws(()=>p.scorePotentialResponse(request,[ideal[0],ideal[0]]),
  /Invalid potential response/);
 // UI and route: virtual Dance, manual edits, budget gate, no treasury debits.
 const lab=await readFile("src/experiments/PotentialLaboratory.tsx","utf8");
 const main=await readFile("src/experiments/KaleidoscopeLab.tsx","utf8");
 const css=await readFile("src/experiments/PotentialLaboratory.css","utf8");
 assert(main.includes("import PotentialLaboratory")&&
  main.includes('mode==="potential"&&<PotentialLaboratory/>')&&
  main.includes("Potential Laboratory")&&
  /^export const KALEIDOSCOPE_LAB_BUILD_VERSION=[1-9]\d*;$/m.test(main),
  "The new tab must route to the Potential Laboratory with a bumped build");
 assert(lab.includes('phase==="dance"')&&
  lab.includes('setTimeout(()=>setShown(v=>v+1),240)')&&
  lab.includes("La soluzione ideale è una proiezione")&&
  lab.includes("disabled={!canEdit||excess>0||pawns.length===0}")&&
  lab.includes("scorePotentialResponse(request,pawns)")&&
  lab.includes("− Periodo")&&lab.includes("− Gruppo")&&
  lab.includes("Rimuovi")&&lab.includes("Sposta in una cella libera")&&
  lab.includes("Ripristina il Polytrone ideale")&&
  lab.includes("data-polytron-viewport")&&
  css.includes("@media(max-width:510px)"),
  "The laboratory must expose Dance, budgeted edits, honest gating and real Polytron previews");
 console.log("PASS Potential Laboratory:",samples.length,
  "symmetric deterministic fields, quantized ideal response, "+
  "conserved ENERGY budget, pair interactions and visible UI.");
}finally{
 await rm(root,{recursive:true,force:true});
}
