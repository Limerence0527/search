// 商品比對規則：由前端在瀏覽器執行，後端只負責取資料。
// 修改後請執行 `node --test backend/*.test.mjs` 確認，再重新建置網站。
const numbers = { '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9', '十': '10' };

// 中英文品牌視為同一個字，標題只寫其中一種也能比對。
const brands = [
  ['戴森', 'dyson'], ['象印', 'zojirushi'], ['任天堂', 'nintendo'], ['羅技', 'logitech'], ['膳魔師', 'thermos'], ['虎牌', 'tiger'],
  ['飛利浦', 'philips'], ['國際牌', 'panasonic'], ['三星', 'samsung'], ['索尼', 'sony'], ['小米', 'xiaomi'], ['華碩', 'asus'], ['宏碁', 'acer'],
  ['微星', 'msi'], ['聯想', 'lenovo'], ['雷蛇', 'razer'], ['聲寶', 'sampo'], ['東元', 'teco'], ['大同', 'tatung'], ['日立', 'hitachi'], ['夏普', 'sharp'],
  ['大金', 'daikin'], ['伊萊克斯', 'electrolux'], ['特福', 'tefal'], ['史丹利', 'stanley'], ['樂高', 'lego'], ['佳能', 'canon'], ['蘋果', 'apple'],
];

// 同一標題會被多條規則重複檢查，記住最近的結果以節省運算。
function remember(fn, limit) {
  const cache = new Map();
  return text => {
    const key = String(text);
    let value = cache.get(key);
    if (value === undefined) {
      if (cache.size >= limit) cache.clear();
      cache.set(key, value = fn(key));
    }
    return value;
  };
}
export const normalizeProductText = remember(text => {
  let t = text.normalize('NFKC').toLowerCase()
    .replace(/臺/g, '台').replace(/藍芽/g, '藍牙').replace(/不銹鋼|不锈钢/g, '不鏽鋼').replace(/溼/g, '濕')
    .replace(/air\s*pods?/g, ' airpods ').replace(/i\s*phone/g, ' iphone ');
  for (const [zh, en] of brands) t = t.replaceAll(zh, ' ' + en + ' ');
  return t
    .replace(/第?\s*([一二三四五六七八九十]|\d+)\s*代(?!理|工|購|言|謝|表)/g, (_, n) => ' ' + (numbers[n] || n) + ' ')
    // 容量統一成 ml：0.48L、480cc、480 毫升都是 480ml。
    .replace(/(\d+(?:\.\d+)?)\s*(?:公升|升|l(?![a-z]))/g, (_, n) => Math.round(Number(n) * 1000) + 'ml ')
    .replace(/(\d+)\s*(?:毫升|c\.?c\.?(?![a-z])|ml)/g, '$1ml ')
    .replace(/(\d+)\s*g\b/g, '$1gb')
    .replace(/[^\p{L}\p{N}./]+/gu, ' ').replace(/\s+/g, ' ').trim();
}, 2000);

// 只要出現就代表賣場主商品是配件（贈品與加購品會先移除再檢查）。
const strongAccessory = /保護套|保護殼|防摔殼|手機殼|耳機殼|耳機套|耳帽|防塵貼|貼膜|保護貼|保護膜|空盒|包裝盒|收購|單耳|左耳|右耳|單邊|副廠|平替|高仿|仿製|(?:專用|原廠|吸塵器|周邊|耗材|替換)配件|耗材/;
// 只有在查詢指定型號時才視為配件；一般品名（例如「貓砂」）的說明常會提到這些字。
const modelAccessory = /保護[你您]的|耳塞|充電線|傳輸線|編織線|轉接頭|轉接器|掛繩|掛鉤|掛勾|收納包|收納盒|收納套|支架|充電器|充電座|充電盤|充電板|充電架|充電底座|清潔|替換|零件|維修|相容|兼容|適配|適用於|(?:^|\W)(?:case|cover|cable|charger|replacement)\b|ear\s*tips/i;
// 主機的零件與耗材：出現在「…器／…機」之後，或整個標題沒有主機名稱時，賣的是零件，例如「吸塵器 V12 濾網」。
const partNouns = /濾網|濾芯|濾心|刷頭|吸頭|地刷|滾筒(?!洗|式)|集塵(?:筒|桶|盒|袋)|塵筒|電池(?!健康|循環|續航|壽命|效|組?版)|軟管|長管|長桿|延長管|鋁管|墊圈|密封圈|馬達(?:電機|總成|模組)|拆機|未拆修|螢幕總成|排線|主機板|後蓋|背蓋|筆尖|鼠貼|腳貼/g;
const accessoryQuery = new RegExp([strongAccessory.source, modelAccessory.source, partNouns.source, '充電盒|充電倉|充電艙|鏡頭貼|背帶|錶帶'].join('|'), 'i');
function sellsPart(text) {
  const bare = text.replace(/[（(][^）)]*[）)]/g, ' ');
  const part = [...bare.matchAll(partNouns)].pop();
  const whole = [...bare.matchAll(/[器機](?![型種體構械能架專配零])/g)].pop();
  return !!part && part.index > (whole?.index ?? -1);
}
// 品名後面緊接這些字，賣的是周邊而不是本體，例如「貓砂盆」「滑鼠墊」「保溫瓶刷」。
const partSuffix = /^(?:專用|盆|鏟|墊|架(?!構)|套(?!組|裝|餐)|殼|蓋(?!杯)|刷|袋(?!裝)|罩(?!式)|貼|濾|過濾|座|孔|掛(?!耳|頸|脖)|收納|保護|清潔|維修|配件|零件|延長線|轉接|充電(?:盒|座|線|器|倉|底座))/;

