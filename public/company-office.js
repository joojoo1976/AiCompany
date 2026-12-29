/* Company Office · live 3D/2D office for the AI Company Command Center. */
const OFFICIAL_DEPARTMENTS = [
  'AI-Operations', 'Content-Editorial', 'Executive', 'Finance', 'Global-Partnerships',
  'Legal-Compliance', 'Marketing', 'People-Talent', 'Production', 'Publishing',
  'Sales-Customer-Success', 'Technology',
];
const DEPT_COLORS = {
  'AI-Operations': '#38bdf8',
  'Content-Editorial': '#fb7185',
  'Executive': '#fbbf24',
  'Finance': '#34d399',
  'Global-Partnerships': '#c084fc',
  'Legal-Compliance': '#f97316',
  'Marketing': '#f472b6',
  'People-Talent': '#a3e635',
  'Production': '#2dd4bf',
  'Publishing': '#818cf8',
  'Sales-Customer-Success': '#facc15',
  'Technology': '#22d3ee',
};
/* The floor shows the 12 official departments. Employee profile department labels are
   mapped onto those official departments for layout only (no data is changed upstream). */
const DEPT_ALIASES = {
  'Operations': 'AI-Operations',
  'Compliance': 'Legal-Compliance',
  'Customer Success': 'Sales-Customer-Success',
  'Partnerships': 'Global-Partnerships',
  'People/HR': 'People-Talent',
  'Ad Agency': 'Marketing',
  'Science': 'Content-Editorial',
  '': 'Technology',
};

const STR = {
  en: {
    brand: 'AI Company', 'brand.sub': 'Command Center · Live Office', dashboard: 'Dashboard',
    langToggle: 'العربية', 'lang.title': 'Switch language',
    'status.connecting': 'Connecting…', 'status.syncing': 'Syncing…', 'status.updated': 'Updated',
    'status.syncIssue': 'Sync issue', 'status.online': 'Online', 'status.offline': 'Offline',
    'status.chainValid': 'Audit chain valid', 'status.chainInvalid': 'Audit chain invalid',
    'status.auditChain': 'Audit chain', 'status.dispatcherOn': 'Dispatcher running',
    'status.dispatcherOff': 'Dispatcher stopped', 'status.dispatcher': 'Dispatcher',
    'kpi.employees': 'Employees', 'kpi.departments': 'Departments', 'kpi.created': 'Tasks created',
    'kpi.completed': 'Completed', 'kpi.vetoes': 'Vetoes', 'kpi.audit': 'Audit events',
    'panel.title': 'Company floor', 'panel.subtitle': 'Live departments & teams',
    'panel.overview': 'Full floor', 'panel.departments': 'Departments',
    'panel.tasks': 'Live task statuses',
    'panel.mappingNote': 'Floor layout groups the 12 official departments; profile label aliases are mapped for display.',
    'panel.empty': 'Select a department to explore its team.', 'panel.load': 'task load',
    'panel.active': 'active', 'panel.noEmployees': 'No employees assigned',
    'panel.level': 'Level', 'panel.phase': 'Phase', 'panel.taskLoad': 'Task load',
    'panel.role': 'Role', 'panel.close': 'Close', 'panel.people': 'people', 'panel.person': 'person',
    'unit.employees': 'employees', 'unit.active': 'active',
    'view.2d': '2D map', 'view.3d': '3D office', 'view.unavailable': '3D unavailable on this device',
    'refresh.title': 'Refresh live data',
    'hint.3d': 'Drag to orbit · Scroll to zoom · Click a department or desk',
    'map.title': 'Company Office · 2D Map', 'map.sub': 'Live departments, people and task load',
    'map.fallback.webgl': 'WebGL unavailable — showing 2D map',
    'map.fallback.error': '3D renderer failed to start — showing 2D map',
    'map.commandCenter': 'Command Center', 'map.open3d': 'Open in 3D',
    'loading.title': 'Loading live office data…', 'loading.sub': 'Connecting to Command Center APIs',
    'dept.AI-Operations': 'AI Operations', 'dept.Content-Editorial': 'Content & Editorial',
    'dept.Executive': 'Executive', 'dept.Finance': 'Finance',
    'dept.Global-Partnerships': 'Global Partnerships', 'dept.Legal-Compliance': 'Legal & Compliance',
    'dept.Marketing': 'Marketing', 'dept.People-Talent': 'People & Talent',
    'dept.Production': 'Production', 'dept.Publishing': 'Publishing',
    'dept.Sales-Customer-Success': 'Sales & Customer Success', 'dept.Technology': 'Technology',
    'status.DRAFT': 'Draft', 'status.ANALYZING': 'Analyzing', 'status.IN_PROGRESS': 'In progress',
    'status.PENDING_APPROVAL': 'Pending approval', 'status.APPROVED': 'Approved',
    'status.COMPLETED': 'Completed', 'status.REJECTED': 'Rejected', 'status.VETOED': 'Vetoed',
    'status.UNKNOWN': 'Unknown',
  },
  ar: {
    brand: 'شركة الذكاء الاصطناعي', 'brand.sub': 'مركز القيادة · المكتب الحي', dashboard: 'لوحة التحكم',
    langToggle: 'English', 'lang.title': 'تبديل اللغة',
    'status.connecting': 'جارٍ الاتصال…', 'status.syncing': 'جارٍ التحديث…', 'status.updated': 'آخر تحديث',
    'status.syncIssue': 'تعذّر التحديث', 'status.online': 'متصل', 'status.offline': 'غير متصل',
    'status.chainValid': 'سلسلة التدقيق سليمة', 'status.chainInvalid': 'سلسلة التدقيق غير سليمة',
    'status.auditChain': 'سلسلة التدقيق', 'status.dispatcherOn': 'الموزع يعمل',
    'status.dispatcherOff': 'الموزع متوقف', 'status.dispatcher': 'الموزع',
    'kpi.employees': 'الموظفون', 'kpi.departments': 'الأقسام', 'kpi.created': 'المهام المنشأة',
    'kpi.completed': 'المكتملة', 'kpi.vetoes': 'الاعتراضات', 'kpi.audit': 'أحداث التدقيق',
    'panel.title': 'طابق الشركة', 'panel.subtitle': 'الأقسام والفرق المباشرة',
    'panel.overview': 'الطابق الكامل', 'panel.departments': 'الأقسام',
    'panel.tasks': 'حالة المهام المباشرة',
    'panel.mappingNote': 'يجمع مخطط الطابق الأقسام الرسمية الاثني عشر؛ وتُدمج أسماء ملفات التعريف المتقاربة للعرض فقط.',
    'panel.empty': 'اختر قسمًا لاستكشاف فريقه.', 'panel.load': 'حمل المهام',
    'panel.active': 'نشط', 'panel.noEmployees': 'لا يوجد موظفون في هذا القسم',
    'panel.level': 'المستوى', 'panel.phase': 'المرحلة', 'panel.taskLoad': 'حمل المهام',
    'panel.role': 'الدور', 'panel.close': 'إغلاق', 'panel.people': 'أشخاص', 'panel.person': 'شخص',
    'unit.employees': 'موظف', 'unit.active': 'نشط',
    'view.2d': 'خريطة 2D', 'view.3d': 'المكتب 3D', 'view.unavailable': '3D غير متاح على هذا الجهاز',
    'refresh.title': 'تحديث البيانات المباشرة',
    'hint.3d': 'اسحب للدوران · مرّر للتكبير · انقر قسمًا أو مكتبًا',
    'map.title': 'مكتب الشركة · خريطة 2D', 'map.sub': 'الأقسام والأشخاص وحمل المهام مباشرةً',
    'map.fallback.webgl': 'WebGL غير متاح — يتم عرض الخريطة الثنائية',
    'map.fallback.error': 'تعذّر تشغيل العرض ثلاثي الأبعاد — يتم عرض الخريطة الثنائية',
    'map.commandCenter': 'مركز القيادة', 'map.open3d': 'افتح في 3D',
    'loading.title': 'جارٍ تحميل بيانات المكتب المباشرة…', 'loading.sub': 'الاتصال بواجهات مركز القيادة',
    'dept.AI-Operations': 'عمليات الذكاء الاصطناعي', 'dept.Content-Editorial': 'المحتوى والتحرير',
    'dept.Executive': 'الإدارة التنفيذية', 'dept.Finance': 'المالية',
    'dept.Global-Partnerships': 'الشراكات العالمية', 'dept.Legal-Compliance': 'القانوني والامتثال',
    'dept.Marketing': 'التسويق', 'dept.People-Talent': 'الأفراد والمواهب',
    'dept.Production': 'الإنتاج', 'dept.Publishing': 'النشر',
    'dept.Sales-Customer-Success': 'المبيعات ونجاح العملاء', 'dept.Technology': 'التقنية',
    'status.DRAFT': 'مسودة', 'status.ANALYZING': 'قيد التحليل', 'status.IN_PROGRESS': 'قيد التنفيذ',
    'status.PENDING_APPROVAL': 'بانتظار الموافقة', 'status.APPROVED': 'معتمدة',
    'status.COMPLETED': 'مكتملة', 'status.REJECTED': 'مرفوضة', 'status.VETOED': 'معترض عليها',
    'status.UNKNOWN': 'غير معروفة',
  },
};

