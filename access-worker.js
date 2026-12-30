// ForgePocket access server (Cloudflare Worker + D1).
// One file: the app API (/api/*), the admin API (/admin/api/*) and the admin website (/).
// Secrets:  ADMIN_PASSWORD, SERVER_SECRET (random, 32+ characters)
// Optional: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID (message when a new device is activated)
// Binding:  DB (a D1 database). The tables are created automatically.

const ADMIN_HTML = "<!doctype html>\n<html lang=\"fa\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n<meta name=\"color-scheme\" content=\"light dark\">\n<title>ForgePocket · مدیریت دسترسی</title>\n<link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css\">\n<style nonce=\"__NONCE__\">:root{\n  --bg:#f5f6fb;--card:#ffffff;--text:#151a26;--muted:#667085;--line:#e4e7ef;\n  --primary:#4f46e5;--primary-2:#6366f1;--primary-ink:#ffffff;\n  --ok:#0f9d58;--ok-bg:#e6f6ee;--warn:#b7791f;--warn-bg:#fdf3dc;--bad:#d92d20;--bad-bg:#fdecea;--off:#667085;--off-bg:#eef0f5;\n  --shadow:0 1px 2px rgba(16,24,40,.05),0 6px 18px rgba(16,24,40,.06);--radius:16px;\n}\n[data-theme=dark]{\n  --bg:#0d1017;--card:#151a24;--text:#e9edf5;--muted:#98a2b3;--line:#252d3c;\n  --primary:#8187ff;--primary-2:#9aa0ff;--primary-ink:#0b0d14;\n  --ok:#41c98a;--ok-bg:#12281f;--warn:#e7b04a;--warn-bg:#2b2310;--bad:#ff7a6e;--bad-bg:#32181a;--off:#98a2b3;--off-bg:#1e2533;\n  --shadow:0 1px 2px rgba(0,0,0,.4),0 8px 24px rgba(0,0,0,.35);\n}\n*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\nhtml{direction:rtl;color-scheme:light dark}\nbody{margin:0;background:var(--bg);color:var(--text);font-family:'Vazirmatn',system-ui,-apple-system,'Segoe UI',Tahoma,sans-serif;font-size:15px;line-height:1.7}\nh2{font-size:20px;margin:0}h3{font-size:16px;margin:0}\np{margin:0}\na{color:inherit;text-decoration:none}\ncode{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}\n.muted{color:var(--muted)}.small{font-size:13px}.hidden{display:none!important}.pad{padding:14px}\n.offscreen{position:fixed;opacity:0;pointer-events:none;inset-block-start:0}\n.ico{display:inline-flex;align-items:center;justify-content:center}\n.center{display:flex;justify-content:center;padding:48px 0}\n.spin{width:30px;height:30px;border-radius:50%;border:3px solid var(--line);border-top-color:var(--primary);animation:spin .8s linear infinite}\n@keyframes spin{to{transform:rotate(360deg)}}\n\n/* layout */\n.top{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}\n.brand{display:flex;align-items:center;gap:10px;font-weight:700}\n.logo{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:11px;background:linear-gradient(135deg,var(--primary),var(--primary-2));color:var(--primary-ink)}\n.logo.big{width:54px;height:54px;border-radius:17px;margin-inline:auto}\n.page{max-width:760px;margin:0 auto;padding:16px 16px 120px;display:flex;flex-direction:column;gap:14px}\n.tabs{position:fixed;inset-inline:0;bottom:0;z-index:6;display:flex;justify-content:space-around;padding:8px 8px calc(8px + env(safe-area-inset-bottom));background:var(--card);border-top:1px solid var(--line)}\n.tab{flex:1;max-width:130px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 4px;border-radius:12px;color:var(--muted);font-size:12px}\n.tab.on{color:var(--primary);background:color-mix(in srgb,var(--primary) 10%,transparent);font-weight:700}\n.auth{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}\n.auth .card{width:100%;max-width:380px;text-align:center}\n.auth .stack{align-items:stretch}\n\n/* building blocks */\n.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);padding:16px}\n.stack{display:flex;flex-direction:column;gap:12px}\n.row{display:flex;align-items:center;gap:8px}.row.between{justify-content:space-between}.row.end{justify-content:flex-end}\n.grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px}\n.list{margin:0;padding-inline-start:20px;text-align:start}\n.link{color:var(--primary);font-size:14px;font-weight:600}\n.back{display:inline-flex;align-items:center;gap:4px;color:var(--muted);font-size:14px;align-self:flex-start}\n.back .ico{transform:scaleX(-1)}\n.banner{display:block;padding:12px 14px;border-radius:12px;font-weight:600}\n.banner.bad{background:var(--bad-bg);color:var(--bad)}\n.form-error{color:var(--bad);min-height:20px;font-size:14px}\n\n/* buttons */\n.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;border-radius:12px;padding:11px 18px;font:inherit;font-weight:700;cursor:pointer;background:var(--card);color:var(--text);transition:transform .08s,opacity .15s}\n.btn:active{transform:scale(.98)}.btn[disabled]{opacity:.5;cursor:default}\n.btn.primary{background:linear-gradient(135deg,var(--primary),var(--primary-2));color:var(--primary-ink)}\n.btn.ghost{background:transparent;border:1px solid var(--line)}\n.btn.danger{background:var(--bad);color:#fff}\n.btn.sm{padding:7px 12px;font-size:13px;border-radius:10px}\n.btn.block{width:100%}\n.icon-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border:0;border-radius:11px;background:transparent;color:var(--muted);cursor:pointer;font:inherit;font-size:20px}\n.icon-btn:active{background:var(--off-bg)}\n.fab{position:fixed;inset-inline-end:18px;bottom:86px;z-index:7;width:56px;height:56px;border:0;border-radius:18px;background:linear-gradient(135deg,var(--primary),var(--primary-2));color:var(--primary-ink);box-shadow:0 8px 22px rgba(79,70,229,.4);cursor:pointer;display:flex;align-items:center;justify-content:center}\n\n/* inputs */\ninput[type=text],input[type=password],input[type=search],input[type=date],textarea{width:100%;font:inherit;color:var(--text);background:var(--card);border:1px solid var(--line);border-radius:12px;padding:11px 13px;outline:none}\ninput:focus,textarea:focus{border-color:var(--primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--primary) 20%,transparent)}\ntextarea{resize:vertical}\n.field{display:flex;flex-direction:column;gap:6px}.field>span{font-size:13px;color:var(--muted);font-weight:600}\n.stepper{display:inline-flex;align-items:center;gap:14px;align-self:flex-start;border:1px solid var(--line);border-radius:12px;padding:2px 6px}\n.count{min-width:28px;text-align:center;font-weight:700;font-size:17px}\n.chips{display:flex;gap:8px;flex-wrap:wrap}\n.chip{border:1px solid var(--line);background:var(--card);color:var(--text);border-radius:999px;padding:6px 14px;font:inherit;font-size:13px;cursor:pointer}\n.chip.on{background:var(--primary);border-color:var(--primary);color:var(--primary-ink);font-weight:700}\n\n/* switch */\n.switch{display:inline-flex;align-items:center;gap:10px;cursor:pointer}\n.switch input{position:absolute;opacity:0;pointer-events:none}\n.sw{position:relative;width:44px;height:26px;border-radius:999px;background:var(--line);transition:background .18s}\n.sw::after{content:'';position:absolute;top:3px;inset-inline-start:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:inset-inline-start .18s}\n.switch input:checked+.sw{background:var(--ok)}\n.switch input:checked+.sw::after{inset-inline-start:21px}\n.switch input:focus-visible+.sw{outline:2px solid var(--primary);outline-offset:2px}\n.sw-l{font-size:14px}\n\n/* data */\n.badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:700}\n.b-ok{background:var(--ok-bg);color:var(--ok)}.b-off{background:var(--off-bg);color:var(--off)}.b-warn{background:var(--warn-bg);color:var(--warn)}\n.stat{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;box-shadow:var(--shadow)}\n.stat-n{font-size:30px;font-weight:800;line-height:1.2}.stat-l{color:var(--muted);font-size:13px}\n.stat.ok .stat-n{color:var(--ok)}.stat.warn .stat-n{color:var(--warn)}\n.key-card{display:flex;flex-direction:column;gap:10px;cursor:pointer}\n.key-name{font-weight:700;font-size:16px}\n.keyline{background:var(--off-bg);border-radius:12px;padding:4px 6px 4px 12px}\n.key-m{font-size:14px;letter-spacing:.5px;overflow-wrap:anywhere}\n.usage{display:flex;flex-direction:column;gap:5px}\n.bar{height:8px;border-radius:999px;background:var(--line);overflow:hidden}\n.fill{display:block;height:100%;border-radius:999px;background:var(--primary)}.fill.full{background:var(--warn)}\n.usage-t{font-size:13px;color:var(--muted)}\n.keybox{display:flex;flex-direction:column;gap:10px;background:var(--card);border:1px dashed var(--primary);border-radius:var(--radius);padding:14px}\n.keybox code{font-size:15px;font-weight:700;letter-spacing:.6px;text-align:center;overflow-wrap:anywhere}\n.keybox.big code{font-size:18px}\n.keybox .row{justify-content:center}\n.info{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--line);padding-top:10px}\n.info b{font-weight:600;text-align:end}\n.device{gap:2px}\n.events{list-style:none;margin:0;padding:6px 14px}\n.event{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid var(--line)}\n.event:last-child{border-bottom:0}\n.event-body{flex:1;min-width:0}\n.event-t{font-size:14px}\n.dot{width:10px;height:10px;border-radius:50%;margin-top:8px;flex:none;background:var(--off)}\n.dot.ok{background:var(--ok)}.dot.bad{background:var(--bad)}.dot.warn{background:var(--warn)}.dot.info{background:var(--primary)}\n.empty{text-align:center;padding:28px 12px;display:flex;flex-direction:column;gap:10px;align-items:center}\n.empty-ico{width:56px;height:56px;border-radius:18px;background:var(--off-bg);color:var(--muted);display:flex;align-items:center;justify-content:center}\n.danger-zone{border-color:color-mix(in srgb,var(--bad) 40%,var(--line))}\n.ok-mark{width:52px;height:52px;border-radius:16px;background:var(--ok-bg);color:var(--ok);display:flex;align-items:center;justify-content:center;margin-inline:auto}\n\n/* overlays */\n.backdrop{position:fixed;inset:0;z-index:20;background:rgba(10,12,20,.55);display:flex;align-items:flex-end;justify-content:center}\n.sheet{width:100%;max-width:520px;max-height:92vh;overflow:auto;background:var(--card);border-radius:22px 22px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom));animation:up .2s ease-out}\n@keyframes up{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}\n@media (min-width:600px){.backdrop{align-items:center}.sheet{border-radius:22px}.tabs{max-width:760px;margin-inline:auto;border-radius:18px 18px 0 0;border:1px solid var(--line)}}\n#toasts{position:fixed;inset-inline:0;bottom:92px;z-index:30;display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}\n.toast{background:var(--text);color:var(--bg);padding:10px 18px;border-radius:12px;font-size:14px;box-shadow:var(--shadow);animation:up .2s ease-out}\n.toast.ok{background:var(--ok);color:#fff}.toast.bad{background:var(--bad);color:#fff}\n</style>\n</head>\n<body>\n<div id=\"view\"><div class=\"center\"><div class=\"spin\"></div></div></div>\n<div id=\"toasts\" aria-live=\"polite\"></div>\n<script nonce=\"__NONCE__\">'use strict';\n// ForgePocket access admin site. No framework, no build step. All text from the server is\n// inserted with textContent (never innerHTML), so device names cannot inject markup.\n\nconst view = () => document.getElementById('view');\n\n// ---------------------------------------------------------------- tiny DOM helper\nfunction h(tag, attrs, ...children) {\n  const el = document.createElement(tag);\n  if (attrs) {\n    for (const [k, v] of Object.entries(attrs)) {\n      if (v === null || v === undefined || v === false) continue;\n      if (k === 'class') el.className = v;\n      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);\n      else if (k === 'value') el.value = v;\n      else if (k === 'checked') el.checked = !!v;\n      else if (k === 'disabled') el.disabled = !!v;\n      else el.setAttribute(k, v === true ? '' : String(v));\n    }\n  }\n  for (const c of children.flat(Infinity)) {\n    if (c === null || c === undefined || c === false) continue;\n    el.append(typeof c === 'object' ? c : document.createTextNode(String(c)));\n  }\n  return el;\n}\n\nconst ICONS = {\n  home: '<path d=\"M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z\"/>',\n  key: '<circle cx=\"8\" cy=\"15\" r=\"4\"/><path d=\"M11 12.5 20 4m-3 3 2.5 2.5M14 10l2 2\"/>',\n  pulse: '<path d=\"M3 12h4l2.5-6 5 12 2.5-6H21\"/>',\n  gear: '<circle cx=\"12\" cy=\"12\" r=\"3\"/><path d=\"M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z\"/>',\n  plus: '<path d=\"M12 5v14M5 12h14\"/>',\n  copy: '<rect x=\"9\" y=\"9\" width=\"11\" height=\"11\" rx=\"2\"/><path d=\"M5 15V6a2 2 0 0 1 2-2h9\"/>',\n  eye: '<path d=\"M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>',\n  eyeOff: '<path d=\"M3 3l18 18M10.6 6.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.5 6.8C3.8 8.6 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4-.9\"/>',\n  share: '<circle cx=\"18\" cy=\"5\" r=\"2.5\"/><circle cx=\"6\" cy=\"12\" r=\"2.5\"/><circle cx=\"18\" cy=\"19\" r=\"2.5\"/><path d=\"m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6\"/>',\n  back: '<path d=\"m9 6 6 6-6 6\"/>',\n  trash: '<path d=\"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3\"/>',\n  sun: '<circle cx=\"12\" cy=\"12\" r=\"4\"/><path d=\"M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4\"/>',\n  moon: '<path d=\"M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z\"/>',\n  logout: '<path d=\"M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M19 12H9\"/>',\n  shield: '<path d=\"M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z\"/><path d=\"m9 12 2 2 4-4\"/>',\n};\nfunction icon(name, size) {\n  const s = document.createElement('span');\n  s.className = 'ico';\n  s.innerHTML =\n    '<svg viewBox=\"0 0 24 24\" width=\"' + (size || 20) + '\" height=\"' + (size || 20) +\n    '\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\">' +\n    (ICONS[name] || '') + '</svg>'; // static strings from this file only\n  return s;\n}\n\n// ---------------------------------------------------------------- formatting\nconst fa = (n) => Number(n || 0).toLocaleString('fa-IR');\nconst dateFmt = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' });\nconst dayFmt = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium' });\nconst relFmt = new Intl.RelativeTimeFormat('fa', { numeric: 'auto' });\nconst fmtDate = (ts) => dateFmt.format(new Date(ts));\nconst fmtDay = (ts) => dayFmt.format(new Date(ts));\nfunction rel(ts) {\n  const diff = ts - Date.now();\n  const abs = Math.abs(diff);\n  if (abs < 60000) return 'همین الان';\n  if (abs < 3600000) return relFmt.format(Math.round(diff / 60000), 'minute');\n  if (abs < 86400000) return relFmt.format(Math.round(diff / 3600000), 'hour');\n  if (abs < 30 * 86400000) return relFmt.format(Math.round(diff / 86400000), 'day');\n  return relFmt.format(Math.round(diff / (30 * 86400000)), 'month');\n}\nconst STATUS = { active: ['فعال', 'b-ok'], disabled: ['غیرفعال', 'b-off'], expired: ['منقضی', 'b-warn'] };\nconst EVENTS = {\n  activated: ['ok', 'دستگاه جدید فعال شد'],\n  device_removed: ['bad', 'دستگاه حذف شد'],\n  key_created: ['ok', 'کلید ساخته شد'],\n  key_enabled: ['ok', 'کلید فعال شد'],\n  key_disabled: ['warn', 'کلید غیرفعال شد'],\n  key_regenerated: ['info', 'کلید جدید ساخته شد'],\n  key_updated: ['info', 'کلید ویرایش شد'],\n  key_deleted: ['bad', 'کلید حذف شد'],\n  suspended: ['bad', 'دسترسی همه قطع شد'],\n  resumed: ['ok', 'دسترسی همه دوباره وصل شد'],\n};\nconst ERR = {\n  wrong_password: 'رمز اشتباه است.',\n  too_many_attempts: 'تلاش‌های زیاد. ۱۵ دقیقه بعد دوباره امتحان کن.',\n  name_required: 'نام را وارد کن.',\n  max_devices_invalid: 'سقف دستگاه باید عددی بین ۱ تا ۱۰۰ باشد.',\n  expiry_invalid: 'تاریخ انقضا معتبر نیست.',\n  not_found: 'پیدا نشد.',\n  unauthorized: 'نشست تمام شده؛ دوباره وارد شو.',\n  too_large: 'درخواست خیلی بزرگ است.',\n};\nconst errText = (e) => ERR[e && e.code] || 'خطا: ' + ((e && (e.code || e.message)) || 'ناشناخته');\nconst maskKey = (k) => 'FP-••••-••••-••••-' + k.slice(-4);\n\n// ---------------------------------------------------------------- state & api\nconst state = { me: null, loaded: false, notConfigured: null, keys: null, revealed: new Set() };\n\nasync function api(path, opts = {}) {\n  const res = await fetch('/admin/api' + path, {\n    method: opts.method || 'GET',\n    credentials: 'same-origin',\n    headers: Object.assign({ 'x-fp-admin': '1' }, opts.body ? { 'content-type': 'application/json' } : {}),\n    body: opts.body ? JSON.stringify(opts.body) : undefined,\n  });\n  let data = null;\n  try {\n    data = await res.json();\n  } catch (e) {\n    data = null;\n  }\n  if (!res.ok) {\n    const err = new Error((data && data.error) || 'http_' + res.status);\n    err.code = (data && data.error) || 'http_' + res.status;\n    err.status = res.status;\n    err.data = data;\n    if (res.status === 401 && path !== '/login' && path !== '/me') {\n      state.me = null;\n      render();\n    }\n    throw err;\n  }\n  return data;\n}\n\n// ---------------------------------------------------------------- theme\nfunction applyTheme() {\n  const saved = localStorage.getItem('fp-theme');\n  const dark = saved ? saved === 'dark' : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;\n  document.documentElement.dataset.theme = dark ? 'dark' : 'light';\n}\nfunction setTheme(mode) {\n  if (mode === 'auto') localStorage.removeItem('fp-theme');\n  else localStorage.setItem('fp-theme', mode);\n  applyTheme();\n}\n\n// ---------------------------------------------------------------- toasts, modals, clipboard\nfunction toast(text, kind) {\n  const box = document.getElementById('toasts');\n  if (!box) return;\n  const t = h('div', { class: 'toast ' + (kind || '') }, text);\n  box.append(t);\n  setTimeout(() => t.remove(), 3200);\n}\nasync function copyText(text) {\n  try {\n    await navigator.clipboard.writeText(text);\n    toast('کپی شد', 'ok');\n  } catch (e) {\n    const ta = h('textarea', { value: text, class: 'offscreen' });\n    document.body.append(ta);\n    ta.select();\n    try {\n      document.execCommand('copy');\n      toast('کپی شد', 'ok');\n    } catch (e2) {\n      toast('کپی نشد؛ دستی کپی کن.', 'bad');\n    }\n    ta.remove();\n  }\n}\nasync function shareText(text) {\n  if (navigator.share) {\n    try {\n      await navigator.share({ text });\n    } catch (e) {\n      /* closed by the user */\n    }\n  } else {\n    copyText(text);\n  }\n}\nfunction openModal(build) {\n  const back = h('div', { class: 'backdrop' });\n  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' });\n  const close = () => {\n    back.remove();\n    document.removeEventListener('keydown', onKey);\n  };\n  const onKey = (e) => {\n    if (e.key === 'Escape') close();\n  };\n  back.addEventListener('click', (e) => {\n    if (e.target === back) close();\n  });\n  document.addEventListener('keydown', onKey);\n  sheet.append(build(close));\n  back.append(sheet);\n  document.body.append(back);\n  return close;\n}\nfunction confirmBox({ title, text, ok, danger }) {\n  return new Promise((resolve) => {\n    openModal((close) =>\n      h('div', { class: 'stack' },\n        h('h3', null, title),\n        h('p', { class: 'muted' }, text),\n        h('div', { class: 'row end' },\n          h('button', { class: 'btn ghost', onclick: () => { close(); resolve(false); } }, 'انصراف'),\n          h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => { close(); resolve(true); } }, ok || 'تأیید'))));\n  });\n}\n\n// ---------------------------------------------------------------- layout\nconst TABS = [\n  ['#/', 'داشبورد', 'home'],\n  ['#/keys', 'کلیدها', 'key'],\n  ['#/activity', 'فعالیت', 'pulse'],\n  ['#/settings', 'تنظیمات', 'gear'],\n];\nfunction shell(active, ...content) {\n  const root = view();\n  root.replaceChildren(\n    h('header', { class: 'top' },\n      h('div', { class: 'brand' }, h('span', { class: 'logo' }, icon('shield', 18)), h('span', null, 'ForgePocket دسترسی')),\n      h('button', { class: 'icon-btn', 'aria-label': 'تغییر پوسته', onclick: () => {\n        setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');\n        render();\n      } }, icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'))),\n    h('main', { class: 'page' }, content),\n    h('nav', { class: 'tabs' },\n      TABS.map(([href, label, ic]) =>\n        h('a', { href, class: 'tab' + (active === href ? ' on' : '') }, icon(ic, 22), h('span', null, label)))));\n}\nfunction empty(title, text, action) {\n  return h('div', { class: 'empty' }, h('div', { class: 'empty-ico' }, icon('key', 28)), h('h3', null, title), h('p', { class: 'muted' }, text), action);\n}\nfunction spinner() {\n  return h('div', { class: 'center' }, h('div', { class: 'spin' }));\n}\n\n// ---------------------------------------------------------------- login & setup\nfunction viewSetup(missing) {\n  view().replaceChildren(\n    h('div', { class: 'auth' },\n      h('div', { class: 'card stack' },\n        h('div', { class: 'logo big' }, icon('shield', 30)),\n        h('h2', null, 'تنظیم اولیه سرور'),\n        h('p', { class: 'muted' }, 'این موارد هنوز در Worker تنظیم نشده‌اند:'),\n        h('ul', { class: 'list' }, missing.map((m) => h('li', null, h('code', null, m)))),\n        h('p', { class: 'muted' }, 'در داشبورد Cloudflare، بخش Settings همین Worker: دو Secret با نام‌های ADMIN_PASSWORD و SERVER_SECRET بساز و دیتابیس D1 را با نام DB به Worker وصل کن. بعد این صفحه را دوباره باز کن.'))));\n}\nfunction viewLogin(message) {\n  const pass = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'رمز مدیر', 'aria-label': 'رمز مدیر' });\n  const msg = h('div', { class: 'form-error' }, message || '');\n  const btn = h('button', { class: 'btn primary block', type: 'submit' }, 'ورود');\n  const form = h('form', { class: 'stack', onsubmit: async (e) => {\n    e.preventDefault();\n    btn.disabled = true;\n    msg.textContent = '';\n    try {\n      await api('/login', { method: 'POST', body: { password: pass.value } });\n      await boot();\n    } catch (err) {\n      msg.textContent = errText(err);\n      btn.disabled = false;\n    }\n  } }, pass, msg, btn);\n  view().replaceChildren(\n    h('div', { class: 'auth' },\n      h('div', { class: 'card stack' },\n        h('div', { class: 'logo big' }, icon('shield', 30)),\n        h('h2', null, 'پنل مدیریت دسترسی'),\n        h('p', { class: 'muted' }, 'برای ورود، رمز مدیر را وارد کن.'),\n        form)));\n  pass.focus();\n}\n\n// ---------------------------------------------------------------- shared pieces\nfunction statusBadge(status) {\n  const [label, cls] = STATUS[status] || [status, 'b-off'];\n  return h('span', { class: 'badge ' + cls }, label);\n}\nfunction usageBar(used, max) {\n  const fill = h('span', { class: 'fill' + (used >= max ? ' full' : '') });\n  fill.style.width = Math.min(100, Math.round((used / Math.max(max, 1)) * 100)) + '%';\n  return h('div', { class: 'usage' }, h('div', { class: 'bar' }, fill), h('span', { class: 'usage-t' }, fa(used) + ' از ' + fa(max) + ' دستگاه'));\n}\nfunction eventRow(ev, showKey) {\n  const [tone, text] = EVENTS[ev.kind] || ['info', ev.kind];\n  return h('li', { class: 'event' },\n    h('span', { class: 'dot ' + tone }),\n    h('div', { class: 'event-body' },\n      h('div', { class: 'event-t' }, text, showKey && ev.key_name ? h('b', null, ' · ' + ev.key_name) : null),\n      ev.detail ? h('div', { class: 'muted small' }, ev.detail) : null),\n    h('time', { class: 'muted small', title: fmtDate(ev.ts) }, rel(ev.ts)));\n}\nfunction keyBox(key, big) {\n  return h('div', { class: 'keybox' + (big ? ' big' : '') },\n    h('code', { dir: 'ltr' }, key),\n    h('div', { class: 'row' },\n      h('button', { class: 'btn ghost sm', onclick: () => copyText(key) }, icon('copy', 16), 'کپی'),\n      h('button', { class: 'btn ghost sm', onclick: () => shareText('کلید ورود به ForgePocket:\\n' + key) }, icon('share', 16), 'ارسال')));\n}\n\n// ---------------------------------------------------------------- dashboard\nasync function viewDashboard() {\n  shell('#/', spinner());\n  try {\n    const [s, me] = await Promise.all([api('/summary'), api('/me')]);\n    state.me = me;\n    const stat = (n, label, tone) => h('div', { class: 'stat ' + (tone || '') }, h('div', { class: 'stat-n' }, fa(n)), h('div', { class: 'stat-l' }, label));\n    shell('#/',\n      me.killSwitch ? h('a', { class: 'banner bad', href: '#/settings' }, 'دسترسی همه موقتاً قطع است. برای وصل کردن، بزن اینجا.') : null,\n      h('div', { class: 'row between' }, h('h2', null, 'نگاه کلی'), h('button', { class: 'btn primary sm', onclick: () => openKeyForm() }, icon('plus', 16), 'کلید جدید')),\n      h('div', { class: 'grid2' },\n        stat(s.keys.active, 'کلید فعال', 'ok'),\n        stat(s.keys.disabled + s.keys.expired, 'غیرفعال یا منقضی', s.keys.disabled + s.keys.expired ? 'warn' : ''),\n        stat(s.devices.day, 'دستگاه فعال در ۲۴ ساعت'),\n        stat(s.devices.week, 'دستگاه فعال در ۷ روز')),\n      h('p', { class: 'muted small' }, 'مجموع دستگاه‌های ثبت‌شده: ' + fa(s.devices.total) + ' · مجموع کلیدها: ' + fa(s.keys.total)),\n      h('div', { class: 'row between' }, h('h3', null, 'آخرین فعالیت'), h('a', { href: '#/activity', class: 'link' }, 'همه')),\n      s.events.length\n        ? h('ul', { class: 'card events' }, s.events.map((e) => eventRow(e, true)))\n        : empty('هنوز فعالیتی نیست', 'بعد از ساخت اولین کلید، اینجا می‌بینی چه کسی وارد شده.', h('button', { class: 'btn primary', onclick: () => openKeyForm() }, 'ساخت اولین کلید')));\n  } catch (e) {\n    shell('#/', empty('خطا', errText(e)));\n  }\n}\n\n// ---------------------------------------------------------------- keys list\nconst filters = { text: '', status: 'all' };\nfunction matches(k) {\n  if (filters.text) {\n    const t = filters.text.toLowerCase();\n    if (!(k.name.toLowerCase().includes(t) || k.note.toLowerCase().includes(t) || k.key.toLowerCase().includes(t))) return false;\n  }\n  if (filters.status === 'all') return true;\n  if (filters.status === 'full') return k.deviceCount >= k.maxDevices;\n  return k.status === filters.status;\n}\nfunction keyCard(k) {\n  const shown = state.revealed.has(k.id);\n  const keyEl = h('code', { dir: 'ltr', class: 'key-m' }, shown ? k.key : maskKey(k.key));\n  const toggle = h('input', { type: 'checkbox', checked: k.enabled, 'aria-label': 'فعال یا غیرفعال' });\n  toggle.addEventListener('change', async () => {\n    toggle.disabled = true;\n    try {\n      await api('/keys/' + k.id, { method: 'PATCH', body: { enabled: toggle.checked } });\n      toast(toggle.checked ? 'کلید فعال شد' : 'کلید غیرفعال شد', 'ok');\n      await loadKeys();\n      renderKeysList();\n    } catch (e) {\n      toggle.checked = !toggle.checked;\n      toggle.disabled = false;\n      toast(errText(e), 'bad');\n    }\n  });\n  const card = h('div', { class: 'card key-card', onclick: (e) => {\n    if (e.target.closest && e.target.closest('button,label,input,a')) return;\n    location.hash = '#/keys/' + k.id;\n  } },\n    h('div', { class: 'row between' }, h('div', { class: 'key-name' }, k.name), statusBadge(k.status)),\n    h('div', { class: 'row between keyline' }, keyEl,\n      h('div', { class: 'row' },\n        h('button', { class: 'icon-btn', 'aria-label': shown ? 'مخفی کردن' : 'نمایش', onclick: () => {\n          if (state.revealed.has(k.id)) state.revealed.delete(k.id); else state.revealed.add(k.id);\n          renderKeysList();\n        } }, icon(shown ? 'eyeOff' : 'eye', 18)),\n        h('button', { class: 'icon-btn', 'aria-label': 'کپی کلید', onclick: () => copyText(k.key) }, icon('copy', 18)))),\n    usageBar(k.deviceCount || 0, k.maxDevices),\n    h('div', { class: 'row between small muted' },\n      h('span', null, k.lastSeen ? 'آخرین استفاده: ' + rel(k.lastSeen) : 'هنوز استفاده نشده'),\n      k.expiresAt ? h('span', null, (k.status === 'expired' ? 'منقضی شد ' : 'انقضا ') + fmtDay(k.expiresAt)) : h('span', null, 'بدون انقضا')),\n    h('div', { class: 'row between' },\n      h('label', { class: 'switch' }, toggle, h('span', { class: 'sw' }), h('span', { class: 'sw-l' }, k.enabled ? 'فعال' : 'غیرفعال')),\n      h('a', { href: '#/keys/' + k.id, class: 'link' }, 'جزئیات')));\n  return card;\n}\nasync function loadKeys() {\n  state.keys = (await api('/keys')).keys;\n}\nfunction renderKeysList() {\n  const box = document.getElementById('keys-box');\n  if (!box) return;\n  const list = (state.keys || []).filter(matches);\n  const items = list.length\n    ? list.map(keyCard)\n    : [\n        state.keys && state.keys.length\n          ? empty('موردی پیدا نشد', 'جستجو یا فیلتر را عوض کن.')\n          : empty('هنوز کلیدی نساخته‌ای', 'یک کلید بساز و برای کسی که می‌خواهی بفرست.', h('button', { class: 'btn primary', onclick: () => openKeyForm() }, 'ساخت کلید')),\n      ];\n  box.replaceChildren(...items);\n  document.querySelectorAll('.chip').forEach((c) => {\n    if (c.dataset.f === filters.status) c.classList.add('on'); else c.classList.remove('on');\n  });\n}\nasync function viewKeys() {\n  shell('#/keys', spinner());\n  try {\n    await loadKeys();\n  } catch (e) {\n    shell('#/keys', empty('خطا', errText(e)));\n    return;\n  }\n  const search = h('input', { type: 'search', placeholder: 'جستجو در نام، یادداشت یا کلید', value: filters.text, 'aria-label': 'جستجو' });\n  search.addEventListener('input', () => {\n    filters.text = search.value.trim();\n    renderKeysList();\n  });\n  const chips = [['all', 'همه'], ['active', 'فعال'], ['disabled', 'غیرفعال'], ['expired', 'منقضی'], ['full', 'پر']].map(([f, label]) =>\n    h('button', { class: 'chip', 'data-f': f, onclick: () => { filters.status = f; renderKeysList(); } }, label));\n  shell('#/keys',\n    h('div', { class: 'row between' }, h('h2', null, 'کلیدها'), h('span', { class: 'muted small' }, fa(state.keys.length) + ' کلید')),\n    search,\n    h('div', { class: 'chips' }, chips),\n    h('div', { id: 'keys-box', class: 'stack' }),\n    h('button', { class: 'fab', 'aria-label': 'کلید جدید', onclick: () => openKeyForm() }, icon('plus', 26)));\n  renderKeysList();\n}\n\n// ---------------------------------------------------------------- key form (create / edit)\nfunction openKeyForm(existing) {\n  openModal((close) => {\n    const name = h('input', { type: 'text', maxlength: '60', placeholder: 'مثلاً: علی (دوست)', value: existing ? existing.name : '', 'aria-label': 'نام' });\n    const note = h('textarea', { rows: '2', maxlength: '200', placeholder: 'یادداشت (اختیاری)', 'aria-label': 'یادداشت' });\n    note.value = existing ? existing.note : '';\n    let count = existing ? existing.maxDevices : 1;\n    const countEl = h('span', { class: 'count' }, fa(count));\n    const setCount = (n) => {\n      count = Math.min(100, Math.max(1, n));\n      countEl.textContent = fa(count);\n    };\n    let expiry = existing && existing.expiresAt ? 'custom' : 'none';\n    const date = h('input', { type: 'date', 'aria-label': 'تاریخ انقضا' });\n    if (existing && existing.expiresAt) date.value = new Date(existing.expiresAt).toISOString().slice(0, 10);\n    const dateWrap = h('div', { class: expiry === 'custom' ? '' : 'hidden' }, date);\n    const options = [['none', 'بدون انقضا'], ['7', '۷ روز'], ['30', '۳۰ روز'], ['90', '۹۰ روز'], ['custom', 'تاریخ دلخواه']];\n    const chipEls = options.map(([v, label]) => h('button', { type: 'button', class: 'chip' + (v === expiry ? ' on' : ''), onclick: () => {\n      expiry = v;\n      chipEls.forEach((c, i) => { if (options[i][0] === v) c.classList.add('on'); else c.classList.remove('on'); });\n      if (v === 'custom') dateWrap.classList.remove('hidden'); else dateWrap.classList.add('hidden');\n    } }, label));\n    const err = h('div', { class: 'form-error' });\n    const save = h('button', { class: 'btn primary', type: 'submit' }, existing ? 'ذخیره' : 'ساخت کلید');\n    return h('form', { class: 'stack', onsubmit: async (e) => {\n      e.preventDefault();\n      err.textContent = '';\n      let expiresAt = null;\n      if (expiry === '7' || expiry === '30' || expiry === '90') expiresAt = Date.now() + Number(expiry) * 86400000;\n      if (expiry === 'custom') {\n        if (!date.value) { err.textContent = 'تاریخ را انتخاب کن.'; return; }\n        expiresAt = new Date(date.value + 'T23:59:59').getTime();\n      }\n      save.disabled = true;\n      try {\n        const body = { name: name.value, note: note.value, maxDevices: count, expiresAt };\n        if (existing) {\n          await api('/keys/' + existing.id, { method: 'PATCH', body });\n          close();\n          toast('ذخیره شد', 'ok');\n          render();\n        } else {\n          const res = await api('/keys', { method: 'POST', body });\n          close();\n          showCreated(res.key);\n        }\n      } catch (e2) {\n        err.textContent = errText(e2);\n        save.disabled = false;\n      }\n    } },\n      h('h3', null, existing ? 'ویرایش کلید' : 'کلید جدید'),\n      h('label', { class: 'field' }, h('span', null, 'این کلید برای کیست؟'), name),\n      h('div', { class: 'field' }, h('span', null, 'حداکثر تعداد دستگاه'),\n        h('div', { class: 'stepper' },\n          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'کمتر', onclick: () => setCount(count - 1) }, '−'),\n          countEl,\n          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'بیشتر', onclick: () => setCount(count + 1) }, '+'))),\n      h('div', { class: 'field' }, h('span', null, 'انقضا'), h('div', { class: 'chips' }, chipEls), dateWrap),\n      h('label', { class: 'field' }, h('span', null, 'یادداشت'), note),\n      err,\n      h('div', { class: 'row end' }, h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'انصراف'), save));\n  });\n}\nfunction showCreated(key) {\n  openModal((close) =>\n    h('div', { class: 'stack' },\n      h('div', { class: 'ok-mark' }, icon('shield', 26)),\n      h('h3', null, 'کلید ساخته شد'),\n      h('p', { class: 'muted' }, 'این کلید برای «' + key.name + '» است. تا ' + fa(key.maxDevices) + ' دستگاه می‌توانند با آن وارد شوند. هر وقت لازم شد از همین سایت دوباره می‌بینی‌اش.'),\n      keyBox(key.key, true),\n      h('div', { class: 'row end' }, h('button', { class: 'btn primary', onclick: () => { close(); location.hash = '#/keys/' + key.id; render(); } }, 'باز کردن جزئیات'))));\n}\n\n// ---------------------------------------------------------------- key details\nasync function viewKey(id) {\n  shell('#/keys', spinner());\n  let data;\n  try {\n    data = await api('/keys/' + id);\n  } catch (e) {\n    shell('#/keys', empty(e.code === 'not_found' ? 'این کلید پیدا نشد' : 'خطا', e.code === 'not_found' ? 'ممکن است حذف شده باشد.' : errText(e), h('a', { class: 'btn primary', href: '#/keys' }, 'بازگشت')));\n    return;\n  }\n  const k = data.key;\n  const toggle = h('input', { type: 'checkbox', checked: k.enabled, 'aria-label': 'فعال یا غیرفعال' });\n  toggle.addEventListener('change', async () => {\n    toggle.disabled = true;\n    try {\n      await api('/keys/' + k.id, { method: 'PATCH', body: { enabled: toggle.checked } });\n      toast(toggle.checked ? 'کلید فعال شد' : 'کلید غیرفعال شد', 'ok');\n      render();\n    } catch (e) {\n      toggle.checked = !toggle.checked;\n      toggle.disabled = false;\n      toast(errText(e), 'bad');\n    }\n  });\n  const info = (label, value) => h('div', { class: 'info' }, h('span', { class: 'muted' }, label), h('b', null, value));\n  const left = k.expiresAt ? Math.ceil((k.expiresAt - Date.now()) / 86400000) : null;\n  const devices = data.devices;\n  shell('#/keys',\n    h('a', { href: '#/keys', class: 'back' }, icon('back', 18), 'کلیدها'),\n    h('div', { class: 'row between' }, h('h2', null, k.name), statusBadge(k.status)),\n    keyBox(k.key, true),\n    h('div', { class: 'card stack' },\n      h('div', { class: 'row between' }, h('label', { class: 'switch' }, toggle, h('span', { class: 'sw' }), h('span', { class: 'sw-l' }, 'کلید فعال باشد')),\n        h('button', { class: 'btn ghost sm', onclick: () => openKeyForm(k) }, 'ویرایش')),\n      usageBar(k.deviceCount || 0, k.maxDevices),\n      info('انقضا', k.expiresAt ? fmtDay(k.expiresAt) + (left > 0 ? ' (' + fa(left) + ' روز مانده)' : ' (تمام شده)') : 'بدون انقضا'),\n      info('ساخته شده', fmtDate(k.createdAt)),\n      k.note ? info('یادداشت', k.note) : null),\n    h('h3', null, 'دستگاه‌ها'),\n    devices.length\n      ? h('div', { class: 'stack' }, devices.map((d) =>\n          h('div', { class: 'card device' },\n            h('div', { class: 'row between' },\n              h('b', null, d.label || 'بدون نام'),\n              h('button', { class: 'icon-btn', 'aria-label': 'حذف دستگاه', onclick: async () => {\n                const ok = await confirmBox({ title: 'حذف این دستگاه؟', text: 'دستگاه دیگر دسترسی ندارد و یک جای خالی آزاد می‌شود. اگر کلید را دوباره وارد کند، دوباره ثبت می‌شود.', ok: 'حذف', danger: true });\n                if (!ok) return;\n                try {\n                  await api('/keys/' + k.id + '/devices/' + encodeURIComponent(d.id), { method: 'DELETE' });\n                  toast('دستگاه حذف شد', 'ok');\n                  render();\n                } catch (e) { toast(errText(e), 'bad'); }\n              } }, icon('trash', 18))),\n            h('div', { class: 'muted small' }, [d.app_version ? 'نسخه ' + d.app_version : null, d.country || null].filter(Boolean).join(' · ') || ' '),\n            h('div', { class: 'muted small' }, 'اولین ورود: ' + fmtDate(d.first_seen)),\n            h('div', { class: 'muted small' }, 'آخرین ورود: ' + rel(d.last_seen) + ' · ' + fa(d.checks) + ' بار باز شدن'))))\n      : empty('هنوز دستگاهی ثبت نشده', 'وقتی کسی کلید را در برنامه وارد کند، اینجا دیده می‌شود.'),\n    h('h3', null, 'فعالیت این کلید'),\n    data.events.length ? h('ul', { class: 'card events' }, data.events.map((e) => eventRow(e, false))) : h('p', { class: 'muted' }, 'فعالیتی ثبت نشده.'),\n    h('div', { class: 'card stack danger-zone' },\n      h('h3', null, 'بخش خطرناک'),\n      h('button', { class: 'btn ghost', onclick: async () => {\n        const ok = await confirmBox({ title: 'ساخت کلید جدید؟', text: 'کلید فعلی از کار می‌افتد و باید کلید جدید را به صاحبش بدهی. دستگاه‌های ثبت‌شده می‌مانند.', ok: 'بساز', danger: true });\n        if (!ok) return;\n        try {\n          const res = await api('/keys/' + k.id + '/regenerate', { method: 'POST' });\n          showCreated(res.key);\n        } catch (e) { toast(errText(e), 'bad'); }\n      } }, 'ساخت کلید جدید برای این مورد'),\n      h('button', { class: 'btn danger', onclick: async () => {\n        const ok = await confirmBox({ title: 'حذف کلید «' + k.name + '»؟', text: 'کلید و همه‌ی دستگاه‌هایش پاک می‌شود و برگشتی ندارد.', ok: 'حذف', danger: true });\n        if (!ok) return;\n        try {\n          await api('/keys/' + k.id, { method: 'DELETE' });\n          toast('کلید حذف شد', 'ok');\n          location.hash = '#/keys';\n        } catch (e) { toast(errText(e), 'bad'); }\n      } }, 'حذف کلید')));\n}\n\n// ---------------------------------------------------------------- activity\nasync function viewActivity() {\n  shell('#/activity', spinner());\n  const list = h('ul', { class: 'card events' });\n  const more = h('button', { class: 'btn ghost block hidden' }, 'نمایش بیشتر');\n  let last = 0;\n  async function load() {\n    more.disabled = true;\n    try {\n      const res = await api('/events?limit=50' + (last ? '&before=' + last : ''));\n      res.events.forEach((e) => list.append(eventRow(e, true)));\n      if (res.events.length) last = res.events[res.events.length - 1].id;\n      if (res.events.length === 50) more.classList.remove('hidden'); else more.classList.add('hidden');\n      if (!list.children.length) list.append(h('li', { class: 'muted pad' }, 'هنوز فعالیتی ثبت نشده.'));\n    } catch (e) {\n      toast(errText(e), 'bad');\n    }\n    more.disabled = false;\n  }\n  more.addEventListener('click', load);\n  shell('#/activity', h('h2', null, 'فعالیت'), h('p', { class: 'muted small' }, 'فعالیت‌ها ۳۰ روز نگه داشته می‌شوند.'), list, more);\n  await load();\n}\n\n// ---------------------------------------------------------------- settings\nasync function viewSettings() {\n  shell('#/settings', spinner());\n  let me;\n  try {\n    me = await api('/me');\n    state.me = me;\n  } catch (e) {\n    shell('#/settings', empty('خطا', errText(e)));\n    return;\n  }\n  const kill = h('input', { type: 'checkbox', checked: me.killSwitch, 'aria-label': 'قطع دسترسی همه' });\n  kill.addEventListener('change', async () => {\n    const on = kill.checked;\n    const ok = await confirmBox({ title: on ? 'دسترسی همه قطع شود؟' : 'دسترسی همه وصل شود؟', text: on ? 'هیچ‌کس نمی‌تواند از برنامه استفاده کند تا دوباره وصلش کنی. در اولین باز شدن برنامه اعمال می‌شود.' : 'کلیدهای فعال دوباره کار می‌کنند.', ok: on ? 'قطع کن' : 'وصل کن', danger: on });\n    if (!ok) { kill.checked = !on; return; }\n    try {\n      await api('/settings', { method: 'POST', body: { killSwitch: on } });\n      toast(on ? 'دسترسی همه قطع شد' : 'دسترسی دوباره وصل شد', 'ok');\n    } catch (e) {\n      kill.checked = !on;\n      toast(errText(e), 'bad');\n    }\n  });\n  const theme = localStorage.getItem('fp-theme') || 'auto';\n  const seg = ([['auto', 'خودکار'], ['light', 'روشن'], ['dark', 'تیره']]).map(([v, label]) =>\n    h('button', { class: 'chip' + (theme === v ? ' on' : ''), onclick: () => { setTheme(v); render(); } }, label));\n  shell('#/settings',\n    h('h2', null, 'تنظیمات'),\n    h('div', { class: 'card stack' },\n      h('h3', null, 'قطع دسترسی همه'),\n      h('p', { class: 'muted small' }, 'در شرایط اضطراری همه‌ی کلیدها را یک‌جا از کار بینداز.'),\n      h('label', { class: 'switch' }, kill, h('span', { class: 'sw' }), h('span', { class: 'sw-l' }, 'قطع باشد'))),\n    h('div', { class: 'card stack' }, h('h3', null, 'پوسته'), h('div', { class: 'chips' }, seg)),\n    h('div', { class: 'card stack' },\n      h('h3', null, 'اعلان تلگرام'),\n      h('p', { class: 'muted small' }, me.telegram ? 'فعال است. با فعال شدن هر دستگاه جدید پیام می‌گیری.' : 'غیرفعال است. برای فعال شدن، دو Secret با نام‌های TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID را به Worker اضافه کن.')),\n    h('div', { class: 'card stack' },\n      h('h3', null, 'پشتیبان‌گیری'),\n      h('p', { class: 'muted small' }, 'فایل JSON شامل کلیدها (به‌صورت خوانا) و دستگاه‌هاست. جای امنی نگهش دار.'),\n      h('button', { class: 'btn ghost', onclick: async () => {\n        try {\n          const data = await api('/export');\n          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });\n          const a = h('a', { href: URL.createObjectURL(blob), download: 'forgepocket-access-backup.json' });\n          document.body.append(a);\n          a.click();\n          a.remove();\n        } catch (e) { toast(errText(e), 'bad'); }\n      } }, 'دانلود پشتیبان')),\n    h('button', { class: 'btn ghost block', onclick: async () => {\n      try { await api('/logout', { method: 'POST' }); } catch (e) { /* ignore */ }\n      state.me = null;\n      render();\n    } }, icon('logout', 18), 'خروج'));\n}\n\n// ---------------------------------------------------------------- router\nfunction render() {\n  if (!state.loaded) return;\n  if (state.notConfigured) return viewSetup(state.notConfigured);\n  if (!state.me) return viewLogin();\n  const hash = location.hash || '#/';\n  const m = hash.match(/^#\\/keys\\/([0-9a-f-]{36})$/);\n  if (m) return viewKey(m[1]);\n  if (hash === '#/keys') return viewKeys();\n  if (hash === '#/activity') return viewActivity();\n  if (hash === '#/settings') return viewSettings();\n  return viewDashboard();\n}\nasync function boot() {\n  try {\n    state.me = await api('/me');\n    state.notConfigured = null;\n  } catch (e) {\n    state.me = null;\n    if (e.code === 'not_configured') state.notConfigured = (e.data && e.data.missing) || [];\n  }\n  state.loaded = true;\n  render();\n}\nwindow.addEventListener('hashchange', render);\napplyTheme();\nboot();\n</script>\n</body>\n</html>\n";

