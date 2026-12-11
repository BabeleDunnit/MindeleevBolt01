/** Research audit: actual face classes and area shares used by Chromatica.
 * No changes to the canonical numbering. Run: node scripts/explore-conway-order.mjs
 */
import {build} from "esbuild";
import {mkdtemp,rm} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
const dir=await mkdtemp(join(process.cwd(),".conway-order-"));
try{
 const outfile=join(dir,"poly.mjs");
 await build({entryPoints:["src/polyhedronisme/polyhedronisme.ts"],outfile,bundle:true,format:"esm",platform:"node",logLevel:"warning"});
 const {generatePoly,edgesOf}=await import(pathToFileURL(outfile).href);
 const seeds=["T","C","O","D","I"];
 const single="dakgprcwqnx luebomtjs".replaceAll(" ","").split("");
 const candidates=[...single,"ak","ka","ag","ga","at","ta","kt","tk","aa","tt","aj","ja","ae","ea","ab","ba","ad","da","kk","gg"];
 function metrics(dna){
  const poly=generatePoly(dna);
  const areas=new Map();
  for(let i=0;i<poly.faces.length;i++){
   const vs=poly.faces[i].map(j=>poly.vertices[j]);
   const center=[0,1,2].map(j=>vs.reduce((a,v)=>a+v[j],0)/vs.length);
   let area=0;
   for(let j=0;j<vs.length;j++){
    const a=vs[j].map((v,k)=>v-center[k]),b=vs[(j+1)%vs.length].map((v,k)=>v-center[k]);
    area+=Math.hypot(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])/2;
   }
   const id=poly.faceClasses[i];areas.set(id,(areas.get(id)??0)+area);
  }
  const total=[...areas.values()].reduce((a,b)=>a+b,0);
  const ids=[...areas.keys()].sort((a,b)=>a-b);
  const shares=ids.map(id=>areas.get(id)/total);
  const counts=poly.faces.map(f=>f.length).sort((a,b)=>a-b);
  const signature=[poly.vertices.length,edgesOf(poly).length,poly.faces.length,counts.join(",")].join("/");
  return {classes:ids.length,faces:poly.faces.length,
   endpointMin:ids.length>1?Math.round(100*Math.min(shares[0],shares[1])):0,
   signature};
 }
 const bases=new Set(seeds.map(s=>metrics(s).signature));
 console.log("CONWAY_AUDIT columns word | face classes T C O D I | face counts | min endpoint area percent | base-topology matches");
 for(const word of candidates){
  try{
   const ms=seeds.map(s=>metrics(word+s));
   console.log("CONWAY_AUDIT",word,ms.map(m=>m.classes).join(","),ms.map(m=>m.faces).join(","),ms.map(m=>m.endpointMin).join(","),ms.filter(m=>bases.has(m.signature)).length);
  }catch(e){console.log("CONWAY_AUDIT_ERROR",word,String(e))}
 }
}finally{await rm(dir,{recursive:true,force:true})}
