/* Cici 官网 · 共享脚本：导航、登录态、滚动浮现 */
(function () {
  "use strict";

  /* ---------- 导航滚动状态 ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 30) header.classList.add("scrolled");
    else header.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 移动端菜单 ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var links = document.querySelector(".nav-links");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      links.classList.toggle("open");
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") links.classList.remove("open");
    });
  }

  /* ---------- 高亮当前页 ---------- */
  var path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".nav-links a").forEach(function (a) {
    var href = a.getAttribute("href");
    if (href === path) a.classList.add("active");
  });

  /* ---------- 滚动浮现 ---------- */
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* ---------- 登录态渲染 ---------- */
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  window.escapeHtml = escapeHtml;

  function renderAuthState(user) {
    var chip = document.querySelector(".user-chip");
    var loginLink = document.querySelector(".nav-login-link");
    if (!chip) return;
    if (user) {
      chip.classList.add("show");
      chip.classList.remove("hide-when-login");
      if (loginLink) loginLink.style.display = "none";
      var letter = (user.email || "?").trim().charAt(0).toUpperCase();
      chip.querySelector(".avatar").textContent = letter;
      var mail = chip.querySelector(".menu-mail");
      if (mail) mail.textContent = user.email || "";
    } else {
      chip.classList.remove("show");
      chip.classList.add("hide-when-login");
      if (loginLink) loginLink.style.display = "";
    }
  }
  window.renderAuthState = renderAuthState;

  function bindUserMenu() {
    var chip = document.querySelector(".user-chip");
    if (!chip) return;
    chip.querySelector(".avatar").addEventListener("click", function (e) {
      e.stopPropagation();
      var menu = chip.querySelector(".user-menu");
      if (menu) menu.classList.toggle("show");
    });
    document.addEventListener("click", function () {
      var menu = chip.querySelector(".user-menu");
      if (menu) menu.classList.remove("show");
    });
    var out = chip.querySelector(".btn-signout");
    if (out) {
      out.addEventListener("click", async function () {
        if (!window.cloud) return;
        await cloud.auth.signOut();
        location.href = "index.html";
      });
    }
  }

  function initAuth() {
    bindUserMenu();
    if (!window.cloud) {
      renderAuthState(null);
      document.dispatchEvent(new CustomEvent("auth:state", { detail: { user: null, available: false } }));
      return;
    }
    cloud.auth
      .getSession()
      .then(function (res) {
        var user = (res && res.data && res.data.user) || null;
        renderAuthState(user);
        document.dispatchEvent(new CustomEvent("auth:state", { detail: { user: user, available: true } }));
      })
      .catch(function () {
        renderAuthState(null);
        document.dispatchEvent(new CustomEvent("auth:state", { detail: { user: null, available: true } }));
      });

    cloud.auth.onAuthStateChange(function (event, session) {
      var user = (session && session.user) || null;
      renderAuthState(user);
      document.dispatchEvent(new CustomEvent("auth:state", { detail: { user: user, available: true } }));
    });
  }

  if (window.cloud) initAuth();
  else document.addEventListener("cloud:ready", initAuth, { once: true });
})();