// 同一種商品的不同叫法。
const synonyms = [
  { words: ['保溫瓶', '保溫杯', '保溫保冷瓶', '保溫保冷杯', '保溫保冰瓶', '保溫保冰杯', '保冷保溫瓶', '保冷保溫杯', '保冰保溫瓶', '保冰保溫杯'] },
  { words: ['洗髮精', '洗髮乳', '洗髮露'] },
  { words: ['沐浴乳', '沐浴露', '沐浴精'] },
  { words: ['行動電源', '隨身電源', '行充', '充電寶'] },
  { words: ['貓砂', '豆腐砂', '木薯砂'] },
  { words: ['電風扇', '電扇', '立扇', '桌扇', '循環扇'] },
  { words: ['筆電', '筆記型電腦', '筆記本電腦'] },
  { words: ['尿布', '紙尿褲', '黏貼型紙尿布'] },
  { words: ['手機殼', '保護殼', '防摔殼'] },
  { words: ['充電線', '傳輸線'] },
  { words: ['充電器', '充電頭', '快充頭', '旅充'] },
  { words: ['隨身碟', '行動碟'] },
];
const synonymsOf = word => synonyms.find(s => s.words.includes(word))?.words || [word];

// 使用者常把形容詞和品名連著打；拆開後允許中間夾其他字，例如「無線滑鼠」可對到「無線藍牙滑鼠」。
const modifiers = ['真無線', '無線', '有線', '藍牙', '不鏽鋼', '純鈦', '鈦', '陶瓷', '真空', '降噪', '電動', '迷你', '機械', '電競', '人體工學', '智慧', '智能', '靜音', '兒童', '日本製', '台灣製', '大容量', '折疊', '摺疊', '防水', '入耳式', '耳罩式', '開放式'];
// 拆開後意思會改變的詞不拆。
const compounds = new Set(['智慧手錶', '智慧手環', '智慧型手機', '智慧門鎖', '電動牙刷', '電動車', '電動床', '迷你倉', '藍牙喇叭']);
function splitWord(word) {
  const parts = [];
  let rest = word;
  while (rest.length > 1 && !compounds.has(rest)) {
    const hit = modifiers.find(m => rest.startsWith(m) && rest.length > m.length);
    if (!hit) break;
    parts.push(hit);
    rest = rest.slice(hit.length);
  }
  return { parts, head: rest };
}

