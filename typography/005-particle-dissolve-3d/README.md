# 005 · 文字随滚动溶解成粒子（3D）

> 分类：typography ｜ 技术：Three.js + 自定义 ShaderMaterial + 自写 Bloom / 拖尾 ｜ 来源：原创（004 的 3D 版）

同一个效果，这次粒子有了**景深、辉光、力场和拖尾**：点云在 z 轴上有厚度，溶解时朝镜头散开；亮部经过后处理晕开；鼠标是排斥力场，能把粒子吹开；快速滚动时粒子会拉出运动拖尾；手停下来粒子还会缓慢漂浮。

1440×900 下 **20,381 个点，60fps**；移动端自动加密到 ~14k 点，同样 60fps。

## 渲染链

```
点云(rtPoints) → 拖尾反馈(prev×decay + 当前) → 亮部提取
              → 高斯模糊×3 → 背景 + 拖尾 + 辉光 合成
```

全部手写，没有引 `examples/jsm/postprocessing` —— Three r160 的 UMD 构建里没有它，用 ESM 又会破坏 `file://` 直接打开。

## 实现

### 1. 文字 → 点云

2D 画布排字 → 逐像素采样（间距按视口宽度：桌面 2.6px、移动端 1.2px），世界坐标里 **1 单位 ≈ 1 像素**：

```js
dist = H / (2 * Math.tan(fov / 2));   // 文字平面正好铺满视口高度
pos.push(x - W / 2, H / 2 - y, (Math.random() - 0.5) * 34);
```

### 2. 溶解：全在 vertex shader

```glsl
float local = clamp((uProgress - aT) / (1.0 - aT), 0.0, 1.0);
float e = local * local * (3.0 - 2.0 * local);
pos += aDir * e * (110.0 + aSize * 38.0);
pos.z += e * (70.0 + 90.0 * sin(aPhase * 1.7));
```

### 3. Bloom（自写）

亮部提取（阈值 0.45 + 0.35 膝盖）→ 半分辨率 9-tap 高斯 × 横竖 × 3 轮 → 合成时叠加。

```glsl
float l = max(c.r, max(c.g, c.b));
float k = smoothstep(uThreshold, uThreshold + uKnee, l);
gl_FragColor = vec4(c * k, 1.0);
```

强度按视口宽度插值（手机 0.65 → 桌面 5.0），否则小屏文字更集中会直接过曝。

### 4. 空转漂浮

停滚 0.45s 后 `uIdle` 用约 1 秒升到 1：

```glsl
pos += drift * uIdle * (0.8 + 8.0 * e);   // 整字呼吸 0.8px，碎掉的粒子 ~9px
```

漂浮只是**叠加项**，位置主体仍由滚动进度决定，所以滚回去还是原路归位。

### 5. 鼠标力场

指针位置换算成世界坐标（z=0 平面），在顶点着色器里做径向排斥：

```glsl
vec2 md = pos.xy - uMouse;
float fall = 1.0 - smoothstep(0.0, uMouseRadius, md);
pos.xy += (md / max(length(md), 0.001)) * fall * 58.0 * uMouseStrength;
pos.z  += fall * uMouseStrength * 42.0;
```

- 半径 130px，最大位移约 58px；
- 强度 = `0.5 + 0.5×指针速度`，静止时轻轻压一个坑，快速划过会明显吹散；
- 纯函数、可逆：指针离开，粒子原路回来。

### 6. 滚动拖尾

反馈式后处理：上一帧乘衰减、与当前帧取 `max`，避免亮核无限累积。

```glsl
vec3 prev = texture2D(tPrev, vUv).rgb * uDecay;
vec3 cur  = texture2D(tCur, vUv).rgb;
gl_FragColor = vec4(max(prev, cur), 1.0);
```

衰减跟着滚动速度走：

```js
const decayTarget = 0.3 + 0.55 * Math.min(1, scrollSpeed / 2200);
```

静止 0.3（几乎无残影）→ 快速滚动 0.85（长拖尾）。

### 7. 景深

点云 z ±34 + 相机 26/18px 视差 + 点云随指针旋转 ±0.06rad + 溶解时 z 再推 70–160。

## 参数速查

| 参数 | 值 | 作用 |
| --- | --- | --- |
| `gap` | 2.6 / 1.8 / 1.2 | 采样间距（按视口自适应） |
| `depth` | 34 | 点云 z 厚度 |
| Bloom 阈值 / 膝盖 | 0.45 / 0.35 | 多亮才发光 |
| Bloom 强度 | 0.65（手机）→ 5.0（桌面） | 按宽度插值 |
| Bloom 模糊 | 9 tap × 3 轮 | 光晕大小 |
| 力场半径 / 位移 | 130 / 58 | 鼠标吹散范围 |
| 拖尾衰减 | 0.3 → 0.85 | 跟随滚动速度 |
| `uIdle` 触发 | 停滚 0.45s | 之后缓升约 1s |
| 段落高度 | `320vh` | 滚动行程 |

## 踩过的坑

**1. 改了 `camera.aspect` 必须 `updateProjectionMatrix()`**。
不重算投影矩阵，文字会被横向拉伸 `aspect` 倍——当时 NDC 算出来 ±1.26（应为 ±0.79）才定位到。

**2. Bloom 强度要跟粒子密度绑定**。
小屏文字更集中，同样的强度直接过曝成白块，改成按视口宽度插值。

**3. 拖尾不能直接叠在带背景的场景上**。
背景是常量，反馈会把它累积成白屏。所以场景拆成"纯粒子 RT → 拖尾 → 合成时再画背景"。

## 文件说明

| 文件 | 内容 |
| --- | --- |
| `index.html` | 全部逻辑：排版、采样、点云 shader、Bloom、拖尾、力场、滚动/指针/空转 |
| `vendor/three.min.js` | Three.js r160（UMD，`file://` 可直接跑） |
| `shots/` | 0% / 55%（力场）/ 拖尾 / 70% / 移动端 |

## 调试

```js
fxZoo5.setProgress(0.5)   // 定格到 50%
fxZoo5.setBloom(0)        // 关辉光
fxZoo5.setTrail(0.9)      // 手动设置拖尾衰减
fxZoo5.count              // 点数
fxZoo5.idle               // 空转系数
fxZoo5.mouse              // 力场强度 / 世界坐标
```

## 版权

原创实现，MIT。Three.js 为 MIT。
