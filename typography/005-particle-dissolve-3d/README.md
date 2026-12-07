# 005 · 文字随滚动溶解成粒子（3D）

> 分类：typography ｜ 技术：Three.js + 自定义 ShaderMaterial + 自写 Bloom ｜ 来源：原创（004 的 3D 版）

同一个效果，这次粒子有了**景深**和**辉光**：点云在 z 轴上有几十像素的厚度，溶解时朝镜头方向散开；亮部经过一条自写的后处理链晕开；滚动停下后粒子还会慢慢漂浮。

1440×900 下 **20,381 个点，60fps**；移动端自动加密到 ~14k 点，同样 60fps。

## 和 004（2D 版）的关系

| | 004 · Canvas 2D | 005 · Three.js |
| --- | --- | --- |
| 文字 | 画在 canvas 上，遮罩擦除 | 采样成点云，直接就是粒子 |
| 粒子位移 | CPU 每帧循环 | **vertex shader**，CPU 只更新几个 uniform |
| 深度 | 无 | z ∈ ±34，透视点大小 + 相机视差 |
| 辉光 | 无 | 自写 Bloom（亮部 → 模糊 → 合成） |
| 静止 | 完全跟手 | 停手 0.45s 后开始缓慢漂浮 |

## 实现

### 1. 文字 → 点云

先用 2D 画布排好字，再逐像素采样（间距按视口宽度自适应：桌面 2.6px、移动端 1.2px）：

```js
if (img[(y * W + x) * 4 + 3] < 140) continue;
pos.push(x - W / 2, H / 2 - y, (Math.random() - 0.5) * depth);   // depth = 34
```

世界坐标里 **1 单位 ≈ 1 像素**：相机距离按 `dist = H / (2 * tan(fov/2))` 算，fov=45 时文字平面正好铺满视口高度。

### 2. 溶解全在 GPU 里

```glsl
float local = clamp((uProgress - aT) / (1.0 - aT), 0.0, 1.0);
float e = local * local * (3.0 - 2.0 * local);

pos += aDir * e * (110.0 + aSize * 38.0);
pos.z += e * (70.0 + 90.0 * sin(aPhase * 1.7));   // 朝镜头散
```

点大小按透视衰减，往里飞的粒子会变小、变暗：

```glsl
gl_PointSize = aSize * uPixelRatio * (uDist / max(1.0, -mv.z)) * (1.0 - 0.4 * e);
```

### 3. Bloom（自写，不依赖 examples/jsm）

Three r160 的 UMD 构建里没有 postprocessing 模块，而引入 ESM 会破坏 `file://` 直接打开。所以手写了一条最小链路：

```
场景 → rtScene(HalfFloat)
     → 亮部提取（阈值 0.45 + 0.35 膝盖）
     → 半分辨率高斯模糊（9 tap × 横竖 × 3 轮）
     → final = scene + bloom × strength
```

亮部提取：

```glsl
vec3 c = texture2D(tScene, vUv).rgb;
float l = max(c.r, max(c.g, c.b));
float k = smoothstep(uThreshold, uThreshold + uKnee, l);
gl_FragColor = vec4(c * k, 1.0);
```

**踩坑**：Bloom 强度不能全局写死。小屏文字更集中，同样的强度会直接过曝成白块。这里按视口宽度做 smoothstep 插值：

```js
const t = clamp((W - 480) / (1100 - 480), 0, 1);
const s = t * t * (3 - 2 * t);
finalMat.uniforms.uStrength.value = 0.65 + (5.0 - 0.65) * s;   // 手机 0.65 → 桌面 5.0
```

### 4. 空转漂浮

滚动停下 0.45s 后，`uIdle` 用约 1 秒缓升到 1，粒子叠一层正弦漂移；一旦继续滚动立刻回落。

```glsl
vec3 drift = vec3(
  sin(uTime * 0.55 + aPhase * 2.0),
  cos(uTime * 0.45 + aPhase * 1.7),
  sin(uTime * 0.35 + aPhase * 3.1)
);
pos += drift * uIdle * (0.8 + 8.0 * e);   // 整字只呼吸 0.8px，碎掉的粒子给到 ~9px
```

关键：漂浮是**叠加项**，位置主体仍然只由滚动进度决定。所以滚回去时，粒子还是原路返回，不会因为"播过一会儿"就错位。

### 5. 景深从哪来

1. 点云 z 随机 ±34；
2. 相机跟鼠标做 26px / 18px 视差；
3. 点云整体随指针旋转 ±0.06 rad；
4. 溶解时粒子的 z 再往前推 70–160。

## 参数速查

| 参数 | 值 | 作用 |
| --- | --- | --- |
| `gap` | 2.6 / 1.8 / 1.2 | 采样间距，按视口宽度自适应 |
| `depth` | 34 | 点云 z 厚度 |
| Bloom 阈值 / 膝盖 | 0.45 / 0.35 | 多亮的像素才发光 |
| Bloom 强度 | 0.65（手机）→ 5.0（桌面） | 按宽度插值 |
| Bloom 模糊 | 9 tap × 3 轮 | 光晕大小 |
| `uIdle` 触发 | 停滚 0.45s | 之后缓升 ~1s |
| 段落高度 | `320vh` | 滚动行程 |

## 踩过的坑

**1. 改了 `camera.aspect` 必须 `updateProjectionMatrix()`**。
只改 aspect 不重算，投影矩阵还是 1:1，文字被横向拉伸 `aspect` 倍——排查时算 NDC 得到 ±1.26（应为 ±0.79）才定位到。

**2. Bloom 强度要跟"粒子密度"绑定，而不是写死**。
第一次在手机上看是纯白团块：小屏采样点更密，亮部能量高一个量级。现在用视口宽度插值解决。

**3. UMD 版 Three 没有后处理模块**。
要么引 ESM（`file://` 打不开），要么自己写。这条链路总共 60 行 shader，比引依赖划算。

## 文件说明

| 文件 | 内容 |
| --- | --- |
| `index.html` | 全部逻辑：排版、采样、点云 shader、Bloom、滚动/指针/空转 |
| `vendor/three.min.js` | Three.js r160（UMD 构建，`file://` 也能直接跑） |
| `shots/` | 0% / 55% / 85% / 移动端截图 |

## 调试

```js
fxZoo5.setProgress(0.5)   // 定格到 50%
fxZoo5.setBloom(0)        // 关掉辉光对比
fxZoo5.count              // 当前点数
fxZoo5.idle               // 空转系数 0..1
```

## 版权

原创实现，MIT。Three.js 为 MIT。
