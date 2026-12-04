const IA="https://archive.org/advancedsearch.php",TMDB="https://api.themoviedb.org/3",IMG="https://image.tmdb.org/t/p/w500";
const grid=document.getElementById("movieGrid"),statusEl=document.getElementById("status"),countEl=document.getElementById("resultCount"),titleEl=document.getElementById("sectionTitle"),playerLayer=document.getElementById("playerLayer"),video=document.getElementById("video");
let deferredInstall=null,currentQuery="",currentKind="all",currentPage=1,lastResults=[];
const kinds={all:"全部",movie:"电影",tv:"电视剧",animation:"动漫",documentary:"纪录片",variety:"综艺"};
const $=id=>document.getElementById(id);
const key=()=>localStorage.getItem("tmdb_v4_key")||"";
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setStatus(s){statusEl.textContent=s;statusEl.hidden=false}
function setKey(){const old=key();const v=prompt("请输入你自己的 TMDB API Read Access Token。可暂时取消，继续使用开放影视搜索。密钥只保存在本机，不要发给别人。",old);if(v===null)return;if(v.trim())localStorage.setItem("tmdb_v4_key",v.trim());else localStorage.removeItem("tmdb_v4_key");searchMovies(currentQuery,titleEl.textContent,currentKind,1)}
function posterUrl(path){return path?IMG+path:""}
function tmdbTitle(d){return d.title||d.name||d.original_title||d.original_name||"未命名"}
function tmdbYear(d){return (d.release_date||d.first_air_date||"").slice(0,4)||"年份未知"}
function kindLabel(d){if(d.media_type==="tv")return "电视剧";if(d.media_type==="movie")return "电影";return "开放影像"}
function makeCard(d){
 const card=document.createElement("article");card.className="movie-card";
 const title=d.title||d.name||"未命名",year=d.year||tmdbYear(d),poster=d.poster||("https://archive.org/services/img/"+encodeURIComponent(d.identifier||""));
 const tag=d.provider==="tmdb"?"影片资料":"开放资源";
 card.innerHTML='<div class="poster">'+(poster?'<img loading="lazy" src="'+esc(poster)+'" alt="">':'<span class="poster-fallback">▶</span>')+'<span class="license-tag">'+tag+'</span></div><div class="card-body"><div class="card-title">'+esc(title)+'</div><div class="card-sub">'+esc(year)+' · '+esc(d.kindLabel||"影视")+'</div><span class="play-label">'+(d.provider==="tmdb"?"查看详情 / 合法观看渠道":"检查可播放文件")+'</span></div>';
 const img=card.querySelector("img");if(img)img.onerror=()=>{img.remove();const f=document.createElement("span");f.className="poster-fallback";f.textContent="▶";card.querySelector(".poster").append(f)};
 card.onclick=()=>d.provider==="tmdb"?openTmdb(d):openArchive(d);return card
}
async function tmdbSearch(q,page){
 const token=key();if(!token||!q)return [];
 const url=new URL(TMDB+(q?"/search/multi":"/trending/all/week"));if(q)url.searchParams.set("query",q);url.searchParams.set("language","zh-CN");url.searchParams.set("page",String(page));url.searchParams.set("include_adult","false");
 const r=await fetch(url,{headers:{Authorization:"Bearer "+token,accept:"application/json"}});if(!r.ok)throw Error("TMDB 搜索失败（HTTP "+r.status+"）");
 const data=await r.json();return (data.results||[]).filter(x=>["movie","tv"].includes(x.media_type)).map(x=>({...x,provider:"tmdb",title:tmdbTitle(x),year:tmdbYear(x),poster:posterUrl(x.poster_path),kindLabel:kindLabel(x)}))
}
function iaQuery(q,kind){
 const license='(licenseurl:*publicdomain* OR licenseurl:*creativecommons.org*)';
 let media='mediatype:movies';
 if(kind==="documentary")return media+" AND "+license+" AND subject:documentary";
 if(kind==="animation")return media+" AND "+license+" AND (subject:animation OR subject:cartoon OR subject:anime)";
 if(kind==="variety")return media+" AND "+license+" AND (subject:television OR subject:variety OR subject:performance)";
 if(!q)return media+" AND "+license;
 const clean=q.replace(/[+\\-&|!(){}\[\]^"~*?:\\/]/g," ").trim().replace(/\s+/g," ");
 return media+" AND "+license+" AND (title:("+clean+") OR description:("+clean+") OR subject:("+clean+"))"
}
async function archiveSearch(q,kind,page){
 const params=new URLSearchParams({q:iaQuery(q,kind),fl:"identifier,title,year,creator,description,licenseurl,subject",rows:"36",page:String(page),output:"json",sort:"downloads desc"});
 const r=await fetch(IA+"?"+params);if(!r.ok)throw Error("开放影视目录暂时无法访问（HTTP "+r.status+"）");
 const data=await r.json();return (data.response?.docs||[]).map(d=>({provider:"archive",identifier:d.identifier,title:Array.isArray(d.title)?d.title[0]:(d.title||d.identifier),year:d.year||"年份未知",poster:"https://archive.org/services/img/"+encodeURIComponent(d.identifier),kindLabel:"开放影视",license:d.licenseurl||""}))
}
async function searchMovies(q,label,kind="all",page=1){
 currentQuery=q;currentKind=kind;currentPage=page;grid.innerHTML="";countEl.textContent="";titleEl.textContent=label||"搜索结果";setStatus("正在搜索影片资料与开放播放资源…");
 const jobs=[];if(key()&&q)jobs.push(tmdbSearch(q,page).then(x=>({type:"tmdb",data:x})).catch(e=>({type:"error",error:e.message})));
 if(kind==="all"||kind==="animation"||kind==="documentary"||kind==="variety"||!key())jobs.push(archiveSearch(q,kind,page).then(x=>({type:"archive",data:x})).catch(e=>({type:"error",error:e.message})));
 const settled=await Promise.all(jobs);const tm=settled.find(x=>x.type==="tmdb")?.data||[],ar=settled.find(x=>x.type==="archive")?.data||[];
 const seen=new Set();lastResults=[...tm,...ar].filter(x=>{const k=(x.title||"").toLowerCase();if(seen.has(k))return false;seen.add(k);return true});
 if(!lastResults.length){const errs=settled.filter(x=>x.error).map(x=>x.error);setStatus(errs.length?errs.join("；"):"没有找到结果。可以尝试原名、中文别名或更短关键词。");return}
 statusEl.hidden=true;countEl.textContent="本页 "+lastResults.length+" 条";
 lastResults.forEach(d=>grid.appendChild(makeCard(d)));
 if(!key()&&q){const n=document.createElement("div");n.className="notice";n.innerHTML='<div>ⓘ</div><div><strong>想要更大的电影/剧集目录？</strong><p>设置 TMDB API Token 后，可检索大量电影与电视剧资料；未设置时仅检索开放影视档案。TMDB 提供资料和观看渠道信息，不提供影片视频流。</p></div>';grid.after(n)}
}
async function openTmdb(d){
 playerLayer.hidden=false;document.body.style.overflow="hidden";$("playerTitle").textContent=d.title;$("detailTitle").textContent=d.title;
 $("detailMeta").textContent=d.year+" · "+(d.media_type==="tv"?"电视剧":"电影")+" · TMDB 影片资料";
 $("detailDesc").textContent=d.overview||"暂无中文简介。可进入 TMDB 查看影片详情。";
 $("sourceLink").href="https://www.themoviedb.org/"+(d.media_type==="tv"?"tv/":"movie/")+d.id;$("sourceLink").textContent="打开 TMDB 影片资料 ↗";
 $("playStatus").textContent="此条目是影片资料，不代表存在免费在线播放源。正在查询公开的正版观看渠道…";
 const token=key();if(!token){$("playStatus").textContent="尚未设置 TMDB Token。点击顶部“目录设置”可配置；当前不能确认此片的合法播放渠道。";return}
 try{const url=TMDB+"/"+(d.media_type==="tv"?"tv/":"movie/")+d.id+"/watch/providers";const r=await fetch(url,{headers:{Authorization:"Bearer "+token}});if(!r.ok)throw Error("观看渠道暂时无法读取");const data=await r.json(),region=data.results?.CN||data.results?.US,providers=region?.flatrate||[],free=region?.free||[],ads=region?.ads||[];const all=[...free,...ads,...providers];$("playStatus").textContent=all.length?"已找到可能的正版观看平台："+all.map(x=>x.provider_name).join("、")+"。点击上方 TMDB 页面查看平台详情；平台是否免费及是否可在你所在地区播放，以平台页面为准。":"当前地区没有查到可确认的免费/订阅观看渠道。可打开 TMDB 页面查看其他地区信息。"}catch(e){$("playStatus").textContent=e.message+"。可先查看 TMDB 影片资料页。"}
}
async function openArchive(d){
 playerLayer.hidden=false;document.body.style.overflow="hidden";$("playerTitle").textContent=d.title;$("detailTitle").textContent=d.title;$("detailDesc").textContent="正在核验授权信息与视频文件…";$("detailMeta").textContent=d.year+" · Internet Archive";
 $("sourceLink").href="https://archive.org/details/"+encodeURIComponent(d.identifier);$("sourceLink").textContent="查看原始来源与授权说明 ↗";$("playStatus").textContent="正在检查可直接播放的文件…";
 video.pause();video.removeAttribute("src");video.load();
 try{const r=await fetch("https://archive.org/metadata/"+encodeURIComponent(d.identifier));if(!r.ok)throw Error("无法读取视频文件信息");const m=await r.json(),lic=m.metadata?.licenseurl||d.license||"";
 if(!/publicdomain|creativecommons\.org\/licenses/i.test(lic)){throw Error("该条目的授权标记无法确认，为避免侵权，不提供直接播放。请打开原始来源核验。")}
 const fs=(m.files||[]).filter(f=>f.name&&/\.(mp4|webm|ogv)$/i.test(f.name)&&!f.private&&Number(f.size||0)>0).sort((a,b)=>Number(b.size||0)-Number(a.size||0));
 if(!fs.length)throw Error("没有找到可直接播放的视频文件");
 const f=fs[0];video.src="https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+f.name.split("/").map(encodeURIComponent).join("/");
 video.load();video.play().catch(()=>{});$("detailDesc").textContent=String(m.metadata?.description||"暂无简介").replace(/<[^>]*>/g," ").slice(0,700);
 $("detailMeta").textContent=d.year+" · "+(f.format||"视频文件")+" · 授权标记："+lic;$("playStatus").textContent="已找到视频文件。授权信息来自来源站元数据，仍建议查看原始页面核验。"
 }catch(e){$("detailDesc").textContent=e.message;$("playStatus").textContent="当前不能确认此条目可合法直接播放。你可以查看原始来源页面及其授权说明。"}
}
function closePlayer(){video.pause();video.removeAttribute("src");video.load();playerLayer.hidden=true;document.body.style.overflow=""}
$("closePlayer").onclick=closePlayer;$("settingsBtn").onclick=setKey;
$("searchForm").onsubmit=e=>{e.preventDefault();const q=$("searchInput").value.trim();searchMovies(q,q?"搜索："+q:"精选开放影视",currentKind,1)};
document.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{document.querySelectorAll(".chip").forEach(x=>x.classList.remove("active"));b.classList.add("active");const k=b.dataset.kind||"all";searchMovies($("searchInput").value.trim(),b.textContent+" · 搜索结果",k,1)});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;const b=$("installBtn");b.hidden=false;b.onclick=async()=>{deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;b.hidden=true}});
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
searchMovies("","精选开放影视","all",1);