const state = {
  lang: 'en',
  mode: '3d',
  webglAvailable: false,
  webglReady: false,
  fallbackReason: '',
  health: null,
  metrics: null,
  employees: null,
  departments: null,
  employeesList: [],
  selectedDept: null,
  selectedEmployee: null,
  lastSync: null,
  syncErrors: 0,
  refreshing: false,
};

let threeRef = null;
let renderer = null, scene = null, camera = null, worldRoot = null;
let floorRoot = null, selectionRing = null, employeeRing = null;
let pickables = [], pulseObjects = [], spinObjects = [], zoneObjects = {}, employeeObjects = {}, employeeLabelSprites = [];
const cam = {
  target: null, desiredTarget: null, azimuth: Math.PI * 0.22, desiredAzimuth: Math.PI * 0.22,
  polar: 0.86, desiredPolar: 0.86, radius: 27.5, desiredRadius: 27.5, userZoomed: false,
};
const raycasterState = { hoverPending: false, lastX: 0, lastY: 0 };
const pointerState = { active: new Map(), dragDistance: 0, pinchStart: 0, pinchRadiusStart: 0 };

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function t(key) {
  const table = STR[state.lang] || STR.en;
  if (Object.prototype.hasOwnProperty.call(table, key)) return table[key];
  if (Object.prototype.hasOwnProperty.call(STR.en, key)) return STR.en[key];
  return key;
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
function localeTag() { return state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'; }
function fmtNum(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '—';
  return Number(value).toLocaleString(localeTag());
}
function fmtTime(date) {
  try {
    return date.toLocaleTimeString(state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch { return date.toISOString().slice(11, 19); }
}
function prettyId(id) {
  return String(id || '').split('\\').pop().replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
function employeeDisplayName(emp) {
  const name = String(emp?.name || emp?.id || 'Employee');
  if (name.length > 42 || name.startsWith('Facts:')) return prettyId(emp.id);
  return name;
}
function deptColor(id) { return DEPT_COLORS[id] || '#5eead4'; }
function deptName(id) {
  const key = `dept.${id}`;
  const value = t(key);
  return value === key ? String(id).replace(/[-_]/g, ' ') : value;
}
function officialDepartments() {
  const apiDeps = state.departments?.departments;
  if (Array.isArray(apiDeps) && apiDeps.length) {
    const ids = apiDeps.map((d) => (typeof d === 'string' ? d : d?.id || d?.name)).filter(Boolean);
    const unique = Array.from(new Set(ids));
    if (unique.length) return unique;
  }
  return OFFICIAL_DEPARTMENTS.slice();
}
function normalizeEmployees() {
  const raw = state.employees?.employees;
  const list = Array.isArray(raw) ? raw : [];
  state.employeesList = list.map((emp) => {
    const rawDept = String(emp.department ?? '').trim();
    let department;
    if (Object.prototype.hasOwnProperty.call(DEPT_ALIASES, rawDept)) department = DEPT_ALIASES[rawDept];
    else if (OFFICIAL_DEPARTMENTS.includes(rawDept)) department = rawDept;
    else department = 'AI-Operations';
    return { ...emp, rawDepartment: rawDept || 'Technology', department };
  });
  if (state.selectedDept && !officialDepartments().includes(state.selectedDept)) state.selectedDept = null;
  if (state.selectedEmployee && !state.employeesList.some((e) => e.id === state.selectedEmployee)) state.selectedEmployee = null;
}
function teamFor(deptId) {
  return state.employeesList.filter((emp) => emp.department === deptId);
}
function deptWorkload(deptId) { return Number(state.metrics?.department_workload?.[deptId] || 0); }
function deptActive(deptId) { return Number(state.metrics?.department_workload_active?.[deptId] || 0); }
function employeeLoad(emp) {
  const wl = state.metrics?.employee_workload;
  if (!wl || typeof wl !== 'object') return 0;
  const name = String(emp?.name || '').trim().toLowerCase();
  const id = String(emp?.id || '').trim().toLowerCase();
  let total = 0;
  for (const [key, value] of Object.entries(wl)) {
    const k = String(key).trim().toLowerCase();
    if (!k) continue;
    if (k === name || k === id || name.startsWith(k + ' ') || k.startsWith(name + ' ') || id === k.replace(/\s+/g, '-')) {
      total += Number(value) || 0;
    }
  }
  return total;
}
function normStatus(status) {
  return String(status || 'UNKNOWN').trim().toUpperCase().replace(/[\s-]+/g, '_');
}
function statusLabel(status) {
  const norm = normStatus(status);
  const key = `status.${norm}`;
  const value = t(key);
  return value === key ? String(status || t('status.UNKNOWN')) : value;
}
function statusClass(status) {
  const norm = normStatus(status);
  if (['COMPLETED', 'APPROVED'].includes(norm)) return 'st-COMPLETED';
  if (['ANALYZING', 'IN_PROGRESS', 'PENDING_APPROVAL'].includes(norm)) return 'st-ANALYZING';
  if (['REJECTED', 'VETOED'].includes(norm)) return 'st-REJECTED';
  if (norm === 'DRAFT') return 'st-DRAFT';
  return 'st-UNKNOWN';
}
function latestTasks() {
  const latest = state.metrics?.reconciliation?.latest_status_by_task;
  if (!latest || typeof latest !== 'object') return [];
  return Object.entries(latest).map(([id, status]) => ({ id, status: normStatus(status) }));
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.title = state.lang === 'ar' ? 'مكتب الشركة · مركز قيادة الذكاء الاصطناعي' : 'Company Office · AI Command Center';
  renderStaticText();
}
function renderStaticText() {
  $$('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });
  $$('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    if (!key) return;
    const value = t(key);
    el.title = value;
    el.setAttribute('aria-label', value);
  });
  const langBtn = $('#lang-btn');
  if (langBtn) {
    langBtn.textContent = t('langToggle');
    langBtn.title = t('lang.title');
    langBtn.setAttribute('aria-label', t('lang.title'));
  }
  const refreshBtn = $('#refresh-btn');
  if (refreshBtn) {
    refreshBtn.title = t('refresh.title');
    refreshBtn.setAttribute('aria-label', t('refresh.title'));
  }
  const panelToggle = $('#panel-toggle');
  if (panelToggle) {
    const expanded = !$('#side-panel')?.classList.contains('collapsed');
    panelToggle.setAttribute('aria-label', expanded ? 'Collapse panel' : 'Expand panel');
    panelToggle.title = expanded ? 'Collapse panel' : 'Expand panel';
  }
}

function renderStatus() {
  const health = state.health;
  const healthChip = $('#chip-health');
  if (healthChip) {
    const label = healthChip.querySelector('span:last-child');
    if (!health) {
      healthChip.className = 'status-chip';
      if (label) label.textContent = t('status.connecting');
    } else if (health.status === 'ok') {
      healthChip.className = 'status-chip ok';
      if (label) label.textContent = t('status.online');
    } else {
      healthChip.className = 'status-chip bad';
      if (label) label.textContent = t('status.offline');
    }
  }
  const chainChip = $('#chip-chain');
  if (chainChip) {
    const label = chainChip.querySelector('span:last-child');
    const valid = health?.audit_chain?.valid === true;
    if (!health) {
      chainChip.className = 'status-chip';
      if (label) label.textContent = t('status.auditChain');
    } else {
      chainChip.className = `status-chip ${valid ? 'ok' : 'bad'}`;
      if (label) label.textContent = valid ? t('status.chainValid') : t('status.chainInvalid');
    }
  }
  const dispatcherChip = $('#chip-dispatcher');
  if (dispatcherChip) {
    const label = dispatcherChip.querySelector('span:last-child');
    const running = health?.dispatcher?.running === true;
    if (!health) {
      dispatcherChip.className = 'status-chip';
      if (label) label.textContent = t('status.dispatcher');
    } else {
      dispatcherChip.className = `status-chip ${running ? 'ok' : 'warn'}`;
      if (label) label.textContent = running ? t('status.dispatcherOn') : t('status.dispatcherOff');
    }
  }
  const sync = $('#sync-pill');
  if (sync) {
    if (state.syncErrors > 0) {
      sync.textContent = `${t('status.syncIssue')} (${state.syncErrors})`;
      sync.classList.add('error');
    } else if (state.lastSync) {
      sync.textContent = `${t('status.updated')} ${fmtTime(state.lastSync)}`;
      sync.classList.remove('error');
    } else {
      sync.textContent = t('status.syncing');
      sync.classList.remove('error');
    }
  }
}

function renderKpis() {
  const metrics = state.metrics;
  const values = {
    employees: state.employeesList.length,
    departments: officialDepartments().length,
    created: metrics?.total_tasks_created,
    completed: metrics?.total_completed,
    vetoes: metrics?.total_vetoes,
    audit: metrics?.audit_events_count,
  };
  for (const [key, value] of Object.entries(values)) {
    const el = document.querySelector(`[data-kpi="${key}"]`);
    if (el) el.textContent = fmtNum(value);
  }
}

function renderPanel() {
  const deps = officialDepartments();
  const deptList = $('#dept-list');
  if (deptList) {
    deptList.innerHTML = deps.map((id) => {
      const team = teamFor(id);
      const active = deptActive(id);
      const selected = state.selectedDept === id;
      return `<button class="dept-item ${selected ? 'is-selected' : ''}" type="button" data-dept="${esc(id)}" aria-pressed="${selected}">
        <span class="dept-dot" style="background:${deptColor(id)}"></span>
        <span class="dept-name">${esc(deptName(id))}</span>
        <span class="dept-count">${fmtNum(team.length)}</span>
        ${active > 0 ? `<span class="dept-hot" title="${esc(t('panel.active'))}">${fmtNum(active)}</span>` : ''}
      </button>`;
    }).join('');
  }
  const countHint = $('#dept-count-hint');
  if (countHint) countHint.textContent = fmtNum(deps.length);

  const selectedBox = $('#selected-box');
  if (selectedBox) {
    const id = state.selectedDept;
    if (!id) {
      selectedBox.innerHTML = `<p class="empty">${esc(t('panel.empty'))}</p>`;
    } else {
      const team = teamFor(id);
      const active = deptActive(id);
      const load = deptWorkload(id);
      const color = deptColor(id);
      let html = `<div class="sel-head">
        <div><h3>${esc(deptName(id))}</h3>
        <p class="meta">${fmtNum(team.length)} ${esc(t(team.length === 1 ? 'panel.person' : 'panel.people'))} · ${fmtNum(load)} ${esc(t('panel.load'))}${active > 0 ? ` · <span class="hot">${fmtNum(active)} ${esc(t('panel.active'))}</span>` : ''}</p></div>
        <span class="sel-dot" style="background:${color};color:${color}"></span></div>`;
      const selectedEmp = team.find((e) => e.id === state.selectedEmployee);
      if (selectedEmp) {
        const loadEmp = employeeLoad(selectedEmp);
        html += `<div class="emp-detail">
          <div class="emp-detail-head"><div><strong>${esc(employeeDisplayName(selectedEmp))}</strong><span>${esc(selectedEmp.role || '')}</span></div>
          <button type="button" data-clear-emp aria-label="${esc(t('panel.close'))}" title="${esc(t('panel.close'))}">×</button></div>
          <dl>
            <div><dt>${esc(t('panel.level'))}</dt><dd>${esc(selectedEmp.level || '—')}</dd></div>
            <div><dt>${esc(t('panel.phase'))}</dt><dd>${esc(selectedEmp.phase || '—')}</dd></div>
            <div><dt>${esc(t('panel.taskLoad'))}</dt><dd>${fmtNum(loadEmp)}</dd></div>
          </dl>
          ${selectedEmp.subagent ? `<p class="mono">${esc(selectedEmp.subagent)}</p>` : ''}
        </div>`;
      }
      if (!team.length) {
        html += `<p class="empty">${esc(t('panel.noEmployees'))}</p>`;
      } else {
        html += `<div class="team-grid">${team.map((emp) => {
          const isActive = state.selectedEmployee === emp.id;
          const loadEmp = employeeLoad(emp);
          return `<button type="button" class="emp-chip ${isActive ? 'is-active' : ''}" data-emp="${esc(emp.id)}" title="${esc(`${employeeDisplayName(emp)} — ${emp.role || ''} (${t('panel.taskLoad')}: ${loadEmp})`)}">
            <span class="emp-dot" style="background:${color}"></span>
            <span class="emp-name">${esc(employeeDisplayName(emp))}</span>
            <span class="emp-level">${esc(emp.level || '')}</span>
          </button>`;
        }).join('')}</div>`;
      }
      selectedBox.innerHTML = html;
    }
  }

  const tasks = latestTasks();
  const tasksList = $('#tasks-list');
  if (tasksList) {
    tasksList.innerHTML = tasks.length
      ? tasks.map((task) => `<div class="task-row"><span class="task-id" title="${esc(task.id)}">${esc(task.id)}</span><span class="status-pill ${statusClass(task.status)}">${esc(statusLabel(task.status))}</span></div>`).join('')
      : `<p class="empty">${esc(t('panel.empty'))}</p>`;
  }
  const tasksHint = $('#tasks-count-hint');
  if (tasksHint) tasksHint.textContent = fmtNum(tasks.length);
}

function render2D() {
  const cmd = $('#f2d-command');
  const grid = $('#f2d-grid');
  const metrics = state.metrics;
  const health = state.health;
  const tasks = latestTasks();
  const online = health?.status === 'ok';
  if (cmd) {
    cmd.innerHTML = `
      <div class="cmd-title"><span class="cmd-beacon" style="${online ? '' : 'background:#f87171;box-shadow:0 0 12px rgba(248,113,113,.8)'}"></span>${esc(t('map.commandCenter'))}</div>
      <span class="cmd-stat">${esc(t('status.online'))}: <b>${esc(health ? (online ? t('status.online') : t('status.offline')) : '—')}</b></span>
      <span class="cmd-stat">${esc(t('kpi.created'))}: <b>${esc(fmtNum(metrics?.total_tasks_created))}</b></span>
      <span class="cmd-stat">${esc(t('kpi.completed'))}: <b>${esc(fmtNum(metrics?.total_completed))}</b></span>
      <span class="cmd-stat">${esc(t('kpi.audit'))}: <b>${esc(fmtNum(metrics?.audit_events_count))}</b></span>
      <div class="f2d-tasks">${tasks.map((task) => `<span class="f2d-task"><span class="id">${esc(task.id)}</span><span class="status-pill ${statusClass(task.status)}">${esc(statusLabel(task.status))}</span></span>`).join('')}</div>`;
  }
  if (grid) {
    const deps = officialDepartments();
    grid.innerHTML = deps.map((id) => {
      const team = teamFor(id);
      const active = deptActive(id);
      const load = deptWorkload(id);
      const color = deptColor(id);
      const selected = state.selectedDept === id;
      const empChips = team.length
        ? team.map((emp) => `<span class="f2d-chip" title="${esc(`${emp.role || ''} · ${t('panel.taskLoad')}: ${employeeLoad(emp)}`)}">${esc(employeeDisplayName(emp))}</span>`).join('')
        : `<span class="f2d-empty">${esc(t('panel.noEmployees'))}</span>`;
      return `<article class="f2d-card ${selected ? 'is-selected' : ''}" data-f2d-dept="${esc(id)}" style="--c:${color}">
        <div class="f2d-card-top"><span class="dot"></span><h3>${esc(deptName(id))}</h3><span class="f2d-count">${fmtNum(team.length)}</span></div>
        <div class="f2d-meta"><span>${fmtNum(load)} ${esc(t('panel.load'))}</span>${active > 0 ? `<span class="hot">${fmtNum(active)} ${esc(t('panel.active'))}</span>` : ''}</div>
        <div class="f2d-people">${empChips}</div>
        <button type="button" class="f2d-open" data-open3d="${esc(id)}" ${state.webglAvailable ? '' : 'hidden'}>${esc(t('map.open3d'))} ↗</button>
      </article>`;
    }).join('');
  }
  const reason = $('#fallback-reason');
  if (reason) {
    reason.hidden = !state.fallbackReason;
    reason.textContent = state.fallbackReason ? t(state.fallbackReason) : '';
  }
}

function updateViewButton() {
  const btn = $('#view-btn');
  const label = $('#view-btn-label');
  if (!btn || !label) return;
  if (state.mode === '2d') {
    label.textContent = t('view.3d');
    btn.disabled = !state.webglAvailable;
    btn.title = state.webglAvailable ? t('view.3d') : t('view.unavailable');
  } else {
    label.textContent = t('view.2d');
    btn.disabled = false;
    btn.title = t('view.2d');
  }
  btn.setAttribute('aria-label', btn.title);
}

function setMode2D(reasonKey) {
  state.mode = '2d';
  if (reasonKey) state.fallbackReason = reasonKey;
  document.body.classList.add('mode-2d');
  const tooltip = $('#tooltip');
  if (tooltip) tooltip.hidden = true;
  render2D();
  updateViewButton();
}

function renderAll() {
  renderStaticText();
  renderStatus();
  renderKpis();
  renderPanel();
  render2D();
  updateViewButton();
  if (state.webglReady) {
    rebuildWorld();
    if (state.mode === '3d') updateSelectionRing();
  }
}

async function fetchJson(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function refreshData() {
  if (state.refreshing) return;
  state.refreshing = true;
  const btn = $('#refresh-btn');
  if (btn) btn.classList.add('is-loading');
  try {
    const urls = ['/api/health', '/api/metrics/summary', '/api/employees', '/api/departments'];
    const results = await Promise.allSettled(urls.map((u) => fetchJson(u)));
    let errors = 0;
    if (results[0].status === 'fulfilled') state.health = results[0].value; else errors++;
    if (results[1].status === 'fulfilled') state.metrics = results[1].value; else errors++;
    if (results[2].status === 'fulfilled') state.employees = results[2].value; else errors++;
    if (results[3].status === 'fulfilled') state.departments = results[3].value; else errors++;
    state.syncErrors = errors;
    state.lastSync = new Date();
    normalizeEmployees();
    document.body.classList.add('ready');
    renderAll();
  } finally {
    state.refreshing = false;
    if (btn) btn.classList.remove('is-loading');
  }
}

/* ---------------- 3D scene ---------------- */
let raycaster = null;

function hasWebGL() {
  try {
    if (!window.WebGLRenderingContext) return false;
    const probe = document.createElement('canvas');
    const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
    return Boolean(ctx);
  } catch { return false; }
}
function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  return {
    r: parseInt(full.slice(0, 2), 16) || 0,
    g: parseInt(full.slice(2, 4), 16) || 0,
    b: parseInt(full.slice(4, 6), 16) || 0,
  };
}
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function truncateText(ctx, text, maxWidth) {
  let value = String(text || '');
  if (ctx.measureText(value).width <= maxWidth) return value;
  const ellipsis = '…';
  while (value.length > 1 && ctx.measureText(value + ellipsis).width > maxWidth) value = value.slice(0, -1);
  return value + ellipsis;
}
function makeLabelSprite(THREE, title, subtitle, opts = {}) {
  const W = 512, H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const accent = opts.accent || '#5eead4';
  const rgb = hexToRgb(accent);
  const rtl = state.lang === 'ar';
  const pad = 16;
  ctx.clearRect(0, 0, W, H);
  roundRectPath(ctx, pad, pad * 0.7, W - pad * 2, H - pad * 1.4, 30);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(11,22,40,0.94)');
  grad.addColorStop(1, 'rgba(5,11,22,0.9)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},0.62)`;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(rtl ? W - 42 : 42, H / 2, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  const textCenter = rtl ? W / 2 - 10 : W / 2 + 10;
  const fontSize = opts.fontSize || 30;
  ctx.fillStyle = '#f4f9ff';
  ctx.font = `700 ${fontSize}px "Segoe UI", "Tahoma", "Arial", sans-serif`;
  ctx.fillText(truncateText(ctx, title, W - 140), textCenter, subtitle ? H * 0.4 : H * 0.5);
  if (subtitle) {
    ctx.fillStyle = 'rgba(184,208,235,0.92)';
    ctx.font = `500 ${Math.round(fontSize * 0.6)}px "Segoe UI", "Tahoma", "Arial", sans-serif`;
    ctx.fillText(truncateText(ctx, subtitle, W - 140), textCenter, H * 0.69);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  const sx = opts.scaleX || 3.5;
  const sy = opts.scaleY || 0.88;
  sprite.scale.set(sx * (W / 512), sy * (H / 128), 1);
  sprite.renderOrder = 30;
  return sprite;
}
function deskSlots(count) {
  if (count <= 0) return [];
  if (count === 1) return [[0, 0]];
  if (count === 2) return [[-0.65, 0], [0.65, 0]];
  if (count <= 4) return [[-0.66, -0.56], [0.66, -0.56], [-0.66, 0.56], [0.66, 0.56]];
  if (count <= 6) return [[-0.82, -0.58], [0, -0.58], [0.82, -0.58], [-0.82, 0.58], [0, 0.58], [0.82, 0.58]];
  const slots = [];
  for (const z of [-0.72, 0, 0.72]) for (const x of [-0.82, 0, 0.82]) slots.push([x, z]);
  return slots.slice(0, count);
}
function disposeGroup(root) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') obj.geometry.dispose();
    const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
    for (const mat of mats) {
      if (!mat) continue;
      for (const key of ['map', 'alphaMap', 'emissiveMap']) {
        if (mat[key] && typeof mat[key].dispose === 'function') mat[key].dispose();
      }
      if (typeof mat.dispose === 'function') mat.dispose();
    }
  });
}
function buildFloor(THREE) {
  const floorMat = new THREE.MeshStandardMaterial({ color: '#07101f', roughness: 0.93, metalness: 0.18 });
  const disk = new THREE.Mesh(new THREE.CircleGeometry(17.2, 96), floorMat);
  disk.rotation.x = -Math.PI / 2;
  disk.position.y = -0.02;
  disk.receiveShadow = true;
  floorRoot.add(disk);
  const ringMat = new THREE.LineBasicMaterial({ color: '#26415f', transparent: true, opacity: 0.42 });
  for (const radius of [3.2, 6.5, 9.6, 13.0, 16.2]) {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0.006, Math.sin(a) * radius));
    }
    floorRoot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat));
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const pts = [
      new THREE.Vector3(Math.cos(a) * 2.0, 0.006, Math.sin(a) * 2.0),
      new THREE.Vector3(Math.cos(a) * 16.2, 0.006, Math.sin(a) * 16.2),
    ];
    floorRoot.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: '#1a3049', transparent: true, opacity: 0.35 }),
    ));
  }
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(16.3, 16.58, 96),
    new THREE.MeshBasicMaterial({ color: '#5eead4', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.008;
  floorRoot.add(halo);
  const starPositions = [];
  for (let i = 0; i < 280; i++) {
    const radius = 19 + Math.random() * 22;
    const angle = Math.random() * Math.PI * 2;
    starPositions.push(Math.cos(angle) * radius, 2 + Math.random() * 24, Math.sin(angle) * radius);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
    color: '#8fd8ff', size: 0.11, transparent: true, opacity: 0.55, sizeAttenuation: true, depthWrite: false,
  }));
  stars.name = 'stars';
  floorRoot.add(stars);
}

