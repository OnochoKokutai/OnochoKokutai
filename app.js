const SUPABASE_URL = ["https://", "wvuthkbrjvrgoaxpurwe", ".supabase.co"].join("");
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2dXRoa2JyanZyZ29heHB1cndlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3OTkyNjcsImV4cCI6MjExMjM3NTI2N30.y8qOzK9NZ3ZNsEU8XWjv-d18iD9B740Q7KDJs1x_6Rk";

const noticeEl = document.getElementById("setupNotice");
let currentTab = "blog";
let accessToken = "";
let cacheData = { posts: [], comments: [], about: "【小野町航空隊について】\n空を愛するメンバーが集まって結成されたチームです。", hero_url: "" };

function getHeaders(extra = {}) {
  return {
    "apikey": SUPABASE_KEY,
    "Authorization": "Bearer " + (accessToken || SUPABASE_KEY),
    "Content-Type": "application/json",
    "Prefer": "return=representation",
    ...extra
  };
}

async function toggleAdmin() {
  if (!accessToken) {
    const email = prompt("隊員メールアドレスを入力してください", "hikorobo.aiueo@gmail.com");
    if (!email) return;
    const password = prompt("隊員パスワードを入力してください");
    if (!password) return;

    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: { "apikey": SUPABASE_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        alert("ログイン失敗：メールアドレスまたはパスワードが違います");
        return;
      }
      accessToken = data.access_token;
      document.getElementById("adminPanel").style.display = "block";
      document.getElementById("adminBtn").classList.add("active");
      document.getElementById("adminBtn").textContent = "編集モード中（ログアウト）";
    } catch (e) {
      alert("通信エラー：" + e.message);
      return;
    }
  } else {
    accessToken = "";
    document.getElementById("adminPanel").style.display = "none";
    document.getElementById("adminBtn").classList.remove("active");
    document.getElementById("adminBtn").textContent = "隊員メニュー";
  }
  renderTab();
}

