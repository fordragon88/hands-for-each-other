/* Hands for Each Other: simulator prototype. MIT licence.
   One page, no dependencies. See PROTOCOL.md for the message format. */
(() => {
'use strict';

// ---------------------------------------------------------------- constants
const PROTO = 'h4eo/0.1';
const HB_MS = 400;          // heartbeat period
const HB_TIMEOUT = 2000;    // no heartbeat for this long: the arm stops
const MOVE_TTL = 400;       // a jog command must be refreshed within this time
const STATE_MS = 100;       // how often the arm side reports its state
const SPEED = 20;           // table units per second at full speed
const STEP = 6;             // one step, in table units
const BOUNDS = { x0: 4, x1: 96, y0: 3, y1: 57 };
const BASE = { x: 50, y: -5 };
const GRIP_R = 6, ASSIST_R = 16;
const HAND = { x: 87, y: 30, r: 9 };
const TRAY = { x: 64, y: 4, w: 30, h: 15 };
const BUTTON = { x: 13, y: 36, r: 5 };
const HOME = { arm: { x: 50, y: 30 }, cup: { x: 24, y: 15 }, phone: { x: 36, y: 53 } };
const TASKS = ['handover', 'phone', 'button'];

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const inRect = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
const r2 = v => Math.round(v * 100) / 100;

// --------------------------------------------------------------------- i18n
const I18N = {
  en: {
    docTitle: 'Hands for Each Other: simulator prototype',
    title: 'Hands for Each Other',
    subtitle: 'Simulator prototype. One person operates a robot arm to help another person.',
    skip: 'Skip to arm controls',
    help: 'How to control',
    'help.keys': 'Keyboard: arrow keys or W A S D move the arm. A short press is one step, holding moves it continuously. G grips, R releases, P presses the button, Space does the obvious action, T tells you where the target is.',
    'help.mouse': 'Mouse, trackball or chin joystick: click a spot on the table and the arm goes there, or use the arrow buttons. Nothing needs dragging or holding.',
    'help.pad': 'Gamepad: the left stick or the D-pad moves the arm. A does the obvious action, X presses, Y releases, B halts the arm.',
    'help.stop': 'Stop: the person being helped has the STOP button (Escape on their keyboard). After a stop only they can allow the arm to move again.',
    sceneTitle: 'Table and robot arm',
    logTitle: 'What just happened',
    taskTitle: 'Task',
    'task.handover.name': '1. Hand over the cup',
    'task.phone.name': '2. Pick up the phone',
    'task.button.name': '3. Call the assistant',
    'task.handover.text': 'Grip the cup and release it in the person’s hand.',
    'task.phone.text': 'The phone fell on the floor. Grip it and release it on the bedside tray.',
    'task.button.text': 'Some help needs a person. The call button is out of the person’s reach: move the arm to it and press it to call their assistant.',
    'task.done': 'This task is done.',
    progress: 'Done: {n} of 3 tasks.',
    resetTask: 'Start this task again',
    resetAll: 'Start everything again',
    opTitle: 'Operator: arm controls',
    dpadTitle: 'Move the arm one step',
    'dir.ul': 'Up and left', 'dir.u': 'Up', 'dir.ur': 'Up and right', 'dir.l': 'Left', 'dir.r': 'Right',
    'dir.dl': 'Down and left', 'dir.d': 'Down', 'dir.dr': 'Down and right', 'dir.halt': 'Halt the arm',
    'act.grip': 'Grip (G)', 'act.release': 'Release (R)', 'act.press': 'Press (P)', 'act.hint': 'Where is the target? (T)',
    'opt.assist': 'Assist: the software finishes the approach when the arm is close',
    'opt.slow': 'Slow arm speed',
    personTitle: 'Person being helped',
    stop: 'STOP',
    clear: 'Allow the arm to move again',
    stopNote: 'Escape also stops the arm. After a stop only you can allow it to move again.',
    remoteStopNote: 'The STOP button is on their screen. Escape on your keyboard halts the arm.',
    connTitle: 'Connection',
    'mode.legend': 'Where are the two people?',
    'mode.solo': 'Both on this screen',
    'mode.windows': 'Two windows on this computer',
    'mode.devices': 'Two devices over the internet',
    'role.legend': 'Who is at this screen?',
    'role.operator': 'Operator',
    'role.person': 'Person being helped (the arm is here)',
    'solo.loss': 'Safety test: cut the connection',
    'win.openPerson': 'Open the second window: person being helped',
    'win.openOperator': 'Open the second window: operator',
    'rtc.invite': '1. Create an invitation code',
    'rtc.inviteOut': 'Invitation code: send it to the operator',
    'rtc.replyIn': '2. Paste the reply code from the operator',
    'rtc.connect': 'Connect',
    'rtc.inviteIn': '1. Paste the invitation code from the other person',
    'rtc.join': 'Make a reply code',
    'rtc.replyOut': '2. Reply code: send it back',
    'rtc.note': 'Experimental. The two browsers connect directly. No server stores anything.',
    'rtc.bad': 'This code is not valid. Copy it again, all of it.',
    'rtc.making': 'Preparing the code…',
    'rtc.ready': 'The code is ready. Send it to the other person.',
    copy: 'Copy', copied: 'Copied.',
    rec: 'Recording: off. This prototype records nothing.',
    foot: 'Early prototype for the project “Hands for Each Other: Peer-Operated Care Robots”. Open source, MIT licence. The arm is simulated: no real robot is connected.',
    'foot.protocol': 'Protocol draft', 'foot.readme': 'What works and what does not yet',
    'z.floor': 'floor', 'z.table': 'table', 'z.tray': 'bedside tray', 'z.hand': 'person’s hand', 'z.button': 'call button',
    'conn.solo': 'Both people are at this screen.',
    'conn.ok': 'Connected.',
    'conn.waitOp': 'Waiting for the operator.',
    'conn.waitPerson': 'Waiting for the person being helped.',
    'conn.codes': 'Not connected yet. Exchange the two codes below.',
    'conn.lost': 'Connection lost.',
    'banner.stopped': 'STOPPED by the person being helped. The arm will not move until they allow it.',
    'banner.lost': 'Connection lost. The arm has stopped.',
    'no.stopped': 'The arm is stopped. Only the person being helped can allow it to move.',
    'no.lost': 'No connection. The arm does not move.',
    'no.wait': 'Not connected yet.',
    'ev.gripped.cup': 'The arm grips the cup.',
    'ev.gripped.phone': 'The arm grips the phone.',
    'ev.released.cup': 'The cup is released here. It is not in the person’s hand yet.',
    'ev.released.phone': 'The phone is released here. It is not on the tray yet.',
    'ev.assist.cup': 'Assist: moving to the cup.',
    'ev.assist.phone': 'Assist: moving to the phone.',
    'ev.assist.button': 'Assist: moving to the call button.',
    'ev.gripMiss': 'Nothing to grip here. Move closer to the object.',
    'ev.pressMiss': 'The call button is not here. Move closer.',
    'ev.alreadyHolding': 'The arm is already holding something.',
    'ev.nothingHeld': 'The arm is not holding anything.',
    'ev.handsFull': 'Release the object first, then press.',
    'ev.pressed': 'The assistant is called again.',
    'ev.taskDone.handover': 'Done: the person has the cup.',
    'ev.taskDone.phone': 'Done: the phone is on the tray.',
    'ev.taskDone.button': 'Done: the assistant has been called.',
    'ev.stopped': 'STOP. The arm is stopped.',
    'ev.stopCleared': 'The person allows the arm to move again.',
    'ev.linkLost': 'Connection lost. The arm has stopped.',
    'ev.linkBack': 'The connection is back. The arm stays still until the operator moves it.',
    'ev.reset': 'Started again.',
    'ev.refused': 'The arm does not move now.',
    allDone: 'All three tasks are done for someone else.',
    'hint.cup': 'the cup', 'hint.phone': 'the phone', 'hint.hand': 'the person’s hand', 'hint.tray': 'the bedside tray', 'hint.button': 'the call button',
    'hint.steps': 'Next target: {name}. Steps: {dirs}.',
    'hint.reach': 'Next target: {name}. In reach: {act}.',
    'hint.wrong': 'The arm holds the wrong object. Release it first.',
    'hint.act.grip': 'grip with G', 'hint.act.release': 'release with R', 'hint.act.press': 'press with P',
    'hint.left': '{n} left', 'hint.right': '{n} right', 'hint.up': '{n} up', 'hint.down': '{n} down',
    'hint.holding.cup': 'Holding the cup.', 'hint.holding.phone': 'Holding the phone.', 'hint.holding.none': 'Holding nothing.'
  },
  ru: {
    docTitle: 'Руки друг для друга: прототип симулятора',
    title: 'Руки друг для друга',
    subtitle: 'Прототип симулятора. Один человек управляет роборукой, чтобы помочь другому.',
    skip: 'Перейти к управлению рукой',
    help: 'Как управлять',
    'help.keys': 'Клавиатура: стрелки или W A S D двигают руку. Короткое нажатие — один шаг, удержание — непрерывное движение. G — захват, R — отпустить, P — нажать кнопку, пробел — очевидное действие, T — подсказка, где цель.',
    'help.mouse': 'Мышь, трекбол или подбородочный джойстик: щёлкните по столу, и рука поедет туда, или пользуйтесь кнопками со стрелками. Ничего не нужно тянуть или удерживать.',
    'help.pad': 'Геймпад: левый стик или крестовина двигают руку. A — очевидное действие, X — нажать, Y — отпустить, B — остановить движение.',
    'help.stop': 'Стоп: кнопка СТОП у человека, которому помогают (Escape на его клавиатуре). После остановки только он может разрешить руке двигаться.',
    sceneTitle: 'Стол и роборука',
    logTitle: 'Что произошло',
    taskTitle: 'Задача',
    'task.handover.name': '1. Подать чашку',
    'task.phone.name': '2. Поднять телефон',
    'task.button.name': '3. Позвать помощника',
    'task.handover.text': 'Захватите чашку и отпустите её в руке человека.',
    'task.phone.text': 'Телефон упал на пол. Захватите его и отпустите на прикроватном столике.',
    'task.button.text': 'Иногда нужна помощь человека. Кнопка вызова вне досягаемости: подведите к ней руку и нажмите, чтобы позвать помощника.',
    'task.done': 'Эта задача выполнена.',
    progress: 'Выполнено задач: {n} из 3.',
    resetTask: 'Начать эту задачу заново',
    resetAll: 'Начать всё заново',
    opTitle: 'Оператор: управление рукой',
    dpadTitle: 'Сдвинуть руку на один шаг',
    'dir.ul': 'Вверх и влево', 'dir.u': 'Вверх', 'dir.ur': 'Вверх и вправо', 'dir.l': 'Влево', 'dir.r': 'Вправо',
    'dir.dl': 'Вниз и влево', 'dir.d': 'Вниз', 'dir.dr': 'Вниз и вправо', 'dir.halt': 'Остановить движение',
    'act.grip': 'Захват (G)', 'act.release': 'Отпустить (R)', 'act.press': 'Нажать (P)', 'act.hint': 'Где цель? (T)',
    'opt.assist': 'Помощь: программа сама завершает подход, когда рука рядом',
    'opt.slow': 'Медленная скорость руки',
    personTitle: 'Человек, которому помогают',
    stop: 'СТОП',
    clear: 'Разрешить руке двигаться',
    stopNote: 'Escape тоже останавливает руку. После остановки только вы можете разрешить ей двигаться.',
    remoteStopNote: 'Кнопка СТОП на его экране. Escape на вашей клавиатуре останавливает движение.',
    connTitle: 'Связь',
    'mode.legend': 'Где находятся два человека?',
    'mode.solo': 'Оба за этим экраном',
    'mode.windows': 'Два окна на этом компьютере',
    'mode.devices': 'Два устройства через интернет',
    'role.legend': 'Кто за этим экраном?',
    'role.operator': 'Оператор',
    'role.person': 'Человек, которому помогают (рука здесь)',
    'solo.loss': 'Проверка безопасности: оборвать связь',
    'win.openPerson': 'Открыть второе окно: человек, которому помогают',
    'win.openOperator': 'Открыть второе окно: оператор',
    'rtc.invite': '1. Создать код приглашения',
    'rtc.inviteOut': 'Код приглашения: отправьте его оператору',
    'rtc.replyIn': '2. Вставьте ответный код от оператора',
    'rtc.connect': 'Соединить',
    'rtc.inviteIn': '1. Вставьте код приглашения от другого человека',
    'rtc.join': 'Создать ответный код',
    'rtc.replyOut': '2. Ответный код: отправьте его обратно',
    'rtc.note': 'Экспериментально. Два браузера соединяются напрямую. Сервер ничего не хранит.',
    'rtc.bad': 'Код неверный. Скопируйте его заново, целиком.',
    'rtc.making': 'Готовлю код…',
    'rtc.ready': 'Код готов. Отправьте его другому человеку.',
    copy: 'Копировать', copied: 'Скопировано.',
    rec: 'Запись: выключена. Этот прототип ничего не записывает.',
    foot: 'Ранний прототип проекта «Hands for Each Other: Peer-Operated Care Robots». Открытый код, лицензия MIT. Рука симулируется: настоящий робот не подключён.',
    'foot.protocol': 'Черновик протокола', 'foot.readme': 'Что работает и что ещё нет',
    'z.floor': 'пол', 'z.table': 'стол', 'z.tray': 'прикроватный столик', 'z.hand': 'рука человека', 'z.button': 'кнопка вызова',
    'conn.solo': 'Оба человека за этим экраном.',
    'conn.ok': 'Связь есть.',
    'conn.waitOp': 'Жду оператора.',
    'conn.waitPerson': 'Жду человека, которому помогают.',
    'conn.codes': 'Связи пока нет. Обменяйтесь двумя кодами ниже.',
    'conn.lost': 'Связь потеряна.',
    'banner.stopped': 'СТОП от человека, которому помогают. Рука не двинется, пока он не разрешит.',
    'banner.lost': 'Связь потеряна. Рука остановилась.',
    'no.stopped': 'Рука остановлена. Разрешить движение может только человек, которому помогают.',
    'no.lost': 'Нет связи. Рука не двигается.',
    'no.wait': 'Связи пока нет.',
    'ev.gripped.cup': 'Рука захватила чашку.',
    'ev.gripped.phone': 'Рука захватила телефон.',
    'ev.released.cup': 'Чашка отпущена здесь. Она ещё не в руке человека.',
    'ev.released.phone': 'Телефон отпущен здесь. Он ещё не на столике.',
    'ev.assist.cup': 'Помощь: рука едет к чашке.',
    'ev.assist.phone': 'Помощь: рука едет к телефону.',
    'ev.assist.button': 'Помощь: рука едет к кнопке вызова.',
    'ev.gripMiss': 'Здесь нечего захватывать. Подведите руку ближе к предмету.',
    'ev.pressMiss': 'Кнопки вызова здесь нет. Подведите руку ближе.',
    'ev.alreadyHolding': 'Рука уже что-то держит.',
    'ev.nothingHeld': 'Рука ничего не держит.',
    'ev.handsFull': 'Сначала отпустите предмет, потом нажимайте.',
    'ev.pressed': 'Помощника позвали ещё раз.',
    'ev.taskDone.handover': 'Готово: чашка у человека.',
    'ev.taskDone.phone': 'Готово: телефон на столике.',
    'ev.taskDone.button': 'Готово: помощника позвали.',
    'ev.stopped': 'СТОП. Рука остановлена.',
    'ev.stopCleared': 'Человек разрешил руке двигаться.',
    'ev.linkLost': 'Связь потеряна. Рука остановилась.',
    'ev.linkBack': 'Связь вернулась. Рука стоит, пока оператор её не сдвинет.',
    'ev.reset': 'Начато заново.',
    'ev.refused': 'Сейчас рука не двигается.',
    allDone: 'Все три задачи выполнены для другого человека.',
    'hint.cup': 'чашка', 'hint.phone': 'телефон', 'hint.hand': 'рука человека', 'hint.tray': 'прикроватный столик', 'hint.button': 'кнопка вызова',
    'hint.steps': 'Цель: {name}. Шаги: {dirs}.',
    'hint.reach': 'Цель: {name}. В зоне досягаемости: {act}.',
    'hint.wrong': 'Рука держит не тот предмет. Сначала отпустите его.',
    'hint.act.grip': 'захват — G', 'hint.act.release': 'отпустить — R', 'hint.act.press': 'нажать — P',
    'hint.left': 'влево {n}', 'hint.right': 'вправо {n}', 'hint.up': 'вверх {n}', 'hint.down': 'вниз {n}',
    'hint.holding.cup': 'В захвате чашка.', 'hint.holding.phone': 'В захвате телефон.', 'hint.holding.none': 'В захвате пусто.'
  }
};
let lang = 'en';
// The page is in English. The Russian text is used only when the address ends with ?lang=ru

function t(key, vars) {
  const s = I18N[lang][key] ?? I18N.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m));
}
function applyI18n() {
  document.documentElement.lang = lang;
  document.title = t('docTitle');
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.getAttribute('data-i18n-aria'))); });
  uiSig = '';
}