function productModels(text, family) {
  const normalized = normalizeProductText(text), found = [];
  const pattern = family === 'airpods' ? /airpods\s*(pro|max)?\s*(\d{1,2})?(?!\d)/g : /iphone\s*(\d{1,2})?(?!\d)\s*(pro\s*max|pro|max|plus|mini|air)?/g;
  const hits = [...normalized.matchAll(pattern)];
  hits.forEach((m, i) => {
    const variant = (family === 'airpods' ? m[1] : m[2] || '')?.replace(/\s/g, '') || 'base';
    const gen = (family === 'airpods' ? m[2] : m[1]) || null;
    found.push({ variant, gen });
    // 只解析同一個商品型號後的縮寫，不從其他裝置的適用清單借用數字；「/6.3吋」「/256GB」是規格，不是型號。
    const tail = normalized.slice(m.index + m[0].length, hits[i + 1]?.index || normalized.length).slice(0, 65);
    for (const extra of tail.matchAll(/(?:\/\s*(pro|max|plus|mini|air)?\s*(\d{1,2})(?![\d.]|\s*(?:吋|寸|gb|tb|入|色|年|月|w\b|mah|期|折|小時|h\b)))|(?:\b(pro|max|plus|mini|air)\s*(\d{1,2})(?![\d.]|\s*(?:吋|寸|gb|tb)))/g)) {
      found.push({ variant: extra[1] || extra[3] || variant, gen: extra[2] || extra[4] });
    }
  });
  return [...new Map(found.map(m => [m.variant + ':' + m.gen, m])).values()];
}

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 把查詢拆成比對條件。
const parseQuery = remember(query => {
  const q = normalizeProductText(query), qc = q.replace(/\s/g, '');
  const family = qc.includes('airpods') ? 'airpods' : qc.includes('iphone') ? 'iphone' : null;
  const modelFree = family ? q.replace(family === 'airpods' ? /airpods\s*(?:pro|max)?\s*\d*/g : /iphone\s*\d*\s*(?:pro\s*max|pro|max|plus|mini|air)?/g, '') : q;
  const tokens = modelFree.match(/[a-z]+|\d+(?:\.\d+)?|[\u4e00-\u9fff]+/g) || [];
  // 「v12」「3s」「switch 2」這類英數相連的型號。
  const codes = [...modelFree.matchAll(/([a-z]+)\s*(\d+)/g)].map(m => [m[1], m[2]]);
  const suffixed = [...modelFree.matchAll(/(\d+)([a-z]{1,2})(?![a-z])/g)].filter(m => !/^(ml|gb|tb|kg|cm|mm|w|v|l|g|m)$/.test(m[2])).map(m => [m[1], m[2]]);
  const console_ = /^(?:nintendo\s*)?(?:switch\s*2?(?:\s*(?:oled|lite))?|ns\s*2)(?:\s*主機)?$|^(?:sony\s*)?(?:ps|playstation)\s*[45](?:\s*(?:pro|slim))?(?:\s*主機)?$|^xbox(?:\s*series)?(?:\s*[xs])?(?:\s*主機)?$/.test(q);
  const hanTokens = tokens.filter(t => /^[\u4e00-\u9fff]/.test(t));
  return {
    q, family, tokens, codes, suffixed, console: console_,
    target: family ? productModels(query, family)[0] : null,
    // 有英數型號的查詢，標題中的配件字眼多半代表相容配件。
    isModel: !!family || codes.length > 0 || suffixed.length > 0,
    head: hanTokens.length ? splitWord(hanTokens[hanTokens.length - 1]).head : null,
    wantsAccessory: accessoryQuery.test(query) || /[殼套膜墊架盆刷]$/.test(query.trim()),
  };
}, 50);

// 名稱與規格是否都出現；回傳不符原因，符合時回傳空字串。
function nameMismatch(p, title) {
  const t = normalizeProductText(title), tc = t.replace(/\s/g, '');
  for (const token of p.tokens) {
    if (token === 'apple' && p.family) continue;
    if (/^\d/.test(token)) {
      if (!new RegExp('(?:^|[^0-9.])' + escapeRe(token) + '(?![0-9])').test(t)) return '查詢規格不符';
    } else if (/^[a-z]/.test(token)) {
      if (!tc.includes(token)) return '查詢名稱不符';
    } else if (!tc.includes(token)) {
      const { parts, head } = splitWord(token);
      if (parts.some(m => !tc.includes(m)) || !synonymsOf(head).some(w => tc.includes(w))) return '查詢名稱不符';
    }
  }
  for (const [name, num] of p.codes) if (!new RegExp('(?:^|[^a-z0-9])' + name + '\\s*' + num + '(?![0-9])').test(t)) return '型號不符';
  for (const [num, tail] of p.suffixed) if (!new RegExp('(?:^|[^0-9])' + num + '\\s?' + tail + '(?![a-z])').test(t)) return '型號不符';
  return '';
}

