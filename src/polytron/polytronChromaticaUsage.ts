/**
 * Effective Chromatica colour count for a Polytronic NUMBER.
 *
 * The Periodic Table uses Polyhedronisme's canonical faceClasses and
 * gradientFaceUsage(). In Chromatica, each distinct geometric face class
 * receives one distinct gradient sample. A one-class Polytron samples ONLY
 * the source endpoint (t=0), so changing the destination endpoint is
 * mathematically invisible.
 *
 * Count geometric classes, NOT available colours in the palette, and cache
 * the result to avoid rebuilding Polyhedra on every Evolve candidate scan.
 */
import {generatePoly} from "@/polyhedronisme/polyhedronisme";
import {polyFaceClasses} from "@/polytron/faceColorUsage";
import {dnaFromPolitronNumber} from "@/polytron/politronicNumber";

const faceClassesByNumber=new Map<number,number|null>();
const CACHE_LIMIT=512;

/** null means the geometry could not be classified; never guess >1. */
export function polytronChromaticaColorCount(number:number):number|null{
 if(!Number.isSafeInteger(number)||number<1)return null;
 if(faceClassesByNumber.has(number))return faceClassesByNumber.get(number)!;
 let count:number|null=null;
 try{
  const poly=generatePoly(dnaFromPolitronNumber(number));
  const ids=polyFaceClasses(poly);
  count=ids.length||null;
 }catch{
  // Fail closed for invisible mutations; the table will independently
  // report unavailable geometry for this Polytronic number.
 }
 if(faceClassesByNumber.size>=CACHE_LIMIT){
  const first=faceClassesByNumber.keys().next().value;
  if(first!==undefined)faceClassesByNumber.delete(first);
 }
 faceClassesByNumber.set(number,count);
 return count;
}
/**
 * Under either linear or interleaved gradient ordering, a destination endpoint
 * affects the artwork ONLY if at least two face classes exist.
 */
export function polytronDestinationPaletteVisible(number:number):boolean{
 const count=polytronChromaticaColorCount(number);
 return count!==null&&count>1;
}