// -------------------------------------------------------------------- robot
// The simulated arm. It lives on the side of the person being helped.
class Robot {
  constructor(onEvent) {
    this.onEvent = onEvent;
    this.lastHb = performance.now();
    this.hadOperator = false;
    this.w = null;
    this.reset('all');
  }
  reset(scope) {
    const old = this.w;
    if (scope === 'all' || !old) {
      this.w = {
        arm: { x: HOME.arm.x, y: HOME.arm.y, tx: null, ty: null, vx: 0, vy: 0, until: 0, holding: null, closed: false },
        cup: { ...HOME.cup }, phone: { ...HOME.phone }, pressed: false,
        task: old ? old.task : 'handover',
        done: { handover: false, phone: false, button: false },
        stopped: old ? old.stopped : false, linkLost: old ? old.linkLost : false,
        speed: old ? old.speed : 1, assist: old ? old.assist : true, queued: null
      };
      return;
    }
    const w = old, a = w.arm;
    this.clearMotion();
    if (w.task === 'handover') { if (a.holding === 'cup') { a.holding = null; a.closed = false; } w.cup = { ...HOME.cup }; w.done.handover = false; }
    if (w.task === 'phone') { if (a.holding === 'phone') { a.holding = null; a.closed = false; } w.phone = { ...HOME.phone }; w.done.phone = false; }
    if (w.task === 'button') { w.pressed = false; w.done.button = false; }
  }
  clearMotion() { const a = this.w.arm; a.tx = a.ty = null; a.vx = a.vy = 0; a.until = 0; this.w.queued = null; }
  nearest() {
    const a = this.w.arm; let best = null;
    for (const id of ['cup', 'phone']) { const d = dist(a, this.w[id]); if (!best || d < best.d) best = { id, d }; }
    return best;
  }
  handle(m, from) {
    if (!m || typeof m.t !== 'string') return;
    const w = this.w, a = w.arm, now = performance.now();
    switch (m.t) {
      case 'hb':
        if (from !== 'operator') return;
        this.lastHb = now; this.hadOperator = true;
        if (w.linkLost) { w.linkLost = false; this.onEvent('linkBack'); }
        return;
      case 'stop':
        if (from !== 'person') return;
        if (!w.stopped) { w.stopped = true; this.clearMotion(); this.onEvent('stopped'); }
        return;
      case 'stop.clear':
        if (from !== 'person') return;
        if (w.stopped) { w.stopped = false; this.onEvent('stopCleared'); }
        return;
      case 'task':
        if (TASKS.includes(m.id) && w.task !== m.id) { w.task = m.id; this.clearMotion(); this.onEvent('task'); }
        return;
      case 'reset': this.reset(m.scope === 'all' ? 'all' : 'task'); this.onEvent('reset'); return;
      case 'speed': w.speed = m.v === 0.5 ? 0.5 : 1; return;
      case 'assist': w.assist = !!m.on; return;
    }
    if (from !== 'operator') return;
    if (m.t === 'halt') { this.clearMotion(); return; }
    if (w.stopped || w.linkLost) { if (m.t !== 'move') this.onEvent('refused'); return; }
    switch (m.t) {
      case 'move': {
        const dx = clamp(Number(m.dx) || 0, -1, 1), dy = clamp(Number(m.dy) || 0, -1, 1);
        a.vx = dx; a.vy = dy; a.tx = a.ty = null; w.queued = null; a.until = now + MOVE_TTL;
        return;
      }
      case 'goto': {
        const x = Number(m.x), y = Number(m.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) return;
        a.tx = clamp(x, BOUNDS.x0, BOUNDS.x1); a.ty = clamp(y, BOUNDS.y0, BOUNDS.y1);
        a.vx = a.vy = 0; a.until = 0; w.queued = null;
        return;
      }
      case 'step': {
        // relative step: steps add up on the arm side, so a slow connection cannot lose them
        const dx = clamp(Math.round(Number(m.dx) || 0), -1, 1), dy = clamp(Math.round(Number(m.dy) || 0), -1, 1);
        const bx = a.tx == null ? a.x : a.tx, by = a.ty == null ? a.y : a.ty;
        a.tx = clamp(bx + dx * STEP, BOUNDS.x0, BOUNDS.x1); a.ty = clamp(by + dy * STEP, BOUNDS.y0, BOUNDS.y1);
        a.vx = a.vy = 0; a.until = 0; w.queued = null;
        return;
      }
      case 'grip': this.grip(); return;
      case 'release': this.release(); return;
      case 'press': this.press(); return;
      case 'act':
        if (a.holding) this.release();
        else if (dist(a, BUTTON) <= BUTTON.r + 1.5 || (w.task === 'button' && dist(a, BUTTON) <= ASSIST_R)) this.press();
        else this.grip();
        return;
    }
  }
  grip() {
    const w = this.w, a = w.arm;
    if (a.holding) { this.onEvent('alreadyHolding'); return; }
    const n = this.nearest();
    if (n && n.d <= GRIP_R) { a.holding = n.id; a.closed = true; this.onEvent('gripped', n.id); return; }
    if (w.assist && n && n.d <= ASSIST_R) {
      a.tx = w[n.id].x; a.ty = w[n.id].y; a.vx = a.vy = 0; a.until = 0; w.queued = 'grip';
      this.onEvent('assist', n.id); return;
    }
    this.onEvent('gripMiss');
  }
  release() {
    const w = this.w, a = w.arm;
    if (!a.holding) { this.onEvent('nothingHeld'); return; }
    const id = a.holding; a.holding = null; a.closed = false;
    w[id].x = a.x; w[id].y = a.y;
    if (id === 'cup' && dist(a, HAND) <= HAND.r) { w.done.handover = true; this.onEvent('taskDone', 'handover'); return; }
    if (id === 'phone' && inRect(a, TRAY)) { w.done.phone = true; this.onEvent('taskDone', 'phone'); return; }
    this.onEvent('released', id);
  }
  press() {
    const w = this.w, a = w.arm;
    if (a.holding) { this.onEvent('handsFull'); return; }
    const d = dist(a, BUTTON);
    if (d <= BUTTON.r + 1.5) {
      w.pressed = true;
      if (!w.done.button) { w.done.button = true; this.onEvent('taskDone', 'button'); } else this.onEvent('pressed');
      return;
    }
    if (w.assist && d <= ASSIST_R) {
      a.tx = BUTTON.x; a.ty = BUTTON.y; a.vx = a.vy = 0; a.until = 0; w.queued = 'press';
      this.onEvent('assist', 'button'); return;
    }
    this.onEvent('pressMiss');
  }
  tick(dt, now) {
    const w = this.w, a = w.arm;
    if (this.hadOperator && !w.linkLost && now - this.lastHb > HB_TIMEOUT) {
      w.linkLost = true; this.clearMotion(); this.onEvent('linkLost');
    }
    if (w.stopped || w.linkLost) return;
    const sp = SPEED * w.speed;
    if (a.tx != null) {
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy), step = sp * dt;
      if (d <= step) {
        a.x = a.tx; a.y = a.ty; a.tx = a.ty = null;
        const q = w.queued; w.queued = null;
        if (a.holding) { w[a.holding].x = a.x; w[a.holding].y = a.y; }
        if (q === 'grip') this.grip(); else if (q === 'press') this.press();
      } else { a.x += dx / d * step; a.y += dy / d * step; }
    } else if (now < a.until && (a.vx || a.vy)) {
      let vx = a.vx, vy = a.vy; const n = Math.hypot(vx, vy);
      if (n > 1) { vx /= n; vy /= n; }
      a.x = clamp(a.x + vx * sp * dt, BOUNDS.x0, BOUNDS.x1);
      a.y = clamp(a.y + vy * sp * dt, BOUNDS.y0, BOUNDS.y1);
    }
    if (a.holding) { w[a.holding].x = a.x; w[a.holding].y = a.y; }
  }
  snapshot() {
    const w = this.w, a = w.arm;
    return {
      t: 'state', p: PROTO,
      arm: { x: r2(a.x), y: r2(a.y), tx: a.tx == null ? null : r2(a.tx), ty: a.ty == null ? null : r2(a.ty), holding: a.holding, closed: a.closed },
      cup: { x: r2(w.cup.x), y: r2(w.cup.y) }, phone: { x: r2(w.phone.x), y: r2(w.phone.y) },
      pressed: w.pressed, task: w.task, done: { ...w.done },
      stopped: w.stopped, linkLost: w.linkLost, speed: w.speed, assist: w.assist
    };
  }
}

