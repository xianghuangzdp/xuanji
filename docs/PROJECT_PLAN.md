# DeployPlatform 项目规划文档

> 一个类似阿里巴巴 Aone 的本地化 CI/CD 部署平台
> 创建时间: 2026-03-28

---

## 一、项目概述

### 1.1 项目定位
构建一个**本地部署的 DevOps 平台**，提供界面化的 Git 仓库管理、代码编译、多分支部署能力。

### 1.2 核心能力
- 🔄 Git 仓库自动化管理（Clone/Pull/Branch 切换）
- 🏗️ 多语言项目构建支持
- 🚀 灵活的部署策略（本地目录/Docker）
- 📊 实时构建日志与部署历史
- 🌿 多分支并行部署

---

## 二、核心功能模块

| 模块 | 功能点 | 优先级 |
|------|--------|--------|
| **项目管理** | Git仓库配置、分支管理、环境变量设置 | P0 |
| **构建系统** | 多语言构建支持、构建脚本配置、缓存管理 | P0 |
| **部署引擎** | 本地目录部署、Docker部署、Nginx反向代理 | P0 |
| **流水线** | 触发方式（手动/Webhook）、阶段控制、并行执行 | P0 |
| **监控日志** | 实时构建日志、部署历史、状态监控 | P1 |
| **权限管理** | 多用户支持、Git凭据管理、部署审批 | P2 |

---

## 三、技术选型

### 3.1 技术栈决策

| 层级 | 技术 | 版本 | 选择理由 |
|------|------|------|----------|
| **前端** | React | 18.x | 生态成熟，组件丰富 |
| **前端语言** | TypeScript | 5.x | 类型安全，开发体验好 |
| **UI框架** | Tailwind CSS + shadcn/ui | 3.x | 现代化设计，按需加载 |
| **状态管理** | Zustand | 4.x | 轻量级，TypeScript友好 |
| **后端** | Node.js + Express | 20.x / 4.x | 事件驱动，适合IO密集型任务 |
| **后端语言** | TypeScript | 5.x | 前后端统一语言 |
| **ORM** | Prisma | 5.x | 类型安全，迁移方便 |
| **数据库** | SQLite (开发) / PostgreSQL (生产) | - | 开发简单，生产可靠 |
| **实时通信** | Socket.io | 4.x | WebSocket抽象，房间管理 |
| **进程管理** | PM2 | 5.x | 生产级Node进程管理 |
| **容器化** | Docker + Docker Compose | 24.x | 构建环境隔离 |

### 3.2 目录结构

```
deploy-platform/
├── apps/
│   ├── web/                    # React 前端
│   │   ├── src/
│   │   │   ├── components/     # UI组件
│   │   │   ├── pages/          # 页面
│   │   │   ├── hooks/          # 自定义Hooks
│   │   │   ├── stores/         # 状态管理
│   │   │   └── lib/            # 工具函数
│   │   └── package.json
│   │
│   └── api/                    # Express 后端
│       ├── src/
│       │   ├── routes/         # API路由
│       │   ├── services/       # 业务逻辑
│       │   │   ├── git.service.ts
│       │   │   ├── build.service.ts
│       │   │   ├── deploy.service.ts
│       │   │   └── pipeline.service.ts
│       │   ├── engines/        # 执行引擎
│       │   │   ├── git-engine.ts
│       │   │   ├── build-engine.ts
│       │   │   └── deploy-engine.ts
│       │   ├── websocket/      # WebSocket处理器
│       │   └── lib/            # 工具函数
│       └── package.json
│
├── packages/
│   ├── shared/                 # 共享类型和常量
│   └── config/                 # 共享配置
│
├── prisma/
│   └── schema.prisma           # 数据库模型
│
├── docker-compose.yml          # 服务编排
├── turbo.json                  # Monorepo配置
└── README.md
```

---

## 四、系统架构

### 4.1 整体架构图

