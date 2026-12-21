// admin.js
import {
  db, auth, collection, doc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot,
  signInWithEmailAndPassword, signOut, onAuthStateChanged
} from './firebase-config.js';

const loginView = document.getElementById('login-view');
const adminView = document.getElementById('admin-view');
const btnLogout = document.getElementById('btn-logout');

let localStaff = [];

// Helper keselamatan elak XSS
function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// Kawalan Akses Auth
onAuthStateChanged(auth, (user) => {
  if (user) {
    loginView.classList.add('hidden');
    adminView.classList.remove('hidden');
    btnLogout.classList.remove('hidden');
    listenStaff();
    listenJabatan();
    listenAnjuran();
  } else {
    loginView.classList.remove('hidden');
    adminView.classList.add('hidden');
    btnLogout.classList.add('hidden');
  }
});

// Log Masuk
document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    document.getElementById('login-error').textContent = '';
  } catch (err) {
    document.getElementById('login-error').textContent = 'Ralat log masuk: Emel atau kata laluan tidak sah.';
  }
});

btnLogout.addEventListener('click', () => signOut(auth));

// 1. Dengar perubahan data pegawai secara real-time (Susunan A-Z)
function listenStaff() {
  onSnapshot(collection(db, 'kakitangan'), (snap) => {
    localStaff = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.nama || a.id).localeCompare(b.nama || b.id, 'ms'));

    const tbody = document.getElementById('admin-staff-tbody');
    const select = document.getElementById('course-staff');
    if (tbody) tbody.innerHTML = '';
    if (select) select.innerHTML = '';

    localStaff.forEach((s) => {
      if (select) {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.nama} ${s.ic ? '[' + s.ic + ']' : ''}`;
        select.appendChild(opt);
      }

      if (tbody) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${esc(s.id)}</strong></td>
          <td>${esc(s.nama || '-')}<br><small style="color:var(--muted);">${esc(s.ic || '')}</small></td>
          <td>${esc(s.jawatan || '-')}</td>
          <td>${esc(s.jabatan || '-')}</td>
          <td style="text-align:center;"><span class="hours-pill">${Number(s.jam) || 0}j</span></td>
          <td>
            <div class="action-cell">
              <button type="button" class="secondary" style="padding:0.35rem 0.75rem; font-size:0.85rem;" onclick="window.editStaff('${esc(s.id)}')">Ubah</button>
              <button type="button" class="del-btn" onclick="window.removeStaff('${esc(s.id)}')">Padam</button>
            </div>
          </td>
        `;
        tbody.appendChild(tr);
      }
    });
  });
}

// 2. Dengar & Urus Senarai Jabatan
function listenJabatan() {
  const listEl = document.getElementById('admin-jabatan-list');
  if (!listEl) return;

  onSnapshot(collection(db, 'senarai_jabatan'), (snap) => {
    const items = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.nama || '').localeCompare(b.nama || '', 'ms'));

    listEl.innerHTML = '';
    if (items.length === 0) {
      listEl.innerHTML = '<li style="color:var(--muted);">Belum ada jabatan ditambah.</li>';
      return;
    }

    items.forEach(item => {
      const li = document.createElement('li');
      li.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:0.4rem 0; border-bottom:1px solid var(--border);';
      li.innerHTML = `
        <span>${esc(item.nama)}</span>
        <button class="del-btn" style="padding:0.2rem 0.5rem; font-size:0.75rem;" onclick="window.removeJabatan('${esc(item.id)}')">Padam</button>
      `;
      listEl.appendChild(li);
    });
  });
}

window.removeJabatan = async (id) => {
  if (!confirm('Padam nama jabatan ini dari dropdown?')) return;
  await deleteDoc(doc(db, 'senarai_jabatan', id));
};

document.getElementById('form-add-jabatan')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('new-jabatan-name');
  const nama = input.value.trim().toUpperCase().slice(0, 120);
  if (!nama) return;
  await addDoc(collection(db, 'senarai_jabatan'), { nama });
  input.value = '';
});

// 3. Dengar & Urus Senarai Anjuran
function listenAnjuran() {
  const listEl = document.getElementById('admin-anjuran-list');
  if (!listEl) return;

  onSnapshot(collection(db, 'senarai_anjuran'), (snap) => {
    const items = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (a.nama || '').localeCompare(b.nama || '', 'ms'));

    listEl.innerHTML = '';
    if (items.length === 0) {
      listEl.innerHTML = '<li style="color:var(--muted);">Belum ada penganjur ditambah.</li>';
      return;
    }

    items.forEach(item => {
      const li = document.createElement('li');
      li.style.cssText = 'display:flex; justify-content:space-between; align-items:center; padding:0.4rem 0; border-bottom:1px solid var(--border);';
      li.innerHTML = `
        <span>${esc(item.nama)}</span>
        <button class="del-btn" style="padding:0.2rem 0.5rem; font-size:0.75rem;" onclick="window.removeAnjuran('${esc(item.id)}')">Padam</button>
      `;
      listEl.appendChild(li);
    });
  });
}

