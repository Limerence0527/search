import { pchomeProducts, pchomeUrl } from './pchome.mjs';

const ORIGIN = 'https://limerence0527.github.io';
const memoryCache = new Map();
const SOURCES = ['PChome 24h', 'momo 購物網', 'Yahoo 購物中心', '蝦皮購物', 'iOPEN Mall'];
const safeUrl = value => { try { const u = new URL(value); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
export function schemaProducts(html, platform) {
  const found = [];
  const walk = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { node.forEach(walk); return; }
    if ([node['@type']].flat().includes('Product')) {
      const offer = Array.isArray(node.offers) ? node.offers[0] : node.offers;
      const price = Number(offer?.price);
      const url = safeUrl(node.url || offer?.url);
      const image = safeUrl(Array.isArray(node.image) ? node.image[0] : typeof node.image === 'object' ? node.image?.url : node.image);
      if (url && node.name && offer?.price !== undefined && Number.isFinite(price) && price > 0 && (!offer.priceCurrency || offer.priceCurrency === 'TWD')) found.push({ id: platform + ':' + (node.sku || url), title: String(node.name).slice(0,300), price, image, url, platform, note: String(node.description || '').replace(/<[^>]*>/g,'').slice(0,160) });
      return;
    }
    Object.values(node).forEach(walk);
  };
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(m[1])); } catch { /* malformed source metadata is ignored */ }
  }
  return [...new Map(found.map(p=>[p.url,p])).values()].slice(0,60);
}
const decodeHtml = value => String(value || '').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(x[0-9a-f]+|\d+);/gi,(_,n)=>String.fromCodePoint(n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n)));
// 飛比收錄的賣場名稱；與本站直接讀取的商城統一成同一個名稱。
export function shopName(store) {
  const name=String(store||'').replace(/\s+/g,' ').trim();
  if(/蝦皮/.test(name))return '蝦皮購物';
  if(/iOPEN/i.test(name))return 'iOPEN Mall';
  if(/momo/i.test(name))return SOURCES[1];
  if(/pchome\s*24h/i.test(name))return SOURCES[0];
  if(/yahoo.*購物中心/i.test(name))return SOURCES[2];
  return name.slice(0,20);
}
export function indexedProducts(html) {
  const blocks=[...html.matchAll(/<li\b[^>]*class=["'][^"']*\bjs-item-container\b[^"']*["'][^>]*>/gi)];
  const found=[];
  for(let i=0;i<blocks.length;i++) {
    const tag=blocks[i][0], block=html.slice(blocks[i].index,blocks[i+1]?.index||html.length);
    const attr=name=>decodeHtml(tag.match(new RegExp('\\b'+name+'=["\x27]([^"\x27]*)["\x27]','i'))?.[1]||'');
    const platform=shopName(attr('data-store'));
    if(!platform)continue;
    if(/class=["'][^"']*\bstockout\b/i.test(block))continue;
    const title=attr('data-title'),price=Number(attr('data-price')),url=safeUrl(attr('data-url'));
    const imgTags=[...block.matchAll(/<img\b[^>]*>/gi)].map(m=>m[0]);
    const img=imgTags.find(t=>/\bimgd4\b/.test(t));
    const image=safeUrl(decodeHtml(img?.match(/\bsrc=["']([^"']+)["']/i)?.[1]||''));
    const seller=decodeHtml(block.match(/data-qa-id=["']item-store-\d+["'][^>]*>([^<]+)/)?.[1]||'').trim();
    if(!title||!url.startsWith('https://feebee.com.tw/rd/')||!Number.isFinite(price)||price<=0)continue;
    found.push({id:'indexed:'+attr('data-id'),title:title.slice(0,300),price,image,url,platform,seller,via:'飛比價格',note:'飛比收錄價格；點擊經飛比前往賣場，售價與庫存以賣場為準。'});
  }
  return [...new Map(found.map(p=>[p.id,p])).values()].slice(0,80);
}
export function shopeeProducts(html) {return indexedProducts(html).filter(p=>p.platform==='蝦皮購物');}
async function fetchSource(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(11000), headers: { 'Accept': 'text/html,application/json', 'User-Agent': 'ShoppingPreview/1.0' }, redirect:'follow' });
  if (!response.ok) throw new Error('upstream ' + response.status);
  const body = await response.text();
  if (body.length > 3000000) throw new Error('source too large');
  return body;
}
export async function searchProducts(q, page) {
  const encoded = encodeURIComponent(q);
  const jobs = [
    async () => pchomeProducts(JSON.parse(await fetchSource(pchomeUrl(q,page)))),
    async () => schemaProducts(await fetchSource('https://www.momoshop.com.tw/search/searchShop.jsp?keyword='+encoded+'&curPage='+page),SOURCES[1]),
    async () => schemaProducts(await fetchSource('https://tw.buy.yahoo.com/search/product?p='+encoded+'&pg='+page),SOURCES[2]),
    // 飛比每一頁回傳相同商品，只在第 1 頁讀取。
    ...(page===1?[async () => indexedProducts(await fetchSource('https://feebee.com.tw/s/'+encoded+'/'))]:[])
  ];
  const results = await Promise.allSettled(jobs.map(run=>run()));
  const direct = results.slice(0,3).flatMap(r=>r.status==='fulfilled'?r.value:[]);
  const readable = new Set(direct.map(p=>p.platform));
  // 直接讀得到的商城不重複放飛比的同一家；直接讀取失敗時，改用飛比收錄的結果補上。
  const indexed = (results[3]?.status==='fulfilled'?results[3].value:[]).filter(p=>!readable.has(p.platform));
  const items = [...direct,...indexed];
  const names = [...new Set([...SOURCES.slice(0,page===1?5:3),...items.map(p=>p.platform)])];
  const sources=names.map(name=>{const count=items.filter(p=>p.platform===name).length,i=SOURCES.indexOf(name),ok=results[i<0?3:Math.min(i,3)]?.status==='fulfilled';return {name,status:count?'ok':ok?'empty':'unavailable',count};});
  // Interleave sources so one retailer does not dominate the default grid.
  const groups=names.map(s=>items.filter(p=>p.platform===s));const mixed=[];
  const longest=Math.max(0,...groups.map(g=>g.length));
  for(let i=0;i<longest;i++)groups.forEach(g=>{if(g[i])mixed.push(g[i])});
  return { query:q, page, items:mixed, sources, fetchedAt:new Date().toISOString(), disclaimer:'標示「來自飛比價格」的商品由飛比公開收錄，連結經飛比前往賣場；非賣場即時報價。其他價格取自公開搜尋頁，可能有延遲；不同規格、配件與組合商品請自行確認，實際售價以賣場為準。' };
}
function headers(request) {
  const origin=request.headers.get('Origin');
  return { 'Content-Type':'application/json; charset=utf-8', 'Access-Control-Allow-Origin':origin===ORIGIN?origin:ORIGIN, 'Access-Control-Allow-Methods':'GET, OPTIONS', 'Access-Control-Allow-Headers':'Content-Type', 'Vary':'Origin', 'X-Content-Type-Options':'nosniff' };
}
export default {
  async fetch(request,env,ctx) {
    const url=new URL(request.url);const h=headers(request);
    if(request.method==='OPTIONS') return new Response(null,{status:204,headers:h});
    if(request.method!=='GET') return Response.json({error:'Method not allowed'},{status:405,headers:h});
    if(url.pathname==='/') return Response.json({service:'比價小幫手商品資料服務',sources:SOURCES,endpoint:'/api/search?q=商品名稱',cacheSeconds:600},{headers:h});
    if(url.pathname!=='/api/search') return Response.json({error:'Not found'},{status:404,headers:h});
    const q=(url.searchParams.get('q')||'').trim(); const page=Number(url.searchParams.get('page')||1);
    if(!q||q.length>100||!Number.isInteger(page)||page<1||page>5)return Response.json({error:'請輸入 1～100 字的商品名稱；頁碼須介於 1～5。'},{status:400,headers:h});
    const key='v4:'+q.toLocaleLowerCase()+':'+page;
    const cached=memoryCache.get(key);
    if(cached && Date.now()-cached.time<600000) return Response.json(cached.data,{headers:{...h,'Cache-Control':'public, max-age=600','X-Result-Cache':'HIT'}});
    const data=await searchProducts(q,page);const allFailed=data.sources.every(s=>s.status==='unavailable');
    if(!allFailed) { if(memoryCache.size>=100)memoryCache.delete(memoryCache.keys().next().value);memoryCache.set(key,{time:Date.now(),data}); }
    const response=Response.json(data,{status:allFailed?502:200,headers:{...h,'Cache-Control':allFailed?'no-store':'public, max-age=600','X-Result-Cache':'MISS'}});
    return response;
  }
};
