import {test} from 'node:test';
import assert from 'node:assert/strict';
import {budgetSummary,demoData} from '../app/js/experience.js';
import {appendShared,parseShared,sharedTotal} from '../app/js/shared-data.js';
test('budget warnings at 80 and 100 percent',()=>{assert.equal(budgetSummary(10000,7999).status,'ok');assert.equal(budgetSummary(10000,8000).status,'near');assert.equal(budgetSummary(10000,10000).status,'over');assert.equal(budgetSummary(10000,11000).remaining,-1000);assert.equal(budgetSummary(0,100),null);});
test('demo returns independent example data',()=>{const a=demoData('2026-12-07'),b=demoData('2026-12-07');assert.ok(a.transactions.every(t=>t.date<='2026-12-07'));assert.ok(a.goals.length>0);a.transactions.length=0;assert.ok(b.transactions.length>0);});
test('shared append retries conflict and keeps concurrent contributions',async()=>{const d=parseShared(null);d.goals.push({id:'goal',name:'Trip',target:10000});let conflict=true;const client={read:async()=>({text:JSON.stringify(d),sha:'x'}),write:async(text)=>{if(conflict){conflict=false;d.deposits.push({id:'other',goalId:'goal',author:'other',amount:200});throw Object.assign(Error('conflict'),{code:'conflict'});}Object.assign(d,JSON.parse(text));}};const record={id:'mine',goalId:'goal',author:'me',amount:300};await appendShared(client,'deposits',record);await appendShared(client,'deposits',record);assert.equal(sharedTotal(d,'goal'),500);assert.equal(d.deposits.length,2);});
test('invalid shared file is rejected',()=>assert.throws(()=>parseShared('{"transactions":[]}')));