const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 symbols, no I/O/0/1
const SESSION_MS = 12 * 60 * 60 * 1000;
const EVENT_KEEP_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_BODY = 8192;
const enc = new TextEncoder();

// ------------------------------------------------------------------ helpers
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
const fail = (status, code, extra = {}) => json({ error: code, ...extra }, status);
const now = () => Date.now();

function toHex(buf) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function toB64(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}
function fromB64(str) {
  const s = atob(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
async function hmacHex(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}
async function safeEqual(secret, a, b) {
  // Compare the HMACs of both values so the comparison time does not depend on where they differ.
  const [x, y] = await Promise.all([hmacHex(secret, 'eq|' + a), hmacHex(secret, 'eq|' + b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
async function aesKey(env) {
  const raw = await crypto.subtle.digest('SHA-256', enc.encode(env.SERVER_SECRET + '|key-encryption'));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function encryptText(env, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), enc.encode(text)));
  return toB64(iv) + '.' + toB64(ct);
}
async function decryptText(env, packed) {
  const [iv, ct] = packed.split('.');
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, await aesKey(env), fromB64(ct));
  return new TextDecoder().decode(plain);
}

// Access keys look like FP-XXXX-XXXX-XXXX-XXXX (80 random bits).
function generateKeyCore() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let core = '';
  for (const b of bytes) core += KEY_ALPHABET[b & 31];
  return core;
}
const formatKey = (core) => 'FP-' + core.match(/.{4}/g).join('-');
function normalizeKey(input) {
  let s = String(input ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length === 18 && s.startsWith('FP')) s = s.slice(2);
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{16}$/.test(s) ? s : null;
}
const keyHash = (env, core) => hmacHex(env.SERVER_SECRET, 'key|' + core);

const cleanText = (v, max) =>
  String(v ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

async function readJson(request) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > MAX_BODY) return { error: fail(413, 'too_large') };
  let text;
  try {
    text = await request.text();
  } catch {
    return { error: fail(400, 'bad_request') };
  }
  if (text.length > MAX_BODY) return { error: fail(413, 'too_large') };
  if (!text) return { body: {} };
  try {
    const body = JSON.parse(text);
    if (body === null || typeof body !== 'object' || Array.isArray(body)) return { error: fail(400, 'bad_request') };
    return { body };
  } catch {
    return { error: fail(400, 'bad_request') };
  }
}

// ------------------------------------------------------------------ database
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS keys (
     id TEXT PRIMARY KEY,
     name TEXT NOT NULL,
     note TEXT NOT NULL DEFAULT '',
     key_hash TEXT NOT NULL UNIQUE,
     key_enc TEXT NOT NULL,
     max_devices INTEGER NOT NULL DEFAULT 1,
     enabled INTEGER NOT NULL DEFAULT 1,
     expires_at INTEGER,
     created_at INTEGER NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS devices (
     key_id TEXT NOT NULL,
     id TEXT NOT NULL,
     label TEXT NOT NULL DEFAULT '',
     app_version TEXT NOT NULL DEFAULT '',
     country TEXT NOT NULL DEFAULT '',
     first_seen INTEGER NOT NULL,
     last_seen INTEGER NOT NULL,
     checks INTEGER NOT NULL DEFAULT 1,
     PRIMARY KEY (key_id, id)
   )`,
  `CREATE TABLE IF NOT EXISTS events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     ts INTEGER NOT NULL,
     key_id TEXT,
     key_name TEXT NOT NULL DEFAULT '',
     kind TEXT NOT NULL,
     detail TEXT NOT NULL DEFAULT ''
   )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, ts INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS idx_events_ts ON events (ts)`,
  `CREATE INDEX IF NOT EXISTS idx_devices_key ON devices (key_id)`,
  `CREATE INDEX IF NOT EXISTS idx_attempts ON login_attempts (ip, ts)`,
];
let schemaReady = null;
function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db.batch(SCHEMA.map((sql) => db.prepare(sql))).catch((e) => {
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}

async function logEvent(db, kind, keyId, keyName, detail = '') {
  await db
    .prepare('INSERT INTO events (ts, key_id, key_name, kind, detail) VALUES (?, ?, ?, ?, ?)')
    .bind(now(), keyId, keyName, kind, cleanText(detail, 200))
    .run();
}
async function getSetting(db, k) {
  const row = await db.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first();
  return row ? row.v : null;
}
async function setSetting(db, k, v) {
  await db.prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, v).run();
}

function statusOf(row) {
  if (!row.enabled) return 'disabled';
  if (row.expires_at != null && row.expires_at <= now()) return 'expired';
  return 'active';
}

// ------------------------------------------------------------------ app API
const DEVICE_ID = /^[A-Za-z0-9_-]{16,64}$/;

async function appAuth(request, env, body) {
  const db = env.DB;
  const core = normalizeKey(body.key);
  const deviceId = typeof body.deviceId === 'string' && DEVICE_ID.test(body.deviceId) ? body.deviceId : null;
  if (!core || !deviceId) return { error: fail(400, 'bad_request') };
  if ((await getSetting(db, 'kill_switch')) === '1') return { error: fail(503, 'suspended') };
  const row = await db.prepare('SELECT * FROM keys WHERE key_hash = ?').bind(await keyHash(env, core)).first();
  if (!row) return { error: fail(404, 'invalid_key') };
  const status = statusOf(row);
  if (status === 'disabled') return { error: fail(403, 'key_disabled') };
  if (status === 'expired') return { error: fail(403, 'key_expired') };
  return {
    row,
    deviceId,
    label: cleanText(body.label, 60),
    appVersion: cleanText(body.appVersion, 20),
    country: cleanText(request.cf?.country, 4),
  };
}
async function grantPayload(db, row) {
  const n = await db.prepare('SELECT COUNT(*) AS n FROM devices WHERE key_id = ?').bind(row.id).first();
  return { ok: true, name: row.name, expiresAt: row.expires_at ?? null, maxDevices: row.max_devices, devices: n.n, serverTime: now() };
}

async function handleActivate(request, env, ctx) {
  const { body, error } = await readJson(request);
  if (error) return error;
  const a = await appAuth(request, env, body);
  if (a.error) return a.error;
  const db = env.DB;
  const t = now();
  const upd = await db
    .prepare(
      `UPDATE devices SET last_seen = ?,
         app_version = CASE WHEN ? != '' THEN ? ELSE app_version END,
         country = CASE WHEN ? != '' THEN ? ELSE country END,
         label = CASE WHEN ? != '' THEN ? ELSE label END,
         checks = checks + 1
       WHERE key_id = ? AND id = ?`
    )
    .bind(t, a.appVersion, a.appVersion, a.country, a.country, a.label, a.label, a.row.id, a.deviceId)
    .run();
  if (upd.meta.changes === 0) {
    // New device: only if a free slot is left (checked inside the same statement).
    const ins = await db
      .prepare(
        `INSERT INTO devices (key_id, id, label, app_version, country, first_seen, last_seen, checks)
         SELECT ?, ?, ?, ?, ?, ?, ?, 1
         WHERE (SELECT COUNT(*) FROM devices WHERE key_id = ?) < ?`
      )
      .bind(a.row.id, a.deviceId, a.label, a.appVersion, a.country, t, t, a.row.id, a.row.max_devices)
      .run();
    if (ins.meta.changes === 0) return fail(403, 'device_limit', { maxDevices: a.row.max_devices });
    await logEvent(db, 'activated', a.row.id, a.row.name, [a.label || 'Android', a.country].filter(Boolean).join(' - '));
    const payload = await grantPayload(db, a.row);
    notifyTelegram(
      env,
      ctx,
      `دستگاه جدید فعال شد\nکلید: ${a.row.name}\nدستگاه: ${a.label || 'بدون نام'}${a.country ? '\nکشور: ' + a.country : ''}\nدستگاه‌ها: ${payload.devices} از ${a.row.max_devices}`
    );
    return json(payload);
  }
  return json(await grantPayload(db, a.row));
}

async function handleCheck(request, env) {
  const { body, error } = await readJson(request);
  if (error) return error;
  const a = await appAuth(request, env, body);
  if (a.error) return a.error;
  const db = env.DB;
  const upd = await db
    .prepare(
      `UPDATE devices SET last_seen = ?,
         app_version = CASE WHEN ? != '' THEN ? ELSE app_version END,
         country = CASE WHEN ? != '' THEN ? ELSE country END,
         checks = checks + 1
       WHERE key_id = ? AND id = ?`
    )
    .bind(now(), a.appVersion, a.appVersion, a.country, a.country, a.row.id, a.deviceId)
    .run();
  if (upd.meta.changes === 0) return fail(403, 'device_removed');
  return json(await grantPayload(db, a.row));
}

function notifyTelegram(env, ctx, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  const p = fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendMessage', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text }),
  }).catch(() => {});
  if (ctx && ctx.waitUntil) ctx.waitUntil(p);
}

// ------------------------------------------------------------------ admin auth
function getCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}
async function makeSession(env) {
  const exp = now() + SESSION_MS;
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(8)));
  const payload = exp + '.' + nonce;
  return payload + '.' + (await hmacHex(env.SERVER_SECRET, 'session|' + payload));
}
async function sessionValid(env, token) {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp <= now()) return false;
  const expected = await hmacHex(env.SERVER_SECRET, 'session|' + parts[0] + '.' + parts[1]);
  return safeEqual(env.SERVER_SECRET, expected, parts[2]);
}
const sessionCookie = (token, maxAge) =>
  `fp_admin=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function requireAdmin(request, env) {
  if (!(await sessionValid(env, getCookie(request, 'fp_admin')))) return fail(401, 'unauthorized');
  if (request.method !== 'GET' && request.headers.get('x-fp-admin') !== '1') return fail(403, 'forbidden');
  return null;
}

async function handleLogin(request, env) {
  const { body, error } = await readJson(request);
  if (error) return error;
  const db = env.DB;
  const ip = await hmacHex(env.SERVER_SECRET, 'ip|' + (request.headers.get('cf-connecting-ip') || 'unknown'));
  const t = now();
  await db.prepare('DELETE FROM login_attempts WHERE ts < ?').bind(t - 15 * 60 * 1000).run();
  const recent = await db.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ts > ?').bind(ip, t - 15 * 60 * 1000).first();
  if (recent.n >= 5) return fail(429, 'too_many_attempts', { retryAfterSec: 900 });
  const ok = typeof body.password === 'string' && (await safeEqual(env.SERVER_SECRET, body.password, env.ADMIN_PASSWORD));
  if (!ok) {
    await db.prepare('INSERT INTO login_attempts (ip, ts) VALUES (?, ?)').bind(ip, t).run();
    return fail(401, 'wrong_password');
  }
  await db.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip).run();
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(await makeSession(env), SESSION_MS / 1000) });
}

