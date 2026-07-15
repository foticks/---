document.addEventListener('DOMContentLoaded', function() {
  console.log('✅ script.js загружен!');
  loadAzs();
});

// Загрузка заправок
async function loadAzs() {
  const container = document.getElementById('azs-list');
  container.innerHTML = '<div class="loading">⏳ Загрузка заправок...</div>';

  try {
    const res = await fetch('/api/azs');
    if (!res.ok) throw new Error('Ошибка загрузки');
    const data = await res.json();
    
    console.log('📦 Загружено АЗС:', data.length);
    
    if (data.length === 0) {
      container.innerHTML = '<div class="error">❌ Нет данных. Проверь сервер.</div>';
      return;
    }

    container.innerHTML = '';
    data.forEach(azs => {
      container.appendChild(createAzsCard(azs));
    });

  } catch (err) {
    console.error('❌ Ошибка:', err);
    container.innerHTML = '<div class="error">❌ Не удалось загрузить данные. Проверь сервер.</div>';
  }
}

// Создание карточки заправки
function createAzsCard(azs) {
  const card = document.createElement('div');
  card.className = 'azs-card';

  const has92 = azs.has_ai92 ? '✅' : '❌';
  const has95 = azs.has_ai95 ? '✅' : '❌';
  const hasDiesel = azs.has_diesel ? '✅' : '❌';

  const updateTime = azs.last_update
    ? new Date(azs.last_update).toLocaleString('ru-RU')
    : 'нет данных';

  card.innerHTML = `
    <div class="name">${azs.name}</div>
    <div class="address">📍 ${azs.address}</div>
    <div class="status">
      <span class="badge ${azs.has_ai92 ? 'green' : 'red'}">92: ${has92}</span>
      <span class="badge ${azs.has_ai95 ? 'green' : 'red'}">95: ${has95}</span>
      <span class="badge ${azs.has_diesel ? 'green' : 'red'}">Дизель: ${hasDiesel}</span>
    </div>
    <div class="queue">🚗 Очередь: ${azs.queue || 'нет'}</div>
    ${azs.limit_text ? `<div class="limit">⚠️ ${azs.limit_text}</div>` : ''}
    ${azs.comment ? `<div class="comment">💬 ${azs.comment}</div>` : ''}
    <div class="updated">🕐 Обновлено: ${updateTime}</div>
    <button class="report-btn" data-id="${azs.id}">✏️ Сообщить о ситуации</button>
  `;

  // Обработчик кнопки "Сообщить"
  card.querySelector('.report-btn').addEventListener('click', function(e) {
    e.stopPropagation();
    const azsId = parseInt(this.dataset.id);
    showReportForm(azsId, azs.name);
  });

  return card;
}

// Показать форму отчёта
function showReportForm(azsId, azsName) {
  const form = document.getElementById('report-form');
  document.getElementById('report_azs_id').value = azsId;
  
  // Показываем название заправки в форме
  const title = form.querySelector('h3');
  title.textContent = `✏️ Сообщить о ситуации: ${azsName}`;
  
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth' });
  
  // Сбрасываем форму
  document.getElementById('form').reset();
}

// Отправка отчёта
document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const submitBtn = document.querySelector('#form button');
  submitBtn.disabled = true;
  submitBtn.textContent = '⏳ Отправка...';

  const data = {
    azs_id: parseInt(document.getElementById('report_azs_id').value),
    has_ai92: parseInt(document.getElementById('has_ai92').value),
    has_ai95: parseInt(document.getElementById('has_ai95').value),
    has_diesel: parseInt(document.getElementById('has_diesel').value),
    queue: document.getElementById('queue').value,
    limit_text: document.getElementById('limit_text').value,
    comment: document.getElementById('comment').value
  };

  try {
    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    
    const result = await res.json();
    
    if (res.ok) {
      alert('✅ ' + result.message);
      document.getElementById('report-form').style.display = 'none';
      loadAzs(); // Перезагружаем список
    } else {
      alert('❌ ' + result.error);
    }
  } catch (e) {
    console.error('Ошибка отправки:', e);
    alert('❌ Ошибка отправки. Попробуйте еще раз.');
  }

  submitBtn.disabled = false;
  submitBtn.textContent = '✅ Отправить';
});