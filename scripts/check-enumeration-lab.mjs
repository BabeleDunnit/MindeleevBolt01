import assert from "node:assert/strict";
import {build} from "esbuild";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {pathToFileURL} from "node:url";
import React from "react";
import {renderToString} from "react-dom/server";
const dir=await mkdtemp(join(process.cwd(),".enumeration-check-"));
try{
 async function load(path,name){
  const outfile=join(dir,name+".mjs");
  await build({entryPoints:[path],outfile,bundle:true,format:"esm",platform:"node",packages:"external",
   tsconfig:"tsconfig.app.json",loader:{".css":"empty"},define:{"import.meta.env.BASE_URL":JSON.stringify("/MindeleevBolt01/rc02/")},logLevel:"warning"});
  return import(pathToFileURL(outfile).href);
 }
 const [lab,canonical,catalog,ui]=await Promise.all([
  load("src/polytron/enumerationLab.ts","lab"),load("src/polytron/politronicNumber.ts","canonical"),
  load("src/polytron/periodicCatalog.ts","catalog"),load("src/experiments/PolytronPeriodicLab.tsx","ui")
 ]);
 const words={
  classic:["","d","a","k","g","p","r","c","w","q"],
  linear:["","t","e","p","k","g","x","c","b","s"],
  chromatic:["","e","p","x","ak","ag","kk","gg","s","t"],
  hybrid:["","t","e","p","ak","ag","k","g","kk","gg"]
 };
 const expected={classic:9,linear:15,chromatic:25,hybrid:25};
 for(const order of lab.ENUMERATION_ORDERS){
  assert.deepEqual(Array.from({length:10},(_,i)=>lab.enumerationOps(order,i)),words[order]);
  const seen=new Set();
  for(let n=1;n<=5000;n++){
   const dna=lab.enumerationDNA(order,n);
   assert.equal(lab.enumerationNumber(order,dna),BigInt(n));
   assert(!seen.has(dna));seen.add(dna);
   if(order==="classic")assert.equal(dna,canonical.dnaFromPolitronNumber(n));
  }
  for(const n of [1n,90071992547409931234567890n]){
   assert.equal(lab.enumerationNumber(order,lab.enumerationDNA(order,n)),n);
  }
  for(const dna of ["T","dC","akD","ggI","dakgprcwqnx luebomtjsT".replaceAll(" ","")]){
   assert.equal(lab.enumerationDNA(order,lab.enumerationNumber(order,dna)),dna);
  }
  const table=new catalog.PeriodicCatalog(order);
  table.appendRows(10);
  assert.equal(table.entries.length,50);
  for(const e of table.entries){
   assert.equal(e.dna,lab.enumerationDNA(order,e.number));
   assert(e.renderable,e.dna+" must render");
   assert(e.faceTypeCount>=1);
   assert(e.equivalents.every(n=>n<e.number));
  }
  const multi=table.entries.slice(5,30).filter(e=>e.faceTypeCount>=2).length;
  assert.equal(multi,expected[order]);
  console.log("ENUMERATION",order,"multiclass",multi,"/25");
 }
 // Fresh catalog defaults to canonical; game codec is not replaced.
 assert.equal(new catalog.PeriodicCatalog().appendRows(2)[6].dna,"dC");
 const markup=renderToString(React.createElement(ui.default));
 assert(markup.includes("Open Enumeration Lab")&&markup.includes("Periodic Table of Polytrons"));
 const src=await readFile("src/experiments/PolytronPeriodicLab.tsx","utf8");
 for(const phrase of ["instance.postMessage({kind:\"order\",order})","setEntries([])","},[order]);",
 "enumerationDNA(order,number)","enumerationNumber(order,lookup.trim())","ENUMERATION_ORDERS.map",
 "experimental={labOpen}","polytronGeometry(dna,()=>palette,gradient)","setGradientCol(next?8:4)"])
  assert(src.includes(phrase),phrase);
 console.log("PASS Enumeration Lab: 4 bijections, 20,000 roundtrips, huge BigInt, actual geometry, canonical isolation, worker reset.");
}finally{await rm(dir,{recursive:true,force:true});}
