# MuseAPI-Video 安全绑定扩展（最小权限版）

这是我新写的、不用原项目那个扩展的替代品。

## 跟原版的区别

- 权限只有 `cookies` + `storage`，没有 `activeTab`
- host 权限只有 `https://muse.ai/*` 和 `http://127.0.0.1:8787/*`，删掉了 `http://*/*`、`https://*/*`
- 没有 content script，不注入任何页面
- 平台地址写死 `http://127.0.0.1:8787`，弹窗里不让填地址，Cookie 不可能被发到别的服务器
- 只读 `muse.ai` 一个域名的 Cookie

## 安装

1. Chrome 打开 `chrome://extensions`
2. 打开右上角“开发者模式”
3. 点“加载已解压的扩展程序”，选这个文件夹
4. 先在 Chrome 里登录 https://muse.ai/
5. 在平台里进“muse 导入 → 一键绑定”，生成绑定码
6. 点工具栏的扩展图标，粘贴绑定码，点“读取并绑定”

## 不用扩展的办法（最安全）

如果你连扩展都不想装，用手动粘贴：

1. 在已登录 muse.ai 的标签页按 F12 → Network → F5 刷新
2. 点任意一条发往 muse.ai 的请求 → Headers → 找到 `cookie:` 那行 → 右键 Copy value
3. 回平台 → “muse 导入” → “粘贴” → 粘贴 → 起个备注名 → 导入

全程是你自己动手复制，没有任何代码在后台读你的浏览器。
