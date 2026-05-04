/**
 * 洛克王国世界 活动日历 - 主应用
 */
(function() {
  'use strict';

  // ===== State =====
  let currentDate = new Date();
  let currentFilter = 'all';
  let currentView = 'calendar';

  // ===== DOM =====
  const $grid = document.getElementById('calendar-grid');
  const $timeline = document.getElementById('timeline');
  const $monthLabel = document.getElementById('current-month');
  const $modal = document.getElementById('modal');
  const $modalBody = document.getElementById('modal-body');

  // ===== Init =====
  function init() {
    // 如果今天在活动范围内，显示当前月；否则显示开服月
    const today = new Date();
    const launchDate = new Date('2026-03-26');
    if (today >= launchDate) {
      currentDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else {
      currentDate = new Date(2026, 2, 1); // March 2026
    }

    bindEvents();
    render();
  }

  // ===== Events =====
  function bindEvents() {
    document.getElementById('btn-prev').addEventListener('click', () => {
      currentDate.setMonth(currentDate.getMonth() - 1);
      render();
    });

    document.getElementById('btn-next').addEventListener('click', () => {
      currentDate.setMonth(currentDate.getMonth() + 1);
      render();
    });

    document.getElementById('btn-today').addEventListener('click', () => {
      const today = new Date();
      currentDate = new Date(today.getFullYear(), today.getMonth(), 1);
      render();
    });

    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        render();
      });
    });

    document.getElementById('btn-calendar').addEventListener('click', () => {
      currentView = 'calendar';
      document.getElementById('btn-calendar').classList.add('active');
      document.getElementById('btn-timeline').classList.remove('active');
      document.getElementById('calendar-view').classList.add('active');
      document.getElementById('timeline-view').classList.remove('active');
      render();
    });

    document.getElementById('btn-timeline').addEventListener('click', () => {
      currentView = 'timeline';
      document.getElementById('btn-timeline').classList.add('active');
      document.getElementById('btn-calendar').classList.remove('active');
      document.getElementById('timeline-view').classList.add('active');
      document.getElementById('calendar-view').classList.remove('active');
      render();
    });

    // Modal close
    $modal.querySelector('.modal-overlay').addEventListener('click', closeModal);
    $modal.querySelector('.modal-close').addEventListener('click', closeModal);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // ===== Render =====
  function render() {
    updateMonthLabel();
    if (currentView === 'calendar') {
      renderCalendar();
    } else {
      renderTimeline();
    }
  }

  function updateMonthLabel() {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();
    const months = ['一月', '二月', '三月', '四月', '五月', '六月',
                    '七月', '八月', '九月', '十月', '十一月', '十二月'];
    $monthLabel.textContent = `${y}年 ${months[m]}`;
  }

  // ===== Calendar =====
  function renderCalendar() {
    $grid.innerHTML = '';

    // Day headers
    const days = ['日', '一', '二', '三', '四', '五', '六'];
    days.forEach(d => {
      const header = document.createElement('div');
      header.className = 'calendar-day-header';
      header.textContent = d;
      $grid.appendChild(header);
    });

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    const todayStr = formatDate(today);

    // Previous month fill
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const cell = createCell(prevMonthDays - i, true);
      $grid.appendChild(cell);
    }

    // Current month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isToday = dateStr === todayStr;
      const events = getEventsForDate(dateStr);
      const cell = createCell(day, false, isToday, events, dateStr);
      $grid.appendChild(cell);
    }

    // Next month fill
    const totalCells = firstDay + daysInMonth;
    const remaining = (7 - (totalCells % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const cell = createCell(i, true);
      $grid.appendChild(cell);
    }
  }

  function createCell(day, isOtherMonth, isToday, events, dateStr) {
    const cell = document.createElement('div');
    cell.className = 'calendar-cell';
    if (isOtherMonth) cell.classList.add('other-month');
    if (isToday) cell.classList.add('today');

    const num = document.createElement('div');
    num.className = 'day-number';
    num.textContent = day;
    cell.appendChild(num);

    if (events && events.length > 0) {
      const container = document.createElement('div');
      container.className = 'day-events';

      const maxShow = 3;
      events.slice(0, maxShow).forEach(ev => {
        const pill = document.createElement('div');
        pill.className = `event-pill ${ev.category}`;
        pill.textContent = ev.title;
        pill.addEventListener('click', (e) => {
          e.stopPropagation();
          showModal(ev);
        });
        container.appendChild(pill);
      });

      if (events.length > maxShow) {
        const more = document.createElement('div');
        more.className = 'event-more';
        more.textContent = `+${events.length - maxShow} 更多`;
        more.addEventListener('click', (e) => {
          e.stopPropagation();
          showDayEvents(dateStr, events);
        });
        container.appendChild(more);
      }

      cell.appendChild(container);
    }

    return cell;
  }

  // ===== Timeline =====
  function renderTimeline() {
    $timeline.innerHTML = '';

    const filtered = getFilteredActivities();
    if (filtered.length === 0) {
      $timeline.innerHTML = '<p style="text-align:center;color:#636e72;padding:2rem;">当前筛选条件下没有活动</p>';
      return;
    }

    // Sort by date descending
    const sorted = [...filtered].sort((a, b) => new Date(b.date) - new Date(a.date));

    sorted.forEach(activity => {
      const item = document.createElement('div');
      item.className = 'timeline-item';

      const dateRange = activity.endDate
        ? `${formatDateDisplay(activity.date)} — ${formatDateDisplay(activity.endDate)}`
        : formatDateDisplay(activity.date);

      let guideHTML = '';
      if (activity.guide) {
        guideHTML = `
          <div class="timeline-guide">
            <h4>📖 ${activity.guide.title}</h4>
            <ul>
              ${activity.guide.tips.map(t => `<li>${t}</li>`).join('')}
            </ul>
          </div>
        `;
      }

      item.innerHTML = `
        <div class="timeline-date">${dateRange}</div>
        <div class="timeline-title">${activity.title}</div>
        <div class="timeline-desc">${activity.summary}</div>
        <div class="timeline-tags">
          <span class="tag ${activity.category}">${activity.category}</span>
        </div>
        ${guideHTML}
      `;

      $timeline.appendChild(item);
    });
  }

  // ===== Modal =====
  function showModal(activity) {
    const dateRange = activity.endDate
      ? `${formatDateDisplay(activity.date)} — ${formatDateDisplay(activity.endDate)}`
      : formatDateDisplay(activity.date);

    let guideHTML = '';
    if (activity.guide) {
      guideHTML = `
        <div class="guide-section">
          <h3>📖 ${activity.guide.title}</h3>
          <ul>
            ${activity.guide.tips.map(t => `<li>${t}</li>`).join('')}
          </ul>
        </div>
      `;
    }

    $modalBody.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">${activity.title}</div>
        <div class="modal-date">📅 ${dateRange}</div>
      </div>
      <div class="modal-body-content">
        <p>${activity.summary}</p>
        ${guideHTML}
      </div>
    `;

    $modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function showDayEvents(dateStr, events) {
    const listHTML = events.map(ev => `
      <div style="margin-bottom:1rem;padding:0.75rem;background:#f8f7ff;border-radius:8px;cursor:pointer;" class="day-event-item" data-id="${ev.id}">
        <strong>${ev.title}</strong>
        <span style="font-size:0.75rem;margin-left:0.5rem;padding:2px 8px;border-radius:10px;background:${CATEGORY_COLORS[ev.category]?.bg || '#eee'};color:${CATEGORY_COLORS[ev.category]?.color || '#333'}">${ev.category}</span>
        <p style="font-size:0.85rem;color:#636e72;margin-top:0.3rem;">${ev.summary}</p>
      </div>
    `).join('');

    $modalBody.innerHTML = `
      <div class="modal-header">
        <div class="modal-title">📅 ${formatDateDisplay(dateStr)} 的活动</div>
      </div>
      <div class="modal-body-content">${listHTML}</div>
    `;

    $modalBody.querySelectorAll('.day-event-item').forEach(el => {
      el.addEventListener('click', () => {
        const id = parseInt(el.dataset.id);
        const activity = ACTIVITIES.find(a => a.id === id);
        if (activity) showModal(activity);
      });
    });

    $modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    $modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // ===== Helpers =====
  function getEventsForDate(dateStr) {
    return getFilteredActivities().filter(act => {
      if (act.endDate) {
        return dateStr >= act.date && dateStr <= act.endDate;
      }
      return act.date === dateStr;
    });
  }

  function getFilteredActivities() {
    if (currentFilter === 'all') return ACTIVITIES;
    return ACTIVITIES.filter(a => a.category === currentFilter);
  }

  function formatDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatDateDisplay(dateStr) {
    const [y, m, d] = dateStr.split('-');
    return `${y}年${parseInt(m)}月${parseInt(d)}日`;
  }

  // ===== Start =====
  init();
})();
