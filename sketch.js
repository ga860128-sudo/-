// 使用 p5.js 建立戒菸打卡、煙火慶祝與獎勵轉盤互動網站。 // 程式用途中文說明
let fireworks = []; // 儲存畫面上正在施放的煙火粒子
let canvasLayer; // 保存 p5.js 煙火畫布
let app; // 保存網站主要介面容器
let store = { days: [], smokes: {}, rewards: [], message: "", quoteDate: "", quote: "" }; // 保存戒菸打卡、抽菸紀錄、獎勵與每日勵志話語
let currentMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); // 保存目前日曆顯示月份
let spinning = false; // 記錄轉盤是否正在旋轉
let editingSmokeDate = ""; // 保存目前正在編輯抽菸根數的日期
const prizes = ["50 元", "100 元", "200 元", "小餐券一張", "出去玩券一張", "飲料券一張"]; // 設定六種轉盤獎項
const storageKey = "quit-smoking-calendar-v1"; // 設定瀏覽器本機儲存的識別名稱

function setup() { // 初始化 p5.js 畫布與整個網站介面
  canvasLayer = createCanvas(windowWidth, windowHeight); // 建立覆蓋視窗的煙火畫布
  canvasLayer.elt.style.position = "fixed"; // 將煙火畫布固定在瀏覽器視窗
  canvasLayer.elt.style.inset = "0"; // 讓煙火畫布貼齊視窗四側
  canvasLayer.elt.style.pointerEvents = "none"; // 讓畫布不阻擋下方按鈕操作
  canvasLayer.elt.style.zIndex = "10"; // 將煙火畫布顯示在介面上方
  canvasLayer.elt.setAttribute("aria-hidden", "true"); // 將裝飾畫布標記為非必要資訊
  loadStore(); // 從瀏覽器讀取既有打卡與獎勵紀錄
  buildInterface(); // 建立網站介面與互動元件
  prepareDailyQuote(); // 每天隨機挑選並保存一則勵志話語
  renderCalendar(); // 顯示目前月份的日曆格
  renderRewards(); // 顯示獲獎紀錄與待領獎勵
} // 完成 p5.js 初始化

function draw() { // 每一影格更新煙火粒子動畫
  clear(); // 清空上一影格並保留透明背景
  for (let i = fireworks.length - 1; i >= 0; i -= 1) { // 從後往前更新所有煙火粒子
    const particle = fireworks[i]; // 取得目前正在更新的粒子
    particle.x += particle.vx; // 更新粒子的水平位置
    particle.y += particle.vy; // 更新粒子的垂直位置
    particle.vy += 0.045; // 模擬重力讓粒子逐漸下墜
    particle.life -= 1; // 減少粒子剩餘生命影格
    noStroke(); // 繪製粒子時不顯示外框
    fill(particle.color[0], particle.color[1], particle.color[2], map(particle.life, 0, particle.maxLife, 0, 255)); // 依剩餘時間淡出粒子
    circle(particle.x, particle.y, particle.size); // 繪製單一煙火粒子
    if (particle.life <= 0) { // 判斷粒子是否已經消失
      fireworks.splice(i, 1); // 移除已完成動畫的粒子
    } // 結束粒子清理判斷
  } // 完成所有煙火粒子更新
} // 完成每影格動畫繪製

function windowResized() { // 視窗尺寸改變時同步調整煙火畫布
  resizeCanvas(windowWidth, windowHeight); // 讓煙火畫布符合最新視窗大小
} // 完成視窗尺寸更新

function loadStore() { // 讀取並檢查本機儲存資料
  const saved = localStorage.getItem(storageKey); // 取得瀏覽器保存的資料字串
  if (!saved) return; // 尚無資料時保留空白初始狀態
  try { // 解析可能不存在或格式錯誤的舊資料
    const parsed = JSON.parse(saved); // 將資料字串解析為物件
    store.days = Array.isArray(parsed.days) ? parsed.days : []; // 僅接受有效的日期清單
    store.smokes = parsed.smokes && typeof parsed.smokes === "object" ? parsed.smokes : {}; // 讀取每日抽菸根數紀錄並相容舊資料
    store.rewards = Array.isArray(parsed.rewards) ? parsed.rewards : []; // 僅接受有效的獎勵清單
    store.message = typeof parsed.message === "string" ? parsed.message : ""; // 僅接受有效的提示文字
    store.quoteDate = typeof parsed.quoteDate === "string" ? parsed.quoteDate : ""; // 讀取勵志話語日期並相容舊資料
    store.quote = typeof parsed.quote === "string" ? parsed.quote : ""; // 讀取已保存的每日勵志話語
  } catch (error) { // 處理瀏覽器內儲存資料損壞的狀況
    console.error("讀取戒菸紀錄失敗：", error); // 明確將資料解析錯誤記錄在主控台
    store.message = "紀錄讀取異常，新的打卡仍可繼續使用。"; // 告知使用者讀取狀況
  } // 結束資料解析錯誤處理
} // 完成本機資料讀取

function saveStore() { // 將目前資料保存到瀏覽器本機
  try { // 執行可能失敗的本機儲存操作
    localStorage.setItem(storageKey, JSON.stringify(store)); // 將打卡與獎勵資料寫入本機
  } catch (error) { // 處理瀏覽器拒絕儲存或空間不足
    console.error("保存戒菸紀錄失敗：", error); // 明確將儲存錯誤記錄在主控台
    showToast("紀錄無法保存，請檢查瀏覽器儲存空間。"); // 將儲存問題告知使用者
  } // 結束本機儲存錯誤處理
} // 完成本機資料保存

