export type AccountSecurityStatus={schema:'ourstudio.account-security.v1';backupEmail:string|null;state:'none'|'verified';deviceCount:number;deviceProvider:boolean;emailProvider:boolean;recentAuth:boolean;deviceVerified:boolean}
export const validBackupEmail=(value:unknown):value is string=>typeof value==='string'&&value.length<=254&&value.trim()===value&&/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(value)&&!/[\x00-\x1f\x7f]/.test(value)
export const validChallenge=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_-]{22,128}$/.test(x)
export function readSecurityStatus(raw:unknown):AccountSecurityStatus|null{
 const x=raw as AccountSecurityStatus
 return x&&x.schema==='ourstudio.account-security.v1'&&((x.state==='none'&&x.backupEmail===null)||(x.state==='verified'&&validBackupEmail(x.backupEmail)))&&Number.isSafeInteger(x.deviceCount)&&x.deviceCount>=0&&x.deviceCount<=100&&['deviceProvider','emailProvider','recentAuth','deviceVerified'].every(k=>typeof (x as any)[k]==='boolean')?x:null
}
