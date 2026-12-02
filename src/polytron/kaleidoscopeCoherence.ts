/**
 * Continuous VISUAL coherence with the selected generative symmetry.
 * Unlike a C1/C2/C3/C6 label, this observes gradual repair of incomplete
 * orbits. It is not a new strict symmetry invariant.
 *
 * The comparison uses occupied cells, geometric equivalence from Periodic
 * Table "Earlier equivalents", and Chromatica endpoints ACTUALLY sampled by
 * the geometry (the destination is invisible for single-colour Polytrons).
 *
 * A guide orbit contributes one unit of debt for each missing/extra tile
 * versus the majority occupied state, plus one per occupied tile that differs
 * from the largest visually identical class. Edge rings are lightly weighted
 * because isolated outer ornaments are more conspicuous.
 */
import {
 kaleidoOrbits,type KaleidoLayout,type KaleidoSymmetry,type KaleidoTile
} from "@/polytron/kaleidoscopeGenerator";
import {LATIN_SOURCES,GREEK_DESTINATIONS} from "@/polytron/gradientPalettes";
import {polytronChromaticaColorCount} from "@/polytron/polytronChromaticaUsage";
import {polytronGeometricallyEquivalent} from "@/polytron/polytronGeometricVisibility";

export type KaleidoGuideCoherence={
 /** 0 = full symmetry, 1 = maximal orbit mismatch. */
 debt:number;
 /** Rounded fraction of visual orbit agreement, 0 to 100. */
 percent:number;
 /** Greatest visible mismatch on one guiding orbit. */
 worstOrbit:number;
};
/** Compare actual visible appearance, not merely Polytronic DNA or palette IDs. */
export function kaleidoSameVisualTile(a:KaleidoTile,b:KaleidoTile):boolean{
 if(LATIN_SOURCES[a.paletteRow]?.hex!==LATIN_SOURCES[b.paletteRow]?.hex)
  return false;
 const aColors=polytronChromaticaColorCount(a.number);
 const bColors=polytronChromaticaColorCount(b.number);
 // When a very complex geometry cannot be classified, two tiles of the
 // SAME number with equal endpoints are still visibly identical.
 if(aColors===null||bColors===null)return a.number===b.number&&
  a.paletteCol===b.paletteCol;
 if(aColors!==bColors)return false;
 if(aColors>1&&GREEK_DESTINATIONS[a.paletteCol]?.hex!==
  GREEK_DESTINATIONS[b.paletteCol]?.hex)return false;
 return a.number===b.number||
  polytronGeometricallyEquivalent(a.number,b.number)===true;
}
/** Orbital debt for occupancy, geometry and genuinely displayed colours. */
function orbitDebt(tiles:KaleidoTile[],orbitSize:number){
 const filled=tiles.length;
 if(!filled||filled===orbitSize){
  if(!filled)return 0;
 }
 // Partial motifs are allowed: they incur a finite visual cost, not a ban.
 const occupancy=Math.min(filled,orbitSize-filled);
 const classes:{tile:KaleidoTile;count:number}[]=[];
 for(const tile of tiles){
  const found=classes.find(c=>kaleidoSameVisualTile(tile,c.tile));
  if(found)found.count++;
  else classes.push({tile,count:1});
 }
 const same=Math.max(0,...classes.map(c=>c.count));
 return occupancy+(filled-same);
}
// A radius and guide always produce the same canonical hexagonal orbits.
// Reuse those orbits across the many tentative candidates of one Evolve.
const orbitsByGuide=new Map<string,ReturnType<typeof kaleidoOrbits>>();
function cachedGuideOrbits(
 layout:Pick<KaleidoLayout,"cells"|"params">,guide:KaleidoSymmetry
){
 const key=layout.params.radius+"|"+guide;
 const cached=orbitsByGuide.get(key);
 if(cached)return cached;
 const orbits=kaleidoOrbits(layout.cells,guide);
 orbitsByGuide.set(key,orbits);
 return orbits;
}
/**
 * Exact change of normalized guide debt for a local subgroup mutation.
 * All other guide orbits are untouched, so it is wasteful to re-score them.
 * (The same orbitDebt() and normalizing weights are used by the full score.)
 */
export function kaleidoGuideDebtDelta(
 before:Pick<KaleidoLayout,"cells"|"tiles"|"params">,
 after:Pick<KaleidoLayout,"cells"|"tiles"|"params">,
 changedKeys:readonly string[],
 guide:KaleidoSymmetry=before.params.symmetry
):number{
 const touched=new Set(changedKeys);
 if(!touched.size)return 0;
 const oldByKey=new Map(before.tiles.map(t=>[t.key,t]));
 const newByKey=new Map(after.tiles.map(t=>[t.key,t]));
 let difference=0,available=0;
 for(const orbit of cachedGuideOrbits(before,guide)){
  if(orbit.ring===0)continue;
  const scale=1+.35*orbit.ring/before.params.radius;
  available+=orbit.cells.length*scale;
  if(!orbit.cells.some(c=>touched.has(c.key)))continue;
  const oldMembers=orbit.cells.map(c=>oldByKey.get(c.key)).filter(
   (t):t is KaleidoTile=>!!t);
  const newMembers=orbit.cells.map(c=>newByKey.get(c.key)).filter(
   (t):t is KaleidoTile=>!!t);
  difference+=scale*(orbitDebt(newMembers,orbit.cells.length)-
   orbitDebt(oldMembers,orbit.cells.length));
 }
 return available?difference/available:0;
}
export function kaleidoGuideCoherence(
 layout:Pick<KaleidoLayout,"cells"|"tiles"|"params">,
 guide:KaleidoSymmetry=layout.params.symmetry
):KaleidoGuideCoherence{
 const byKey=new Map(layout.tiles.map(t=>[t.key,t]));
 let difference=0,available=0,worstOrbit=0;
 for(const orbit of cachedGuideOrbits(layout,guide)){
  if(orbit.ring===0)continue;
  const members=orbit.cells.map(c=>byKey.get(c.key)).filter(
   (t):t is KaleidoTile=>!!t);
  const localDebt=orbitDebt(members,orbit.cells.length);
  const scale=1+.35*orbit.ring/layout.params.radius;
  difference+=localDebt*scale;
  available+=orbit.cells.length*scale;
  worstOrbit=Math.max(worstOrbit,localDebt/orbit.cells.length);
 }
 const debt=available?difference/available:0;
 return {debt,percent:Math.round(100*(1-debt)),worstOrbit};
}