function buildInterface() { // 建立頁面結構、視覺樣式與按鈕事件
  document.documentElement.lang = "zh-Hant"; // 設定頁面語言為繁體中文
  document.title = "戒菸抽抽｜每天都很棒"; // 設定瀏覽器分頁標題
  document.body.style.margin = "0"; // 移除瀏覽器預設頁面邊距
  document.body.style.minHeight = "100vh"; // 讓頁面至少填滿整個視窗高度
  const style = document.createElement("style"); // 建立動態頁面樣式元素
  style.textContent = ' @import url("https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;600;700;800&display=swap"); :root{font-family:"Noto Sans TC",sans-serif;color:#28352e;background:#f6f7f1;font-synthesis:none;font-optical-sizing:auto}*{box-sizing:border-box}body{background:radial-gradient(ellipse at 18% 0%,#e8f4e7 0%,transparent 42%),#f7f8f3;color:#28352e}.app-shell{position:relative;z-index:1;max-width:1120px;margin:0 auto;padding:38px 28px 56px}.topline{display:flex;align-items:center;justify-content:space-between;margin-bottom:32px}.brand{display:flex;align-items:center;gap:12px;font-weight:800;font-size:17px;letter-spacing:.03em}.brand-mark{display:grid;place-items:center;width:42px;height:42px;border-radius:15px;background:#dcebdd;color:#42724b;font-size:22px}.today-chip{padding:9px 14px;border:1px solid #e6e9df;border-radius:999px;background:#fff;color:#6b756d;font-size:13px}.hero{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;margin-bottom:26px}.eyebrow{margin:0 0 9px;color:#719175;font-size:12px;font-weight:700;letter-spacing:.15em}.hero h1{margin:0;font-size:clamp(29px,4vw,43px);line-height:1.25;letter-spacing:-.04em}.hero p.subcopy{margin:11px 0 0;color:#7c867c;font-size:14px}.streak-card{min-width:174px;padding:16px 19px;border:1px solid #e4eadf;border-radius:18px;background:#fff;box-shadow:0 8px 26px #344c3510}.streak-label{color:#849084;font-size:12px}.streak-value{margin-top:5px;color:#48734e;font-size:25px;font-weight:800}.streak-value small{font-size:14px}.layout{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(290px,.85fr);gap:20px;align-items:start}.panel{border:1px solid #e8ebe3;border-radius:22px;background:#fff;box-shadow:0 12px 35px #344c3509}.calendar-panel{padding:22px}.calendar-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}.month-title{font-size:18px;font-weight:800;letter-spacing:.02em}.month-controls{display:flex;gap:8px}.icon-btn{width:36px;height:36px;border:1px solid #e8ebe3;border-radius:12px;background:#fff;color:#617061;font-size:18px;cursor:pointer;transition:.18s}.icon-btn:hover{background:#f0f5ef;color:#477450}.weekdays,.calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:7px}.weekdays{margin-bottom:8px}.weekday{text-align:center;color:#9aa198;font-size:11px;font-weight:600;padding:5px 0}.day-cell{position:relative;display:flex;min-height:84px;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:10px 9px;border:1px solid #eff0ec;border-radius:14px;background:#fff;color:#48534a;text-align:left;transition:transform .16s,border-color .16s,background .16s}.day-cell:not(:disabled){cursor:pointer}.day-cell:not(:disabled):hover{transform:translateY(-2px);border-color:#bdd5bd;background:#f8fbf6}.day-cell.empty{border-color:transparent;background:transparent}.day-cell:disabled{color:#bdc2bc;background:#fafbf9}.day-cell.today{border-color:#80a984;background:#f3f8f1}.day-number{font-size:13px;font-weight:700}.day-status{align-self:center;color:#528259;font-size:12px;font-weight:700;white-space:nowrap}.day-cell.checked{border-color:#d6e8d4;background:#edf6eb}.day-cell.checked .day-number{color:#528259}.day-cell.future{opacity:.55}.calendar-note{margin:15px 0 0;color:#92998f;font-size:12px}.side-column{display:grid;gap:18px}.message-card{padding:21px;background:linear-gradient(140deg,#f0f7ed,#fff 78%)}.section-title{margin:0;font-size:16px;font-weight:800}.message-content{min-height:66px;display:flex;align-items:center;gap:11px;margin-top:12px;color:#737e73;font-size:13px;line-height:1.7}.message-emoji{font-size:26px}.message-content strong{color:#527d56;font-size:17px}.reward-card{padding:21px}.reward-heading{display:flex;align-items:center;justify-content:space-between;gap:10px}.reward-count{padding:5px 9px;border-radius:999px;background:#f1f5ee;color:#66836a;font-size:11px;font-weight:700}.reward-copy{margin:9px 0 15px;color:#899187;font-size:12px;line-height:1.7}.wheel-wrap{display:grid;place-items:center;padding:5px 0 12px}.wheel-pointer{position:relative;z-index:2;margin-bottom:-13px;color:#d77d55;font-size:24px;line-height:1}.wheel-canvas{width:min(100%,250px);height:auto;max-width:250px;filter:drop-shadow(0 7px 10px #343d321b);transition:transform 4s cubic-bezier(.12,.72,.08,1)}.spin-button{width:100%;padding:12px 15px;border:0;border-radius:13px;background:#557e59;color:white;font:inherit;font-size:14px;font-weight:700;cursor:pointer;transition:.18s}.spin-button:hover:not(:disabled){transform:translateY(-1px);background:#456d49}.spin-button:disabled{background:#bdc9bc;cursor:not-allowed}.wheel-hint{min-height:18px;margin:9px 0 0;color:#8b9388;text-align:center;font-size:11px}.history-card{padding:20px}.history-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}.history-list{display:grid;gap:8px;max-height:210px;overflow:auto}.history-item{display:flex;justify-content:space-between;gap:10px;padding:10px 11px;border:1px solid #eef0ea;border-radius:12px;background:#fbfcfa;font-size:12px}.history-prize{color:#527d56;font-weight:700}.history-date{color:#939a91}.history-empty{padding:12px 0;color:#9aa097;font-size:12px;line-height:1.6}.toast{position:fixed;z-index:20;left:50%;bottom:26px;transform:translate(-50%,20px);padding:11px 17px;border-radius:999px;background:#293b2c;color:white;font-size:13px;opacity:0;pointer-events:none;transition:.25s;box-shadow:0 8px 24px #17251825}.toast.visible{transform:translate(-50%,0);opacity:1}.confetti-note{position:fixed;z-index:11;left:50%;top:20%;transform:translate(-50%,-10px);color:#4b7c50;font-size:clamp(24px,5vw,38px);font-weight:800;text-shadow:0 2px 20px #fff;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s}.confetti-note.visible{transform:translate(-50%,0);opacity:1}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@media(max-width:800px){.app-shell{padding:25px 18px 42px}.layout{grid-template-columns:1fr}.side-column{grid-template-columns:repeat(2,minmax(0,1fr))}.history-card{grid-column:1/-1}.day-cell{min-height:75px}}@media(max-width:540px){.app-shell{padding:20px 12px 34px}.topline{margin-bottom:23px}.brand{font-size:15px}.today-chip{font-size:11px;padding:8px 10px}.hero{align-items:flex-start;flex-direction:column;margin-bottom:19px}.streak-card{width:100%;min-width:0;padding:12px 15px}.streak-value{display:inline-block;margin-left:10px;font-size:21px}.layout{gap:13px}.calendar-panel{padding:15px 11px}.calendar-head{margin:0 2px 15px}.weekdays,.calendar-grid{gap:4px}.day-cell{min-height:62px;padding:7px 5px;border-radius:10px}.day-number{font-size:12px}.day-status{font-size:10px}.weekday{font-size:10px}.calendar-note{font-size:11px}.side-column{grid-template-columns:1fr;gap:13px}.history-card{grid-column:auto}}'; // 注入完整的響應式介面樣式
  style.textContent += '.day-cell[role="button"]:not([aria-disabled="true"]){cursor:pointer}.day-cell[role="button"]:not([aria-disabled="true"]):hover{transform:translateY(-2px);border-color:#bdd5bd;background:#f8fbf6}.day-cell[aria-disabled="true"]{color:#bdc2bc;background:#fafbf9;cursor:default}.day-cancel{position:absolute;top:3px;right:3px;z-index:2;display:grid;width:19px;height:19px;place-items:center;border:0;border-radius:50%;background:#ffffffd9;color:#89958a;font:600 15px/1 sans-serif;cursor:pointer}.day-cancel:hover{background:#f8e6e4;color:#ad625a}.day-cell.smoked{border-color:#efd9d6;background:#fbf0ef}.day-cell.smoked .day-status{color:#a46b69}.daily-quote{display:flex;align-items:center;gap:12px;margin-top:18px;padding:14px 17px;border:1px solid #e9eee5;border-radius:15px;background:#f8faf5}.quote-mark{color:#83a47f;font:700 42px/1 Georgia,serif}.quote-label{margin-bottom:4px;color:#829080;font-size:10px;font-weight:700;letter-spacing:.08em}.quote-text{color:#526a53;font-size:13px;font-weight:600;line-height:1.6}.smoke-dialog{position:fixed;inset:0;z-index:30;display:none;place-items:center;padding:20px}.smoke-dialog.open{display:grid}.dialog-backdrop{position:absolute;inset:0;background:#1f2c2180;backdrop-filter:blur(3px)}.dialog-card{position:relative;width:min(100%,390px);padding:28px;border:1px solid #e8ebe3;border-radius:22px;background:#fff;box-shadow:0 20px 65px #18251c35}.dialog-close{position:absolute;top:12px;right:13px;width:32px;height:32px;border:0;border-radius:50%;background:#f4f6f2;color:#69756a;font-size:22px;cursor:pointer}.dialog-icon{margin-bottom:10px;font-size:27px}.dialog-card h2{margin:0;font-size:20px}.dialog-copy{margin:7px 0 21px;color:#858d84;font-size:13px}.dialog-card form{display:grid;gap:9px}.dialog-card label{font-size:13px;font-weight:700}.input-row{display:flex;align-items:center;gap:10px}.input-row input{width:100%;padding:12px 14px;border:1px solid #dfe5dc;border-radius:12px;color:#354238;font:inherit;font-size:16px;outline:none}.input-row input:focus{border-color:#7da481;box-shadow:0 0 0 3px #7da48122}.input-row span{color:#7b857b;font-size:14px}.form-error{min-height:16px;margin:0;color:#b85f59;font-size:12px}.dialog-cancel{padding:8px;border:0;background:transparent;color:#818a80;font:inherit;font-size:13px;cursor:pointer}.confetti-note{top:50%;left:50%;width:max-content;max-width:90vw;padding:16px 22px;border-radius:20px;background:#fffffff0;text-align:center;line-height:1.5;box-shadow:0 12px 38px #24362824;backdrop-filter:blur(5px)}.confetti-note.visible{transform:translate(-50%,-50%);opacity:1}.confetti-note.sad{color:#98717b}.day-cell:focus-visible,.day-cancel:focus-visible{outline:3px solid #91b58c;outline-offset:2px}.dialog-card .spin-button{margin-top:2px}.history-item{align-items:center}.history-prize{flex:1;min-width:0}.history-date{white-space:nowrap}.redeem-button{flex:none;padding:6px 10px;border:0;border-radius:8px;background:#557e59;color:#fff;font:inherit;font-size:11px;font-weight:700;cursor:pointer;transition:.18s}.redeem-button:hover:not(:disabled){background:#456d49}.redeem-button:disabled{background:#202420;color:#fff;cursor:default}.history-remove{flex:none;width:24px;height:24px;padding:0;border:0;border-radius:50%;background:#f2f3ef;color:#858d84;font:600 16px/1 sans-serif;cursor:pointer}.history-remove:hover{background:#f8e6e4;color:#ad625a}'; // 讓置中提示清楚顯示並加入抽菸紀錄與獎項兌換樣式
  document.head.appendChild(style); // 將樣式加入網頁標頭
  app = document.createElement("main"); // 建立網站主內容容器
  app.className = "app-shell"; // 套用主內容區的版面樣式
  app.innerHTML = `<div class="topline"><div class="brand"><span class="brand-mark" aria-hidden="true">🌱</span><span>戒菸抽抽</span></div><div class="today-chip" id="today-chip"></div></div><section class="hero"><div><p class="eyebrow">ONE DAY AT A TIME</p><h1>今天不抽菸，<br>就是很棒的自己。</h1><p class="subcopy">把每一個無菸的日子，好好收藏起來。</p></div><div class="streak-card"><div class="streak-label">目前連續無菸</div><div class="streak-value" id="streak-value">0 <small>天</small></div></div></section><div class="layout"><section class="panel calendar-panel" aria-label="戒菸打卡日曆"><div class="calendar-head"><div class="month-title" id="month-title"></div><div class="month-controls"><button class="icon-btn" id="prev-month" type="button" aria-label="上一個月">‹</button><button class="icon-btn" id="next-month" type="button" aria-label="下一個月">›</button></div></div><div class="weekdays" aria-hidden="true"><div class="weekday">日</div><div class="weekday">一</div><div class="weekday">二</div><div class="weekday">三</div><div class="weekday">四</div><div class="weekday">五</div><div class="weekday">六</div></div><div class="calendar-grid" id="calendar-grid"></div><p class="calendar-note">點選今天或過去的日期，為無菸的自己留下紀錄。</p></section><aside class="side-column"><section class="panel message-card" aria-live="polite"><h2 class="section-title">給今天的自己</h2><div class="message-content" id="message-content"></div></section><section class="panel reward-card"><div class="reward-heading"><h2 class="section-title">連續三日小獎勵</h2><span class="reward-count" id="reward-count">待領 0</span></div><p class="reward-copy">連續三天不抽菸，就能轉一次獎勵轉盤。繼續累積，再解鎖下一次！</p><div class="wheel-wrap"><span class="wheel-pointer" aria-hidden="true">▼</span><canvas class="wheel-canvas" id="wheel-canvas" width="500" height="500" role="img" aria-label="獎勵轉盤，包含六種獎項"></canvas></div><button class="spin-button" id="spin-button" type="button" disabled>完成連續三天即可抽獎</button><p class="wheel-hint" id="wheel-hint" aria-live="polite">每連續三天可抽一次，獎項會保存在右側紀錄。</p></section><section class="panel history-card"><div class="history-header"><h2 class="section-title">獲獎紀錄</h2></div><div class="history-list" id="history-list"></div></section></aside></div><div class="confetti-note" id="confetti-note" aria-live="polite">我今天很棒，身體更健康哩，對小孩也很好 ❤️❤️❤️</div><div class="toast" id="toast" role="status" aria-live="polite"></div>`; // 建立日曆、獎勵轉盤與獲獎紀錄介面
  document.body.appendChild(app); // 將整個網站主畫面加入頁面
  document.title = "成為更好的自己 ❤️"; // 將瀏覽器分頁標題改為新的鼓勵文字
  document.querySelector(".brand span:last-child").textContent = "成為更好的自己 ❤️"; // 更新頁面品牌標題並加上愛心
  document.querySelector(".calendar-note").textContent = "單擊日期記錄無菸；雙擊日期輸入抽菸根數。誤打卡可按日期格右上角的 × 取消。"; // 清楚說明日期格的單擊、雙擊與取消操作
  const quoteCard = document.createElement("section"); // 建立每日勵志話語卡片
  quoteCard.className = "daily-quote"; // 套用每日勵志話語卡片樣式
  quoteCard.setAttribute("aria-live", "polite"); // 讓螢幕閱讀器知道每日話語已更新
  quoteCard.innerHTML = '<span class="quote-mark" aria-hidden="true">“</span><div><div class="quote-label">今天送給自己的話</div><div class="quote-text" id="daily-quote"></div></div>'; // 加入每日勵志話語版面
  document.querySelector(".calendar-panel").appendChild(quoteCard); // 將每日話語放在日曆下方的留白處
  const editor = document.createElement("div"); // 建立輸入抽菸根數的對話框
  editor.className = "smoke-dialog"; // 套用抽菸根數對話框樣式
  editor.id = "smoke-dialog"; // 設定對話框識別名稱
  editor.innerHTML = '<div class="dialog-backdrop"></div><section class="dialog-card" role="dialog" aria-modal="true" aria-labelledby="smoke-dialog-title"><button class="dialog-close" id="smoke-cancel" type="button" aria-label="關閉">×</button><div class="dialog-icon" aria-hidden="true">📝</div><h2 id="smoke-dialog-title">記錄抽菸根數</h2><p class="dialog-copy" id="smoke-dialog-date"></p><form id="smoke-form"><label for="smoke-count">今天抽了幾根？</label><div class="input-row"><input id="smoke-count" name="count" type="number" min="1" step="1" inputmode="numeric" placeholder="輸入根數" required><span>根</span></div><p class="form-error" id="smoke-error" aria-live="polite"></p><button class="spin-button" type="submit">保存紀錄</button><button class="dialog-cancel" id="smoke-cancel-secondary" type="button">先不記錄</button></form></section>'; // 建立具備輸入、驗證與取消操作的紀錄表單
  app.appendChild(editor); // 將抽菸根數對話框加入網站介面
  document.getElementById("smoke-cancel").addEventListener("click", closeSmokeEditor); // 註冊右上角關閉按鈕
  document.getElementById("smoke-cancel-secondary").addEventListener("click", closeSmokeEditor); // 註冊取消輸入按鈕
  editor.querySelector(".dialog-backdrop").addEventListener("click", closeSmokeEditor); // 點擊對話框背景時關閉輸入視窗
  document.getElementById("smoke-form").addEventListener("submit", saveSmokeRecord); // 註冊抽菸根數表單送出事件
  document.getElementById("today-chip").textContent = formatDate(todayKey()); // 在頁首顯示今天日期
  document.getElementById("prev-month").addEventListener("click", function () { // 註冊切換上一個月份事件
    currentMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1); // 將日曆切換至上一個月
    renderCalendar(); // 重新繪製切換後的日曆
  }); // 完成上一個月份按鈕事件
  document.getElementById("next-month").addEventListener("click", function () { // 註冊切換下一個月份事件
    const next = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1); // 計算下一個顯示月份
    const now = new Date(); // 取得目前日期與月份
    if (next.getFullYear() > now.getFullYear() || (next.getFullYear() === now.getFullYear() && next.getMonth() > now.getMonth())) return; // 禁止切換至未來月份
    currentMonth = next; // 將日曆切換至下一個月
    renderCalendar(); // 重新繪製切換後的日曆
  }); // 完成下一個月份按鈕事件
  document.getElementById("spin-button").addEventListener("click", spinWheel); // 註冊轉盤抽獎按鈕事件
  drawWheel(); // 首次繪製完整獎勵轉盤
  renderMessage(); // 顯示今天的鼓勵文字與連續紀錄
} // 完成頁面介面建立