function updateFormFields() {
  const type = document.getElementById("postType").value;
  document.getElementById("titleGroup").style.display = (type === "about" || type === "hero") ? "none" : "block";
  document.getElementById("mediaGroup").style.display = type === "about" ? "none" : "block";
  document.getElementById("bodyGroup").style.display = type === "hero" ? "none" : "block";
  document.getElementById("dateGroup").style.display = type === "notice" ? "block" : "none";
  document.getElementById("titleLabel").textContent = type === "aircraft" ? "機体名" : "タイトル";
  document.getElementById("bodyLabel").textContent = type === "aircraft" ? "機体の説明・スペック" : "本文";
  document.getElementById("mediaLabel").textContent = type === "hero" ? "スタート画面に載せる画像を選択（JPG/PNGなど）" : "画像または動画ファイルをアップロード（任意・MP4/JPG/PNGなど）";
  document.getElementById("inputBody").value = type === "about" ? cacheData.about : "";
}

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
  document.getElementById("tab-" + tab).classList.add("active");
  renderTab();
}
async function renderTab() {
  const area = document.getElementById("contentArea");
  area.innerHTML = `<p style="color:var(--muted);">読み込み中...</p>`;
  try {
    const headers = getHeaders();
    const [pRes, cRes, sRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/posts?select=*&order=id.desc`, { headers }),
      fetch(`${SUPABASE_URL}/rest/v1/comments?select=*&order=id.asc`, { headers }),
      fetch(`${SUPABASE_URL}/rest/v1/settings?select=*`, { headers })
    ]);
    if (!pRes.ok) throw new Error("データ取得失敗 (" + pRes.status + ")");
    cacheData.posts = await pRes.json();
    cacheData.comments = await cRes.json();
    const sData = await sRes.json();
    const aRow = sData.find(r => r.key === "about");
    const hRow = sData.find(r => r.key === "hero_url");
    if (aRow) cacheData.about = aRow.value;
    if (hRow) cacheData.hero_url = hRow.value;
    noticeEl.style.display = "none";
  } catch (e) {
    noticeEl.textContent = "通信エラー：" + e.message;
    noticeEl.style.display = "block";
  }

  const heroArea = document.getElementById("heroArea");
  heroArea.innerHTML = cacheData.hero_url
    ? `<img src="${cacheData.hero_url}" alt="OnochoKokutai メイン画像" class="hero-img">`
    : `<div class="hero-placeholder"><h1>OnochoKokutai</h1><p>小野町航空隊 公式ブログ＆機体紹介サイト</p></div>`;

  if (currentTab === "about") {
    area.innerHTML = `<h2 class="section-title">小野町航空隊について</h2><div class="card"><div style="white-space:pre-wrap; font-size:1.02rem;">${escapeHtml(cacheData.about)}</div></div>${renderCommentSection(0, cacheData.comments)}`;
    return;
  }

  const titles = { blog: "活動ブログ", notice: "大会参加のお知らせ", aircraft: "機体紹介" };
  const filtered = cacheData.posts.filter(p => p.type === currentTab);
  if (filtered.length === 0) {
    area.innerHTML = `<h2 class="section-title">${titles[currentTab]}</h2><div class="card">まだ投稿がありません。右上の「隊員メニュー」から最初の記事を投稿してみよう！</div>`;
    return;
  }

  const isAdmin = Boolean(accessToken);
  let html = `<h2 class="section-title">${titles[currentTab]}</h2>` + (currentTab === "aircraft" ? `<div class="grid-2">` : "");
  filtered.forEach(item => {
    const mediaHtml = !item.media_url ? "" : (item.media_type && item.media_type.startsWith("video") ? `<video src="${item.media_url}" controls class="aircraft-media"></video>` : `<img src="${item.media_url}" alt="画像" class="aircraft-media">`);
    const badge = item.type === "notice" ? `<span class="notice-badge">大会情報</span>` : item.type === "blog" ? `<span class="blog-badge">ブログ</span>` : "";
    html += `<div class="card"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><div style="font-size:0.82rem; color:var(--muted);">${badge}${item.created_at} ${item.event_info ? "｜" + escapeHtml(item.event_info) : ""}</div>${isAdmin ? `<button class="btn-danger" onclick="deletePost(${item.id})">削除</button>` : ""}</div><h3 style="font-size:1.25rem; color:var(--primary-dark); margin-bottom:8px;">${escapeHtml(item.title)}</h3>${mediaHtml}<div style="white-space:pre-wrap; margin-top:10px;">${escapeHtml(item.body)}</div>${renderCommentSection(item.id, cacheData.comments)}</div>`;
  });
  area.innerHTML = html + (currentTab === "aircraft" ? `</div>` : "");
}

function renderCommentSection(targetId, allComments) {
  const isAdmin = Boolean(accessToken);
  const list = allComments.filter(c => c.target_id === targetId);
  const listHtml = list.length === 0 ? `<p style="font-size:0.85rem; color:var(--muted);">まだコメントはありません。最初のコメントを書いてみよう！</p>` : list.map(c => `<div class="comment-item"><span class="comment-author">${escapeHtml(c.author)}</span><span class="comment-date">${c.created_at}</span>${isAdmin ? `<button class="btn-danger" style="float:right;" onclick="deleteComment(${c.id})">削除</button>` : ""}<div class="comment-text">${escapeHtml(c.text)}</div></div>`).join("");
  return `<div class="comment-box"><div style="font-weight:bold; font-size:0.9rem; margin-bottom:8px; color:var(--primary-dark);">コメント欄（ログイン不要）</div>${listHtml}<div style="margin-top:12px; display:flex; flex-direction:column; gap:8px;"><input type="text" id="c-author-${targetId}" placeholder="お名前（例：航空ファン）" style="padding:8px; border:1px solid var(--border); border-radius:6px;"><textarea id="c-text-${targetId}" placeholder="応援メッセージや感想を入力..." style="padding:8px; border:1px solid var(--border); border-radius:6px; min-height:60px;"></textarea><button class="btn" style="align-self:flex-start; padding:6px 14px; font-size:0.85rem;" onclick="addComment(${targetId})">コメントを送信</button></div></div>`;
}

async function submitContent() {
  const type = document.getElementById("postType").value, title = document.getElementById("inputTitle").value.trim(), eventInfo = document.getElementById("inputEventInfo").value.trim(), body = document.getElementById("inputBody").value.trim(), fileInput = document.getElementById("inputMedia"), btn = document.getElementById("submitBtn");
  if (type !== "about" && type !== "hero" && (!title || !body)) { alert("タイトルと本文を入力してください"); return; }
  if (type === "hero" && !fileInput.files[0]) { alert("画像ファイルを選択してください"); return; }
  btn.disabled = true; btn.textContent = "アップロード中...";
  try {
    if (type === "about") {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/settings`, { method: "POST", headers: getHeaders({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({ key: "about", value: body }) });
      if (!res.ok) throw new Error("更新失敗 (" + res.status + ")");
      alert("「チームについて」を更新しました！"); switchTab("about"); return;
    }
    let mediaUrl = "", mediaType = "", file = fileInput.files[0];
    if (file) {
      mediaType = file.type;
      const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
      const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/media/${fileName}`, {
        method: "POST",
        headers: { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + accessToken, "Content-Type": file.type || "application/octet-stream" },
        body: file
      });
      if (!upRes.ok) throw new Error("ファイルアップロード失敗 (" + upRes.status + ")");
      mediaUrl = `${SUPABASE_URL}/storage/v1/object/public/media/${fileName}`;
    }
    if (type === "hero") {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/settings`, { method: "POST", headers: getHeaders({ "Prefer": "resolution=merge-duplicates" }), body: JSON.stringify({ key: "hero_url", value: mediaUrl }) });
      if (!res.ok) throw new Error("画像更新失敗 (" + res.status + ")");
      fileInput.value = ""; alert("スタート画面のメイン画像を更新しました！"); renderTab(); return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const insRes = await fetch(`${SUPABASE_URL}/rest/v1/posts`, { method: "POST", headers: getHeaders(), body: JSON.stringify({ type, title, event_info: eventInfo, body, media_url: mediaUrl, media_type: mediaType, created_at: today }) });
    if (!insRes.ok) throw new Error("投稿保存失敗 (" + insRes.status + ")");
    document.getElementById("inputTitle").value = ""; document.getElementById("inputEventInfo").value = ""; document.getElementById("inputBody").value = ""; fileInput.value = "";
    alert("公開しました！"); switchTab(type);
  } catch (err) { alert("エラーが発生しました: " + err.message); }
  finally { btn.disabled = false; btn.textContent = "公開する"; }
}

async function addComment(targetId) {
  const author = document.getElementById(`c-author-${targetId}`).value.trim() || "匿名隊員", text = document.getElementById(`c-text-${targetId}`).value.trim();
  if (!text) { alert("コメントを入力してください"); return; }
  const now = new Date().toLocaleString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/comments`, { method: "POST", headers: getHeaders(), body: JSON.stringify({ target_id: targetId, author, text, created_at: now }) });
  if (!res.ok) { alert("コメント送信に失敗しました"); return; }
  renderTab();
}

async function deletePost(id) {
  if (!confirm("この記事を削除しますか？")) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/posts?id=eq.${id}`, { method: "DELETE", headers: getHeaders() });
  if (!res.ok) { alert("削除に失敗しました"); return; }
  renderTab();
}

async function deleteComment(id) {
  if (!confirm("このコメントを削除しますか？")) return;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/comments?id=eq.${id}`, { method: "DELETE", headers: getHeaders() });
  if (!res.ok) { alert("削除に失敗しました"); return; }
  renderTab();
}

function escapeHtml(str) { return !str ? "" : str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

renderTab();
