const IA="https://archive.org/advancedsearch.php";
const COMMONS="https://commons.wikimedia.org/w/api.php";
const grid=$("movieGrid"),statusEl=$("status"),countEl=$("resultCount"),titleEl=$("sectionTitle"),playerLayer=$("playerLayer"),video=$("video");
let deferredInstall=null,currentQuery="",currentKind="all",currentPage=1,lastResults=[],activeItem=null;
const $=id=>document.getElementById(id);
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setStatus(s){statusEl.textContent=s;statusEl.hidden=false}
function readStore(k){try{return JSON.parse(localStorage.getItem(k)||"[]")}catch{return []}}
function writeStore(k,v){localStorage.setItem(k,JSON.stringify(v))}
function itemKey(d){return d.provider==="archive"?"ia:"+d.identifier:d.provider==="commons"?"commons:"+d.pageid:String(d.id)}
function isSaved(d){return readStore("xy_favs").some(x=>x.key===itemKey(d))}
function saveHistory(d){let a=readStore("xy_history").filter(x=>x.key!==itemKey(d));a.unshift({key:itemKey(d),title:d.title,year:d.year||"",provider:d.provider,url:d.url||"",identifier:d.identifier||"",pageid:d.pageid||0,license:d.license||"",poster:d.poster||"",kindLabel:d.kindLabel||"开放影像"});writeStore("xy_history",a.slice(0,80))}
function toggleFavorite(d){let a=readStore("xy_favs"),k=itemKey(d);if(a.some(x=>x.key===k))a=a.filter(x=>x.key!==k);else a.unshift({key:k,title:d.title,year:d.year||"",provider:d.provider,url:d.url||"",identifier:d.identifier||"",pageid:d.pageid||0,license:d.license||"",poster:d.poster||"",kindLabel:d.kindLabel||"开放影像"});writeStore("xy_favs",a);renderLocal()}
function localItem(x){return {...x,provider:x.provider||"archive"}}
function renderLocal(which="favs"){const a=readStore(which==="history"?"xy_history":"xy_favs").map(localItem);grid.innerHTML="";titleEl.textContent=which==="history"?"最近播放":"我的收藏";statusEl.hidden=!!a.length; if(!a.length)setStatus(which==="history"?"还没有播放记录。":"还没有收藏影片。");countEl.textContent=a.length+" 条";a.forEach(d=>grid.appendChild(makeCard(d)));lastResults=a}
function labelKind(kind){return ({all:"全部",movie:"电影",tv:"电视剧",variety:"综艺",animation:"动漫",documentary:"纪录片"})[kind]||"开放影像"}
function makeCard(d){
 const card=document.createElement("article");card.className="movie-card";
 const poster=d.poster||"";
 const tag=d.provider==="commons"?"维基共享资源":"Internet Archive";
 card.innerHTML='<div class="poster">'+(poster?'<img loading="lazy" src="'+esc(poster)+'" alt="">':'<span class="poster-fallback">▶</span>')+'<span class="license-tag">'+tag+'</span></div><div class="card-body"><div class="card-title">'+esc(d.title||"未命名")+'</div><div class="card-sub">'+esc(d.year||"年份未知")+' · '+esc(d.kindLabel||"开放影像")+'</div><span class="play-label">查看授权并尝试播放</span><button class="fav-btn" type="button">'+(isSaved(d)?"★ 已收藏":"☆ 收藏")+'</button></div>';
 const img=card.querySelector("img");if(img)img.onerror=()=>{img.remove();const f=document.createElement("span");f.className="poster-fallback";f.textContent="▶";card.querySelector(".poster").append(f)};
 card.querySelector(".fav-btn").onclick=e=>{e.stopPropagation();toggleFavorite(d);e.currentTarget.textContent=isSaved(d)?"★ 已收藏":"☆ 收藏"};
 card.onclick=()=>openItem(d);return card
}
function iaQuery(q,kind){
 const lic='(licenseurl:*publicdomain* OR licenseurl:*creativecommons.org*)';
 let base='mediatype:movies AND '+lic;
 if(kind==="documentary")base+=' AND subject:documentary';
 if(kind==="animation")base+=' AND (subject:animation OR subject:cartoon OR subject:anime)';
 if(kind==="variety")base+=' AND (subject:television OR subject:variety OR subject:performance)';
 if(kind==="tv")base+=' AND (subject:television OR subject:tv OR subject:series)';
 if(q){const clean=q.replace(/[+\\-&|!(){}\[\]^"~*?:\\/]/g," ").trim().replace(/\s+/g," ");if(clean)base+=' AND (title:('+clean+') OR description:('+clean+') OR subject:('+clean+'))'}
 return base
}
async function archiveSearch(q,kind,page){
 const params=new URLSearchParams({q:iaQuery(q,kind),fl:"identifier,title,year,creator,description,licenseurl,subject",rows:"40",page:String(page),output:"json",sort:"downloads desc"});
 const r=await fetch(IA+"?"+params);if(!r.ok)throw Error("Internet Archive 暂时无法访问（"+r.status+"）");
 const data=await r.json();return (data.response?.docs||[]).map(d=>({provider:"archive",identifier:d.identifier,title:Array.isArray(d.title)?d.title[0]:(d.title||d.identifier),year:d.year||"年份未知",poster:"https://archive.org/services/img/"+encodeURIComponent(d.identifier),kindLabel:labelKind(kind)==="全部"?"开放影视":labelKind(kind),license:d.licenseurl||"",url:"https://archive.org/details/"+encodeURIComponent(d.identifier)}))
}
async function commonsSearch(q,kind,page){
 let term=q||"public domain film";
 if(kind==="animation")term+=" animation";
 if(kind==="documentary")term+=" documentary";
 if(kind==="variety")term+=" performance";
 if(kind==="tv")term+=" television";
 const params=new URLSearchParams({action:"query",format:"json",formatversion:"2",origin:"*",generator:"search",gsrsearch:"filemime:video/mp4 "+term,gsrnamespace:"6",gsrlimit:"30",gsroffset:String((page-1)*30),prop:"imageinfo",iiprop:"url|extmetadata",iiurlwidth:"420"});
 const r=await fetch(COMMONS+"?"+params);if(!r.ok)throw Error("Wikimedia Commons 暂时无法访问（"+r.status+"）");
 const data=await r.json();return (data.query?.pages||[]).map(p=>{const ii=p.imageinfo?.[0]||{},m=ii.extmetadata||{},license=m.LicenseShortName?.value||m.UsageTerms?.value||"",author=m.Artist?.value||"",desc=m.ImageDescription?.value||"";return {provider:"commons",pageid:p.pageid,title:(p.title||"").replace(/^File:/,"").replace(/\.[^.]+$/,"").replace(/_/g," "),year:"开放影像",poster:ii.thumburl||"",url:ii.descriptionurl||("https://commons.wikimedia.org/wiki/"+encodeURIComponent(p.title)),videoUrl:ii.url||"",license,author,description:desc,kindLabel:"开放视频"}}).filter(x=>x.videoUrl&&/^(CC0|CC BY|CC BY-SA|Public domain|公有领域)/i.test(x.license))
}
async function searchMovies(q,label,kind="all",page=1){
 currentQuery=q;currentKind=kind;currentPage=page;grid.innerHTML="";countEl.textContent="";titleEl.textContent=label||"搜索结果";setStatus("正在搜索免费公开影视资源…");
 const jobs=[archiveSearch(q,kind,page).then(data=>({type:"archive",data})).catch(e=>({type:"error",error:e.message})),commonsSearch(q,kind,page).then(data=>({type:"commons",data})).catch(e=>({type:"error",error:e.message}))];
 const settled=await Promise.all(jobs),ar=settled.find(x=>x.type==="archive")?.data||[],co=settled.find(x=>x.type==="commons")?.data||[];
 const seen=new Set();lastResults=[...ar,...co].filter(x=>{const k=(x.title||"").toLowerCase();if(seen.has(k))return false;seen.add(k);return true});
 if(!lastResults.length){const errs=settled.filter(x=>x.error).map(x=>x.error);setStatus(errs.length?"暂时没有搜到结果。"+errs.join("；"):"没有找到符合当前授权筛选的结果。可尝试英文原名、简称或更宽泛的关键词。");return}
 statusEl.hidden=true;countEl.textContent="本页 "+lastResults.length+" 条";lastResults.forEach(d=>grid.appendChild(makeCard(d)));
}
async function openItem(d){
 activeItem=d;saveHistory(d);playerLayer.hidden=false;document.body.style.overflow="hidden";
 $("playerTitle").textContent=d.title;$("detailTitle").textContent=d.title;$("detailMeta").textContent=(d.year||"年份未知")+" · "+(d.kindLabel||"开放影视")+" · "+(d.provider==="commons"?"Wikimedia Commons":"Internet Archive");
 $("detailDesc").textContent=d.description?d.description.replace(/<[^>]*>/g," ").slice(0,700):"正在核验来源信息…";
 $("sourceLink").href=d.url||("https://archive.org/details/"+encodeURIComponent(d.identifier||""));$("sourceLink").textContent="查看原始来源与授权信息 ↗";
 $("favoriteBtn").textContent=isSaved(d)?"★ 已收藏":"☆ 收藏";$("favoriteBtn").onclick=()=>{$("favoriteBtn").textContent=toggleFavoriteAndLabel(d)};
 $("playStatus").textContent="正在确认授权信息和视频文件…";video.pause();video.removeAttribute("src");video.load();
 try{
  let src="",lic=d.license||"",description=d.description||"";
  if(d.provider==="commons"){
   src=d.videoUrl;
   if(!src||! /^(CC0|CC BY|CC BY-SA|Public domain|公有领域)/i.test(lic))throw Error("未能确认该文件符合当前开放授权筛选。");
  }else{
   const r=await fetch("https://archive.org/metadata/"+encodeURIComponent(d.identifier));if(!r.ok)throw Error("无法读取 Internet Archive 文件信息");const m=await r.json();lic=m.metadata?.licenseurl||lic;description=m.metadata?.description||description;
   if(!/publicdomain|creativecommons\.org\/licenses/i.test(lic))throw Error("该条目的授权标记无法确认，不提供直接播放。");
   const fs=(m.files||[]).filter(f=>f.name&&/\.(mp4|webm|ogv)$/i.test(f.name)&&!f.private&&Number(f.size||0)>0).sort((a,b)=>Number(b.size||0)-Number(a.size||0));
   if(!fs.length)throw Error("未找到 MP4、WebM 或 OGV 视频文件。");
   const f=fs[0];src="https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+f.name.split("/").map(encodeURIComponent).join("/");
  }
  video.src=src;video.load();video.play().catch(()=>{});$("detailDesc").textContent=String(description||"暂无简介").replace(/<[^>]*>/g," ").slice(0,700);$("detailMeta").textContent=(d.year||"年份未知")+" · "+(d.kindLabel||"开放影视")+" · 授权："+lic;$("playStatus").textContent="已找到视频地址。若无法播放，可能是格式、跨域或源站访问限制，可打开原始来源查看。";
 }catch(e){$("detailDesc").textContent=e.message;$("playStatus").textContent="未能确认可直接播放的文件。请查看原始来源和授权说明。"}
}
function toggleFavoriteAndLabel(d){toggleFavorite(d);return isSaved(d)?"★ 已收藏":"☆ 收藏"}
function closePlayer(){video.pause();video.removeAttribute("src");video.load();playerLayer.hidden=true;document.body.style.overflow=""}
$("closePlayer").onclick=closePlayer;
$("searchForm").onsubmit=e=>{e.preventDefault();const q=$("searchInput").value.trim();searchMovies(q,q?"搜索："+q:"精选开放影视",currentKind,1)};
document.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{document.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");searchMovies($("searchInput").value.trim(),b.textContent+" · 搜索结果",b.dataset.kind||"all",1)});
$("favoritesBtn").onclick=()=>renderLocal("favs");$("historyBtn").onclick=()=>renderLocal("history");$("homeBtn").onclick=()=>searchMovies("","精选开放影视","all",1);
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;const b=$("installBtn");b.hidden=false;b.onclick=async()=>{deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;b.hidden=true}});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
searchMovies("","精选开放影视","all",1);