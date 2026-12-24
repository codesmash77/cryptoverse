/** Presentation only. These labels never authorize a refresh or change any
 * worker, provider request, update cadence, or dirty-state guard. */
export type UpdateTone = 'idle'|'checking'|'current'|'pending'|'offline'|'warning';
export function updatePresentation({offline,checking,available,reloadReady,changed,status}:{offline:boolean;checking:boolean;available:boolean;reloadReady:boolean;changed:boolean;status:string}):{label:string;tone:UpdateTone}{
  if(offline)return {label:'Offline',tone:'offline'};
  if(checking||/^Checking for updates|^An update check is already running/.test(status))return {label:'Checking',tone:'checking'};
  if(/^Refreshing this idle tab/.test(status))return {label:'Refreshing',tone:'checking'};
  if(/could not|not yet verified|not ready|cooling down|paused because|not be verified|still publishing/i.test(status))return {label:'Deferred',tone:'warning'};
  if(available||reloadReady)return {label:changed?'Work open':'Pending',tone:'pending'};
  if(/^This page is on the latest published build/.test(status))return {label:'Current',tone:'current'};
  if(/^You’re on the latest checked build/.test(status))return {label:'Checked',tone:'idle'};
  if(/^This tab already has the latest downloaded app build/.test(status))return {label:'Downloaded',tone:'idle'};
  if(/^A new update is downloading/.test(status))return {label:'Downloading',tone:'checking'};
  return {label:'Auto',tone:'idle'};
}
