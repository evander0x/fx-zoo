# 004 · 文字随滚动溶解成粒子

> 分类：typography ｜ 技术：Canvas 2D + Vanilla JS ｜ 来源：原创（思路逆向自 oussamaaz.dev）

文字一开始是清晰的，往下滚动时，它从左往右被"吃掉"：消失的像素不会淡出，而是变成一粒粒尘埃飘走。**滚回去，粒子会原路飞回字上。**

单文件、零依赖、无构建。60fps（1440×900 / ~9k 粒子实测）。

## 效果拆解

### 整体思路

原站（oussamaaz.dev）用的是 **WebGPU + MSDF 文字 + compute 粒子**，因为它要在 3D 场景里渲染几百个词。这里只做一个标题，用 2D Canvas 把同一套逻辑实现出来：

```
文字 → 逐像素阈值场 → 遮罩擦除 + 粒子脱离 → 位移是进度的纯函数（所以可逆）
```

### 1. 文字先画到离屏画布

```js
tctx.font = `800 ${size}px "Helvetica Neue", ...`;
tctx.fillStyle = gradient;          // 白 → 淡蓝，给字一点体积感
LINES.forEach((line, i) => tctx.fillText(line, W / 2, startY + i * lh));
```

字号会先按最宽一行、再按总高度缩两次，保证任何视口都撑满但不溢出。

### 2. 逐像素采样成粒子

```js
const data = tctx.getImageData(0, 0, sw, sh).data;
// 每隔 step 采一个点，alpha > 140 就记为一个粒子
```

每个粒子记录三样东西：**家的位置**、**阈值 t**、**漂移方向**。采样间距会自动往上调，把粒子数压在 14000 以内。

### 3. 阈值场决定"什么时候消失"

```js
function thresholdAt(nx, ny) {
  const n = noise2(nx * 2.2, ny * 2.2);   // 低频噪声 → 大块大块地碎
  return 0.94 * (0.58 * n + 0.42 * nx);   // 叠一个从左往右的扫过
}
```

低频噪声让边缘像"被啃"，`nx` 让整体从左往右推进。文字遮罩和粒子用的是**同一个函数**，所以粒子永远在字被擦掉的地方出现。

### 4. 遮罩：低分辨率 ImageData + 放大

逐个像素改文字太贵。这里按 4px 一格生成一张小遮罩，每帧只更新 alpha，再放大做 `destination-in`：

```js
let a = (p - (t - EDGE)) / (2 * EDGE);       // EDGE = 0.035，软边
const e = a * a * (3 - 2 * a);
d[i * 4 + 3] = (1 - e) * 255;

lctx.globalCompositeOperation = 'destination-in';
lctx.drawImage(maskCanvas, 0, 0, layer.width, layer.height);
```

1440×900 下遮罩只有 360×225，逐帧更新成本可以忽略。

### 5. 粒子：位移是进度的纯函数

```js
const local = (p - pt.t) / (1 - pt.t);       // 这个粒子自己的进度
const e = local * local * (3 - 2 * local);   // smoothstep

const px = pt.x + pt.dx * e * pt.spread + Math.cos(pt.phase + p * 5.2) * pt.wobble * e;
const py = pt.y + pt.dy * e * pt.spread + Math.sin(pt.phase * 1.3 + p * 4.1) * pt.wobble * e * 0.7 + e * e * 26;
```

关键点：**没有时间积分**。位置只跟滚动进度 `p` 有关，所以往回滚时粒子会精确倒放回原处，而不是"再随机飞一次"。

## 参数速查

| 参数 | 值 | 作用 |
| --- | --- | --- |
| `MAX_PARTICLES` | 14000 | 粒子上限，超过就加大采样间距 |
| `MASK_CELL` | 4 | 遮罩一格多少 CSS px，越小边缘越细 |
| `EDGE` | 0.035 | 溶解边缘的柔度（进度单位） |
| `gap` | 1.8 起 | 采样间距，自动上调 |
| `spread` | 50–145 | 粒子最终飘多远 |
| `wobble` | 14–54 | 飘散时的抖动幅度 |
| 段落高度 | `320vh` | 决定滚动行程，越长越慢 |

## 怎么用在自己的项目里

1. 把 `<section class="fx">` 和里面的 `.fx-stage` 拷过去（`position: sticky` 是核心）；
2. 改 `data-lines="CREATIVE|MOTION"`，`|` 分行；
3. 改 `thresholdAt()` 里的系数：`0.42 * nx` 调大 → 更像"扫过"，调小 → 更像"随机碎裂"；
4. 想要粒子更细，把 `gap` 调小、`MASK_CELL` 调小，同时把 `MAX_PARTICLES` 一起放宽。

调试：控制台 `fxZoo.setProgress(0.5)` 可以定格在任意进度看效果。

## 文件说明

| 文件 | 内容 |
| --- | --- |
| `index.html` | 全部内容：样式 + 采样 + 遮罩 + 粒子 + 滚动控制 |
| `shots/` | 0% / 50% / 100% 及移动端截图 |

## 和原站的差别

| | 原站 | 这个复刻 |
| --- | --- | --- |
| 渲染 | WebGPU + Three.js TSL | Canvas 2D |
| 文字 | MSDF 图集 + 实例化 quad | `fillText` + 逐像素采样 |
| 粒子 | compute shader，25 词 × 1500 | CPU，按像素采样，~9k |
| 场景 | 3D 词云随镜头漂移 | 2D 单标题 |
| 手感 | 阈值扫过 + 噪声溶解 | 同样的阈值场 + 噪声，位移可逆 |

## 版权

原创实现，MIT。思路参考 https://www.oussamaaz.dev 的滚动文字溶解效果，未使用其代码或素材。
