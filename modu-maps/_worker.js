// 魔都世界官网镜像入口（Cloudflare Pages，免费 pages.dev）
// 用途：workers.dev 在国内普通网络可能 DNS 污染打不开时，玩家不开代理也能开官网下载。
// 原理：Pages 边缘服务端转发到官网源站 modu.kuadeng.workers.dev，主页/公告/统计/试玩/资产
// 与官网实时同版；下载走官网 /download 自动选最快路线（国内镜像/海外直链），设备校验与计数不变。
// 完整版官网入口：全路径转发源站，后台/公告/试玩/下载/统计/接口全带；后台仍只认728邮箱+dev进入码，未登录不暴露数据。
const ORIGIN = 'https://modu.kuadeng.workers.dev';
const DL = {
  windows: 'https://github.com/kuadeng520-tech/kuadeng520-tech.github.io/releases/download/modu-native-v1.0/modu-world-windows-setup-v186.exe',
  android: 'https://github.com/kuadeng520-tech/kuadeng520-tech.github.io/releases/download/modu-native-v1.0/modu-world-android.apk',
  linux: 'https://github.com/kuadeng520-tech/kuadeng520-tech.github.io/releases/download/modu-native-v1.0/modu-world-linux-x86_64.tar.gz',
};


const SEO_HEAD = `<meta name="description" content="魔都世界官方网站：江湾之城 142.4 平方公里开放世界城市模拟生活游戏，作者夸灯。Windows 版免费下载，江湾明珠塔、雪山、桃花林、海边乐园全图开放探索。">
<meta name="keywords" content="魔都世界,魔都世界官网,魔都世界下载,江湾之城,开放世界,城市模拟生活游戏,夸灯">
<meta name="robots" content="index,follow">
<link rel="canonical" href="https://modu-world.pages.dev/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="魔都世界">
<meta property="og:title" content="魔都世界（江湾之城）官方网站">
<meta property="og:description" content="142.4 平方公里开放世界城市模拟生活游戏，作者夸灯，免费下载。">
<meta property="og:url" content="https://modu-world.pages.dev/">
<meta property="og:image" content="https://modu-world.pages.dev/assets/website-bg.png">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"VideoGame","name":"魔都世界","alternateName":"魔都·江湾之城","url":"https://modu-world.pages.dev/","author":{"@type":"Person","name":"夸灯"},"genre":"城市模拟生活","gamePlatform":"Windows","description":"142.4 平方公里开放世界城市模拟生活游戏"}</script>`;
const LAYOUT_CSS = `<style>
.seo-intro{position:relative;z-index:1;max-width:880px;margin:10px auto 14px;padding:10px 20px 4px;text-align:center;font-size:13px;line-height:1.9;opacity:.92}
.seo-intro h2{font-size:15px;letter-spacing:.2em}
@media(max-width:768px),(max-height:900px){
html,body{height:auto!important;min-height:100dvh;overflow-x:hidden!important;overflow-y:auto!important}
body{display:block!important}
main{flex:none!important;justify-content:flex-start!important;padding-top:6px!important}
.title{width:min(92vw,560px)!important;max-height:24dvh!important;object-fit:contain!important}
.seo-intro{position:static!important;margin:14px auto 20px!important;padding:12px 20px!important}
footer{position:static!important}
}
</style>`;
const SEO_INTRO = `<section class="seo-intro" aria-label="魔都世界游戏介绍"><h2>魔都世界 · 江湾之城</h2><p>《魔都世界》是夸灯个人创作的开放世界城市模拟生活游戏，地图「魔都·江湾之城」可活动范围 142.4 平方公里，从江湾明珠塔、江湾老街、岚湾金融区，到雪山、桃花林与海边乐园，全图开放探索。玩家在城里生活、工作、开车、买房，体验完整的城市人生。官网提供 Windows 版免费下载，不开代理即可打开官网与下载。</p></section>`;

