/* =========================================================================
   JIEJOE 首屏 Loading —— 逻辑复刻
   原实现：Vue 组件（components/loading）+ lottie-web + GSAP
   下面把原站的 minified 逻辑逐条还原，并保留它那些「反直觉」的真实细节。

   原站源码（反编译后）核心结构：
     create_animater() {
       this.animater_player = lottie.loadAnimation({
         container: document.querySelector('.loading_animation_icon'),
         renderer: 'svg', loop: false, autoplay: true,
         animationData: <hjq loading, 270 帧>
       });
       this.animater_player.addEventListener('enterFrame', () => {
         if (localStorage.getItem('if_firstin') && this.$parent.if_loadover)
           return this.hidden();
         if (this.animater_player.currentFrame >= 181) {
           if (this.$parent.if_loadover) {
             if (this.animater_player.currentFrame > 260) {
               this.hidden();
               localStorage.setItem('if_firstin', true);
             }
           } else {
             this.animater_player.goToAndPlay(0, true);   // 没加载完就重头再放
           }
         }
       });
     }
   ========================================================================= */

(function () {
  'use strict';

  /* ---------- 原站常量 ---------- */
  var FRAME_LOOP = 181; // 判据点：动画放到这里时检查资源是否就绪
  var FRAME_END = 260;  // 超过这一帧开始退场
  var STORE_KEY = 'if_firstin';

  var params = new URLSearchParams(location.search);
  var showUI = params.get('ui') !== '0';

  var el = {
    loading: document.querySelector('.loading'),
    green: document.querySelector('.loading_greenblock'),
    black: document.querySelector('.loading_blackblock'),
    anim: document.querySelector('.loading_animation'),
    icon: document.querySelector('.loading_animation_icon')
  };

  var app = {
    if_loadover: false,   // 页面资源是否就绪（原站：document.readyState === 'complete'）
    if_visible: true,
    phase: 'boot',
    player: null,
    changer: null
  };

  /* ---------- 工具 ----------
     原站直接用 localStorage；这里加 try/catch，
     否则用 Safari 以 file:// 本地打开时会因 SecurityError 直接中断 init()。 */
  function hasVisited() {
    try { return !!localStorage.getItem(STORE_KEY); } catch (e) { return false; }
  }

  function setVisited(v) {
    try {
      if (v) localStorage.setItem(STORE_KEY, 'true');
      else localStorage.removeItem(STORE_KEY);
    } catch (e) { /* file:// 下被禁用时忽略 */ }
  }

  function killChanger() {
    if (app.changer) {
      app.changer.kill();
      app.changer = null;
    }
  }

  /* ---------- 原站 check_loading()：每 300ms 轮询 readyState ---------- */
  function checkLoading() {
    var timer = setInterval(function () {
      if (document.readyState === 'complete') {
        app.if_loadover = true;
        clearInterval(timer);
      }
    }, 300);
  }

  /* ---------- 进场：绿色先、黑色后（黑在上层，所以是「黑盖绿」） ---------- */
  function show(callback) {
    app.if_visible = true;
    app.phase = 'in';
    el.loading.style.display = '';

    app.player.goToAndPlay(0, true);
    killChanger();

    app.changer = gsap.timeline()
      .to(el.green, {
        x: 0,
        borderRadius: 0,
        duration: 1,
        ease: 'power4.out'
      })
      .to(el.black, {
        x: 0,
        borderRadius: 0,
        duration: 1,
        delay: 0.3,
        ease: 'power4.out',
        onComplete: function () {
          window.scrollTo(0, 0);
          if (callback) callback();
          checkLoading(); // 原站：show 的 onComplete 里才开始轮询，所以至少 300ms 后才可能退场
        }
      }, '<')
      .to(el.anim, {
        opacity: 1,
        duration: 0.5,
        ease: 'power4.out'
      }, '<');
  }

  /* ---------- 退场：透明度先走，黑色先滑出并变圆角，绿色延迟 0.3s 跟上 ---------- */
  function hidden() {
    app.player.pause();
    app.phase = 'out';
    killChanger();

    app.changer = gsap.timeline()
      .to(el.anim, {
        opacity: 0,
        duration: 0.5,
        ease: 'power4.out'
      })
      .to(el.black, {
        x: '100%',
        borderRadius: '3rem',
        duration: 1,
        ease: 'power4.out'
      }, '<0.2')
      .to(el.green, {
        x: '100%',
        borderRadius: '3rem',
        duration: 1,
        delay: 0.3,
        ease: 'power4.out',
        onComplete: function () {
          app.if_visible = false;
          app.phase = 'idle';
          el.loading.style.display = 'none';
        }
      }, '<');
  }

  /* ---------- 原站 enterFrame 逻辑，一字不改 ---------- */
  function onFrame() {
    // 回访者：页面一就绪就立刻退场，连动画都不看
    if (hasVisited() && app.if_loadover) return hidden();

    if (app.player.currentFrame >= FRAME_LOOP) {
      if (app.if_loadover) {
        if (app.player.currentFrame > FRAME_END) {
          hidden();
          setVisited(true);
        }
      } else {
        // 资源还没好：退回开头继续循环，形成「一直 LOADING」的观感
        app.player.goToAndPlay(0, true);
      }
    }
  }

  /* ---------- 演示辅助 ---------- */
  var routeIndex = 0;
  var routes = ['HOME', 'VIDEOS', 'PHOTOS', 'CONTACT'];

  function swapRoute() {
    routeIndex = (routeIndex + 1) % routes.length;
    var node = document.getElementById('page_route');
    if (node) node.textContent = 'ROUTE / ' + routes[routeIndex];
  }

  function resetBlocks() {
    gsap.set([el.green, el.black], { x: '100%', borderRadius: '3rem' });
    gsap.set(el.anim, { opacity: 1 });
  }

  function replayFirstVisit() {
    setVisited(false);
    resetBlocks();
    el.loading.style.display = '';
    app.if_loadover = true;
    show();
  }

  function replayRoute() {
    if (app.phase === 'in') return;
    // 原站 router.beforeEach 里先 if_loadover = false，再 show()
    app.if_loadover = false;
    show(swapRoute);
  }

  function jumpToEnd() {
    app.if_loadover = true;
    setVisited(true);
    if (app.player.currentFrame < FRAME_END) {
      app.player.goToAndStop(FRAME_END, true);
    }
    hidden();
  }

  /* ---------- 启动 ---------- */
  function init() {
    // ?fresh=1：忽略本地记录，模拟首次访问（截图/演示用）
    if (params.get('fresh') === '1') setVisited(false);

    // ?ui=0：隐藏演示面板，得到与线上一致的干净画面
    if (!showUI) {
      var panel = document.getElementById('demo_ui');
      if (panel) panel.style.display = 'none';
    }

    app.player = lottie.loadAnimation({
      container: el.icon,
      renderer: 'svg',
      loop: false,
      autoplay: true,
      animationData: window.JIEJOE_LOADING_DATA
    });

    app.player.addEventListener('enterFrame', onFrame);

    // 原站：mounted → check_loading()；这里页面已就绪，首访会完整播完 270 帧
    checkLoading();

    if (showUI) bindUI();
  }

  function bindUI() {
    var stateNode = document.getElementById('ui_state');
    var frameNode = document.getElementById('ui_frame');
    var storeNode = document.getElementById('ui_store');
    var ui = document.getElementById('demo_ui');

    if (!ui) return;

    ui.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'first') replayFirstVisit();
      if (act === 'route') replayRoute();
      if (act === 'jump') jumpToEnd();
      if (act === 'reset') {
        setVisited(false);
        swapRoute();
      }
    });

    (function tick() {
      stateNode.textContent = app.phase + (app.if_loadover ? ' / ready' : ' / loading');
      frameNode.textContent = Math.round(app.player ? app.player.currentFrame : 0) + ' / 270';
      storeNode.textContent = 'if_firstin: ' + (hasVisited() ? 'true' : '—');
      requestAnimationFrame(tick);
    })();
  }

  // 暴露给控制台调试
  window.JIEJOE = {
    app: app,
    show: show,
    hidden: hidden,
    player: function () { return app.player; }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
