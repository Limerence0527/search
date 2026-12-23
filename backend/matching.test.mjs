// 用實際賣場標題（2026-12-23 搜尋結果）檢查比對規則：該留的有留、該濾的有濾。
// 執行：node --test backend/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyProduct, normalizeProductText } from './matching.mjs';

const cases = {
  '保溫瓶': {
    keep: [
      '【双甡．森活】NAYAD 隨行保溫瓶 360ml(保冰隨行杯、輕量保溫杯)-2入',
      '象印*0.48L*旋蓋市松紋不銹鋼真空保溫保冷杯(SM-NAE48SA)(快)',
      '象印*1.03L*杯蓋式SLiT不銹鋼真空保溫保冷瓶(SJ-JS10)(快)',
      'TIGER虎牌 (買1送1) 超輕量手提隨行旋蓋不鏽鋼保溫杯480ml(MEA-B048+MEA-A048)',
      '【小米】官方旗艦館 保溫杯 口袋版(黑色/白色)',
      '送杯刷 保冷瓶 保溫瓶 保溫壺 大容量保溫瓶 吸管保溫瓶 不鏽鋼保溫杯 保冰杯 保溫杯 4000ml 2800ml保溫杯',
      'Dashiang【SL-603】真空彈蓋600cc保溫瓶保溫杯',
      'TIGER虎牌 大容量不鏽鋼保溫瓶_收納手提杯蓋款附贈揹帶2000ml(MHK-A200)',
      'THERMOS膳魔師 (超值組) 不鏽鋼超輕量彈蓋真空保溫瓶500ml+凱菲隔熱碗1200ml(JNL-504+TC-SHBOWL)',
      'Corelle Brands 康寧餐具 316不鏽鋼彈跳保溫瓶-680ml 兩入組(四色可選)',
    ],
    drop: [
      '【STANLEY】官方直營 ALL DAY 系列 輕滑速吸水壺 0.59L',
      '星巴克 甜甜鴨隨身瓶',
      '【LocknLock 樂扣樂扣】超值二入組 官方直營 手提瓷感隨行咖啡杯 550ml(兩色任選)',
      '【太和工房】TR55系列運動水壺700ml(多色可選TR-700TA)',
      'OXO 保溫瓶刷 長柄杯刷',
      '膳魔師 保溫瓶蓋 JNL 系列專用上蓋',
    ],
  },
  '象印 保溫瓶 480ml': {
    keep: [
      '【ZOJIRUSHI 象印】旋蓋不銹鋼真空保溫保冷杯-480ml (SU-AA48 保溫瓶/保冰/環保杯)',
      '象印 ONE TOUCH 彈蓋不銹鋼保溫杯(480ml)(SM-SF48)-粉/藍/白',
      '象印*0.48L*旋蓋不銹鋼真空保溫保冷杯(SU-AA48)(快)',
      'ZOJIRUSHI象印 480ml星空保溫瓶(附收納袋) SM-SS48C',
      '【ZOJIRUSHI 象印】買1送1 彈蓋不銹鋼真空保溫保冷杯480ml (SM-SR48E+SM-SR48E 保溫瓶/保冰/環保杯)',
    ],
    drop: [
      '象印*0.72L*吊環大容量不銹鋼真空隨行杯(SX-LA72H)',
      '【TIGER 虎牌】買1送1雙層不鏽鋼保溫瓶480ml(MKA-T048彈蓋真空/保溫保冰/mo獨家)',
      '象印*2L*廣口不銹鋼真空保溫保冷瓶(SF-CC20)(快)',
    ],
  },
  'AirPods Pro 2': {
    keep: [
      '不議價 Apple AirPods Air Pods Pro 2 無線耳機 MQD83TA/A 台灣公司貨 全新未拆',
      'Airpods pro2',
      'Apple Airpods Pro 2代 藍牙耳機',
      '二手 AirPods Pro 2 pro2 二代 Lightning口',
      'AirPods Pro 2 贈保護套',
    ],
    drop: [
      '【kate spade】AirPods Pro (第 2 代) 保護殼套 祕密花園',
      'AirPods Pro 1/2代 專用保護套',
      '【XROUND】AERO PRO 2 低延遲降噪耳機 (10ms極低延遲/48K寬頻通話/環繞音效)',
      'AirPods Pro 2代 Lightning版 單耳/充電盒 (A2698) 95新｜左耳 右耳 保固3個月',
      'Apple AirPods Pro 3 (第3代) / AirPods Pro 2 (第2代)【原廠公司貨】快速出貨',
      'Apple蘋果 AirPods Pro 3 無線藍牙耳機(USB-C)-白(MFHP4TAA)',
      'Timo AirPods1/2/3/4/5 /AirPods Pro1/2/3 通用 藍牙耳機運動磁吸式防丟線/防丟繩',
      'mimax 米諾 airpods Pro1/2 可充原廠耳機充電盒 充電倉 藍牙耳機 運動耳機 藍牙耳機 行動充',
      '旭沐選物 AirPods Pro 2藍牙耳機純色矽膠保護套 附掛鉤(airpods pro2保護套 airpods pro2保護殼)',
      'VogDUO 頂級 歐洲真皮植鞣革手工製造,質感保護你的AirPods Pro 2',
    ],
  },
  'iPhone 17 Pro 256G': {
    keep: [
      '【Apple】iPhone 17 Pro(256G/6.3吋)',
      '【Apple】iPhone 17 Pro(256G/6.3吋)(犀牛盾耐衝殼組)',
      '【Apple】S+級福利品 iPhone 17 Pro 256G 6.3吋(電池健康度100%)全新未拆封僅盒損 原廠保固一年',
      '【Apple】mo 認證 S+級福利品 iPhone 17 Pro 256G 6.3吋拆封品(100%電池+已貼保貼)',
      '【Apple】A級福利品 iPhone 17 Pro 256G 6.3吋(贈充電組+玻璃貼+保護殼)',
      '【Apple】A+級福利品 iPhone 17 Pro 256GB 6.3吋(贈充電線+玻璃貼+透明殼)',
      '【贈官方磁吸殼+藍牙耳機+快充頭】Apple 蘋果 iPhone 17 Pro 256G 6.3 吋智慧型手機 (原廠保福利品)',
      'Apple 蘋果 iPhone 17 Pro 256G - 5G智慧型手機',
      '【Apple】A+級福利品 iPhone 17 Pro 256G 6.3吋 電池健康度85%以上',
      'Apple 蘋果 【CP認證福利品】iPhone 17 Pro 256GB 銀色',
    ],
    drop: [
      '【Apple】iPhone 17 Pro Max(256G/6.9吋)',
      '【Apple】mo認證 A+級福利品 iPhone 17 Pro Max 256G 6.9吋(贈玻璃貼+保護殼)',
      '(空機自取價) iphone18pro 256G 可變光圈5G手機 全新未拆封台灣公司貨 17pro',
      'Apple iPhone 17 Pro 512G 6.3吋智慧型手機',
      '適用 iPhone 17 Pro 磁吸防摔殼',
    ],
  },
  'Dyson V12': {
    keep: [
      '【dyson 戴森】V12 Detect Slim Fluffy SV46 強勁輕量智慧無線吸塵器 (光學偵測)黃色',
      'Dyson 戴森 V12 Detect Slim Fluffy SV46 輕量智慧無線吸塵器 贈副廠架+床墊吸頭+低處轉接頭+Dyson折疊傘',
      'Dyson 戴森 V12s Detect Slim Submarine SV46 乾溼全能洗地吸塵器 贈副廠架+電動吸頭+Dyson髮夾4件組',
      '【dyson 戴森】V12s SV46 乾溼全能洗地吸塵器(雙主吸頭) + HD16 全新一代 吹風機 (普魯士藍)(超值組)',
      '【超值福利品】Dyson V12 Fluffy SV46輕量智慧無線吸塵器 贈電動吸頭福利品',
      'Dyson V12 Fluffy SV46 輕量智慧無線吸塵器 送副廠架+低處轉接頭+床墊吸頭',
      '《dyson 贈收納架+電動吸頭》V12 Detect Slim Fluffy 無線吸塵器 黃',
      'Dyson 戴森 SV46 V12 Detect Slim Fluffy 輕量智能吸塵器(光學吸頭+洗地吸頭/寵物家庭/原廠公司貨/二年保固)',
      '【Dyson】 V12 Detect Slim&trade; Fluffy 輕量無線吸塵器 (雙電池組)',
      '【dyson 戴森】V12s Detect Slim Submarine SV46 乾溼全能洗地吸塵器(雙主吸頭 全新升級版 洗地機)',
    ],
    drop: [
      '適用Dyson吸塵器升級版綠光絨毛地板刷頭 SV18 SV52 V12 地板吸頭/纖維軟絨',
      '【RENZA】濾網 適用 Dyson 戴森 吸塵器 V12 HEPA濾網 3入組(替代 971517-01)',
      '【dyson 戴森】原廠專用配件 V7 V8 V10 V11 Digital Slim V12 V15 延伸伸縮軟管(原廠公司貨)',
      'Dyson綠光顯塵吸塵器地刷  戴森 V6 V7 V8 V10 V12 V15 slim吸頭 戴森電動軟絨地板刷頭',
      '全新 戴森 Dyson 原廠規格 2代 不須按壓 寵物毛髮刷頭 毛刷 吸塵器配件 適用 V7 V8 V10 V11 V12 V15 寵物梳',
      '【CHAK】Dyson V12吸塵器Detect Slim高容量3000mAh鋰電池 DC1230(Dyson 副廠電池 戴森吸塵器配件)',
      '戴森 吸塵器 V12 馬達電機 原裝 未拆修 如圖 實物 拍攝 成色 好',
      '【Mitewithmom 蟎著媽】濾網3入組(適Dyson戴森 V12 V12s 吸塵器 SV20 SV30 SV34 SV35 SV44 SV46 SV49 濾網)',
      '【台灣現貨🔥】戴森Dyson SV18 V12 輕量軟質碳纖維滾筒吸頭 滾筒Digital Slim 綠光地板吸頭刷頭',
      'dyson 戴森 V12全方位清潔套件 complete cleaning kit 1盒',
      'Dyson V12 3000mAh 台製副廠電池 高容量電池 BSMI認證 保固12個月',
      '戴森 Dyson 原廠規格 2400mAh 高容量 V10 電池 適用 SV12 加贈後置濾心 與 拆機螺絲刀',
    ],
  },
  'Switch 2': {
    keep: [
      '【Nintendo 任天堂】Switch 2 主機(台灣公司貨)',
      'Switch2瑪利歐賽車同捆',
      'Nintendo 任天堂 Nintendo Switch 2 NS2 主機 含副廠收納包&玻璃貼',
      'Nintendo 任天堂 Switch 2 (NS2) 遊戲主機 + Switch 2 Pro 控制器 + 保護貼',
      '【Nintendo 任天堂】Switch 2 單主機+NS2 遊戲任選 贈攜帶包+保護貼',
      '任天堂 Switch 2 主機組(公司貨) +NS2 熱門遊戲多選一 附收納包+保護貼 贈(實體特點 隨機出貨)',
      'Nintendo 任天堂 Switch2 NS2 遊戲主機 + 副廠週邊 台灣公司貨',
      'Nintendo任天堂 Switch 2 NS2 Sports Resort 主機組合+腕帶+玻璃貼+收納包 台灣公司貨',
      '任天堂 Switch 2 瑪利歐賽車世界同捆主機+方向盤+包+貼+矽膠套+長型手把充電座',
    ],
    drop: [
      '【Nintendo 任天堂】NS2 Switch 2瑪利歐賽車世界(台灣公司貨-中文版)',
      '【Nintendo 任天堂】NS2 Switch 2 Joy-con 2 控制器 手把 (台灣公司貨)',
      '【Nintendo 任天堂】【就是要玩】現貨 NS2 Switch2 任天堂特規記憶卡 SanDisk microSD Express 256g',
      'Nintendo 任天堂 暑假限定 買就送豪華配件包 Switch OLED 國際版主機(紅藍色)+熱門遊戲多選一送原廠隨機特典x2',
      '【Bteam】副廠 Beyond II Core 遊戲手把 抗飄移霍爾搖桿 連發 線性扳機(多平台相容PC Switch 蘋果 安卓)',
    ],
  },
  '藍牙耳機': {
    keep: [
      '【TOZO】OpenBuds降噪開放式AI輔助氣傳導無線藍芽耳機(chatGPT/智慧錄音/ENC通話降噪/耳掛式)',
      '【Philips 飛利浦】TAT2500BK 動態低音長續航通話降噪藍牙5.4耳機',
      'SONY WH-CH530 無線藍牙耳罩式耳機',
      '[Sony 索尼公司貨] 頸掛藍牙入耳式耳機 WI-C100',
      '【Anker soundcore】AeroClip 開放式藍牙耳夾耳機(潮流發聲 享樂無界)',
    ],
    drop: [
      '旭沐選物 AirPods Pro 2藍牙耳機純色矽膠保護套 附掛鉤',
      '藍牙耳機收納盒 硬殼 防壓',
      '防摔專家 AirPods Pro 2 冰晶透明不發黃透氣藍牙耳機殼套',
      '【SHOKZ】OpenRun Pro 2s S822 全球首款杜比音效骨傳導耳機',
    ],
  },
  '無線滑鼠': {
    keep: [
      '【Logitech 羅技】M650多工靜音無線藍牙滑鼠',
      '羅技 logitech G G304 無線電競滑鼠-紫色',
      '【COUGAR 美洲獅】REVENGER PRO 8K 滑鼠(三模無線/輕量滑鼠)',
      '【Logitech 羅技】M850L 多工舒適無線滑鼠大手版(不附Bolt接收器)',
    ],
    drop: [
      '【Logitech 羅技】MX Vertical 垂直滑鼠',
      '羅技 POWERPLAY 無線充電滑鼠墊',
    ],
  },
  '羅技 MX Master 3S': {
    keep: [
      'Logitech MX Master 3S 無線滑鼠 (二手 無原廠盒 缺Logi Bolt接收器)',
      '【Logitech 羅技】MX Master 3S LITE 無線藍芽滑鼠',
      '【Logitech 羅技】MX Master 3S 無線智能滑鼠 - 石墨黑 (B2B企業版)',
    ],
    drop: [
      '[一方石]滑鼠充電底座 適用羅技充電底座GPW 123代 G903 G703 MX MASTER3S 雷蛇V3PRO',
      '【Logitech 羅技】MX Master 4 無線滑鼠',
      '羅技 MX Master 3 無線滑鼠',
    ],
  },
  '貓砂': {
    keep: [
      '【Purial 日日淨淨】日日零黏底植萃消臭木薯砂2.35kg 三入組(貓砂盆清潔 木薯砂 除臭貓砂)',
      '【水魔素】木薯豆腐砂 2.8kg/7L 6包組 (豆腐混木薯砂不黏底 幾乎無塵 超強凝結力)',
      '國際貓家HelloIchi 凝結小球貓砂10L*4入優惠組',
      '國際貓家 CAT除臭凝結小球貓砂10L*4入優惠組',
    ],
    drop: [
      '【未來生活】殺菌不鏽鋼貓砂盆 封閉式貓砂盆 翻蓋貓砂盆 走廊貓砂盆 貓砂盆防外濺 加高貓砂盆 貓廁所 紫外線 隔臭 雙門',
      '貓砂過濾網掛式貓砂鏟套裝 貓砂清潔工具 1個 貓砂過濾網+貓砂鏟【2件套】 黃色',
      '【汪喵星球】 專利小白鯨砂盆｜COMFY開放式大貓砂盆｜貓砂盆 貓砂鏟 落砂墊 貓砂 寵物用品',
    ],
  },
  '氣炸鍋': {
    keep: [
      '【one-meter】★冬季好禮加碼贈★4.5L玻璃3D氣旋無油空氣炸鍋',
      '【Philips 飛利浦】星視界透視海星氣炸鍋7.2L+大全配組_NA341/10',
      '【Giaretti】★2026年度新品★保鮮收納料理氣炸鍋CubeCrisper(GT-ACF01)',
      '【THOMSON】2L 輕巧唯美氣炸鍋 TM-SAT28A(小資 租屋 健康餐 送禮 濾油架 不沾鍋 安全斷電)',
    ],
    drop: ['【小米】官方旗艦館 Xiaomi 破壁調理機', '氣炸鍋專用紙 100入 吸油紙', '氣炸鍋配件 8吋 五件組'],
  },
  '日本製 不鏽鋼 保溫杯': {
    keep: ['日本製 象印 不銹鋼真空保溫杯 360ml'],
    drop: ['象印 不銹鋼真空保溫杯 360ml'],
  },
  // 查詢本身就是配件時，要保留配件。
  'AirPods Pro 2 保護殼': {
    keep: ['【kate spade】AirPods Pro (第 2 代) 保護殼套 祕密花園', 'JTL / JTLEGEND Airpods Pro 2 Amos 撞色布紋保護殼'],
    drop: ['Apple Airpods Pro2 USB-C'],
  },
  '貓砂盆': { keep: ['【未來生活】殺菌不鏽鋼貓砂盆 封閉式貓砂盆'], drop: ['國際貓家HelloIchi 凝結小球貓砂10L*4入優惠組'] },
  'Dyson V12 濾網': { keep: ['【齊格科技】Dyson V12 高效HEPA副廠後置濾網(SV20)'], drop: ['【dyson 戴森】V12 Detect Slim Fluffy SV46 強勁輕量智慧無線吸塵器 (光學偵測)黃色'] },
};

