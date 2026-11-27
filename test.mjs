import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomUUID,randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('inbound callback, scoped queue, retry, booking, withdrawal and restart',async t=>{
const dir=mkdtempSync(join(tmpdir(),'accident-desk-'));let child;
const root='http://127.0.0.1:15392', pt=randomBytes(24).toString('hex'),legal=randomBytes(24).toString('hex');
const env={...process.env,HOST:'127.0.0.1',PORT:'15392',INTAKE_MODE:'live',DATA_PATH:join(dir,'test.db'),DATA_KEY:randomBytes(32).toString('hex'),PT_KEY:pt,LEGAL_KEY:legal,FIRM_NAME:'Test Firm',FIRM_CONTACT:'test@example.invalid',ANTHROPIC_API_KEY:''};
async function launch(){child=spawn(process.execPath,['server.mjs'],{env});for(let i=0;i<80;i++){try{if((await fetch(root+'/healthz')).ok)return;}catch{}await delay(40);}throw Error('Startup failed');}
async function stop(){if(!child||child.exitCode!==null)return;const done=new Promise(resolve=>child.once('exit',resolve));child.kill();await done;child=null;}
t.after(async()=>{await stop();rmSync(dir,{recursive:true,force:true});});await launch();
const call=(p,b,token)=>fetch(root+'/api/'+p,{method:b?'POST':'GET',headers:{'content-type':'application/json',authorization:'Bearer '+(token||'')},body:b?JSON.stringify(b):undefined});
assert.equal((await call('queue')).status,401);
const options=(await (await call('config')).json()).options;
const body={batch:randomUUID(),receipt:randomBytes(32).toString('hex'),choices:['pt'],agreements:{pt:options.find(o=>o.r==='pt').consent},name:'Test',phone:'5205550100',county:'Pima',source:'community',q:{when:'7d',hurt:'yes',care:'none',counsel:'no',bogus:'x'}};
assert.equal((await call('request',{...body,agreements:{}})).status,400);
for(let i=0;i<2;i++)assert.equal((await call('request',body)).status,200);
await stop();await launch();
const rows=await (await call('queue',null,pt)).json();assert.equal(rows.length,1);assert.equal(rows[0].name,'Test');assert.equal(rows[0].tier,'Hot');assert.equal(rows[0].score,100);assert.deepEqual(rows[0].answers,{when:'7d',hurt:'yes',care:'none',counsel:'no'});assert.deepEqual(await (await call('queue',null,legal)).json(),[]);
assert.equal((await call('stage',{id:rows[0].id,status:'Booked'},legal)).status,409);
assert.equal((await call('stage',{id:rows[0].id,status:'Booked'},pt)).status,200);
assert.equal((await call('stage',{id:rows[0].id,status:'Consulted'},pt)).status,200);
assert.equal((await call('stage',{id:rows[0].id,status:'Bogus'},pt)).status,400);
assert.ok((await (await call('queue',null,pt)).json())[0].responded);
assert.equal((await (await call('brief',{},pt)).json()).mode,'Rules-based brief');
assert.equal((await call('withdraw',{receipt:body.receipt})).status,200);
const withdrawn=(await (await call('queue',null,pt)).json())[0];assert.equal(withdrawn.status,'Withdrawn');assert.equal(withdrawn.phone,undefined);assert.equal(withdrawn.tier,null);
assert.equal((await call('stage',{id:rows[0].id,status:'New'},pt)).status,409);
assert.match(await (await fetch(root+'/county-crashes.csv')).text(),/88094/);
});