const RICH_CSS = `<style>
.rich{position:relative;z-index:1;max-width:1080px;margin:0 auto;padding:8px 18px 30px}
.rich h2{font-size:22px;letter-spacing:.25em;text-align:center;margin:34px 0 16px;color:#dff3ff;text-shadow:0 2px 14px #000}
.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.shots figure{margin:0;border-radius:18px;overflow:hidden;border:1px solid rgba(190,235,255,.55);box-shadow:0 16px 40px rgba(0,0,0,.45)}
.shots img{width:100%;display:block;aspect-ratio:16/9;object-fit:cover}
.shots figcaption{padding:8px 12px;font-size:13px;background:rgba(4,20,44,.65);text-align:center}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
.card{border-radius:20px;padding:18px;border:1px solid rgba(190,235,255,.5);background:linear-gradient(145deg,rgba(190,230,255,.16),rgba(8,28,58,.42));backdrop-filter:blur(14px)}
.card h3{font-size:16px;margin-bottom:8px;color:#ffe9a8}
.card p,.rich .txt{font-size:14px;line-height:1.9;color:#eaf6ff}
.rich .txt{max-width:880px;margin:0 auto;text-align:center}
.faq{max-width:880px;margin:0 auto}
.faq details{border:1px solid rgba(190,235,255,.45);border-radius:16px;padding:12px 16px;margin:10px 0;background:rgba(4,20,44,.5)}
.faq summary{cursor:pointer;font-weight:700}
.faq p{margin-top:8px;font-size:14px;line-height:1.9}
.rich footer{text-align:center;font-size:13px;line-height:2;opacity:.9;margin-top:36px}
</style>`;
const RICH = `<div class="rich">
<h2 id="video" data-i18n="video">实机视频</h2><div class="shots">
<figure><video src="assets/video1.mp4" poster="assets/poster1.webp" controls preload="none" playsinline style="width:100%;display:block;aspect-ratio:16/9;background:#04101f"></video><figcaption>江湾之城 · 实机漫游</figcaption></figure>
<figure><video src="assets/video2.mp4" poster="assets/poster2.webp" controls preload="none" playsinline style="width:100%;display:block;aspect-ratio:16/9;background:#04101f"></video><figcaption>江湾之城 · 城市风光</figcaption></figure></div>
<h2 data-i18n="shots">游戏截图</h2><div class="shots">
<figure><img src="assets/shot1.webp" alt="江湾明珠塔江边" loading="lazy"><figcaption>江湾明珠塔 · 江边</figcaption></figure>
<figure><img src="assets/shot2.webp" alt="江湾之城城市全景" loading="lazy"><figcaption>江湾之城 · 城市全景</figcaption></figure>
<figure><img src="assets/shot3.webp" alt="桃花林与雪山" loading="lazy"><figcaption>桃花林 · 雪山</figcaption></figure>
<figure><img src="assets/shot4.webp" alt="海边乐园与夜景" loading="lazy"><figcaption>海边乐园 · 夜景灯火</figcaption></figure></div>
<h2 data-i18n="play">玩法介绍</h2><div class="cards">
<div class="card"><h3>城市生活</h3><p>在江湾之城安家落户，租房起步，慢慢拥有自己的房子，体验完整的城市人生。</p></div>
<div class="card"><h3>工作赚钱</h3><p>接任务、做工作赚魔都币，从外卖电动车起步，一步步改善生活。</p></div>
<div class="card"><h3>开车出行</h3><p>摩托车、电动车、汽车、公交、轮渡，42 类载具全城自由驾驶。</p></div>
<div class="card"><h3>买房安家</h3><p>全城房产可购买，家具可移动旋转，把家布置成自己喜欢的样子。</p></div>
<div class="card"><h3>美景打卡</h3><p>桃花林、花海、主题公园、海边娱乐，120 个打卡点等你探索。</p></div></div>
<h2 id="map" data-i18n="map">地图区域</h2><p class="txt">地图「魔都·江湾之城」可活动范围 142.4 平方公里。中心是魔心区，江湾明珠塔、岚湾金融区、江湾老街隔江相望；外围山水乡村与城市组团穿插，雪山、桃花林、海边乐园全图开放，不逐区解锁，想去哪就去哪。</p>
<h2>角色与载具</h2><p class="txt">60 位人物、42 类载具，服装店可换装，头像框可收集。左边驾驶位、右边乘客门，F 上车、E 启动引擎，操作简单直接。</p>
<h2>更新日志</h2><p class="txt">最新公告与版本内容见页面上方「更新公告」。已下载玩家走游戏内更新，新玩家官网下载即最新版。</p>
<h2 id="faq" data-i18n="faq">常见问题</h2><div class="faq">
<details><summary>游戏免费吗？</summary><p>免费。非商用免费游戏，前 1000 名注册送摩托车 + 20,000 魔都币，普通开局外卖电动车 + 2,000 魔都币。</p></details>
<details><summary>不开代理能打开和下载吗？</summary><p>能。官网与下载走国内镜像路线，国内流量即可打开官网与下载。</p></details>
<details><summary>手机能玩吗？</summary><p>Android 版暂未开放，Linux 版暂未开放，现开放 Windows 版。开放后官网会同步更新。</p></details>
<details><summary>存档会丢吗？</summary><p>一号一固定存档，用户名就是游戏名字，更新覆盖安装不用卸载，存档不丢。</p></details>
<details><summary>怎么登录？</summary><p>注册与登录在游戏里完成，邮箱验证码登录，不用记密码。</p></details></div>
<h2 id="worldmap">世界地图 · 江湾之城</h2>
<p class="txt">游戏地图册共 27 幅，先展全景与十五大区 6 幅（卫星 / 二维 / 三维）。全图 142.4 平方公里 · 15 区 · 魔心区 3.8 平方公里按实际城市来。拖动、滚轮或双指缩放查看。</p>
<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:10px 0"><button class="btn mapBtn" type="button" data-map="1">江湾之城全景 · 卫星风格</button><button class="btn mapBtn" type="button" data-map="2">江湾之城全景 · 二维平面</button><button class="btn mapBtn" type="button" data-map="3">江湾之城全景 · 三维俯瞰</button><button class="btn mapBtn" type="button" data-map="4">十五大区 · 卫星风格</button><button class="btn mapBtn" type="button" data-map="5">十五大区 · 二维平面</button><button class="btn mapBtn" type="button" data-map="6">十五大区 · 三维俯瞰</button></div>
<div id="mapBox" style="position:relative;overflow:hidden;border-radius:22px;border:1px solid rgba(190,235,255,.55);height:min(70vh,560px);background:#0a2a4d;cursor:grab;touch-action:none">
<img id="mapImg" src="assets/map2.webp" alt="江湾之城全景地图" draggable="false" style="width:100%;height:100%;object-fit:contain;transform-origin:center;user-select:none">
<div id="mapCap" style="position:absolute;left:12px;bottom:12px;background:rgba(4,20,44,.72);border:1px solid rgba(170,225,255,.5);border-radius:999px;padding:6px 14px;font-size:13px">江湾之城全景 · 二维平面 · 地图册 02/27</div></div>
<script>(function(){var box=document.getElementById('mapBox'),img=document.getElementById('mapImg'),cap=document.getElementById('mapCap'),scale=1,x=0,y=0,drag=null,pinch=0;
var names=['江湾之城全景 · 卫星风格', '江湾之城全景 · 二维平面', '江湾之城全景 · 三维俯瞰', '十五大区 · 卫星风格', '十五大区 · 二维平面', '十五大区 · 三维俯瞰'];
function apply(){img.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';}
document.querySelectorAll('.mapBtn').forEach(function(b){b.onclick=function(){img.src='assets/map'+b.dataset.map+'.webp';cap.textContent=names[b.dataset.map-1]+' · 地图册 0'+b.dataset.map+'/27';scale=1;x=0;y=0;apply();};});
box.addEventListener('wheel',function(e){e.preventDefault();scale=Math.min(4,Math.max(1,scale+(e.deltaY<0?.2:-.2)));apply();},{passive:false});
box.addEventListener('pointerdown',function(e){drag={x:e.clientX-x,y:e.clientY-y};});
box.addEventListener('pointermove',function(e){if(drag){x=e.clientX-drag.x;y=e.clientY-drag.y;apply();}});
box.addEventListener('pointerup',function(){drag=null;});box.addEventListener('pointercancel',function(){drag=null;});
box.addEventListener('touchmove',function(e){if(e.touches.length===2){e.preventDefault();var d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);if(pinch)scale=Math.min(4,Math.max(1,scale*d/pinch));pinch=d;apply();}},{passive:false});
box.addEventListener('touchend',function(){pinch=0;});})();</script>
<h2 id="account">账号登录</h2>
<div class="card" style="max-width:520px;margin:0 auto;text-align:center">
<p>邮箱验证码登录，与游戏同一账号，不用密码。</p>
<input id="loginEmail" type="email" placeholder="邮箱" style="width:90%;padding:12px;border-radius:12px;border:1px solid rgba(190,235,255,.6);background:rgba(4,20,44,.6);color:#fff;margin:8px 0">
<input id="loginCode" inputmode="numeric" placeholder="验证码" style="width:90%;padding:12px;border-radius:12px;border:1px solid rgba(190,235,255,.6);background:rgba(4,20,44,.6);color:#fff;margin:8px 0">
<div><button class="btn" id="sendCodeBtn" type="button">发送验证码</button> <button class="btn" id="loginBtn" type="button">登录</button></div>
<p id="loginMsg" style="margin-top:10px"></p><div id="accountInfo"></div></div>
<script>
async function post(u,b){var r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return r.json().catch(()=>({}));}
document.getElementById('sendCodeBtn').onclick=async function(){var e=document.getElementById('loginEmail').value;var d=await post('/api/code',{email:e});document.getElementById('loginMsg').textContent=d.ok?'验证码已发送，5 分钟内有效':'发送失败，接口暂未同步，请在游戏内登录';};
document.getElementById('loginBtn').onclick=async function(){var e=document.getElementById('loginEmail').value,c=document.getElementById('loginCode').value;var d=await post('/api/login',{email:e,code:c});
if(d.ok&&d.session_token){localStorage.setItem('modu-token',d.session_token);localStorage.setItem('modu-email',e);var u=d.user||{};document.getElementById('loginMsg').textContent='登录成功';document.getElementById('accountInfo').innerHTML='<p>用户名：'+esc(u.username||'暂未同步')+'<br>ID：'+esc(u.account_id||'暂未同步')+'<br>魔都币：'+esc((d.save&&d.save.cash!=null)?d.save.cash:'暂未同步')+'</p>';loadPosts();}
else document.getElementById('loginMsg').textContent='登录失败：'+(d.error||'请检查验证码');};
function esc(v){return String(v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
</script>
<h2 id="chars">角色图鉴</h2><p class="txt">60 位人物：6 位主角与 54 位城市居民，服装店可换装，头像框 16 款可收集。</p>
<h2 id="vehicles">载具图鉴</h2><p class="txt">42 类载具：电动车、摩托车、汽车、公交、轮渡等，全城自由驾驶。</p>
<h2 id="news">玩家动态</h2><p class="txt" id="playerNews">正在读取最新公告与奖励名额…</p>
<script>fetch('/api/announcement').then(r=>r.json()).then(d=>{document.getElementById('playerNews').textContent=(d&&d.title)?('最新公告：'+d.title):'暂无玩家动态';}).catch(()=>{document.getElementById('playerNews').textContent='暂无玩家动态（接口暂时读不到）';});</script>
<h2 id="log">更新日志</h2><p class="txt">最新版本与公告见页面上方「更新公告」，已下载玩家走游戏内更新。</p>
<h2 id="download">下载与配置</h2><p class="txt">Windows 版免费下载，Android / Linux 暂未开放。建议配置：16GB 内存、独立显卡、预留 6GB 以上硬盘空间；8GB 内存可流畅档运行。</p>
<h2 id="community">玩家社区</h2>
<div class="card" style="max-width:760px;margin:0 auto">
<p>登录后可发动态、评论、点赞；未登录只能看。违规动态可举报，后台审核下架。</p>
<textarea id="postText" placeholder="分享你在江湾之城的故事…" style="width:96%;min-height:70px;padding:12px;border-radius:12px;border:1px solid rgba(190,235,255,.6);background:rgba(4,20,44,.6);color:#fff"></textarea>
<div><button class="btn" id="postBtn" type="button">发动态</button></div>
<div id="postList" style="text-align:left;margin-top:12px">正在读取动态…</div></div>
<h2 id="feedback">玩家反馈</h2>
<div class="card" style="max-width:760px;margin:0 auto">
<textarea id="fbText" placeholder="建议或问题，登录后提交，后台查看处理" style="width:96%;min-height:60px;padding:12px;border-radius:12px;border:1px solid rgba(190,235,255,.6);background:rgba(4,20,44,.6);color:#fff"></textarea>
<div><button class="btn" id="fbBtn" type="button">提交反馈</button></div><p id="fbMsg"></p></div>
<script>
function tok(){return localStorage.getItem('modu-token')||'';}
async function loadPosts(){try{var r=await fetch('/api/posts');var d=await r.json();var list=(d&&d.posts)||[];
document.getElementById('postList').innerHTML=list.length?list.map(function(p){return '<div style="border-top:1px solid rgba(190,235,255,.3);padding:10px 0"><b>'+esc(p.username||'玩家')+'</b> <span style="opacity:.7;font-size:12px">'+new Date(p.created*1000).toLocaleString()+'</span><p>'+esc(p.text)+'</p><button class="btn" onclick="likePost('+p.id+')">点赞 '+(p.likes||0)+'</button> <button class="btn" onclick="toggleComments('+p.id+')">评论 '+(p.comments||0)+'</button> <button class="btn" onclick="reportPost('+p.id+')">举报</button><div id="cm'+p.id+'" style="display:none;margin-top:8px"></div></div>';}).join(''):'暂无动态，来发第一条吧';}
catch(e){document.getElementById('postList').textContent='暂无动态（接口暂时读不到）';}}
window.likePost=async function(id){var d=await post('/api/posts/like',{id:id,session_token:tok()});if(!d.ok)alert(d.error||'请先登录');loadPosts();};
window.reportPost=async function(id){var d=await post('/api/posts/report',{id:id,session_token:tok()});alert(d.ok?'已举报，后台会审核':(d.error||'请先登录'));};
window.toggleComments=async function(id){var box=document.getElementById('cm'+id);if(box.style.display!=='none'){box.style.display='none';return;}
var r=await fetch('/api/posts/comments?post_id='+id);var d=await r.json();var list=(d&&d.comments)||[];
box.innerHTML=list.map(function(c){return '<p style="margin:6px 0"><b>'+esc(c.username||'玩家')+'</b>：'+esc(c.text)+'</p>';}).join('')+'<div style="display:flex;gap:8px;margin-top:8px"><input id="ci'+id+'" placeholder="写评论…" style="flex:1;padding:10px;border-radius:12px;border:1px solid rgba(190,235,255,.6);background:rgba(4,20,44,.6);color:#fff"><button class="btn" onclick="sendComment('+id+')">发送</button></div>';
box.style.display='block';};
window.sendComment=async function(id){var t=document.getElementById('ci'+id).value;var d=await post('/api/posts/comment',{post_id:id,text:t,session_token:tok()});if(d.ok){loadPosts();}else alert(d.error||'请先登录再评论');};
document.getElementById('postBtn').onclick=async function(){var t=document.getElementById('postText').value;var d=await post('/api/posts',{text:t,session_token:tok()});if(d.ok){document.getElementById('postText').value='';loadPosts();}else alert(d.error||'请先登录再发动态');};
document.getElementById('fbBtn').onclick=async function(){var t=document.getElementById('fbText').value;var d=await post('/api/feedback',{text:t,session_token:tok()});document.getElementById('fbMsg').textContent=d.ok?'已提交，感谢反馈':(d.error||'提交失败，请先登录');if(d.ok)document.getElementById('fbText').value='';};
loadPosts(); setInterval(loadPosts,30000);
</script>
<h2>隐私与协议</h2><p class="txt">隐私政策与用户协议正式版随公开版发布，当前为占位说明：不收集与游戏无关的个人信息，玩家邮箱不公开。</p>
<footer>《魔都世界》作者：夸灯<br>部分人物形象、模型、动作、音频、音乐、字体与地图数据来自第三方免费授权或公开数据，来源与许可证见「游戏内容 · 资产来源与致谢」。<br>魔都世界 · 江湾之城</footer></div>`;


