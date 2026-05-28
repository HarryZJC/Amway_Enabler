# Vercel 部署指南

## 前置准备

1. 注册 Vercel 账号：https://vercel.com （推荐使用 GitHub 账号登录）

## 部署步骤

### 方法一：使用 Vercel CLI（推荐）

1. 安装 Vercel CLI：
```bash
npm install -g vercel
```

2. 进入项目目录：
```bash
cd /workspace/projects/public
```

3. 登录 Vercel：
```bash
vercel login
```

4. 部署：
```bash
vercel
```

5. 按照提示操作：
   - Set up and deploy? → `Y`
   - Which scope? → 选择你的账号
   - Link to existing project? → `N`
   - Project name? → 输入项目名（如 `marketing-agent`）
   - Directory? → 直接回车（当前目录）

6. 部署成功后，会获得一个 URL，如：`https://your-project.vercel.app`

7. 永久部署（可选）：
```bash
vercel --prod
```

### 方法二：拖拽部署

1. 访问 https://vercel.com/new
2. 直接将 `public` 文件夹拖拽到页面
3. 等待部署完成
4. 获得访问 URL

## 注意事项

- 前端页面会直接调用 Coze API，无需启动沙盒
- 确保 Coze Bot 已发布到 API 渠道
- API Token 已硬编码在代码中，无需额外配置

## 访问地址

部署成功后，用户可以通过 Vercel 提供的 URL 访问你的四步流程页面。