function todayKey() { // 取得以本地時區格式化的今日日期
  const today = new Date(); // 讀取目前本地日期
  return dateKey(today); // 回傳年、月、日組成的日期識別碼
} // 完成今日日期識別碼建立

function dateKey(date) { // 將日期轉為固定排序的 YYYY-MM-DD 字串
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; // 組合補零後的日期字串
} // 完成日期識別碼格式化

function formatDate(key) { // 將日期識別碼格式化為中文日期
  const parts = key.split("-").map(Number); // 解析年、月、日數字
  return `${parts[0]} 年 ${parts[1]} 月 ${parts[2]} 日`; // 回傳容易閱讀的中文日期
} // 完成中文日期格式化

function renderCalendar() { // 依目前月份繪製日曆日期格
  const year = currentMonth.getFullYear(); // 取得目前顯示年份
  const month = currentMonth.getMonth(); // 取得目前顯示月份索引
  const firstWeekday = new Date(year, month, 1).getDay(); // 取得本月第一天的星期索引
  const daysInMonth = new Date(year, month + 1, 0).getDate(); // 取得本月總日數
  const grid = document.getElementById("calendar-grid"); // 取得日曆格容器
  document.getElementById("month-title").textContent = `${year} 年 ${month + 1} 月`; // 更新日曆月份標題
  grid.innerHTML = ""; // 清空舊月份的日期格
  for (let empty = 0; empty < firstWeekday; empty += 1) { // 為本月第一天前方建立空格
    const placeholder = document.createElement("div"); // 建立空白日期格元素
    placeholder.className = "day-cell empty"; // 設定空白日期格樣式
    placeholder.setAttribute("aria-hidden", "true"); // 將空白格標記為裝飾內容
    grid.appendChild(placeholder); // 將空白日期格加入日曆
  } // 完成月初空白格建立
  for (let day = 1; day <= daysInMonth; day += 1) { // 逐一建立本月每一天的日期格
    const key = dateKey(new Date(year, month, day)); // 取得此日期的識別碼
    const isChecked = store.days.includes(key); // 判斷此日期是否已有無菸打卡
    const smokedCount = store.smokes[key]; // 讀取此日期已記錄的抽菸根數
    const isSmoked = Number.isInteger(smokedCount) && smokedCount > 0; // 判斷此日期是否有有效的抽菸紀錄
    const isFuture = key > todayKey(); // 判斷此日期是否晚於今天
    const cell = document.createElement("div"); // 建立可供單擊與雙擊的日期格
    cell.className = `day-cell${key === todayKey() ? " today" : ""}${isChecked ? " checked" : ""}${isSmoked ? " smoked" : ""}${isFuture ? " future" : ""}`; // 依日期狀態套用對應樣式
    cell.setAttribute("role", "button"); // 將日期格標記為可操作控制項
    cell.setAttribute("tabindex", isFuture ? "-1" : "0"); // 讓可操作日期支援鍵盤瀏覽
    cell.setAttribute("aria-disabled", String(isFuture)); // 將未來日期標示為不可操作
    cell.setAttribute("aria-label", `${formatDate(key)}${isChecked ? "，無菸打卡，可按右上角取消" : isSmoked ? `，記錄抽菸 ${smokedCount} 根` : isFuture ? "，尚未到來" : "，單擊記錄無菸，雙擊記錄抽菸根數"}`); // 提供清楚的螢幕閱讀器說明
    const number = document.createElement("span"); // 建立日期數字元素
    number.className = "day-number"; // 套用日期數字樣式
    number.textContent = String(day); // 顯示本月日期數字
    cell.appendChild(number); // 將日期數字加入日期格
    if (isChecked) { // 判斷日期是否已完成無菸打卡
      const status = document.createElement("span"); // 建立打卡完成狀態文字
      status.className = "day-status"; // 套用打卡狀態樣式
      status.textContent = "很棒 ✓"; // 顯示完成鼓勵文字
      cell.appendChild(status); // 將完成狀態加入日期格
    } // 完成打卡狀態呈現
    if (isSmoked) { // 判斷此日期是否已有抽菸紀錄
      const status = document.createElement("span"); // 建立抽菸根數狀態文字
      status.className = "day-status"; // 套用日期狀態文字樣式
      status.textContent = `抽 ${smokedCount} 根`; // 保留當日抽菸根數紀錄但不延長哭臉顯示時間
      cell.appendChild(status); // 將抽菸狀態加入日期格
    } // 完成抽菸紀錄狀態呈現
    if (isChecked || isSmoked) { // 在無菸打卡或抽菸紀錄日期顯示取消按鈕
      const cancel = document.createElement("button"); // 建立取消日期紀錄的小按鈕
      cancel.type = "button"; // 避免取消按鈕提交表單
      cancel.className = "day-cancel"; // 套用日期格右上角的取消樣式
      cancel.textContent = "×"; // 顯示小型 X 符號
      cancel.setAttribute("aria-label", `取消 ${formatDate(key)} 的${isChecked ? "無菸打卡" : "抽菸紀錄"}`); // 說明此 X 會取消哪種日期紀錄
      cancel.addEventListener("click", function (event) { // 註冊取消日期紀錄的操作
        event.preventDefault(); // 避免按鈕執行預設表單行為
        event.stopPropagation(); // 避免按鈕觸發日期格單擊打卡
        cancelDateRecord(key); // 移除此日期的無菸打卡或抽菸紀錄
      }); // 完成取消日期紀錄事件綁定
      cell.appendChild(cancel); // 將取消按鈕放在日期格右上角
    } // 完成可打卡日期的互動綁定
    if (!isFuture) { // 允許今天與過去日期進行打卡或編輯抽菸紀錄
      let clickTimer = null; // 保存單擊延遲計時器以辨別雙擊操作
      cell.addEventListener("click", function (event) { // 註冊日期格單擊事件
        if (event.target.closest(".day-cancel")) return; // 避免取消按鈕被視為日期格點擊
        if (clickTimer !== null) { // 判斷是否已收到第一次單擊
          window.clearTimeout(clickTimer); // 取消尚未執行的單擊打卡
          clickTimer = null; // 清除單擊計時器狀態
          return; // 等待雙擊事件開啟抽菸紀錄
        } // 完成第二次單擊辨識
        clickTimer = window.setTimeout(function () { // 延後執行單擊避免與雙擊輸入衝突
          clickTimer = null; // 清除已完成的單擊計時器狀態
          markDay(key, cell); // 記錄無菸日期並檢查連續獎勵
        }, 500); // 等待雙擊辨識時間後才記錄無菸打卡
      }); // 完成單擊事件註冊
      cell.addEventListener("dblclick", function (event) { // 註冊日期格雙擊輸入事件
        event.preventDefault(); // 避免雙擊選取日期文字
        if (clickTimer !== null) window.clearTimeout(clickTimer); // 取消第一次單擊排定的無菸打卡
        clickTimer = null; // 清除日期格單擊計時器
        showSmokeEditor(key); // 開啟此日期的抽菸根數輸入視窗
      }); // 完成雙擊事件註冊
      cell.addEventListener("keydown", function (event) { // 註冊鍵盤操作以支援無障礙單擊打卡
        if (event.key === "Enter" || event.key === " ") { // 判斷是否按下 Enter 或空白鍵
          event.preventDefault(); // 避免空白鍵造成頁面捲動
          markDay(key, cell); // 以鍵盤記錄無菸日期
        } // 完成鍵盤打卡判斷
      }); // 完成日期格鍵盤事件綁定
    } // 完成可操作日期的事件綁定
    grid.appendChild(cell); // 將日期按鈕加入日曆格
  } // 完成本月日曆日期格建立
  renderMessage(); // 更新連續天數與鼓勵訊息
} // 完成日曆繪製

