// ===== イベント固有データ（このファイルだけ差し替える） =====
// スキーマ: window.EVENT = { storageKey, categories, stores, facilities, boothSpecs }
(function () {
  const CATEGORIES = {
      food:    { label: 'フード・おやつ',   badge: 'bg-orange-100 text-orange-800' },
      goods:   { label: 'ウェアー・グッズ', badge: 'bg-rose-100 text-rose-800' },
      care:    { label: 'ケア・マッサージ', badge: 'bg-sky-100 text-sky-800' },
      service: { label: '体験・その他',     badge: 'bg-purple-100 text-purple-800' },
      area:    { label: '🎪 会場エリア',    badge: 'bg-emerald-100 text-emerald-800' }  // 施設・特設エリア（店舗ではないが一覧対象）
    };

  const RAW_STORE_INFO = {
      1: { name: '空きブース', category: 'vacant', note: '（出店なし）', vacant: true },
      2: { name: '空きブース', category: 'vacant', note: '（出店なし）', vacant: true },
      3: { name: 'EZOG', category: 'goods', note: '最下部並び（3番）' },
      4: { name: 'ThreeB', category: 'goods', note: '最下部並び（4番）' },
      5: { name: '(株)ベリー', category: 'goods', note: 'ペットカート・グッズ' },
      6: { name: 'AIRBUGGY', category: 'goods', note: 'ペットカート・グッズ' },
      7: { name: "RAWFOOD PRO'S Diara", category: 'food', note: 'ローフード・フード関連' },
      8: { name: '空きブース', category: 'vacant', note: '（出店なし）', vacant: true },
      9: { name: '空きブース', category: 'vacant', note: '（出店なし）', vacant: true },
      10: { name: 'ドッグビストロピーチ', category: 'food', note: '左下縦列（10番）' },
      11: { name: 'ペットシエスタ国立', category: 'care', note: '左下縦列（11番）' },
      12: { name: 'ペット家ヨシナガ', category: 'goods', note: '左下縦列の最上段（12番）' },
      13: { name: 'FUJIDOG', category: 'goods', note: '中央右寄り縦列・下段' },
      14: { name: 'マーケティングパートナー株式会社', category: 'food', note: '中央右寄り縦列' },
      15: { name: 'GEWALK', category: 'goods', note: '中央右寄り縦列' },
      16: { name: 'ドッグフード工房', category: 'food', note: '中央右寄り縦列' },
      17: { name: 'RiMarvie', category: 'goods', note: '中央右寄り縦列' },
      18: { name: 'ペットジョーカー', category: 'goods', note: '中央右寄り縦列' },
      19: { name: 'Nanala＊', category: 'goods', note: '中央右寄り縦列' },
      20: { name: 'UNATO', category: 'goods', note: '中央右寄り縦列' },
      21: { name: 'Dr.WANDEL', category: 'care', note: 'デンタル・ケア関連' },
      22: { name: '首輪とおやつの専門店 Diange', category: 'goods', note: '首輪・おやつ' },
      23: { name: 'LAKI', category: 'goods', note: '中央右寄り縦列' },
      24: { name: 'リュックの Daisuki', category: 'goods', note: 'バッグ・リュック関連' },
      25: { name: '七色のサカナ', category: 'food', note: 'おさかな・フード' },
      26: { name: 'オメカシペット', category: 'goods', note: 'ウェアー・アクセサリー' },
      27: { name: 'Buzz Factory', category: 'goods', note: '中央右寄り縦列' },
      28: { name: 'きゃなヤギチー', category: 'food', note: '中央右寄り縦列・最上段' },
      29: { name: 'NAAF PREMIUM FOOD', category: 'food', note: 'プレミアムフード' },
      30: { name: 'Happier/ONE CAFE', category: 'food', note: 'カフェ・フード' },
      31: { name: '金虎～鰹犬とおさかな～', category: 'food', note: 'おさかな・フード' },
      32: { name: 'テラケアブラシのブランシュ', category: 'care', note: 'ブラシ・ケア用品' },
      33: { name: '鹿肉工房', category: 'food', note: '鹿肉・おやつ' },
      34: { name: 'WAN LIFE', category: 'goods', note: 'ライフスタイル・グッズ' },
      35: { name: 'wads pet', category: 'goods', note: '中央右寄り縦列（35番）' },
      36: { name: 'RY Petit', category: 'goods', note: '中央右寄り縦列（36番）' },
      37: { name: '田舎の逸品本舗', category: 'food', note: 'フード・おやつ' },
      38: { name: 'ピッコロカーネ by relyon', category: 'goods', note: 'ペットカート' },
      39: { name: 'ables', category: 'goods', note: '中央右寄り縦列（39番）' },
      40: { name: 'DEVAN', category: 'goods', note: '中央右寄り縦列（40番）' },
      41: { name: 'モアリッチ株式会社', category: 'care', note: 'ケア・サプリ関連' },
      42: { name: 'ベニソンドック・ainowa', category: 'food', note: 'ベニソン・フード' },
      43: { name: 'わんにゃんぬ～る', category: 'care', note: '中央右寄り縦列・最上段' },
      44: { name: 'SUN BULL', category: 'goods', note: '右側斜め列・上端' },
      45: { name: 'Doggy Box', category: 'goods', note: '右側斜め列（45番）' },
      46: { name: '仙台牛タン amimaru', category: 'food', note: '牛タン・おやつ' },
      47: { name: 'Hanamaru', category: 'goods', note: '右側斜め列（47番）' },
      48: { name: 'BIBICHE', category: 'goods', note: '右側斜め列（48番）' },
      49: { name: 'braaa', category: 'goods', note: '右側斜め列（49番）' },
      50: { name: 'ミネターズドッグフード', category: 'food', note: 'ドッグフード' },
      51: { name: 'ene☆', category: 'goods', note: '右側斜め列・下端' },
      52: { name: '日本ペットフード株式会社', category: 'food', note: 'ドッグフード・栄養食' },
      53: { name: '無添加おやつと犬服の milkypupu', category: 'food', note: '無添加おやつ・犬服' },
      54: { name: 'natural dog treats LMA', category: 'food', note: 'ナチュラルおやつ' },
      55: { name: '+ONE', category: 'goods', note: '右側斜め列・上端' },
      56: { name: '& WANKitchen', category: 'food', note: 'キッチン・フード（上段右寄り下列）' },
      57: { name: 'tora store', category: 'goods', note: '上段右寄り下列' },
      58: { name: 'wan-site', category: 'goods', note: '上段右寄り下列' },
      59: { name: 'Hannah', category: 'goods', note: '上段右寄り下列' },
      60: { name: 'ワンにゃんかつお', category: 'food', note: 'かつお・おやつ' },
      61: { name: 'VIVIANA', category: 'goods', note: '上段右寄り下列' },
      62: { name: 'ブルすけのおみせ by lumica', category: 'goods', note: '上段右寄り下列' },
      63: { name: '株式会社フロントベル', category: 'goods', note: '上段右寄り下列' },
      64: { name: 'SANCTUARY', category: 'goods', note: '上段右寄り下列' },
      65: { name: '㈱シームーン', category: 'goods', note: '上段右寄り下列' },
      66: { name: 'napani', category: 'care', note: '上段右寄り下列・左端' },
      67: { name: 'ユニ・チャーム', category: 'care', note: '上段右寄り上列・右端' },
      68: { name: '犬靴TENNOTTO', category: 'goods', note: '上段右寄り上列' },
      69: { name: 'LASER STYLE', category: 'goods', note: 'レーザー加工・グッズ' },
      70: { name: '小型犬歯ブラシ MIGAKENDE', category: 'care', note: '歯ブラシ・オーラルケア' },
      71: { name: 'AZERIA', category: 'goods', note: '上段右寄り上列' },
      72: { name: 'KAZOKU', category: 'goods', note: '上段右寄り上列' },
      73: { name: 'N&R PET', category: 'goods', note: '上段右寄り上列' },
      74: { name: "Dog's Pantry Citron", category: 'food', note: 'フード・おやつ' },
      75: { name: "Laughin' dog", category: 'goods', note: '上段右寄り上列' },
      76: { name: '株式会社からだ想い', category: 'food', note: 'からだ想い・フード' },
      77: { name: 'CIRCUS', category: 'goods', note: '上段右寄り上列・左端' },
      78: { name: 'ドレスと刺繍のお店♡DPRS', category: 'goods', note: 'ドレス・刺繍ウェアー' },
      79: { name: '株式会社クリエイトグループ', category: 'service', note: '上段左寄り下列' },
      80: { name: 'The Letter', category: 'goods', note: '上段左寄り下列' },
      81: { name: 'WAFONA', category: 'care', note: 'ケア・グルーミング' },
      82: { name: 'HAVEPET', category: 'goods', note: '上段左寄り下列' },
      83: { name: 'Sigma', category: 'goods', note: '上段左寄り下列' },
      84: { name: 'わんのはな', category: 'food', note: 'おやつ・フード（上段左寄り下列・左端）' },
      85: { name: 'tanumaison (タヌメゾン)', category: 'goods', note: '上段左寄り上列・右端' },
      86: { name: 'DOG TIMES', category: 'goods', note: '上段左寄り上列' },
      87: { name: 'GoldenRabbit', category: 'goods', note: '上段左寄り上列' },
      88: { name: 'パラコードセイサクジョ ストンピズモ', category: 'goods', note: 'パラコード・リード' },
      89: { name: 'WHCY', category: 'goods', note: 'ウェアー・レインコート' },
      90: { name: 'Brabançonne / Zesty Paws', category: 'food', note: 'フード・サプリメント' },
      91: { name: 'ブルケン・マルタマ', category: 'goods', note: '上段左寄り上列' },
      92: { name: 'Rayorstudio', category: 'goods', note: '上段左寄り上列' },
      93: { name: 'マルカイコーポレーション株式会社', category: 'goods', note: '上段左寄り上列' },
      94: { name: '祭てつ屋', category: 'food', note: '上段左寄り上列・左端' },
      95: { name: 'ぺこふる', category: 'food', note: '下部左側斜め上列・右端' },
      96: { name: 'にくきゅうスタンプイベント', category: 'service', note: 'スタンプイベント・体験' },
      97: { name: '日本エイテックス株式会社', category: 'goods', note: '下部左側斜め上列' },
      98: { name: "Vet'sLabo", category: 'care', note: 'ベッツラボ・ケア' },
      99: { name: 'Keep Clean', category: 'care', note: '消臭・ケア関連' },
      100: { name: '東京メニックス', category: 'care', note: '下部左側斜め上列' },
      101: { name: '9ene affection', category: 'goods', note: '下部左側斜め上列' },
      102: { name: 'やさしいペットフード Groobee', category: 'food', note: 'ペットフード' },
      103: { name: 'Luke&Shatz', category: 'goods', note: '下部左側斜め上列' },
      104: { name: 'レーザー加工のお店 fortuna', category: 'goods', note: 'レーザー加工・名入れ' },
      105: { name: 'TIALOHA Hawaii', category: 'goods', note: 'ハワイアン・グッズ' },
      106: { name: 'わんラバにゃんラバ', category: 'goods', note: '下部左側斜め上列・左端' },
      107: { name: '信州さくらファクトリー', category: 'food', note: '信州・おやつ' },
      108: { name: 'tane', category: 'goods', note: '下部左側斜め下列' },
      109: { name: '犬のおやつ屋さん ShinShin', category: 'food', note: 'おやつ屋さん' },
      110: { name: 'Hygge', category: 'goods', note: '下部左側斜め下列' },
      111: { name: 'R(アール)', category: 'goods', note: '下部左側斜め下列' },
      112: { name: 'LOT PREMIER', category: 'goods', note: '下部左側斜め下列' },
      113: { name: '首輪・リード工房 YOU-I PET(ユイペット)', category: 'goods', note: '首輪・リード工房' },
      114: { name: 'PEAKY', category: 'goods', note: '下部左側斜め下列' },
      115: { name: '㈱ダッドウェイペット', category: 'goods', note: 'ペット用品・おもちゃ' },
      116: { name: 'Nalaugh', category: 'goods', note: '下部左側斜め下列・左端' },
      117: { name: 'Happy Smiling', category: 'goods', note: '最上段アーチ・右端' },
      118: { name: 'Nao ドッグマッサージ', category: 'care', note: 'ドッグマッサージ' },
      119: { name: 'きゃんナナ', category: 'goods', note: '犬服・ウェアー' },
      120: { name: 'お魚だよ全員集合', category: 'food', note: 'お魚・おやつ' },
      121: { name: 'WANDAWAY/マジカ', category: 'goods', note: '最上段アーチ' },
      122: { name: 'MOMO Marche', category: 'goods', note: 'マルシェ・グッズ' },
      123: { name: 'Lulu kakao', category: 'goods', note: '最上段アーチ・左端' },
      124: { name: 'DINGO/team DINGO TOKYO', category: 'goods', note: '北西斜めアーチ・右端' },
      125: { name: 'POOCHES プーチーズ', category: 'goods', note: '北西斜めアーチ' },
      126: { name: 'HOZI by sachial', category: 'goods', note: '北西斜めアーチ' },
      127: { name: 'Radymon', category: 'goods', note: '北西斜めアーチ' },
      128: { name: 'PURELUXE', category: 'food', note: 'ピュアラックス・フード' },
      129: { name: 'Petit Blanche87', category: 'goods', note: '北西斜めアーチ' },
      130: { name: 'Buddy-Buddy', category: 'goods', note: '北西斜めアーチ' },
      131: { name: 'OPEN12', category: 'goods', note: '北西斜めアーチ' },
      132: { name: "Popu's Natural Dog Cafe", category: 'food', note: '北西斜めアーチ・左端' }
    };

  const FACILITIES = {
      'extreme-champ': {
        id: 'extreme-champ',
        title: 'エクストリームチャンピオンシップ全国決勝大会',
        category: '特設競技エリア',
        note: '中央広場 左やや上のピンク斜線エリア',
        cx: 283,
        cy: 486
      },
      'nosework': {
        id: 'nosework',
        title: 'ノーズワークスポーツ体験会',
        category: '体験コンテンツ',
        note: 'エクストリーム会場の右側（青斜線）',
        cx: 410,
        cy: 384
      },
      'flying-dog': {
        id: 'flying-dog',
        title: '飛行犬撮影会',
        category: '撮影・体験エリア',
        note: 'ノーズワーク右隣の水色斜線ブロック',
        cx: 488,
        cy: 402
      },
      'extreme-exp': {
        id: 'extreme-exp',
        title: 'エクストリーム体験',
        category: '体験コンテンツ',
        note: '飛行犬撮影会の下・ピンク斜線エリア',
        cx: 434,
        cy: 479
      },
      'dog-maze': {
        id: 'dog-maze',
        title: 'わんわん迷路',
        category: '体験コンテンツ',
        note: 'エクストリーム体験の右・緑斜線エリア',
        cx: 494,
        cy: 494
      },
      'goal-with-dog': {
        id: 'goal-with-dog',
        title: 'Goal with Dog',
        category: '体験コンテンツ',
        note: 'エクストリーム体験の下・黄色エリア',
        cx: 440,
        cy: 570
      },
      'yume-chapel': {
        id: 'yume-chapel',
        title: 'ゆめひろば チャペル',
        category: 'フォト・特設エリア',
        note: 'わんわん迷路の下・オレンジ斜線エリア',
        cx: 500,
        cy: 567
      },
      'photo-studio': {
        id: 'photo-studio',
        title: 'フォトスタジオ',
        category: 'フォト・撮影',
        note: '赤い四角が目印（左）',
        cx: 377,
        cy: 615
      },
      'uchinoko-card': {
        id: 'uchinoko-card',
        title: 'うちの子トレカ',
        category: 'フォト・トレカ',
        note: '赤い四角が目印（右）',
        cx: 403,
        cy: 615
      },
      'event-area': {
        id: 'event-area',
        title: 'イベントエリア',
        category: 'メインイベント',
        note: '広場下部の緑斜線エリア（水飲み場あり）',
        cx: 482,
        cy: 670
      },
      'information': {
        id: 'information',
        title: 'インフォメーション',
        category: '総合案内',
        note: 'イベントエリア南側の案内所',
        cx: 508,
        cy: 714
      },
      'food-area': {
        id: 'food-area',
        title: '飲食エリア',
        category: 'グルメ・キッチンカー',
        note: '広場下部〜立川口上部のキッチンカー列',
        cx: 310,
        cy: 845
      },
      'area-f': {
        id: 'area-f',
        title: 'F：佐川急便ブース',
        category: '会場設備・ブース',
        note: 'あけぼの口寄りの緑「F」ブース',
        cx: 603,
        cy: 899
      },
      'area-g': {
        id: 'area-g',
        title: 'G：二足四足協和国（※5日(土)のみ）',
        category: '会場設備・ブース',
        note: '立川口付近の緑「G」ブース',
        cx: 126,
        cy: 757
      }
    };

  const BOOTH_SPECS = {};
  function registerLine(ids, startX, startY, stepX, stepY, w, h, fill, stroke, angle = 0) {
      ids.forEach((id, idx) => {
        BOOTH_SPECS[String(id)] = {
          x: startX + idx * stepX,
          y: startY + idx * stepY,
          w,
          h,
          fill,
          stroke,
          angle
        };
      });
    }
  function buildAllBoothSpecs() {
      const coralFill = '#F6A8B8';
      const coralStroke = '#C96A80';
      const amberFill = '#F8CF6A';
      const amberStroke = '#C89B2B';
      const purpleFill = '#B9A4D6';
      const purpleStroke = '#7E65A3';

      // 1) 最上段右アーチ（右から左：117, 118, 119, 120, 121, 122, 123）
      registerLine([117, 118, 119, 120, 121, 122, 123], 566, 185, -34, -1.2, 30, 17, coralFill, coralStroke, 0);

      // 2) 北西斜めアーチ（右から左：124, 125, 126, 127, 128, 129, 130, 131, 132）
      registerLine([124, 125, 126, 127, 128, 129, 130, 131, 132], 325, 198, -22, 10.5, 22, 14, coralFill, coralStroke, -24);

      // 3) 上段〜中段右寄り 2段アーチ
      // 上列（左から右）：77〜67
      registerLine([77, 76, 75, 74, 73, 72, 71, 70, 69, 68, 67], 418, 282, 20.5, 6.2, 18, 15, coralFill, coralStroke, 16);
      // 下列（左から右）：66〜56
      registerLine([66, 65, 64, 63, 62, 61, 60, 59, 58, 57, 56], 404, 312, 20.5, 6.2, 18, 15, coralFill, coralStroke, 16);

      // 4) 上段〜中段左寄り 2段アーチ
      // 上列（左から右）：94〜85
      registerLine([94, 93, 92, 91, 90, 89, 88, 87, 86, 85], 208, 355, 17.5, -8.5, 16, 14, coralFill, coralStroke, -25);
      // 下列（左から右）：84〜78
      registerLine([84, 83, 82, 81, 80, 79, 78], 218, 378, 17.5, -8.5, 16, 14, coralFill, coralStroke, -25);

      // 5) 右側〜中右側の斜め2列
      // 左列（上から下）：44, 45, 46, 47, 48, 49, 50
      registerLine([44, 45, 46, 47, 48, 49, 50], 574, 486, -8.5, 18.5, 15, 15, amberFill, amberStroke, 24);
      // 右列（上から下）：55, 54, 53, 52, 51
      registerLine([55, 54, 53, 52, 51], 605, 412, -8.5, 18.5, 15, 15, amberFill, amberStroke, 24);

      // 6) 中央右寄りの縦2列（イベントエリア右上）
      // 左列（上から下）：28〜13
      registerLine([28, 27, 26, 25, 24, 23, 22, 21, 20, 19, 18, 17, 16, 15, 14, 13], 525, 605, 0, 16.5, 18, 14.5, amberFill, amberStroke, 0);
      // 右列（上から下）：43〜29
      registerLine([43, 42, 41, 40, 39, 38, 37, 36, 35, 34, 33, 32, 31, 30, 29], 550, 612, 0, 16.5, 18, 14.5, amberFill, amberStroke, 0);

      // 7) 下部左側の斜め2列（フォトスタジオ〜飲食エリア上部）
      // 上列（左から右へ斜め）：106〜95
      registerLine([106, 105, 104, 103, 102, 101, 100, 99, 98, 97, 96, 95], 222, 622, 16.5, 7.5, 15.5, 14.5, coralFill, coralStroke, 24);
      // 下列（左から右へ斜め）：116〜107
      registerLine([116, 115, 114, 113, 112, 111, 110, 109, 108, 107], 212, 646, 16.5, 7.5, 15.5, 14.5, coralFill, coralStroke, 24);

      // 8) 左下縦列（12, 11, 10 は黄系、その下 9 は紫系）
      registerLine([12, 11, 10], 150, 612, 5.5, 22, 22, 18, amberFill, amberStroke, 14);
      registerLine([9], 167, 682, 0, 0, 24, 20, purpleFill, purpleStroke, 22);

      // 9) 最下部横並び（8〜3 は黄系、2〜1 は紫系）
      registerLine([8, 7, 6, 5, 4, 3], 260, 742, 24, 10.5, 22, 19, amberFill, amberStroke, 23);
      registerLine([2, 1], 406, 807, 36, 15.5, 34, 28, purpleFill, purpleStroke, 23);
    }
  buildAllBoothSpecs();

  const FAVORITES_KEY = 'sippo_festa_2026_fav_v2';

  // 動的UIの固有文言（engine.js が描画時に適用。ベタ書きをここへ退避）
  const UI = {
    mapTitle: 'Sippo Festa. 2026 会場 MAP',          // マップ左上の見出し
    searchPlaceholder: '番号・店名・キーワードで検索（例: 15, AIRBUGGY, おやつ）',
    searchPrefix: 'Sippo Festa',                      // 店舗の「HP検索」Google検索に付ける接頭辞
  };

  // キッチンカー列の配置（飲食エリア）。無い会場は null にする
  const FOOD_TRUCKS = { count: 15, startX: 198, startY: 774, stepX: 21, stepY: 8.4, angle: 22 };

  // 凡例（SVG内に描画）。symbol: 'heart' | 'drop' | 'dot'。不要なら []。
  const LEGEND = [
    { symbol: 'heart', color: '#F472B6', labelColor: '#BE185D', label: 'ちょっと待っててルーム' },
    { symbol: 'drop',  color: '#63B8E8', labelColor: '#0369A1', label: 'わんちゃんの水飲み場' },
  ];

  window.EVENT = {
    storageKey: FAVORITES_KEY,
    categories: CATEGORIES,
    stores: RAW_STORE_INFO,
    facilities: FACILITIES,
    boothSpecs: BOOTH_SPECS,
    ui: UI,
    legend: LEGEND,
    foodTrucks: FOOD_TRUCKS,
  };
})();