function rebuildWorld() {
  if (!state.webglReady || !threeRef || !worldRoot) return;
  const THREE = threeRef;
  disposeGroup(worldRoot);
  worldRoot.clear();
  pickables = [];
  pulseObjects = [];
  spinObjects = [];
  zoneObjects = {};
  employeeObjects = {};
  employeeLabelSprites = [];
  const rtl = state.lang === 'ar';
  const deps = officialDepartments();
  const healthOk = state.health?.status === 'ok';
  const labelScale = window.innerWidth < 700 ? 1.3 : 1;
  const hubAccent = healthOk ? '#5eead4' : '#f87171';

  /* Central command hub */
  const hub = new THREE.Group();
  worldRoot.add(hub);
  const hubPedestalMat = new THREE.MeshStandardMaterial({
    color: '#0c1c31', roughness: 0.45, metalness: 0.55, emissive: '#0e7490', emissiveIntensity: 0.18,
  });
  const hubBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.72, 0.24, 48), hubPedestalMat);
  hubBase.position.y = 0.12;
  hubBase.receiveShadow = true;
  hubBase.castShadow = true;
  hubBase.userData = { type: 'hub' };
  hub.add(hubBase);
  pickables.push(hubBase);
  const hubTier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 1.02, 0.44, 40),
    new THREE.MeshStandardMaterial({ color: '#10263f', roughness: 0.4, metalness: 0.55, emissive: '#14b8a6', emissiveIntensity: 0.16 }),
  );
  hubTier.position.y = 0.46;
  hubTier.castShadow = true;
  hubTier.userData = { type: 'hub' };
  hub.add(hubTier);
  pickables.push(hubTier);
  const hubRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.84, 0.028, 10, 96),
    new THREE.MeshBasicMaterial({ color: hubAccent, transparent: true, opacity: 0.8, depthWrite: false }),
  );
  hubRing.rotation.x = Math.PI / 2;
  hubRing.position.y = 0.26;
  hub.add(hubRing);
  pulseObjects.push({ material: hubRing.material, prop: 'opacity', base: 0.62, amp: 0.26, speed: 1.6, phase: 0 });
  const hubCoreMat = new THREE.MeshStandardMaterial({
    color: '#e6fffb', emissive: hubAccent, emissiveIntensity: 2.0, roughness: 0.15, metalness: 0.1,
  });
  const hubCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 2), hubCoreMat);
  hubCore.name = 'hubCore';
  hubCore.position.y = 1.24;
  hubCore.castShadow = true;
  hub.add(hubCore);
  pulseObjects.push({ material: hubCoreMat, prop: 'emissiveIntensity', base: 1.7, amp: 0.9, speed: 2.3, phase: 0.5 });
  const orbit1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.014, 8, 72),
    new THREE.MeshBasicMaterial({ color: hubAccent, transparent: true, opacity: 0.55 }),
  );
  orbit1.position.y = 1.24;
  orbit1.rotation.x = Math.PI / 2.6;
  hub.add(orbit1);
  spinObjects.push({ obj: orbit1, axis: 'z', speed: 0.35 });
  const orbit2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.9, 0.012, 8, 72),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.45 }),
  );
  orbit2.position.y = 1.24;
  orbit2.rotation.x = Math.PI / 1.9;
  orbit2.rotation.y = 0.5;
  hub.add(orbit2);
  spinObjects.push({ obj: orbit2, axis: 'y', speed: -0.22 });
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.28, 4.2, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: hubAccent, transparent: true, opacity: 0.11, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  beam.position.y = 2.55;
  hub.add(beam);
  const hubLight = new THREE.PointLight(hubAccent, 22, 12, 2);
  hubLight.position.set(0, 1.5, 0);
  hub.add(hubLight);
  const hubLabel = makeLabelSprite(
    THREE,
    t('map.commandCenter'),
    `${healthOk ? t('status.online') : t('status.offline')} · ${fmtNum(state.metrics?.total_tasks_created)} ${t('kpi.created')}`,
    { accent: hubAccent, scaleX: 3.7 * labelScale, scaleY: 0.94 * labelScale, fontSize: 30 },
  );
  hubLabel.position.set(0, 2.75, 0);
  worldRoot.add(hubLabel);

  /* Department zones arranged around the hub */
  const ringRadius = 9.6;
  deps.forEach((deptId, idx) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / deps.length;
    const x = Math.cos(angle) * ringRadius;
    const z = Math.sin(angle) * ringRadius;
    const color = deptColor(deptId);
    const team = teamFor(deptId);
    const active = deptActive(deptId);
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    worldRoot.add(group);

    const glowMat = new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: active > 0 ? 0.15 : 0.06, side: THREE.DoubleSide, depthWrite: false,
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.01;
    group.add(glow);
    if (active > 0) pulseObjects.push({ material: glowMat, prop: 'opacity', base: 0.1, amp: 0.09, speed: 1.8, phase: idx * 0.6 });

    const baseColor = new THREE.Color(color).multiplyScalar(0.18).add(new THREE.Color('#0a1424'));
    const platMat = new THREE.MeshStandardMaterial({
      color: baseColor, roughness: 0.55, metalness: 0.35,
      emissive: new THREE.Color(color), emissiveIntensity: active > 0 ? 0.24 : 0.09,
    });
    const platform = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 2.9), platMat);
    platform.position.y = 0.08;
    platform.castShadow = true;
    platform.receiveShadow = true;
    platform.userData = { type: 'department', id: deptId };
    group.add(platform);
    pickables.push(platform);
    if (active > 0) pulseObjects.push({ material: platMat, prop: 'emissiveIntensity', base: 0.22, amp: 0.12, speed: 2.0, phase: idx });

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(2.9, 0.16, 2.9)),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.82 }),
    );
    edges.position.y = 0.08;
    group.add(edges);

    const pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 1.35, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, depthWrite: false }),
    );
    pin.position.y = 0.82;
    group.add(pin);

    const slots = deskSlots(team.length);
    team.forEach((emp, i) => {
      const [dx, dz] = slots[i] || [0, 0];
      const desk = new THREE.Group();
      desk.position.set(dx, 0.16, dz);
      const userData = { type: 'employee', id: emp.id, department: deptId };
      const deskMat = new THREE.MeshStandardMaterial({ color: '#1b2c45', roughness: 0.62, metalness: 0.3 });
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), deskMat);
      top.position.y = 0.04;
      top.castShadow = true;
      top.receiveShadow = true;
      top.userData = userData;
      desk.add(top);
      pickables.push(top);
      const screenMat = new THREE.MeshStandardMaterial({
        color: '#071426', emissive: new THREE.Color(color), emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.4,
      });
      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.025), screenMat);
      monitor.position.set(0, 0.16, -0.07);
      monitor.rotation.x = -0.12;
      monitor.castShadow = true;
      monitor.userData = userData;
      desk.add(monitor);
      pickables.push(monitor);
      const stand = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.12, 0.04),
        new THREE.MeshStandardMaterial({ color: '#16263c', roughness: 0.6 }),
      );
      stand.position.set(0, 0.09, -0.07);
      desk.add(stand);
      const chair = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.09, 0.05, 12),
        new THREE.MeshStandardMaterial({ color: '#0d1828', roughness: 0.8 }),
      );
      chair.position.set(0, 0.03, 0.24);
      desk.add(chair);
      const isActive = employeeLoad(emp) > 0;
      const avatarMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(color), emissive: new THREE.Color(color),
        emissiveIntensity: isActive ? 1.35 : 0.42, roughness: 0.35, metalness: 0.15,
      });
      const avatar = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), avatarMat);
      avatar.position.set(0, 0.26, 0.24);
      avatar.castShadow = true;
      avatar.userData = userData;
      desk.add(avatar);
      pickables.push(avatar);
      if (isActive) {
        const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.9 });
        const activeRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 24), ringMat);
        activeRing.rotation.x = Math.PI / 2;
        activeRing.position.set(0, 0.4, 0.24);
        desk.add(activeRing);
        pulseObjects.push({ material: ringMat, prop: 'opacity', base: 0.65, amp: 0.3, speed: 2.4, phase: i });
      }
      group.add(desk);
      employeeObjects[emp.id] = { position: new THREE.Vector3(x + dx, 0.62, z + dz), zoneId: deptId };
      const empLabel = makeLabelSprite(THREE, employeeDisplayName(emp), '', {
        accent: color, scaleX: 1.5, scaleY: 0.375, fontSize: 30,
      });
      empLabel.position.set(dx, 0.98, dz);
      empLabel.userData = { empId: emp.id, zoneId: deptId };
      empLabel.visible = false;
      group.add(empLabel);
      employeeLabelSprites.push(empLabel);
    });

    const subtitle = `${fmtNum(team.length)} ${t('unit.employees')}${active > 0 ? ` · ${fmtNum(active)} ${t('panel.active')}` : ''}`;
    const label = makeLabelSprite(THREE, deptName(deptId), subtitle, {
      accent: color, scaleX: 3.45 * labelScale, scaleY: 0.86 * labelScale, fontSize: 29,
    });
    label.position.set(x, 1.78, z);
    worldRoot.add(label);
    zoneObjects[deptId] = { position: new THREE.Vector3(x, 0.12, z), color, group };
  });
}

