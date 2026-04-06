# Deploy Platform - 本地化 CI/CD 部署平台

一个类似阿里巴巴 Aone 的本地化部署平台，支持界面化管理 Git 仓库、自动构建和多分支部署。

## 功能特性

- **Git 自动化**: 支持 Clone/Pull/Branch 切换
- **多语言构建**: 支持自定义构建命令
- **灵活部署**: 本地目录部署（Docker 支持规划中）
- **实时监控**: WebSocket 实时推送构建日志
- **多分支支持**: 可同时部署不同分支
- **现代化 UI**: React + Tailwind CSS 界面

## 快速开始

### 环境要求

- Node.js >= 18.x
- Git >= 2.30
- npm >= 9.x

### 安装

```bash
# 安装依赖
npm install

# 初始化数据库
npm run db:generate
npm run db:push

# 创建必要目录
mkdir -p repos deploys data
```

### 开发模式

```bash
# 同时启动前后端
npm run dev
```

访问 http://localhost:5173

## 项目结构

```
deploy-platform/
├── apps/
│   ├── api/           # Express + TypeScript 后端
│   └── web/           # React + TypeScript 前端
├── repos/             # Git 仓库缓存
├── deploys/           # 部署目录
└── data/              # SQLite 数据库
```

## 使用指南

1. 创建项目：填写 Git 仓库地址和构建配置
2. 触发部署：点击"立即部署"或配置 Webhook
3. 查看日志：实时查看构建和部署过程

## 技术栈

- 后端：Node.js + Express + Prisma + Socket.io
- 前端：React + TypeScript + Tailwind CSS + Vite
- 数据库：SQLite

## 文档

- [技术方案文档](docs/TECHNICAL_SPEC.md) - 系统架构、API 设计、数据库模型
- [产品使用手册](docs/USER_MANUAL.md) - 操作指南、常见问题
- [项目规划文档](docs/PROJECT_PLAN.md) - 功能规划、开发计划

## License

MIT
