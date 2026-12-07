# 003 · 鼠标点击波纹

> 分类：cursor ｜ 技术：Vanilla JS + Canvas 2D ｜ 来源：原创（从 RIPPLE 声波环中提取）

从指针落点扩散的三层彩色圆环，叠一次中心闪光和几十颗细小粒子。
零依赖、零素材、单文件组件，可以直接拆走塞进自己的页面。

## 效果拆解

### 一次点击的五层节奏

| 层 | 内容 | 关键参数 |
| --- | --- | --- |
| 0ms | 暖色主波纹，边缘轻微起伏 | 0 → 0.58 × 屏幕短边，2.35s |
| 55ms | 粉色回声环 | 0 → 0.78 × 主波纹，2.05s |
| 115ms | 青色细回声环 | 0 → 0.54 × 主波纹，1.8s |
| 同步 | 中心径向闪光 | 0.42s，从 10px 扩到 94px |
| 同步 | 18–25 颗粒子 | 随机方向，初速 36–226px/s |

三层圆环用**错开的延迟**制造回声感；真正让画面“炸开”的不是圆环，而是中心闪光和向外跑的粒子。

### 扩散曲线

```js
const eased = 1 - Math.pow(1 - progress, 3);
const radius = start + (end - start) * eased;
const fade = Math.pow(1 - progress, 1.65) * alpha;
```

- 前段快、后段慢，接近真实水波的能量衰减；
- 透明度比半径衰减得更快，圆环不会在边缘停留太久；
- 主波纹每帧画 148 个点，在半径上叠两个低频正弦，波幅随时间快速收敛——
  只有**刚出现时**是轻微起伏的，不会一路扭曲成奇怪形状。

### 粒子与闪光

粒子不是简单的圆点：

- 每颗记录上一帧位置，画成一小段短线，速度越快拖尾越长；
- 速度按 `Math.exp(-2.3 * dt)` 衰减，所以点击后先炸开、再迅速停住；
- 颜色随机取自调色板，但透明度都乘 `(1 - progress)^1.7`；
- 中心闪光用径向渐变叠一颗白点，负责第一帧的“触感”。

### 性能与生命周期

- 只在有活跃圆环 / 粒子 / 闪光时跑 `requestAnimationFrame`，画面静止后自动停表；
- Canvas DPR 上限 2，高分屏清晰但不做 3–4 倍浪费；
- 用 `ResizeObserver` 跟随容器尺寸，窗口缩放或响应式切布局都不会错位；
- 事件统一走 `pointerdown`，鼠标、触屏、手写笔一套逻辑。

## 接入

### 1. 写一个全屏 Canvas

```html
<canvas id="fx-canvas" aria-hidden="true"></canvas>
```

```css
#fx-canvas {
  position: fixed;
  inset: 0;
  z-index: 2;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
```

`pointer-events: none` 是关键：Canvas 只负责画，不挡页面交互。

### 2. 初始化

```html
<script src="effect.js"></script>
<script>
  const fx = new ClickRipple(document.querySelector('#fx-canvas'), {
    palette: ['#7df9ff', '#ff7bd5', '#ffd6a3', '#ffffff'],
    particleCount: 22,
    onBurst: ({ x, y }) => console.log('ripple at', x, y),
  });
</script>
```

初始化后会自动监听整页 `pointerdown`，在指针位置生成波纹。

### 3. 手动触发

```js
// canvas 内部 CSS 坐标
fx.burst(320, 240, { strength: 1.2 });

// 清除所有正在播放的波纹，并停止动画循环
fx.clear();

// 移除事件、ResizeObserver 和媒体查询监听
fx.destroy();
```

## 配置

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `surface` | `window` | 监听哪个元素上的 `pointerdown` |
| `palette` | 青 / 粉 / 暖白 / 白 | 支持 `#rgb`、`#rrggbb` 或 `[r,g,b]` |
| `maxRadius` | 屏幕短边 × 0.58 | 主波纹最大半径（CSS px） |
| `particleCount` | `20` | 每次点击的粒子数量 |
| `ignore` | `[data-no-ripple]` | 命中该选择器的控件不触发波纹 |
| `respectReducedMotion` | `true` | 减少动态效果模式下自动收敛波纹和粒子 |
| `onBurst` | `null` | 每次触发后的回调，接收 `{ x, y, strength }` |

## 交互

- 只响应鼠标左键；右键菜单、拖动选择不触发；
- 按钮 / 链接加 `data-no-ripple` 可避免“点按钮同时炸一圈”；
- 页面提供 `Space` 中心触发、`中心触发`、`清除画面` 三个演示入口；
- 支持 `prefers-reduced-motion`：粒子变少、最大半径缩到 0.3 倍；
- 移动端不会产生横向滚动，触摸后同样从触点扩散。

## 文件说明

| 文件 | 内容 |
| --- | --- |
| `index.html` | 演示页结构、初始化、演示按钮与自动首爆 |
| `style.css` | 演示页视觉；效果本体只需要 Canvas 的定位样式 |
| `effect.js` | `ClickRipple` 类，全部绘制与生命周期逻辑 |

## 自己改

- **换颜色**：初始化时传 `palette`；
- **换规模**：`maxRadius` / `particleCount`；
- **换质感**：`effect.js` 的 `drawRing()` 里调 `wobbleAmount`、线宽和 alpha；
- **换节奏**：`burst()` 里三层的 `delay` / `life` / `end`；
- **只要圆环不要粒子**：把 `particleCount` 设为 `0`。

## 版权

本目录代码为原创，按仓库根目录 [MIT](../../LICENSE) 授权。
无第三方字体、图片、音频或运行时依赖。