// ------------------------------------------------------------------ admin API
async function keyView(env, row, extra = {}) {
  return {
    id: row.id,
    name: row.name,
    note: row.note,
    key: formatKey(await decryptText(env, row.key_enc)),
    maxDevices: row.max_devices,
    enabled: !!row.enabled,
    expiresAt: row.expires_at ?? null,
    createdAt: row.created_at,
    status: statusOf(row),
    deviceCount: row.device_count ?? undefined,
    lastSeen: row.last_seen ?? null,
    ...extra,
  };
}

function parseKeyFields(body, { partial }) {
  const out = {};
  if (!partial || 'name' in body) {
    const name = cleanText(body.name, 60);
    if (!name) return { error: 'name_required' };
    out.name = name;
  }
  if (!partial || 'note' in body) out.note = cleanText(body.note, 200);
  if (!partial || 'maxDevices' in body) {
    const n = Number(body.maxDevices ?? 1);
    if (!Number.isInteger(n) || n < 1 || n > 100) return { error: 'max_devices_invalid' };
    out.max_devices = n;
  }
  if ('enabled' in body) out.enabled = body.enabled ? 1 : 0;
  if ('expiresAt' in body) {
    if (body.expiresAt === null) out.expires_at = null;
    else {
      const n = Number(body.expiresAt);
      if (!Number.isFinite(n) || n < 0 || n > 4102444800000) return { error: 'expiry_invalid' };
      out.expires_at = Math.round(n);
    }
  } else if (!partial) out.expires_at = null;
  return { fields: out };
}

