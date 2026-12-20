import { db, collection, doc, setDoc, addDoc, updateDoc, onSnapshot, increment } from './firebase-config.js';

window.staffData = [];
let coursesData = [];

// 1. Tarik data kakitangan secara real-time dari Firebase
onSnapshot(collection(db, 'kakitangan'), (snap) => {
  window.staffData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  refreshUI();
  if (typeof window.rebuildStaff3DNodes === 'function') {
    window.rebuildStaff3DNodes(window.staffData);
  }
});

// 2. Tarik data rekod kursus secara real-time dari Firebase
onSnapshot(collection(db, 'rekod_kursus'), (snap) => {
  coursesData = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  refreshUI();
});

// 3. Kemas kini KPI, Dropdown, Datalist & Kad Pegawai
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

  // Isi dropdown filter pegawai (dalam jadual)
  const filterSelect = document.getElementById('filter-staff');
  if (filterSelect) {
    const prevVal = filterSelect.value || 'ALL';
    filterSelect.innerHTML = `<option value="ALL">Semua Pegawai (${list.length} Orang)</option>`;
    list.forEach(s => {
      filterSelect.innerHTML += `<option value="${s.id}">${s.nama} (${s.jam || 0} Jam)</option>`;
    });
    if ([...filterSelect.options].some(o => o.value === prevVal)) {
      filterSelect.value = prevVal;
    }
  }

  // Isi senarai cadangan (datalist) untuk borang Tambah Kursus (#staff-list)
  const staffList = document.getElementById('staff-list');
  if (staffList) {
    staffList.innerHTML = '';
    list.forEach(s => {
      const opt = document.createElement('option');
      opt.value = s.nama || s.id;
      staffList.appendChild(opt);
    });
  }

  // Bina kad prestasi pegawai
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
            <div class="staff-name">${s.nama}</div>
            <div class="staff-role">${s.jawatan || '-'}</div>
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

// Helper: Ambil kod bulan ('01'-'12') daripada format tarikh seperti "14.01.2026" atau "08-10.10.2026"
function getMonthFromDate(tarikhStr) {
  if (!tarikhStr) return '';
  const match = String(tarikhStr).match(/\.(\d{2})\.\d{4}/);
  return match ? match[1] : '';
}

const MONTH_NAMES = {
  '01': 'JANUARI', '02': 'FEBRUARI', '03': 'MAC', '04': 'APRIL',
  '05': 'MEI', '06': 'JUN', '07': 'JULAI', '08': 'OGOS',
  '09': 'SEPTEMBER', '10': 'OKTOBER', '11': 'NOVEMBER', '12': 'DISEMBER'
};