const PREMIUM_CSS=`<style>
.btn,.pill{box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 -14px 24px rgba(70,170,255,.18),0 18px 42px rgba(0,0,0,.5)!important;border:1px solid rgba(220,245,255,.85)!important;letter-spacing:.14em!important;transition:transform .25s ease,box-shadow .25s ease!important}
.btn:hover{transform:translateY(-3px)!important;box-shadow:inset 0 1px 0 #fff,0 24px 54px rgba(0,0,0,.55),0 0 34px rgba(120,215,255,.5)!important}
.rich h2{font-weight:800;background:linear-gradient(180deg,#fff,#9fd8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.card{box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 20px 46px rgba(0,0,0,.48)}
.shots figure{transition:transform .3s ease}.shots figure:hover{transform:translateY(-4px)}
</style>`;


const NAV=`<nav class="topnav" style="position:relative;z-index:3;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:12px">
<a href="/">首页</a><a href="#intro">游戏介绍</a><a href="#map">世界地图</a><a href="#chars">角色</a><a href="#vehicles">载具</a><a href="#video">视频</a><a href="#news">玩家动态</a><a href="#log">更新日志</a><a href="#faq">常见问题</a><a href="#download">下载</a></nav>
<style>.topnav a{color:#eaf6ff;text-decoration:none;padding:8px 14px;border-radius:999px;border:1px solid rgba(190,235,255,.5);background:rgba(4,20,44,.55);font-size:14px;letter-spacing:.1em}.topnav a:hover{background:rgba(80,160,230,.45)}</style>`;