async function newKeyRow(env) {
  for (let i = 0; i < 5; i++) {
    const core = generateKeyCore();
    const hash = await keyHash(env, core);
    const clash = await env.DB.prepare('SELECT 1 AS x FROM keys WHERE key_hash = ?').bind(hash).first();
    if (!clash) return { core, hash, enc: await encryptText(env, core) };
  }
  throw new Error('could not generate a unique key');
}

const KEY_LIST_SQL = `SELECT k.*,
    (SELECT COUNT(*) FROM devices d WHERE d.key_id = k.id) AS device_count,
    (SELECT MAX(last_seen) FROM devices d WHERE d.key_id = k.id) AS last_seen
  FROM keys k`;

async function adminRoute(request, env, url) {
  const db = env.DB;
  const path = url.pathname.replace(/^\/admin\/api/, '') || '/';
  const method = request.method;

  if (path === '/login' && method === 'POST') return handleLogin(request, env);
  if (path === '/logout' && method === 'POST') {
    return json({ ok: true }, 200, { 'set-cookie': sessionCookie('', 0) });
  }
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  if (path === '/me' && method === 'GET') {
    return json({ ok: true, telegram: !!(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID), killSwitch: (await getSetting(db, 'kill_switch')) === '1' });
  }

  if (path === '/summary' && method === 'GET') {
    const t = now();
    await db.prepare('DELETE FROM events WHERE ts < ?').bind(t - EVENT_KEEP_MS).run();
    const k = await db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN enabled = 1 AND (expires_at IS NULL OR expires_at > ?) THEN 1 ELSE 0 END) AS active,
                SUM(CASE WHEN enabled = 0 THEN 1 ELSE 0 END) AS disabled,
                SUM(CASE WHEN enabled = 1 AND expires_at IS NOT NULL AND expires_at <= ? THEN 1 ELSE 0 END) AS expired
         FROM keys`
      )
      .bind(t, t)
      .first();
    const d = await db
      .prepare(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN last_seen > ? THEN 1 ELSE 0 END) AS day,
                SUM(CASE WHEN last_seen > ? THEN 1 ELSE 0 END) AS week
         FROM devices`
      )
      .bind(t - 86400000, t - 7 * 86400000)
      .first();
    const ev = await db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 6').all();
    return json({
      keys: { total: k.total || 0, active: k.active || 0, disabled: k.disabled || 0, expired: k.expired || 0 },
      devices: { total: d.total || 0, day: d.day || 0, week: d.week || 0 },
      events: ev.results,
    });
  }

  if (path === '/keys' && method === 'GET') {
    const rows = await db.prepare(KEY_LIST_SQL + ' ORDER BY k.created_at DESC').all();
    return json({ keys: await Promise.all(rows.results.map((r) => keyView(env, r))) });
  }

  if (path === '/keys' && method === 'POST') {
    const { body, error } = await readJson(request);
    if (error) return error;
    const parsed = parseKeyFields(body, { partial: false });
    if (parsed.error) return fail(400, parsed.error);
    const f = parsed.fields;
    const k = await newKeyRow(env);
    const id = crypto.randomUUID();
    await db
      .prepare('INSERT INTO keys (id, name, note, key_hash, key_enc, max_devices, enabled, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)')
      .bind(id, f.name, f.note, k.hash, k.enc, f.max_devices, f.expires_at, now())
      .run();
    await logEvent(db, 'key_created', id, f.name, `سقف ${f.max_devices} دستگاه`);
    const row = await db.prepare(KEY_LIST_SQL + ' WHERE k.id = ?').bind(id).first();
    return json({ key: await keyView(env, row) }, 201);
  }

  const m = path.match(/^\/keys\/([0-9a-f-]{36})(?:\/(regenerate|devices\/([A-Za-z0-9_-]{16,64})))?$/);
  if (m) {
    const id = m[1];
    const row = await db.prepare(KEY_LIST_SQL + ' WHERE k.id = ?').bind(id).first();
    if (!row) return fail(404, 'not_found');

    if (!m[2] && method === 'GET') {
      const devices = await db.prepare('SELECT * FROM devices WHERE key_id = ? ORDER BY last_seen DESC').bind(id).all();
      const events = await db.prepare('SELECT * FROM events WHERE key_id = ? ORDER BY id DESC LIMIT 50').bind(id).all();
      return json({ key: await keyView(env, row), devices: devices.results, events: events.results });
    }

    if (!m[2] && method === 'PATCH') {
      const { body, error } = await readJson(request);
      if (error) return error;
      const parsed = parseKeyFields(body, { partial: true });
      if (parsed.error) return fail(400, parsed.error);
      const f = parsed.fields;
      const cols = Object.keys(f);
      if (cols.length) {
        await db
          .prepare(`UPDATE keys SET ${cols.map((c) => c + ' = ?').join(', ')} WHERE id = ?`)
          .bind(...cols.map((c) => f[c]), id)
          .run();
        const name = f.name ?? row.name;
        if ('enabled' in f && f.enabled !== row.enabled) await logEvent(db, f.enabled ? 'key_enabled' : 'key_disabled', id, name);
        const others = cols.filter((c) => c !== 'enabled');
        if (others.length) await logEvent(db, 'key_updated', id, name);
      }
      const fresh = await db.prepare(KEY_LIST_SQL + ' WHERE k.id = ?').bind(id).first();
      return json({ key: await keyView(env, fresh) });
    }

    if (m[2] === 'regenerate' && method === 'POST') {
      const k = await newKeyRow(env);
      await db.prepare('UPDATE keys SET key_hash = ?, key_enc = ? WHERE id = ?').bind(k.hash, k.enc, id).run();
      await logEvent(db, 'key_regenerated', id, row.name);
      const fresh = await db.prepare(KEY_LIST_SQL + ' WHERE k.id = ?').bind(id).first();
      return json({ key: await keyView(env, fresh) });
    }

    if (!m[2] && method === 'DELETE') {
      await db.batch([db.prepare('DELETE FROM devices WHERE key_id = ?').bind(id), db.prepare('DELETE FROM keys WHERE id = ?').bind(id)]);
      await logEvent(db, 'key_deleted', id, row.name);
      return json({ ok: true });
    }

    if (m[3] && method === 'DELETE') {
      const dev = await db.prepare('SELECT * FROM devices WHERE key_id = ? AND id = ?').bind(id, m[3]).first();
      if (!dev) return fail(404, 'not_found');
      await db.prepare('DELETE FROM devices WHERE key_id = ? AND id = ?').bind(id, m[3]).run();
      await logEvent(db, 'device_removed', id, row.name, dev.label || 'Android');
      return json({ ok: true });
    }
    return fail(405, 'method_not_allowed');
  }

  if (path === '/events' && method === 'GET') {
    const limit = Math.min(Math.max(parseInt(url.searchParams.get('limit') || '50', 10) || 50, 1), 200);
    const before = parseInt(url.searchParams.get('before') || '0', 10) || 0;
    const rows = before
      ? await db.prepare('SELECT * FROM events WHERE id < ? ORDER BY id DESC LIMIT ?').bind(before, limit).all()
      : await db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT ?').bind(limit).all();
    return json({ events: rows.results });
  }

  if (path === '/settings' && method === 'POST') {
    const { body, error } = await readJson(request);
    if (error) return error;
    if ('killSwitch' in body) {
      await setSetting(db, 'kill_switch', body.killSwitch ? '1' : '0');
      await logEvent(db, body.killSwitch ? 'suspended' : 'resumed', null, '');
    }
    return json({ ok: true, killSwitch: (await getSetting(db, 'kill_switch')) === '1' });
  }

  if (path === '/export' && method === 'GET') {
    const rows = await db.prepare(KEY_LIST_SQL + ' ORDER BY k.created_at').all();
    const devices = await db.prepare('SELECT * FROM devices ORDER BY key_id, first_seen').all();
    return json(
      { exportedAt: now(), keys: await Promise.all(rows.results.map((r) => keyView(env, r))), devices: devices.results },
      200,
      { 'content-disposition': 'attachment; filename="forgepocket-access-backup.json"' }
    );
  }

  return fail(404, 'not_found');
}

