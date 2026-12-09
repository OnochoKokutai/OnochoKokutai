const SUPABASE_URL =[ "https://" + "wvuthkbrjvrgoaxpurwe" + ".supabase.co"].join("");
const SUPABASE_KEY = "sb_publishable_dBrL58S8bGdfeRH8nEcteQ_q3flo5qr";
const ADMIN_PASS = "homare45onocho";

let supabase = null;
try {
  if (SUPABASE_URL && SUPABASE_KEY && window.supabase) {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  } else {
    document.getElementById("setupNotice").style.display = "block";
  }
} catch (e) {
  console.error(e);
  document.getElementById("setupNotice").style.display = "block";
}

let currentTab = "blog";
let isAdmin = false;

let localData = JSON.parse(localStorage.getItem("onocho_data")) || {
  posts: [
    {
      id: 1, type: "blog", title: "小野町航空隊の公式サイトを開設しました！", event_info: "",
      body: "チームの活動記録や機体の紹介、大会参加のお知らせを発信していく公式ブログです！下のコメント欄から応援メッセージもお待ちしています。",
      media_url: "", media_type: "", created_at: "2026-12-09"
    },
    {
      id: 2, type: "notice", title: "冬季航空コンテスト参加のお知らせ", event_info: "開催日：2026年12月25日",
      body: "小野町航空隊として冬の大会に出場します！新型機体のテストフライトも順調です。応援よろしくお願いします！",
      media_url: "", media_type: "", created_at: "2026-12-09"
    },
    {
      id: 3, type: "aircraft", title: "初号機「ミント・ファルコン」", event_info: "",
      body: "軽量フレームを採用したチーム最初の主力機体です。安定したホバリングと滑らかな旋回性能が特徴です。隊員メニューから実際の飛行動画や写真を追加できます。",
      media_url: "", media_type: "", created_at: "2026-12-09"
    }
  ],
  about: "【小野町航空隊について】\n空を愛するメンバーが集まって結成されたチームです。\n機体の設計・製作からフライトテスト、各種大会への出場まで、みんなで楽しく活動しています！\n\n・活動拠点：小野町エリア\n・主な活動：機体開発、テストフライト、大会参加",
  hero_url: "",
  comments: [
    { id: 101, target_id: 1, author: "通りすがりのファン", text: "サイト開設おめでとうございます！機体の動画楽しみにしてます！", created_at: "2026-12-09 15:00" }
  ]
};

function saveLocal() { localStorage.setItem("onocho_data", JSON.stringify(localData)); }