// --------------------------------------------------------------- transports
function makeLoopback() {
  const pair = { blocked: false };
  const mk = other => ({
    onmessage: null,
    send(m) {
      if (pair.blocked) return;
      const copy = JSON.parse(JSON.stringify(m));
      queueMicrotask(() => { const o = pair[other]; if (!pair.blocked && o.onmessage) o.onmessage(copy); });
    }
  });
  pair.a = mk('b'); pair.b = mk('a');
  return pair;
}
function makeChannelTransport(role) {
  const ch = new BroadcastChannel('h4eo-0.1');
  const tr = { onmessage: null, send(m) { ch.postMessage({ from: role, m }); }, close() { ch.close(); } };
  ch.onmessage = e => { const d = e.data; if (!d || d.from === role) return; if (tr.onmessage) tr.onmessage(d.m); };
  return tr;
}
function makeRtc(onStatus) {
  const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
  const tr = {
    pc, dc: null, onmessage: null,
    send(m) { if (tr.dc && tr.dc.readyState === 'open') tr.dc.send(JSON.stringify(m)); },
    close() { try { if (tr.dc) tr.dc.close(); } catch (e) { /* already closed */ } pc.close(); },
    bind(dc) {
      tr.dc = dc;
      dc.onopen = () => onStatus('open');
      dc.onclose = () => onStatus('closed');
      dc.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (err) { return; } if (tr.onmessage) tr.onmessage(m); };
    }
  };
  pc.ondatachannel = e => tr.bind(e.channel);
  pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) onStatus('closed'); };
  return tr;
}
function gathered(pc) {
  return new Promise(res => {
    if (pc.iceGatheringState === 'complete') return res();
    const done = () => { if (pc.iceGatheringState === 'complete') { pc.removeEventListener('icegatheringstatechange', done); res(); } };
    pc.addEventListener('icegatheringstatechange', done);
    setTimeout(res, 4000);
  });
}
const enc = d => btoa(unescape(encodeURIComponent(JSON.stringify({ type: d.type, sdp: d.sdp }))));
const dec = s => JSON.parse(decodeURIComponent(escape(atob(String(s).replace(/\s+/g, '')))));

