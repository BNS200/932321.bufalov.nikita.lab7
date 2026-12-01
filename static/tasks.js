'use strict';

(function () {
  const listEl = document.getElementById('tasks-list');
  const loadBtn = document.getElementById('load-tasks');
  const completedBtn = document.getElementById('load-completed');
  const addBtn = document.getElementById('add-task');
  if (!listEl || !loadBtn || !completedBtn || !addBtn) return;

  function renderTasks(tasks) {
    listEl.innerHTML = '';
    tasks.forEach(t => {
      const li = document.createElement('li');
      li.textContent = `#${t.id} — ${t.title} ${t.completed ? 'yes' : 'no'}`;
      listEl.appendChild(li);
    });
  }

  async function loadTasks(filterCompleted) {
    try {
      const url = filterCompleted ? '/api/tasks?completed=true' : '/api/tasks';
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      renderTasks(await res.json());
    } catch (e) {
      console.error('Ошибка загрузки задач:', e);
      listEl.innerHTML = '<li>Не удалось загрузить задачи</li>';
    }
  }

  loadBtn.addEventListener('click', () => loadTasks(false));
  completedBtn.addEventListener('click', () => loadTasks(true));

  addBtn.addEventListener('click', async () => {
    const title = prompt('Название задачи:', 'Новая задача');
    if (!title) return;
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
      });
      if (res.status === 400) {
        alert('Сервер отклонил запрос: пустое название.');
        return;
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      loadTasks(false);
    } catch (e) {
      console.error('Ошибка добавления задачи:', e);
    }
  });

  loadTasks(false);
})();