function prepareDailyQuote() { // 每日隨機挑選一則鼓勵自己的勵志話語
  const quotes = ["每一次選擇照顧自己，都是更好的開始。", "不用一次做到完美，今天比昨天多堅持一點就很好。", "你的努力也許很安靜，但每一步都算數。", "想改變的心，就是你已經在前進的證明。", "深呼吸，給自己一點時間，你正在慢慢變好。", "今天的你，值得為自己的勇敢感到驕傲。", "偶爾辛苦沒關係，重新開始永遠都來得及。", "把注意力放回自己身上，你比習慣更有力量。"]; // 準備每日隨機使用的正向鼓勵語句
  if (store.quoteDate !== todayKey() || !store.quote) { // 日期改變或尚無話語時重新抽選
    store.quoteDate = todayKey(); // 記錄此次勵志話語對應日期
    store.quote = quotes[Math.floor(Math.random() * quotes.length)]; // 隨機選出一則今日鼓勵語
    saveStore(); // 保存每日選擇以避免重新整理時改變
  } // 完成每日話語更新判斷
  document.getElementById("daily-quote").textContent = store.quote; // 將今日勵志話語顯示在日曆下方
} // 完成每日勵志話語設定

function showSmokeEditor(key) { // 開啟指定日期的抽菸根數輸入視窗
  editingSmokeDate = key; // 保存目前正在輸入的日期
  document.getElementById("smoke-dialog-date").textContent = formatDate(key); // 顯示正在記錄的日期
  document.getElementById("smoke-count").value = store.smokes[key] || ""; // 載入先前根數或顯示空白輸入欄
  document.getElementById("smoke-error").textContent = ""; // 清除上次輸入錯誤訊息
  document.getElementById("smoke-dialog").classList.add("open"); // 顯示抽菸根數輸入視窗
  document.getElementById("smoke-count").focus(); // 將鍵盤焦點放到根數輸入欄
} // 完成抽菸根數視窗開啟