window.removeAnjuran = async (id) => {
  if (!confirm('Padam nama penganjur ini dari dropdown?')) return;
  await deleteDoc(doc(db, 'senarai_anjuran', id));
};

document.getElementById('form-add-anjuran')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('new-anjuran-name');
  const nama = input.value.trim().toUpperCase().slice(0, 120);
  if (!nama) return;
  await addDoc(collection(db, 'senarai_anjuran'), { nama });
  input.value = '';
});

// Isi borang untuk ubah nama / IC / jawatan / jabatan
window.editStaff = (id) => {
  const s = localStaff.find(x => x.id === id);
  if (!s) return;
  document.getElementById('staff-id').value = s.id;
  document.getElementById('staff-nama').value = s.nama || '';
  const icEl = document.getElementById('staff-ic');
  if (icEl) icEl.value = s.ic || '';
  document.getElementById('staff-jawatan').value = s.jawatan || '';
  document.getElementById('staff-jabatan').value = s.jabatan || '';
  document.getElementById('staff-jam').value = s.jam || 0;
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.removeStaff = async (id) => {
  if (!confirm(`Padam pegawai ${id}?`)) return;
  await deleteDoc(doc(db, 'kakitangan', id));
};

// Simpan / Kemas Kini Pegawai
document.getElementById('staff-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('staff-id').value.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
  const icEl = document.getElementById('staff-ic');
  const data = {
    nama: document.getElementById('staff-nama').value.trim().toUpperCase(),
    jawatan: document.getElementById('staff-jawatan').value.trim().toUpperCase(),
    jabatan: document.getElementById('staff-jabatan').value.trim().toUpperCase(),
    jam: Math.max(0, Number(document.getElementById('staff-jam').value) || 0)
  };
  if (icEl) data.ic = icEl.value.trim().replace(/[^0-9]/g, '');

  await setDoc(doc(db, 'kakitangan', id), data, { merge: true });
  document.getElementById('staff-msg').textContent = `Maklumat ${id} berjaya disimpan ke Firebase!`;
  e.target.reset();
});

// Tambah Kursus & Kemas Kini Jumlah Jam Pegawai
document.getElementById('course-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const staffId = document.getElementById('course-staff').value;
  const jam = Math.min(100, Math.max(1, Number(document.getElementById('course-jam').value) || 0));
  await addDoc(collection(db, 'rekod_kursus'), {
    staffId,
    tajuk: document.getElementById('course-tajuk').value.trim().slice(0, 200),
    anjuran: document.getElementById('course-anjuran').value.trim().slice(0, 120),
    tarikh: document.getElementById('course-tarikh').value.trim(),
    tempat: document.getElementById('course-tempat').value.trim().slice(0, 150),
    jam
  });
  const s = localStaff.find(x => x.id === staffId);
  if (s) {
    await updateDoc(doc(db, 'kakitangan', staffId), { jam: (s.jam || 0) + jam });
  }
  document.getElementById('course-msg').textContent = 'Rekod kursus berjaya ditambah!';
  e.target.reset();
});

// Import Pukal Fail Excel terus ke Firestore
document.getElementById('excel-upload')?.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (evt) => {
    const wb = XLSX.read(evt.target.result, { type: 'binary' });
    for (const sheetName of wb.SheetNames) {
      if (sheetName.startsWith('Sheet')) continue;
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1 });
      if (rows.length < 7) continue;

      const id = sheetName.trim().toUpperCase().replace(/[^A-Z0-9_]+/g, '_');
      const nama = (rows[1] && rows[1][3]) ? String(rows[1][3]).trim() : id;
      const jawatan = (rows[2] && rows[2][3]) ? String(rows[2][3]).trim() : '-';
      const jabatan = (rows[3] && rows[3][3]) ? String(rows[3][3]).trim() : 'KHIDMAT PENGURUSAN';
      let totalJam = 0;

      for (let i = 6; i < rows.length; i++) {
        const r = rows[i];
        if (!r || !r[1]) continue;
        const tajuk = String(r[1]).trim();
        if (tajuk.toUpperCase() === 'JUMLAH JAM') {
          totalJam = Number(r[9]) || totalJam;
          break;
        }
        const jam = Number(r[9]) || 0;
        totalJam += jam;
        await addDoc(collection(db, 'rekod_kursus'), {
          staffId: id,
          tajuk,
          anjuran: r[5] ? String(r[5]).trim() : '-',
          tarikh: r[6] ? String(r[6]).trim() : '-',
          tempat: r[7] ? String(r[7]).trim() : '-',
          jam
        });
      }
      await setDoc(doc(db, 'kakitangan', id), { nama, jawatan, jabatan, jam: totalJam }, { merge: true });
    }
    alert('Semua data daripada fail Excel berjaya dimuat naik ke Firebase!');
  };
  reader.readAsBinaryString(file);
});