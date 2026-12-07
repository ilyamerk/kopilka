import { MAX_AMOUNT } from './logic.js';
const EMPTY = () => ({app:'moneta-shared',version:1,goals:[],deposits:[]});
const validAmount = n => Number.isSafeInteger(n) && n > 0 && n <= MAX_AMOUNT;
export function parseShared(text) {
  if (text === null) return EMPTY();
  const d = JSON.parse(text);
  if(d?.app !== 'moneta-shared' || d.version !== 1 || !Array.isArray(d.goals) || !Array.isArray(d.deposits)) throw Error('Файл общих накоплений не распознан');
  if(!d.goals.every(g => g && typeof g.id==='string' && typeof g.name==='string' && validAmount(g.target)) || !d.deposits.every(p=>p && typeof p.id==='string' && typeof p.goalId==='string' && typeof p.author==='string' && validAmount(p.amount))) throw Error('Файл общих накоплений повреждён');
  return d;
}
export function sharedTotal(d,id) { return d.deposits.filter(p=>p.goalId===id).reduce((s,p)=>s+p.amount,0); }
export async function appendShared(client, collection, record) {
  if (!['goals','deposits'].includes(collection)) throw Error('Неверный тип записи');
  for(let i=0;i<4;i++){
    const remote=await client.read(), d=parseShared(remote.text);
    if(d[collection].some(r=>r.id===record.id)) return d;
    if(collection==='deposits' && !d.goals.some(g=>g.id===record.goalId)) throw Error('Цель не найдена');
    d[collection].push(record);
    try { await client.write(JSON.stringify(d,null,2),remote.sha,'MONETA: shared savings'); return d; }
    catch(e){if(e.code!=='conflict' || i===3)throw e;}
  }
}
