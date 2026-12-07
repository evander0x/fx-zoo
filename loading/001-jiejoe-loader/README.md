# 001 · JIEJOE 双层滑出加载

> 分类：loading ｜ 技术：lottie-web + GSAP ｜ 来源：https://www.jiejoe.com/home

首屏黑底、白色标志逐帧变形、绿色 `LOADING`，退场时黑块先滑走露出绿色图案层，绿色再跟上。
**不是 CSS 动画**，是 Lottie（AE 导出）+ GSAP 时间轴。

## 效果拆解

### 三层结构

```html
<div class="loading">                    <!-- fixed 全屏，z-index 大到离谱 -->
  <div class="loading_greenblock"></div>  <!-- ① 绿底 + 图案（下层） -->
  <div class="loading_blackblock"></div>  <!-- ② 纯黑（上层，盖住 ①） -->
  <div class="loading_animation">         <!-- ③ 最上层 -->
    <div class="loading_animation_icon"></div>  <!-- Lottie 容器 -->
    <p class="loading_animation_tip">LOADING</p>
  </div>
</div>
```

同层级 `absolute` 下 **DOM 靠后的画在上面**，所以黑在绿上。这样才能“黑滑走 → 露出绿 → 绿滑走 → 露出页面”。

### 帧状态机

动画 270 帧 / 30fps，`loop: false`，但靠 `enterFrame` 手动控制：

| 帧 | 页面就绪 | 行为 |
| --- | --- | --- |
| 0 → 180 | 任意 | 正常播放 |
| ≥ 181 | 否 | `goToAndPlay(0, true)` 从头循环 —— 就是“一直加载中” |
| ≥ 181 | 是 | 继续播到 260 |
| > 260 | 是 | `hidden()` + 写入 `localStorage.if_firstin` |
| 任意 | 是 + 已写过 | 直接 `hidden()`（回访秒过） |

因此**首次访问固定约 9 秒**，页面早就 `readyState === "complete"` 也不会提前结束。

### 转场参数

| 阶段 | 目标 | 属性 | duration | delay | ease |
| --- | --- | --- | --- | --- | --- |
| 进场 | 绿块 | `x: 0`、`border-radius: 0` | 1s | — | power4.out |
| 进场 | 黑块 | 同上 | 1s | 0.3s | power4.out |
| 进场 | 动画层 | `opacity: 1` | 0.5s | — | power4.out |
| 退场 | 动画层 | `opacity: 0` | 0.5s | — | power4.out |
| 退场 | 黑块 | `x: 100%`、`border-radius: 3rem` | 1s | — | power4.out |
| 退场 | 绿块 | 同上 | 1s | 0.3s | power4.out |

GSAP 的 `"<"` 表示与上一段同时开始，`"<0.2"` 表示晚 0.2s。

### 尺寸体系

- 全局 `* { font-size: 2vmin }`，所有尺寸用 `rem` → 整体等比缩放；
- 窄屏（`max-aspect-ratio: 3/2`）root 变 `1vmax`；
- 图标 `25rem * var(--scale_nums)`：宽屏 0.6、方屏 1、竖屏 0.8。

## 文件说明

| 文件 | 内容 |
| --- | --- |
| `index.html` | 结构：示意页 + Loading 层 + 演示面板 |
| `style.css` | 原站规则（数值未改）+ 演示页样式 |
| `app.js` | 逻辑复刻，注释标出与原站的对应关系 |
| `animation.js` | 提取出的 Lottie 数据（`window.JIEJOE_LOADING_DATA`） |
| `assets/pattern.svg` | 绿色块上的 JIEJOE 字母图案 |
| `vendor/` | lottie-web 5.12.2、GSAP 3.12.5 |

## 自己改

- **换动画**：替换 `animation.js` 的 JSON，并把 `app.js` 里的 `FRAME_LOOP` / `FRAME_END` 调到新动画合适的位置；
- **换图案**：换 `assets/pattern.svg`，`background-size: 30%` 控制平铺大小；
- **换节奏**：`app.js` 的 `show()` / `hidden()` 里改 duration / delay；
- **去掉“首次必须播完”**：把 `onFrame` 里 `if (app.player.currentFrame > FRAME_END)` 的判断挪到 `if_loadover` 分支外，页面 ready 即退场。

## 版权

原始效果、Lottie 动画与图案版权归 **JIEJOE**；字体为系统自带 **Impact**（未随仓库分发）。
本目录仅作学习研究，见仓库根目录 [NOTICE.md](../../NOTICE.md)。