// 4. Papar Jadual Rekod Kursus (Tapis Pegawai + Bulan)
window.renderTable = function () {
  const filterEl = document.getElementById('filter-staff');
  const monthEl = document.getElementById('filter-month');
  const tbody = document.getElementById('course-tbody');
  if (!filterEl || !tbody) return;

  const selectedStaff = filterEl.value;
  const selectedMonth = monthEl ? monthEl.value : 'ALL';
  tbody.innerHTML = '';

  const filtered = coursesData.filter(c => {
    const matchStaff = selectedStaff === 'ALL' || c.staffId === selectedStaff;
    const matchMonth = selectedMonth === 'ALL' || getMonthFromDate(c.tarikh) === selectedMonth;
    return matchStaff && matchMonth;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:var(--muted);">Tiada rekod kursus untuk pilihan ini.</td></tr>';
    return;
  }

  filtered.forEach(c => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${c.staffId || '-'}</strong></td>
      <td>${c.tajuk || '-'}</td>
      <td>${c.anjuran || '-'}</td>
      <td>${c.tarikh || '-'}</td>
      <td><span class="hours-pill">${c.jam || 0}j</span></td>
    `;
    tbody.appendChild(tr);
  });
};

// 5. Fungsi Jana Laporan Rasmi (Tapis Pegawai + Bulan)
window.printStaffReport = function () {
  const filterEl = document.getElementById('filter-staff');
  const monthEl = document.getElementById('filter-month');
  const selectedId = filterEl ? filterEl.value : 'ALL';
  const selectedMonth = monthEl ? monthEl.value : 'ALL';
  const listStaff = window.staffData || [];
  const tbody = document.getElementById('rpt-tbody');
  if (!tbody) return;

  tbody.innerHTML = '';
  let totalJam = 0;

  if (selectedId === 'ALL') {
    document.getElementById('rpt-nama').textContent = 'SEMUA PEGAWAI (RINGKASAN JABATAN)';
    document.getElementById('rpt-jawatan').textContent = '-';
    document.getElementById('rpt-jabatan').textContent = 'JABATAN KHIDMAT PENGURUSAN';
  } else {
    const s = listStaff.find(x => x.id === selectedId);
    document.getElementById('rpt-nama').textContent = s ? s.nama : selectedId;
    document.getElementById('rpt-jawatan').textContent = s ? s.jawatan : '-';
    document.getElementById('rpt-jabatan').textContent = s ? s.jabatan : 'JABATAN KHIDMAT PENGURUSAN';
  }

  const monthLabel = selectedMonth === 'ALL' ? 'SEMUA BULAN' : `BULAN ${MONTH_NAMES[selectedMonth]}`;
  document.getElementById('rpt-tarikh').textContent = `${new Date().toLocaleDateString('ms-MY')} (${monthLabel})`;

  const rows = coursesData.filter(c => {
    const matchStaff = selectedId === 'ALL' || c.staffId === selectedId;
    const matchMonth = selectedMonth === 'ALL' || getMonthFromDate(c.tarikh) === selectedMonth;
    return matchStaff && matchMonth;
  });

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Tiada rekod kursus ditemui untuk bulan ini.</td></tr>';
  } else {
    rows.forEach((c, i) => {
      const jam = Number(c.jam) || 0;
      totalJam += jam;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="text-align:center;">${i + 1}</td>
        <td>${c.tajuk || '-'}</td>
        <td>${c.anjuran || '-'}</td>
        <td style="text-align:center;">${c.tarikh || '-'}</td>
        <td>${c.tempat || '-'}</td>
        <td style="text-align:center;">${jam}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  const totalRow = document.createElement('tr');
  totalRow.innerHTML = `
    <td colspan="5" class="rpt-total">JUMLAH JAM TERKUMPUL (${monthLabel})</td>
    <td style="text-align:center; font-weight:bold;">${totalJam}</td>
  `;
  tbody.appendChild(totalRow);

  window.print();
};

// 6. Hantar Borang Tambah Kursus (Boleh taip nama sendiri atau pilih dari senarai)
const courseForm = document.getElementById('course-form');
if (courseForm) {
  courseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const rawName = document.getElementById('form-staff').value.trim().toUpperCase();
    const tajuk = document.getElementById('form-tajuk').value.trim();
    const anjuran = document.getElementById('form-anjuran').value.trim();
    const tarikh = document.getElementById('form-tarikh').value.trim();
    const tempat = document.getElementById('form-tempat').value.trim();
    const jam = Number(document.getElementById('form-jam').value) || 0;

    if (!rawName) {
      alert('Sila taip atau pilih nama pegawai terlebih dahulu.');
      return;
    }

    const btn = courseForm.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
    }

    try {
      const existing = (window.staffData || []).find(
        s => (s.nama || '').toUpperCase() === rawName || s.id.toUpperCase() === rawName
      );

      const staffId = existing ? existing.id : rawName.replace(/[^A-Z0-9]+/g, '_');

      await addDoc(collection(db, 'rekod_kursus'), {
        staffId,
        tajuk,
        anjuran,
        tarikh,
        tempat,
        jam
      });

      if (existing) {
        await updateDoc(doc(db, 'kakitangan', staffId), {
          jam: increment(jam)
        });
      } else {
        await setDoc(doc(db, 'kakitangan', staffId), {
          nama: rawName,
          jawatan: 'KAKITANGAN',
          jabatan: 'KHIDMAT PENGURUSAN',
          jam: jam
        });
      }

      alert('Rekod kursus berjaya disimpan ke sistem!');
      courseForm.reset();
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan rekod: ' + err.message);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Simpan Rekod';
      }
    }
  });
}