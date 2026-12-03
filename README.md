# 课程表 · cortico-world-class-schedule

Coopanion 的 World 扩展：读一份本地课表，算出**今天有什么课 / 下一节在哪**，并在**上课前 N 分钟**推一条事件。

不联网、不读 WakeUp 的数据、不逆任何签名 —— 它只吃一个 `schedule.json`。WakeUp 更新到 7.0 也不影响它。

> 数据格式见 [FORMAT.md](FORMAT.md)。本项目**不**登录教务、**不**调用任何第三方接口、
> **不**上传课表；与 WakeUp 课程表 / 作业帮 / 数闪帮无从属关系，不含其代码与素材。

## 契约

| 项 | 值 |
|---|---|
| `cortico.kind` | `world` |
| `cortico.api` | `6` |
| 入口 | 默认导出 `{ id, label, defaults(), create(ctx), describe }` |
| 实例 | `start(host)` / `stop()` / `envPromptVars()` / `tools()` |
| 宿主能力 | `host.log.info/warn`、`host.pushEvent({type,ts,source,text,tags,meta},{"deliver"})` |
| 依赖 | 无（纯 ESM，不 import `cortico/*`，不需要 tsx） |

## 工具（三个只读 + 一个写入口）

| 工具 | 返回 |
|---|---|
| `schedule_today` | 第几周 + 今天每节课的时间/节次/教室/老师 |
| `schedule_next` | 下一节是什么、几点、还有几分钟、在哪 |
| `schedule_week` | 第几周、学期名、开学日 |
| `schedule_import` | **写入**课表（唯一的写入口）：模型把截图/网页识别好的结构交给它，它校验、备份、落盘 |

## 导入的三种姿势

| 方式 | 操作 | 适合谁 |
|---|---|---|
| **登录教务，一键导入** | 面板点「打开登录窗」→ 你在窗口里自己登录 → 点「我登录好了」→ 它把表格压成格子交给 bot 整理落盘 | 所有人（默认） |
| 导出文件 | 课表 App 里「导出」出的 JSON，跑 `tools/import.mjs` | 不想让模型碰数据的人 |
| 手抄 CSV | 七列，跑 `tools/import.mjs` | 课表特别乱、只想手工核一遍的人 |

### 「一键登录」到底怎么工作

```
插件 spawn 一个**独立的** Chrome/Edge 窗口（独立 profile，不碰你日常浏览器的 cookie）
   → 你在窗口里登录自己的教务，走到能看见整张课表的页面
   → 插件每 2 秒看一眼页面指纹（URL + 表格数 + 单元格数）
   → 连续两次一致且表格够大 → 认定「课表页到了」，**不需要你点任何按钮**
   → 同时拿两条数据：
       ① DOM：所有 frame 的 <table> → 压成「节次 | 星期一 | …」的格子文本
       ② 接口：页面自己发出的 XHR/Fetch 响应（CDP Network 域），按「像不像课表」打分取前 2 条
   → 交给模型：认列、认行、抽课程名/教室/老师/周次
   → schedule_import 校验 + 备份 + 落盘 → 推一条事件给模型接着干
```

**为什么要接口那条路**：很多教务的课表不是渲染好的表格，而是 XHR 拿 JSON 再画出来。
只解析 DOM 会丢掉「没画出来的信息」（周次、单双周、教师全名）。接口侧信道只读、不重放、
不修改任何请求，本地内存里留最近 24 条、单条上限 60 KB。

**凭据不进插件**：账号密码只活在那个浏览器窗口里，插件既读不到也不落盘。
**不做后台抓取**：只有你点那一下才读一次，没有定时任务、没有批量、没有服务器中转。

技术实现用 Node 自带的 WebSocket 直接说 CDP 协议，**零依赖**（不用 puppeteer，省 26 MB）。

**识别发生在模型层，插件本体不联网。** 模型看图/读网页是宿主已有的能力，
插件只负责「校验星期节次周次 → 备份 → 落盘」。

模型侧的作业说明见 [`assets/import-prompt.md`](assets/import-prompt.md)。

## 事件

| 事件 | 时机 | deliver |
|---|---|---|
| `schedule.before_class` | 上课前 `leadMinutes`（默认 15）分钟，同一节课只推一次 | 是 |
| `schedule.day_plan` | 每天第一次心跳，当日概览（没课也说） | 是 |

## 面板

三个页签，都是只读展示 + 一个刷新按钮：

| 页签 | 内容 |
|---|---|
| **今天** | 第几周大数字、下一节倒计时环、今日时间轴（正在上高亮、上过的淡出）、底部数据文件路径 |
| **导入** | 三种导入姿势、CSV 模板一键复制、作息表说明 |
| **说明** | 它不做什么（不联网/不代登录/不上传/无遥测）、数据在哪、识别原理 |

**不装 Coo 也能看**：双击 `preview/preview.html`，用假数据渲染同一套面板。

```powershell
node scripts/build-webui.mjs    # src/webui/client.js → dist/webui.js（14.6 KB）
node scripts/build-preview.mjs  # → preview/preview.html（假数据快照）
```

视觉上刻意**不用任何外链图片**：一挂外链这个包就变成联网包了，前面立的规矩全废，还有版权风险。
全部靠 CSS 渐变（hero 的蓝紫→暖橙）+ 内联绘制，深浅色模式都跟得住。
图标 `assets/icon.png` 是本地生成的，无版权问题。



## 装

```powershell
# 1) 准备数据（下面「数据从哪来」任选一条）
# 2) 把包放进 Coo 的 extensions
Copy-Item -Recurse .\cortico-world-class-schedule "D:\coopa\Coopanion\data\extensions\vendor\"
# 3) 在 extensions/package.json 的 dependencies 里加一行
#    "cortico-world-class-schedule": "link:vendor/cortico-world-class-schedule"
# 4) 在 extensions 目录 pnpm install，然后重启 Coo
```

## 数据从哪来

三条都能用，**第一条最稳**：

```powershell
# A. 你自己从教务抄成 CSV（7 列：课程名,星期,开始节,节数,教室,老师,周数）
node tools/import.mjs kb.csv --start-date 2026-09-07 --table 2026秋
#    周数写 1-16 或 1,3,5,7 或留空

# B. WakeUp 导出的 JSON / .wakeup_schedule（多行 JSON 也认）
node tools/import.mjs backup.json --start-date 2026-09-07

# C. 抓包拿到的分享 JSON（{courseList,timeList,startDate}）
node tools/import.mjs share.json
```

产出丢到 `<world dataDir>/schedule.json`，或在配置里用 `schedulePath` 指到任意绝对路径。

`--start-date` 必须是**第 1 周的周一**；填错整张表的周次全错，这是唯一容易踩的坑。

## 配置

```jsonc
{
  "enabled": true,
  "schedulePath": "",     // 空 = dataDir/schedule.json
  "leadMinutes": 15,      // 课前多少分钟推
  "dayPlan": true         // 每天第一条概览
}
```

## 自测

```powershell
node --test test/schedule.test.mjs
```

9 个用例：周次换算、单双周、跨天找下一节、时长为 2 节时的结束时刻、空表报错、
World 契约（tools 数量 + 输出）、课前事件去重。
