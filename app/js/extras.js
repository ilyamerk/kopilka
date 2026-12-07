import { amountToInput, monthTitle, parseAmount } from './logic.js';
import { state, saveSettings } from './state.js';
import { $, html, openSheet, closeSheet, toast } from './ui.js';
import { demoUrl } from './experience.js';
export function openWelcome() {
  const body = openSheet('Добро пожаловать в MONETA', html`
    <div class="welcome-intro"><img src="icons/mark.svg" alt="" width="50" height="50"><h3>Деньги под контролем.<br>Цели ближе.</h3><p>Три простых инструмента для твоего бюджета.</p></div>
    <div class="welcome-step"><b>01</b><div><strong>Финансы</strong><p>Записывай доходы и расходы, следи за лимитом.</p></div></div>
    <div class="welcome-step"><b>02</b><div><strong>Аналитика</strong><p>Смотри, куда уходят деньги и как меняются траты.</p></div></div>
    <div class="welcome-step"><b>03</b><div><strong>Накопления</strong><p>Создавай копилки для своих и общих целей.</p></div></div>
    <div class="sheet-actions"><button type="button" class="btn primary block" data-start>Начать</button><button type="button" class="btn block" data-demo>Попробовать на примере</button></div>`,
    {onClose: () => { if (!state.settings.welcomed) saveSettings({welcomed:true}).catch(()=>{}); }});
  $('[data-start]',body).onclick = async () => { await saveSettings({welcomed:true}); closeSheet(); };
  $('[data-demo]',body).onclick = async () => { await saveSettings({welcomed:true}); location.href = demoUrl(); };
}
export function openBudget() {
  const month = state.ui.month, current = state.settings.budgets?.[month];
  const body = openSheet('Лимит на ' + monthTitle(month).toLowerCase(), html`
    <form id="budgetForm" novalidate><label class="field"><span>Сколько планируешь потратить, ₽</span><input class="input" name="amount" inputmode="decimal" value="${current ? amountToInput(current) : ''}" placeholder="35 000"></label>
    <p class="note">Предупредим при 80% и при исчерпании лимита. У каждого месяца своя сумма.</p><p class="form-error" role="alert"></p>
    <button class="btn primary block" type="submit">Сохранить</button>
    ${current ? html`<button type="button" class="btn block" data-remove>Убрать лимит</button>` : ''}</form>`);
  const form = $('#budgetForm',body);
  const save = async amount => {const budgets = {...state.settings.budgets}; if (amount) budgets[month]=amount; else delete budgets[month]; await saveSettings({budgets}); closeSheet(); toast('Лимит обновлён');};
  form.onsubmit = async e => {e.preventDefault(); const amount = parseAmount(form.elements.amount.value); if (!amount) { $('.form-error',form).textContent='Введи положительную сумму'; return; } await save(amount);};
  const remove = $('[data-remove]',body); if(remove) remove.onclick = () => save(null);
}
export function openSafety() {
  openSheet('Безопасность и данные', html`
    <div class="safety-copy"><h3>Где хранятся записи?</h3><p>По умолчанию в базе браузера (IndexedDB) на этом устройстве. При очистке данных сайта они могут исчезнуть. При включённой синхронизации копия хранится в выбранном приватном репозитории GitHub.</p>
    <h3>Что делает PIN?</h3><p>Блокирует интерфейс при открытии и после сворачивания. Это не шифрование базы и не защита от человека с доступом к данным браузера. Токен синхронизации хранится локально, поэтому не передавай его другим.</p>
    <h3>Как сделать резервную копию?</h3><p>Настройки → Резервная копия → Сохранить копию. Сохрани файл в безопасном месте: он содержит финансовые записи в читаемом виде. Восстановление находится рядом.</p>
    <h3>Совместные копилки</h3><p>Для них нужен отдельный приватный репозиторий. Его участники видят общие цели и историю вкладов, но не личные операции. Все редакторы репозитория технически могут менять общий файл.</p>
    <h3>Настоящие деньги</h3><p>MONETA не банк: она не хранит деньги, не подключается к банковским счетам и не проводит платежи. Ты самостоятельно записываешь суммы.</p></div>`);
}