function updateSelectionRing() {
  if (!selectionRing) return;
  const dep = state.selectedDept && zoneObjects[state.selectedDept];
  if (dep) {
    selectionRing.visible = true;
    selectionRing.position.set(dep.position.x, 0.2, dep.position.z);
    selectionRing.material.color.set(dep.color);
  } else {
    selectionRing.visible = false;
  }
  const empObj = state.selectedEmployee && employeeObjects[state.selectedEmployee];
  if (empObj) {
    employeeRing.visible = true;
    employeeRing.position.set(empObj.position.x, 0.46, empObj.position.z);
    employeeRing.material.color.set(zoneObjects[empObj.zoneId]?.color || '#fbbf24');
  } else {
    employeeRing.visible = false;
  }
}

function selectDepartment(id, focus = true) {
  state.selectedDept = id || null;
  state.selectedEmployee = null;
  if (!id) {
    if (camera) {
      cam.desiredTarget.set(0, 0.25, 0);
      cam.desiredRadius = fitRadius();
      cam.desiredPolar = 0.86;
      cam.desiredAzimuth = Math.PI * 0.22;
      cam.userZoomed = false;
    }
  } else if (focus && camera) {
    const zone = zoneObjects[id];
    if (zone) {
      cam.desiredTarget.set(zone.position.x, 0.35, zone.position.z);
      cam.desiredRadius = 11.5;
      cam.desiredPolar = 0.9;
      cam.userZoomed = true;
    }
  }
  renderPanel();
  render2D();
  updateSelectionRing();
}
function selectEmployee(id) {
  const emp = state.employeesList.find((e) => e.id === id);
  if (!emp) return;
  state.selectedDept = emp.department;
  state.selectedEmployee = id;
  const obj = employeeObjects[id];
  if (obj && camera) {
    cam.desiredTarget.set(obj.position.x, 0.45, obj.position.z);
    cam.desiredRadius = 7.4;
    cam.desiredPolar = 0.95;
    cam.userZoomed = true;
  }
  renderPanel();
  render2D();
  updateSelectionRing();
}

