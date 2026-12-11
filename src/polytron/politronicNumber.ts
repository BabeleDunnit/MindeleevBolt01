/**
 * Sprint 35 · Periodic Polytron numbering.
 *
 * A–Linear canonical alphabet, independent of the legacy hex cell codec; NO
 * palette dimension: 5 consecutive polytronic numbers per Conway word.
 * Empty word at row 0, followed by every word of length 1, then 2, ...
 *
 * bigint is intentional: the Conway language is unbounded. JavaScript
 * Number arithmetic would silently make long DNA non-reversible.
 */
import {OPERATORS,SEEDS} from "@/polytron/mapping";

/** The previous shortlex alphabet is available only for explicit comparisons. */
export const LEGACY_PERIODIC_OPERATORS=OPERATORS;
export const PERIODIC_OPERATORS=["t","e","p","k","g","x","c","b","s","d","a","r","w","q","n","l","u","o","m","j"] as const;
export type PeriodicAlphabet=readonly string[];
export const PERIODIC_SEEDS=SEEDS;
const WIDTH=BigInt(SEEDS.length);
export type BaseSeed=(typeof SEEDS)[number];

export function opsToRowIndex(ops:string,alphabet:PeriodicAlphabet=PERIODIC_OPERATORS):bigint{
 const RADIX=BigInt(alphabet.length);
 if(!/^[a-z]*$/.test(ops))throw new Error("ConwayDNA: invalid operators");
 let offset=0n;
 for(let depth=0;depth<ops.length;depth++)offset+=RADIX**BigInt(depth);
 let rank=0n;
 for(const op of ops){
  const digit=alphabet.indexOf(op);
  if(digit<0)throw new Error("Unsupported Conway operator: "+op);
  rank=rank*RADIX+BigInt(digit);
 }
 return offset+rank;
}
export function rowIndexToOps(index:bigint|number,alphabet:PeriodicAlphabet=PERIODIC_OPERATORS):string{
 const RADIX=BigInt(alphabet.length);
 let rest=typeof index==="bigint"?index:BigInt(index);
 if(rest<0n)throw new Error("Negative row index");
 let depth=0,block=1n;
 while(rest>=block){
  rest-=block;
  block*=RADIX;
  depth++;
 }
 const output=new Array<string>(depth);
 for(let i=depth-1;i>=0;i--){
  output[i]=alphabet[Number(rest%RADIX)];
  rest/=RADIX;
 }
 return output.join("");
}
export function politronNumberFromDNA(dna:string,alphabet:PeriodicAlphabet=PERIODIC_OPERATORS):bigint{
 const match=dna.match(/^([a-z]*)([TCODI])$/);
 // Accept exactly the bare Conway alphabet + one Platonic seed.
 if(!match||dna.includes(" "))throw new Error("ConwayDNA without palette required: "+dna);
 const index=SEEDS.indexOf(match[2] as BaseSeed);
 if(index<0)throw new Error("Invalid base polyhedron: "+dna);
 return opsToRowIndex(match[1],alphabet)*WIDTH+BigInt(index)+1n;
}
export function dnaFromPolitronNumber(number:bigint|number,alphabet:PeriodicAlphabet=PERIODIC_OPERATORS):string{
 const n=typeof number==="bigint"?number:BigInt(number);
 if(n<1n)throw new Error("Polytronic Number must be positive");
 const zero=n-1n;
 const row=zero/WIDTH,seed=SEEDS[Number(zero%WIDTH)];
 return rowIndexToOps(row,alphabet)+seed;
}
export function periodicRow(index:bigint|number,alphabet:PeriodicAlphabet=PERIODIC_OPERATORS){
 const row=typeof index==="bigint"?index:BigInt(index);
 const ops=rowIndexToOps(row,alphabet);
 return SEEDS.map((seed,i)=>({number:row*WIDTH+BigInt(i)+1n,
  row,ops,seed,dna:ops+seed}));
}
