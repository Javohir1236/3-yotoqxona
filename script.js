(() => {
  'use strict';

  const STORAGE_KEY = 'yotoqxona-v1';

  /* ---------- Boshlang‘ich ma’lumotlar ---------- */
  const seed = () => {
    const rooms = [];
    [1, 2, 3].forEach(floor => {
      for (let i = 1; i <= 6; i++) {
        rooms.push({ id: floor * 100 + i, floor, cap: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2 });
      }
    });
    const names = [
      ['Aziz Karimov', 'IT-21'], ['Dilnoza Yusupova', 'IT-21'], ['Sardor Aliyev', 'MN-22'],
      ['Madina Rahimova', 'MN-22'], ['Javohir Toshev', 'IQ-20'], ['Zilola Qodirova', 'IQ-20'],
      ['Bekzod Ismoilov', 'IT-22'], ['Nilufar Hasanova', 'IT-22'], ['Otabek Norov', 'HQ-21'],
      ['Shahnoza Mirzayeva', 'HQ-21'], ['Umid Saidov', 'IT-23'], ['Malika Davlatova', 'MN-23']
    ];
    const students = names.map(([name, group], i) => ({ id: i + 1, name, group, roomId: null }));
    // Bir nechta talaba oldindan joylashtirilgan (namuna uchun)
    [[1, 101], [2, 101], [3, 102], [4, 102], [5, 103], [6, 103], [7, 103]].forEach(([sid, rid]) => {
      students.find(s => s.id === sid).roomId = rid;
    });
    return { rooms, students };
  };

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ruxsat yo‘q bo‘lsa, davom etamiz */ }
    return seed();
  };
  const save = () => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  };

  let state = load();
  let filter = 'all';
  let query = '';

  /* ---------- Yordamchilar ---------- */
  const $ = id => document.getElementById(id);
  const occupants = rid => state.students.filter(s => s.roomId === rid);
  const freeBeds = room => room.cap - occupants(room.id).length;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  let toastTimer;
  const toast = msg => {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  };

  /* ---------- Render: statistika ---------- */
  const renderStats = () => {
    const totalBeds = state.rooms.reduce((a, r) => a + r.cap, 0);
    const taken = state.students.filter(s => s.roomId).length;
    const waiting = state.students.length - taken;
    const freeRooms = state.rooms.filter(r => freeBeds(r) > 0).length;
    $('stats').innerHTML = `
      <div class="stat stat--accent"><b>${totalBeds - taken}</b><span>bo‘sh o‘rin</span></div>
      <div class="stat"><b>${taken}</b><span>joylashgan talaba</span></div>
      <div class="stat"><b>${waiting}</b><span>xona kutayotgan talaba</span></div>
      <div class="stat"><b>${freeRooms}/${state.rooms.length}</b><span>bo‘sh joyli xona</span></div>`;
  };

  /* ---------- Render: xonalar ---------- */
  const renderRooms = () => {
    const picked = Number($('roomSelect').value);
    const floors = [...new Set(state.rooms.map(r => r.floor))];
    let html = '';
    floors.forEach(f => {
      const list = state.rooms.filter(r => r.floor === f).filter(r => {
        const free = freeBeds(r) > 0;
        return filter === 'all' || (filter === 'free' ? free : !free);
      });
      if (!list.length) return;
      html += `<div class="floor"><h3 class="floor__title">${f}-qavat</h3><div class="rooms">`;
      list.forEach(r => {
        const occ = occupants(r.id).length;
        const free = r.cap - occ;
        const beds = Array.from({ length: r.cap }, (_, i) => `<i class="bed ${i < occ ? 'on' : ''}"></i>`).join('');
        html += `
          <button type="button" class="room ${free ? '' : 'is-full'} ${picked === r.id ? 'is-picked' : ''}" data-room="${r.id}">
            <span class="room__no">${r.id}</span>
            <span class="room__beds" aria-hidden="true">${beds}</span>
            <span class="room__state">${free ? `${free} ta o‘rin bor` : 'To‘la'}</span>
          </button>`;
      });
      html += '</div></div>';
    });
    $('floors').innerHTML = html || '<p class="empty">Bunday xona topilmadi.</p>';
  };

  /* ---------- Render: forma ---------- */
  const renderForm = () => {
    const sSel = $('studentSelect'), rSel = $('roomSelect');
    const prevS = sSel.value, prevR = rSel.value;

    const waiting = state.students.filter(s => !s.roomId);
    sSel.innerHTML = '<option value="">Talabani tanlang</option>' +
      waiting.map(s => `<option value="${s.id}">${esc(s.name)} (${esc(s.group)})</option>`).join('');

    rSel.innerHTML = '<option value="">Xonani tanlang</option>' +
      state.rooms.map(r => `<option value="${r.id}">${r.id}-xona · ${freeBeds(r) > 0 ? freeBeds(r) + ' ta bo‘sh' : 'to‘la'}</option>`).join('');

    if (waiting.some(s => String(s.id) === prevS)) sSel.value = prevS;
    if (prevR) rSel.value = prevR;
    updateCheck();
  };

  /* Xona bor / yo‘q tekshiruvi */
  const updateCheck = () => {
    const sid = Number($('studentSelect').value);
    const rid = Number($('roomSelect').value);
    const box = $('check'), btn = $('assignBtn');
    btn.disabled = true;
    box.className = 'check';

    if (!rid) { box.textContent = 'Talaba va xonani tanlang.'; return; }
    const room = state.rooms.find(r => r.id === rid);
    const free = freeBeds(room);

    if (free > 0) {
      box.classList.add('ok');
      box.innerHTML = `<strong>Xona bor</strong>${rid}-xonada ${free} ta bo‘sh o‘rin mavjud.`;
      btn.disabled = !sid;
    } else {
      const alts = state.rooms.filter(r => freeBeds(r) > 0).slice(0, 5);
      box.classList.add('no');
      box.innerHTML = `<strong>Xona yo‘q</strong>${rid}-xona to‘la. ` +
        (alts.length
          ? `Boshqa xonani tanlang:<div class="alts">${alts.map(r => `<button type="button" data-alt="${r.id}">${r.id}-xona (${freeBeds(r)} ta)</button>`).join('')}</div>`
          : 'Hozircha hech bir xonada bo‘sh o‘rin yo‘q.');
    }
  };

  /* ---------- Render: jadval ---------- */
  const renderTable = () => {
    const q = query.trim().toLowerCase();
    const list = state.students.filter(s => !q || s.name.toLowerCase().includes(q) || s.group.toLowerCase().includes(q));
    $('tbody').innerHTML = list.length ? list.map(s => `
      <tr>
        <td>${esc(s.name)}</td>
        <td>${esc(s.group)}</td>
        <td>${s.roomId ? `<span class="tag tag--ok">${s.roomId}-xona</span>` : '<span class="tag tag--none">Biriktirilmagan</span>'}</td>
        <td>${s.roomId ? `<button class="link-btn" data-release="${s.id}" type="button">Bo‘shatish</button>` : ''}</td>
      </tr>`).join('') : '<tr><td colspan="4" class="empty">Talaba topilmadi.</td></tr>';
  };

  const renderAll = () => { renderStats(); renderForm(); renderRooms(); renderTable(); };

  /* ---------- Hodisalar ---------- */
  $('assignForm').addEventListener('submit', e => {
    e.preventDefault();
    const sid = Number($('studentSelect').value);
    const rid = Number($('roomSelect').value);
    const room = state.rooms.find(r => r.id === rid);
    const student = state.students.find(s => s.id === sid);
    if (!room || !student) return;
    if (freeBeds(room) <= 0) { updateCheck(); return; } // qo‘shimcha himoya
    student.roomId = rid;
    save();
    $('roomSelect').value = '';
    $('studentSelect').value = '';
    renderAll();
    toast(`${student.name} ${rid}-xonaga joylandi`);
  });

  $('studentSelect').addEventListener('change', updateCheck);
  $('roomSelect').addEventListener('change', () => { updateCheck(); renderRooms(); });

  $('check').addEventListener('click', e => {
    const b = e.target.closest('[data-alt]');
    if (!b) return;
    $('roomSelect').value = b.dataset.alt;
    updateCheck(); renderRooms();
  });

  $('floors').addEventListener('click', e => {
    const b = e.target.closest('[data-room]');
    if (!b) return;
    $('roomSelect').value = b.dataset.room;
    updateCheck(); renderRooms();
    $('biriktirish').scrollIntoView({ behavior: 'smooth' });
  });

  $('tbody').addEventListener('click', e => {
    const b = e.target.closest('[data-release]');
    if (!b) return;
    const s = state.students.find(x => x.id === Number(b.dataset.release));
    if (!s) return;
    const old = s.roomId;
    s.roomId = null;
    save(); renderAll();
    toast(`${s.name} ${old}-xonadan bo‘shatildi`);
  });

  document.querySelector('.filter').addEventListener('click', e => {
    const b = e.target.closest('[data-filter]');
    if (!b) return;
    filter = b.dataset.filter;
    document.querySelectorAll('.chip').forEach(c => c.classList.toggle('is-on', c === b));
    renderRooms();
  });

  $('search').addEventListener('input', e => { query = e.target.value; renderTable(); });

  $('resetBtn').addEventListener('click', () => {
    if (!confirm('Barcha ma’lumotlar boshlang‘ich holatga qaytariladi. Davom etasizmi?')) return;
    state = seed(); save(); renderAll(); toast('Ma’lumotlar tiklandi');
    closeMenu();
  });

  /* ---------- Burger menyu ---------- */
  const burger = $('burger'), sidebar = $('sidebar'), overlay = $('overlay');
  const openMenu = () => {
    sidebar.classList.add('open'); overlay.classList.add('show');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Menyuni yopish');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    sidebar.classList.remove('open'); overlay.classList.remove('show');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Menyuni ochish');
    document.body.style.overflow = '';
  };
  burger.addEventListener('click', () => sidebar.classList.contains('open') ? closeMenu() : openMenu());
  overlay.addEventListener('click', closeMenu);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', () => { if (window.innerWidth > 900) closeMenu(); });

  /* Menyu havolasi bosilganda yopiladi */
  $('nav').addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });

  /* Scroll bo‘yicha aktiv havola */
  const links = [...document.querySelectorAll('#nav a')];
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
      }
    });
  }, { rootMargin: '-35% 0px -55% 0px' });
  document.querySelectorAll('.section').forEach(s => io.observe(s));

  renderAll();
})();