function closeSmokeEditor() { // 關閉抽菸根數輸入視窗並捨棄未送出的內容
  document.getElementById("smoke-dialog").classList.remove("open"); // 隱藏抽菸根數輸入視窗
  editingSmokeDate = ""; // 清除目前編輯日期
} // 完成抽菸根數視窗關閉

function saveSmokeRecord(event) { // 驗證並保存抽菸根數紀錄
  event.preventDefault(); // 避免表單提交造成頁面重新載入
  const count = Number(document.getElementById("smoke-count").value); // 讀取使用者輸入的抽菸根數
  if (!Number.isInteger(count) || count < 1) { // 確認根數為正整數
    document.getElementById("smoke-error").textContent = "請輸入至少 1 根的整數；沒有抽菸可單擊打卡。"; // 清楚提示無效輸入並說明無菸打卡方式
    return; // 輸入無效時保留視窗供使用者修正
  } // 完成抽菸根數輸入驗證
  const key = editingSmokeDate; // 取得目前正在記錄的日期
  if (!key) return; // 編輯日期不存在時不保存無效紀錄
  store.smokes[key] = count; // 保存當日抽菸根數
  store.days = store.days.filter(function (day) { return day !== key; }); // 抽菸紀錄取代同一天的無菸打卡
  prunePendingRewards(); // 移除因日期紀錄變動而失效的尚未抽獎機會
  store.message = `${formatDate(key)}已記錄抽菸 ${count} 根，明天再給自己一次機會。`; // 保存溫和且不責備的提醒
  saveStore(); // 將抽菸紀錄與更新後的獎勵保存到瀏覽器
  closeSmokeEditor(); // 關閉根數輸入視窗
  renderCalendar(); // 更新日期格內的抽菸根數
  renderRewards(); // 更新待抽獎勵與獲獎紀錄
  showSadFace(count); // 顯示三秒哭臉提醒
} // 完成抽菸根數紀錄保存

function cancelDateRecord(key) { // 取消日期格上的無菸打卡或抽菸根數紀錄
  const hadCheck = store.days.includes(key); // 判斷此日期是否有無菸打卡
  const hadSmoke = Object.prototype.hasOwnProperty.call(store.smokes, key); // 判斷此日期是否有抽菸根數紀錄
  if (!hadCheck && !hadSmoke) return; // 日期沒有任何紀錄時不執行取消
  store.days = store.days.filter(function (day) { return day !== key; }); // 從無菸日期紀錄中移除此日
  delete store.smokes[key]; // 從抽菸根數紀錄中移除此日
  prunePendingRewards(); // 移除因打卡取消而失效的尚未抽獎機會
  store.message = hadSmoke ? `已取消 ${formatDate(key)} 的抽菸紀錄。` : `已取消 ${formatDate(key)} 的無菸打卡，可以重新記錄。`; // 依紀錄類型保存取消後的狀態提醒
  saveStore(); // 保存打卡取消與獎勵狀態
  renderCalendar(); // 更新日期格與連續無菸天數
  renderRewards(); // 更新待抽獎勵與獲獎紀錄
} // 完成日期紀錄取消