```
┌─────────────────────────────────────────────────────────────┐
│                        前端层 (React)                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ 项目列表  │ │ 流水线   │ │ 部署管理  │ │ 系统设置  │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP / WebSocket
┌────────────────────▼────────────────────────────────────────┐
│                      API 服务层 (Express)                    │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ 项目API  │ │ 构建API  │ │ 部署API  │ │ Webhook  │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                     核心引擎层                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Git管理器    │  │ 构建执行器   │  │ 部署执行器   │     │
│  │ - clone/pull │  │ - 脚本执行   │  │ - 目录部署   │     │
│  │ - 分支切换   │  │ - 容器构建   │  │ - Docker部署 │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                     │
    ┌────────────────┼────────────────┐
    ▼                ▼                ▼
┌─────────┐    ┌─────────┐    ┌─────────┐
│ Git仓库  │    │ 构建缓存 │    │ 部署目标 │
└─────────┘    └─────────┘    └─────────┘
```

### 4.2 模块职责

#### API 服务层
- **项目API**: CRUD操作、Git配置验证
- **流水线API**: 触发执行、状态查询、停止/重试
- **部署API**: 部署历史、回滚、目标管理
- **Webhook API**: 接收Git平台推送事件

#### 核心引擎层
- **Git引擎**: 封装git命令，处理认证，管理本地仓库
- **构建引擎**: 执行构建脚本，环境变量注入，缓存管理
- **部署引擎**: 文件复制、Docker操作、健康检查

---

## 五、数据库设计

### 5.1 Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

// ========== 枚举类型 ==========

enum DeployType {
  LOCAL   // 本地目录部署
  DOCKER  // Docker容器部署
}

enum Status {
  PENDING     // 等待执行
  RUNNING     // 执行中
  SUCCESS     // 成功
  FAILED      // 失败
  CANCELLED   // 已取消
}

enum Trigger {
  MANUAL      // 手动触发
  WEBHOOK     // Webhook触发
  SCHEDULED   // 定时触发
}

enum LogLevel {
  INFO
  WARN
  ERROR
  DEBUG
}

// ========== 数据模型 ==========

// 项目配置
model Project {
  id            String     @id @default(uuid())
  name          String     // 项目名称
  description   String?    // 项目描述
  repoUrl       String     // Git仓库地址
  branch        String     @default("main") // 默认分支
  
  // 构建配置
  buildCmd      String?    // 构建命令，如: npm run build
  installCmd    String?    // 安装命令，如: npm install
  outputDir     String     @default("dist") // 构建输出目录
  
  // 部署配置
  deployType    DeployType @default(LOCAL)
  deployPath    String?    // 本地部署目标路径
  dockerfile    String?    // Dockerfile路径
  containerPort Int?       // 容器暴露端口
  hostPort      Int?       // 宿主机映射端口
  
  // 关联
  envVars       EnvVar[]
  pipelines     Pipeline[]
  
  // 元数据
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt
  
  @@map("projects")
}

// 环境变量
model EnvVar {
  id          String  @id @default(uuid())
  key         String  // 变量名
  value       String  // 变量值（加密存储）
  isSecret    Boolean @default(false) // 是否敏感信息
  
  projectId   String
  project     Project @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  @@map("env_vars")
}

// 流水线执行记录
model Pipeline {
  id            String    @id @default(uuid())
  
  projectId     String
  project       Project   @relation(fields: [projectId], references: [id], onDelete: Cascade)
  
  branch        String    // 执行的分支
  commitHash    String?   // 执行的commit
  commitMessage String?   // commit信息
  
  status        Status    @default(PENDING)
  trigger       Trigger   @default(MANUAL)
  triggerBy     String?   // 触发人（手动时）
  
  startedAt     DateTime  @default(now())
  completedAt   DateTime?
  duration      Int?      // 总耗时（毫秒）
  
  // 关联
  stages        Stage[]
  logs          Log[]
  
  @@map("pipelines")
}

// 流水线阶段
model Stage {
  id            String    @id @default(uuid())
  
  pipelineId    String
  pipeline      Pipeline  @relation(fields: [pipelineId], references: [id], onDelete: Cascade)
  
  name          String    // CLONE, BUILD, DEPLOY
  order         Int       // 执行顺序
  status        Status    @default(PENDING)
  
  startedAt     DateTime?
  completedAt   DateTime?
  duration      Int?      // 耗时（毫秒）
  
  errorMessage  String?   // 错误信息
  
  @@map("stages")
}

