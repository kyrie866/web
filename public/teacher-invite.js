(() => {
  const params = new URLSearchParams(location.search)
  if (params.get('invite') !== 'teacher' && !location.pathname.endsWith('/allstar.html')) return
  const dialog = document.createElement('dialog')
  dialog.setAttribute('aria-label', '五虎杯全明星赛教师邀请函')
  dialog.id = 'wuhu-teacher-invite'
  const frameStyle = document.createElement('style')
  // Inline geometry takes precedence over the league's legacy dialog reset.
  Object.assign(dialog.style, {
    boxSizing: 'border-box', position: 'fixed', inset: '0', margin: 'auto',
    width: 'min(94vw,1100px)', maxWidth: '94vw', height: 'fit-content',
    maxHeight: CSS.supports('height', '94dvh') ? '94dvh' : '94vh',
    padding: '0', border: '1px solid #ab879e', borderRadius: '6px',
    color: '#fbf2e1', background: '#180d20', overflow: 'auto',
    overscrollBehavior: 'contain', boxShadow: '0 30px 120px #09030bbf'
  })
  frameStyle.textContent = '#wuhu-teacher-invite::backdrop{background:#0b0515b8;backdrop-filter:blur(5px)}'
  document.head.append(frameStyle)
  const host = document.createElement('div')
  const shadow = host.attachShadow({ mode: 'open' })
  dialog.append(host)
  document.body.append(dialog)
  shadow.innerHTML = `<style>
*{box-sizing:border-box}:host{background:#130d1a;color:#fbf2e1;font:16px/1.55 "Microsoft YaHei",system-ui,sans-serif}button,input{font:inherit}button{cursor:pointer}button:focus-visible,input:focus-visible{outline:3px solid #ffdc93;outline-offset:4px}main{max-width:1450px;margin:auto;min-height:100svh;padding:clamp(20px,4vw,64px);display:flex;flex-direction:column;justify-content:center;background:radial-gradient(ellipse at 0 84%,#432146,transparent 57%)}
header,footer{display:flex;align-items:center;justify-content:space-between;gap:14px}header{padding-bottom:20px;border-bottom:1px solid #a38b683f}header img{width:40px;height:40px;object-fit:contain}header strong{font-size:13px;letter-spacing:.16em}header .brand{display:flex;align-items:center;gap:12px}.en{font:600 11px/1.5 Georgia,serif;letter-spacing:.21em;color:#dec39a}
.sheet{display:grid;grid-template-columns:1.12fr .88fr;align-items:stretch;margin:clamp(18px,3vw,48px) 0;min-height:570px;border:1px solid #9e795c74;box-shadow:0 25px 85px #0005}
.art{position:relative;isolation:isolate;overflow:hidden;padding:clamp(27px,4vw,62px);display:flex;flex-direction:column;justify-content:space-between;background:#25152c}.art:before,.art:after{position:absolute;inset:0;content:"";z-index:-1}.art:before{background:linear-gradient(180deg,#21162b66 5%,#180c22b5 57%,#1c1028f5 95%),url("./legacy/court.jpg") center 45%/cover}.art:after{background:linear-gradient(112deg,transparent 35%,#f7cf8a25 49%,transparent 62%);animation:light 2.5s ease-out both;pointer-events:none}@keyframes light{from{transform:translateX(-90%);opacity:0}to{transform:translateX(0);opacity:1}}
.ring{position:absolute;z-index:-1;width:75%;aspect-ratio:1;border:1px solid #eec7876b;border-radius:50%;right:-42%;top:12%}.overline{font-size:12px;letter-spacing:.22em;color:#ffe4b7}.art h1{margin:.42em 0 .05em;font-size:clamp(64px,7.2vw,110px);letter-spacing:-.075em;line-height:1.08}.art h1 span{display:block;color:#f1d3a1;font-size:.53em;letter-spacing:.14em;margin-top:.24em}.art p{margin:18px 0 0;font-size:17px}.event{margin-top:42px;border-top:1px solid #d2b58a66;padding-top:14px}.event b{font:normal clamp(28px,3.5vw,48px)/1.2 Georgia,serif;color:#ffe8be}.event small{margin-left:10px}.event div{font-size:13px;margin-top:8px}
.paper{background:linear-gradient(125deg,#fcf6e9,#eee2ce);color:#332332;display:flex;flex-direction:column;padding:clamp(28px,4.2vw,66px);position:relative}.paper:before{content:"";position:absolute;top:10px;left:10px;right:10px;bottom:10px;border:1px solid #9a7a522c;pointer-events:none}.paper .en{color:#795830}.page{margin:auto 0;padding:30px 0;animation:open .55s ease-out}.page[hidden]{display:none}@keyframes open{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}h2{font:700 clamp(25px,2.8vw,40px)/1.36 Georgia,"Songti SC","SimSun",serif;margin:0 0 16px}.paper p{color:#665361;margin:0 0 22px}.seal{display:grid;place-items:center;width:66px;height:66px;border:1px solid #a88351;border-radius:50%;outline:1px solid #aa885966;outline-offset:-5px;color:#89602f;font:italic 34px Georgia;margin:0 0 23px}
.button{width:100%;border:0;border-radius:3px;background:#35203e;color:#fff2d7;padding:14px 17px;text-align:left;display:flex;align-items:center;justify-content:space-between;font-weight:700}.button:hover{background:#54315e}.button:disabled{opacity:.65}label{display:block;font-size:13px;font-weight:700;margin:12px 0 5px}input{width:100%;color:#332332;background:#fff9ed;border:1px solid #baa994;border-radius:3px;padding:10px 12px}form .button{margin-top:22px}.error{color:#912d32;min-height:1.5em}.stub{border-top:1px dashed #a78c68;padding-top:14px;display:flex;justify-content:space-between;color:#6d554d;font-size:12px}footer{font-size:12px;color:#cebccb}output{font:700 22px Georgia;color:#6b4670;letter-spacing:.08em}
@media(max-width:720px){main{padding:16px}.sheet{grid-template-columns:1fr;min-height:0}.art{min-height:310px}.art h1{font-size:63px}.event{margin-top:22px}.event b{font-size:32px}.paper{padding:28px}.page{padding:20px 0}.seal{float:right;margin:0 0 10px 12px}.paper h2{font-size:27px}footer{align-items:start}}@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;scroll-behavior:auto!important}}
.cover-mark{position:absolute;z-index:-1;right:-.06em;top:-.15em;font:700 clamp(170px,18vw,280px)/1 Georgia,serif;letter-spacing:-.1em;color:transparent;-webkit-text-stroke:1px #f1dcf744;pointer-events:none}
.art:before{background:linear-gradient(100deg,#190b23ed 0%,#35103888 46%,#7f25722b 78%),linear-gradient(0deg,#180b24ed,transparent 58%),url("./legacy/court.jpg") center 44%/cover}
.button{background:#75236c}.button:hover{background:#5b1a52}.art h1 span{color:#f6e3f5}.paper .seal{border-color:#975e8d;color:#7f2572;outline-color:#975e8d66}
@media(max-width:720px){.cover-mark{font-size:160px}.art:before{background-position:center 36%}}
main{padding:clamp(18px,3vw,38px);min-height:0;background:radial-gradient(ellipse at 0 90%,#55204e,#180d22 70%)}.sheet{margin:17px 0;min-height:430px}.art{padding:clamp(24px,4vw,48px)}.paper{padding:clamp(24px,3.3vw,48px)}.art h1{font-size:clamp(60px,7vw,91px)}.art h1 span{font-size:.5em}header{padding-bottom:12px}header strong small{display:block;font:10px/1.4 Georgia,serif;letter-spacing:.19em;color:#c7adc6;margin-top:3px}.dismiss{background:transparent;color:#f3e1ef;border:1px solid #c5a6bf70;border-radius:30px;padding:7px 14px;min-height:40px}.dismiss:hover{background:#63315a}.page{padding:15px 0}input{font-size:16px}
@media(max-width:720px){main{padding:14px}.sheet{margin:12px 0;min-height:0}.art{min-height:205px;padding:17px 21px}.art h1{font-size:43px;margin:.17em 0}.art h1 span{display:inline;font-size:.49em;margin-left:.45em}.art p{font-size:14px;margin:4px 0}.event{margin-top:12px;padding-top:8px}.event b{font-size:27px}.event div{font-size:11px;margin-top:2px}.paper{padding:20px 22px}.paper p{font-size:14px;margin-bottom:14px}.page{padding:12px 0}.paper h2{font-size:26px;margin-bottom:9px}.seal{width:43px;height:43px;font-size:23px}.en{font-size:10px}.stub{padding-top:8px}header img{width:32px;height:32px}footer{font-size:10px}}</style><main role="document"><header><div class="brand"><img src="./logo-white.webp" alt=""><strong>南开滨海 · 十周年校庆<small>2016 — 2026</small></strong></div><button type="button" class="dismiss" aria-label="关闭邀请函">关闭 ×</button></header>
<section class="sheet"><div class="art"><div class="overline">南开滨海体育馆　/　主馆</div><span class="cover-mark" aria-hidden="true">10</span><div class="ring"></div><div><h1>五虎杯<span>全明星赛</span></h1><p>教师全明星队 × 学生全明星队</p></div><div class="event"><b>12.11</b><small>周五　12:15</small><div>正赛　／　三分大赛　／　扣篮表演</div></div></div>
<div class="paper" id="paper"><span class="en">FACULTY INVITATION</span><div class="page" id="cover"><div class="seal" aria-hidden="true">10</div><h2 id="invitation-title">老师，这一次，<br>请您上场。</h2><p>诚邀您参加教师全明星队正赛选拔。请凭组委会发放的邀请码报名。</p><button class="button" id="open">开启教师邀请函 <span>↗</span></button></div>
<form class="page" id="entry" hidden><h2>教师队报名</h2><label for="code">邀请码</label><input id="code" required maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false"><label for="teacher">姓名</label><input id="teacher" required minlength="2" maxlength="30" autocomplete="name"><label for="dept">教研组或部门</label><input id="dept" required maxlength="50" autocomplete="organization"><button class="button" id="submit">提交报名 <span>→</span></button><div class="error" role="status" id="message"></div></form>
<div class="page" id="done" hidden><span class="seal" aria-hidden="true">✓</span><h2 tabindex="-1" id="success">报名已收到</h2><p>请保存下方报名回执，选拔安排以组委会通知为准。</p><output id="receipt"></output></div><div class="stub"><span>教师正赛选拔</span><span>WUHU CUP</span></div></div></section>
<footer><span>学生会 · 体育组</span><span>允公允能　日新月异</span></footer></main>`
  shadow.querySelector('.dismiss').onclick = () => dialog.close()
  const oldOverflow = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  dialog.addEventListener('close', () => {
    document.documentElement.style.overflow = oldOverflow
    dialog.remove()
    frameStyle.remove()
  }, { once: true })
  if (typeof dialog.showModal === 'function') dialog.showModal()
  else {
    dialog.setAttribute('open','')
    dialog.setAttribute('aria-modal','true')
    dialog.setAttribute('role','dialog')
    dialog.style.zIndex='2147483647'
    dialog.close = () => dialog.dispatchEvent(new Event('close'))
  }

const el=id=>shadow.getElementById(id);
const receiptKey='wuhu.teacher.2026.receipt', requestKey='wuhu.teacher.2026.request';
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,value){try{localStorage.setItem(key,value)}catch{}}
function show(id){for(const name of ['cover','entry','done'])el(name).hidden=name!==id}
function received(ticket){show('done');el('receipt').textContent=ticket.slice(0,8).toUpperCase();el('success').focus({preventScroll:true})}
const previous=read(receiptKey);
if(previous)received(previous);
el('open').onclick=()=>{show('entry');el('code').focus()};
let request=read(requestKey);
el('entry').onsubmit=async event=>{
 event.preventDefault();if(el('submit').disabled)return;
 el('submit').disabled=true;el('message').textContent='正在提交…';
 try{
  if(!request){
   const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
   const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
   request=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');save(requestKey,request);
  }
  const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  let response;
  try{response=await fetch('https://international-stork-d4bl088a3cbb.api.tcloudbasegateway.com/v1/rdb/rest/rpc/teacher_signup',{method:'POST',headers:{Authorization:'Bearer '+document.querySelector('meta[name=wuhu-public-key]').content,'Content-Type':'application/json'},body:JSON.stringify({p_code:el('code').value,p_name:el('teacher').value,p_department:el('dept').value,p_request:request}),signal:controller.signal})}finally{clearTimeout(timer)}
  if(!response.ok)throw Error();const data=await response.json();
  if(data.error){el('message').textContent=data.error;return}
  if(typeof data.receipt!=='string')throw Error();save(receiptKey,data.receipt);received(data.receipt)
 }catch{el('message').textContent='未能确认报名结果，请检查网络后再次提交。'}finally{el('submit').disabled=false}
};

})()
