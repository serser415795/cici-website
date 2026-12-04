# Cici 化妆品官网

Cici 化妆品品牌官网 —— 以东方美学为魂，以科技配方为骨。纯静态站点，无需构建步骤，克隆后即可直接打开浏览。

## 页面

| 页面 | 文件 | 说明 |
| --- | --- | --- |
| 首页 | `index.html` | 品牌主视觉、Hero 视频、产品与工厂展示 |
| 产品服务 | `products.html` | 彩妆、护肤、香氛、身体护理分类与产品详情 |
| 关于我们 | `about.html` | 品牌故事、发展历程与资质认证 |
| 联系我们 | `contact.html` | 在线留言与附件上传 |
| 登录 / 注册 | `login.html` | 账号登录、注册与找回密码 |

## 目录结构

```
cici-website/
├── index.html          # 首页
├── products.html       # 产品服务
├── about.html          # 关于我们
├── contact.html        # 联系我们
├── login.html          # 登录 / 注册
├── css/
│   └── style.css       # 全站样式（配色、排版、组件、响应式）
├── js/
│   ├── main.js         # 共享脚本：导航、登录态、滚动浮现
│   ├── products.js     # 产品筛选与详情
│   ├── contact.js      # 留言表单与附件上传
│   ├── login.js        # 登录 / 注册 / 找回密码
│   └── cloud.js        # 云服务客户端初始化
└── assets/             # 图片与首页视频
```

## 本地预览

站点为纯静态页面，任选一种方式：

```bash
# 方式一：Python 自带静态服务器
python -m http.server 8000

# 方式二：Node.js
npx serve .
```

然后访问 <http://localhost:8000>。

也可以直接双击 `index.html` 打开，但由于浏览器对 `file://` 协议的限制，云服务（登录、留言）相关功能可能无法正常工作，建议使用本地服务器。

## 云服务

`js/cloud.js` 通过 CDN 加载 WorkBuddy Cloud SDK，并用 `publishableKey` 初始化客户端。该密钥按设计面向浏览器公开，仅用于标识应用，权限由服务端控制，因此可以随源码一起提交。

SDK 加载失败或未配置时，登录相关功能会静默降级为「未登录」状态，其余页面内容不受影响。

## 部署

### GitHub Pages

1. 进入仓库 `Settings` → `Pages`
2. `Source` 选择 `Deploy from a branch`
3. 分支选择 `main`，目录选择 `/ (root)`，保存
4. 稍等片刻即可通过 `https://<用户名>.github.io/cici-website/` 访问

### 其他静态托管

整个目录可直接上传到任意静态托管服务（Netlify、Vercel、对象存储 + CDN 等），无需构建。

## 说明

- 外部依赖仅为两个 CDN：Google Fonts（Noto Serif SC）与 WorkBuddy Cloud SDK
- 移动端已做响应式适配
