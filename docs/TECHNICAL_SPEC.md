# DeployPlatform 技术方案文档

> 本地化 CI/CD 部署平台 - 技术实现详解
> 
> 版本: v1.0 | 日期: 2026-03-28

---

## 目录

1. [系统概述](#一系统概述)
2. [技术架构](#二技术架构)
3. [核心模块设计](#三核心模块设计)
4. [数据库设计](#四数据库设计)
5. [API 接口规范](#五api-接口规范)
6. [Pipeline 执行引擎](#六pipeline-执行引擎)
7. [部署与运维](#七部署与运维)

---

## 一、系统概述

### 1.1 项目背景

DeployPlatform 是一个**本地化部署的 DevOps 平台**，旨在为企业和个人开发者提供类似阿里巴巴 Aone 的 CI/CD 能力，但具备完全本地化的部署控制能力。

### 1.2 核心价值

- **数据安全**: 代码和构建过程完全在本地执行，不上传云端
- **成本可控**: 无需支付 SaaS CI/CD 服务费用
- **灵活定制**: 完全开源，可根据需求二次开发
- **简单易用**: 现代化 Web 界面，零配置上手

### 1.3 功能特性

| 特性 | 说明 |
|------|------|
| Git 自动化 | 支持 Clone/Pull/Branch 切换，自动获取远程分支列表 |
| 多语言构建 | 支持 Node.js/Python/Go/Java 等任意语言的自定义构建脚本 |
| 灵活部署 | 本地目录部署（Docker 支持规划中） |
| 实时日志 | WebSocket 实时推送构建日志 |
| Webhook 触发 | 支持 GitHub/GitLab/Gitee 自动触发部署 |
| 多分支管理 | 可同时部署不同分支到不同环境 |
| 环境变量 | 支持敏感信息加密存储 |

---

## 二、技术架构

### 2.1 技术栈选型

| 层级 | 技术 | 版本 | 选型理由 |
|------|------|------|----------|
| **前端框架** | React | 18.x | 组件化开发，生态成熟 |
| **前端语言** | TypeScript | 5.x | 类型安全，IDE 友好 |
| **UI 框架** | Tailwind CSS | 3.x | 原子化 CSS，开发高效 |
| **状态管理** | Zustand | 4.x | 轻量简洁，TypeScript 原生支持 |
| **后端框架** | Express | 4.x | 中间件丰富，社区活跃 |
| **后端语言** | TypeScript | 5.x | 前后端代码共享类型定义 |
| **ORM** | Prisma | 5.x | 类型安全，自动生成客户端 |
| **数据库** | SQLite | 3.x | 零配置，适合单机部署 |
| **实时通信** | Socket.io | 4.x | WebSocket 封装，自动降级 |
| **构建工具** | Vite | 5.x | 快速热更新，现代 ESM |

### 2.2 系统架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         前端层 (React)                           │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │   项目列表    │ │   流水线     │ │   项目详情   │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │  环境变量    │ │   Webhook    │ │    设置      │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP / WebSocket
┌──────────────────────────▼──────────────────────────────────────┐
│                      API 服务层 (Express)                        │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐            │
│  │  项目 API    │ │  流水线 API  │ │  Webhook API │            │
│  └──────────────┘ └──────────────┘ └──────────────┘            │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                        核心引擎层                                 │
│  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐ │
│  │    Git 引擎      │ │   构建引擎       │ │   部署引擎       │ │
│  │  ├─ clone        │ │  ├─ 安装依赖     │ │  ├─ 目录部署     │ │
│  │  ├─ pull         │ │  ├─ 执行构建     │ │  └─ 备份管理     │ │
│  │  ├─ checkout     │ │  └─ 环境变量     │ │                  │ │
│  │  └─ 分支列表     │ │                  │ │                  │ │
│  └──────────────────┘ └──────────────────┘ └──────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### 2.3 目录结构

```
deploy-platform/
├── apps/
│   ├── api/                    # 后端服务
│   │   ├── prisma/
│   │   │   └── schema.prisma   # 数据库模型
│   │   ├── src/
│   │   │   ├── engines/        # 执行引擎
│   │   │   │   ├── git-engine.ts
│   │   │   │   ├── build-engine.ts
│   │   │   │   └── deploy-engine.ts
│   │   │   ├── routes/         # API 路由
│   │   │   │   ├── projects.ts
│   │   │   │   ├── pipelines.ts
│   │   │   │   └── webhook.ts
│   │   │   ├── services/       # 业务逻辑
│   │   │   │   └── pipeline.service.ts
│   │   │   ├── lib/            # 工具库
│   │   │   │   ├── prisma.ts
│   │   │   │   └── socket.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   └── web/                    # 前端应用
│       ├── src/
│       │   ├── pages/          # 页面组件
│       │   │   ├── ProjectList.tsx
│       │   │   ├── ProjectDetail.tsx
│       │   │   ├── PipelineList.tsx
│       │   │   └── PipelineDetail.tsx
│       │   ├── lib/            # 工具库
│       │   │   └── api.ts
│       │   ├── App.tsx
│       │   └── main.tsx
│       └── package.json
│
├── repos/                      # Git 仓库缓存
├── deploys/                    # 部署目录
├── data/                       # SQLite 数据库
└── docs/                       # 文档
```

---

## 三、核心模块设计

### 3.1 Git 引擎 (git-engine.ts)

```typescript
// 核心功能
class GitEngine {
  // 克隆仓库
  async clone(repoUrl: string, targetPath: string): Promise<void>
  
  // 拉取更新
  async pull(repoPath: string, branch: string): Promise<void>
  
  // 切换分支
  async checkout(repoPath: string, branch: string): Promise<void>
  
  // 获取远程分支列表
  async getRemoteBranches(repoUrl: string): Promise<string[]>
  
  // 获取当前 commit 信息
  async getCommitInfo(repoPath: string): Promise<CommitInfo>
}
```

**实现要点**:
- 使用 Node.js `child_process` 执行 git 命令
- 支持 SSH 和 HTTPS 协议
- 本地仓库缓存避免重复 clone
- 自动处理分支切换和更新

### 3.2 构建引擎 (build-engine.ts)

```typescript
class BuildEngine {
  // 执行构建
  async build(options: BuildOptions): Promise<BuildResult>
  
  // 设置环境变量
  private setEnvVars(envVars: EnvVar[]): void
  
  // 执行命令并流式输出
  private execCommand(cmd: string, cwd: string): EventEmitter
}

interface BuildOptions {
  projectPath: string      // 项目路径
  installCmd?: string      // 安装命令
  buildCmd?: string        // 构建命令
  outputDir: string        // 输出目录
  envVars: EnvVar[]        // 环境变量
}
```

**实现要点**:
- 通过 `EventEmitter` 实现实时日志输出
- 环境变量注入到子进程
- 构建失败时返回错误信息
- 支持任意构建工具 (npm/yarn/pnpm/maven/gradle 等)

### 3.3 部署引擎 (deploy-engine.ts)

```typescript
class DeployEngine {
  // 本地目录部署
  async deployLocal(options: LocalDeployOptions): Promise<void>
  
  // 备份当前版本
  private backup(targetPath: string): Promise<string>
  
  // 复制构建产物
  private copy(source: string, target: string): Promise<void>
}

interface LocalDeployOptions {
  sourcePath: string       // 构建产物路径
  targetPath: string       // 部署目标路径
  createBackup?: boolean   // 是否创建备份
}
```

**实现要点**:
- 部署前自动备份现有版本
- 原子化部署（先复制到临时目录，再重命名）
- 支持回滚到上一版本

### 3.4 Pipeline 服务 (pipeline.service.ts)

```typescript
class PipelineService {
  // 创建流水线
  async createPipeline(
    projectId: string,
    branch: string,
    triggerBy: string
  ): Promise<Pipeline>
  
  // 执行流水线
  async executePipeline(pipelineId: string): Promise<void>
  
  // 停止流水线
  async stopPipeline(pipelineId: string): Promise<void>
  
  // 阶段执行
  private async executeStage(
    pipeline: Pipeline,
    stageName: string,
    executor: () => Promise<void>
  ): Promise<void>
}
```

**阶段执行流程**:

```
Pipeline 执行状态机:

PENDING ──────────────────────────────► RUNNING
                                         │
            ┌────────────────────────────┼────────────────────────────┐
            │                            │                            │
            ▼                            ▼                            ▼
      Stage: CLONE                  Stage: BUILD                 Stage: DEPLOY
            │                            │                            │
            ├─ SUCCESS ─►                ├─ SUCCESS ─►                ├─ SUCCESS ─► SUCCESS
            │                            │                            │
            └─ FAILED ─► FAILED          └─ FAILED ─► FAILED          └─ FAILED ─► FAILED
```

---

## 四、数据库设计

### 4.1 实体关系图 (ER Diagram)

```
┌─────────────────────────────────────────────────────────────────────┐
│                                                                   │
│   ┌─────────────┐         ┌─────────────┐         ┌─────────────┐ │
│   │   Project   │◄───────►│   EnvVar    │         │   Pipeline  │ │
│   ├─────────────┤   1:N   ├─────────────┤         ├─────────────┤ │
│   │ id (PK)     │         │ id (PK)     │         │ id (PK)     │ │
│   │ name        │         │ key         │         │ projectId   │ │
│   │ repoUrl     │         │ value       │         │ branch      │ │
│   │ branch      │         │ isSecret    │         │ status      │ │
│   │ buildCmd    │         │ projectId   │         │ trigger     │ │
│   │ installCmd  │         └─────────────┘         │ startedAt   │ │
│   │ outputDir   │                                 └──────┬──────┘ │
│   │ deployType  │                                        │        │
│   │ deployPath  │                                        │ 1:N    │
│   │ createdAt   │                                        │        │
│   │ updatedAt   │                                 ┌──────▼──────┐ │
│   └─────────────┘                                 │    Stage    │ │
│          ▲                                        ├─────────────┤ │
│          │                                        │ id (PK)     │ │
│          │ N:1                                    │ pipelineId  │ │
│          │                                        │ name        │ │
│   ┌──────┴──────┐                                  │ order       │ │
│   │     Log     │                                  │ status      │ │
│   ├─────────────┤                                  │ startedAt   │ │
│   │ id (PK)     │                                  │ duration    │ │
│   │ pipelineId  │                                  │ errorMsg    │ │
│   │ stage       │                                  └─────────────┘ │
│   │ level       │                                                 │
│   │ message     │                                 ┌─────────────┐ │
│   │ timestamp   │                                 │     Log     │ │
│   └─────────────┘                                 └─────────────┘ │
│                                                                   │
└─────────────────────────────────────────────────────────────────────┘
```

### 4.2 表结构说明

#### projects 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| name | String | 项目名称 |
| description | String? | 项目描述 |
| repoUrl | String | Git 仓库地址 |
| branch | String | 默认分支 |
| buildCmd | String? | 构建命令 |
| installCmd | String? | 安装命令 |
| outputDir | String | 构建输出目录 |
| deployType | String | 部署方式 (LOCAL/DOCKER) |
| deployPath | String? | 部署目标路径 |

#### pipelines 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| projectId | String | 关联项目 ID |
| branch | String | 部署分支 |
| commitHash | String? | Commit Hash |
| commitMessage | String? | Commit 信息 |
| status | String | 状态 (PENDING/RUNNING/SUCCESS/FAILED) |
| trigger | String | 触发方式 (MANUAL/WEBHOOK) |
| triggerBy | String? | 触发人 |
| startedAt | DateTime | 开始时间 |
| completedAt | DateTime? | 完成时间 |
| duration | Int? | 耗时（毫秒） |

#### stages 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pipelineId | String | 关联流水线 ID |
| name | String | 阶段名称 (CLONE/BUILD/DEPLOY) |
| order | Int | 执行顺序 |
| status | String | 状态 |
| startedAt | DateTime? | 开始时间 |
| completedAt | DateTime? | 完成时间 |
| duration | Int? | 耗时（毫秒） |
| errorMessage | String? | 错误信息 |

#### logs 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | UUID | 主键 |
| pipelineId | String | 关联流水线 ID |
| stage | String | 所属阶段 |
| level | String | 日志级别 (INFO/WARN/ERROR/DEBUG) |
| message | String | 日志内容 |
| timestamp | DateTime | 时间戳 |

---

## 五、API 接口规范

### 5.1 项目 API

#### 获取项目列表
```
GET /api/projects

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "my-project",
      "repoUrl": "https://github.com/user/repo.git",
      "branch": "main",
      "_count": { "pipelines": 5 }
    }
  ]
}
```

#### 获取项目详情
```
GET /api/projects/:id

Response:
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "my-project",
    "repoUrl": "...",
    "branch": "main",
    "buildCmd": "npm run build",
    "installCmd": "npm install",
    "outputDir": "dist",
    "envVars": [...],
    "pipelines": [...]
  }
}
```

#### 创建项目
```
POST /api/projects

Request:
{
  "name": "my-project",
  "repoUrl": "https://github.com/user/repo.git",
  "branch": "main",
  "buildCmd": "npm run build",
  "installCmd": "npm install",
  "outputDir": "dist"
}
```

#### 获取分支列表
```
GET /api/projects/:id/branches

Response:
{
  "success": true,
  "data": ["main", "develop", "feature/xxx"]
}
```

#### 触发部署
```
POST /api/projects/:id/deploy

Request:
{
  "branch": "main"
}

Response:
{
  "success": true,
  "data": {
    "id": "pipeline-uuid",
    "status": "PENDING",
    "branch": "main"
  }
}
```

#### 环境变量管理
```
# 添加环境变量
POST /api/projects/:id/env
{
  "key": "API_KEY",
  "value": "secret-value",
  "isSecret": true
}

# 删除环境变量
DELETE /api/projects/:id/env/:envId
```

#### 获取项目统计
```
GET /api/projects/:id/stats

Response:
{
  "success": true,
  "data": {
    "total": 10,
    "success": 8,
    "failed": 2,
    "running": 0,
    "successRate": 80,
    "latestPipeline": { ... }
  }
}
```

### 5.2 流水线 API

#### 获取流水线列表
```
GET /api/pipelines

Query:
- projectId: 按项目筛选

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "status": "SUCCESS",
      "branch": "main",
      "project": { "name": "my-project" },
      "stages": [...]
    }
  ]
}
```

#### 获取流水线详情
```
GET /api/pipelines/:id

Response:
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "SUCCESS",
    "project": { ... },
    "stages": [...],
    "logs": [...]
  }
}
```

#### 获取流水线日志
```
GET /api/pipelines/:id/logs

Response:
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "stage": "BUILD",
      "level": "INFO",
      "message": "Build completed",
      "timestamp": "2026-03-28T10:30:00.000Z"
    }
  ]
}
```

### 5.3 Webhook API

```
POST /api/webhook/deploy/:projectId

# 接收 GitHub/GitLab 推送事件
# 自动触发对应项目的部署
```

---

## 六、Pipeline 执行引擎

### 6.1 执行流程图

```
┌─────────────────────────────────────────────────────────────────────┐
│                        Pipeline 执行流程                             │
└─────────────────────────────────────────────────────────────────────┘

    ┌──────────┐
    │  TRIGGER │ ◄── 1. 手动触发 / Webhook / API 调用
    │  触发器   │
    └────┬─────┘
         │
         ▼
┌──────────────────────┐
│  创建 Pipeline 记录   │ ◄── 2. 初始化 Pipeline，状态: PENDING
│  Status: PENDING     │
└──────────┬───────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│ Stage 1: CLONE (Git 操作)                                    │
│ ─────────────────────────                                   │
│                                                              │
│  ┌────────────────┐     ┌──────────────┐                   │
│  │ 本地仓库存在?   │────►│  git fetch   │                   │
│  └────────────────┘ Yes └──────────────┘                   │
│        │                              │                      │
│       No                              ▼                      │
│        │                       ┌──────────────┐             │
│        │                       │ git checkout │             │
│        │                       └──────────────┘             │
│        │                              │                      │
│        ▼                              ▼                      │
│  ┌──────────────┐              ┌──────────────┐             │
│  │  git clone   │              │  git pull    │             │
│  └──────────────┘              └──────────────┘             │
│                                                              │
│  Output: 代码目录路径, Commit 信息                          │
└──────────────────────────┬──────────────────────────────────┘
                           │ Success?
              ┌────────────┴────────────┐
             Yes                        No
              │                         │
              ▼                         ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│ Stage 2: BUILD (构建)     │  │ Status: FAILED           │
│ ────────────────────────  │  │ 记录错误日志              │
│                           │  │ 发送通知                  │
│  1. 设置环境变量           │  └──────────────────────────┘
│  2. 执行安装命令           │
│  3. 执行构建命令           │
│  4. 验证输出目录           │
│                           │
│  Output: 构建产物目录      │
└──────────┬────────────────┘
           │ Success?
  ┌────────┴────────┐
 Yes                No
  │                  │
  ▼                  ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│ Stage 3: DEPLOY (部署)    │  │ Status: FAILED           │
│ ────────────────────────  │  │ 记录错误日志              │
│                           │  │ 尝试自动回滚              │
│  1. 备份当前版本           │  └──────────────────────────┘
│  2. 清空目标目录           │
│  3. 复制构建产物           │
│  4. 验证部署结果           │
│                           │
│  Output: 部署成功          │
└──────────┬────────────────┘
           │ Success?
  ┌────────┴────────┐
 Yes                No
  │                  │
  ▼                  ▼
┌──────────────────┐    ┌──────────────────┐
│ Status: SUCCESS  │    │ Status: FAILED   │
│ 发送成功通知      │    │ 发送失败通知      │
│ 清理旧备份        │    │ 尝试回滚          │
└──────────────────┘    └──────────────────┘
```

### 6.2 实时日志系统

```
日志收集架构:

┌──────────────────────────────────────────────────────────────┐
│                        前端 (React)                           │
│                     Socket.io Client                          │
└──────────────────────────────┬───────────────────────────────┘
                               │ WebSocket
┌──────────────────────────────▼───────────────────────────────┐
│                       Socket.io Server                        │
│                      (apps/api/src/lib/socket.ts)            │
└──────────────────────────────┬───────────────────────────────┘
                               │ Emit Events
┌──────────────────────────────▼───────────────────────────────┐
│                      Pipeline Service                         │
│              (apps/api/src/services/pipeline.service.ts)     │
└──────────────────────────────┬───────────────────────────────┘
                               │ Spawn Child Process
┌──────────────────────────────▼───────────────────────────────┐
│                     Git/Build/Deploy Engine                   │
│                         (child_process)                       │
│                                                              │
│   stdout ──┐                                                 │
│            ├──► Log Parser ──► Format ──► Broadcast          │
│   stderr ──┘                                                 │
└──────────────────────────────────────────────────────────────┘
```

**日志事件类型**:

| 事件名 | 方向 | 数据结构 |
|--------|------|----------|
| `pipeline:log` | Server → Client | `{ pipelineId, stage, level, message, timestamp }` |
| `pipeline:status` | Server → Client | `{ pipelineId, status, stage }` |
| `subscribe` | Client → Server | `{ pipelineId }` |

---

## 七、部署与运维

### 7.1 环境要求

| 项目 | 最低版本 | 说明 |
|------|----------|------|
| Node.js | 18.x | 运行环境 |
| npm | 9.x | 包管理器 |
| Git | 2.30 | 版本控制 |
| SQLite | 3.x | 数据库 |

### 7.2 启动步骤

```bash
# 1. 安装依赖
npm install
cd apps/api && npm install
cd apps/web && npm install

# 2. 初始化数据库
cd apps/api
npx prisma generate
npx prisma db push

# 3. 创建必要目录
mkdir -p repos deploys data

# 4. 启动开发服务
# 终端 1: 启动后端
cd apps/api && npm run dev

# 终端 2: 启动前端
cd apps/web && npm run dev

# 或使用 concurrently (根目录)
npm run dev
```

### 7.3 配置说明

#### 后端配置 (.env)
```
DATABASE_URL="file:./data/dev.db"
PORT=3000
REPOS_DIR=../../repos
DEPLOYS_DIR=../../deploys
```

#### 前端配置
```typescript
// apps/web/src/lib/api.ts
const API_BASE = 'http://localhost:3000/api'
```

### 7.4 监控指标

| 指标 | 说明 | 收集方式 |
|------|------|----------|
| Pipeline 执行次数 | 总执行次数、成功率 | 数据库统计 |
| 平均构建时间 | 各阶段的平均耗时 | Pipeline.duration |
| 并发构建数 | 同时执行的 Pipeline 数量 | 内存计数器 |
| 磁盘使用 | repos、deploys 目录大小 | 文件系统监控 |

### 7.5 故障排查

| 问题 | 可能原因 | 解决方案 |
|------|----------|----------|
| 构建失败 | 依赖安装失败 | 检查 installCmd、网络连接 |
| 部署失败 | 权限不足 | 检查 deployPath 目录权限 |
| Git 拉取失败 | 认证问题 | 配置 SSH Key 或使用 HTTPS Token |
| WebSocket 断开 | 网络问题 | 检查端口 3000/5173 是否被占用 |

---

## 附录

### A. 相关技术文档

- [React 官方文档](https://react.dev/)
- [Express 官方文档](https://expressjs.com/)
- [Prisma 文档](https://www.prisma.io/docs/)
- [Socket.io 文档](https://socket.io/docs/)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)

### B. 版本历史

| 版本 | 日期 | 变更内容 |
|------|------|----------|
| v1.0 | 2026-03-28 | 初始版本，MVP 功能完成 |

---

*文档结束*