function getPickData(clientX, clientY) {
  if (!threeRef || !camera || !renderer || !raycaster) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const ndc = new threeRef.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  return hits.length ? hits[0].object.userData : null;
}
function hideTooltip() {
  const tip = $('#tooltip');
  if (tip) tip.hidden = true;
}
function handleHover() {
  if (state.mode !== '3d' || !renderer) return;
  const data = getPickData(raycasterState.lastX, raycasterState.lastY);
  const tip = $('#tooltip');
  if (!data || !tip) {
    hideTooltip();
    renderer.domElement.style.cursor = 'grab';
    return;
  }
  let title = '', subtitle = '';
  if (data.type === 'department') {
    title = deptName(data.id);
    const team = teamFor(data.id);
    subtitle = `${fmtNum(team.length)} ${t('unit.employees')} · ${fmtNum(deptWorkload(data.id))} ${t('panel.load')}${deptActive(data.id) > 0 ? ` · ${fmtNum(deptActive(data.id))} ${t('panel.active')}` : ''}`;
  } else if (data.type === 'employee') {
    const emp = state.employeesList.find((e) => e.id === data.id);
    if (emp) {
      title = employeeDisplayName(emp);
      subtitle = `${emp.role || ''} · ${deptName(emp.department)}`;
    }
  } else if (data.type === 'hub') {
    title = t('map.commandCenter');
    subtitle = `${t('status.online')}: ${state.health?.status || '—'} · ${t('panel.overview')}`;
  }
  if (!title) {
    hideTooltip();
    renderer.domElement.style.cursor = 'grab';
    return;
  }
  tip.querySelector('strong').textContent = title;
  tip.querySelector('span').textContent = subtitle;
  tip.hidden = false;
  renderer.domElement.style.cursor = 'pointer';
  const tw = tip.offsetWidth || 220;
  const th = tip.offsetHeight || 54;
  let x = raycasterState.lastX + 16;
  let y = raycasterState.lastY + 16;
  if (x + tw + 10 > window.innerWidth) x = raycasterState.lastX - tw - 14;
  if (x < 8) x = 8;
  if (y + th + 10 > window.innerHeight) y = raycasterState.lastY - th - 14;
  if (y < 8) y = 8;
  tip.style.left = `${Math.round(x)}px`;
  tip.style.top = `${Math.round(y)}px`;
}
function handleCanvasClick(e) {
  const data = getPickData(e.clientX, e.clientY);
  if (!data) return;
  if (data.type === 'hub') {
    selectDepartment(null, true);
  } else if (data.type === 'department') {
    if (state.selectedDept === data.id) selectDepartment(null, true);
    else selectDepartment(data.id, true);
  } else if (data.type === 'employee') {
    selectEmployee(data.id);
  }
}

