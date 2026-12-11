/** Experimental reversible period orders. The canonical Polytronic Number
 * codec now uses A–Linear; classic retains the former ordering for comparison. */
import {SEEDS} from "@/polytron/mapping";
import {opsToRowIndex,rowIndexToOps,periodicRow,politronNumberFromDNA,dnaFromPolitronNumber,LEGACY_PERIODIC_OPERATORS} from "@/polytron/politronicNumber";

export const ENUMERATION_LAB_VERSION=3;
export const ENUMERATION_ORDERS=["classic","linear","chromatic","hybrid"] as const;
export type EnumerationOrder=typeof ENUMERATION_ORDERS[number];
export const ENUMERATION_LABELS:Record<EnumerationOrder,string>={
 classic:"Previous · Classic",linear:"A · Linear (standard)",chromatic:"B · Chromatic",hybrid:"C · Hybrid"
};
// The two curated alternatives keep their original v001 continuation.
const prefixes={
 chromatic:["","e","p","x","ak","ag","kk","gg","s","t"],
 hybrid:["","t","e","p","ak","ag","k","g","kk","gg"]
} as const;
const excluded={
 chromatic:prefixes.chromatic.map(ops=>opsToRowIndex(ops,LEGACY_PERIODIC_OPERATORS)).sort((a,b)=>a<b?-1:a>b?1:0),
 hybrid:prefixes.hybrid.map(ops=>opsToRowIndex(ops,LEGACY_PERIODIC_OPERATORS)).sort((a,b)=>a<b?-1:a>b?1:0)
};
export function enumerationOps(order:EnumerationOrder,row:bigint|number):string{
 const index=BigInt(row);
 if(index<0n)throw Error("Negative row index");
 if(order==="linear")return rowIndexToOps(index);
 if(order==="classic")return rowIndexToOps(index,LEGACY_PERIODIC_OPERATORS);
 const prefix=prefixes[order];
 if(index<BigInt(prefix.length))return prefix[Number(index)];
 let rank=index-BigInt(prefix.length);
 for(const e of excluded[order])if(e<=rank)rank++;
 return rowIndexToOps(rank,LEGACY_PERIODIC_OPERATORS);
}
export function enumerationRank(order:EnumerationOrder,ops:string):bigint{
 if(order==="linear")return opsToRowIndex(ops);
 const canonical=opsToRowIndex(ops,LEGACY_PERIODIC_OPERATORS);
 if(order==="classic")return canonical;
 const prefix=prefixes[order] as readonly string[];
 const i=prefix.indexOf(ops);
 if(i>=0)return BigInt(i);
 return canonical+BigInt(prefix.length-excluded[order].filter(e=>e<canonical).length);
}
export function enumerationRow(order:EnumerationOrder,index:bigint|number){
 if(order==="linear")return periodicRow(index);
 const row=BigInt(index),ops=enumerationOps(order,row);
 return SEEDS.map((seed,i)=>({number:row*5n+BigInt(i)+1n,row,ops,seed,dna:ops+seed}));
}
export function enumerationDNA(order:EnumerationOrder,number:bigint|number):string{
 if(order==="linear")return dnaFromPolitronNumber(number);
 const n=BigInt(number);
 if(n<1n)throw Error("Polytronic Number must be positive");
 return enumerationOps(order,(n-1n)/5n)+SEEDS[Number((n-1n)%5n)];
}
export function enumerationNumber(order:EnumerationOrder,dna:string):bigint{
 const canonical=politronNumberFromDNA(dna); // validates seed & operator string
 if(order==="linear")return canonical;
 return enumerationRank(order,dna.slice(0,-1))*5n+(canonical-1n)%5n+1n;
}
