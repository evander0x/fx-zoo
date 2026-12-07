# fx-zoo

> **效果动物园** · 收罗各种现成的前端交互效果
> A living collection of web effects — loading, cursors, scroll, typography.

每个效果都是**独立目录**，不依赖构建工具：双击 `index.html` 就能跑，也可以直接丢进自己的项目里改。

## 目录结构

```
fx-zoo/
├── effects.json            # 效果索引（编号 / 分类 / 技术 / 来源）
├── loading/                # 加载态：Loading、骨架屏、进度、转场
│   └── 001-jiejoe-loader/
├── cursor/                 # 光标：跟随、磁吸、拖尾
│   └── 003-click-ripple/
├── scroll/                 # 滚动：视差、滚动驱动、吸顶
├── typography/             # 文字：逐字入场、拆分、溶解
│   ├── 002-type-sound/
│   ├── 004-particle-dissolve/
│   └── 005-particle-dissolve-3d/
└── notes/
    └── websites.md         # 前端交互资源清单（画廊 / 组件站 / 拆站流程）
```

> 分类目录会随着效果增加逐步补齐。

## 效果列表

| 编号 | 效果 | 分类 | 技术 | 来源 |
| --- | --- | --- | --- | --- |
| [001](loading/001-jiejoe-loader/) | JIEJOE 双层滑出加载 | loading | Lottie + GSAP | jiejoe.com |
| [002](typography/002-type-sound/) | 打字机音效文字 | typography | Web Audio + Canvas | 原创 |
| [003](cursor/003-click-ripple/) | 鼠标点击波纹 | cursor | Canvas 2D + Vanilla JS | 原创 |
| [004](typography/004-particle-dissolve/) | 文字随滚动溶解成粒子 | typography | Canvas 2D | 原创 |
| [005](typography/005-particle-dissolve-3d/) | 文字随滚动溶解成粒子（3D） | typography | Three.js + GLSL | 原创 |

## 预览

```bash
# 方式一：直接打开某个效果
open loading/001-jiejoe-loader/index.html

# 方式二：起个静态服务（推荐，行为最接近线上）
python3 -m http.server 8080
# → http://127.0.0.1:8080/loading/001-jiejoe-loader/
```

部分效果带演示面板，URL 参数可关闭：`?ui=0` 隐藏面板，`?fresh=1` 重置本地记录。

## 贡献

1. 在对应分类下新建 `00X-效果名/`，自带 `index.html`，尽量零构建；
2. 第三方库放目录内 `vendor/` 或走 CDN，并在该效果 README 里注明版本；
3. 在 `effects.json` 里补一条记录；
4. 提 PR，说明效果来源与可学习的点。

命名约定：**编号 + 短横线 + 英文短名**（`001-jiejoe-loader`），编号全局递增、不复用。

## 资源

找灵感、抄代码、拆实现的站点清单：[`notes/websites.md`](notes/websites.md)
（Awwwards / Codrops / Three.js examples / 创意工作室 + 一套拆站流程）。

## 版权

- 本仓库代码（HTML / CSS / JS）以 [MIT](LICENSE) 授权；
- 各效果里引用的第三方素材（动画、图案、字体、图片）版权归原作者，
  详见 [NOTICE.md](NOTICE.md)，**仅供学习研究，请勿商用**。