// ---------------------------------------------------------------- app state
const app = {
  mode: 'solo', role: 'operator',
  robot: null, loop: null, transport: null, opSend: null,
  view: null, lastStateAt: 0, connected: false, remoteLost: false, rtcOpen: false,
  timers: []
};
const isOperator = () => app.mode === 'solo' || app.role === 'operator';
const isPerson = () => app.mode === 'solo' || app.role === 'person';
const IDLE = new Robot(() => {}).snapshot();
function currentState() { return app.robot ? app.robot.snapshot() : app.view; }

function teardown() {
  app.timers.forEach(clearInterval); app.timers = [];
  if (app.transport) { try { app.transport.close(); } catch (e) { /* ignore */ } }
  app.robot = null; app.loop = null; app.transport = null; app.opSend = null;
  app.view = null; app.connected = false; app.remoteLost = false; app.rtcOpen = false;
  held.clear(); jogging = false;
}

function wire(tr) {
  if (app.role === 'person') {
    tr.onmessage = m => {
      if (!m || typeof m.t !== 'string') return;
      if (!app.connected) { app.connected = true; uiSig = ''; }
      app.robot.handle(m, 'operator');
    };
  } else {
    tr.onmessage = m => {
      if (!m) return;
      if (m.t === 'state' && m.arm) {
        app.view = m; app.lastStateAt = performance.now();
        if (!app.connected) { app.connected = true; uiSig = ''; }
        if (app.remoteLost) { app.remoteLost = false; say(t('ev.linkBack')); }
      } else if (m.t === 'event') { showEvent(m.e, m.id); }
    };
    app.opSend = m => tr.send(m);
  }
}