function toggleAdmin() {
  if (!isAdmin) {
    const pw = prompt("隊員パスワードを入力してください");
    if (pw !== ADMIN_PASS) { alert("パスワードが違います"); return; }
    isAdmin = true;
    document.getElementById("adminPanel").style.display = "block";
    document.getElementById("adminBtn").classList.add("active");
    document.getElementById("adminBtn").textContent = "編集モード中";
  } else {
    isAdmin = false;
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
  document.getElementById("inputBody").value = type === "about" ? localData.about : "";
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
  let posts = localData.posts, comments = localData.comments, aboutText = localData.about, heroUrl = localData.hero_url;

  if (supabase) {
    try {
      const { data: pData } = await supabase.from("posts").select("*").order("id", { ascending: false });
      const { data: cData } = await supabase.from("comments").select("*").order("id", { ascending: true });
      const { data: sData } = await supabase.from("settings").select("*");
      if (pData && pData.length > 0) posts = pData;
      if (cData) comments = cData;
      if (sData) {
        const aRow = sData.find(r => r.key === "about");
        const hRow = sData.find(r => r.key === "hero_url");
        if (aRow) aboutText = aRow.value;
        if (hRow) heroUrl = hRow.value;
      }
    } catch (e) { console.error(e); }
  }

  const heroArea = document.getElementById("heroArea");
  if (heroUrl) {
    heroArea.innerHTML = `<img src="${heroUrl}" alt="OnochoKokutai メイン画像" class="hero-img">`;
  } else {
    heroArea.innerHTML = `<div class="hero-placeholder"><h1>OnochoKokutai</h1><p>小野町航空隊 公式ブログ＆機体紹介サイト</p></div>`;
  }

  if (currentTab === "about") {
    area.innerHTML = `<h2 class="section-title">小野町航空隊について</h2><div class="card"><div style="white-space:pre-wrap; font-size:1.02rem;">${escapeHtml(aboutText)}</div></div>${renderCommentSection(0, comments)}`;
    return;
  }

  const titles = { blog: "活動ブログ", notice: "大会参加のお知らせ", aircraft: "機体紹介" };
  const filtered = posts.filter(p => p.type === currentTab);
  if (filtered.length === 0) {
    area.innerHTML = `<h2 class="section-title">${titles[currentTab]}</h2><div class="card">まだ投稿がありません。</div>`;
    return;
  }

  let html = `<h2 class="section-title">${titles[currentTab]}</h2>` + (currentTab === "aircraft" ? `<div class="grid-2">` : "");
  filtered.forEach(item => {
    const mediaHtml = !item.media_url ? "" : (item.media_type && item.media_type.startsWith("video") ? `<video src="${item.media_url}" controls class="aircraft-media"></video>` : `<img src="${item.media_url}" alt="画像" class="aircraft-media">`);
    const badge = item.type === "notice" ? `<span class="notice-badge">大会情報</span>` : item.type === "blog" ? `<span class="blog-badge">ブログ</span>` : "";
    html += `<div class="card"><div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><div style="font-size:0.82rem; color:var(--muted);">${badge}${item.created_at} ${item.event_info ? "｜" + escapeHtml(item.event_info) : ""}</div>${isAdmin ? `<button class="btn-danger" onclick="deletePost(${item.id})">削除</button>` : ""}</div><h3 style="font-size:1.25rem; color:var(--primary-dark); margin-bottom:8px;">${escapeHtml(item.title)}</h3>${mediaHtml}<div style="white-space:pre-wrap; margin-top:10px;">${escapeHtml(item.body)}</div>${renderCommentSection(item.id, comments)}</div>`;
  });
  area.innerHTML = html + (currentTab === "aircraft" ? `</div>` : "");
}

function renderCommentSection(targetId, allComments) {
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
      if (supabase) await supabase.from("settings").upsert({ key: "about", value: body }); else { localData.about = body; saveLocal(); }
      alert("「チームについて」を更新しました！"); switchTab("about"); return;
    }
    let mediaUrl = "", mediaType = "", file = fileInput.files[0];
    if (file) {
      mediaType = file.type;
      if (supabase) {
        const fileName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, "")}`;
        const { error: upErr } = await supabase.storage.from("media").upload(fileName, file);
        if (upErr) throw upErr;
        mediaUrl = supabase.storage.from("media").getPublicUrl(fileName).data.publicUrl;
      } else {
        mediaUrl = await new Promise(r => { const reader = new FileReader(); reader.onload = e => r(e.target.result); reader.readAsDataURL(file); });
      }
    }
    if (type === "hero") {
      if (supabase) await supabase.from("settings").upsert({ key: "hero_url", value: mediaUrl }); else { localData.hero_url = mediaUrl; saveLocal(); }
      fileInput.value = ""; alert("スタート画面のメイン画像を更新しました！"); renderTab(); return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (supabase) await supabase.from("posts").insert([{ type, title, event_info: eventInfo, body, media_url: mediaUrl, media_type: mediaType, created_at: today }]);
    else { localData.posts.unshift({ id: Date.now(), type, title, event_info: eventInfo, body, media_url: mediaUrl, media_type: mediaType, created_at: today }); saveLocal(); }
    document.getElementById("inputTitle").value = ""; document.getElementById("inputEventInfo").value = ""; document.getElementById("inputBody").value = ""; fileInput.value = "";
    alert("公開しました！"); switchTab(type);
  } catch (err) { alert("エラーが発生しました: " + err.message); }
  finally { btn.disabled = false; btn.textContent = "公開する"; }
}

async function addComment(targetId) {
  const author = document.getElementById(`c-author-${targetId}`).value.trim() || "匿名隊員", text = document.getElementById(`c-text-${targetId}`).value.trim();
  if (!text) { alert("コメントを入力してください"); return; }
  const now = new Date().toLocaleString("ja-JP", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  if (supabase) await supabase.from("comments").insert([{ target_id: targetId, author, text, created_at: now }]);
  else { localData.comments.push({ id: Date.now(), target_id: targetId, author, text, created_at: now }); saveLocal(); }
  renderTab();
}

async function deletePost(id) {
  if (!confirm("この記事を削除しますか？")) return;
  if (supabase) await supabase.from("posts").delete().eq("id", id); else { localData.posts = localData.posts.filter(p => p.id !== id); saveLocal(); }
  renderTab();
}

async function deleteComment(id) {
  if (!confirm("このコメントを削除しますか？")) return;
  if (supabase) await supabase.from("comments").delete().eq("id", id); else { localData.comments = localData.comments.filter(c => c.id !== id); saveLocal(); }
  renderTab();
}

function escapeHtml(str) { return !str ? "" : str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

renderTab();
