// 以假資料檢查各來源的解析與合併。執行：node --test backend/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { searchProducts } from './worker.mjs';

const pchome = { TotalPage: 9, Prods: [
  { Id: 'DEBWA9-A900GBJRN', PicB: '/items/DEBWA9A900GBJRN/000001_1780620134.jpg', Name: 'ZOJIRUSHI 象印 杯蓋式SLiT不銹鋼真空保溫保冷瓶-820ml(SJ-JS08)', Describe: '輕量設計\\r\\n4cm廣口徑', Price: 988 },
  { Id: 'BAD ID', PicB: '', Name: '壞資料', Describe: '', Price: 1 },
  { Id: 'DEBWN3-A900HXMMX', PicB: 'javascript:alert(1)', Name: 'Xiaomi 小米 保溫杯 口袋版', Describe: '', Price: 279 },
] };
const ld = (name, price, url) => `<script type="application/ld+json">${JSON.stringify({ '@type': 'ItemList', itemListElement: [{ item: { '@type': 'Product', name, url, image: 'https://img.example/1.jpg', offers: { price, priceCurrency: 'TWD' } } }] })}</script>`;
const li = (id, store, title, price, extra = '') => `<li class="pure-g js-item-container" data-id="${id}" data-provider="x" data-store="${store}" data-title="${title}" data-price="${price}" data-url="https://feebee.com.tw/rd/${id}"><img class="imgd4" src="https://img.example/${id}.jpg">${extra}</li>`;
const feebee = `<ul>${li('a', '蝦皮商城', '飛狼 保溫瓶', 240)}${li('b', 'Coupang 酷澎', 'SIGG 保溫瓶 500ml', 490)}${li('c', 'momo購物網', 'NITORI 保溫瓶', 359)}${li('d', 'ETMall東森購物網', '迷你保溫瓶', 280, '<p class="stockout">補貨中</p>')}</ul>`;

function mockFetch(t, broken = []) {
  const urls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    urls.push(String(url));
    const host = new URL(url).hostname;
    if (broken.some(b => host.includes(b))) return new Response('File not found.', { status: 404 });
    if (host.includes('pchome')) return Response.json(pchome);
    if (host.includes('momoshop')) return new Response(ld('【TIGER 虎牌】保溫瓶500ml', 1088, 'https://www.momoshop.com.tw/goods/1'));
    if (host.includes('yahoo')) return new Response(ld('THERMOS 保溫瓶 450ml', 899, 'https://tw.buy.yahoo.com/gdsale/1'));
    return new Response(feebee);
  });
  return urls;
}

test('PChome 讀新版搜尋資料，壞資料與不安全圖片會被擋掉', async t => {
  mockFetch(t);
  const items = (await searchProducts('保溫瓶', 1)).items.filter(p => p.platform === 'PChome 24h');
  assert.equal(items.length, 2);
  assert.equal(items[0].url, 'https://24h.pchome.com.tw/prod/DEBWA9-A900GBJRN');
  assert.equal(items[0].image, 'https://cs-a.ecimg.tw/items/DEBWA9A900GBJRN/000001_1780620134.jpg');
  assert.equal(items[1].image, '');
});
test('飛比的其他商城也收，缺貨和已直接讀取的商城不重複', async t => {
  mockFetch(t);
  const r = await searchProducts('保溫瓶', 1);
  assert.deepEqual(r.items.filter(p => p.via).map(p => p.platform).sort(), ['Coupang 酷澎', '蝦皮購物'].sort());
  assert.equal(r.sources.find(s => s.name === 'Coupang 酷澎').status, 'ok');
});
test('momo 直接讀取失敗時，改用飛比收錄的 momo 商品', async t => {
  mockFetch(t, ['momoshop']);
  const momo = (await searchProducts('保溫瓶', 1)).items.filter(p => p.platform === 'momo 購物網');
  assert.equal(momo.length, 1);
  assert.equal(momo[0].via, '飛比價格');
});
test('第 2 頁不重複讀飛比，單一來源失敗會標示', async t => {
  const urls = mockFetch(t, ['pchome']);
  const r = await searchProducts('保溫瓶', 2);
  assert.ok(!urls.some(u => u.includes('feebee')));
  assert.equal(r.sources.find(s => s.name === 'PChome 24h').status, 'unavailable');
  assert.equal(r.sources.length, 3);
});
test('API 驗證參數，全部來源失敗時回 502 且不快取', async t => {
  mockFetch(t, ['pchome', 'momoshop', 'yahoo', 'feebee']);
  assert.equal((await worker.fetch(new Request('https://x.test/api/search?q='))).status, 400);
  assert.equal((await worker.fetch(new Request('https://x.test/api/search?q=a&page=6'))).status, 400);
  const r = await worker.fetch(new Request('https://x.test/api/search?q=保溫瓶'));
  assert.equal(r.status, 502);
  assert.equal(r.headers.get('Cache-Control'), 'no-store');
});
