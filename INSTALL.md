# 安装（给别人看的那一份）

这是一个 Coopanion 的 World 扩展，装上之后在你的桌宠面板里多一个「适人大学课程表Pro」页签。

## 前提

- Windows 上的 Coopanion（`Coopanion.exe`，需要支持 Cortico world api 6，0.2.x 都行）
- 本机装了 Chrome 或 Edge（「从教务导入」要开一个浏览器窗口；只用 CSV/截图的话不需要）
- Node 22+（只有跑安装脚本和测试时才需要）

## 安装

把整个 `cortico-world-class-schedule` 文件夹放到解压后的位置，然后在该文件夹里执行：

```powershell
node tools/install.mjs --extensions "<你的 Coopanion 目录>\data\extensions"
```

例如：

```powershell
node tools/install.mjs --extensions "D:\coopa\Coopanion\data\extensions"
```

它会做四件事，**每改一个文件前都先备份成 `.bak-install-<时间戳>`**：

1. 把包拷进 `data\extensions\vendor\`
2. 在 `data\extensions\package.json` 里加一条 `link:` 依赖
3. 在 `data\extensions\world-owners.json` 里登记 `class-schedule`
4. 在 `data\home\companion\config.json` 的 `worlds` 里写一份默认配置（`enabled: true`）

重复执行是安全的，已有的其它扩展条目不会被动。

## 装上之后

**完全退出 Coopanion 再重新打开**（托盘退出或任务管理器结束 `Coopanion.exe`；只关窗口不算）。

打开后：面板 → 「适人大学课程表Pro」→ 今天 → **从教务导入**。

- 会弹一个独立的 Chrome 窗口（独立 profile，不碰你日常浏览器的登录态）
- 在里面登录你的教务系统，走到能看见整张课表的页面
- 停在那儿别动，2–4 秒后它自己抓完，推给桌宠整理
- 它会问你一件事：**第 1 周的周一是哪天**，填完就入库

不用登录也能用：把课表截图发给桌宠，或者手抄 CSV 跑 `node tools/import.mjs`。

## 卸载

```powershell
# 1. 删包
Remove-Item "<你的 Coopanion 目录>\data\extensions\vendor\cortico-world-class-schedule" -Recurse -Force
Remove-Item "<你的 Coopanion 目录>\data\extensions\node_modules\cortico-world-class-schedule" -Force
# 2. 从 extensions\package.json 的 dependencies 里删掉那一行
# 3. 从 extensions\world-owners.json 里删掉 "class-schedule" 那一条
# 4. 从 data\home\companion\config.json 的 worlds 里删掉 "class-schedule"
```

课表数据在 `data\home\companion\data\schedule.json`，删不删随你。

## 出问题怎么办

```powershell
# 看一下它现在认不认得页面（会列出每个标签有几张表）
node tools/probe.mjs --port 1200
```

`1200` 是插件开浏览器时用的调试端口，每次可能不同；不确定就先别带参数试试 `--port 9222`。

日志在 `data\logs\core.log`，搜 `class-schedule` 就能看到它做过什么。