function bindCanvasControls() {
  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    pointerState.active.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointerState.active.size === 1) pointerState.dragDistance = 0;
    if (pointerState.active.size === 2) {
      const pts = Array.from(pointerState.active.values());
      pointerState.pinchStart = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pointerState.pinchRadiusStart = cam.desiredRadius;
    }
    hideTooltip();
  });
  canvas.addEventListener('pointermove', (e) => {
    const prev = pointerState.active.get(e.pointerId);
    if (prev) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      pointerState.active.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointerState.active.size === 1) {
        pointerState.dragDistance += Math.abs(dx) + Math.abs(dy);
        if (pointerState.dragDistance > 4) {
          cam.desiredAzimuth -= dx * 0.0052;
          cam.desiredPolar = Math.max(0.28, Math.min(1.32, cam.desiredPolar - dy * 0.0042));
        }
      } else if (pointerState.active.size === 2) {
        const pts = Array.from(pointerState.active.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pointerState.pinchStart > 0) {
          cam.desiredRadius = Math.max(6.5, Math.min(70, pointerState.pinchRadiusStart * (pointerState.pinchStart / Math.max(1, dist))));
          cam.userZoomed = true;
        }
        pointerState.dragDistance += 10;
      }
    } else if (state.mode === '3d') {
      raycasterState.lastX = e.clientX;
      raycasterState.lastY = e.clientY;
      if (!raycasterState.hoverPending) {
        raycasterState.hoverPending = true;
        requestAnimationFrame(() => { raycasterState.hoverPending = false; handleHover(); });
      }
    }
  });
  const endPointer = (e) => {
    const had = pointerState.active.has(e.pointerId);
    const wasSingle = pointerState.active.size === 1;
    pointerState.active.delete(e.pointerId);
    if (had && wasSingle && pointerState.dragDistance < 6 && e.type === 'pointerup') handleCanvasClick(e);
    if (pointerState.active.size === 0) pointerState.pinchStart = 0;
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', () => { if (!pointerState.active.size) hideTooltip(); });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    cam.desiredRadius = Math.max(6.5, Math.min(70, cam.desiredRadius * (1 + e.deltaY * 0.0012)));
    cam.userZoomed = true;
  }, { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

function resizeRenderer() {
  if (!renderer || !camera) return;
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = camera.aspect < 0.75 ? 52 : camera.aspect < 1.1 ? 44 : 38;
  camera.updateProjectionMatrix();
}
function fitRadius() {
  if (!camera) return 27.5;
  const aspect = Math.max(0.3, camera.aspect || 1.6);
  const vHalf = (camera.fov * Math.PI / 180) / 2;
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  const fitH = 11.8 / Math.max(0.05, Math.tan(hHalf));
  const fitV = 8.8 / Math.max(0.05, Math.tan(vHalf));
  return Math.max(22, Math.min(68, Math.max(fitH, fitV) * 1.08));
}
function applyResponsiveCamera(reset) {
  if (!camera) return;
  if (reset) {
    cam.desiredAzimuth = Math.PI * 0.22;
    cam.azimuth = cam.desiredAzimuth;
    cam.desiredPolar = 0.86;
    cam.polar = cam.desiredPolar;
    cam.desiredTarget.set(0, 0.25, 0);
    cam.target.copy(cam.desiredTarget);
    cam.desiredRadius = fitRadius();
    cam.radius = cam.desiredRadius;
    cam.userZoomed = false;
  } else if (!cam.userZoomed && !state.selectedDept) {
    cam.desiredRadius = fitRadius();
  }
}
function setMode3D() {
  if (!state.webglReady) {
    setMode2D(state.webglAvailable ? '' : 'map.fallback.webgl');
    return;
  }
  state.mode = '3d';
  state.fallbackReason = '';
  document.body.classList.remove('mode-2d');
  resizeRenderer();
  applyResponsiveCamera(!cam.userZoomed);
  renderAll();
  updateViewButton();
}

function animate(now) {
  requestAnimationFrame((t) => animate(t));
  if (!renderer || state.mode !== '3d' || document.hidden) return;
  const last = animate._last || now;
  animate._last = now;
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  const k = 1 - Math.exp(-dt * 7.5);
  cam.target.lerp(cam.desiredTarget, k);
  cam.azimuth += (cam.desiredAzimuth - cam.azimuth) * k;
  cam.polar += (cam.desiredPolar - cam.polar) * k;
  cam.radius += (cam.desiredRadius - cam.radius) * k;
  const sinP = Math.sin(cam.polar);
  camera.position.set(
    cam.target.x + cam.radius * sinP * Math.sin(cam.azimuth),
    cam.target.y + cam.radius * Math.cos(cam.polar),
    cam.target.z + cam.radius * sinP * Math.cos(cam.azimuth),
  );
  camera.lookAt(cam.target);
  const time = now / 1000;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = reduceMotion ? 0.15 : 1;
  for (const pulse of pulseObjects) {
    if (!pulse.material || !pulse.prop) continue;
    const wave = 0.5 + 0.5 * Math.sin(time * pulse.speed * motion + pulse.phase);
    pulse.material[pulse.prop] = pulse.base + pulse.amp * wave;
  }
  for (const spin of spinObjects) {
    if (!spin.obj) continue;
    spin.obj.rotation[spin.axis] += dt * spin.speed * motion;
  }
  if (worldRoot) {
    const core = worldRoot.getObjectByName('hubCore');
    if (core) core.rotation.y += dt * 0.5 * motion;
  }
  for (const label of employeeLabelSprites) {
    label.visible = state.selectedDept === label.userData.zoneId && cam.radius < 17.5;
  }
  if (selectionRing && selectionRing.visible && selectionRing.material) {
    selectionRing.material.opacity = 0.68 + 0.24 * Math.sin(time * 2.4 * motion);
  }
  if (employeeRing && employeeRing.visible && employeeRing.material) {
    employeeRing.material.opacity = 0.72 + 0.24 * Math.sin(time * 2.8 * motion);
  }
  if (floorRoot) {
    const stars = floorRoot.getObjectByName('stars');
    if (stars) stars.rotation.y += dt * 0.012 * motion;
  }
  renderer.render(scene, camera);
}

async function init3D() {
  if (!hasWebGL()) {
    state.webglAvailable = false;
    state.webglReady = false;
    setMode2D('map.fallback.webgl');
    return;
  }
  try {
    const THREE = await import('/vendor/three.module.js');
    threeRef = THREE;
    const canvas = $('#three-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#050a13', 0.014);
    camera = new THREE.PerspectiveCamera(38, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 200);
    cam.target = new THREE.Vector3(0, 0.25, 0);
    cam.desiredTarget = new THREE.Vector3(0, 0.25, 0);
    raycaster = new THREE.Raycaster();
    const hemi = new THREE.HemisphereLight('#9fd8ff', '#070d18', 1.15);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#eaf4ff', 2.3);
    keyLight.position.set(12, 22, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -18;
    keyLight.shadow.camera.right = 18;
    keyLight.shadow.camera.top = 18;
    keyLight.shadow.camera.bottom = -18;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 60;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight('#ffd9a8', 0.55);
    fillLight.position.set(-14, 9, -12);
    scene.add(fillLight);
    floorRoot = new THREE.Group();
    scene.add(floorRoot);
    buildFloor(THREE);
    worldRoot = new THREE.Group();
    scene.add(worldRoot);
    selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(2.08, 2.2, 72),
      new THREE.MeshBasicMaterial({ color: '#5eead4', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }),
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.2;
    selectionRing.visible = false;
    selectionRing.renderOrder = 3;
    scene.add(selectionRing);
    employeeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.27, 36),
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }),
    );
    employeeRing.rotation.x = -Math.PI / 2;
    employeeRing.position.y = 0.46;
    employeeRing.visible = false;
    employeeRing.renderOrder = 4;
    scene.add(employeeRing);
    state.webglAvailable = true;
    state.webglReady = true;
    bindCanvasControls();
    resizeRenderer();
    applyResponsiveCamera(true);
    renderAll();
    updateViewButton();
    window.addEventListener('resize', () => {
      resizeRenderer();
      applyResponsiveCamera(false);
    });
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      state.webglReady = false;
      state.webglAvailable = false;
      setMode2D('map.fallback.error');
    });
    requestAnimationFrame((t) => animate(t));
  } catch (err) {
    console.warn('Company Office 3D unavailable:', err?.message || err);
    state.webglAvailable = false;
    state.webglReady = false;
    renderer = null;
    setMode2D('map.fallback.error');
  }
}