const I18N = `<div class="langbar" style="position:relative;z-index:2;text-align:center;padding:10px">
<select id="langSel" aria-label="Language" style="background:rgba(4,20,44,.7);color:#eaf6ff;border:1px solid rgba(190,235,255,.6);border-radius:999px;padding:8px 16px">
<option value="zh">简体中文</option><option value="zh-TW">繁體中文</option><option value="en">English</option><option value="ja">日本語</option><option value="ko">한국어</option><option value="ru">Русский</option><option value="es">Español</option><option value="pt">Português</option><option value="fr">Français</option><option value="de">Deutsch</option><option value="th">ไทย</option><option value="vi">Tiếng Việt</option><option value="id">Bahasa Indonesia</option><option value="ar">العربية</option><option value="tr">Türkçe</option><option value="it">Italiano</option><option value="pl">Polski</option><option value="nl">Nederlands</option></select></div>
<script>
var I18N={'zh':{video:'实机视频',shots:'游戏截图',play:'玩法介绍',map:'地图区域',faq:'常见问题'},'zh-TW':{video:'實機影片',shots:'遊戲截圖',play:'玩法介紹',map:'地圖區域',faq:'常見問題'},'en':{video:'Gameplay Video',shots:'Screenshots',play:'Gameplay',map:'World Map',faq:'FAQ'},'ja':{video:'実機映像',shots:'スクリーンショット',play:'ゲームプレイ',map:'マップ',faq:'よくある質問'},'ko':{video:'실기 영상',shots:'스크린샷',play:'게임플레이',map:'지도 지역',faq:'자주 묻는 질문'},'ru':{video:'Видео геймплея',shots:'Скриншоты',play:'Геймплей',map:'Карта мира',faq:'Вопросы'},'es':{video:'Video de juego',shots:'Capturas',play:'Jugabilidad',map:'Mapa del mundo',faq:'Preguntas frecuentes'},'pt':{video:'Vídeo de gameplay',shots:'Capturas de tela',play:'Jogabilidade',map:'Mapa do mundo',faq:'Perguntas frequentes'},'fr':{video:'Vidéo de gameplay',shots:'Captures',play:'Gameplay',map:'Carte du monde',faq:'FAQ'},'de':{video:'Gameplay-Video',shots:'Screenshots',play:'Gameplay',map:'Weltkarte',faq:'FAQ'},'th':{video:'วิดีโอเกมเพลย์',shots:'ภาพหน้าจอ',play:'รูปแบบการเล่น',map:'แผนที่โลก',faq:'คำถามที่พบบ่อย'},'vi':{video:'Video gameplay',shots:'Ảnh chụp màn hình',play:'Lối chơi',map:'Bản đồ thế giới',faq:'Câu hỏi thường gặp'},'id':{video:'Video Gameplay',shots:'Tangkapan Layar',play:'Gameplay',map:'Peta Dunia',faq:'Tanya Jawab'},'ar':{video:'فيديو اللعب',shots:'لقطات الشاشة',play:'أسلوب اللعب',map:'خريطة العالم',faq:'الأسئلة الشائعة'},'tr':{video:'Oynanış Videosu',shots:'Ekran Görüntüleri',play:'Oynanış',map:'Dünya Haritası',faq:'SSS'},'it':{video:'Video di gameplay',shots:'Screenshot',play:'Gameplay',map:'Mappa del mondo',faq:'FAQ'},'pl':{video:'Wideo z rozgrywki',shots:'Zrzuty ekranu',play:'Rozgrywka',map:'Mapa świata',faq:'FAQ'},'nl':{video:'Gameplayvideo',shots:'Screenshots',play:'Gameplay',map:'Wereldkaart',faq:'FAQ'}};
document.getElementById('langSel').addEventListener('change',function(){
 var t=I18N[this.value]||I18N.zh; document.documentElement.lang=this.value; document.documentElement.dir=(this.value==='ar'?'rtl':'ltr');
 document.querySelectorAll('[data-i18n]').forEach(function(el){ if(t[el.dataset.i18n]) el.textContent=t[el.dataset.i18n]; });
});
</script>`;