// 执行日志
model Log {
  id          String   @id @default(uuid())
  
  pipelineId  String
  pipeline    Pipeline @relation(fields: [pipelineId], references: [id], onDelete: Cascade)
  
  stage       String   // 所属阶段
  level       LogLevel @default(INFO)
  message     String   // 日志内容
  timestamp   DateTime @default(now())
  
  @@map("logs")
}
```

### 5.2 模型关系图

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│   Project   │◄──────┤    EnvVar   │       │   Pipeline  │
├─────────────┤  1:N  ├─────────────┤       ├─────────────┤
│ id          │       │ id          │       │ id          │
│ name        │       │ key         │       │ status      │
│ repoUrl     │       │ value       │       │ trigger     │
│ branch      │       │ projectId   │       │ projectId   │
│ buildCmd    │       └─────────────┘       │ branch      │
│ deployType  │                             │ ...         │
└─────────────┘                             └──────┬──────┘
      ▲                                            │
      │ N:1                                        │ 1:N
      │                                            ▼
      │                                    ┌─────────────┐
      │                                    │    Stage    │
      │                                    ├─────────────┤
      │                                    │ id          │
      │                                    │ name        │
      │                                    │ status      │
      │                                    │ pipelineId  │
      │                                    └─────────────┘
      │
      │                                    ┌─────────────┐
      └────────────────────────────────────┤     Log     │
                                           ├─────────────┤
                                           │ id          │
                                           │ stage       │
                                           │ message     │
                                           │ pipelineId  │
                                           └─────────────┘
```

---

## 六、Pipeline 执行流程

### 6.1 触发方式

```
触发方式
├── 手动触发
│   └── 用户在前端点击"部署"按钮
│
├── Webhook 触发
│   └── 接收 GitHub/GitLab/Gitee 的 push 事件
│   └── 自动匹配分支规则
│
└── 定时触发 (未来)
    └── Cron 表达式配置
```

### 6.2 阶段执行流程

```
┌────────────────────────────────────────────────────────────┐
│                     Pipeline 执行流程                       │
└────────────────────────────────────────────────────────────┘

                    ┌──────────┐
                    │  TRIGGER │
                    │  触发    │
                    └────┬─────┘
                         │
                         ▼
              ┌────────────────────┐
              │  创建Pipeline记录   │
              │  Status: PENDING   │
              └─────────┬──────────┘
                        │
                        ▼
        ┌───────────────────────────────┐
        │       Stage 1: CLONE         │
        │  ─────────────────────────   │
        │  1. 检查本地仓库是否存在      │
        │  2. 存在 → git fetch         │
        │           git checkout       │
        │           git pull           │
        │  3. 不存在 → git clone       │
        │  4. 获取当前commit信息       │
        └───────────────┬───────────────┘
                        │ Success?
           ┌────────────┼────────────┐
           │YES                    NO│
           ▼                          ▼
┌─────────────────────┐    ┌─────────────────────┐
│   Stage 2: BUILD   │    │   Status: FAILED   │
│  ─────────────────  │    │   记录错误日志      │
│  1. 设置环境变量    │    └─────────────────────┘
│  2. 执行安装命令    │
│  3. 执行构建命令    │
│  4. 检查输出目录    │
└─────────┬───────────┘
          │ Success?
 ┌────────┼────────┐
 │YES              NO│
 ▼                   ▼
┌─────────────────────┐    ┌─────────────────────┐
│   Stage 3: DEPLOY  │    │   Status: FAILED   │
│  ─────────────────  │    │   记录错误日志      │
│                     │    └─────────────────────┘
│  LOCAL部署:         │
│  ├── 备份当前版本   │
│  ├── 清空目标目录   │
│  └── 复制构建产物   │
│                     │
│  DOCKER部署:        │
│  ├── 构建镜像       │
│  ├── 停止旧容器     │
│  ├── 启动新容器     │
│  └── 健康检查       │
└─────────┬───────────┘
          │ Success?
 ┌────────┼────────┐
 │YES              NO│
 ▼                   ▼
┌─────────────────────┐    ┌─────────────────────┐
│   Status: SUCCESS  │    │   Status: FAILED   │
│   发送通知          │    │   尝试自动回滚      │
└─────────────────────┘    └─────────────────────┘
```

### 6.3 实时日志系统

```
日志收集流程:

命令执行
    │
    ├── stdout ──┐
    │            │
    └── stderr ──┼──► 行解析器 ──► 日志格式化 ──► 双路输出
                 │                      │
                 │                      ├──► WebSocket 推送
                 │                      │    (实时前端展示)
                 │                      │
                 │                      └──► 数据库写入
                 │                           (持久化存储)
                 │
                 └──► 控制台输出 (调试用)

日志格式:
{
  "timestamp": "2024-01-15T10:30:00.000Z",
  "pipelineId": "uuid",
  "stage": "BUILD",
  "level": "INFO|WARN|ERROR|DEBUG",
  "message": "Build completed successfully"
}
```

