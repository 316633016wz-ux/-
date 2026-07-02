# 雅思工作台项目记忆

更新时间：2026-07-02

## 项目目标

本项目要逐步做成一个可以直接学习、练习、刷题、复盘雅思的软件。使用者是工科研究生，英语基础为：四年前 CET-6 539，去年考研英语二 72。当前目标不是做普通打卡工具，而是做一个能围绕雅思 Academic 备考全过程迭代的学习系统。

长期方向：

- 在电脑和 iOS 手机上都能使用。
- 学习数据可以同步。
- 软件内可以完成学习、训练、刷题、错题复盘、模考记录。
- 后续可以逐代完善，每次迭代通过 Git 留下版本记录，并由用户上传 GitHub 保存进度。

## 当前版本状态

当前版本是一个零依赖静态 PWA 原型，目录为 `ielts-trainer`。

已实现文件：

- `index.html`：应用入口。
- `styles.css`：响应式界面样式，支持电脑和手机布局。
- `app.js`：核心学习工作台逻辑。
- `manifest.webmanifest`：PWA 配置，可用于添加到 iPhone 主屏幕。
- `sw.js`：基础离线缓存。
- `app-icon.svg`：应用图标。
- `server.mjs`：本地 Node 静态服务器。
- `supabase.sql`：Supabase 云同步表结构和基础 RLS 策略。
- `README.md`：运行、iPhone 使用、Supabase 同步说明。
- `PROJECT_MEMORY.md`：当前项目上下文和迭代记忆。

## 当前功能

### 1. 今日学习总览

- 显示当前备考阶段。
- 显示第几周、距离考试天数。
- 根据默认 12 周周期生成今日任务。
- 可以勾选任务完成状态。
- 显示今日完成率、目标分、累计训练分钟、最近模考分数。
- 显示最近 14 天学习痕迹。

### 2. 12 周个性化计划

默认按以下阶段规划：

- 第 1-2 周：恢复语感。
- 第 3-6 周：专项突破。
- 第 7-10 周：真题提速。
- 第 11-12 周：冲刺模考。

可调整：

- 名称。
- 每天学习分钟数。
- 考试日期。
- 总分目标。
- 听力、阅读、写作、口语单项目标。
- 当前重点。

### 3. 四科训练记录

已支持记录：

- 听力。
- 阅读。
- 写作。
- 口语。

每次记录包括：

- 日期。
- 训练分钟数。
- 材料来源。
- 训练结果。
- 复盘笔记。

### 4. 错题和表达本

已支持：

- 添加错题。
- 标记错题是否解决。
- 添加可复用表达。
- 给表达记录主题和使用场景。

当前设计原则：

- 一个错题只保留一个主因。
- 一个表达必须写清楚使用场景。

### 5. 模考记录

已支持记录：

- 日期。
- 套题来源。
- Listening 分数。
- Reading 分数。
- Writing 分数。
- Speaking 分数。
- 自动计算 Overall。
- 记录模考结论。

### 6. 本地保存与云同步

当前数据默认保存在浏览器 `localStorage`。

已实现 Supabase REST 同步接口：

- 保存 Supabase URL。
- 保存 anon key。
- 保存同步口令。
- 推送到云端。
- 从云端拉取并合并。
- 本地 JSON 导出。
- 本地 JSON 导入。
- 清空本地数据。

同步口令会通过 SHA-256 转成云端记录 ID。

注意：当前同步适合个人使用。未来如果要提高安全性，应改为 Supabase Auth 登录和用户级 RLS。

## 已验证内容

- `node --check app.js` 通过。
- `node --check server.mjs` 通过。
- 使用 Node 启动 `server.mjs` 后，HTTP 请求 `index.html` 和 `app.js` 返回 `200`。

未完成的验证：

- 内置浏览器访问 `localhost:5173` 曾被安全策略拦截，因此没有完成截图级视觉检查。
- 尚未在真实 iPhone Safari 上测试添加到主屏幕。
- 尚未接入真实 Supabase 项目验证跨设备同步。

## 本地运行方式

在 PowerShell 中运行：

```powershell
cd E:\雅思学习\ielts-trainer
node server.mjs
```

然后打开：

```text
http://localhost:5173
```

## iPhone 使用方式

iPhone 不能直接访问电脑上的 `localhost`。需要将 `ielts-trainer` 部署到 HTTPS 静态托管，例如 Netlify、Vercel、GitHub Pages 或自己的服务器。

部署后：

1. 用 iPhone Safari 打开 HTTPS 地址。
2. 点击分享按钮。
3. 选择“添加到主屏幕”。
4. 打开应用。
5. 在“同步”页填写与电脑端相同的 Supabase URL、anon key 和同步口令。
6. 点击“从云端拉取”。

## 下一阶段优先级

下一阶段应把软件从“学习记录工具”升级为“可以直接学习和刷题的工具”。

优先开发：

1. 题库数据结构。
2. 听力题练习页。
3. 阅读题练习页。
4. 答题、判分、错题自动入库。
5. 每日任务和题库练习联动。
6. 写作 Task 1 / Task 2 练习编辑器。
7. 口语 Part 1 / Part 2 / Part 3 题库和录音入口。

后续增强：

- 剑桥雅思真题练习套卷管理。
- 阅读计时器。
- 听力音频播放器。
- 填空题、选择题、判断题、匹配题组件。
- 自动错因分类。
- 高频同义替换表。
- 写作评分 Rubric 自查。
- 口语答案录音与复盘。
- 周报和分数趋势图。
- Supabase Auth 用户登录。

## 迭代规则

每次继续开发前，应先阅读本文件，确认：

- 当前项目目标。
- 已完成功能。
- 未验证风险。
- 下一阶段优先级。

每次开发结束后，应更新：

- 当前版本状态。
- 新增功能。
- 已验证内容。
- 下一步计划。

然后创建 Git commit，方便用户上传 GitHub 保存进度。

## Git 版本记录建议

建议提交信息格式：

```text
feat: add reading practice module
fix: repair supabase sync merge
docs: update project memory
chore: initialize project history
```

当前这次提交建议为：

```text
chore: initialize ielts trainer project
```
