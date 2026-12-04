/* Cici 官网 · 联系页：咨询表单提交（云端数据库 + 云存储附件）与我的询价 */
(function () {
  "use strict";

  var form = document.getElementById("inquiry-form");
  var msg = document.getElementById("form-msg");
  var submitBtn = document.getElementById("submit-btn");
  var fileInput = document.getElementById("f-attach");
  var fileName = document.getElementById("file-name");
  var loginHint = document.getElementById("login-hint");
  var myBox = document.getElementById("my-inquiries");
  var listBox = document.getElementById("inquiry-list");

  function showMsg(text, ok) {
    msg.textContent = text;
    msg.className = "form-msg " + (ok ? "ok" : "err");
  }

  // 预填意向产品
  var params = new URLSearchParams(location.search);
  var product = params.get("product");
  if (product) {
    var pf = document.getElementById("f-product");
    if (pf) pf.value = product;
  }

  // 文件名展示
  if (fileInput) {
    fileInput.addEventListener("change", function () {
      fileName.textContent = fileInput.files.length ? fileInput.files[0].name : "";
    });
  }

  function uploadAttachment(file) {
    return cloud.auth.getSession().then(function (res) {
      var session = res && res.data ? res.data : null;
      if (!session || !session.user) {
        return Promise.reject(new Error("login-required"));
      }
      var uid = session.user.id;
      var ext = (file.name.split(".").pop() || "bin").toLowerCase();
      var safeName = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())) + "." + ext;
      var path = cloud.storage.userPath(uid, "inquiries/" + safeName);
      return cloud.storage.upload(path, file, { contentType: file.type || "application/octet-stream" })
        .then(function (r) {
          if (r.error) throw r.error;
          return path;
        });
    });
  }

  function insertInquiry(payload) {
    return cloud.database
      .from("inquiries")
      .insert(payload)
      .select()
      .then(function (r) {
        if (r.error) throw r.error;
        return r.data;
      });
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      showMsg("", true);
      var name = document.getElementById("f-name").value.trim();
      var message = document.getElementById("f-message").value.trim();
      if (!name || !message) {
        showMsg("请填写姓名与咨询内容。", false);
        return;
      }
      var file = fileInput && fileInput.files.length ? fileInput.files[0] : null;
      submitBtn.disabled = true;
      submitBtn.textContent = "提交中…";

      var done = function (attachmentPath) {
        var payload = {
          name: name,
          email: document.getElementById("f-email").value.trim(),
          phone: document.getElementById("f-phone").value.trim(),
          company: document.getElementById("f-company").value.trim(),
          product_interest: document.getElementById("f-product").value.trim(),
          message: message
        };
        if (attachmentPath) payload.attachment_path = attachmentPath;

        insertInquiry(payload)
          .then(function () {
            showMsg("提交成功！我们会尽快通过邮件或电话与您联系。", true);
            form.reset();
            if (fileName) fileName.textContent = "";
          })
          .catch(function (err) {
            showMsg("提交失败：" + (err && err.message ? err.message : "未知错误"), false);
          })
          .then(function () {
            submitBtn.disabled = false;
            submitBtn.textContent = "提交咨询";
          });
      };

      if (!file) {
        if (!window.cloud) {
          showMsg("咨询提交服务暂不可用，请稍后重试或邮件联系 hello@cici-beauty.com。", false);
          submitBtn.disabled = false; submitBtn.textContent = "提交咨询";
          return;
        }
        done(null);
        return;
      }

      // 有附件：需登录后上传到云存储
      if (!window.cloud) {
        showMsg("上传附件需登录账号，请先登录后再提交。", false);
        if (loginHint) loginHint.style.display = "flex";
        submitBtn.disabled = false; submitBtn.textContent = "提交咨询";
        return;
      }
      uploadAttachment(file)
        .then(function (path) { done(path); })
        .catch(function (err) {
          if (err && err.message === "login-required") {
            showMsg("上传附件需先登录账号，请登录后重试。", false);
            if (loginHint) loginHint.style.display = "flex";
          } else {
            showMsg("附件上传失败：" + (err && err.message ? err.message : "未知错误"), false);
          }
          submitBtn.disabled = false; submitBtn.textContent = "提交咨询";
        });
    });
  }

  /* ---------- 我的询价（登录后） ---------- */
  function loadMyInquiries() {
    cloud.database
      .from("inquiries")
      .select("id, name, product_interest, message, attachment_path, status, created_at")
      .order("created_at", { ascending: false })
      .then(function (r) {
        if (r.error) { listBox.innerHTML = '<p style="color:var(--muted)">读取失败。</p>'; return; }
        var rows = r.data || [];
        if (!rows.length) { listBox.innerHTML = '<p style="color:var(--muted)">暂无记录。</p>'; return; }
        listBox.innerHTML = rows.map(function (it) {
          var att = it.attachment_path
            ? '<a class="att" href="#" data-path="' + escapeHtml(it.attachment_path) + '">查看附件</a>'
            : "";
          var when = it.created_at ? new Date(it.created_at).toLocaleString("zh-CN") : "";
          return (
            '<div class="inquiry-item">' +
              '<div class="top"><b>' + escapeHtml(it.product_interest || it.name || "咨询") + '</b>' +
              '<span class="badge">' + escapeHtml(it.status || "new") + '</span></div>' +
              '<p>' + escapeHtml(it.message || "") + '</p>' +
              att +
              '<time>' + escapeHtml(when) + '</time>' +
            '</div>'
          );
        }).join("");

        listBox.querySelectorAll(".att").forEach(function (a) {
          a.addEventListener("click", function (e) {
            e.preventDefault();
            var p = a.getAttribute("data-path");
            cloud.storage.createSignedUrl(p, 600).then(function (res) {
              if (res.error || !res.data || !res.data.url) { alert("附件获取失败"); return; }
              window.open(res.data.url, "_blank");
            });
          });
        });
      });
  }

  function onAuth(detail) {
    var user = detail && detail.user;
    if (user) {
      if (myBox) myBox.style.display = "block";
      if (detail.available !== false) loadMyInquiries();
    } else {
      if (myBox) myBox.style.display = "none";
    }
  }

  document.addEventListener("auth:state", function (e) { onAuth(e.detail); });
  // 若事件已触发过，main.js 会在 cloud:ready 后再派发
})();
