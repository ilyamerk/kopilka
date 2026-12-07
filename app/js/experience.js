// Демо не читает и не записывает личное хранилище.
import { addDays, emptyData, formatMoney, goalLeft, isGoalDone, monthKey, newId, todayISO } from './logic.js';
import { html } from './ui.js';
export const isDemo = typeof location !== 'undefined' && new URLSearchParams(location.search).get('demo') === '1';
export const demoUrl = (tab = 'list') => location.pathname + '?demo=1&tab=' + tab;
export function demoData(today = todayISO()) {
  const d = emptyData();
  const day = n => today.slice(0,7) + '-' + String(Math.min(n, Number(today.slice(-2)))).padStart(2,'0');
  for (const [type, rub, cat, n, note] of [
    ['income', 65000, 'inc-salary', 1, 'Зарплата'], ['income', 8000, 'inc-side', 9, 'Подработка'],
    ['expense', 14000, 'exp-home', 2, 'Аренда'], ['expense', 4200, 'exp-food', 4, 'Продукты'],
    ['expense', 1800, 'exp-cafe', 5, 'Кафе'], ['expense', 1200, 'exp-transport', 6, 'Проезд'],
    ['expense', 2900, 'exp-clothes', 8, 'Одежда'], ['expense', 990, 'exp-subs', 10, 'Подписки'],
    ['expense', 3100, 'exp-food', 12, 'Продукты'], ['expense', 1700, 'exp-fun', 14, 'Кино'],
  ]) d.transactions.push({id:newId(),type,amount:rub*100,categoryId:cat,date:day(n),note,createdAt:Date.now(),updatedAt:Date.now()});
  for (const [name,emoji,target,saved,monthly] of [['Поездка к морю','✈️',60000,28000,8000],['Ноутбук','💻',90000,45000,10000]]) {
    d.goals.push({id:newId(),name,emoji,target:target*100,monthly:monthly*100,createdAt:Date.now(),updatedAt:Date.now(),deposits:[{id:newId(),amount:saved*100,date:addDays(today,-10),note:'Первый вклад',createdAt:Date.now()}]});
  }
  return d;
}
export function budgetSummary(limit, expense) {
  if (!Number.isSafeInteger(limit) || limit <= 0) return null;
  const remaining = limit - expense, ratio = expense / limit;
  return {remaining, ratio, percent:Math.min(100, Math.max(0, ratio*100)), status:ratio >= 1 ? 'over' : ratio >= .8 ? 'near' : 'ok'};
}
export function budgetCard(limit, expense) {
  const b = budgetSummary(limit, expense);
  return html`<section class="card budget-card"><div class="card-head"><h2>Лимит расходов</h2><button class="btn" type="button" data-action="budget">${b ? 'Изменить' : 'Установить'}</button></div>
  ${b ? html`<div class="budget-amount num">${formatMoney(Math.abs(b.remaining))}<small>${b.remaining < 0 ? ' сверх лимита' : ' осталось'}</small></div>
    <div class="budget-track ${b.status}" role="progressbar" aria-label="Использовано лимита" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(b.percent)}"><i style="width:${b.percent}%"></i></div>
    <div class="budget-meta"><span>${formatMoney(expense)} из ${formatMoney(limit)}</span><b>${Math.round(b.ratio*100)}%</b></div>
    ${b.status !== 'ok' ? html`<p class="budget-warning" role="status">${b.remaining < 0 ? 'Лимит превышен' : b.remaining === 0 ? 'Лимит исчерпан' : 'Уже использовано не менее 80% лимита'}</p>` : ''}` : html`<p class="note">Задай сумму на выбранный месяц, чтобы контролировать траты.</p>`}
    </section>`;
}
export function goalReminder(goals, enabled, today = todayISO()) {
  const pending = goals.filter(g => !isGoalDone(g) && !g.deposits.some(p => p.date > addDays(today,-7) && p.date <= today));
  if (!enabled || !pending.length) return '';
  const g = pending[0];
  return html`<div class="card goal-reminder"><div><b>Пора пополнить копилку</b><p>До цели «${g.name}» осталось ${formatMoney(goalLeft(g))}.</p></div><button class="btn" data-action="open-goal" data-id="${g.id}">Открыть</button></div>`;
}