for (const [query, { keep, drop }] of Object.entries(cases)) {
  test(`${query}：保留正確商品`, () => {
    for (const title of keep) assert.equal(classifyProduct(query, title).matchesQuery, true, `誤刪：${title}（${classifyProduct(query, title).matchNote}）`);
  });
  test(`${query}：排除不對的商品`, () => {
    for (const title of drop) assert.equal(classifyProduct(query, title).matchesQuery, false, `誤留：${title}`);
  });
}

test('加購組合會標示，單買不會', () => {
  assert.equal(classifyProduct('Switch 2', '【Nintendo 任天堂】Switch 2 主機(台灣公司貨)').matchType, 'exact');
  assert.equal(classifyProduct('Switch 2', '任天堂 Switch 2 瑪利歐賽車世界同捆主機+方向盤+包').matchType, 'bundle');
});
test('容量與品牌寫法統一', () => {
  assert.match(normalizeProductText('象印*0.48L*'), /zojirushi.*480ml/);
  assert.match(normalizeProductText('600cc'), /600ml/);
  assert.match(normalizeProductText('藍芽'), /藍牙/);
});

test('兩種不鏽鋼材質寫成加號，不算組合賣場', () => {
  assert.equal(classifyProduct('保溫瓶', 'MONT-BELL Alpine Thermo 經典雙層不鏽鋼登山保溫瓶0.75L/SUS304+316不鏽鋼/1134168 STNLS 原色').matchType, 'exact');
  assert.equal(classifyProduct('保溫瓶', 'TIGER 虎牌 保溫瓶480ml(MMJ-S048+MMJ-S048) 2入組 +杯刷').matchType, 'bundle');
});