function prunePendingRewards() { // 移除因打卡紀錄改變而不再成立的待抽獎勵
  const validMilestones = new Set(); // 建立目前仍成立的連續三日里程碑日期集合
  store.days.slice().sort().forEach(function (key) { // 逐一檢查目前有效的無菸打卡日期
    const streak = getStreakEndingOn(key); // 計算截至該日的連續無菸天數
    if (streak >= 3 && streak % 3 === 0) validMilestones.add(key); // 記錄有效的三日里程碑
  }); // 完成有效里程碑日期整理
  store.rewards = store.rewards.filter(function (reward) { return reward.claimed || validMilestones.has(reward.unlockDate); }); // 保留已領獎紀錄與仍有效的待領獎勵
} // 完成待領獎勵有效性更新

function markDay(key, cell) { // 記錄無菸日期並檢查是否解鎖獎勵
  if (store.days.includes(key) || store.smokes[key] || key > todayKey()) return; // 避免重複打卡、抽菸紀錄衝突或記錄未來日期
  store.days.push(key); // 將此無菸日期加入紀錄
  store.days.sort(); // 依日期順序排列所有打卡資料
  const streak = getStreakEndingOn(key); // 計算截至這一天的連續無菸天數
  const unlockedCount = unlockCompletedMilestones(); // 檢查新打卡是否補成其他連續無菸階段
  if (unlockedCount > 0) { // 判斷此次打卡是否解鎖一個或多個獎勵
    store.message = `太厲害了！連續 ${Math.max(streak, getCurrentStreak())} 天無菸，已解鎖 ${unlockedCount} 次獎勵轉盤！`; // 保存解鎖獎勵的鼓勵訊息
    showToast(`連續無菸獎勵已解鎖 ${unlockedCount} 次！🎉`); // 提醒使用者有新獎勵可以抽取
  } else { // 一般無菸日期的完成狀態
    store.message = "我今天很棒，身體更健康哩，對小孩也很好 ❤️❤️❤️"; // 保存指定的無菸打卡鼓勵文字
  } // 完成依連續天數設定提示
  saveStore(); // 保存最新打卡與解鎖獎勵資料
  renderCalendar(); // 立即更新日期格與連續天數
  renderRewards(); // 立即更新可抽獎勵與獲獎紀錄
  launchFireworks(windowWidth / 2, windowHeight / 2); // 在畫面正中央施放煙火
  showCelebration(); // 顯示「今天很棒」慶祝文字
} // 完成無菸日期打卡

function getStreakEndingOn(key) { // 計算指定日期往前連續打卡的天數
  const checked = new Set(store.days); // 建立快速查找已打卡日期的集合
  const parts = key.split("-").map(Number); // 將日期識別碼解析為年月日
  const cursor = new Date(parts[0], parts[1] - 1, parts[2]); // 建立從指定日期開始倒數的日期指標
  let count = 0; // 初始化連續無菸天數計數
  while (checked.has(dateKey(cursor))) { // 只要當日已打卡就繼續往前計數
    count += 1; // 累加一個連續無菸日
    cursor.setDate(cursor.getDate() - 1); // 將日期指標移至前一天
  } // 遇到未打卡日期時結束連續計算
  return count; // 回傳指定日期結束時的連續天數
} // 完成連續無菸天數計算

function unlockCompletedMilestones() { // 檢查所有連續打卡日期並發放尚未建立的獎勵機會
  let unlockedCount = 0; // 初始化此次新解鎖的獎勵次數
  store.days.slice().sort().forEach(function (key) { // 依日期順序檢查每個已打卡日
    const streak = getStreakEndingOn(key); // 計算截至該日的連續無菸天數
    const alreadyUnlocked = store.rewards.some(function (reward) { return reward.unlockDate === key; }); // 檢查該階段是否已發放過獎勵
    if (streak >= 3 && streak % 3 === 0 && !alreadyUnlocked) { // 每逢新的連續三日里程碑建立一次獎勵
      store.rewards.push({ unlockDate: key, streak: streak, prize: "", claimed: false }); // 新增待抽取的獎勵機會
      unlockedCount += 1; // 累加此次新解鎖的獎勵次數
    } // 完成單一里程碑獎勵檢查
  }); // 完成所有已打卡日期的獎勵檢查
  return unlockedCount; // 回傳此次新解鎖的獎勵次數
} // 完成連續里程碑獎勵檢查

function getCurrentStreak() { // 取得目前最新的連續無菸天數
  if (store.days.length === 0) return 0; // 尚未打卡時回傳零天
  const sorted = store.days.slice().sort(); // 取得排序後且不修改原始資料的日期清單
  const latestParts = sorted[sorted.length - 1].split("-").map(Number); // 解析最近一次打卡日期
  const latest = new Date(latestParts[0], latestParts[1] - 1, latestParts[2]); // 建立最近一次打卡的本地日期
  const today = new Date(); // 取得今天的本地日期
  today.setHours(0, 0, 0, 0); // 將今天時間歸零以準確比較日期
  const daysSinceLatest = Math.floor((today.getTime() - latest.getTime()) / 86400000); // 計算距離最近一次打卡相隔幾天
  if (daysSinceLatest > 1) return 0; // 超過一天未打卡時目前連續天數歸零
  return getStreakEndingOn(sorted[sorted.length - 1]); // 計算最近一次打卡日結束的連續天數
} // 完成目前連續天數查詢

function renderMessage() { // 更新鼓勵文字與目前連續天數
  const message = document.getElementById("message-content"); // 取得鼓勵訊息容器
  const streakElement = document.getElementById("streak-value"); // 取得連續天數顯示容器
  if (!message || !streakElement) return; // 頁面尚未建立時略過此次更新
  const todayChecked = store.days.includes(todayKey()); // 判斷今天是否已完成無菸打卡
  const streak = getCurrentStreak(); // 計算目前連續無菸天數
  streakElement.innerHTML = `${streak} <small>天</small>`; // 更新頁首連續無菸天數
  if (todayChecked) { // 判斷今天是否已打卡
    message.innerHTML = `<span class="message-emoji" aria-hidden="true">🌟</span><span><strong>我今天很棒！</strong><br>身體更健康哩，對小孩也很好 ❤️❤️❤️</span>`; // 顯示今天完成打卡的肯定訊息
  } else if (store.message) { // 判斷是否有先前保存的鼓勵文字
    message.innerHTML = `<span class="message-emoji" aria-hidden="true">💚</span><span>${escapeHtml(store.message)}</span>`; // 顯示已保存的進度提醒
  } else { // 尚未完成今天打卡且沒有其他訊息
    message.innerHTML = `<span class="message-emoji" aria-hidden="true">☀️</span><span>今天的你，也值得一個無菸的開始。<br>完成打卡後，別忘了稱讚自己！</span>`; // 顯示每日打卡鼓勵
  } // 完成狀態對應鼓勵文字呈現
} // 完成鼓勵訊息更新