/* ---------------- UI events & boot ---------------- */
function bindUi() {
  $('#lang-btn').addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'ar' : 'en';
    try { localStorage.setItem('ai-office-lang', state.lang); } catch { /* ignore */ }
    applyLanguage();
    renderAll();
  });
  $('#view-btn').addEventListener('click', () => {
    if (state.mode === '3d') setMode2D('');
    else if (state.webglAvailable) setMode3D();
  });
  $('#refresh-btn').addEventListener('click', () => { refreshData(); });
  $('#overview-btn').addEventListener('click', () => {
    if (state.mode === '3d') {
      selectDepartment(null, true);
    } else {
      state.selectedDept = null;
      state.selectedEmployee = null;
      render2D();
    }
  });
  $('#panel-toggle').addEventListener('click', () => {
    const panel = $('#side-panel');
    const collapsed = panel.classList.toggle('collapsed');
    $('#panel-toggle').setAttribute('aria-expanded', String(!collapsed));
    renderStaticText();
  });
  $('#dept-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dept]');
    if (btn) selectDepartment(btn.dataset.dept, true);
  });
  $('#selected-box').addEventListener('click', (e) => {
    if (e.target.closest('[data-clear-emp]')) {
      state.selectedEmployee = null;
      renderPanel();
      render2D();
      updateSelectionRing();
      return;
    }
    const empBtn = e.target.closest('[data-emp]');
    if (empBtn) selectEmployee(empBtn.dataset.emp);
  });
  $('#f2d-grid').addEventListener('click', (e) => {
    const open = e.target.closest('[data-open3d]');
    if (open) {
      selectDepartment(open.dataset.open3d, true);
      setMode3D();
      return;
    }
    const card = e.target.closest('[data-f2d-dept]');
    if (card) {
      const id = card.dataset.f2dDept;
      state.selectedDept = state.selectedDept === id ? null : id;
      state.selectedEmployee = null;
      render2D();
      if (state.webglReady) updateSelectionRing();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.lastSync && Date.now() - state.lastSync.getTime() > 45000) refreshData();
  });
}

async function boot() {
  bindUi();
  let saved = null;
  try { saved = localStorage.getItem('ai-office-lang'); } catch { /* ignore */ }
  if (saved === 'ar' || saved === 'en') state.lang = saved;
  applyLanguage();
  await refreshData();
  await init3D();
  if (!state.webglReady) setMode2D(state.fallbackReason || 'map.fallback.webgl');
  setInterval(() => { if (!document.hidden) refreshData(); }, 30000);
}

window.__companyOffice = {
  get state() { return state; },
  officialDepartments,
  get camera() { return { fov: camera ? camera.fov : null, radius: cam.radius, desiredRadius: cam.desiredRadius, mode: state.mode }; },
};

boot();

