# 在 ChatGPT 里写飞书文档

输入 `@飞书`，把当前对话整理成飞书文档，直接拿到链接。电脑关机也能用。

[![一键下载部署包（TXT）](./download.svg)](https://github.com/fduyudu/feishu-docs-for-chatgpt/releases/download/setup-v1/feishu-docs-setup.txt)

[备用下载](https://github.com/fduyudu/feishu-docs-for-chatgpt/releases/tag/setup-v1) · [查看部署包内容](./feishu-docs-setup.txt)

## 三步安装

开始前，请确认你的 ChatGPT 账号可以创建 [Sites 和插件](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites)。

1. **下载文件。** 点击上方蓝色按钮，保存 `feishu-docs-setup.txt`，无需解压。
2. **发给 ChatGPT。** 打开 [ChatGPT 网页版](https://chatgpt.com/)，新建对话，上传这个 TXT 文件，再复制发送下面这句话。

   ```text
   请按附件帮我部署一个仅自己可用的飞书文档助手。先检查权限，只用已有额度，不开通额外付费。
   ```

3. **安装并授权。** 等 ChatGPT 部署完成，点击插件卡片上的「安装」。打开它返回的站点链接，点「开始连接」，按提示在飞书确认创建个人应用并授权文档访问。

## 试一试

在支持插件的对话里输入 `@飞书`，选中「飞书文档 · 云端助手」，再告诉它要做什么。

> 把上面的讨论整理成会议纪要，列出决定、负责人和截止日期，新建一篇飞书文档并把链接发给我。

也可以按标题搜索文档、读取原文、追加内容或替换指定段落。

<details>
<summary>找不到插件，或想先检查连接？</summary>

- 在 ChatGPT 网页版打开「插件」→「个人」→「由我创建」，找到助手并安装。手机端入口取决于账号和客户端。
- 打开新对话，选中助手，发送「检查飞书连接状态，不读写任何文档」。如果提示未连接，回到自己的站点继续授权。
- 如果下载按钮没有显示，打开[发布页](https://github.com/fduyudu/feishu-docs-for-chatgpt/releases/tag/setup-v1)，在附件中选择 `feishu-docs-setup.txt`。

</details>

<details>
<summary>隐私与费用</summary>

每个人部署到自己的私有站点，使用自己的飞书账号和 [Sites 托管额度](https://learn.chatgpt.com/docs/sites/usage-and-cost)。请在飞书页面授权，不要把密码或密钥发到聊天里。

站点加密保存登录凭证，不保存文档正文。断开连接会清除本站凭证。如需撤销应用授权，请在飞书中操作。

</details>

<details>
<summary>开发者参考和本地测试</summary>

部署包包含 [Worker 源码](./worker.mjs)、[数据库结构](./0000_feishu.sql)、[测试](./test.mjs) 和 [MIT 许可证](./LICENSE)。用 Node.js 24 在仓库根目录运行以下命令，测试使用模拟数据，无需连接飞书。

```sh
node --test test.mjs
```

这是独立社区项目，参考[飞书 CLI](https://github.com/larksuite/cli) 的设备授权和文档操作流程，通过飞书开放平台 API 工作。

</details>