function setup() {
  teardown();
  if (isPerson()) app.robot = new Robot(onRobotEvent);
  if (app.mode === 'solo') {
    const lb = makeLoopback(); app.loop = lb;
    lb.b.onmessage = m => app.robot.handle(m, 'operator');
    app.opSend = m => lb.a.send(m);
    app.robot.hadOperator = true; app.connected = true;
    lb.blocked = $('lossBox').checked;
  } else if (app.mode === 'windows') {
    app.transport = makeChannelTransport(app.role); wire(app.transport);
  }
  let last = performance.now();
  app.timers.push(setInterval(() => {
    const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000); last = now;
    if (app.robot) app.robot.tick(dt, now);
  }, 33));
  app.timers.push(setInterval(() => {
    if (app.robot && app.transport && app.mode !== 'solo') app.transport.send(app.robot.snapshot());
    if (!app.robot && app.connected && !app.remoteLost && performance.now() - app.lastStateAt > HB_TIMEOUT) {
      app.remoteLost = true; say(t('ev.linkLost'));
    }
  }, STATE_MS));
  app.timers.push(setInterval(() => { if (isOperator() && app.opSend) app.opSend({ t: 'hb' }); }, HB_MS));
  app.timers.push(setInterval(operatorInput, 100));
  document.body.classList.toggle('role-operator', app.mode !== 'solo' && app.role === 'operator');
  document.body.classList.toggle('role-person', app.mode !== 'solo' && app.role === 'person');
  $('roleSet').hidden = app.mode === 'solo';
  $('soloBox').hidden = app.mode !== 'solo';
  $('windowsBox').hidden = app.mode !== 'windows';
  $('devicesBox').hidden = app.mode !== 'devices';
  $('rtcPerson').hidden = app.role !== 'person';
  $('rtcOperator').hidden = app.role !== 'operator';
  const other = app.role === 'operator' ? 'person' : 'operator';
  const ow = $('otherWin');
  ow.href = location.pathname + '?mode=windows&role=' + other + '&lang=' + lang;
  ow.setAttribute('data-i18n', other === 'person' ? 'win.openPerson' : 'win.openOperator');
  ow.textContent = t(ow.getAttribute('data-i18n'));
  ['inviteOut', 'replyIn', 'inviteIn', 'replyOut'].forEach(id => { $(id).value = ''; });
  uiSig = '';
}

// ------------------------------------------------------------ announcements
function say(text) {
  if (!text) return;
  $('status').textContent = text;
  const log = $('log'), li = document.createElement('li');
  li.textContent = text; log.appendChild(li);
  while (log.children.length > 5) log.removeChild(log.firstChild);
}
function showEvent(name, id) {
  const key = id ? 'ev.' + name + '.' + id : 'ev.' + name;
  if (name === 'task') { const s = currentState(); if (app.robot && s) say(t('task.' + s.task + '.text')); return; }
  if (I18N.en[key]) say(t(key));
  if (name === 'taskDone') setTimeout(() => { const s = currentState(); if (s && TASKS.every(k => s.done[k])) say(t('allDone')); }, 350);
}
function onRobotEvent(name, id) {
  showEvent(name, id);
  if (app.transport && app.mode !== 'solo') app.transport.send({ t: 'event', e: name, id: id || null });
}

// --------------------------------------------------------- operator actions
function whyNot() {
  const s = currentState();
  if (!app.connected || !s) return 'no.wait';
  if (s.stopped) return 'no.stopped';
  if (s.linkLost || app.remoteLost) return 'no.lost';
  return '';
}
function canOperate() { return isOperator() && !!app.opSend && whyNot() === ''; }
function op(m) {
  if (!isOperator()) return false;
  if (!canOperate()) { if (m.t !== 'move') say(t(whyNot() || 'no.wait')); return false; }
  app.opSend(m); return true;
}
function nudge(dx, dy) { op({ t: 'step', dx, dy }); }
function shared(m) {
  if (app.robot) app.robot.handle(m, 'person');
  else if (app.opSend && app.connected) app.opSend(m);
}
function emergency(fromKeyboard) {
  if (isPerson()) {
    app.robot.handle({ t: 'stop' }, 'person');
    if (fromKeyboard) { $('clearBtn').disabled = false; $('clearBtn').focus(); }
  } else if (app.opSend) { app.opSend({ t: 'halt' }); }
}

