/* Cici 官网 · 登录/注册：密码登录、验证码登录、带密码注册、忘记密码 */
(function () {
  "use strict";

  var msg = document.getElementById("auth-msg");
  var titleEl = document.getElementById("auth-title");
  var subEl = document.getElementById("auth-sub");

  function showMsg(text, ok) {
    msg.textContent = text;
    msg.className = "auth-msg " + (ok ? "ok" : "err");
  }
  function clearMsg() { msg.className = "auth-msg"; msg.textContent = ""; }

  // 跳转到来源页或首页
  function redirect() {
    var params = new URLSearchParams(location.search);
    var next = params.get("next") || "index.html";
    location.href = next.indexOf(".html") > -1 ? next : "index.html";
  }

  var TITLES = {
    password: ["欢迎回来", "登录以继续使用 Cici 服务"],
    otp: ["验证码登录", "输入邮箱获取验证码，快速登录"],
    signup: ["创建账号", "注册后享专属护肤顾问与我的询价"],
    forgot: ["重置密码", "验证邮箱后设置新密码"]
  };

  var forms = {
    password: document.getElementById("form-password"),
    otp: document.getElementById("form-otp"),
    signup: document.getElementById("form-signup"),
    forgot: document.getElementById("form-forgot")
  };

  function showForm(name) {
    Object.keys(forms).forEach(function (k) {
      if (forms[k]) forms[k].classList.toggle("show", k === name);
    });
    document.querySelectorAll(".auth-tabs button").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-tab") === name);
    });
    var t = TITLES[name] || TITLES.password;
    if (titleEl) titleEl.textContent = t[0];
    if (subEl) subEl.textContent = t[1];
    clearMsg();
  }

  // 选项卡切换
  document.querySelectorAll(".auth-tabs button").forEach(function (b) {
    b.addEventListener("click", function () { showForm(b.getAttribute("data-tab")); });
  });
  var toForgot = document.getElementById("to-forgot");
  var backLogin = document.getElementById("back-login");
  if (toForgot) toForgot.addEventListener("click", function (e) { e.preventDefault(); showForm("forgot"); });
  if (backLogin) backLogin.addEventListener("click", function (e) { e.preventDefault(); showForm("password"); });

  // 验证码冷却
  function cooldown(btn, seconds) {
    var original = btn.textContent;
    var left = seconds;
    btn.disabled = true;
    var timer = setInterval(function () {
      left--;
      btn.textContent = left + "s 后重发";
      if (left <= 0) { clearInterval(timer); btn.disabled = false; btn.textContent = original; }
    }, 1000);
  }

  function getField(form, name) {
    return form.querySelector('[name="' + name + '"]').value.trim();
  }

  function ensureCloud() {
    if (!window.cloud) {
      showMsg("登录服务暂不可用，请稍后在正式域名下重试。", false);
      return false;
    }
    return true;
  }

  /* ---------- 密码登录 ---------- */
  forms.password.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!ensureCloud()) return;
    var email = getField(forms.password, "email");
    var password = getField(forms.password, "password");
    if (!email || !password) { showMsg("请填写邮箱与密码。", false); return; }
    showMsg("登录中…", true);
    cloud.auth.signInWithPassword({ email: email, password: password })
      .then(function (res) {
        if (res.error) { showMsg("账号或密码错误。", false); return; }
        showMsg("登录成功，正在跳转…", true);
        setTimeout(redirect, 600);
      })
      .catch(function () { showMsg("登录失败，请稍后重试。", false); });
  });

  /* ---------- 验证码登录 ---------- */
  var otpSend = document.getElementById("otp-send");
  if (otpSend) otpSend.addEventListener("click", function () {
    if (!ensureCloud()) return;
    var email = getField(forms.otp, "email");
    if (!email) { showMsg("请先填写邮箱。", false); return; }
    otpSend.disabled = true;
    cloud.auth.signInWithOtp({ email: email })
      .then(function (res) {
        if (res.error) { showMsg(res.error.message || "验证码发送失败。", false); otpSend.disabled = false; return; }
        showMsg("验证码已发送至 " + email + "，请查收。", true);
        cooldown(otpSend, 60);
      })
      .catch(function () { showMsg("验证码发送失败，请稍后重试。", false); otpSend.disabled = false; });
  });

  forms.otp.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!ensureCloud()) return;
    var email = getField(forms.otp, "email");
    var code = getField(forms.otp, "code");
    if (!email || !code) { showMsg("请填写邮箱与验证码。", false); return; }
    showMsg("验证中…", true);
    cloud.auth.signInWithOtp({ email: email })
      .then(function (started) {
        if (started.error) { showMsg(started.error.message || "验证失败。", false); return; }
        return started.data.verify({ token: code }).then(function (completed) {
          if (completed.error) { showMsg("验证码错误，请重试。", false); return; }
          showMsg("登录成功，正在跳转…", true);
          setTimeout(redirect, 600);
        });
      })
      .catch(function () { showMsg("验证失败，请稍后重试。", false); });
  });

  /* ---------- 注册（邮箱验证码 + 密码） ---------- */
  var signupSend = document.getElementById("signup-send");
  if (signupSend) signupSend.addEventListener("click", function () {
    if (!ensureCloud()) return;
    var email = getField(forms.signup, "email");
    if (!email) { showMsg("请先填写邮箱。", false); return; }
    signupSend.disabled = true;
    cloud.auth.sendOtp({ email: email })
      .then(function (res) {
        if (res.error) { showMsg(res.error.message || "验证码发送失败。", false); signupSend.disabled = false; return; }
        showMsg("验证码已发送至 " + email + "，请查收。", true);
        cooldown(signupSend, 60);
        window.__signupVerificationId = res.data && res.data.verificationId;
        window.__signupIsExisting = res.data && res.data.isExistingUser;
      })
      .catch(function () { showMsg("验证码发送失败，请稍后重试。", false); signupSend.disabled = false; });
  });

  forms.signup.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!ensureCloud()) return;
    var email = getField(forms.signup, "email");
    var password = getField(forms.signup, "password");
    var code = getField(forms.signup, "code");
    if (!email || !password || !code) { showMsg("请填写邮箱、密码与验证码。", false); return; }
    if (password.length < 6) { showMsg("密码至少 6 位。", false); return; }
    showMsg("注册中…", true);

    var verifyCall;
    if (window.__signupVerificationId) {
      verifyCall = cloud.auth.verifyOtp({
        verificationId: window.__signupVerificationId,
        token: code,
        email: email,
        isExistingUser: !!window.__signupIsExisting,
        password: window.__signupIsExisting ? undefined : password
      });
    } else {
      verifyCall = cloud.auth.sendOtp({ email: email }).then(function (sent) {
        window.__signupVerificationId = sent.data && sent.data.verificationId;
        window.__signupIsExisting = sent.data && sent.data.isExistingUser;
        return cloud.auth.verifyOtp({
          verificationId: window.__signupVerificationId,
          token: code,
          email: email,
          isExistingUser: !!window.__signupIsExisting,
          password: window.__signupIsExisting ? undefined : password
        });
      });
    }

    verifyCall
      .then(function (verified) {
        if (verified.error) { showMsg(verified.error.message || "验证失败。", false); return; }
        // 已注册用户走登录提示
        if (window.__signupIsExisting) {
          showMsg("该邮箱已注册，请使用密码或验证码登录。", false);
          setTimeout(function () { showForm("password"); }, 1200);
          return;
        }
        return cloud.auth.signUp({
          email: email,
          password: password,
          verificationToken: verified.data && verified.data.verificationToken
        }).then(function (signed) {
          if (signed.error) { showMsg(signed.error.message || "注册失败。", false); return; }
          showMsg("注册成功，正在跳转…", true);
          setTimeout(redirect, 600);
        });
      })
      .catch(function (err) { showMsg((err && err.message) || "注册失败，请稍后重试。", false); });
  });

  /* ---------- 忘记密码 ---------- */
  var forgotSend = document.getElementById("forgot-send");
  if (forgotSend) forgotSend.addEventListener("click", function () {
    if (!ensureCloud()) return;
    var email = getField(forms.forgot, "email");
    if (!email) { showMsg("请先填写邮箱。", false); return; }
    forgotSend.disabled = true;
    cloud.auth.resetPasswordForEmail(email)
      .then(function (res) {
        if (res.error) { showMsg(res.error.message || "验证码发送失败。", false); forgotSend.disabled = false; return; }
        showMsg("重置验证码已发送至 " + email + "。", true);
        cooldown(forgotSend, 60);
        window.__forgotFlow = res.data;
      })
      .catch(function () { showMsg("验证码发送失败，请稍后重试。", false); forgotSend.disabled = false; });
  });

  forms.forgot.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!ensureCloud()) return;
    var email = getField(forms.forgot, "email");
    var code = getField(forms.forgot, "code");
    var password = getField(forms.forgot, "password");
    if (!email || !code || !password) { showMsg("请填写邮箱、验证码与新密码。", false); return; }
    if (password.length < 6) { showMsg("密码至少 6 位。", false); return; }

    var flow = window.__forgotFlow;
    var updateCall = flow
      ? Promise.resolve(flow)
      : cloud.auth.resetPasswordForEmail(email).then(function (r) { return r.data; });

    showMsg("处理中…", true);
    updateCall
      .then(function (data) {
        return data.updateUser({ nonce: code, password: password });
      })
      .then(function (res) {
        if (res.error) { showMsg(res.error.message || "重置失败。", false); return; }
        showMsg("密码已重置，正在前往登录…", true);
        setTimeout(function () { showForm("password"); }, 1000);
      })
      .catch(function (err) { showMsg((err && err.message) || "重置失败，请稍后重试。", false); });
  });
})();
