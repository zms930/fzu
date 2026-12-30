export type Course={id:string;name:string;level:string;caption:string;length:number;seed:number;rally:string;points:string}
export const courses:Course[]
export function clearBend(z:number,course?:string):boolean
export const version:string,pointsVersion:string,goal:number,hz:number,commands:string[];
type Row={z:number,k:number,l:number,done:boolean,hit:number};
type State={t:number,x:number,lane:number,jump:number,slide:number,meters:number,coins:number,miss:number,boost:number,burst:number,slow:number,ms:number,flight:number,landing:number,giant:number,streak:number,longest:number,judge:number,perfect:boolean,grabTick:number,grabSide:number,magnet:number,score:number,bonus:number,dead:number};
export function sprint(seed?:string,course?:string):{step():void,input(key:string):void,rows:Row[],inputs:[number,string][],speed():number,splits:number[],endless:boolean,state():State};
export function replay(inputs:unknown,seed:string,t:number,course?:string):State;
