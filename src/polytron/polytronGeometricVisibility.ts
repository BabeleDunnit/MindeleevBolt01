/**
 * Geometric visibility of an atomic Polytron number change.
 *
 * The Periodic Table's "Earlier equivalents" uses the SAME three stages:
 * geometryFingerprint, plausibleSameGeometry, and sameFullGeometry.
 * ConwayDNA strings and Polytronic numbers alone are not visual changes.
 *
 * Geometry can be expensive, so fingerprints are cached by NUMBER and full
 * signatures are only calculated for pairs passing the prefilter. Unknown
 * comparisons (unavailable/oversized geometry) are not treated as visible.
 */
import {generatePoly} from "@/polyhedronisme/polyhedronisme";
import {dnaFromPolitronNumber} from "@/polytron/politronicNumber";
import {
 geometryFingerprint,plausibleSameGeometry,fullGeometrySignature,
 sameFullGeometry,type GeometryFingerprint,type FullGeometrySignature
} from "@/polytron/geometryEquivalence";

const MAX_VERIFY_VERTICES=1600,MAX_VERIFY_FACES=9000;
const FINGERPRINT_CACHE_SIZE=256;
const SIGNATURE_CACHE_SIZE=16;
type Fingerprinted={fingerprint:GeometryFingerprint;vertices:number};
const fingerprints=new Map<number,Fingerprinted|null>();
const signatures=new Map<number,FullGeometrySignature>();
const compared=new Map<string,boolean|null>();
const COMPARED_CACHE_SIZE=512;

function cachedSet<K,V>(cache:Map<K,V>,key:K,value:V,max:number){
 if(cache.has(key))cache.delete(key);
 if(cache.size>=max){
  const first=cache.keys().next().value;
  if(first!==undefined)cache.delete(first);
 }
 cache.set(key,value);
}
function getFingerprint(number:number):Fingerprinted|null{
 if(fingerprints.has(number))return fingerprints.get(number)!;
 let result:Fingerprinted|null=null;
 try{
  const poly=generatePoly(dnaFromPolitronNumber(number));
  if(poly.vertices.length<=MAX_VERIFY_VERTICES&&
     poly.faces.length<=MAX_VERIFY_FACES){
   result={fingerprint:geometryFingerprint(poly),
    vertices:poly.vertices.length};
  }
 }catch{/* Unknown geometry must not be mistaken for a visible edit. */}
 cachedSet(fingerprints,number,result,FINGERPRINT_CACHE_SIZE);
 return result;
}
function getSignature(number:number,vertices:number):FullGeometrySignature|null{
 const cached=signatures.get(number);
 if(cached){
  // LRU for repeated nearby transitions in the same scene.
  signatures.delete(number);signatures.set(number,cached);
  return cached;
 }
 try{
  const poly=generatePoly(dnaFromPolitronNumber(number));
  if(poly.vertices.length>MAX_VERIFY_VERTICES||
   poly.faces.length>MAX_VERIFY_FACES)return null;
  const signature=fullGeometrySignature(poly);
  // Avoid retaining huge O(V^2) matrices in the browser's memory.
  if(vertices<=180)cachedSet(signatures,number,signature,SIGNATURE_CACHE_SIZE);
  return signature;
 }catch{return null;}
}
/**
 * true  = Periodic Table geometry equivalents (visually unchanged)
 * false = geometric difference verified
 * null  = geometry unavailable / no safe conclusion
 */
export function polytronGeometricallyEquivalent(
 before:number,after:number
):boolean|null{
 if(!Number.isSafeInteger(before)||before<1||
  !Number.isSafeInteger(after)||after<1)return null;
 if(before===after)return true;
 const key=Math.min(before,after)+":"+Math.max(before,after);
 if(compared.has(key))return compared.get(key)!;
 const a=getFingerprint(before),b=getFingerprint(after);
 let result:boolean|null=null;
 if(a&&b){
  if(!plausibleSameGeometry(a.fingerprint,b.fingerprint))
   result=false;
  else{
   const first=getSignature(before,a.vertices);
   const second=getSignature(after,b.vertices);
   if(first&&second)result=sameFullGeometry(first,second);
  }
 }
 cachedSet(compared,key,result,COMPARED_CACHE_SIZE);
 return result;
}
/** Unmeasured geometry is not eligible as a guaranteed visible Evolve. */
export function polytronNumberChangeVisible(before:number,after:number):boolean{
 return polytronGeometricallyEquivalent(before,after)===false;
}
