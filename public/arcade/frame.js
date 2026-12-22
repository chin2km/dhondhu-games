// Arcade games run in an iframe; this keeps their light/dark look in step with the site.
(function () {
  function applyTheme() {
    var mode = 'light';
    try { mode = JSON.parse(localStorage.getItem('dhondhu-games')).state.mode; } catch (e) {}
    document.documentElement.dataset.theme = mode === 'dark' ? 'dark' : 'light';
  }
  applyTheme();
  addEventListener('storage', function (e) { if (e.key === 'dhondhu-games') applyTheme(); });
})();