// target hint, also used as the text description of the scene
function hint(s) {
  if (!s) return '';
  const a = s.arm;
  const hold = t('hint.holding.' + (a.holding || 'none'));
  if (s.done[s.task]) return hold + ' ' + t('task.done');
  let target, name, act, reach;
  if (s.task === 'button') {
    if (a.holding) return hold + ' ' + t('hint.wrong');
    target = BUTTON; name = 'button'; act = 'press'; reach = dist(a, BUTTON) <= BUTTON.r + 1.5;
  } else {
    const obj = s.task === 'handover' ? 'cup' : 'phone';
    if (a.holding && a.holding !== obj) return hold + ' ' + t('hint.wrong');
    if (a.holding === obj) {
      if (obj === 'cup') { target = HAND; name = 'hand'; reach = dist(a, HAND) <= HAND.r; }
      else { target = { x: TRAY.x + TRAY.w / 2, y: TRAY.y + TRAY.h / 2 }; name = 'tray'; reach = inRect(a, TRAY); }
      act = 'release';
    } else { target = s[obj]; name = obj; act = 'grip'; reach = dist(a, s[obj]) <= GRIP_R; }
  }
  if (reach) return hold + ' ' + t('hint.reach', { name: t('hint.' + name), act: t('hint.act.' + act) });
  const dx = target.x - a.x, dy = target.y - a.y;
  let nx = Math.round(Math.abs(dx) / STEP), ny = Math.round(Math.abs(dy) / STEP);
  if (!nx && !ny) { if (Math.abs(dx) >= Math.abs(dy)) nx = 1; else ny = 1; }
  const dirs = [];
  if (nx) dirs.push(t(dx < 0 ? 'hint.left' : 'hint.right', { n: nx }));
  if (ny) dirs.push(t(dy < 0 ? 'hint.up' : 'hint.down', { n: ny }));
  return hold + ' ' + t('hint.steps', { name: t('hint.' + name), dirs: dirs.join(', ') });
}

// -------------------------------------------------------------------- input
const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0]
};
const held = new Map();
let jogging = false;
let padPrev = [];

function typingTarget(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  if (tag === 'INPUT') return el.type !== 'checkbox';   // radios keep their arrow keys
  return tag === 'TEXTAREA' || tag === 'SELECT';
}
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') { e.preventDefault(); emergency(true); return; }
  if (typingTarget(e.target) || !isOperator()) return;
  const c = e.code;
  if (DIRS[c]) {
    e.preventDefault();
    if (!e.repeat && !held.has(c)) { held.set(c, performance.now()); nudge(DIRS[c][0], DIRS[c][1]); }
    return;
  }
  if (e.repeat) return;
  if (c === 'Space') {
    const tag = e.target.tagName;
    if (tag === 'BUTTON' || tag === 'A' || tag === 'SUMMARY' || tag === 'INPUT') return;
    e.preventDefault(); op({ t: 'act' }); return;
  }
  if (c === 'KeyG') op({ t: 'grip' });
  else if (c === 'KeyR') op({ t: 'release' });
  else if (c === 'KeyP') op({ t: 'press' });
  else if (c === 'KeyT') say(hint(currentState()));
});
function stopJog() { if (jogging) { if (app.opSend && canOperate()) app.opSend({ t: 'move', dx: 0, dy: 0 }); jogging = false; } }
document.addEventListener('keyup', e => { if (held.delete(e.code) && held.size === 0) stopJog(); });
window.addEventListener('blur', () => { held.clear(); stopJog(); });

function operatorInput() {
  if (!isOperator()) return;
  let vx = 0, vy = 0; const now = performance.now();
  for (const [k, t0] of held) if (now - t0 > 280) { vx += DIRS[k][0]; vy += DIRS[k][1]; }
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let pad = null;
  for (const p of pads) if (p && p.connected) { pad = p; break; }
  if (pad) {
    const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
    if (Math.abs(ax) > 0.3) vx += ax; if (Math.abs(ay) > 0.3) vy += ay;
    const b = i => !!(pad.buttons[i] && pad.buttons[i].pressed);
    if (b(12)) vy -= 1; if (b(13)) vy += 1; if (b(14)) vx -= 1; if (b(15)) vx += 1;
    const edge = i => b(i) && !padPrev[i];
    if (edge(0)) op({ t: 'act' });
    if (edge(1) && app.opSend) app.opSend({ t: 'halt' });
    if (edge(2)) op({ t: 'press' });
    if (edge(3)) op({ t: 'release' });
    padPrev = pad.buttons.map(x => !!(x && x.pressed));
  }
  if (vx || vy) { if (op({ t: 'move', dx: clamp(vx, -1, 1), dy: clamp(vy, -1, 1) })) jogging = true; }
  else stopJog();
}

