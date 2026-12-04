/* Cici 官网 · 云服务初始化（所有页面共用）
   通过 CDN 引入 WorkBuddy Cloud SDK，使用 publicConfig 初始化唯一客户端 */
(function () {
  window.CICI_PUBLIC_CONFIG = {
    endpoint: "https://cici-beauty.app.workbuddy.host",
    publishableKey: "wbpk_lV2kdJDp6FTli176Y55OcK_y7rsFMZveipbUAAOfSRjAxp7q81z1G5G",
  };

  // CDN 脚本加载完成后初始化；失败时静默降级为"未登录"状态（仅影响登录相关功能）
  function init() {
    if (!window.WorkBuddyCloud || !window.WorkBuddyCloud.createWorkBuddyCloud) {
      console.warn("WorkBuddy Cloud SDK 未加载，登录与云端数据功能暂不可用");
      window.cloud = null;
      document.dispatchEvent(new CustomEvent("cloud:ready"));
      return;
    }
    window.cloud = window.WorkBuddyCloud.createWorkBuddyCloud({
      endpoint: window.CICI_PUBLIC_CONFIG.endpoint,
      publishableKey: window.CICI_PUBLIC_CONFIG.publishableKey,
    });
    document.dispatchEvent(new CustomEvent("cloud:ready"));
  }

  if (window.WorkBuddyCloud) {
    init();
  } else {
    window.addEventListener("load", function () {
      if (!window.cloud) init();
    });
  }
})();
