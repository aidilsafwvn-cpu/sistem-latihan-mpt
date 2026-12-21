import { db, collection, doc, setDoc, addDoc, updateDoc, onSnapshot, increment } from './firebase-config.js';

window.staffData = [];
let coursesData = [];
let jabatanList = [];
let anjuranList = [];

// ===== HELPER KESELAMATAN =====
// Elak serangan XSS bila memaparkan data dari Firestore ke innerHTML
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// Sorokkan sebahagian No. IC pada paparan awam (hanya papar 4 digit terakhir)
function maskIC(ic) {
  const clean = String(ic || '').replace(/\s+/g, '');
  if (clean.length < 4) return '';
  return '••••••••' + clean.slice(-4);
}

// 1. Tarik data kakitangan (Sorting A-Z)
onSnapshot(collection(db, 'kakitangan'), (snap) => {
  window.staffData = snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (a.nama || a.id).localeCompare(b.nama || b.id, 'ms'));
  refreshUI();
  if (typeof window.rebuildStaff3DNodes === 'function') {
    window.rebuildStaff3DNodes(window.staffData);
  }
});

// 2. Tarik data rekod kursus
onSnapshot(collection(db, 'rekod_kursus'), (snap) => {
  coursesData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  refreshUI();
});

// 3. Tarik senarai Jabatan dari Firebase (diurus melalui Panel Admin)
onSnapshot(collection(db, 'senarai_jabatan'), (snap) => {
  jabatanList = snap.docs
    .map(d => d.data().nama)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ms'));
  const sel = document.getElementById('form-jabatan');
  if (sel) {
    sel.innerHTML = '<option value="">-- Pilih Nama Jabatan --</option>';
    jabatanList.forEach(j => {
      const opt = document.createElement('option');
      opt.value = j;
      opt.textContent = j;
      sel.appendChild(opt);
    });
  }
});

// 4. Tarik senarai Anjuran dari Firebase (diurus melalui Panel Admin)
onSnapshot(collection(db, 'senarai_anjuran'), (snap) => {
  anjuranList = snap.docs
    .map(d => d.data().nama)
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b, 'ms'));
  const sel = document.getElementById('form-anjuran');
  if (sel) {
    sel.innerHTML = '<option value="">-- Pilih Penganjur --</option>';
    anjuranList.forEach(a => {
      const opt = document.createElement('option');
      opt.value = a;
      opt.textContent = a;
      sel.appendChild(opt);
    });
  }
});

// Helper: Tukar format YYYY-MM-DD (input date) <-> DD.MM.YYYY (simpanan)
function formatToDisplayDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return (y && m && d) ? `${d}.${m}.${y}` : isoDate;
}

function parseSortableDate(tarikhStr) {
  if (!tarikhStr) return 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(tarikhStr)) {
    return new Date(tarikhStr).getTime();
  }
  const match = String(tarikhStr).match(/(\d{2})\.(\d{2})\.(\d{4})/);
  if (match) {
    return new Date(`${match[3]}-${match[2]}-${match[1]}`).getTime();
  }
  return 0;
}

