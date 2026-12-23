// PChome 24h 公開搜尋資料（JSON）。後端與前端共用同一份解析。
const text = value => String(value || '').replace(/<[^>]*>/g, '').replace(/\\r|\\n|\s+/g, ' ').trim();
export const PCHOME = 'PChome 24h';
export const pchomeUrl = (q, page) => 'https://ecshweb.pchome.com.tw/search/v4.3/all/results?q=' + encodeURIComponent(q) + '&page=' + page + '&pageCount=40&sort=rnk/dc';
export function pchomeProducts(data) {
  if (!Array.isArray(data?.Prods)) throw new Error('invalid product data');
  return data.Prods
    .filter(p => /^[A-Z0-9-]+$/.test(p.Id || '') && p.Name && Number(p.Price) > 0)
    .map(p => ({
      id: 'pchome:' + p.Id, title: text(p.Name).slice(0, 300), price: Number(p.Price),
      image: /^\/[\w./-]+$/.test(p.PicB || '') ? 'https://cs-a.ecimg.tw' + p.PicB : '',
      url: 'https://24h.pchome.com.tw/prod/' + p.Id, platform: PCHOME, note: text(p.Describe).slice(0, 160),
    }));
}