// 找出賣場的主商品：去掉贈品，再從「主商品＋加購品」取出最前面、已符合查詢的一段。
function mainProduct(title, ok) {
  // 「304+316不鏽鋼」是材質，不是加購品
  const full = String(title).replace(/(\d{3})\s*[+＋]\s*(?=\d{3}\s*(?:不|鋼))/g, '$1/');
  const noGift = full.replace(/([【（(\[《])([^】）)\]》]*?)(?:附|加|再|好禮)?[贈送](?!禮|風|貨|料|】|★|品)[^】）)\]》]*(?=[】）)\]》])/g, '$1$2')
    .replace(/[（(][^）)]*(?:[+＋][^）)]*|組)[）)]/g, g => ok(g) ? g : ' ');
  const beforeGift = noGift.split(/(?:附贈|加贈|贈送|再贈|送好禮|贈(?!品|★|】)|[附含](?=副廠|收納|保護|玻璃|攜帶)|[\s,，、/+＋】)）]送(?!禮|風|貨|料))/)[0];
  const base = [beforeGift, noGift, full].find(s => ok(s));
  if (base === undefined) return null;
  const segments = base.split(/[+＋]/);
  for (let i = 1; i < segments.length; i++) {
    const head = segments.slice(0, i).join('+');
    if (ok(head)) return { text: head, bundle: true };
  }
  return { text: base, bundle: false };
}

// 一長串同系列型號（V7 V8 V10 V11 V12）是配件的適用清單，不是單一商品。
function looksLikeFitList(p, text) {
  const t = normalizeProductText(text);
  return p.codes.some(([name]) => new Set([...t.matchAll(new RegExp('(?:^|[^a-z0-9])' + name + '\\s*(\\d+)', 'g'))].map(m => m[1])).size >= 3);
}

export function classifyProduct(query, title) {
  const no = (reason, type = 'different') => ({ matchesQuery: false, matchType: type, matchNote: reason });
  const p = parseQuery(query);
  if (!p.family && !p.tokens.length) return no('查詢名稱不符');

  const modelOk = text => {
    if (!p.target) return true;
    return productModels(text, p.family).some(m => (!p.target.gen && p.target.variant === 'base' || m.variant === p.target.variant) && (!p.target.gen || m.gen === p.target.gen));
  };
  const main = mainProduct(title, text => modelOk(text) && !nameMismatch(p, text));
  // 名稱沒對到時，仍先指出配件，方便使用者了解被排除的原因。
  const text = main ? main.text : String(title);

  if (!p.wantsAccessory) {
    if (strongAccessory.test(text)) return no('配件或零件', 'accessory');
    if (p.isModel) {
      if (modelAccessory.test(text)) return no('配件或零件', 'accessory');
      if (looksLikeFitList(p, text)) return no('多機型通用配件', 'accessory');
      // 「適用 Dyson V12」是配件；「適用 10 坪」「適用全家」是規格說明。
      if (/適(?=[a-z])|適用(?!坪|於?\s*\d+\s*坪|年齡|對象|人數|全家|家庭)/i.test(text)) return no('相容配件或非原商品', 'accessory');
      if (sellsPart(text)) return no('零件或耗材', 'accessory');
    }
    if (p.family === 'airpods' && /充電盒|充電倉|充電艙/.test(text) && !/配備|搭配|附|含|充電盒版|藍[牙芽]耳機|無線耳機|降噪耳機/.test(text)) return no('標題未確認包含耳機本體', 'uncertain');
  }
  if (!main) return no(modelOk(title) ? nameMismatch(p, title) || '查詢名稱不符' : '完整型號或世代不符');

  if (p.target?.gen && !p.wantsAccessory && productModels(text, p.family).some(m => m.gen ? (m.variant !== p.target.variant || m.gen !== p.target.gen) : (m.variant !== 'base' && m.variant !== p.target.variant)))
    return no('同一賣場有多型號，請確認所選款式與對應價格', 'variant');

  if (!p.wantsAccessory && p.console && !/主機|同捆|單機|console/i.test(text)) return no('遊戲或周邊，不是主機', 'accessory');

  if (!p.wantsAccessory && p.head && p.head.length > 1) {
    const t = normalizeProductText(text);
    let whole = 0, part = 0;
    for (const m of t.matchAll(new RegExp(synonymsOf(p.head).map(escapeRe).join('|'), 'g'))) partSuffix.test(t.slice(m.index + m[0].length)) ? part++ : whole++;
    if (part > whole) return no('周邊用品，不是商品本體', 'accessory');
  }
  if (main.bundle) return { matchesQuery: true, matchType: 'bundle', matchNote: '組合賣場，價格含其他商品' };
  return { matchesQuery: true, matchType: 'exact', matchNote: '' };
}
export function matchesProduct(query, title) { return classifyProduct(query, title).matchesQuery; }
