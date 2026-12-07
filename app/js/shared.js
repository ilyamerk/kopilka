// Совместные цели в отдельном приватном репозитории. Только общие записи.
import { formatMoney, MAX_AMOUNT, newId, normalizeRepo, isToken, parseAmount, todayISO } from './logic.js';
import { createGitHubClient } from './sync.js';
import { state, saveSettings } from './state.js';
import { $, html, openSheet, closeSheet, toast } from './ui.js';
import { isDemo } from './experience.js';
import { appendShared, parseShared, sharedTotal } from './shared-data.js';
const FILE = 'shared-goals.json';
function clientFor(cfg) {
  if(!cfg || cfg.repo.toLowerCase()===state.settings.sync?.repo.toLowerCase()) throw Error('Для совместных целей используй отдельный приватный репозиторий');
  return createGitHubClient({...cfg,path:FILE});
}
async function account(token) {
  const r=await fetch('https://api.github.com/user',{cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});
  if(!r.ok)throw Error('Не удалось проверить аккаунт GitHub');
  const u=await r.json(); if(!u.login)throw Error('Аккаунт GitHub не найден'); return u.login;
}
function error(body,e) {const el=$('.form-error',body); if(el)el.textContent=e.message || 'Ошибка соединения';}
function loading(body,on){for(const b of body.querySelectorAll('button'))b.disabled=on;}
function setup() {
  const body=openSheet('Копим вместе',html`
    <p>Создавай общие цели и пополняй их с разных устройств. Личные финансы остаются отдельно.</p>
    <ol class="steps"><li>Создай отдельный <a href="https://github.com/new" target="_blank" rel="noopener">приватный репозиторий</a> с README.</li><li>В настройках репозитория пригласи второго участника с правом записи. Он должен принять приглашение.</li><li>Каждый участник использует собственный токен GitHub с доступом на чтение и запись именно в этот репозиторий. Не передавайте токены друг другу.</li><li>На обоих устройствах введи одинаковое имя репозитория и свой токен.</li></ol>
    <p class="note">Если GitHub не позволяет выдать ограниченный токен приглашённому участнику, не используй токен с доступом ко всем личным репозиториям. Настрой права в подходящем репозитории организации.</p>
    <form id="sharedSetup"><label class="field"><span>Репозиторий</span><input class="input" name="repo" required placeholder="логин/moneta-shared"></label><label class="field"><span>Личный токен</span><input class="input" name="token" type="password" required autocomplete="off"></label><p class="form-error" role="alert"></p><button type="submit" class="btn primary block">Подключить</button></form>`);
  const form=$('#sharedSetup',body);
  form.onsubmit=async e=>{e.preventDefault(); loading(body,true);try{
    const repo=normalizeRepo(form.elements.repo.value), token=form.elements.token.value.trim();
    if(!repo || !isToken(token))throw Error('Проверь репозиторий и токен');
    const cfg={repo,token}, client=clientFor(cfg); await client.checkRepo(); cfg.author=await account(token);
    const remote=await client.read(), d=parseShared(remote.text);
    if(remote.text===null){try{await client.write(JSON.stringify(d,null,2),remote.sha,'MONETA: initialize shared goals');}catch(e){if(e.code!=='conflict')throw e;parseShared((await client.read()).text);}}
    if(!body.isConnected)return; await saveSettings({shared:cfg}); if(body.isConnected)openShared();
  }catch(e){error(body,e);loading(body,false);}};
}
export async function openShared() {
  if(isDemo)return;
  const cfg=state.settings.shared; if(!cfg)return setup();
  const body=openSheet('Совместные накопления',html`<p class="muted">Загружаем общие цели…</p><p class="form-error" role="alert"></p><button class="btn block" data-refresh>Обновить</button><button class="btn block" data-disconnect>Отключить</button>`);
  body.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('refresh'in b.dataset)openShared();if('disconnect'in b.dataset){await saveSettings({shared:null});closeSheet();}};
  try {
    const client=clientFor(cfg);await client.checkRepo();const remote=await client.read(),d=parseShared(remote.text); if(!body.isConnected)return;
    const screen=openSheet('Совместные накопления',html`
      <div class="shared-heading"><span>Ты: <b>@${cfg.author}</b></span><button type="button" class="btn" data-refresh>Обновить ↻</button></div>
      ${d.goals.length ? d.goals.map(g=>{
        const total=sharedTotal(d,g.id), contributions=d.deposits.filter(p=>p.goalId===g.id), by=new Map();
        for(const p of contributions)by.set(p.author,(by.get(p.author)||0)+p.amount);
        return html`<section class="card shared-goal"><h2>${g.name}</h2><div class="budget-amount num">${formatMoney(total)}</div><p class="muted small">из ${formatMoney(g.target)} · осталось ${formatMoney(Math.max(0,g.target-total))}</p><div class="budget-track"><i style="width:${Math.min(100,total/g.target*100)}%"></i></div><div class="shared-people">${[...by].map(([author,amount])=>html`<div><span>@${author}</span><b>${formatMoney(amount)}</b></div>`)}</div><details><summary>История вкладов · ${contributions.length}</summary>${[...contributions].reverse().map(p=>html`<div class="shared-history"><span>@${p.author} · ${p.date}</span><b>+${formatMoney(p.amount)}</b></div>`)}</details><form data-deposit="${g.id}" class="shared-form"><label class="field"><span>Мой вклад, ₽</span><input name="amount" class="input" inputmode="decimal" required placeholder="1 000"></label><button class="btn primary" type="submit">Пополнить</button></form></section>`;
      }) : html`<p class="note">Пока нет общих целей. Создай первую!</p>`}
      <form id="sharedNew" class="card"><h2>Новая общая цель</h2><label class="field"><span>Название</span><input class="input" name="name" maxlength="60" required placeholder="Путешествие"></label><label class="field"><span>Целевая сумма, ₽</span><input class="input" name="amount" inputmode="decimal" required></label><button type="submit" class="btn primary block">Создать</button></form>
      <p class="form-error" role="alert"></p><p class="note">Записи сохраняются в общей базе сразу после отправки. Нажми «Обновить», чтобы увидеть новые вклады другого участника. Это учёт, не перевод денег.</p><button type="button" class="btn block" data-disconnect>Отключить общий доступ на этом устройстве</button>`);
    screen.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if('refresh'in b.dataset)openShared();if('disconnect'in b.dataset){await saveSettings({shared:null});closeSheet();}};
    screen.onsubmit=async e=>{e.preventDefault();const form=e.target;if(!form.matches('form'))return; const amount=parseAmount(form.elements.amount.value);
      if(!amount)return error(screen,new Error('Введи положительную сумму'));
      const id=newId(); loading(screen,true); try{
        await client.checkRepo();
        if(form.id==='sharedNew'){const name=form.elements.name.value.trim();if(!name)throw Error('Введи название');await appendShared(client,'goals',{id,name,target:amount});}
        else await appendShared(client,'deposits',{id,goalId:form.dataset.deposit,author:cfg.author,amount,date:todayISO()});
        if(screen.isConnected){toast('Сохранено');openShared();}
      }catch(e){error(screen,e);loading(screen,false);}
    };
  } catch(e){error(body,e);}
}
