/* Cici 官网 · 产品页：从云端数据库读取产品，支持分类筛选 */
(function () {
  "use strict";

  // 静态兜底数据（云数据库不可用时仍可正常展示）
  var FALLBACK = [
    { id: 1, name: "星璨九色眼影盘 · 落日玫瑰", category: "彩妆", price: 219, description: "九色渐变玫瑰调，哑光与珠光细腻配比，粉质软糯服帖，日常通勤到晚宴妆容一盘搞定。", image: "assets/product-eyeshadow.jpeg" },
    { id: 2, name: "丝绒哑光唇膏 · 勃艮第红", category: "彩妆", price: 169, description: "高定丝绒质地，雾面不拔干，显色饱满持久一整天，一抹勾勒优雅气场。", image: "assets/product-lipstick.jpeg" },
    { id: 3, name: "恒颜持妆粉底液 · 24H", category: "底妆", price: 259, description: "轻盈奶油质地，遮瑕透气不闷肤，24 小时持妆贴合，呈现柔焦般自然裸感肌。", image: "assets/product-foundation.jpeg" },
    { id: 4, name: "花漾女士淡香水", category: "香氛", price: 459, description: "前调柑橘清新，中调玫瑰茉莉绽放，尾调麝香温润悠长，优雅而不张扬。", image: "assets/product-perfume.jpeg" },
    { id: 5, name: "水光修护精华液 30ml", category: "护肤", price: 189, description: "滴管设计精准取用，玻尿酸复配烟酰胺，提亮肤色、深层补水，肌肤重现透亮水光感。", image: "assets/cat-skincare.png" },
    { id: 6, name: "玻尿酸轻盈补水面膜 5片装", category: "护肤", price: 129, description: "轻透天丝膜布，精华液充沛贴合，15 分钟密集补水，晒后急救与妆前打底皆宜。", image: "assets/cat-mask.png" },
    { id: 7, name: "香氛滋润身体乳礼盒", category: "身体护理", price: 159, description: "乳木果油与维生素 E 滋养配方，质地清爽易吸收，留香持久，洗护体验一步到位。", image: "assets/cat-bodycare.png" },
    { id: 8, name: "轻雾丝绒唇膏三支礼盒", category: "彩妆", price: 299, description: "豆沙、玫瑰、裸棕三支热门色号组合，黑金管身质感出众，自用送礼两相宜。", image: "assets/cat-makeup.png" }
  ];

  var grid = document.getElementById("product-grid");
  var loadingTip = document.getElementById("loading-tip");
  var filterBar = document.getElementById("filter-bar");
  var current = "全部";
  var ALL = [];

  function cardHtml(p) {
    var img = p.image || "assets/hero.png";
    return (
      '<div class="product-card reveal" data-cat="' + (p.category || "") + '">' +
        '<div class="ph"><span class="cat">' + escapeHtml(p.category || "") + '</span>' +
          '<img src="' + escapeHtml(img) + '" alt="' + escapeHtml(p.name || "") + '" loading="lazy" /></div>' +
        '<div class="info">' +
          '<h3>' + escapeHtml(p.name || "") + '</h3>' +
          '<p class="desc">' + escapeHtml(p.description || "") + '</p>' +
          '<div class="price-row">' +
            '<span class="price"><small>¥</small>' + (p.price != null ? p.price : "") + '</span>' +
            '<button class="ask" data-name="' + escapeHtml(p.name || "") + '">询价</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function render(list) {
    if (!list.length) {
      grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--muted)">该分类暂无产品。</p>';
      return;
    }
    grid.innerHTML = list.map(cardHtml).join("");
    bindAsk();
    // 触发浮现
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.1 });
      grid.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
    } else {
      grid.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    }
  }

  function applyFilter(cat) {
    current = cat;
    var list = cat === "全部" ? ALL : ALL.filter(function (p) { return p.category === cat; });
    render(list);
  }

  function bindAsk() {
    grid.querySelectorAll(".ask").forEach(function (b) {
      b.addEventListener("click", function () {
        var name = encodeURIComponent(b.getAttribute("data-name") || "");
        location.href = "contact.html?product=" + name + "#inquiry";
      });
    });
  }

  if (filterBar) {
    filterBar.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      filterBar.querySelectorAll("button").forEach(function (x) { x.classList.remove("active"); });
      btn.classList.add("active");
      applyFilter(btn.getAttribute("data-cat"));
    });
  }

  function loadFromCloud() {
    if (!window.cloud) return Promise.reject(new Error("cloud-unavailable"));
    return cloud.database
      .from("products")
      .select("id, name, category, price, description, image")
      .order("sort_order", { ascending: true })
      .then(function (res) {
        if (res.error) throw res.error;
        return res.data || [];
      });
  }

  function start() {
    loadFromCloud()
      .then(function (rows) {
        ALL = rows.length ? rows : FALLBACK;
        applyFilter(current);
      })
      .catch(function () {
        ALL = FALLBACK;
        applyFilter(current);
      });
  }

  if (window.cloud) start();
  else document.addEventListener("cloud:ready", start, { once: true });
})();
