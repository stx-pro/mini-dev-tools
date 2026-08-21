(() => {
  'use strict';

  const STORAGE_KEY = 'stxpro.dailyAuraCapture.v1';
  const SCHEMA_VERSION = '1.0.0';
  const EVALUATION_DAYS = [5, 10, 15, 20, 25, 30, 35, 40];
  const {
    cycleDay,
    cycleNumber,
    capturedWorkdays,
    archiveBlock,
    evaluationScore,
    readinessScore
  } = globalThis.DailyAuraCycle;
  const AUTHORITY_COLUMNS = [
    'record_id', 'schema_version', 'authority_level', 'record_type',
    'program_id', 'program_day', 'cycle_id', 'cycle_day',
    'six_day_capture', 'slot_code', 'captured_at_utc', 'local_date',
    'timezone', 'title', 'source_url', 'selected_text', 'note',
    'check_captured', 'check_reviewed', 'check_complete', 'route',
    'evaluation_usage', 'evaluation_focus', 'evaluation_reuse',
    'score_percent', 'status', 'archive_recommended'
  ];

  const today = localDate(new Date());
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'local';
  let state = loadState();
  let pendingImport = readCaptureFragment();
  let toastTimer;

  const elements = {
    programDay: document.querySelector('#program-day'),
    localDate: document.querySelector('#local-date'),
    cycleLabel: document.querySelector('#cycle-label'),
    captureDayCount: document.querySelector('#capture-day-count'),
    day30Score: document.querySelector('#day30-score'),
    dayFooter: document.querySelector('#day-footer'),
    routeButton: document.querySelector('#open-route'),
    routeDialog: document.querySelector('#route-dialog'),
    routeForm: document.querySelector('#route-form'),
    evaluationDialog: document.querySelector('#evaluation-dialog'),
    evaluationForm: document.querySelector('#evaluation-form'),
    evaluationStatus: document.querySelector('#evaluation-status'),
    archiveDialog: document.querySelector('#archive-dialog'),
    importBanner: document.querySelector('#import-banner'),
    importSummary: document.querySelector('#import-summary'),
    startDate: document.querySelector('#start-date'),
    installBookmarklet: document.querySelector('#install-bookmarklet'),
    toast: document.querySelector('#toast')
  };

  bindEvents();
  render();

  function defaultState() {
    return {
      version: SCHEMA_VERSION,
      startDate: today,
      records: [],
      routes: [],
      evaluations: [],
      archiveAcknowledged: []
    };
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return saved && saved.startDate ? { ...defaultState(), ...saved } : defaultState();
    } catch (error) {
      console.warn('Daily Aura Capture: local state could not be read.', error);
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function localDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function elapsedDay() {
    const start = new Date(`${state.startDate}T12:00:00`);
    const current = new Date(`${today}T12:00:00`);
    if (Number.isNaN(start.getTime())) return 1;
    return Math.max(1, Math.floor((current - start) / 86400000) + 1);
  }

  function id(prefix) {
    const suffix = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    return `${prefix}-${suffix}`;
  }

  function bindEvents() {
    document.querySelectorAll('.capture-row').forEach((form) => {
      form.addEventListener('submit', saveCapture);
    });

    elements.routeButton.addEventListener('click', () => elements.routeDialog.showModal());
    document.querySelector('#open-evaluation').addEventListener('click', openEvaluation);
    document.querySelector('#download-tsv').addEventListener('click', downloadAuthorityTsv);
    document.querySelector('#copy-tsv').addEventListener('click', () => copyText(authorityTsv(), 'Authority TSV copied.'));
    document.querySelector('#copy-bookmarklet').addEventListener('click', () => copyText(bookmarkletCode(), 'Bookmarklet code copied.'));
    document.querySelector('#dismiss-import').addEventListener('click', dismissImport);
    document.querySelector('#cancel-route').addEventListener('click', () => elements.routeDialog.close());
    document.querySelector('#cancel-evaluation').addEventListener('click', () => elements.evaluationDialog.close());
    document.querySelector('#save-start-date').addEventListener('click', saveStartDate);
    document.querySelector('#clear-local-data').addEventListener('click', clearLocalData);
    document.querySelector('#archive-export').addEventListener('click', acknowledgeArchive);

    elements.routeForm.addEventListener('submit', saveRoute);
    elements.evaluationForm.addEventListener('submit', saveEvaluation);

    document.querySelectorAll('#evaluation-form input[type="range"]').forEach((input) => {
      input.addEventListener('input', () => {
        document.querySelector(`output[for="${input.id}"]`).value = input.value;
      });
    });

  }

  function render() {
    const day = elapsedDay();
    const currentCycleDay = cycleDay(day);
    const workdays = capturedWorkdays(day);
    const cycle = cycleNumber(day);

    elements.programDay.textContent = `Day ${day}`;
    elements.localDate.textContent = today;
    elements.cycleLabel.textContent = `Cycle ${cycle} · Day ${currentCycleDay}`;
    elements.captureDayCount.textContent = `${workdays % 24 || (workdays ? 24 : 0)} / 24`;
    elements.day30Score.textContent = scoreLabel(day);
    elements.startDate.value = state.startDate;

    document.querySelectorAll('#day-footer li').forEach((item) => {
      item.classList.toggle('active', Number(item.dataset.cycleDay) === currentCycleDay);
    });
    elements.routeButton.classList.toggle('active', currentCycleDay === 7);
    elements.routeButton.setAttribute('aria-current', currentCycleDay === 7 ? 'step' : 'false');
    elements.routeButton.disabled = currentCycleDay !== 7;
    elements.routeButton.title = currentCycleDay === 7 ? 'Route the completed six-day capture' : 'Available on Day 7';

    renderForms(day, currentCycleDay);
    renderEvaluationStatus(day);
    renderImport();
    configureBookmarklet();
    schedulePrompts(day);
  }

  function renderForms(day, currentCycleDay) {
    document.querySelectorAll('.capture-row').forEach((form) => {
      const slot = form.dataset.slot;
      const record = state.records.find((item) => item.local_date === today && item.slot_code === slot);
      form.classList.toggle('is-saved', Boolean(record));
      form.querySelector('[name="title"]').value = record?.title || '';
      form.querySelector('[name="source_url"]').value = record?.source_url || '';
      form.querySelector('[name="note"]').value = record?.note || '';
      form.querySelector('[name="captured"]').checked = Boolean(record?.check_captured);
      form.querySelector('[name="reviewed"]').checked = Boolean(record?.check_reviewed);
      form.querySelector('[name="complete"]').checked = Boolean(record?.check_complete);
      form.querySelectorAll('input, textarea, button').forEach((control) => {
        control.disabled = currentCycleDay === 7;
      });
      form.querySelector('.save-slot').textContent = record ? `Update ${slot} H` : `Save ${slot} H`;
    });

    if (pendingImport && currentCycleDay !== 7) prefillImport(day);
  }

  function saveCapture(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const slot = form.dataset.slot;
    const data = new FormData(form);
    const day = elapsedDay();
    const existingIndex = state.records.findIndex((item) => item.local_date === today && item.slot_code === slot);
    const existing = state.records[existingIndex];
    const fromImport = pendingImport && pendingImport.slot === slot;
    const record = {
      record_id: existing?.record_id || id('CAP'),
      schema_version: SCHEMA_VERSION,
      authority_level: 'TOP',
      record_type: 'CAPTURE',
      program_id: `ACTION-${state.startDate}`,
      program_day: day,
      cycle_id: `CYCLE-${cycleNumber(day)}`,
      cycle_day: cycleDay(day),
      six_day_capture: cycleNumber(day),
      slot_code: slot,
      captured_at_utc: new Date().toISOString(),
      local_date: today,
      timezone,
      title: String(data.get('title') || '').trim(),
      source_url: String(data.get('source_url') || '').trim(),
      selected_text: fromImport ? pendingImport.selection : (existing?.selected_text || ''),
      note: String(data.get('note') || '').trim(),
      check_captured: data.has('captured'),
      check_reviewed: data.has('reviewed'),
      check_complete: data.has('complete'),
      route: '',
      evaluation_usage: '',
      evaluation_focus: '',
      evaluation_reuse: '',
      score_percent: captureScore(data),
      status: data.has('complete') ? 'COMPLETE' : 'ACTIVE',
      archive_recommended: isArchiveDue(day) ? 'TRUE' : 'FALSE'
    };

    if (existingIndex >= 0) state.records[existingIndex] = record;
    else state.records.push(record);

    if (fromImport) dismissImport();
    saveState();
    render();
    showToast(`${slot} H capture saved locally.`);
  }

  function captureScore(formData) {
    const checked = ['captured', 'reviewed', 'complete'].filter((name) => formData.has(name)).length;
    return Math.round((checked / 3) * 100);
  }

  function saveRoute(event) {
    event.preventDefault();
    const data = new FormData(elements.routeForm);
    const route = data.get('route');
    if (!route) {
      showToast('Choose TEMP, LOG, or PERF first.');
      return;
    }
    const day = elapsedDay();
    const routeRecord = {
      record_id: id('ROUTE'),
      schema_version: SCHEMA_VERSION,
      authority_level: 'TOP',
      record_type: 'ROUTE',
      program_id: `ACTION-${state.startDate}`,
      program_day: day,
      cycle_id: `CYCLE-${cycleNumber(day)}`,
      cycle_day: cycleDay(day),
      six_day_capture: cycleNumber(day),
      slot_code: 'DAY7',
      captured_at_utc: new Date().toISOString(),
      local_date: today,
      timezone,
      title: `Day 7 route to ${route}`,
      source_url: '',
      selected_text: '',
      note: String(data.get('note') || '').trim(),
      check_captured: '',
      check_reviewed: '',
      check_complete: true,
      route,
      evaluation_usage: '',
      evaluation_focus: '',
      evaluation_reuse: '',
      score_percent: 100,
      status: 'ROUTED',
      archive_recommended: 'FALSE'
    };
    const existingIndex = state.routes.findIndex((item) => item.program_day === day);
    if (existingIndex >= 0) state.routes[existingIndex] = routeRecord;
    else state.routes.push(routeRecord);
    saveState();
    elements.routeForm.reset();
    elements.routeDialog.close();
    render();
    showToast(`Cycle routed to ${route}.`);
  }

  function openEvaluation() {
    const day = elapsedDay();
    const evaluation = state.evaluations.find((item) => item.program_day === day);
    if (evaluation) {
      ['usage', 'focus', 'reuse'].forEach((name) => {
        const input = elements.evaluationForm.elements[name];
        input.value = evaluation[`evaluation_${name}`];
        document.querySelector(`output[for="${input.id}"]`).value = input.value;
      });
      elements.evaluationForm.elements.note.value = evaluation.note || '';
    }
    elements.evaluationDialog.showModal();
  }

  function saveEvaluation(event) {
    event.preventDefault();
    const data = new FormData(elements.evaluationForm);
    const day = elapsedDay();
    const usage = Number(data.get('usage'));
    const focus = Number(data.get('focus'));
    const reuse = Number(data.get('reuse'));
    const score = evaluationScore(usage, focus, reuse);
    const evaluation = {
      record_id: id('EVAL'),
      schema_version: SCHEMA_VERSION,
      authority_level: 'TOP',
      record_type: 'EVALUATION',
      program_id: `ACTION-${state.startDate}`,
      program_day: day,
      cycle_id: `CYCLE-${cycleNumber(day)}`,
      cycle_day: cycleDay(day),
      six_day_capture: cycleNumber(day),
      slot_code: 'EVAL5',
      captured_at_utc: new Date().toISOString(),
      local_date: today,
      timezone,
      title: `Day ${day} data-usage evaluation`,
      source_url: '',
      selected_text: '',
      note: String(data.get('note') || '').trim(),
      check_captured: '',
      check_reviewed: '',
      check_complete: true,
      route: '',
      evaluation_usage: usage,
      evaluation_focus: focus,
      evaluation_reuse: reuse,
      score_percent: score,
      status: day === 30 ? 'DAY30_SCORE' : 'EVALUATED',
      archive_recommended: 'FALSE'
    };
    const existingIndex = state.evaluations.findIndex((item) => item.program_day === day);
    if (existingIndex >= 0) state.evaluations[existingIndex] = evaluation;
    else state.evaluations.push(evaluation);
    saveState();
    elements.evaluationDialog.close();
    render();
    showToast(`Evaluation saved at ${score}%.`);
  }

  function renderEvaluationStatus(day) {
    const due = EVALUATION_DAYS.includes(day);
    const current = state.evaluations.find((item) => item.program_day === day);
    const next = EVALUATION_DAYS.find((item) => item > day);
    const button = document.querySelector('#open-evaluation');
    button.disabled = !due && !current;
    button.title = due || current ? 'Open the current evaluation' : 'Available every 5 program days';
    if (current) {
      elements.evaluationStatus.textContent = `Day ${day} saved at ${current.score_percent}%.`;
    } else if (due) {
      elements.evaluationStatus.textContent = `Day ${day} evaluation is due now.`;
    } else if (next) {
      elements.evaluationStatus.textContent = `Next evaluation: Day ${next}.`;
    } else {
      elements.evaluationStatus.textContent = 'All scheduled six-week evaluations are available in the TSV.';
    }
  }

  function scoreLabel(day) {
    const score = readinessScore(state.evaluations, day);
    if (score === null) return 'Pending';
    return day >= 30 ? `${score}%` : `${score}% preview`;
  }

  function isArchiveDue(day) {
    const count = capturedWorkdays(day);
    const block = archiveBlock(count);
    return block > 0 && !state.archiveAcknowledged.includes(block);
  }

  function schedulePrompts(day) {
    window.setTimeout(() => {
      if (document.querySelector('dialog[open]')) return;
      const currentCycleDay = cycleDay(day);
      const routeExists = state.routes.some((item) => item.program_day === day);
      if (currentCycleDay === 7 && !routeExists) {
        elements.routeDialog.showModal();
        return;
      }

      if (isArchiveDue(day)) {
        elements.archiveDialog.showModal();
        return;
      }

      const evaluationExists = state.evaluations.some((item) => item.program_day === day);
      if (EVALUATION_DAYS.includes(day) && !evaluationExists) {
        openEvaluation();
      }
    }, 80);
  }

  function acknowledgeArchive() {
    const workdays = capturedWorkdays(elapsedDay());
    const block = archiveBlock(workdays);
    if (block > 0 && !state.archiveAcknowledged.includes(block)) state.archiveAcknowledged.push(block);
    saveState();
    downloadAuthorityTsv();
    elements.archiveDialog.close();
  }

  function authorityRows() {
    return [...state.records, ...state.routes, ...state.evaluations]
      .sort((a, b) => String(a.captured_at_utc).localeCompare(String(b.captured_at_utc)));
  }

  function authorityTsv() {
    const header = AUTHORITY_COLUMNS.join('\t');
    const rows = authorityRows().map((record) => AUTHORITY_COLUMNS.map((column) => tsvCell(record[column])).join('\t'));
    return [header, ...rows].join('\n');
  }

  function tsvCell(value) {
    if (value === true) return 'TRUE';
    if (value === false) return 'FALSE';
    if (value === null || value === undefined) return '';
    return String(value).replace(/[\t\r\n]+/g, ' ').trim();
  }

  function downloadAuthorityTsv() {
    const blob = new Blob([authorityTsv()], { type: 'text/tab-separated-values;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `daily-aura-authority-${today}.tsv`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    showToast('Authority TSV downloaded.');
  }

  async function copyText(value, successMessage) {
    try {
      await navigator.clipboard.writeText(value);
      showToast(successMessage);
    } catch (error) {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      showToast(successMessage);
    }
  }

  function configureBookmarklet() {
    elements.installBookmarklet.href = bookmarkletCode();
    elements.installBookmarklet.title = 'Drag STX Capture to the bookmarks bar';
  }

  function bookmarkletCode() {
    const dashboardUrl = new URL('./', window.location.href);
    dashboardUrl.hash = '';
    dashboardUrl.search = '';
    const destination = JSON.stringify(dashboardUrl.href);
    return `javascript:(()=>{const p={title:document.title,url:location.href,selection:String(getSelection?.()||'').slice(0,600),captured_at:new Date().toISOString()};window.open(${destination}+'#capture='+encodeURIComponent(JSON.stringify(p)),'stxpro-daily-capture','popup,width=960,height=760,noopener,noreferrer')})()`;
  }

  function readCaptureFragment() {
    if (!location.hash.startsWith('#capture=')) return null;
    try {
      const payload = JSON.parse(decodeURIComponent(location.hash.slice(9)));
      history.replaceState(null, '', `${location.pathname}${location.search}`);
      return {
        title: String(payload.title || '').slice(0, 140),
        url: safeHttpUrl(payload.url),
        selection: String(payload.selection || '').slice(0, 600),
        captured_at: String(payload.captured_at || new Date().toISOString()),
        slot: nearestSlot(new Date(payload.captured_at || Date.now()))
      };
    } catch (error) {
      console.warn('Daily Aura Capture: invalid bookmarklet payload.', error);
      return null;
    }
  }

  function safeHttpUrl(value) {
    try {
      const url = new URL(String(value || ''));
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function nearestSlot(date) {
    const hour = date.getHours();
    if (hour < 8) return '2400';
    if (hour < 16) return '0800';
    return '1600';
  }

  function prefillImport() {
    const form = document.querySelector(`.capture-row[data-slot="${pendingImport.slot}"]`);
    if (!form || form.classList.contains('is-saved')) return;
    form.elements.title.value = pendingImport.title;
    form.elements.source_url.value = pendingImport.url;
    form.elements.note.value = pendingImport.selection ? `Selected text: ${pendingImport.selection}` : '';
    form.elements.captured.checked = true;
  }

  function renderImport() {
    elements.importBanner.hidden = !pendingImport;
    if (!pendingImport) return;
    elements.importSummary.textContent = `${pendingImport.title || 'Untitled page'} → ${pendingImport.slot} H`;
  }

  function dismissImport() {
    pendingImport = null;
    elements.importBanner.hidden = true;
  }

  function saveStartDate() {
    const value = elements.startDate.value;
    if (!value) {
      showToast('Choose a valid start date.');
      return;
    }
    state.startDate = value;
    saveState();
    render();
    showToast('Program start date updated.');
  }

  function clearLocalData() {
    if (!confirm('Clear all Daily Aura records stored in this browser? Export first if you need a backup.')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = defaultState();
    render();
    showToast('Local Daily Aura data cleared.');
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.add('show');
    toastTimer = window.setTimeout(() => elements.toast.classList.remove('show'), 2600);
  }
})();