// 5. Kemas kini KPI, Datalist (A-Z + IC tersembunyi), Dropdown & Kad
function refreshUI() {
  const list = window.staffData || [];
  const totalHours = list.reduce((acc, s) => acc + (Number(s.jam) || 0), 0);
  const achieved = list.filter(s => (Number(s.jam) || 0) >= 42).length;

  const kpiStaff = document.getElementById('kpi-staff');
  const kpiCourses = document.getElementById('kpi-courses');
  const kpiHours = document.getElementById('kpi-hours');
  const kpiTarget = document.getElementById('kpi-target');

  if (kpiStaff) kpiStaff.textContent = list.length;
  if (kpiCourses) kpiCourses.textContent = coursesData.length;
  if (kpiHours) kpiHours.textContent = totalHours + ' Jam';
  if (kpiTarget) kpiTarget.textContent = list.length ? Math.round((achieved / list.length) * 100) + '%' : '0%';

  // Dropdown filter pegawai (A-Z, IC disorok)
  const filterSelect = document.getElementById('filter-staff');
  if (filterSelect) {
    const prevVal = filterSelect.value || 'ALL';
    filterSelect.innerHTML = `<option value="ALL">Semua Pegawai (${list.length} Orang)</option>`;
    list.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.id;
      const icMasked = s.ic ? ` [${maskIC(s.ic)}]` : '';
      opt.textContent = `${s.nama}${icMasked} (${s.jam || 0} Jam)`;
      filterSelect.appendChild(opt);
    });
    if ([...filterSelect.options].some(o => o.value === prevVal)) filterSelect.value = prevVal;
  }

  // Datalist Nama Pegawai (A-Z, IC disorok pada label)
  const staffList = document.getElementById('staff-list');
  if (staffList) {
    staffList.innerHTML = '';
    list.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.nama || s.id;
      if (s.ic) opt.label = `No. IC: ${maskIC(s.ic)}`;
      staffList.appendChild(opt);
    });
  }

  // Kad prestasi pegawai (A-Z, selamat XSS & IC disorok)
  const grid = document.getElementById('staff-grid');
  if (grid) {
    grid.innerHTML = '';
    list.forEach(s => {
      const jam = Number(s.jam) || 0;
      const pct = Math.min(100, Math.round((jam / 42) * 100));
      const card = document.createElement('div');
      card.className = 'glass-card staff-card';
      card.innerHTML = `
        <div class="staff-header">
          <div>
            <div class="staff-name">${esc(s.nama)}</div>
            <div class="staff-role">${esc(s.jawatan || '-')} ${s.ic ? '• ' + esc(maskIC(s.ic)) : ''}</div>
          </div>
          <span class="hours-pill">${jam} Jam</span>
        </div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
      `;
      card.onclick = () => {
        if (filterSelect) filterSelect.value = s.id;
        window.renderTable();
        const section = document.getElementById('pengurusan');
        if (section) section.scrollIntoView({ behavior: 'smooth' });
      };
      grid.appendChild(card);
    });
  }

  window.renderTable();
}

// Fungsi Carian Pantas Nama / No. IC (boleh cari guna IC penuh walaupun paparan disorok)
window.handleQuickSearch = function (keyword) {
  window.quickSearchTerm = (keyword || '').trim().toUpperCase();
  window.renderTable();
};