function renderRewards() { // 更新獎勵轉盤狀態與抽獎紀錄
  const pending = store.rewards.filter(function (reward) { return !reward.claimed; }); // 篩選尚未抽取的獎勵機會
  const history = store.rewards.filter(function (reward) { return reward.claimed && !reward.deleted; }).slice().reverse(); // 取得尚未移除且已抽中的獎項紀錄
  const button = document.getElementById("spin-button"); // 取得轉盤抽獎按鈕
  document.getElementById("reward-count").textContent = `待領 ${pending.length}`; // 顯示尚未抽取的次數
  button.disabled = pending.length === 0 || spinning; // 沒有待領獎勵或正在旋轉時停用按鈕
  button.textContent = pending.length > 0 ? `開始抽獎（還有 ${pending.length} 次）` : "完成連續三天即可抽獎"; // 依獎勵數量更新按鈕文字
  document.getElementById("wheel-hint").textContent = pending.length > 0 ? "太棒了！你的努力已經兌換成抽獎機會。" : "每連續三天可抽一次，獎項會保存在下方紀錄。"; // 更新轉盤操作提醒
  const historyList = document.getElementById("history-list"); // 取得獲獎紀錄列表容器
  historyList.innerHTML = ""; // 清空舊獲獎紀錄內容
  if (history.length === 0) { // 尚未抽取過任何獎勵時
    historyList.innerHTML = '<div class="history-empty">完成連續三天無菸，就能抽出你的第一份小獎勵！</div>'; // 顯示初始獲獎紀錄說明
    return; // 無紀錄時結束本次更新
  } // 完成空白獲獎紀錄處理
  history.forEach(function (reward) { // 逐筆顯示已抽取的獎勵
    const item = document.createElement("div"); // 建立一筆獲獎紀錄元素
    item.className = "history-item"; // 套用獲獎紀錄項目樣式
    const prize = document.createElement("span"); // 建立獎項內容文字元素
    prize.className = "history-prize"; // 套用獎項名稱樣式
    prize.textContent = `🎁 ${reward.prize}`; // 顯示已抽中的獎項名稱
    const date = document.createElement("span"); // 建立獲獎日期文字元素
    date.className = "history-date"; // 套用獲獎日期樣式
    date.textContent = formatDate(reward.unlockDate); // 顯示此次獎勵解鎖日期
    const redeem = document.createElement("button"); // 建立獎項兌換按鈕
    redeem.type = "button"; // 避免兌換按鈕提交表單
    redeem.className = "redeem-button"; // 套用獎項兌換按鈕樣式
    redeem.textContent = reward.redeemed ? "已兌換" : "兌換"; // 依兌換狀態更新按鈕文字
    redeem.disabled = Boolean(reward.redeemed); // 兌換完成後停用按鈕避免重複兌換
    redeem.setAttribute("aria-label", `${reward.redeemed ? "已兌換" : "兌換"}獎項：${reward.prize}`); // 提供兌換按鈕的無障礙說明
    redeem.addEventListener("click", function () { // 註冊此次獎項的兌換操作
      redeemReward(reward); // 保存此次獎項已兌換狀態
    }); // 完成兌換按鈕事件綁定
    const remove = document.createElement("button"); // 建立移除獲獎紀錄的小按鈕
    remove.type = "button"; // 避免移除按鈕提交表單
    remove.className = "history-remove"; // 套用獲獎紀錄 X 按鈕樣式
    remove.textContent = "×"; // 顯示 X 符號
    remove.setAttribute("aria-label", `移除獲獎紀錄：${reward.prize}`); // 提供移除按鈕的無障礙說明
    remove.addEventListener("click", function () { // 註冊移除此筆獲獎紀錄的事件
      removeRewardRecord(reward); // 隱藏獲獎紀錄並保留已使用的里程碑
    }); // 完成獲獎紀錄移除事件綁定
    item.appendChild(prize); // 將獎項名稱加入獲獎紀錄
    item.appendChild(date); // 將獲獎日期加入獲獎紀錄
    item.appendChild(redeem); // 將兌換按鈕加入獲獎紀錄
    item.appendChild(remove); // 將 X 按鈕加入獲獎紀錄
    historyList.appendChild(item); // 將獲獎紀錄加入列表
  }); // 完成所有獲獎紀錄呈現
} // 完成獎勵與獲獎紀錄更新

function redeemReward(reward) { // 標記指定獎項已完成兌換
  if (!reward.claimed || reward.redeemed) return; // 避免兌換未抽中或已兌換的獎項
  reward.redeemed = true; // 將獎項狀態更新為已兌換
  saveStore(); // 將兌換完成狀態保存到瀏覽器
  renderRewards(); // 更新按鈕文字並套用兌換完成樣式
  showToast(`「${reward.prize}」已兌換。`); // 提示獎項已完成兌換
} // 完成獎項兌換狀態更新

function removeRewardRecord(reward) { // 隱藏獲獎紀錄並避免重複發放同一里程碑
  if (!reward.claimed || reward.deleted) return; // 避免移除尚未抽取或已移除的紀錄
  reward.deleted = true; // 標記此獎項紀錄已移除但保留里程碑資料
  saveStore(); // 將移除狀態保存到瀏覽器
  renderRewards(); // 更新獲獎紀錄列表
  showToast("已移除此筆獲獎紀錄。"); // 提示紀錄已移除
} // 完成獲獎紀錄移除

function drawWheel() { // 使用 Canvas 繪製六等分的獎勵轉盤
  const wheel = document.getElementById("wheel-canvas"); // 取得轉盤畫布元素
  if (!wheel) return; // 頁面尚未建立時略過轉盤繪製
  const context = wheel.getContext("2d"); // 取得轉盤畫布的二維繪圖環境
  const center = wheel.width / 2; // 計算轉盤中心點位置
  const radius = center - 12; // 計算轉盤扇形半徑
  const colors = ["#f3d9b6", "#d9e8d5", "#f0d7d2", "#d9e4f0", "#f2e9bf", "#e7d9ed"]; // 設定六個柔和的獎項區塊顏色
  context.clearRect(0, 0, wheel.width, wheel.height); // 清除上次繪製的轉盤內容
  prizes.forEach(function (prize, index) { // 逐一繪製六個獎項扇形
    const start = -Math.PI / 2 + index * Math.PI / 3; // 計算扇形由正上方開始的角度
    const end = start + Math.PI / 3; // 計算扇形結束角度
    context.beginPath(); // 開始繪製新的扇形路徑
    context.moveTo(center, center); // 將路徑起點設定在轉盤中心
    context.arc(center, center, radius, start, end); // 沿圓弧繪製扇形外緣
    context.closePath(); // 封閉扇形路徑
    context.fillStyle = colors[index]; // 設定目前扇形的背景顏色
    context.fill(); // 填滿目前扇形
    context.strokeStyle = "#ffffff"; // 設定扇形之間的白色分隔線
    context.lineWidth = 5; // 設定扇形分隔線寬度
    context.stroke(); // 繪製扇形分隔線
    context.save(); // 暫存畫布目前的繪圖狀態
    context.translate(center, center); // 將繪圖原點移至轉盤中心
    context.rotate(start + Math.PI / 6); // 將文字旋轉到扇形中央方向
    context.textAlign = "right"; // 將文字對齊扇形外側
    context.textBaseline = "middle"; // 讓文字垂直置中
    context.fillStyle = "#35443a"; // 設定獎項文字顏色
    context.font = "700 20px 'Noto Sans TC', sans-serif"; // 設定轉盤獎項文字字型
    context.fillText(prize, radius - 22, 0, 150); // 將獎項名稱繪製在扇形內
    context.restore(); // 還原畫布繪圖狀態以繪製下一個扇形
  }); // 完成六個獎項扇形與文字繪製
  context.beginPath(); // 開始繪製轉盤中心圓
  context.arc(center, center, 17, 0, Math.PI * 2); // 建立轉盤中心圓形路徑
  context.fillStyle = "#ffffff"; // 設定轉盤中心圓為白色
  context.fill(); // 填滿轉盤中心圓
} // 完成獎勵轉盤繪製

