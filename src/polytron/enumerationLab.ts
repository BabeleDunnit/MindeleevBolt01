/** Experimental reversible period orders. The canonical Polytronic Number
 * codec is intentionally untouched until an order is selected for the game. */
import {OPERATORS,SEEDS} from "@/polytron/mapping";
import {opsToRowIndex,rowIndexToOps,periodicRow,politronNumberFromDNA,dnaFromPolitronNumber} from "@/polytron/politronicNumber";

export const ENUMERATION_LAB_VERSION=1;
export const ENUMERATION_ORDERS=["classic","linear","chromatic","hybrid"] as const;
export type EnumerationOrder=typeof ENUMERATION_ORDERS[number];
export const ENUMERATION_LABELS:Record<EnumerationOrder,string>={
 classic:"Current · canonical",linear:"A · Linear",chromatic:"B · Chromatic",hybrid:"C · Hybrid"
};
const alphabetHead="te pkgxcbs".replaceAll(" ","").split("");
const alphabet=[...alphabetHead,...OPERATORS.filter(op=>!alphabetHead.includes(op))];
const prefixes={
 chromatic:["","e","p","x","ak","ag","kk","gg","s","t"],
 hybrid:["","t","e","p","ak","ag","k","g","kk","gg"]
} as const;
const excluded={
 chromatic:prefixes.chromatic.map(opsToRowIndex).sort((a,b)=>a<b?-1:a>b?1:0),
 hybrid:prefixes.hybrid.map(opsToRowIndex).sort((a,b)=>a<b?-1:a>b?1:0)
};
export function enumerationOps(order:EnumerationOrder,row:bigint|number):string{
 const index=BigInt(row);
 if(index<0n)throw Error("Negative row index");
 if(order==="classic")return rowIndexToOps(index);
 if(order==="linear")return [...rowIndexToOps(index)].map(op=>alphabet[OPERATORS.indexOf(op as typeof OPERATORS[number])]).join("");
 const prefix=prefixes[order];
 if(index<BigInt(prefix.length))return prefix[Number(index)];
 let rank=index-BigInt(prefix.length);
 for(const e of excluded[order])if(e<=rank)rank++;
 return rowIndexToOps(rank);
}
export function enumerationRank(order:EnumerationOrder,ops:string):bigint{
 const canonical=opsToRowIndex(ops); // validates the complete alphabet
 if(order==="classic")return canonical;
 if(order==="linear")return opsToRowIndex([...ops].map(op=>OPERATORS[alphabet.indexOf(op)]).join(""));
 const prefix=prefixes[order] as readonly string[];
 const i=prefix.indexOf(ops);
 if(i>=0)return BigInt(i);
 return canonical+BigInt(prefix.length-excluded[order].filter(e=>e<canonical).length);
}
export function enumerationRow(order:EnumerationOrder,index:bigint|number){
 if(order==="classic")return periodicRow(index);
 const row=BigInt(index),ops=enumerationOps(order,row);
 return SEEDS.map((seed,i)=>({number:row*5n+BigInt(i)+1n,row,ops,seed,dna:ops+seed}));
}
export function enumerationDNA(order:EnumerationOrder,number:bigint|number):string{
 if(order==="classic")return dnaFromPolitronNumber(number);
 const n=BigInt(number);
 if(n<1n)throw Error("Polytronic Number must be positive");
 return enumerationOps(order,(n-1n)/5n)+SEEDS[Number((n-1n)%5n)];
}
export function enumerationNumber(order:EnumerationOrder,dna:string):bigint{
 const canonical=politronNumberFromDNA(dna); // validates seed & operator string
 if(order==="classic")return canonical;
 return enumerationRank(order,dna.slice(0,-1))*5n+(canonical-1n)%5n+1n;
}