// 6. Papar Jadual Rekod Kursus (Sorting Nama A-Z & Turutan Tarikh)
window.renderTable = function () {
  const filterEl = document.getElementById('filter-staff');
  const monthEl = document.getElementById('filter-month-picker');
  const dateEl = document.getElementById('filter-date-picker');
  const tbody = document.getElementById('course-tbody');
  if (!tbody) return;

  const selectedStaff = filterEl ? filterEl.value : 'ALL';
  const selectedMonth = monthEl ? monthEl.value : '';
  const selectedDate = dateEl ? dateEl.value : '';
  const q = window.quickSearchTerm || '';

  const staffMap = {};
  (window.staffData || []).forEach(s => { staffMap[s.id] = s; });

  let filtered = coursesData.filter(c => {
    const s = staffMap[c.staffId] || {};
    const namaPegawai = (s.nama || c.staffId || '').toUpperCase();
    const icPegawai = (s.ic || c.ic || '').toUpperCase();

    const matchStaff = selectedStaff === 'ALL' || c.staffId === selectedStaff;
    const matchSearch = !q || namaPegawai.includes(q) || icPegawai.includes(q);

    let matchMonth = true;
    if (selectedMonth) {
      const [y, m] = selectedMonth.split('-');
      matchMonth = String(c.tarikh || '').includes(`.${m}.${y}`) || String(c.tarikh || '').startsWith(selectedMonth);
    }

    let matchDate = true;
    if (selectedDate) {
      const disp = formatToDisplayDate(selectedDate);
      matchDate = String(c.tarikh || '').includes(disp) || c.tarikh === selectedDate;
    }

    return matchStaff && matchSearch && matchMonth && matchDate;
  });

  filtered.sort((a, b) => {
    const namaA = (staffMap[a.staffId]?.nama || a.staffId || '');
    const namaB = (staffMap[b.staffId]?.nama || b.staffId || '');
    const cmpName = namaA.localeCompare(namaB, 'ms');
    if (cmpName !== 0) return cmpName;
    return parseSortableDate(a.tarikh) - parseSortableDate(b.tarikh);
  });

  tbody.innerHTML = '';
  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--muted);">Tiada rekod kursus ditemui untuk pilihan ini.</td></tr>';
    return;
  }

  filtered.forEach(c => {
    const namaPapar = staffMap[c.staffId]?.nama || c.staffId || '-';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${esc(namaPapar)}</strong></td>
      <td>${esc(c.tajuk || '-')}</td>
      <td>${esc(c.anjuran || '-')}</td>
      <td>${esc(c.tarikh || '-')}</td>
      <td><span class="hours-pill">${Number(c.jam) || 0}j</span></td>
    `;
    tbody.appendChild(tr);
  });
};

// 7. Hantar Borang Tambah Kursus (dengan validasi input)
const courseForm = document.getElementById('course-form');
if (courseForm) {
  courseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawInput = document.getElementById('form-staff').value.trim().toUpperCase();
    const ic = document.getElementById('form-ic').value.trim().replace(/[^0-9]/g, '');
    const jabatan = document.getElementById('form-jabatan').value;
    const tajuk = document.getElementById('form-tajuk').value.trim().slice(0, 200);
    const anjuran = document.getElementById('form-anjuran').value;
    const isoDate = document.getElementById('form-tarikh').value;
    const tarikh = formatToDisplayDate(isoDate);
    const tempat = document.getElementById('form-tempat').value.trim().slice(0, 150);
    const jam = Number(document.getElementById('form-jam').value) || 0;

    if (!rawInput || !tajuk || !tarikh) {
      alert('Sila lengkapkan nama pegawai, tajuk kursus, dan tarikh.');
      return;
    }

    if (jam < 1 || jam > 100) {
      alert('Jumlah jam mestilah di antara 1 hingga 100 jam.');
      return;
    }

    const btn = courseForm.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = 'Menyimpan...'; }

    try {
      const existing = (window.staffData || []).find(
        s => (s.nama || '').toUpperCase() === rawInput ||
             s.id.toUpperCase() === rawInput ||
             (s.ic && s.ic === rawInput)
      );

      const staffId = existing ? existing.id : rawInput.replace(/[^A-Z0-9]+/g, '_');

      await addDoc(collection(db, 'rekod_kursus'), {
        staffId, ic: ic || (existing?.ic || ''), jabatan, tajuk, anjuran, tarikh, tempat, jam
      });

      if (existing) {
        const updatePayload = { jam: increment(jam) };
        if (ic && !existing.ic) updatePayload.ic = ic;
        if (jabatan) updatePayload.jabatan = jabatan;
        await updateDoc(doc(db, 'kakitangan', staffId), updatePayload);
      } else {
        await setDoc(doc(db, 'kakitangan', staffId), {
          nama: rawInput,
          ic: ic || '',
          jawatan: 'KAKITANGAN',
          jabatan: jabatan || 'KHIDMAT PENGURUSAN',
          jam: jam
        });
      }

      alert('Rekod kursus berjaya disimpan ke sistem!');
      courseForm.reset();
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan rekod: ' + err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Simpan Rekod Kursus'; }
    }
  });
}

// 8. Fungsi Jana Laporan Rasmi (Cetak / PDF) - Selamat XSS
window.printStaffReport = function () {
  const filterEl = document.getElementById('filter-staff');
  const monthEl = document.getElementById('filter-month-picker');
  const dateEl = document.getElementById('filter-date-picker');
  const tbody = document.getElementById('rpt-tbody');
  if (!tbody) {
    alert('Templat laporan tidak ditemui.');
    return;
  }

  const selectedId = filterEl ? filterEl.value : 'ALL';
  const selectedMonth = monthEl ? monthEl.value : '';
  const selectedDate = dateEl ? dateEl.value : '';
  const q = window.quickSearchTerm || '';

  const staffMap = {};
  (window.staffData || []).forEach(s => { staffMap[s.id] = s; });

  if (selectedId === 'ALL') {
    document.getElementById('rpt-nama').textContent = 'SEMUA PEGAWAI (RINGKASAN JABATAN)';
    document.getElementById('rpt-jawatan').textContent = '-';
    document.getElementById('rpt-jabatan').textContent = 'JABATAN KHIDMAT PENGURUSAN';
  } else {
    const s = staffMap[selectedId];
    document.getElementById('rpt-nama').textContent = s ? s.nama : selectedId;
    document.getElementById('rpt-jawatan').textContent = s ? (s.jawatan || '-') : '-';
    document.getElementById('rpt-jabatan').textContent = s ? (s.jabatan || 'JABATAN KHIDMAT PENGURUSAN') : 'JABATAN KHIDMAT PENGURUSAN';
  }

  let periodLabel = 'SEMUA TARIKH';
  if (selectedDate) {
    periodLabel = `TARIKH ${formatToDisplayDate(selectedDate)}`;
  } else if (selectedMonth) {
    const [y, m] = selectedMonth.split('-');
    periodLabel = `BULAN ${m}/${y}`;
  }
  document.getElementById('rpt-tarikh').textContent = `${new Date().toLocaleDateString('ms-MY')} (${periodLabel})`;

  let rows = coursesData.filter(c => {
    const s = staffMap[c.staffId] || {};
    const namaPegawai = (s.nama || c.staffId || '').toUpperCase();
    const icPegawai = (s.ic || c.ic || '').toUpperCase();

    const matchStaff = selectedId === 'ALL' || c.staffId === selectedId;
    const matchSearch = !q || namaPegawai.includes(q) || icPegawai.includes(q);

    let matchMonth = true;
    if (selectedMonth) {
      const [y, m] = selectedMonth.split('-');
      matchMonth = String(c.tarikh || '').includes(`.${m}.${y}`) || String(c.tarikh || '').startsWith(selectedMonth);
    }

    let matchDate = true;
    if (selectedDate) {
      const disp = formatToDisplayDate(selectedDate);
      matchDate = String(c.tarikh || '').includes(disp) || c.tarikh === selectedDate;
    }

    return matchStaff && matchSearch && matchMonth && matchDate;
  });

  rows.sort((a, b) => {
    const namaA = (staffMap[a.staffId]?.nama || a.staffId || '');
    const namaB = (staffMap[b.staffId]?.nama || b.staffId || '');
    const cmpName = namaA.localeCompare(namaB, 'ms');
    if (cmpName !== 0) return cmpName;
    return parseSortableDate(a.tarikh) - parseSortableDate(b.tarikh);
  });

  tbody.innerHTML = '';
  let totalJam = 0;

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Tiada rekod kursus ditemui untuk pilihan ini.</td></tr>';
  } else {
    rows.forEach((c, i) => {
      const jam = Number(c.jam) || 0;
      totalJam += jam;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="text-align:center;">${i + 1}</td>
        <td>${esc(c.tajuk || '-')}</td>
        <td>${esc(c.anjuran || '-')}</td>
        <td style="text-align:center;">${esc(c.tarikh || '-')}</td>
        <td>${esc(c.tempat || '-')}</td>
        <td style="text-align:center;">${jam}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  const totalRow = document.createElement('tr');
  totalRow.innerHTML = `
    <td colspan="5" class="rpt-total">JUMLAH JAM TERKUMPUL (${esc(periodLabel)})</td>
    <td style="text-align:center; font-weight:bold;">${totalJam}</td>
  `;
  tbody.appendChild(totalRow);

  window.print();
};