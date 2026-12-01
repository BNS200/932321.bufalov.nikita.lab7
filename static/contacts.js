'use strict';

document.addEventListener('DOMContentLoaded', function () {
  const listEl = document.getElementById('contacts-list');
  const searchInput = document.getElementById('contacts-search');
  const limitSelect = document.getElementById('contacts-limit');
  const addBtn = document.getElementById('add-contact');
  const prevBtn = document.getElementById('contacts-prev');
  const nextBtn = document.getElementById('contacts-next');
  const pageInfoEl = document.getElementById('contacts-page-info');

  if (!listEl || !searchInput || !limitSelect || !addBtn || !prevBtn || !nextBtn || !pageInfoEl) {
    console.error('Не найден один из элементов блока контактов:', {
      listEl, searchInput, limitSelect, addBtn, prevBtn, nextBtn, pageInfoEl
    });
    return;
  }

  let currentPage = 1;
  let totalContacts = 0;

  function renderContacts(items) {
    listEl.innerHTML = '';
    if (items.length === 0) {
      listEl.innerHTML = '<li>Контакты не найдены</li>';
      return;
    }

    items.forEach((c) => {
      const li = document.createElement('li');
      li.style.marginBottom = '8px';

      const textSpan = document.createElement('span');
      textSpan.textContent = `#${c.id} — ${c.name} | ${c.phone} | ${c.email} `;

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.textContent = 'Изменить';
      editBtn.style.padding = '4px 10px';
      editBtn.style.marginLeft = '6px';
      editBtn.addEventListener('click', () => editContact(c));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.textContent = 'Удалить';
      delBtn.style.padding = '4px 10px';
      delBtn.style.marginLeft = '6px';
      delBtn.addEventListener('click', () => deleteContact(c.id));

      li.appendChild(textSpan);
      li.appendChild(editBtn);
      li.appendChild(delBtn);
      listEl.appendChild(li);
    });
  }

  async function loadContacts() {
    const q = searchInput.value.trim();
    const limit = parseInt(limitSelect.value, 10) || 10;
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: String(limit)
    });
    if (q) {
      params.set('q', q);
    }

    try {
      const res = await fetch('/api/contacts?' + params.toString());
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Ошибка загрузки контактов');
        return;
      }

      totalContacts = data.total;
      renderContacts(data.items);

      const totalPages = Math.max(1, Math.ceil(totalContacts / limit));
      pageInfoEl.textContent = `Страница ${currentPage} из ${totalPages}`;
      prevBtn.disabled = currentPage <= 1;
      nextBtn.disabled = currentPage >= totalPages;
    } catch (e) {
      console.error('Ошибка при загрузке контактов:', e);
      listEl.innerHTML = '<li>Не удалось загрузить контакты</li>';
    }
  }

  async function addContact() {
    const name = prompt('Имя контакта:');
    if (name === null) return;
    const phone = prompt('Телефон:', '+7-900-000-00-00');
    if (phone === null) return;
    const email = prompt('Email:', 'user@example.com');
    if (email === null) return;

    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Ошибка создания контакта');
        return;
      }
      currentPage = 1;
      loadContacts();
    } catch (e) {
      console.error('Ошибка POST /api/contacts:', e);
    }
  }

  async function editContact(contact) {
    const name = prompt('Новое имя:', contact.name);
    if (name === null) return;
    const phone = prompt('Новый телефон:', contact.phone);
    if (phone === null) return;
    const email = prompt('Новый email:', contact.email);
    if (email === null) return;

    try {
      const res = await fetch(`/api/contacts/${contact.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email })
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Ошибка обновления контакта');
        return;
      }
      loadContacts();
    } catch (e) {
      console.error('Ошибка PUT /api/contacts:', e);
    }
  }

  async function deleteContact(id) {
    if (!confirm(`Удалить контакт #${id}?`)) return;
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Ошибка удаления');
        return;
      }
      loadContacts();
    } catch (e) {
      console.error('Ошибка DELETE /api/contacts:', e);
    }
  }

  searchInput.addEventListener('input', () => {
    currentPage = 1;
    loadContacts();
  });

  limitSelect.addEventListener('change', () => {
    currentPage = 1;
    loadContacts();
  });

  addBtn.addEventListener('click', addContact);

  prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
      currentPage--;
      loadContacts();
    }
  });

  nextBtn.addEventListener('click', () => {
    currentPage++;
    loadContacts();
  });

  loadContacts();
});
