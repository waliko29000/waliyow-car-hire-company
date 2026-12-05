/* notify.js — shows a 🔔 Notifications link (with unread count) in the user header
   ONLY when the admin has sent the user an unread notification.
   Once the user opens and reads their messages, the link disappears.
   Add this line just before </body> on every USER page:
       <script src="notify.js"></script>
*/
(function () {
  var MSG_PAGE = 'messages.html';
  var READ_DELAY = 2000; /* ms the user stays on messages page before they count as read */

  function getUser() {
    try { return JSON.parse(localStorage.getItem('currentUser') || '{}'); } catch (e) { return {}; }
  }
  function myEmail() {
    return String(getUser().email || '').toLowerCase();
  }
  function allMessages() {
    try { return JSON.parse(localStorage.getItem('adminMessages') || '[]'); } catch (e) { return []; }
  }
  function readIds(email) {
    try { return JSON.parse(localStorage.getItem('msgRead_' + email) || '[]'); } catch (e) { return []; }
  }
  function myMessages() {
    var email = myEmail();
    if (!email) return [];
    return allMessages().filter(function (m) {
      return String(m.to).toLowerCase() === email;
    });
  }
  function unreadCount() {
    var email = myEmail();
    if (!email) return 0;
    var read = readIds(email);
    return myMessages().filter(function (m) { return read.indexOf(m.id) === -1; }).length;
  }

  /* mark every message for this user as read */
  function markAllRead() {
    var email = myEmail();
    if (!email) return;
    var read = readIds(email);
    myMessages().forEach(function (m) {
      if (read.indexOf(m.id) === -1) read.push(m.id);
    });
    try { localStorage.setItem('msgRead_' + email, JSON.stringify(read)); } catch (e) {}
  }
  window.markAllMessagesRead = function () { markAllRead(); render(); };

  function onMessagesPage() {
    return location.pathname.split('/').pop().toLowerCase() === MSG_PAGE;
  }

  function injectStyle() {
    if (document.getElementById('notifyStyle')) return;
    var s = document.createElement('style');
    s.id = 'notifyStyle';
    s.textContent =
      '.notif-bell{position:relative;display:inline-flex;align-items:center;gap:4px;background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);color:#fff;padding:7px 13px;border-radius:25px;font-size:0.78em;font-weight:500;text-decoration:none;}' +
      '.notif-bell:hover{background:rgba(255,255,255,0.3);}' +
      '.notif-badge{background:#e74c3c;color:#fff;border-radius:10px;font-size:0.85em;font-weight:700;padding:1px 7px;min-width:18px;text-align:center;}';
    document.head.appendChild(s);
  }

  /* any messages link already hardcoded in the header (not created by this script) */
  function staticLinks(nav) {
    return Array.prototype.filter.call(
      nav.querySelectorAll('a[href="' + MSG_PAGE + '"]'),
      function (a) { return a.id !== 'notifBell'; }
    );
  }

  function render() {
    var bell = document.getElementById('notifBell');
    var nav = document.querySelector('header nav');

    /* not logged in, or no header on this page: make sure no link is left behind */
    if (!localStorage.getItem('isLoggedIn') || !nav) {
      if (bell) bell.remove();
      return;
    }

    var n = unreadCount();
    var statics = staticLinks(nav);

    /* nothing unread: remove the bell and hide any static messages link */
    if (n === 0) {
      if (bell) bell.remove();
      statics.forEach(function (a) { a.style.display = 'none'; });
      return;
    }

    /* unread: show static links again + the bell with the count */
    statics.forEach(function (a) { a.style.display = ''; });
    injectStyle();
    if (!bell) {
      bell = document.createElement('a');
      bell.id = 'notifBell';
      bell.className = 'notif-bell';
      bell.href = MSG_PAGE;
      var logout = document.getElementById('logoutBtn');
      if (logout && logout.parentNode === nav) nav.insertBefore(bell, logout);
      else nav.appendChild(bell);
    }
    bell.innerHTML = '\uD83D\uDD14 Notifications <span class="notif-badge">' + n + '</span>';
  }

  /* on the messages page: mark as read after a short delay, and also when leaving */
  if (onMessagesPage()) {
    setTimeout(function () { markAllRead(); render(); }, READ_DELAY);
    window.addEventListener('pagehide', markAllRead);
  }

  render();
  window.addEventListener('storage', render);
  setInterval(render, 15000);
})();