function spinWheel() { // 執行轉盤動畫並保存抽出的獎項
  const reward = store.rewards.find(function (item) { return !item.claimed; }); // 取得最早尚未抽取的獎勵機會
  if (!reward || spinning) return; // 沒有可抽獎勵或正在旋轉時不重複執行
  spinning = true; // 標記轉盤開始旋轉
  const button = document.getElementById("spin-button"); // 取得轉盤按鈕以避免重複抽獎
  button.disabled = true; // 旋轉期間停用抽獎按鈕
  const index = Math.floor(Math.random() * prizes.length); // 隨機選出一個獎項索引
  const prize = prizes[index]; // 取得此次抽中的獎項名稱
  const wheel = document.getElementById("wheel-canvas"); // 取得要進行動畫的轉盤
  const finalAngle = 360 - (index * 60 + 30); // 計算中獎扇形中心對準上方指針所需角度
  const fullTurns = 360 * (5 + Math.floor(Math.random() * 3)); // 隨機設定五至七圈的完整旋轉
  wheel.style.transform = `rotate(${fullTurns + finalAngle}deg)`; // 以 CSS 平滑動畫旋轉轉盤
  document.getElementById("wheel-hint").textContent = "轉盤正在旋轉，看看你的努力帶來什麼驚喜！"; // 顯示轉盤正在抽獎的提示
  window.setTimeout(function () { // 等待四秒動畫結束後顯示抽獎結果
    reward.prize = prize; // 將抽獎結果寫入此次解鎖紀錄
    reward.claimed = true; // 將此獎勵機會標記為已抽取
    store.message = `恭喜抽中「${prize}」！你的堅持值得這份獎勵。`; // 保存抽獎結果鼓勵訊息
    spinning = false; // 標記轉盤動畫已結束
    saveStore(); // 將中獎結果保存到瀏覽器
    renderRewards(); // 更新轉盤狀態與獲獎紀錄
    renderMessage(); // 顯示此次中獎的鼓勵訊息
    showToast(`恭喜你抽中：${prize}！`); // 以提示訊息公布中獎結果
    showCelebration(); // 為抽獎結果播放慶祝煙火
    launchFireworks(windowWidth / 2, windowHeight / 2); // 在畫面中央施放抽獎慶祝煙火
    wheel.style.transition = "none"; // 清除轉盤動畫以便下次重新旋轉
    wheel.style.transform = `rotate(${finalAngle % 360}deg)`; // 保留中獎扇形朝向指針的靜止角度
    window.requestAnimationFrame(function () { // 等待瀏覽器完成轉盤靜止狀態繪製
      window.requestAnimationFrame(function () { // 於下一影格恢復下次抽獎所需動畫效果
        wheel.style.transition = ""; // 恢復樣式表中設定的轉盤旋轉動畫
      }); // 完成轉盤動畫效果恢復
    }); // 完成轉盤靜止狀態更新
  }, 4100); // 等待轉盤四秒動畫與少量緩衝時間
} // 完成轉盤抽獎流程

function launchFireworks(x, y) { // 在指定位置施放三秒煙火動畫
  const palette = [[246, 165, 104], [120, 177, 123], [245, 207, 114], [147, 174, 220], [221, 137, 153]]; // 設定煙火使用的柔和色彩
  for (let burst = 0; burst < 4; burst += 1) { // 安排四次錯開綻放讓動畫持續約三秒
    window.setTimeout(function () { // 依序延遲綻放煙火以延長動畫時間
      const centerX = constrain(x + random(-85, 85), 35, width - 35); // 計算煙火水平位置並限制在畫布內
      const centerY = constrain(y + random(-70, 50), 45, height - 90); // 計算煙火垂直位置並避開畫面邊緣
      const color = random(palette); // 隨機挑選一種煙火顏色
      const count = 38; // 設定每次綻放的煙火粒子數量
      for (let i = 0; i < count; i += 1) { // 建立煙火綻放的全部粒子
        const angle = TWO_PI * i / count + random(-0.08, 0.08); // 計算粒子向外噴射方向
        const speed = random(1.2, 4.1); // 隨機設定粒子初始飛行速度
        const life = random(48, 54); // 設定粒子存活時間以配合三秒煙火動畫
        fireworks.push({ x: centerX, y: centerY, vx: cos(angle) * speed, vy: sin(angle) * speed, life: life, maxLife: life, size: random(3, 6), color: color }); // 將新的煙火粒子加入動畫清單
      } // 完成單次煙火粒子建立
    }, burst * 700); // 將每次煙火綻放間隔設定為七百毫秒
  } // 完成四次煙火綻放建立
} // 完成煙火動畫啟動

function showCelebration() { // 顯示短暫的今日打卡鼓勵文字
  showTimedNote("我今天很棒，身體更健康哩，對小孩也很好 ❤️❤️❤️", false); // 顯示置中的無菸打卡慶祝文字
} // 完成打卡慶祝文字顯示

function showSadFace(count) { // 顯示三秒抽菸紀錄提醒
  showTimedNote(`😢 今天記錄了 ${count} 根，明天再繼續加油！`, true); // 在畫面正中央顯示三秒哭臉與抽菸根數
} // 完成抽菸提醒文字顯示

function showTimedNote(text, isSad) { // 顯示三秒後自動消失的中央提示文字
  const note = document.getElementById("confetti-note"); // 取得畫面中央慶祝文字元素
  note.textContent = text; // 更新慶祝或抽菸提醒內容
  note.classList.toggle("sad", isSad); // 依提示類型切換哭臉文字顏色
  note.classList.add("visible"); // 讓慶祝文字淡入畫面
  window.clearTimeout(showTimedNote.timeout); // 清除前一次動畫的計時器避免互相干擾
  showTimedNote.timeout = window.setTimeout(function () { // 設定三秒後淡出慶祝文字
    note.classList.remove("visible"); // 隱藏畫面中央慶祝文字
    note.classList.remove("sad"); // 清除哭臉提示樣式
  }, 3000); // 讓慶祝文字停留三秒
} // 完成三秒提示文字顯示

function showToast(text) { // 顯示畫面底部的狀態提示文字
  const toast = document.getElementById("toast"); // 取得頁面提示訊息元素
  toast.textContent = text; // 更新提示訊息內容
  toast.classList.add("visible"); // 顯示提示訊息
  window.clearTimeout(showToast.timeout); // 清除前一次提示計時器
  showToast.timeout = window.setTimeout(function () { // 設定三秒後隱藏提示
    toast.classList.remove("visible"); // 隱藏已顯示的提示訊息
  }, 3000); // 讓提示訊息停留三秒
} // 完成提示訊息顯示

function escapeHtml(value) { // 將使用者文字轉為安全的 HTML 純文字
  return String(value).replace(/[&<>"']/g, function (character) { // 找出所有需要跳脫的特殊字元
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }; // 對應特殊字元的 HTML 安全編碼
    return entities[character]; // 回傳目前特殊字元的安全編碼
  }); // 完成所有文字特殊字元跳脫
} // 完成 HTML 文字安全處理
