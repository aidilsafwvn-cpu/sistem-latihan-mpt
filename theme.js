// theme.js - Pengurus Tema Light / Dark Mode (Segerak antara index.html & admin.html)
(function () {
  const STORAGE_KEY = 'mpt_theme';

  function applyTheme(mode) {
    const isDark = mode === 'dark';
    document.body.classList.toggle('dark-mode', isDark);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
    }

    // Tukar warna latar belakang 3D secara langsung jika fungsi wujud
    if (typeof window.setScene3DTheme === 'function') {
      window.setScene3DTheme(isDark);
    }
  }

  // Semak pilihan terakhir pengguna (default: light)
  const savedTheme = localStorage.getItem(STORAGE_KEY) || 'light';
  applyTheme(savedTheme);

  // Pasang event listener pada butang togol
  window.toggleTheme = function () {
    const isCurrentlyDark = document.body.classList.contains('dark-mode');
    const nextTheme = isCurrentlyDark ? 'light' : 'dark';
    localStorage.setItem(STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  };

  // Pastikan warna 3D dikemas kini sebaik sahaja DOM siap
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(localStorage.getItem(STORAGE_KEY) || 'light');
  });
})();