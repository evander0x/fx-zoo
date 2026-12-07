# 前端交互资源清单

> 找效果 → 抄代码 → 拆实现。收藏夹替代品，随用随查。
> 最后更新：2026-12-07

---

## 1. 看效果：作品画廊

| 站点 | 适合看什么 |
| --- | --- |
| [Awwwards](https://www.awwwards.com/)（[Animation 分类](https://www.awwwards.com/websites/animation/)） | 最全的“每日/年度最佳站”，可按 Animation / 3D / Transitions 筛，扫标签比扫首页高效 |
| [FWA](https://www.fwa.com/) | 老牌创意奖，偏实验性、交互重 |
| [Godly](https://godly.website/) | 精选先锋站，视觉与动效密度最高的一档 |
| [Httpster](https://httpster.net/) | 干净现代的落地页，适合抄版式 |
| [Land-book](https://land-book.com/) / [SiteInspire](https://www.siteinspire.com/) | 页面设计库，动效是加分项不是主角 |
| [Mobbin](https://mobbin.com/) | 真实产品的交互录屏，看**微交互**和转场最好用 |
| [Motionsites](https://motionsites.ai/) | 专门按“动效强”筛出来的站 |

## 2. 抄代码：组件与教程

- [**Codrops**](https://tympanus.net/codrops/) — 每周一个带完整源码的交互 demo，做逆向学习最该收藏的一个
- [CodePen](https://codepen.io/) — 搜 `loading` / `hover` / `scroll`，能看到别人怎么手写
- [Aceternity UI](https://ui.aceternity.com/)、[Magic UI](https://magicui.design/)、[React Bits](https://www.reactbits.dev/) — React + Tailwind + Framer Motion 的光效、文字动画、背景组件，复制即用
- [Hover.dev](https://www.hover.dev/) — 专攻 hover / 微交互
- [Animata](https://animata.design/) — 手写动画组件集合
- [Uiverse](https://uiverse.io/) — 纯 CSS 的按钮、Loading、开关
- [LottieFiles](https://lottiefiles.com/) / [Rive](https://rive.app/) — 矢量动画资产 + 运行时（jiejoe 用的就是 Lottie）

## 3. 拆实现：底层与库

- [Three.js examples](https://threejs.org/examples/) — WebGL 特效的源头，几乎每个 3D 站都能在这找到原型
- [Shadertoy](https://www.shadertoy.com/) — 着色器 / 流体 / 噪声
- [Lenis](https://lenis.darkroom.engineering/) — 平滑滚动，现在创意站基本标配
- [Barba.js](https://barba.js.org/) — 页面转场（就是 jiejoe 那种“色块盖住再换页”）
- [Bruno Simon](https://bruno-simon.com/) — 3D 作品集，代码结构可读，适合拆

## 4. 和 jiejoe 最像的创意工作室

[Lusion](https://lusion.co/) · [Active Theory](https://activetheory.net/) · [Resn](https://resn.co.nz/) · [14islands](https://www.14islands.com/)

这几家都是 GSAP / WebGL + 自定义滚动 + 长转场，随便挑一个都能拆出东西。

---

## 5. 拆站流程

1. `Elements` 里找可疑 class（`loading`、`hero`、`canvas`、`*_animation`）
2. `Sources` 里 `Cmd+Shift+F` 全局搜类名 → 定位组件和所用动画库
3. `Network` 筛 `json` / `media` → Lottie 的 `.json`、3D 的 `.glb`、视频素材一目了然
4. Console 探针：`window.gsap`、`window.lottie`、`document.querySelectorAll('canvas').length`
5. `Animations` 面板录帧，判断是 CSS transform 还是 canvas/WebGL

## 6. 速查

- 命令行访问 Codrops / CodePen / Uiverse 返回 403 是 Cloudflare 反爬，**浏览器里是正常的**
- 想看“某个效果怎么做的”，先按关键词在 Codrops + CodePen 搜，命中率比翻画廊高
- 素材体积大时（3D 站），`Network` 里先看 `content-length`，再决定要不要整站下载

## 7. 待拆清单

- [ ] Lenis 的滚动惯性实现
- [ ] Barba.js 的页面转场
- [ ] Codrops 里挑一个 demo 逐行讲透
- [ ] 一个 Awwwards Animation 分类里的站
- [ ] Lusion / Active Theory 的 WebGL 场景结构
