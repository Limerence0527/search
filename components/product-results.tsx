"use client";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDown, ArrowUpRight, ImageOff, LoaderCircle, RefreshCw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { classifyProduct } from "@/backend/matching.mjs";
import { PCHOME, pchomeProducts, pchomeUrl } from "@/backend/pchome.mjs";
const API = "https://price-helper-api.pages.dev/api/search";
// 舊後端仍保留。要換回去時，把 API 改成下面這個網址後重新建置：
// https://shopping-preview-api-0527.v25569404.chatgpt.site/api/search
type Product={id:string;title:string;price:number;image:string;url:string;platform:string;note:string;matchesQuery:boolean;seller?:string;via?:string;matchType?:string;matchNote?:string};
type Source={name:string;status:string;count:number};
type RawProduct=Omit<Product,"matchesQuery"|"matchType"|"matchNote">;
type Result={items:Product[];sources:Source[];fetchedAt:string;disclaimer:string};
const MAX_PAGE=5; // 後端開放第 1～5 頁
const AUTO_PAGES=3, ENOUGH=60; // 符合的商品不到 60 件時，自動往後讀，最多到第 3 頁
async function getJson(url:string,signal:AbortSignal):Promise<unknown>{
 const own=new AbortController(),stop=()=>own.abort(),timer=setTimeout(stop,25000);signal.addEventListener("abort",stop);
 try{const r=await fetch(url,{signal:own.signal,credentials:"omit"});if(!r.ok)throw new Error("資料來源暫時無法回應，請稍後重試。");return await r.json();}
 catch(e){throw own.signal.aborted&&!signal.aborted?new Error("搜尋逾時，請重試或使用下方平台入口。"):e;}
 finally{clearTimeout(timer);signal.removeEventListener("abort",stop);}
}
async function fetchPage(query:string,page:number,signal:AbortSignal):Promise<Result>{
 const data=await getJson(API+"?q="+encodeURIComponent(query)+"&page="+page+"",signal) as Omit<Result,"items">&{items:RawProduct[]};
 if(!Array.isArray(data?.items)||!Array.isArray(data.sources))throw new Error("商品資料格式無法讀取。");
 let {items,sources}=data;
 // 後端讀不到 PChome 時，改由瀏覽器直接讀 PChome 的公開搜尋資料；讀不到就維持原本的標示。
 if(sources.some(s=>s.name===PCHOME&&s.status==="unavailable")){
  try{const extra:RawProduct[]=pchomeProducts(await getJson(pchomeUrl(query,page),signal));
   items=items.flatMap((p,i)=>extra[i]?[extra[i],p]:[p]).concat(extra.slice(items.length));
   sources=sources.map(s=>s.name===PCHOME?{...s,status:extra.length?"ok":"empty",count:extra.length}:s);}catch{}
 }
 return {...data,sources,items:items.map(p=>({...p,...classifyProduct(query,p.title)}))};
}
function mergePages(prev:Result|null,next:Result):Result{
 const seen=new Set<string>(),items:Product[]=[];
 // 同一商城標題與價格都相同的，是同一商品的不同顏色，只列一次。
 for(const p of [...(prev?.items||[]),...next.items]){const key=p.platform+"|"+p.title+"|"+p.price;if(seen.has(p.id)||seen.has(key))continue;seen.add(p.id);seen.add(key);items.push(p);}
 const names=[...new Set([...(prev?.sources||[]),...next.sources].map(s=>s.name))];
 const sources=names.map(name=>{const all=[...(prev?.sources||[]),...next.sources].filter(s=>s.name===name),count=items.filter(p=>p.platform===name).length;return {name,count,status:count?"ok":all.some(s=>s.status==="empty")?"empty":"unavailable"};});
 return {...next,items,sources};
}
function ProductImage({item}:{item:Product}) {
 const [failed,setFailed]=useState(false);
 return <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`前往 ${item.platform} 查看 ${item.title}`} className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg product-media focus-visible:outline-2 focus-visible:outline-[#8A9A86]">
 {failed||!item.image?<span className="flex flex-col items-center gap-2 text-xs text-zinc-500"><ImageOff size={27}/>圖片暫時無法載入</span>:<img src={item.image} alt={item.title} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-contain p-3 transition-transform group-hover:scale-105" onError={()=>setFailed(true)}/>}
 <span className="absolute bottom-2 right-2 rounded-full border border-border bg-[#EEEAE1]/95 p-1.5 text-[#5D6557] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"><ArrowUpRight size={14}/></span>
 </a>;
}
export function ProductResults({query}:{query:string}) {
 const [result,setResult]=useState<Result|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState("");
 const [page,setPage]=useState(0),[done,setDone]=useState(false),[moreError,setMoreError]=useState("");
 const [strict,setStrict]=useState(true);
 const [source,setSource]=useState("全部"),[sort,setSort]=useState("相關"),[retry,setRetry]=useState(0);
 const active=useRef<AbortController|null>(null);
 // 一頁一頁依序讀取，避免同時對來源網站發出大量請求。
 async function load(start:Result|null,from:number,until:number,control:AbortController){
  let merged=start;setLoading(true);setError("");setMoreError("");
  try{for(let n=from;n<=Math.min(until,MAX_PAGE);n++){
   const before=merged?.items.length||0;merged=mergePages(merged,await fetchPage(query,n,control.signal));
   if(control.signal.aborted)return;
   setResult(merged);setPage(n);
   if(merged.items.length===before||n>=MAX_PAGE){setDone(true);break;}
   if(merged.items.filter(p=>p.matchesQuery).length>=ENOUGH)break;
  }}catch(e){if(control.signal.aborted)return;const message=e instanceof Error&&e.message&&!(e instanceof TypeError)?e.message:"搜尋失敗，請稍後重試。";if(merged)setMoreError(message);else setError(message);}
  finally{if(!control.signal.aborted)setLoading(false);}
 }
 useEffect(()=>{ if(!query)return; const control=new AbortController(); active.current=control;
  setResult(null);setPage(0);setDone(false);setSource("全部");setSort("相關");
  void load(null,1,AUTO_PAGES,control);
  return()=>control.abort();
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[query,retry]);
 if(!query)return null;
 const relevant=(result?.items||[]).filter(p=>!strict||p.matchesQuery===true);
 const excluded=(result?.items.length||0)-relevant.length;
 const visible=relevant.filter(p=>source==="全部"||p.platform===source).slice().sort((a,b)=>sort==="價格低到高"?a.price-b.price:sort==="價格高到低"?b.price-a.price:Number(a.matchType==="bundle")-Number(b.matchType==="bundle"));
 const shops=(result?.sources||[]).map(s=>({name:s.name,count:relevant.filter(p=>p.platform===s.name).length})).filter(s=>s.count>0);
 return <section aria-labelledby="products-title" className="mx-auto max-w-6xl px-6 pt-14 sm:px-10 sm:pt-18">
 <div className="mb-8 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-2 text-[10px] tracking-[.22em] text-[#65765F]">PRODUCT SEARCH</p><h2 id="products-title" className="text-xl font-medium sm:text-2xl">「{query}」商品預覽</h2><p className="mt-2 text-xs text-muted-foreground">從各平台公開搜尋頁整理，直接比較圖片、價格與商品資訊。</p></div>{result&&<span className="text-xs text-muted-foreground">資料取得：{new Date(result.fetchedAt).toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Taipei"})} · 約 10 分鐘快取</span>}</div>
 {loading&&!result&&!error&&<div role="status"><p className="mb-5 flex items-center gap-2 text-sm text-[#65765F]"><LoaderCircle size={16} className="animate-spin"/>正在搜尋 PChome、momo、Yahoo 與飛比收錄的其他商城…</p><div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">{Array.from({length:10},(_,i)=><div key={i} className="animate-pulse"><div className="aspect-square rounded-lg bg-[#EAE5D9]"/><div className="mt-3 h-3 w-3/4 rounded bg-[#EAE5D9]"/><div className="mt-3 h-4 w-1/2 rounded bg-[#EAE5D9]"/></div>)}</div></div>}
 {error&&<div role="alert" className="rounded-lg border border-[#D9826C]/30 bg-[#D9826C]/5 p-5"><p className="mb-3 flex items-center gap-2 text-sm text-[#A05243]"><AlertCircle size={17}/>{error}</p><Button variant="outline" size="sm" onClick={()=>setRetry(n=>n+1)}><RefreshCw size={13}/>重新搜尋</Button></div>}
 {result&&<>
 <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><Button variant="outline" size="sm" aria-pressed={strict} onClick={()=>setStrict(v=>!v)} className={strict?"border-[#CFD6C7] bg-[#E8EDE4] text-[#65765F]":""}>{strict?"✓ ":""}只看本商品</Button><span className="text-xs text-muted-foreground">{strict?`已排除 ${excluded} 件配件、型號不符或款式未確認的商品；可關閉查看` : "顯示所有來源結果，可能包含配件與其他規格"}</span></div>
 <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-2" role="group" aria-label="商品來源篩選">{[{name:"全部",count:relevant.length},...shops].map(s=><Button key={s.name} size="sm" variant="outline" aria-pressed={source===s.name} className={source===s.name?"border-[#CFD6C7] bg-[#E8EDE4] text-[#65765F]":""} onClick={()=>setSource(s.name)}>{s.name} {s.count}</Button>)}</div><div className="flex flex-wrap gap-1" role="group" aria-label="商品排序">{["相關","價格低到高","價格高到低"].map(s=><Button key={s} size="sm" variant="ghost" aria-pressed={sort===s} className={sort===s?"bg-[#EEEAE1] text-foreground":""} onClick={()=>setSort(s)}>{s}</Button>)}</div></div>
 {result.sources.some(s=>s.status!=="ok")&&<p role="status" className="mb-4 text-xs leading-6 text-[#8D7050]">{result.sources.filter(s=>s.status!=="ok").map(s=>s.name+(s.status==="empty"?"：沒有可讀取的商品":"：暫時無法取得資料")).join("；")}。其他來源仍可正常瀏覽。</p>}
 <div aria-live="polite" className="mb-6 text-xs text-muted-foreground">顯示 {visible.length} 件商品 · 依商品名稱比對，仍請核對賣場規格</div>
 {visible.length?<div className="grid grid-cols-2 items-start gap-x-5 gap-y-12 sm:grid-cols-3 sm:gap-x-7 lg:grid-cols-4 xl:grid-cols-5">{visible.map(item=><article key={item.id} className="min-w-0"><ProductImage item={item}/><div className="px-1 pt-4"><p className="mb-1.5 text-[11px] text-[#65765F]">{item.platform}{item.via&&<span className="text-muted-foreground"> · 來自{item.via}</span>}</p>{/二手|中古|福利品|整新品/.test(item.title)&&<Badge className="mb-2 border-[#DDD4C5] bg-[#EEEAE1] text-[10px] text-[#78654D]">二手／福利品</Badge>}{item.matchNote&&<p className="mb-2 text-[11px] leading-5 text-[#8D7050]">{item.matchNote}</p>}<a href={item.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 text-sm leading-6 text-foreground hover:underline" title={item.title}>{item.title}</a><p className="mt-1.5 text-base font-medium tracking-wide">NT$ {item.price.toLocaleString("zh-TW")}</p>{item.seller&&<p className="mt-1 text-[11px] text-muted-foreground">{item.seller}</p>}{item.note&&<p className="mt-1.5 line-clamp-2 text-[11px] leading-5 text-muted-foreground">{item.note}</p>}</div></article>)}</div>:<div className="rounded-lg border border-dashed border-border p-10 text-center"><Search size={24} className="mx-auto mb-3 text-muted-foreground"/><p className="text-sm">{strict?"目前沒有可確認符合完整型號的商品":"沒有找到可顯示的商品"}</p><p className="mt-2 text-xs leading-6 text-muted-foreground">目前來源可能只傳回配件或混售多型號的賣場，不代表該商品不存在。可關閉「只看本商品」查看標示原因，或到下方平台搜尋。</p></div>}
 <div className="mt-12 flex flex-col items-center gap-3 text-xs text-muted-foreground" aria-live="polite">{moreError&&<p className="flex items-center gap-2 text-[#A05243]"><AlertCircle size={15}/>{moreError}</p>}{loading?<p className="flex items-center gap-2 text-[#65765F]"><LoaderCircle size={15} className="animate-spin"/>正在讀取更多商品…</p>:done?<p>已讀完目前能取得的商品，完整結果請到下方平台搜尋。</p>:<Button variant="outline" onClick={()=>{if(active.current)void load(result,page+1,page+1,active.current)}}>看更多商品 <ArrowDown size={14}/></Button>}</div>
 <p className="mt-12 border-t border-border pt-6 text-xs leading-6 text-muted-foreground">{result.disclaimer}</p>
 </>}
 </section>;
}
