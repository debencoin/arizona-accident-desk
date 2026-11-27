const panel=document.querySelector('#incident-list');
const localTime=value=>new Date(value).toLocaleString('en-US',{timeZone:'America/Phoenix',dateStyle:'short',timeStyle:'short'});
function element(tag,text){const node=document.createElement(tag);node.textContent=text;return node;}
async function refresh(){
 try{
 const response=await fetch('/api/incidents');if(!response.ok)throw Error();
 const data=await response.json();const nodes=[element('p','Checked '+localTime(data.checked)+' Arizona time. Refreshes every minute while open.')];
 for(const group of data.groups){
 nodes.push(element('h3',group.name));
 if(group.status!=='available'){nodes.push(element('p','Source unavailable. Current count unknown.'));continue;}
 if(!group.events.length){nodes.push(element('p','No matching crash dispatches in this source response.'));continue;}
 for(const event of group.events){const row=element('div','');row.className='entry';
 const a=element('a',event.type);a.href=event.url;row.append(a,element('p',[event.location,event.area].filter(Boolean).join(' · ')),element('small',[event.reported?'Reported '+localTime(event.reported):'Report time unavailable',event.updated?'Updated '+localTime(event.updated):''].filter(Boolean).join(' · ')));nodes.push(row);}
 }panel.replaceChildren(...nodes);
 }catch{panel.replaceChildren(element('p','Unable to check the feeds. Please refresh.'));}
}
refresh();setInterval(()=>{if(!document.hidden)refresh();},60000);
