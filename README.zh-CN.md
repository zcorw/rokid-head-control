# Rokid 头部控制工具包 (`rokid-head-control`)

[English](README.md) · 简体中文

本工具包采用 [BSD 零条款许可证（0BSD）](LICENSE)。你可以使用、修改和再分发本工具包，包括将其用于商业和闭源 Agent，无需署名。

在 Rokid AIUI 页面内通过头部摆动触发方向控制，提供 **四向（`four`）**、**仅左右（`lr`）**、**仅上下（`ud`）** 三种模式，内置中心校准、水平/垂直独立锁定回正、人头微晃漂移自动恢复，以及多排多列按钮网格焦点跳转（`moveFocus`）。

## 接入其他 Agent

CLI 需要 Node.js 22 或更高版本。在包含 `agent/app.json` 的 npm 项目根目录执行以下命令。若要打包 Agent，请先在项目中安装官方 AIX CLI，或确保 PATH 中有 `aix`。

```sh
npm install -D rokid-head-control
npx rokid-head-control init
npx rokid-head-control check
npm run build
```

Agent 内只生成一个无运行时依赖的 `agent/lib/head-control.js`。CLI 会保留页面代码和模板。

| 命令 | 作用 |
| --- | --- |
| `init [agent-dir]` | 生成模块，将路径写入 `package.json` 的 `rokidHeadControl.agentDir`，并将 `rokid-head-control sync` 追加到 `prebuild`，重复执行不会重复添加。保留原有构建命令，缺少时添加输出到 `dist/agent.aix` 的 AIX 打包命令。 |
| `sync [agent-dir]` | 根据已安装版本重新生成 `agent/lib/head-control.js`。如果构建流程跳过 npm 生命周期脚本，请手动执行。 |
| `check [agent-dir]` | 只读检查生成文件、依赖声明和构建脚本。缺失、过期或配置不一致时返回非零退出码。Agent 本身仍需通过 `aix check` 检查。 |
| `--version`、`--help` | 查看已安装版本或用法。 |

CLI 默认查找当前目录中的 `agent/app.json` 或 `app.json`。如果目录不同，在项目根目录执行 `npx rokid-head-control init ./apps/glasses`。每个 npm 项目配置一个 Agent，目录须位于项目内。

**升级与保护。** 新版生成的模块末尾带有 SHA256 校验值。`sync` 会自动刷新未改动的副本，拒绝覆盖手工修改过的副本或没有校验值的旧副本；确认后使用 `npx rokid-head-control sync --update` 或 `init --update` 覆盖。即使使用 `--update`，CLI 也会拒绝覆盖无关文件。

**手动接入。** 克隆仓库后也可直接执行 `node ../rokid-head-control/copy-to-agent.mjs ./agent [--update]`，该命令不修改 `package.json`。使用打包工具的项目可直接从 `rokid-head-control` 导入，附有 [TypeScript 声明](head-control.d.ts)。

## 在页面中接入

```js
import { createHeadControl, moveFocus } from '../../lib/head-control.js';

export default {
  data: { focus: 4, mode: 'four', status: '等待数据' },

  onLoad() {
    this.head = createHeadControl({
      mode: 'four', // 'four' | 'lr' | 'ud'
      threshold: 10,
      onDirection: (e) => {
        // e: { direction: 'up'|'right'|'down'|'left', label: '上'|'右'|'下'|'左', id, mode, total }
        const focus = moveFocus(this.data.focus, e.direction, e.mode, 3, 3);
        this.setData({ focus });
      },
      onStateChange: (s) => {
        this.setData({ mode: s.mode, status: s.status });
      },
      onError: (msg) => {
        this.setData({ status: '无数据: ' + msg });
      }
    });
  },

  onShow() { this.head.start(); },
  onHide() { this.head.stop(); },
  onUnload() { this.head.stop(); },

  onKeyUp(e) {
    // 自动处理 Enter(校准/重试)、ArrowUp/ArrowDown(前后划切模式)、Backspace(停止)
    this.head.handleKey(e.code);
  }
};
```

## API 概览

- `createHeadControl(options)`：高层控制器，管理 `Gyroscope` 生命周期、3 秒超时看门狗、校准、模式切换（`setMode` / `nextMode` / `prevMode`）、镜腿按键（`handleKey`）及回调（`onDirection` / `onStateChange` / `onSample` / `onRate` / `onError` / `onRelease`）。
- `moveFocus(index, dir, mode = 'four', rows = 3, cols = 3)`：多排多列按钮焦点跳转（`four` 二维循环、`lr` 横向线性遍历、`ud` 纵向按列遍历）。
- `createGesture(centered, initialMode)`：零传感器依赖的底层纯状态机。
- 常量与工具：`DIRECTIONS`、`DIRECTION_LABELS`、`MODES`、`sector(x, y)`。

## 测试

```powershell
npm test
```