function bindUi() {
  // D-pad: one click is one step; holding repeats
  document.querySelectorAll('.dpad [data-dir]').forEach(btn => {
    const [dx, dy] = btn.getAttribute('data-dir').split(',').map(Number);
    let rep = null, wait = null;
    const end = () => { clearTimeout(wait); clearInterval(rep); wait = rep = null; };
    btn.addEventListener('click', () => nudge(dx, dy));
    btn.addEventListener('pointerdown', () => { end(); wait = setTimeout(() => { rep = setInterval(() => nudge(dx, dy), 220); }, 450); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => btn.addEventListener(ev, end));
  });
  $('haltBtn').addEventListener('click', () => { if (app.opSend) app.opSend({ t: 'halt' }); });
  $('gripBtn').addEventListener('click', () => op({ t: 'grip' }));
  $('releaseBtn').addEventListener('click', () => op({ t: 'release' }));
  $('pressBtn').addEventListener('click', () => op({ t: 'press' }));
  $('hintBtn').addEventListener('click', () => say(hint(currentState())));
  $('assistBox').addEventListener('change', e => shared({ t: 'assist', on: e.target.checked }));
  $('slowBox').addEventListener('change', e => shared({ t: 'speed', v: e.target.checked ? 0.5 : 1 }));
  document.querySelectorAll('.task').forEach(b => b.addEventListener('click', () => shared({ t: 'task', id: b.getAttribute('data-task') })));
  $('resetTask').addEventListener('click', () => shared({ t: 'reset', scope: 'task' }));
  $('resetAll').addEventListener('click', () => shared({ t: 'reset', scope: 'all' }));
  $('stopBtn').addEventListener('click', () => { if (app.robot) app.robot.handle({ t: 'stop' }, 'person'); });
  $('clearBtn').addEventListener('click', () => { if (app.robot) app.robot.handle({ t: 'stop.clear' }, 'person'); });
  $('lossBox').addEventListener('change', e => { if (app.loop) app.loop.blocked = e.target.checked; });
  $('helpBtn').addEventListener('click', () => {
    const box = $('helpBox'); box.hidden = !box.hidden;
    $('helpBtn').setAttribute('aria-expanded', String(!box.hidden));
  });
  document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', () => { if (r.checked) { app.mode = r.value; setup(); } }));
  document.querySelectorAll('input[name=role]').forEach(r => r.addEventListener('change', () => { if (r.checked) { app.role = r.value; setup(); } }));
  // click on the table: the arm goes there
  $('scene').addEventListener('click', e => {
    const svg = $('scene'), pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const m = svg.getScreenCTM(); if (!m) return;
    const p = pt.matrixTransform(m.inverse());
    op({ t: 'goto', x: p.x, y: p.y });
  });
  document.querySelectorAll('.copy').forEach(b => b.addEventListener('click', async () => {
    const ta = $(b.getAttribute('data-copy'));
    try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.focus(); ta.select(); try { document.execCommand('copy'); } catch (err) { /* user copies by hand */ } }
    connNote(t('copied'));
  }));
  $('inviteBtn').addEventListener('click', rtcInvite);
  $('connectBtn').addEventListener('click', rtcAcceptReply);
  $('joinBtn').addEventListener('click', rtcJoin);
}
function setOtherWinText() { const ow = $('otherWin'); ow.textContent = t(ow.getAttribute('data-i18n')); }

// ------------------------------------------------------------------- WebRTC
let connNoteText = '';
function connNote(text) { connNoteText = text; uiSig = ''; }
function onRtcStatus(s) {
  app.rtcOpen = s === 'open';
  if (s === 'open') connNote('');
  uiSig = '';
}
async function rtcInvite() {
  try {
    if (app.transport) app.transport.close();
    app.connected = false;
    const tr = makeRtc(onRtcStatus); app.transport = tr;
    tr.bind(tr.pc.createDataChannel('h4eo'));
    wire(tr);
    connNote(t('rtc.making'));
    await tr.pc.setLocalDescription(await tr.pc.createOffer());
    await gathered(tr.pc);
    $('inviteOut').value = enc(tr.pc.localDescription);
    connNote(t('rtc.ready'));
  } catch (e) { connNote(t('rtc.bad')); }
}
async function rtcAcceptReply() {
  try {
    if (!app.transport || !app.transport.pc) throw new Error('no invitation');
    await app.transport.pc.setRemoteDescription(dec($('replyIn').value));
    connNote('');
  } catch (e) { connNote(t('rtc.bad')); }
}
async function rtcJoin() {
  try {
    const offer = dec($('inviteIn').value);
    if (app.transport) app.transport.close();
    app.connected = false; app.view = null;
    const tr = makeRtc(onRtcStatus); app.transport = tr;
    wire(tr);
    connNote(t('rtc.making'));
    await tr.pc.setRemoteDescription(offer);
    await tr.pc.setLocalDescription(await tr.pc.createAnswer());
    await gathered(tr.pc);
    $('replyOut').value = enc(tr.pc.localDescription);
    connNote(t('rtc.ready'));
  } catch (e) { connNote(t('rtc.bad')); }
}

// ---------------------------------------------------------------- rendering
const NS = 'http://www.w3.org/2000/svg';
const G = {};
function el(name, attrs, parent) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function buildScene() {
  const s = $('scene'); s.textContent = '';
  s.setAttribute('viewBox', '-2 -11 104 73');
  el('rect', { x: 0, y: 48, width: 100, height: 12, class: 'floor' }, s);
  el('rect', { x: 0, y: 0, width: 100, height: 48, rx: 1.5, class: 'table' }, s);
  const lab = (x, y, key, anchor) => el('text', { x, y, class: 'lab', 'text-anchor': anchor || 'start', 'data-i18n': key }, s);
  lab(1.5, 58.4, 'z.floor'); lab(1.5, 3.8, 'z.table');
  G.tray = el('rect', { x: TRAY.x, y: TRAY.y, width: TRAY.w, height: TRAY.h, rx: 1.5, class: 'zone' }, s);
  lab(TRAY.x + TRAY.w / 2, TRAY.y + 3.8, 'z.tray', 'middle');
  G.hand = el('circle', { cx: HAND.x, cy: HAND.y, r: HAND.r, class: 'zone' }, s);
  lab(HAND.x, HAND.y + HAND.r + 3.4, 'z.hand', 'middle');
  G.btnBase = el('circle', { cx: BUTTON.x, cy: BUTTON.y, r: BUTTON.r, class: 'btn-base' }, s);
  G.cap = el('circle', { cx: BUTTON.x, cy: BUTTON.y, r: 3.2, class: 'btn-cap' }, s);
  lab(BUTTON.x, BUTTON.y + BUTTON.r + 3.6, 'z.button', 'middle');
  G.cup = el('g', { class: 'obj' }, s);
  el('rect', { x: 3.2, y: -1, width: 3, height: 2, rx: 0.8, class: 'cup-h' }, G.cup);
  el('circle', { r: 4, class: 'cup' }, G.cup); el('circle', { r: 2.7, class: 'cup-in' }, G.cup);
  G.phone = el('g', { class: 'obj' }, s);
  el('rect', { x: -2.7, y: -4.8, width: 5.4, height: 9.6, rx: 1, class: 'phone' }, G.phone);
  el('rect', { x: -2, y: -3.8, width: 4, height: 6.6, rx: 0.4, class: 'phone-s' }, G.phone);
  G.ring = el('circle', { r: 6.4, class: 'ring' }, s);
  G.mark = el('g', { class: 'mark' }, s);
  el('line', { x1: -2, y1: 0, x2: 2, y2: 0 }, G.mark); el('line', { x1: 0, y1: -2, x2: 0, y2: 2 }, G.mark);
  G.arm = el('g', { class: 'arm' }, s);
  G.l1 = el('line', { class: 'link outer', x1: BASE.x, y1: BASE.y }, G.arm);
  G.l2 = el('line', { class: 'link inner', x1: BASE.x, y1: BASE.y }, G.arm);
  el('circle', { cx: BASE.x, cy: BASE.y, r: 3.6, class: 'joint' }, G.arm);
  G.grip = el('g', { class: 'grip' }, G.arm);
  el('circle', { r: 3.4, class: 'grip-c' }, G.grip);
  G.jawA = el('line', { y1: -2.4, y2: 2.4 }, G.grip); G.jawB = el('line', { y1: -2.4, y2: 2.4 }, G.grip);
}
function assistTarget(s) {
  const a = s.arm;
  if (!s.assist || a.holding) return null;
  const dc = dist(a, s.cup), dp = dist(a, s.phone), db = dist(a, BUTTON);
  const best = Math.min(dc, dp, db);
  if (best <= ASSIST_R) return best === dc ? s.cup : best === dp ? s.phone : BUTTON;
  return null;
}

