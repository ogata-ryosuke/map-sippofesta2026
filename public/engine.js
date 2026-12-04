    // ===== エンジン（共通ロジック）。データは event.config.js の window.EVENT から =====
    const EVENT = window.EVENT || {};
    const CATEGORIES = EVENT.categories;
    const RAW_STORE_INFO = EVENT.stores;
    const FACILITIES = EVENT.facilities;
    const BOOTH_SPECS = EVENT.boothSpecs;
    const FAVORITES_KEY = EVENT.storageKey;
    const UI = EVENT.ui || {};
    const LEGEND = EVENT.legend || [];

    // 設定の最低限チェック（新イベントの設定漏れを早期に気づく。console.warnのみ＝致命的でない）
    (function validateEvent() {
      if (!window.EVENT) { console.warn('[event-map] window.EVENT が未定義です（event.config.js を読み込めていません）'); return; }
      const miss = ['categories', 'stores', 'facilities', 'boothSpecs', 'storageKey'].filter(k => !EVENT[k]);
      if (miss.length) console.warn('[event-map] event.config.js に不足キー:', miss.join(', '));
    })();

    // ブース総数は設定（stores / boothSpecs）の最大番号から導出（イベント非依存）
    const BOOTH_COUNT = Math.max(
      0,
      ...Object.keys(RAW_STORE_INFO || {}).map(Number),
      ...Object.keys(BOOTH_SPECS || {}).map(Number)
    );

    // 全ブース配列を生成（url は空文字なら Google検索へ誘導）
    const STORES = Array.from({ length: BOOTH_COUNT }, (_, idx) => {
      const num = idx + 1;
      const info = RAW_STORE_INFO[num] || { name: `ブース ${num}`, category: 'goods', note: '出店ブース' };
      return {
        id: String(num),
        num,
        name: info.name,
        category: info.category,
        note: info.note,
        vacant: !!info.vacant,
        url: info.url || ''   // 公式サイトで裏取りした直接リンク。無ければ空→Google検索へ
      };
    });

    // 出店中ブース数（空きを除く）
    const OCCUPIED_COUNT = STORES.filter(s => !s.vacant).length;

    // 施設・特設エリアも「店舗と同じ扱い」で一覧（検索・カテゴリ絞り込み・タップ）対象にする。
    // 一覧上のカテゴリは facility.cat（無ければ 'area'）。説明文（元の category/note）は note に集約。
    const FACILITY_ITEMS = Object.values(FACILITIES || {}).map(f => ({
      id: f.id,
      name: f.title,
      category: f.cat || 'area',
      note: [f.category, f.note].filter(Boolean).join(' / '),
      isFacility: true,
      vacant: false,
      url: ''
    }));

    // 一覧の全要素（店舗＋施設）。表示総数は空きブースを除く。
    const LISTABLE = STORES.concat(FACILITY_ITEMS);
    const LIST_TOTAL = OCCUPIED_COUNT + FACILITY_ITEMS.length;

    // マップ上でクリック可能な特設エリア・施設情報
    


    

    

    /**
     * =========================================================================
     * 3. アプリ状態・DOM要素管理
     * =========================================================================
     */
    
    let favorites = new Set();
    try {
      const raw = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
      if (Array.isArray(raw)) favorites = new Set(raw.map(String));
    } catch (e) {}

    const state = {
      selectedBoothId: null,
      selectedFacilityId: null,
      searchQuery: '',
      activeCategory: 'all',
      scale: 1,
      tx: 0,
      ty: 0
    };

    const svgEl = document.getElementById('venueSvg');
    const viewportEl = document.getElementById('mapViewport');
    const boothsLayer = document.getElementById('boothsLayer');
    const foodTrucksLayer = document.getElementById('foodTrucksLayer');
    const highlightLayer = document.getElementById('highlightLayer');
    const storeListEl = document.getElementById('storeList');
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const resultCountEl = document.getElementById('resultCount');
    const floatingCard = document.getElementById('floatingCard');
    const fcBooth = document.getElementById('fcBooth');
    const fcCategory = document.getElementById('fcCategory');
    const fcName = document.getElementById('fcName');
    const fcNote = document.getElementById('fcNote');
    const fcActions = document.getElementById('fcActions');
    const fcLink = document.getElementById('fcLink');
    const fcFavBtn = document.getElementById('fcFavBtn');
    const fcClose = document.getElementById('fcClose');

    function getStoreUrl(store) {
      if (store.url && store.url.trim() !== '') return store.url;
      const prefix = UI.searchPrefix ? `${UI.searchPrefix} ` : '';
      return `https://www.google.com/search?q=${encodeURIComponent(`${prefix}${store.name}`)}`;
    }

    // GA4 イベント送信（gtag 未読込／ブロック時も安全に無視）
    function track(name, params) {
      try { if (typeof gtag === 'function') gtag('event', name, params || {}); } catch (e) {}
    }

    function saveFavorites() {
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
      } catch (e) {}
    }

    /**
     * =========================================================================
     * 4. キッチンカー列・SVGブース描画
     * =========================================================================
     */
    // キッチンカー列。配置は event.config.js の foodTrucks から（無ければ描画しない）
    function renderFoodTrucks() {
      const NS = 'http://www.w3.org/2000/svg';
      foodTrucksLayer.innerHTML = '';
      const ft = EVENT.foodTrucks;
      if (!ft || !ft.count) return;
      const { count, startX, startY, stepX = 0, stepY = 0, angle = 0 } = ft;
      for (let i = 0; i < count; i++) {
        const x = startX + i * stepX;
        const y = startY + i * stepY;
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('transform', `translate(${x}, ${y}) rotate(${angle})`);

        const body = document.createElementNS(NS, 'rect');
        body.setAttribute('x', '0');
        body.setAttribute('y', '0');
        body.setAttribute('width', '12');
        body.setAttribute('height', '7');
        body.setAttribute('rx', '1');
        body.setAttribute('fill', '#6B7280');

        const cab = document.createElementNS(NS, 'rect');
        cab.setAttribute('x', '12');
        cab.setAttribute('y', '1.5');
        cab.setAttribute('width', '4.5');
        cab.setAttribute('height', '5.5');
        cab.setAttribute('rx', '1');
        cab.setAttribute('fill', '#4B5563');

        const w1 = document.createElementNS(NS, 'circle');
        w1.setAttribute('cx', '3.5');
        w1.setAttribute('cy', '7.8');
        w1.setAttribute('r', '1.6');
        w1.setAttribute('fill', '#1F2937');

        const w2 = document.createElementNS(NS, 'circle');
        w2.setAttribute('cx', '13.5');
        w2.setAttribute('cy', '7.8');
        w2.setAttribute('r', '1.6');
        w2.setAttribute('fill', '#1F2937');

        g.appendChild(body);
        g.appendChild(cab);
        g.appendChild(w1);
        g.appendChild(w2);
        foodTrucksLayer.appendChild(g);
      }
    }

    // ブース描画のモード切替：
    //  - boothSpecs がある（従来・しっぽフェスタ）→ 座標から矩形を生成（renderBoothsFromSpecs）
    //  - boothSpecs が空 → AI生成SVGに直接ある .booth-node[data-booth-id] に interaction を付与（wireBoothsFromSvg）
    function renderBooths() {
      if (Object.keys(BOOTH_SPECS || {}).length) renderBoothsFromSpecs();
      else wireBoothsFromSvg();
    }

    // data-booth 方式（将来イベント）：SVGに直接描かれたブースへ状態クラス＋クリックを付与
    function wireBoothsFromSvg() {
      document.querySelectorAll('.booth-node[data-booth-id]').forEach(g => {
        const id = g.getAttribute('data-booth-id');
        const store = STORES.find(s => s.id === id);
        g.classList.toggle('is-vacant', !!(store && store.vacant));
        g.classList.toggle('is-favorite', favorites.has(id));
        g.classList.toggle('is-selected', state.selectedBoothId === id);
        if (!g.dataset.wired) {
          g.dataset.wired = '1';
          g.addEventListener('click', (e) => {
            e.stopPropagation();
            selectBooth(id, { scrollList: true, focusMap: true, source: 'map' });
          });
        }
      });
    }

    // ブース中心座標（boothSpecs 優先、無ければSVGの getBBox）
    function boothGeom(id) {
      const s = BOOTH_SPECS[String(id)];
      if (s) return { cx: s.x + s.w / 2, cy: s.y + s.h / 2 };
      const el = document.querySelector('.booth-node[data-booth-id="' + id + '"]');
      if (el && el.getBBox) { try { const b = el.getBBox(); return { cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; } catch (e) {} }
      return null;
    }

    function renderBoothsFromSpecs() {
      const NS = 'http://www.w3.org/2000/svg';
      boothsLayer.innerHTML = '';

      STORES.forEach(store => {
        const spec = BOOTH_SPECS[store.id];
        if (!spec) return;

        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'booth-node');
        g.setAttribute('data-booth-id', store.id);
        if (store.vacant) g.classList.add('is-vacant');
        if (favorites.has(store.id)) g.classList.add('is-favorite');
        if (state.selectedBoothId === store.id) g.classList.add('is-selected');

        const cx = spec.x + spec.w / 2;
        const cy = spec.y + spec.h / 2;
        if (spec.angle) {
          g.setAttribute('transform', `rotate(${spec.angle} ${cx} ${cy})`);
        }

        const rect = document.createElementNS(NS, 'rect');
        rect.setAttribute('class', 'booth-shape');
        rect.setAttribute('x', spec.x);
        rect.setAttribute('y', spec.y);
        rect.setAttribute('width', spec.w);
        rect.setAttribute('height', spec.h);
        rect.setAttribute('rx', '2');
        rect.setAttribute('fill', spec.fill);
        rect.setAttribute('stroke', spec.stroke);
        rect.setAttribute('stroke-width', '1.1');

        const text = document.createElementNS(NS, 'text');
        text.setAttribute('class', 'booth-text');
        text.setAttribute('x', cx);
        text.setAttribute('y', cy + 3.2);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('font-size', store.num >= 100 ? '7.6' : '8.6');
        text.setAttribute('font-weight', '800');
        text.setAttribute('fill', '#1F2937');
        text.textContent = store.id;

        g.appendChild(rect);
        g.appendChild(text);

        g.addEventListener('click', (e) => {
          e.stopPropagation();
          selectBooth(store.id, { scrollList: true, focusMap: true, source: 'map' });
        });

        boothsLayer.appendChild(g);
      });
    }

    // 特設エリア・施設のクリックイベント登録
    document.querySelectorAll('.facility-node').forEach(node => {
      node.addEventListener('click', (e) => {
        e.stopPropagation();
        const facId = node.dataset.facility;
        if (FACILITIES[facId]) {
          selectFacility(facId, { focusMap: true });
        }
      });
    });

    /**
     * =========================================================================
     * 5. ハイライト描画（パルスリング＆吹き出しピン）
     * =========================================================================
     */
    function clearHighlights() {
      highlightLayer.innerHTML = '';
      document.querySelectorAll('.booth-node').forEach(el => el.classList.remove('is-selected'));
      document.querySelectorAll('.facility-node').forEach(el => el.classList.remove('is-selected'));
      document.querySelectorAll('.store-row').forEach(el => {
        el.classList.remove('ring-2', 'ring-orange-500', 'bg-orange-50');
        el.classList.add('bg-white');
      });
    }

    function drawHighlightAt(cx, cy, titleText, radius = 18) {
      const NS = 'http://www.w3.org/2000/svg';
      highlightLayer.innerHTML = '';

      // 拡大パルスリング
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('cx', cx);
      ring.setAttribute('cy', cy);
      ring.setAttribute('r', radius);
      ring.setAttribute('fill', 'rgba(255, 87, 0, 0.22)');
      ring.setAttribute('stroke', '#FF5700');
      ring.setAttribute('stroke-width', '3');
      ring.setAttribute('class', 'pulse-ring');
      highlightLayer.appendChild(ring);

      // 中心マーカー点
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', cx);
      dot.setAttribute('cy', cy);
      dot.setAttribute('r', '5');
      dot.setAttribute('fill', '#FF5700');
      dot.setAttribute('stroke', '#FFFFFF');
      dot.setAttribute('stroke-width', '1.8');
      highlightLayer.appendChild(dot);

      // バウンドする吹き出しピン
      const pinG = document.createElementNS(NS, 'g');
      pinG.setAttribute('class', 'pin-bob');
      pinG.setAttribute('filter', 'url(#pinShadow)');

      const label = titleText.length > 18 ? titleText.slice(0, 17) + '…' : titleText;
      const boxW = Math.min(210, Math.max(76, label.length * 8.2 + 20));
      const boxH = 22;
      const pinBaseY = cy - 12;
      const boxX = Math.max(42, Math.min(784 - boxW, cx - boxW / 2));
      const boxY = Math.max(102, pinBaseY - boxH - 6);

      const tri = document.createElementNS(NS, 'polygon');
      tri.setAttribute('points', `${cx - 6},${boxY + boxH} ${cx + 6},${boxY + boxH} ${cx},${boxY + boxH + 7}`);
      tri.setAttribute('fill', '#FF5700');

      const box = document.createElementNS(NS, 'rect');
      box.setAttribute('x', boxX);
      box.setAttribute('y', boxY);
      box.setAttribute('width', boxW);
      box.setAttribute('height', boxH);
      box.setAttribute('rx', '11');
      box.setAttribute('fill', '#FF5700');
      box.setAttribute('stroke', '#FFFFFF');
      box.setAttribute('stroke-width', '1.4');

      const txt = document.createElementNS(NS, 'text');
      txt.setAttribute('x', boxX + boxW / 2);
      txt.setAttribute('y', boxY + 14.5);
      txt.setAttribute('text-anchor', 'middle');
      txt.setAttribute('font-size', '9.5');
      txt.setAttribute('font-weight', '800');
      txt.setAttribute('fill', '#FFFFFF');
      txt.textContent = label;

      pinG.appendChild(tri);
      pinG.appendChild(box);
      pinG.appendChild(txt);
      highlightLayer.appendChild(pinG);
    }

    /**
     * =========================================================================
     * 6. ズーム＆パン制御（viewBox 820x980 基準）
     * =========================================================================
     */
    function applyViewportTransform(animate = false) {
      viewportEl.style.transition = animate ? 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      viewportEl.setAttribute('transform', `translate(${state.tx}, ${state.ty}) scale(${state.scale})`);
    }

    function clampViewport() {
      const minScale = 0.85;
      const maxScale = 4.2;
      state.scale = Math.min(maxScale, Math.max(minScale, state.scale));
      const maxTx = 500 * state.scale;
      const minTx = 820 - 1320 * state.scale;
      const maxTy = 550 * state.scale;
      const minTy = 980 - 1530 * state.scale;
      state.tx = Math.min(maxTx, Math.max(minTx, state.tx));
      state.ty = Math.min(maxTy, Math.max(minTy, state.ty));
    }

    function focusMapOn(cx, cy, targetScale = 2.1, animate = true) {
      state.scale = Math.min(4.2, Math.max(1.0, targetScale));
      state.tx = 410 - cx * state.scale;
      state.ty = 490 - cy * state.scale;
      clampViewport();
      applyViewportTransform(animate);
    }

    function resetFullMap(animate = true) {
      state.scale = 1;
      state.tx = 0;
      state.ty = 0;
      applyViewportTransform(animate);
    }

    document.getElementById('resetViewBtn').addEventListener('click', () => {
      resetFullMap(true);
    });

    document.getElementById('zoomInBtn').addEventListener('click', () => {
      const cx = (410 - state.tx) / state.scale;
      const cy = (490 - state.ty) / state.scale;
      focusMapOn(cx, cy, state.scale * 1.35, true);
    });

    document.getElementById('zoomOutBtn').addEventListener('click', () => {
      const cx = (410 - state.tx) / state.scale;
      const cy = (490 - state.ty) / state.scale;
      state.scale = Math.max(0.85, state.scale / 1.35);
      state.tx = 410 - cx * state.scale;
      state.ty = 490 - cy * state.scale;
      clampViewport();
      applyViewportTransform(true);
    });

    // ドラッグ＆スワイプパン / ピンチズーム操作
    const activePointers = new Map(); // pointerId -> { x, y }（client座標）
    let dragging = false;
    let dragOrigin = { x: 0, y: 0, tx: 0, ty: 0 };
    let pinch = null; // { startDist, startScale, anchorCx, anchorCy }

    // client座標 → viewBox(820x980)座標（preserveAspectRatio="xMidYMid meet" のレターボックス余白を考慮）
    function clientToSvgUnit(clientX, clientY) {
      const rect = svgEl.getBoundingClientRect();
      const contentScale = Math.min(rect.width / 820, rect.height / 980);
      const offsetX = (rect.width - 820 * contentScale) / 2;
      const offsetY = (rect.height - 980 * contentScale) / 2;
      return {
        x: (clientX - rect.left - offsetX) / contentScale,
        y: (clientY - rect.top - offsetY) / contentScale,
      };
    }

    const pointersArray = () => [...activePointers.values()];

    function beginDragFromPoint(clientX, clientY) {
      const pt = clientToSvgUnit(clientX, clientY);
      dragging = true;
      dragOrigin = { x: pt.x, y: pt.y, tx: state.tx, ty: state.ty };
    }

    // 2本指になったらピンチ開始：中心の指す地図座標をアンカーとして固定
    function startPinch() {
      const [p1, p2] = pointersArray();
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
      const mid = clientToSvgUnit((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      pinch = {
        startDist: dist,
        startScale: state.scale,
        anchorCx: (mid.x - state.tx) / state.scale,
        anchorCy: (mid.y - state.ty) / state.scale,
      };
      dragging = false;
    }

    svgEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.booth-node') || e.target.closest('.facility-node')) return;
      svgEl.setPointerCapture(e.pointerId);
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size >= 2) {
        startPinch();
      } else {
        beginDragFromPoint(e.clientX, e.clientY);
      }
    });

    svgEl.addEventListener('pointermove', (e) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // ピンチズーム（2本指）：指間距離で拡大率、中心のアンカー地図座標を指の中点に固定
      if (pinch && activePointers.size >= 2) {
        const [p1, p2] = pointersArray();
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
        const mid = clientToSvgUnit((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
        state.scale = pinch.startScale * (dist / pinch.startDist);
        state.scale = Math.min(4.2, Math.max(0.85, state.scale));
        state.tx = mid.x - pinch.anchorCx * state.scale;
        state.ty = mid.y - pinch.anchorCy * state.scale;
        clampViewport();
        applyViewportTransform(false);
        return;
      }

      if (dragging) {
        const pt = clientToSvgUnit(e.clientX, e.clientY);
        state.tx = dragOrigin.tx + (pt.x - dragOrigin.x);
        state.ty = dragOrigin.ty + (pt.y - dragOrigin.y);
        clampViewport();
        applyViewportTransform(false);
      }
    });

    function endPointer(e) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinch = null;
      if (activePointers.size === 1) {
        // 残り1本で通常ドラッグへ復帰（位置ジャンプ防止に原点を取り直す）
        const [p] = pointersArray();
        beginDragFromPoint(p.x, p.y);
      } else if (activePointers.size === 0) {
        dragging = false;
      }
    }

    svgEl.addEventListener('pointerup', endPointer);
    svgEl.addEventListener('pointercancel', endPointer);

    svgEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 0.85;
      const cx = (410 - state.tx) / state.scale;
      const cy = (490 - state.ty) / state.scale;
      focusMapOn(cx, cy, state.scale * factor, false);
    }, { passive: false });

    /**
     * =========================================================================
     * 7. ブース選択・施設選択・リスト連動
     * =========================================================================
     */
    function selectBooth(id, { scrollList = false, focusMap = true, source = 'unknown' } = {}) {
      state.selectedBoothId = id;
      state.selectedFacilityId = null;
      clearHighlights();

      if (!id) {
        floatingCard.classList.add('hidden');
        return;
      }

      const store = STORES.find(s => s.id === String(id));
      const geom = boothGeom(id);
      if (!store || !geom) return;

      track('select_booth', { booth_id: store.id, booth_name: store.name, category: store.category, source });

      const boothEl = document.querySelector('.booth-node[data-booth-id="' + store.id + '"]');
      if (boothEl) boothEl.classList.add('is-selected');

      const cx = geom.cx;
      const cy = geom.cy;
      drawHighlightAt(cx, cy, `${store.id}: ${store.name}`, 16);

      if (focusMap) {
        focusMapOn(cx, cy, Math.max(state.scale, 2.2), true);
      }

      // フローティングカード更新
      const cat = CATEGORIES[store.category] || CATEGORIES.goods;
      fcBooth.textContent = `ブース ${store.id}`;
      fcCategory.textContent = cat.label;
      fcCategory.className = `inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${cat.badge}`;
      fcName.textContent = store.name;
      fcNote.textContent = store.note;
      fcActions.classList.remove('hidden');
      fcLink.href = getStoreUrl(store);
      fcLink.textContent = store.url ? '公式HPを開く ↗' : 'HP / 公式サイト検索 ↗';
      fcFavBtn.textContent = favorites.has(store.id) ? '★ 保存済' : '☆ お気に入り';
      floatingCard.classList.remove('hidden');

      // リスト側ハイライト＆スクロール
      const row = storeListEl.querySelector(`[data-row-id="${store.id}"]`);
      if (row) {
        row.classList.remove('bg-white');
        row.classList.add('ring-2', 'ring-orange-500', 'bg-orange-50');
        if (scrollList) {
          row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    }

    function selectFacility(facId, { focusMap = true } = {}) {
      const fac = FACILITIES[facId];
      if (!fac) return;

      state.selectedBoothId = null;
      state.selectedFacilityId = facId;
      clearHighlights();

      const facEl = document.querySelector(`.facility-node[data-facility="${facId}"]`);
      if (facEl) facEl.classList.add('is-selected');

      track('select_facility', { facility_id: facId, facility_name: fac.title });

      drawHighlightAt(fac.cx, fac.cy, fac.title, 24);

      if (focusMap) {
        focusMapOn(fac.cx, fac.cy, Math.max(state.scale, 1.85), true);
      }

      fcBooth.textContent = '会場エリア';
      fcCategory.textContent = fac.category;
      fcCategory.className = 'inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800';
      fcName.textContent = fac.title;
      fcNote.textContent = fac.note;
      fcActions.classList.add('hidden');
      floatingCard.classList.remove('hidden');
    }

    fcClose.addEventListener('click', () => {
      state.selectedBoothId = null;
      state.selectedFacilityId = null;
      clearHighlights();
      floatingCard.classList.add('hidden');
    });

    fcFavBtn.addEventListener('click', () => {
      if (!state.selectedBoothId) return;
      toggleFavorite(state.selectedBoothId);
    });

    // フローティングカードのHP/検索リンク（外部遷移）
    fcLink.addEventListener('click', () => {
      const s = STORES.find(x => x.id === state.selectedBoothId);
      if (s) track('click_shop_link', { booth_id: s.id, booth_name: s.name, source: 'card' });
    });

    // 共有ボタン（Instagram投稿へ誘導）
    document.getElementById('shareLink').addEventListener('click', () => {
      track('share_click', { method: 'instagram_post' });
    });

    function toggleFavorite(id) {
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      saveFavorites();

      const favStore = STORES.find(s => s.id === String(id));
      track('toggle_favorite', {
        action: favorites.has(id) ? 'add' : 'remove',
        booth_id: String(id),
        booth_name: favStore ? favStore.name : ''
      });

      const boothEl = boothsLayer.querySelector(`[data-booth-id="${id}"]`);
      if (boothEl) boothEl.classList.toggle('is-favorite', favorites.has(id));

      if (state.selectedBoothId === id) {
        fcFavBtn.textContent = favorites.has(id) ? '★ 保存済' : '☆ お気に入り';
      }
      renderStoreList();
    }

    /**
     * =========================================================================
     * 8. 全店舗リスト描画（検索・カテゴリ絞り込み）
     * =========================================================================
     */
    function renderStoreList() {
      const q = state.searchQuery.trim().toLowerCase();
      const filtered = LISTABLE.filter(item => {
        if (item.vacant) return false; // 空きブースはリストに出さない
        if (state.activeCategory === 'favorite') {
          if (item.isFacility || !favorites.has(item.id)) return false; // 施設はお気に入り対象外
        } else if (state.activeCategory !== 'all') {
          if (item.category !== state.activeCategory) return false;
        }
        if (!q) return true;
        return (
          item.id.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          (item.note || '').toLowerCase().includes(q)
        );
      });

      resultCountEl.textContent = `${filtered.length} 件 / 全 ${LIST_TOTAL} 件`;

      if (filtered.length === 0) {
        storeListEl.innerHTML = `
          <div class="text-center py-8 text-stone-400 text-xs">
            <p class="text-xl mb-1">🐾</p>
            <p>一致するブースが見つかりませんでした</p>
          </div>
        `;
        return;
      }

      const frag = document.createDocumentFragment();
      filtered.forEach(item => {
        const cat = CATEGORIES[item.category] || CATEGORIES.goods;
        const isSel = item.isFacility ? (state.selectedFacilityId === item.id) : (state.selectedBoothId === item.id);

        const row = document.createElement('div');
        row.setAttribute('data-row-id', item.id);
        row.className = `store-row flex items-center justify-between gap-2 p-2 rounded-xl border border-stone-200 cursor-pointer transition hover:border-orange-400 ${
          isSel ? 'ring-2 ring-orange-500 bg-orange-50' : 'bg-white'
        }`;

        if (item.isFacility) {
          // 施設・エリア行：番号の代わりに絵文字、HP/お気に入りは無し、タップで selectFacility
          const emoji = (String(cat.label).match(/^\S+/) || ['📍'])[0];
          row.innerHTML = `
            <div class="flex items-center gap-2 min-w-0 flex-1">
              <span class="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-base border bg-emerald-50 border-emerald-200">${emoji}</span>
              <div class="min-w-0">
                <div class="text-xs sm:text-sm font-bold text-stone-800 truncate">${item.name}</div>
                <div class="flex items-center gap-1.5 mt-0.5">
                  <span class="shrink-0 whitespace-nowrap px-1.5 py-0.2 rounded text-[10px] font-bold ${cat.badge}">${cat.label}</span>
                  <span class="text-[10px] text-stone-400 truncate">${item.note}</span>
                </div>
              </div>
            </div>
            <span class="shrink-0 text-[11px] font-bold text-emerald-700">エリアを見る ↗</span>
          `;
          row.addEventListener('click', () => {
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            expandMapView();
            selectFacility(item.id, { focusMap: true });
          });
        } else {
          const spec = BOOTH_SPECS[item.id] || { fill: '#F3F4F6', stroke: '#9CA3AF' };
          const isFav = favorites.has(item.id);
          row.innerHTML = `
            <div class="flex items-center gap-2 min-w-0 flex-1">
              <span class="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-xs font-extrabold border"
                    style="background:${spec.fill}; border-color:${spec.stroke}; color:#1F2937;">
                ${item.id}
              </span>
              <div class="min-w-0">
                <div class="text-xs sm:text-sm font-bold text-stone-800 truncate">${item.name}</div>
                <div class="flex items-center gap-1.5 mt-0.5">
                  <span class="shrink-0 whitespace-nowrap px-1.5 py-0.2 rounded text-[10px] font-bold ${cat.badge}">${cat.label}</span>
                  <span class="text-[10px] text-stone-400 truncate">${item.note}</span>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <a href="${getStoreUrl(item)}" target="_blank" rel="noopener noreferrer"
                 class="hp-btn px-2 py-1 rounded-lg bg-stone-100 hover:bg-orange-100 text-stone-700 hover:text-orange-700 text-[11px] font-bold transition">
                ${item.url ? 'HP ↗' : 'HP検索 ↗'}
              </a>
              <button class="fav-btn w-7 h-7 rounded-lg flex items-center justify-center text-sm transition ${
                isFav ? 'bg-amber-100 text-amber-500' : 'bg-stone-50 text-stone-300 hover:text-amber-400'
              }" aria-label="お気に入り切替">
                ${isFav ? '★' : '☆'}
              </button>
            </div>
          `;
          row.addEventListener('click', (e) => {
            if (e.target.closest('.hp-btn')) {
              track('click_shop_link', { booth_id: item.id, booth_name: item.name, source: 'list' });
              return;
            }
            if (e.target.closest('.fav-btn')) {
              e.stopPropagation();
              toggleFavorite(item.id);
              return;
            }
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            expandMapView();
            selectBooth(item.id, { scrollList: false, focusMap: true, source: 'list' });
          });
        }

        frag.appendChild(row);
      });

      storeListEl.innerHTML = '';
      storeListEl.appendChild(frag);
    }

    let searchTrackTimer = null;
    searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
      renderStoreList();
      // 入力が落ち着いてから1回だけ送信（キーストローク毎に送らない）
      clearTimeout(searchTrackTimer);
      const term = state.searchQuery.trim();
      if (term.length >= 1) {
        searchTrackTimer = setTimeout(() => track('search', { search_term: term }), 900);
      }
    });

    // Enter / キーボードの「検索」キーでフォーカスを外してキーボードを閉じる
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        searchInput.blur();
      }
    });
    // type="search" の決定キー（search イベント）でも閉じる
    searchInput.addEventListener('search', () => searchInput.blur());

    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      state.searchQuery = '';
      clearSearchBtn.classList.add('hidden');
      renderStoreList();
    });

    document.querySelectorAll('.cat-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        state.activeCategory = chip.dataset.cat;
        track('select_category', { category: chip.dataset.cat });
        document.querySelectorAll('.cat-chip').forEach(c => c.classList.toggle('is-active', c === chip));
        renderStoreList();
      });
    });

    // スマホ：リストを下スクロールするとマップを畳み、先頭付近に戻すと元に戻す（スクロール領域を広く）
    let expandMapView = () => {}; // 折りたたみ機能から実体を代入（店舗タップでマップを元サイズへ）
    (function setupCollapseOnScroll() {
      const shell = document.querySelector('.app-shell');
      const mqMobile = window.matchMedia('(max-width: 959px)');
      const COLLAPSE_AT = 48; // これ以上スクロールしたら畳む
      const EXPAND_AT = 12;   // これ以下まで戻したら戻す（ヒステリシスでちらつき防止）
      let collapsed = false;
      let ticking = false;
      let suppressUntil = 0;  // この時刻までは自動折りたたみを抑制

      function setCollapsed(v) {
        collapsed = v;
        shell.classList.toggle('map-collapsed', v);
      }

      function update() {
        ticking = false;
        if (performance.now() < suppressUntil) return;
        const top = storeListEl.scrollTop;
        if (!collapsed && top > COLLAPSE_AT) setCollapsed(true);
        else if (collapsed && top < EXPAND_AT) setCollapsed(false);
      }

      storeListEl.addEventListener('scroll', () => {
        if (!mqMobile.matches) return;
        if (!ticking) { ticking = true; requestAnimationFrame(update); }
      }, { passive: true });

      // デスクトップ（左右分割）に切り替わったら折りたたみを解除
      mqMobile.addEventListener('change', (e) => {
        if (!e.matches) setCollapsed(false);
      });

      // 外部公開：店舗タップ時などにマップを元サイズへ戻す（直後の自動折りたたみを少し抑制）
      expandMapView = function () {
        setCollapsed(false);
        suppressUntil = performance.now() + 450;
      };
    })();

    // ソフトキーボード表示時に表示領域（VisualViewport）へ高さを追従させ、入力欄をせり上げる
    (function setupKeyboardViewport() {
      const root = document.documentElement;
      function apply() {
        const vv = window.visualViewport;
        const h = vv ? vv.height : window.innerHeight;
        root.style.setProperty('--app-h', h + 'px');
      }
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', apply);
        window.visualViewport.addEventListener('scroll', apply);
      }
      window.addEventListener('resize', apply);
      window.addEventListener('orientationchange', apply);
      apply();
    })();

    // 凡例シンボル（heart/drop は既存マップと同じ図形を正規化して流用。dot は汎用）
    function legendSymbol(type, color, cx, cy) {
      const NS = 'http://www.w3.org/2000/svg';
      if (type === 'heart') {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M 96 86 C 96 82, 90 80, 88 84 C 86 80, 80 82, 80 86 C 80 91, 88 96, 88 96 C 88 96, 96 91, 96 86 Z');
        p.setAttribute('fill', color);
        p.setAttribute('transform', `translate(${cx - 88}, ${cy - 88})`);
        return p;
      }
      if (type === 'drop') {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M 224 794 C 224 794, 220.5 799, 220.5 801.5 C 220.5 803.5, 222 805, 224 805 C 226 805, 227.5 803.5, 227.5 801.5 C 227.5 799, 224 794, 224 794 Z');
        p.setAttribute('fill', color);
        p.setAttribute('transform', `translate(${cx - 7}, ${cy - 11}) scale(2) translate(-220.5, -794)`);
        return p;
      }
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', '7'); c.setAttribute('fill', color);
      return c;
    }

    // 凡例を EVENT.legend から描画（#legendBadge の中身を生成）
    function renderLegend() {
      const el = document.getElementById('legendBadge');
      if (!el) return;
      el.innerHTML = '';
      if (!LEGEND.length) return;
      const NS = 'http://www.w3.org/2000/svg';
      // 上下対称パディングで白枠に対して中央寄せ
      const rowH = 22, padY = 8, textX = 36;
      const maxLen = Math.max(1, ...LEGEND.map(it => (it.label || '').length));
      const boxW = Math.round(textX + maxLen * 13.2 + 12); // 右パディング12相当
      const boxH = 2 * padY + LEGEND.length * rowH;
      const rect = document.createElementNS(NS, 'rect');
      Object.entries({ x: 0, y: 0, width: boxW, height: boxH, rx: 10, fill: '#FFFFFF', 'fill-opacity': '0.93', stroke: '#D6D0C4', 'stroke-width': '1.6' })
        .forEach(([k, v]) => rect.setAttribute(k, v));
      el.appendChild(rect);
      LEGEND.forEach((item, i) => {
        const cy = padY + rowH / 2 + i * rowH; // 行中心を等間隔・上下対称に
        el.appendChild(legendSymbol(item.symbol, item.color, 20, cy));
        const t = document.createElementNS(NS, 'text');
        t.setAttribute('x', textX); t.setAttribute('y', cy + 4.6); // テキストをシンボル中心に合わせる
        t.setAttribute('font-size', '13.5'); t.setAttribute('font-weight', '700');
        t.setAttribute('fill', item.labelColor || '#57534e');
        t.textContent = item.label;
        el.appendChild(t);
      });
    }

    // 固有UI文言を適用（event.config.js の ui から）
    if (UI.mapTitle) { const mt = document.getElementById('mapTitle'); if (mt) mt.textContent = UI.mapTitle; }
    if (UI.searchPlaceholder) searchInput.setAttribute('placeholder', UI.searchPlaceholder);

    // 初期化実行
    renderFoodTrucks();
    renderBooths();
    renderStoreList();
    renderLegend();
  