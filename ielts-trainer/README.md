# 雅思工作台

这是一个给你当前情况定制的雅思备考 PWA：工科研究生、六级 539、英二 72，默认目标为 Academic 7.0，周期 12 周。

## 直接运行

在本目录启动静态服务器：

```powershell
node server.mjs
```

然后打开：

```text
http://localhost:5173
```

## iPhone 使用

需要先把 `ielts-trainer` 部署到 HTTPS 静态托管，例如 GitHub Pages、Netlify、Vercel 或自己的服务器。然后在 iPhone Safari 打开网址，点分享按钮，选择“添加到主屏幕”。

## 多端同步

应用默认本地保存。电脑和 iPhone 同步需要 Supabase：

1. 新建 Supabase 项目。
2. 在 SQL Editor 运行 `supabase.sql`。
3. 复制 Project URL 和 anon public key。
4. 在应用的“同步”页填写 URL、anon key 和你自定的同步口令。
5. 在电脑点“推送到云端”，在 iPhone 填相同配置后点“从云端拉取”。

同步口令会被 SHA-256 后作为云端记录 ID。这个版本适合个人使用；如果要多人或高安全场景，下一步应改成 Supabase Auth 登录和用户级 RLS。