function draw(s) {
  const a = s.arm;
  G.cup.setAttribute('transform', `translate(${s.cup.x} ${s.cup.y})`);
  G.phone.setAttribute('transform', `translate(${s.phone.x} ${s.phone.y})`);
  const mx = BASE.x + (a.x - BASE.x) * 0.55, my = BASE.y + (a.y - BASE.y) * 0.55;
  G.l1.setAttribute('x2', mx); G.l1.setAttribute('y2', my);
  G.l2.setAttribute('x2', a.x); G.l2.setAttribute('y2', a.y);
  G.grip.setAttribute('transform', `translate(${a.x} ${a.y})`);
  G.grip.classList.toggle('closed', !!a.closed);
  const jaw = a.closed ? 3.2 : 4.8;
  G.jawA.setAttribute('x1', -jaw); G.jawA.setAttribute('x2', -jaw);
  G.jawB.setAttribute('x1', jaw); G.jawB.setAttribute('x2', jaw);
  G.arm.classList.toggle('stopped', !!(s.stopped || s.linkLost));
  if (a.tx != null) { G.mark.removeAttribute('display'); G.mark.setAttribute('transform', `translate(${a.tx} ${a.ty})`); }
  else G.mark.setAttribute('display', 'none');
  G.cap.classList.toggle('lit', !!s.pressed);
  // ring: what the assist would take
  const ring = assistTarget(s);
  if (ring) { G.ring.removeAttribute('display'); G.ring.setAttribute('cx', ring.x); G.ring.setAttribute('cy', ring.y); }
  else G.ring.setAttribute('display', 'none');
  G.cup.classList.toggle('active', s.task === 'handover' && !s.done.handover);
  G.hand.classList.toggle('active', s.task === 'handover' && !s.done.handover);
  G.phone.classList.toggle('active', s.task === 'phone' && !s.done.phone);
  G.tray.classList.toggle('active', s.task === 'phone' && !s.done.phone);
  G.btnBase.classList.toggle('active', s.task === 'button' && !s.done.button);
}

let uiSig = '';
let lastHint = '', lastHintAt = 0;
function syncUi(s, now) {
  const can = canOperate();
  const sig = [lang, app.mode, app.role, s.task, s.done.handover, s.done.phone, s.done.button, s.stopped, s.linkLost,
    app.remoteLost, app.connected, app.rtcOpen, can, s.assist, s.speed, connNoteText].join('|');
  if (sig !== uiSig) {
    uiSig = sig;
    document.querySelectorAll('.task').forEach(b => {
      const id = b.getAttribute('data-task');
      b.setAttribute('aria-pressed', String(id === s.task));
      b.classList.toggle('done', !!s.done[id]);
    });
    $('taskText').textContent = t('task.' + s.task + '.text') + (s.done[s.task] ? ' ' + t('task.done') : '');
    $('progress').textContent = t('progress', { n: TASKS.filter(k => s.done[k]).length });
    const banner = $('banner');
    const lost = s.linkLost || app.remoteLost;
    const text = s.stopped ? t('banner.stopped') : lost ? t('banner.lost') : '';
    banner.classList.toggle('lost', !s.stopped && lost);
    if (banner.textContent !== text) banner.textContent = text;
    banner.hidden = !text;
    document.querySelectorAll('.op').forEach(b => { if (b.id !== 'haltBtn') b.disabled = !can; });
    $('opNote').textContent = can ? '' : t(whyNot() || 'no.wait');
    $('clearBtn').disabled = !s.stopped;
    $('assistBox').checked = !!s.assist;
    $('slowBox').checked = s.speed === 0.5;
    let cs;
    if (lost) cs = t('conn.lost');
    else if (app.mode === 'solo') cs = t('conn.solo');
    else if (app.connected) cs = t('conn.ok');
    else if (app.mode === 'devices' && !app.transport) cs = t('conn.codes');
    else cs = t(app.role === 'person' ? 'conn.waitOp' : 'conn.waitPerson');
    if (connNoteText) cs += ' ' + connNoteText;
    $('connStatus').textContent = cs;
  }
  if (now - lastHintAt > 400) {
    lastHintAt = now;
    const h = hint(s);
    if (h !== lastHint) { lastHint = h; $('sceneDesc').textContent = h; }
  }
}
let view3d;
function frame() {
  const s = currentState() || IDLE;
  if (!document.hidden) {
    if (view3d) {
      try {
        if (!view3d.draw(s, assistTarget(s), app.remoteLost)) draw(s);
      } catch (error) {
        console.warn('3D view unavailable', error);
        view3d.dispose();
        view3d = null;
      }
    }
    if (!view3d) draw(s);
  }
  syncUi(s, performance.now());
  requestAnimationFrame(frame);
}
// rendering also runs on a slow timer, so a window in the background still updates its text
setInterval(() => { const s = currentState() || IDLE; syncUi(s, performance.now()); }, 500);

// --------------------------------------------------------------------- boot
function boot() {
  const q = new URLSearchParams(location.search);
  if (['solo', 'windows', 'devices'].includes(q.get('mode'))) app.mode = q.get('mode');
  if (['operator', 'person'].includes(q.get('role'))) app.role = q.get('role');
  if (I18N[q.get('lang')]) lang = q.get('lang');
  document.querySelectorAll('input[name=mode]').forEach(r => { r.checked = r.value === app.mode; });
  document.querySelectorAll('input[name=role]').forEach(r => { r.checked = r.value === app.role; });
  buildScene(); bindUi(); setup(); applyI18n(); setOtherWinText();
  if (q.get('view') !== '2d' && location.protocol !== 'file:') {
    import('./scene3d.js').then(({ createView }) => {
      view3d = createView($('scene'), { BASE, HAND, TRAY, BUTTON, t,
        goto: (x, y) => op({ t: 'goto', x, y }) });
    }).catch(error => console.warn('3D view unavailable', error));
  }
  say(t('task.' + (currentState() || IDLE).task + '.text'));
  requestAnimationFrame(frame);
}
window.h4eo = { app, currentState, PROTO };
boot();
})();