const ADMIN_MANIFEST = JSON.stringify({name:'魔都世界后台',short_name:'魔都后台',start_url:'/admin.html',scope:'/',display:'standalone',background_color:'#04101f',theme_color:'#04101f',icons:[{src:'/assets/favicon-192-v156.png',sizes:'192x192',type:'image/png'},{src:'/assets/apple-touch-icon-v156.png',sizes:'180x180',type:'image/png'}]});
const ADMIN_SW = `self.addEventListener('fetch',e=>{e.respondWith(fetch(e.request))});`;

function seoResponse(p) {
  if (p === '/sitemap.xml') {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://modu-world.pages.dev/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url><url><loc>https://modu-world.pages.dev/#intro</loc></url><url><loc>https://modu-world.pages.dev/#map</loc></url><url><loc>https://modu-world.pages.dev/#chars</loc></url><url><loc>https://modu-world.pages.dev/#vehicles</loc></url><url><loc>https://modu-world.pages.dev/#video</loc></url><url><loc>https://modu-world.pages.dev/#news</loc></url><url><loc>https://modu-world.pages.dev/#log</loc></url><url><loc>https://modu-world.pages.dev/#faq</loc></url><url><loc>https://modu-world.pages.dev/#download</loc></url></urlset>`;
    return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  }
  if (p === '/robots.txt') {
    const txt = `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /api/\nSitemap: https://modu-world.pages.dev/sitemap.xml\n`;
    return new Response(txt, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  }
  if (p === '/admin-manifest.webmanifest') return new Response(ADMIN_MANIFEST, { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' } });
  if (p === '/admin-sw.js') return new Response(ADMIN_SW, { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } });
  if (p === '/ff91eed28db861d0a73af0307898bc26.txt') return new Response('ff91eed28db861d0a73af0307898bc26', { headers: { 'Content-Type': 'text/plain' } });
  return null;
}
async function injectSeo(resp, country) {
  const ct = resp.headers.get('content-type') || '';
  if (!ct.includes('text/html')) return resp;
  let html = await resp.text();
  html = html.replace('<title>魔都世界（江湾之城）</title>', '<title>魔都世界（江湾之城）官方网站</title>' + SEO_HEAD + LAYOUT_CSS + RICH_CSS + PREMIUM_CSS);
  html = html.replace(/<button class="btn dl-btn try"[^>]*>简单试玩<\/button>\s*/, '');
  html = html.replace(/<button class="author[^>]*>作者：夸灯<\/button>/, '<div class="author pill">作者：夸灯</div>');
  html = html.replace(/[^<>]*简单试玩[^<>]*/g, '');
  html = html.replace(/admin\.html/g, '');
  if (!html.includes('魔都世界游戏介绍')) html = html.replace('</main>', '</main>' + NAV + I18N + SEO_INTRO + RICH);

  const cmap={CN:'zh',HK:'zh-TW',MO:'zh-TW',TW:'zh-TW',JP:'ja',KR:'ko',RU:'ru',ES:'es',MX:'es',AR:'es',BR:'pt',PT:'pt',FR:'fr',DE:'de',AT:'de',CH:'de',TH:'th',VN:'vi',ID:'id',SA:'ar',AE:'ar',EG:'ar',TR:'tr',IT:'it',PL:'pl',NL:'nl',BE:'nl'};
  const autoLang=cmap[country]||'en';
  html=html.replace('</body>', `<script>(function(){var saved=localStorage.getItem('modu-lang');var lang=saved||'${autoLang}';var sel=document.getElementById('langSel');if(sel){sel.value=lang;sel.dispatchEvent(new Event('change'));sel.addEventListener('change',function(){localStorage.setItem('modu-lang',this.value);});}})();</script></body>`);
  const out = new Headers(resp.headers);
  out.delete('content-length');
  return new Response(html, { status: resp.status, headers: out });
}

function allowed(p) {
  return true; // 完整版：与官网同路径同功能，不做残缺镜像
}

function fallback() {
  // 源站不可达时的兜底主页：仍校验设备，只给对应版本下载（自动选最快路线）。
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>魔都世界（江湾之城）</title>
<style>body{font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;background:#06182e;color:#eaf6ff;text-align:center;padding:48px 20px}
h1{letter-spacing:.2em}a{display:inline-block;margin:10px;padding:14px 30px;border:1px solid #9fd8ff;border-radius:16px;color:#fff;text-decoration:none;background:rgba(80,160,230,.25)}
p{opacity:.85;line-height:1.9}</style></head><body>
<h1>魔都世界</h1><p>城市模拟生活 · 江湾之城<br>官网镜像入口（源站维护中，下载不受影响）</p>
<div id="box"></div><p id="msg"></p>
<script>
var DL=${JSON.stringify(DL)};
var ua=navigator.userAgent;
var dvc=/Android/i.test(ua)?'android':/iPhone|iPad|iPod/i.test(ua)?'ios':/Windows/i.test(ua)?'windows':/Linux/i.test(ua)?'linux':'other';
var names={windows:'Windows',android:'Android',linux:'Linux'};
var box=document.getElementById('box');
if(dvc==='ios'){document.getElementById('msg').textContent='iOS（暂未开放），先玩 Windows / Linux / Android 版';}
else if(DL[dvc]){
  box.innerHTML='<a href="/download/'+dvc+'">下载 '+names[dvc]+' 版</a>';
}else{document.getElementById('msg').textContent='本设备只能下载对应版本，请用 Windows / Android / Linux 设备打开';}
</script></body></html>`;
  return new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Modu-Mirror': 'pages-fallback' } });
}


// ===== 玩家社区接口（Pages 层直连同一 D1，与游戏同账号 session 鉴权）=====
const J2=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
async function ensureCommunity(env){
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER,username TEXT,text TEXT,likes INTEGER DEFAULT 0,reports INTEGER DEFAULT 0,hidden INTEGER DEFAULT 0,created REAL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS post_comments(id INTEGER PRIMARY KEY AUTOINCREMENT,post_id INTEGER,user_id INTEGER,username TEXT,text TEXT,hidden INTEGER DEFAULT 0,created REAL)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS post_likes(post_id INTEGER,user_id INTEGER,PRIMARY KEY(post_id,user_id))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS post_reports(post_id INTEGER,user_id INTEGER,created REAL,PRIMARY KEY(post_id,user_id))`),
  ]);
}
async function authUser(env,token){
  if(!token) return null;
  return await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.exp>?').bind(token,Date.now()/1000).first();
}
async function communityApi(req,env,url){
  const p=url.pathname;
  if(!env.DB) return J2({error:'社区存储未绑定'},503);
  await ensureCommunity(env);
  const now=Date.now()/1000;
  if(req.method==='GET'&&p==='/api/posts'){
    const rows=(await env.DB.prepare(`SELECT p.id,p.username,p.text,p.likes,p.created,(SELECT COUNT(*) FROM post_comments c WHERE c.post_id=p.id AND c.hidden=0) comments FROM posts p WHERE p.hidden=0 ORDER BY p.id DESC LIMIT 50`).all()).results;
    return J2({ok:true,posts:rows});
  }
  if(req.method==='GET'&&p==='/api/posts/comments'){
    const pid=parseInt(url.searchParams.get('post_id'))||0;
    const rows=(await env.DB.prepare('SELECT id,username,text,created FROM post_comments WHERE post_id=? AND hidden=0 ORDER BY id ASC LIMIT 100').bind(pid).all()).results;
    return J2({ok:true,comments:rows});
  }
  let d={}; try{d=await req.json();}catch(e){}
  const u=await authUser(env,d.session_token||'');
  if(p==='/api/feedback'&&d.text&&!d.content){
    if(!u) return J2({error:'请先登录再提交反馈'},401);
    await env.DB.prepare('INSERT INTO feedback(user_email,content,created) VALUES(?,?,?)').bind(u.email,String(d.text).slice(0,2000),now).run();
    return J2({ok:true});
  }
  if(!u) return J2({error:'请先登录'},401);
  if(u.banned&&(!u.banned_until||u.banned_until>now)) return J2({error:'账号已封禁'},403);
  if(p==='/api/posts'&&req.method==='POST'){
    const t=String(d.text||'').trim(); if(!t) return J2({error:'动态内容不能为空'},400);
    const recent=await env.DB.prepare('SELECT COUNT(*) c FROM posts WHERE user_id=? AND created>?').bind(u.id,now-3600).first();
    if(recent.c>=10) return J2({error:'发太频繁了，一小时最多10条'},429);
    const ins=await env.DB.prepare('INSERT INTO posts(user_id,username,text,created) VALUES(?,?,?,?) RETURNING id').bind(u.id,u.username,t.slice(0,1000),now).first();
    return J2({ok:true,id:ins.id});
  }
  if(p==='/api/posts/comment'){
    const t=String(d.text||'').trim(),pid=parseInt(d.post_id)||0;
    if(!t||!pid) return J2({error:'评论不能为空'},400);
    if(!await env.DB.prepare('SELECT 1 x FROM posts WHERE id=? AND hidden=0').bind(pid).first()) return J2({error:'动态不存在'},404);
    const ins=await env.DB.prepare('INSERT INTO post_comments(post_id,user_id,username,text,created) VALUES(?,?,?,?,?) RETURNING id').bind(pid,u.id,u.username,t.slice(0,500),now).first();
    return J2({ok:true,id:ins.id});
  }
  if(p==='/api/posts/like'){
    const pid=parseInt(d.id)||0;
    const r=await env.DB.prepare('INSERT OR IGNORE INTO post_likes VALUES(?,?)').bind(pid,u.id).run();
    if(r.meta&&r.meta.changes) await env.DB.prepare('UPDATE posts SET likes=likes+1 WHERE id=?').bind(pid).run();
    return J2({ok:true});
  }
  if(p==='/api/posts/report'){
    const pid=parseInt(d.id)||0;
    const r=await env.DB.prepare('INSERT OR IGNORE INTO post_reports VALUES(?,?,?)').bind(pid,u.id,now).run();
    if(r.meta&&r.meta.changes){
      await env.DB.prepare('UPDATE posts SET reports=reports+1 WHERE id=?').bind(pid).run();
      const post=await env.DB.prepare('SELECT username FROM posts WHERE id=?').bind(pid).first();
      await env.DB.prepare('INSERT INTO reports(reporter_email,reported_email,reason,created) VALUES(?,?,?,?)').bind(u.email,post?post.username:'','官网动态举报 post_id='+pid,now).run();
    }
    return J2({ok:true});
  }
  if(p==='/api/admin/posts'){ // 后台审核：开发者账号 session 才能下架/恢复/看举报
    if(u.role!=='developer') return J2({error:'仅开发者账号'},403);
    if(d.action==='hide') await env.DB.prepare('UPDATE posts SET hidden=1 WHERE id=?').bind(parseInt(d.id)||0).run();
    if(d.action==='unhide') await env.DB.prepare('UPDATE posts SET hidden=0,reports=0 WHERE id=?').bind(parseInt(d.id)||0).run();
    if(d.action==='hide_comment') await env.DB.prepare('UPDATE post_comments SET hidden=1 WHERE id=?').bind(parseInt(d.id)||0).run();
    const rows=(await env.DB.prepare('SELECT id,username,text,likes,reports,hidden,created FROM posts ORDER BY reports DESC,id DESC LIMIT 100').all()).results;
    const fb=(await env.DB.prepare('SELECT id,user_email,content,status,created FROM feedback ORDER BY id DESC LIMIT 50').all()).results;
    return J2({ok:true,posts:rows,feedback:fb});
  }
  return J2({error:'not found'},404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const p = url.pathname;
    const seo = seoResponse(p);
    if (seo) return seo;
    if (p.startsWith('/api/posts') || p === '/api/admin/posts') return communityApi(req, env, url);
    if (p === '/api/feedback' && req.method === 'POST') { const clone = req.clone(); try { const bd = await clone.json(); if (bd && bd.text && !bd.content) return communityApi(req, env, url); } catch(e) {} }
    if (!allowed(p)) {
      return new Response('魔都世界官网镜像：此路径不开放，请回主页下载。', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    const headers = new Headers(req.headers);
    headers.delete('host'); headers.delete('content-length');
    const ip = req.headers.get('cf-connecting-ip');
    if (ip) headers.set('x-forwarded-for', ip);
    headers.set('x-modu-mirror', 'pages');
    if (req.cf && req.cf.country) headers.set('x-modu-country', req.cf.country);
    try {
      const resp = await fetch(ORIGIN + p + url.search, {
        method: req.method,
        headers,
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(),
        redirect: 'manual',
      });
      if ((p === '/' || p === '/index.html') && resp.status >= 500) return fallback();
    
  const cmap={CN:'zh',HK:'zh-TW',MO:'zh-TW',TW:'zh-TW',JP:'ja',KR:'ko',RU:'ru',ES:'es',MX:'es',AR:'es',BR:'pt',PT:'pt',FR:'fr',DE:'de',AT:'de',CH:'de',TH:'th',VN:'vi',ID:'id',SA:'ar',AE:'ar',EG:'ar',TR:'tr',IT:'it',PL:'pl',NL:'nl',BE:'nl'};
  const autoLang=cmap[country]||'en';
  html=html.replace('</body>', `<script>(function(){var saved=localStorage.getItem('modu-lang');var lang=saved||'${autoLang}';var sel=document.getElementById('langSel');if(sel){sel.value=lang;sel.dispatchEvent(new Event('change'));sel.addEventListener('change',function(){localStorage.setItem('modu-lang',this.value);});}})();</script></body>`);
  const out = new Headers(resp.headers);
      out.set('x-modu-mirror', 'pages');
      const proxied = new Response(resp.body, { status: resp.status, headers: out });
      if ((p === '/' || p === '/index.html') && req.method === 'GET') return injectSeo(proxied, req.cf && req.cf.country);
      if (p === '/admin.html' && req.method === 'GET') {
        let ah = await proxied.text();
        ah = ah.replace('</head>', '<link rel="manifest" href="/admin-manifest.webmanifest"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="魔都后台"><meta name="theme-color" content="#04101f"></head>');
        ah = ah.replace('</body>', '<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("/admin-sw.js");</script></body>');
        const ao = new Headers(proxied.headers); ao.delete('content-length');
        return new Response(ah, { status: proxied.status, headers: ao });
      }
      return proxied;
    } catch (e) {
      if (p === '/' || p === '/index.html') return fallback();
      return new Response('官网镜像暂时连不上源站，请稍后重试，或回主页下载。', {
        status: 502,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
  },
};