// ------------------------------------------------------------------ entry
function missingConfig(env) {
  const missing = [];
  if (!env.DB) missing.push('DB');
  if (!env.ADMIN_PASSWORD) missing.push('ADMIN_PASSWORD');
  if (!env.SERVER_SECRET || String(env.SERVER_SECRET).length < 16) missing.push('SERVER_SECRET');
  return missing;
}

function htmlResponse() {
  const nonce = toB64(crypto.getRandomValues(new Uint8Array(16))).replace(/[^A-Za-z0-9]/g, '');
  const csp = [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    `style-src 'nonce-${nonce}' https://cdn.jsdelivr.net`,
    'font-src https://cdn.jsdelivr.net',
    "img-src 'self' data:",
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
  return new Response(ADMIN_HTML.replaceAll('__NONCE__', nonce), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': csp,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'x-frame-options': 'DENY',
      'referrer-policy': 'no-referrer',
    },
  });
}

async function route(request, env, ctx) {
  const url = new URL(request.url);
  const p = url.pathname;
  if (request.method === 'GET' && (p === '/' || p === '/admin' || p === '/admin/')) return htmlResponse();
  if (p === '/api/ping' && request.method === 'GET') return json({ ok: true, service: 'forgepocket-access', v: 1 });

  const missing = missingConfig(env);
  if (missing.length) return fail(503, 'not_configured', { missing });
  await ensureSchema(env.DB);

  if (p === '/api/activate' && request.method === 'POST') return handleActivate(request, env, ctx);
  if (p === '/api/check' && request.method === 'POST') return handleCheck(request, env);
  if (p.startsWith('/admin/api/')) return adminRoute(request, env, url);
  return fail(404, 'not_found');
}

export default {
  async fetch(request, env, ctx) {
    try {
      return await route(request, env, ctx);
    } catch (e) {
      console.error('access server error', e && e.stack ? e.stack : e);
      return fail(500, 'server_error');
    }
  },
};
