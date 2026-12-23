# 在 ChatGPT 里写飞书文档

**输入 `@飞书`，把当前对话整理成一篇飞书文档。电脑关机也能用。**

> @飞书 把上面的讨论整理成会议纪要，列出决定、负责人和截止日期，新建一篇飞书文档并把链接发给我。

还能按标题搜索、读取原文、在末尾追加内容，或替换指定的一段文字。修改前会核对文档版本和原文。

## 怎么用

1. 在支持 ChatGPT Sites 的账号中[部署自己的私有版](#部署)。每个人都用自己的飞书授权。
2. 打开站点，点击「开始连接」。在飞书确认个人应用，再返回站点授权文档访问。
3. 安装站点生成的插件。在支持插件的对话里输入 `@飞书`，选「飞书文档 · 云端助手」。

首次使用，可以先问「检查飞书连接状态，不读写任何文档」。

## 部署

在能创建 Sites 的 ChatGPT 或 Codex 对话里附上 [worker.mjs](./worker.mjs) 和 [0000_feishu.sql](./0000_feishu.sql)，发送以下指令。

```text
创建一个仅我可访问的 ChatGPT Site，名称为「飞书文档 · 云端助手」。
用 worker.mjs 作为 Worker ES 模块入口，构建到 dist/server/index.js。
把 0000_feishu.sql 作为 drizzle/ 下的首个 D1 迁移。
在 .openai/hosting.json 中保留实际 project_id，设置 d1 为 "DB"、capabilities 为 ["mcp"]。
安全生成 32 字节随机密钥，用标准 Base64 编码后写入站点密钥 FEISHU_VAULT_KEY。
不要在聊天、源码或日志中输出密钥。把站点的 HTTPS 来源地址写入 SITE_ORIGIN。
私有发布后，给我站点链接和插件安装入口。不要开通额外付费。
```

只在由 ChatGPT Sites 验证调用身份的私有站点运行。站点把登录凭证加密保存在 D1 中，文档正文只在请求中处理。断开连接会清除本站凭证，撤销应用授权需在飞书完成。

## 验证

```sh
node --test test.mjs
```

使用 Node.js 24，测试数据来自本地模拟，无需飞书账号。原型已在 ChatGPT 网页版和 Codex 新对话中验证插件可选。手机端入口、建站权限和用量限制取决于账号与客户端。

[ChatGPT Sites 插件说明](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) · [托管用量与费用](https://learn.chatgpt.com/docs/sites/usage-and-cost) · [飞书 CLI](https://github.com/larksuite/cli)

这是独立社区项目，参考飞书 CLI 的设备授权和文档操作流程，通过飞书开放平台 API 工作。MIT 许可。
