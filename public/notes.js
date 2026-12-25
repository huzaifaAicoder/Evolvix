(() => {
  'use strict';

  const API_BASE = (window.__HATCHABLE__ && window.__HATCHABLE__.api) || '/api';
  const $ = id => document.getElementById(id);
  const el = {
    open: $('notesModeBtn'), workspace: $('notesWorkspace'), back: $('notesBackBtn'),
    monthLabel: $('notesMonthLabel'), calendar: $('notesCalendarDays'),
    prevMonth: $('notesPrevMonth'), nextMonth: $('notesNextMonth'),
    selectedDateLabel: $('notesSelectedDateLabel'), dayCount: $('notesDayCount'),
    list: $('notesList'), search: $('notesSearchInput'), newNote: $('notesNewBtn'),
    editorDate: $('notesEditorDate'), saveStatus: $('notesSaveStatus'),
    form: $('notesEditorForm'), title: $('notesTitleInput'), content: $('notesContentInput'),
    tasks: $('notesTasksList'), addTask: $('notesAddTaskBtn'), taskFilter: $('notesTaskFilter'),
    save: $('notesSaveBtn'), dirty: $('notesDirtyHint'), error: $('notesError'),
    remove: $('notesDeleteBtn')
  };
  if (!el.open || !el.workspace || !el.back) return;

  const state = {
    selectedDate: toISODate(new Date()),
    month: firstOfMonth(new Date()),
    monthNotes: [],
    selectedNoteId: null,
    tasks: [],
    dirty: false
  };

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function firstOfMonth(date) { return new Date(date.getFullYear(), date.getMonth(), 1); }
  function dateFromISO(value) {
    const parts = String(value).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  function monthStart(date) { return toISODate(new Date(date.getFullYear(), date.getMonth(), 1)); }
  function monthEnd(date) { return toISODate(new Date(date.getFullYear(), date.getMonth() + 1, 0)); }
  function formatDate(value, options) {
    return dateFromISO(value).toLocaleDateString(undefined, options || { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  async function request(path, options) {
    const response = await fetch(API_BASE + path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options && options.headers || {}) },
      ...(options || {})
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The notes request could not be completed.');
    return data;
  }

  function setDirty(value) {
    state.dirty = Boolean(value);
    el.dirty.textContent = state.dirty ? 'Unsaved changes' : 'All changes saved';
    el.dirty.classList.toggle('is-dirty', state.dirty);
    el.saveStatus.textContent = state.dirty ? 'You have edits that have not been saved yet.' : 'Private to your account · Saved securely';
  }

  function showError(message) {
    el.error.textContent = message || '';
    el.error.classList.toggle('hidden', !message);
  }

  function currentNote() {
    return state.monthNotes.find(note => Number(note.id) === Number(state.selectedNoteId)) || null;
  }

  function renderCalendar() {
    const monthName = state.month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    el.monthLabel.textContent = monthName;
    el.calendar.replaceChildren();
    const firstDay = new Date(state.month.getFullYear(), state.month.getMonth(), 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(state.month.getFullYear(), state.month.getMonth() + 1, 0).getDate();
    for (let i = 0; i < offset; i += 1) {
      const spacer = document.createElement('span');
      spacer.className = 'notes-calendar-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      el.calendar.appendChild(spacer);
    }
    const counts = new Map();
    state.monthNotes.forEach(note => counts.set(String(note.note_date).slice(0, 10), (counts.get(String(note.note_date).slice(0, 10)) || 0) + 1));
    const today = toISODate(new Date());
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = toISODate(new Date(state.month.getFullYear(), state.month.getMonth(), day));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'notes-calendar-day';
      if (date === state.selectedDate) button.classList.add('is-selected');
      if (date === today) button.classList.add('is-today');
      if (counts.has(date)) button.classList.add('has-notes');
      button.textContent = String(day);
      button.setAttribute('aria-label', formatDate(date) + (counts.has(date) ? ', ' + counts.get(date) + ' notes' : ''));
      button.setAttribute('aria-pressed', date === state.selectedDate ? 'true' : 'false');
      button.dataset.date = date;
      el.calendar.appendChild(button);
    }
  }

  function renderNoteList() {
    const search = el.search.value.trim().toLowerCase();
    const notes = state.monthNotes
      .filter(note => String(note.note_date).slice(0, 10) === state.selectedDate)
      .filter(note => !search || (note.title + ' ' + note.content).toLowerCase().includes(search));
    el.list.replaceChildren();
    el.dayCount.textContent = notes.length ? notes.length + (notes.length === 1 ? ' note' : ' notes') : 'No notes yet';
    if (!notes.length) {
      const empty = document.createElement('p');
      empty.className = 'notes-empty';
      empty.textContent = search ? 'No notes match your search on this date.' : 'Nothing written for this date yet.';
      el.list.appendChild(empty);
      return;
    }
    notes.forEach(note => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'notes-list-item';
      if (Number(note.id) === Number(state.selectedNoteId)) button.classList.add('is-active');
      const title = document.createElement('strong');
      title.textContent = note.title || 'Untitled note';
      const preview = document.createElement('span');
      preview.textContent = (note.content || '').replace(/\s+/g, ' ').slice(0, 92) || 'No written content';
      const tasks = Array.isArray(note.tasks) ? note.tasks : [];
      const done = tasks.filter(task => task.is_completed).length;
      const meta = document.createElement('small');
      meta.textContent = tasks.length ? done + '/' + tasks.length + ' tasks complete' : 'Note';
      button.append(title, preview, meta);
      button.addEventListener('click', () => selectNote(Number(note.id)));
      el.list.appendChild(button);
    });
  }

  function renderTasks() {
    el.tasks.replaceChildren();
    const filter = el.taskFilter.value;
    const visible = state.tasks.map((task, index) => ({ task, index })).filter(({ task }) => {
      if (filter === 'completed') return task.is_completed;
      if (filter === 'pending') return !task.is_completed;
      if (filter === 'all') return true;
      return task.priority === filter;
    });
    if (!visible.length) {
      const empty = document.createElement('p');
      empty.className = 'notes-empty';
      empty.textContent = state.tasks.length ? 'No tasks match this filter.' : 'Add a task to start your checklist.';
      el.tasks.appendChild(empty);
      return;
    }
    visible.forEach(({ task, index }) => {
      const row = document.createElement('div');
      row.className = 'notes-task-row';
      if (task.is_completed) row.classList.add('is-complete');
      row.dataset.index = String(index);

      const check = document.createElement('input');
      check.type = 'checkbox';
      check.className = 'notes-task-check';
      check.checked = Boolean(task.is_completed);
      check.setAttribute('aria-label', 'Mark task complete');

      const text = document.createElement('input');
      text.type = 'text';
      text.className = 'input notes-task-text';
      text.maxLength = 500;
      text.placeholder = 'What needs to get done?';
      text.value = task.task_text || '';
      text.setAttribute('aria-label', 'Task description');

      const priority = document.createElement('select');
      priority.className = 'input notes-task-priority';
      priority.setAttribute('aria-label', 'Task priority');
      [
        ['must_do', 'Must Do'],
        ['moderate', 'Moderate'],
        ['can_do', 'Can Do'],
        ['custom', 'Custom']
      ].forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        priority.appendChild(option);
      });
      priority.value = task.priority || 'moderate';

      const custom = document.createElement('input');
      custom.type = 'text';
      custom.className = 'input notes-task-custom';
      custom.maxLength = 40;
      custom.placeholder = 'Custom priority';
      custom.value = task.custom_priority_label || '';
      custom.classList.toggle('hidden', priority.value !== 'custom');

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'notes-task-remove';
      remove.textContent = '×';
      remove.setAttribute('aria-label', 'Remove task');

      row.append(check, text, priority, custom, remove);
      el.tasks.appendChild(row);
    });
  }

  function renderEditor() {
    const note = currentNote();
    const dateLabel = formatDate(state.selectedDate);
    el.selectedDateLabel.textContent = dateLabel;
    el.editorDate.textContent = note ? (note.title || 'Untitled note') : 'New note · ' + dateLabel;
    el.title.value = note ? note.title || '' : '';
    el.content.value = note ? note.content || '' : '';
    state.tasks = note && Array.isArray(note.tasks) ? note.tasks.map(task => ({
      id: Number(task.id),
      task_text: task.task_text || '',
      priority: task.priority || 'moderate',
      custom_priority_label: task.custom_priority_label || '',
      is_completed: Boolean(task.is_completed),
      sort_order: Number(task.sort_order || 0)
    })) : [];
    el.remove.classList.toggle('hidden', !note);
    el.save.textContent = note ? 'Save changes' : 'Save note';
    setDirty(false);
    renderTasks();
    renderNoteList();
  }

  function selectNote(noteId) {
    if (state.dirty && !window.confirm('Discard your unsaved note changes?')) return;
    state.selectedNoteId = noteId;
    showError('');
    renderEditor();
  }

  function startNewNote() {
    if (state.dirty && !window.confirm('Discard your unsaved note changes?')) return;
    state.selectedNoteId = null;
    showError('');
    renderEditor();
    el.title.focus();
  }

  async function loadMonth() {
    const from = monthStart(state.month);
    const to = monthEnd(state.month);
    const data = await request('/notes?from=' + encodeURIComponent(from) + '&to=' + encodeURIComponent(to) + '&limit=500');
    state.monthNotes = Array.isArray(data.notes) ? data.notes : [];
    renderCalendar();
    if (state.selectedNoteId && !currentNote()) state.selectedNoteId = null;
    if (!state.selectedNoteId) {
      const firstForDay = state.monthNotes.find(note => String(note.note_date).slice(0, 10) === state.selectedDate);
      if (firstForDay) state.selectedNoteId = Number(firstForDay.id);
    }
    renderNoteList();
    renderEditor();
  }

  async function openWorkspace() {
    if (state.dirty && !window.confirm('Discard your unsaved note changes?')) return;
    el.workspace.classList.remove('hidden');
    document.body.classList.add('notes-mode-active');
    state.month = firstOfMonth(dateFromISO(state.selectedDate));
    try {
      await loadMonth();
    } catch (error) {
      showError(error.message);
    }
  }

  function closeWorkspace() {
    if (state.dirty && !window.confirm('Discard your unsaved note changes?')) return;
    el.workspace.classList.add('hidden');
    document.body.classList.remove('notes-mode-active');
  }

  async function saveNote(event) {
    event.preventDefault();
    showError('');
    const payload = {
      note_date: state.selectedDate,
      title: el.title.value.trim(),
      content: el.content.value,
      tasks: state.tasks.map((task, index) => ({
        task_text: (task.task_text || '').trim(),
        priority: task.priority || 'moderate',
        custom_priority_label: task.custom_priority_label || '',
        is_completed: Boolean(task.is_completed),
        sort_order: index
      })).filter(task => task.task_text)
    };
    el.save.disabled = true;
    try {
      let data;
      if (state.selectedNoteId) {
        data = await request('/notes', { method: 'PUT', body: JSON.stringify({ ...payload, note_id: state.selectedNoteId }) });
      } else {
        data = await request('/notes', { method: 'POST', body: JSON.stringify(payload) });
        state.selectedNoteId = Number(data.note_id);
      }
      setDirty(false);
      await loadMonth();
      state.selectedNoteId = Number(data.note_id || state.selectedNoteId);
      renderEditor();
      el.saveStatus.textContent = 'Saved just now · Private to your account';
    } catch (error) {
      showError(error.message);
    } finally {
      el.save.disabled = false;
    }
  }

  async function deleteNote() {
    if (!state.selectedNoteId || !window.confirm('Delete this note and its checklist? This cannot be undone.')) return;
    try {
      await request('/notes?note_id=' + state.selectedNoteId, { method: 'DELETE' });
      state.selectedNoteId = null;
      await loadMonth();
      startNewNote();
    } catch (error) {
      showError(error.message);
    }
  }

  function changeMonth(delta) {
    if (state.dirty && !window.confirm('Discard your unsaved note changes?')) return;
    state.month = new Date(state.month.getFullYear(), state.month.getMonth() + delta, 1);
    state.selectedDate = toISODate(state.month);
    state.selectedNoteId = null;
    el.search.value = '';
    loadMonth().catch(error => showError(error.message));
  }

  el.open.addEventListener('click', openWorkspace);
  el.back.addEventListener('click', closeWorkspace);
  el.prevMonth.addEventListener('click', () => changeMonth(-1));
  el.nextMonth.addEventListener('click', () => changeMonth(1));
  el.newNote.addEventListener('click', startNewNote);
  el.form.addEventListener('submit', saveNote);
  el.remove.addEventListener('click', deleteNote);
  el.search.addEventListener('input', renderNoteList);
  el.taskFilter.addEventListener('change', renderTasks);

  el.calendar.addEventListener('click', event => {
    const button = event.target.closest('[data-date]');
    if (!button) return;
    if (state.dirty && !window.confirm('Discard your unsaved note changes?')) return;
    state.selectedDate = button.dataset.date;
    state.selectedNoteId = null;
    showError('');
    renderCalendar();
    const first = state.monthNotes.find(note => String(note.note_date).slice(0, 10) === state.selectedDate);
    if (first) state.selectedNoteId = Number(first.id);
    renderEditor();
  });

  el.addTask.addEventListener('click', () => {
    state.tasks.push({ task_text: '', priority: 'moderate', custom_priority_label: '', is_completed: false, sort_order: state.tasks.length });
    setDirty(true);
    renderTasks();
    const fields = el.tasks.querySelectorAll('.notes-task-text');
    if (fields.length) fields[fields.length - 1].focus();
  });

  el.tasks.addEventListener('input', event => {
    const row = event.target.closest('.notes-task-row');
    if (!row) return;
    const task = state.tasks[Number(row.dataset.index)];
    if (!task) return;
    if (event.target.classList.contains('notes-task-text')) task.task_text = event.target.value;
    if (event.target.classList.contains('notes-task-custom')) task.custom_priority_label = event.target.value;
    setDirty(true);
  });

  el.tasks.addEventListener('change', event => {
    const row = event.target.closest('.notes-task-row');
    if (!row) return;
    const task = state.tasks[Number(row.dataset.index)];
    if (!task) return;
    if (event.target.classList.contains('notes-task-check')) task.is_completed = event.target.checked;
    if (event.target.classList.contains('notes-task-priority')) {
      task.priority = event.target.value;
      if (task.priority !== 'custom') task.custom_priority_label = '';
      renderTasks();
    }
    setDirty(true);
  });

  el.tasks.addEventListener('click', event => {
    const row = event.target.closest('.notes-task-row');
    if (!row || !event.target.classList.contains('notes-task-remove')) return;
    state.tasks.splice(Number(row.dataset.index), 1);
    state.tasks.forEach((task, index) => { task.sort_order = index; });
    setDirty(true);
    renderTasks();
  });

  [el.title, el.content].forEach(input => input.addEventListener('input', () => setDirty(true)));

})();
