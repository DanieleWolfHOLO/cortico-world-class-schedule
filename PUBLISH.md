# 发布步骤

代码、仓库、包都准备好了，**卡在凭据**：这台机器上没有能建仓库/发 npm 的身份。

## 现在缺什么

| 目标 | 现状 | 缺的 |
|---|---|---|
| GitHub | `D:\coopa\Coopanion\data\extensions\github-token.json` 里的 token 能用，身份是 `DanieleWolfHOLO`，但 **OAuth scopes 是空的** —— 只能读自己，建不了仓库也推不了代码 | 一个带 `repo` 权限的 token，或者 `gh auth login` |
| npm | `npm whoami` 报 `ENEEDAUTH`，`NPM_TOKEN` 和 `~/.npmrc` 都不存在 | 一次 `npm login`，或者一个 npm Automation token |

我没有替你跳过这一步，也没去找别的凭据 —— 建仓库、发公开包都是不可撤回的动作，得用你自己的身份做。

## GitHub：两条路，选一条

**A. 用 gh（省事）**

```powershell
winget install --id GitHub.cli
gh auth login          # 选 GitHub.com → HTTPS → Login with a web browser
```

登录完在项目目录里跑：

```powershell
gh repo create cortico-world-class-schedule --public --source . --remote origin --push
```

**B. 手工建个 PAT**

去 https://github.com/settings/tokens 建 classic token，勾 `repo`，然后：

```powershell
cd C:\Users\11436\Documents\deepseek-harness\default-workspace\cortico-world-class-schedule
git remote add origin https://github.com/DanieleWolfHOLO/cortico-world-class-schedule.git
git push -u origin master
```

仓库名我按 `DanieleWolfHOLO` 写进了 `package.json` 的 repository/homepage/bugs。用别的账号就改那三行。

## npm：登录后一条命令

```powershell
npm login                      # 浏览器里授权，或者
# npm config set //registry.npmjs.org/:_authToken=<你的 Automation token>

cd C:\Users\11436\Documents\deepseek-harness\default-workspace\cortico-world-class-schedule
npm publish
```

包名 `cortico-world-class-schedule` 我已经在 registry 上查过 —— **404，没人占**。`publishConfig.access` 是 `public`，不用再加参数。

## 发布前我已经做过的检查

```
npm pack --dry-run
  name: cortico-world-class-schedule   version: 0.12.0
  package size: 203.1 kB   unpacked: 348.2 kB   total files: 31
```

- **不含** `node_modules`、`package-lock.json`、`preview/`（`.gitignore` 已排除）
- **不含**任何课表数据、自定义配置、抓取快照、浏览器 profile
- **不含**反编译产物或第三方代码
- `LICENSE`（MIT）、`NOTICE`（非官方声明）都在

git 仓库已经在本地建好，33 个文件，一个提交：

```
bbcef5e 适人大学课程表Pro 0.12.0：从教务一键导入、按周看、能贴标签
```

## 发出去之后

想要 Coo 的扩展市场收录，得单独提 PR 到它们的目录 —— 那是另一件事，等 npm 上有了包再说。

## 一条提醒

`0.12.0` 一旦发出去，npm 上 24 小时内可以 unpublish，过了就只能发新版本覆盖（旧版本还挂着）。所以发布前先自己装一遍这个 zip 验一遍，别拿 0.x 的第一次发布当实验。
