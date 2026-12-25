# Rokid Head Control Toolkit (`rokid-head-control`)

[简体中文](README.zh-CN.md) · English

Licensed under [0BSD](LICENSE). Dependency-free head-gesture control toolkit for Rokid AIUI Pages, supporting **four-way (`four`)**, **left-right (`lr`)**, and **up-down (`ud`)** modes with independent X/Y axis return locks, drift recovery, and grid focus navigation (`moveFocus`).

## Integrating into an Agent

Requires Node.js 22+. Run in your npm project root containing `agent/app.json`:

```sh
npm install -D rokid-head-control
npx rokid-head-control init
npx rokid-head-control check
npm run build
```

This generates a standalone runtime copy at `agent/lib/head-control.js` with a SHA256 integrity stamp and connects `rokid-head-control sync` to `scripts.prebuild`.

| Command | Purpose |
| --- | --- |
| `init [agent-dir]` | Generates `lib/head-control.js`, saves `rokidHeadControl.agentDir` in `package.json`, and wires `rokid-head-control sync` into `prebuild`. |
| `sync [agent-dir]` | Refreshes `lib/head-control.js` from the installed toolkit version without overwriting hand-edited copies unless `--update` is passed. |
| `check [agent-dir]` | Read-only verification of the generated module, dependency declaration, and build hook. |
| `--version`, `--help` | Print version or usage. |

Manual copy without touching `package.json`:

```sh
node ../rokid-head-control/copy-to-agent.mjs ./agent --update
```

## Quick Start (Rokid Ink Page)

```js
import { createHeadControl, moveFocus } from '../../lib/head-control.js';

export default {
  data: { focus: 4, mode: 'four', status: '等待数据' },
  onLoad() {
    this.head = createHeadControl({
      mode: 'four', // 'four' | 'lr' | 'ud'
      threshold: 10,
      onDirection: (e) => {
        this.setData({ focus: moveFocus(this.data.focus, e.direction, e.mode, 3, 3) });
      },
      onStateChange: (s) => this.setData({ mode: s.mode, status: s.status }),
      onError: (msg) => this.setData({ status: '无数据: ' + msg })
    });
  },
  onShow() { this.head.start(); },
  onHide() { this.head.stop(); },
  onUnload() { this.head.stop(); },
  onKeyUp(e) { this.head.handleKey(e.code); }
};
```

## Tests

```powershell
npm test
```