---

## 七、API 设计概览

### 7.1 RESTful API

| 端点 | 方法 | 描述 |
|------|------|------|
| `/api/projects` | GET | 获取项目列表 |
| `/api/projects` | POST | 创建项目 |
| `/api/projects/:id` | GET | 获取项目详情 |
| `/api/projects/:id` | PUT | 更新项目 |
| `/api/projects/:id` | DELETE | 删除项目 |
| `/api/projects/:id/deploy` | POST | 手动触发部署 |
| `/api/pipelines` | GET | 获取流水线列表 |
| `/api/pipelines/:id` | GET | 获取流水线详情 |
| `/api/pipelines/:id/stop` | POST | 停止流水线 |
| `/api/pipelines/:id/logs` | GET | 获取流水线日志 |
| `/api/webhook/:projectId` | POST | 接收Webhook |

### 7.2 WebSocket 事件

| 事件名 | 方向 | 描述 |
|--------|------|------|
| `pipeline:start` | Server → Client | 流水线开始 |
| `pipeline:stage` | Server → Client | 阶段状态变更 |
| `pipeline:log` | Server → Client | 实时日志 |
| `pipeline:end` | Server → Client | 流水线结束 |
| `subscribe` | Client → Server | 订阅流水线日志 |

---

## 八、部署与运维

### 8.1 部署方式

```yaml
# docker-compose.yml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
      - "3001:3001"  # WebSocket
    volumes:
      - ./data:/app/data
      - /var/run/docker.sock:/var/run/docker.sock  # Docker操作权限
      - ./repos:/app/repos  # Git仓库缓存
      - ./deploys:/app/deploys  # 部署目录
    environment:
      - DATABASE_URL=file:./data/dev.db
      - NODE_ENV=production
```

### 8.2 系统要求

- **OS**: Linux/macOS/Windows (WSL2)
- **Node.js**: >= 18.x
- **Docker**: >= 20.x (可选，用于容器化部署)
- **Git**: >= 2.30
- **内存**: >= 2GB RAM
- **磁盘**: >= 10GB 可用空间

---

## 九、开发计划

### Phase 1: MVP (2-3周)
- [x] 项目基础架构搭建
- [x] 数据库模型实现
- [ ] 前端项目列表页
- [ ] Git Clone/Pull 功能
- [ ] 基础构建执行
- [ ] 本地目录部署
- [ ] 实时日志展示

### Phase 2: 核心功能完善 (2周)
- [ ] Docker部署支持
- [ ] Webhook自动触发
- [ ] 多分支管理
- [ ] 部署历史与回滚
- [ ] 环境变量管理

### Phase 3: 增强功能 (2周)
- [ ] 用户认证与权限
- [ ] 部署通知（邮件/钉钉/企微）
- [ ] 构建缓存优化
- [ ] 监控仪表盘
- [ ] 批量部署

---

## 十、风险与注意事项

### 10.1 安全风险
- ⚠️ **Git凭据**: 需要安全存储仓库访问凭证
- ⚠️ **命令注入**: 构建命令需要严格校验，防止注入攻击
- ⚠️ **文件系统**: 部署操作可能影响生产环境，需要隔离

### 10.2 技术挑战
- 🔧 **并发构建**: 多个Pipeline同时执行的资源管理
- 🔧 **日志存储**: 大量日志的存储与查询性能
- 🔧 **构建缓存**: 依赖缓存策略设计

### 10.3 最佳实践
- 使用非root用户运行服务
- 部署目录与构建目录隔离
- 定期清理过期构建缓存
- Webhook需要签名验证

---

## 附录

### A. 参考项目
- [Jenkins](https://www.jenkins.io/)
- [GitLab CI](https://docs.gitlab.com/ee/ci/)
- [GitHub Actions](https://github.com/features/actions)
- [Drone CI](https://www.drone.io/)

### B. 命名建议
- 项目代号: `DeployPlatform` / `部署平台` / `CICD-Local`
- 服务名: `deployd` / `deploy-platform`

---

*文档版本: v1.0*
*最后更新: 2026-03-28*
