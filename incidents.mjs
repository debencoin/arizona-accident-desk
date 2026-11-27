const transview='https://www.transview.org/Incidents.aspx';
const phoenix='https://maps.phoenix.gov/phxfire/rest/services/Active_Incidents__Public/MapServer/5';
const crash=/\b(accident|collision|crash|mva|mvc|962)\b|traffic incident.*(?:prop damage|injury)/i;
function eventTime(html){
 const date=String(html).match(/(\d{1,2}):(\d{2}):(\d{2}).*?(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 if(!date)return null;
 const [,h,m,s,month,day,year]=date;
 const stamp=Date.parse(year+'-'+month.padStart(2,'0')+'-'+day.padStart(2,'0')+'T'+h.padStart(2,'0')+':'+m+':'+s+'-07:00');
 return Number.isFinite(stamp)?new Date(stamp).toISOString():null;
}
async function read(url,options={}){
 const res=await fetch(url,{...options,signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error('Source unavailable');
 return res.json();
}
async function pima(){
 const data=await read(transview+'/GetEvents',{method:'POST',headers:{'content-type':'application/json; charset=utf-8'},body:JSON.stringify({theEventType:'#Incidents'})});
 if(!Array.isArray(data.d))throw Error('Unexpected response');
 return data.d.filter(r=>crash.test(r.headline)).map(r=>({
 type:r.headline,area:String(r.jurisdiction).split('<')[0],reported:eventTime(r.created),updated:eventTime(r.updated),
 location:String(r.description).match(/(?:Cross Streets|Location):\s*([^\r\n<]{1,150})/i)?.[1]||null,
 url:transview.replace('Incidents.aspx','map.aspx')+'?IID='+encodeURIComponent(r.KeyID)}));
}
async function maricopa(){
 const params=new URLSearchParams({where:'1=1',outFields:'NatureDesc,Date,GenLocInfo',returnGeometry:'false',f:'json'});
 const data=await read(phoenix+'/query?'+params);
 if(!Array.isArray(data.features)||data.exceededTransferLimit)throw Error('Incomplete response');
 return data.features.map(f=>f.attributes).filter(r=>crash.test(r.NatureDesc)||/\b(?:vehicle|auto|motorcycle|pedestrian)\b.*\b(?:injury|pedestrian|rollover)\b/i.test(r.NatureDesc)).map(r=>({type:r.NatureDesc,area:'Phoenix Fire regional dispatch',location:r.GenLocInfo||null,reported:Number.isFinite(r.Date)?new Date(r.Date).toISOString():null,updated:null,url:phoenix}));
}
const sources=[['Tucson region · TransView',transview,pima],['Phoenix region · Phoenix Fire',phoenix,maricopa]];
let cached,pending,last=0;
export async function getIncidents(){
 if(cached&&Date.now()-last<60000)return cached;
 if(pending)return pending;
 pending=Promise.all(sources.map(async ([name,url,load])=>{
 try{return {name,url,status:'available',events:await load()};}
 catch{return {name,url,status:'unavailable',events:[]};}
 })).then(groups=>{last=Date.now();cached={checked:new Date(last).toISOString(),groups};return cached;}).finally(()=>{pending=null;});return pending;
}
