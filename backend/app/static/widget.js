/* Ragora Widget v7 - drop-in replacement for backend/app/static/widget.js (v2/v3 contract kept)
 * v7, light charcoal design language (Dec 2026):
 * - Panel is white with a 24px radius; agent card is white with a
 *   #e6e6e3 border and 16px radius; soft panel #f4f4f2; ink #111110;
 *   body #3a3a37; muted #6f6f6a; borders #e6e6e3; secondary pills
 *   #ececea; primary charcoal #232823 (hover #171b17); green
 *   #d8f3dc bg / #137333 text. Buttons and inputs are fully pill.
 * - Default accent is now charcoal #232823. Saved widget configs keep
 *   their own accent - only the fallback changed (owner-wins theme
 *   logic untouched). User bubbles are charcoal with white text; AI
 *   replies stay bubble-less. Send button is a grey #ececea circle
 *   with a dark up-arrow, charcoal with a white arrow once text is
 *   typed. Dock pill is white with a border. The header shows Ragora's
 *   own R mark, never any other brand's mark.
 * - Behaviour is unchanged from v6: same config/chat SSE contract,
 *   streaming, sources dedup, feedback, regenerate, lead card, sounds,
 *   restore, visit beacon, allowlist, owner-wins theme.
 * v6, ChatBot.com-level redesign (Dec 2026, from a live browser inspection
 * of chatbot.com's own Text/LiveChat widget):
 * - Launcher is a 60px accent circle with a white chat-bubble icon, plus a
 *   persistent "Write a message..." pill beside it when minimised. Typing
 *   in the pill and hitting Enter opens the panel and sends the message.
 * - No coloured header bar. Top row has Expand, menu and Close controls;
 *   below it an agent card (avatar, green online dot, title, "AI assistant").
 *   Sound and New chat moved into the menu.
 * - Panel is white, 400x775px, radius 24px. Bot replies have no
 *   bubble - plain text with the brand avatar; user bubbles are solid
 *   accent with a grey "Read" receipt once answered. No timestamps.
 * - Dismissible privacy banner above the pill input; input is a pill with
 *   a circular send arrow that stays grey until text is typed.
 * - Default accent is now #232823 (charcoal). Saved
 *   widget configs keep their own accent - only the fallback changed.
 * - Behaviour is unchanged: same config/chat SSE contract, streaming,
 *   sources dedup, feedback, regenerate, lead card, sounds, restore,
 *   visit beacon, allowlist, owner-wins theme.
 * v5, from the live portfolio check:
 * - Position flash: the launcher used to appear on the left, then jump right,
 *   because the root had no left/right class until the config fetch returned.
 *   v4 hides the root until the first brand pass, and defaults to the right.
 * - Logo: cover-cropping cut square/rectangular logos into a circle. v4 uses
 *   contain on a transparent pad, so the whole logo shows, with initials as fallback.
 * - Sound: soft send/receive chimes via WebAudio (no audio file), with a
 *   header Sound toggle saved per widget. No sound plays on page load or
 *   on restored history, only on live messages, after a user gesture.
 * - Streaming: the parser now normalises CR/LF, accepts 'data:' with or
 *   without a space, handles the backend 'done' event (it used to wait for
 *   the connection to close), and guards finish() so Stop cannot duplicate
 *   a message. While streaming, the body shows plain words (no markdown
 *   re-parse every 40ms, which caused flicker and code-block snapping);
 *   full markdown renders once at finish.
 * - Look: bigger brand mark, chat-style bubble corners, round send button,
 *   flat ink/paper panels, default accent burnt orange (was cyan).
 * v5, from the live portfolio check:
 * - The live widget title was 'Company FAQ', accent was blue/purple, logo
 *   was a sparkle image, chips and placeholder were old - all of those are
 *   saved widget config in Supabase, not widget.js code, so code alone
 *   cannot change them. v5 therefore ships a proper H logo file to upload
 *   and exact dashboard values, plus code fixes for what code CAN fix:
 * - Welcome text with '> ' lines used to show the '>' literally, because
 *   welcome was set as plain text. v5 strips leading '> ' and renders
 *   each line as its own paragraph.
 * - Bot messages now carry a small brand avatar (logo or initials) next
 *   to the bubble, so the brand is visible in every answer, not only in
 *   the header. Header buttons are now compact icons, so the title and
 *   logo are not squeezed on mobile.
 * - Brand mark is now 48px, launcher icon 42px, messages have more air.
 * v3 adds: unread badge on the launcher, day separators, a typing indicator
 * before the first streamed token, source pills, a mobile drag handle and
 * a paper-light bot bubble. No new backend endpoint, no embed-code change.
 *
 * Same public contract as v1, so no host-page change is needed:
 *   <script src=".../widget.js" data-key="w_..." data-theme="light" data-shortcut="true" defer></script>
 *   GET  /widgets/{id}/config
 *   POST /widgets/{id}/chat  { message, visitor_id, stream: true }
 *   SSE events from the backend: sources (array), token (JSON string), done ([DONE]), error,
 *   quick_replies (array of {label, message, action}) after the answer text
 *
 * What v2 changes, and why:
 * - v1 rendered answers as plain text, so LLM markdown (bullets, code, tables)
 *   showed up raw, and the backend "sources" event was parsed and then thrown away.
 *   v2 renders markdown safely (escaped HTML first, links allow-listed) and shows
 *   sources as a collapsible list under the answer, with [S1] markers kept in text.
 * - v1 had no suggested questions, no follow-ups, no copy, no feedback, no stop,
 *   no retry, and no lead UI even when collect_leads was on. v2 adds all of them.
 * - v1 rebuilt the whole panel DOM on every open/close, losing scroll and focus.
 *   v2 builds once and only toggles a class.
 * - v1 lost the conversation on reload. v2 restores it from localStorage
 *   (capped, per widget, no content is sent anywhere except the normal chat API).
 * - Design is no longer generic cyan-on-dark SaaS: the panel uses the widget's
 *   own accent and header colours, a square brand mark, mono status labels,
 *   an accent bar on bot messages, and a plain "Powered by Ragora" footer
 *   with no gradients or glow.
 *
 * Optional backend patch (not required): if the backend returns
 * suggested_questions in the config, v2 uses them as welcome chips.
 * Without the patch it falls back to three safe, generic chips.
 * Lead capture uses the dedicated POST /widgets/{id}/leads endpoint (no LLM
 * call, no streaming state): the card is only marked done after the server
 * confirms the lead, so it can never be silently dropped while the bot is
 * answering. The lead is also stored as an ordinary "Lead from website - ..."
 * chat row, so it stays visible in Widget History and in the Leads inbox.
 */
(function () {
  var script = document.currentScript;
  if (!script) return;
  var widgetId = script.getAttribute("data-key") || script.getAttribute("data-widget-id");
  var apiBase = script.getAttribute("data-api-base") || new URL(script.src).origin;
  var triggerSelector = script.getAttribute("data-trigger-selector");
  var shortcutEnabled = script.getAttribute("data-shortcut") === "true";
  var requestedTheme = script.getAttribute("data-theme");
  if (!widgetId) return;

  /* ---------- small helpers (same safety rules as v1) ---------- */
  function isHex(v) { return /^#[0-9a-f]{6}$/i.test(v || ""); }
  function clamp(n, min, max) { n = Number(n); if (isNaN(n)) return min; return Math.min(max, Math.max(min, n)); }
  function readableText(bg) {
    if (!isHex(bg)) return "#ffffff";
    var h = bg.slice(1);
    var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
    function t(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    var lum = 0.2126 * t(r) + 0.7152 * t(g) + 0.0722 * t(b);
    return lum > 0.52 ? "#101210" : "#ffffff";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function safeUrl(u) {
    if (!u) return "#";
    var v = String(u).trim();
    if (/^(https?:\/\/|mailto:)/i.test(v)) return v;
    return "#";
  }

  /* ---------- safe markdown renderer (for streamed bot answers) ----------
   * Escapes HTML first, then renders a small, safe subset: headings, bold,
   * italic, inline code, fenced code blocks, links, bullets, numbered lists,
   * blockquotes, and simple pipe tables. No raw HTML from the model ever
   * reaches the page. Re-rendering the full answer on each flush is cheap
   * at chat-message sizes and keeps code blocks correct mid-stream. */
  function renderInline(text) {
    var out = esc(text);
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)/g, function (m, label, url) {
      return '<a href="' + safeUrl(url) + '" target="_blank" rel="noopener noreferrer">' + label + "</a>";
    });
    return out;
  }
  function renderMarkdown(raw) {
    var text = String(raw || "");
    var blocks = [];
    text = text.replace(/```(\w*)\n([\s\S]*?)(```|$)/g, function (m, lang, code) {
      blocks.push('<pre><code>' + esc(code) + "</code></pre>");
      return "\n@@CODE" + (blocks.length - 1) + "@@\n";
    });
    var lines = text.split("\n"), html = "", i = 0, inList = null;
    function closeList() { if (inList) { html += "</" + inList + ">"; inList = null; } }
    while (i < lines.length) {
      var line = lines[i], trim = line.trim();
      var codeRef = trim.match(/^@@CODE(\d+)@@$/);
      if (codeRef) { closeList(); html += blocks[Number(codeRef[1])]; i++; continue; }
      if (!trim) { closeList(); i++; continue; }
      var h = trim.match(/^(#{1,3})\s+(.*)$/);
      if (h) { closeList(); html += "<h" + h[1].length + ">" + renderInline(h[2]) + "</h" + h[1].length + ">"; i++; continue; }
      if (trim.indexOf("|") === 0 && trim.slice(-1) === "|" && i + 1 < lines.length && /^\|[\s:|-]+\|$/.test(lines[i + 1].trim())) {
        closeList();
        var headers = trim.slice(1, -1).split("|").map(function (c) { return c.trim(); });
        html += "<table><thead><tr>" + headers.map(function (c) { return "<th>" + renderInline(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
        i += 2;
        while (i < lines.length && lines[i].trim().indexOf("|") === 0) {
          var cells = lines[i].trim().slice(1, -1).split("|").map(function (c) { return c.trim(); });
          html += "<tr>" + cells.map(function (c) { return "<td>" + renderInline(c) + "</td>"; }).join("") + "</tr>";
          i++;
        }
        html += "</tbody></table>"; continue;
      }
      var bullet = trim.match(/^[-*]\s+(.*)$/);
      var numbered = trim.match(/^\d+\.\s+(.*)$/);
      if (bullet || numbered) {
        var tag = bullet ? "ul" : "ol", content = (bullet || numbered)[1];
        if (inList !== tag) { closeList(); html += "<" + tag + ">"; inList = tag; }
        html += "<li>" + renderInline(content) + "</li>"; i++; continue;
      }
      if (trim.indexOf("> ") === 0) { closeList(); html += "<blockquote>" + renderInline(trim.slice(2)) + "</blockquote>"; i++; continue; }
      closeList();
      html += "<p>" + renderInline(trim) + "</p>"; i++;
    }
    closeList();
    return html || "<p></p>";
  }

  function boot() {
    if (!document.body) { window.setTimeout(boot, 30); return; }

    var visitorKey = "rag_widget_visitor_id";
    var visitorId = localStorage.getItem(visitorKey);
    if (!visitorId) {
      visitorId = "v_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      try { localStorage.setItem(visitorKey, visitorId); } catch (e) {}
    }
    var storeKey = "ragora_v2_" + widgetId + "_messages";
    var leadKey = "ragora_v2_" + widgetId + "_lead_done";
    var soundKey = "ragora_v2_" + widgetId + "_sound";
    var soundOn = true;
    try { soundOn = localStorage.getItem(soundKey) !== "0"; } catch (e) {}
    var audioCtx = null;
    function playTone(freq, delay, dur) {
      if (!audioCtx) return;
      var t0 = audioCtx.currentTime + delay;
      var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
      osc.type = "sine"; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.06, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    }
    function playSound(kind) {
      if (!soundOn) return;
      try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === "suspended") audioCtx.resume();
        if (kind === "send") playTone(720, 0, 0.09);
        else { playTone(520, 0, 0.10); playTone(760, 0.10, 0.14); }
      } catch (e) {}
    }
    var leadDone = false;
    try { leadDone = localStorage.getItem(leadKey) === "1"; } catch (e) {}

    var state = {
      open: false, streaming: false, abort: null, lastUserMessage: "",
      config: {
        title: "Ask AI", welcome_message: "Hi. Ask me anything from these documents.",
        theme: "auto", accent_color: "#232823", secondary_color: "#111110",
        logo_url: "", icon_label: "AI", launcher_style: "circle",
        launcher_circle_size: 60, launcher_pill_size: 56, border_radius: 24,
        launcher_label: "Chat with AI", input_placeholder: "Write a message...",
        position: "bottom-right", collect_leads: false, suggested_questions: [], is_enabled: true
      },
      messages: []
    };
    var DEFAULT_CHIPS = ["What documents can you answer from?", "Summarise the key points", "How do I get started?"];
    var LEAD_RE = /hire|price|cost|pricing|quote|demo|contact|sales|collaborat|work with/i;

    /* ---------- styles (scoped rag2- prefix, no host-page leakage) ---------- */
    var root = document.createElement("div");
    root.id = "rag2-root-" + widgetId;
    root.className = "rag2-right";
    root.style.visibility = "hidden";
    document.body.appendChild(root);
    var style = document.createElement("style");
    style.textContent = [
      "#" + root.id + "{position:fixed;bottom:20px;z-index:2147483647;display:flex;flex-direction:column;align-items:flex-end;font-family:ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;--rag2-accent:#232823;--rag2-head:#111110;--rag2-accent-text:#fff;--rag2-radius:24px}",
      "#" + root.id + ".rag2-left{left:20px;align-items:flex-start}",
      "#" + root.id + ".rag2-right{right:20px;align-items:flex-end}",
      "#" + root.id + " *{box-sizing:border-box}",
      ".rag2-panel{position:relative;width:min(400px,calc(100vw - 24px));height:min(775px,calc(100vh - 40px));margin-bottom:12px;border:1px solid #e6e6e3;border-radius:var(--rag2-radius);overflow:hidden;box-shadow:0 24px 70px rgba(0,0,0,.28);display:none;flex-direction:column;background:#ffffff;color:#111110;transition:width .3s cubic-bezier(.22,1,.36,1),height .3s cubic-bezier(.22,1,.36,1)}",
      ".rag2-panel.open{display:flex;animation:rag2in .32s cubic-bezier(.22,1,.36,1)}",
      ".rag2-panel.closing{display:flex;animation:rag2out .26s ease forwards}",
      ".rag2-panel.expanded{width:min(680px,calc(100vw - 24px));height:min(900px,calc(100vh - 40px))}",
      "@keyframes rag2in{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}",
      "@keyframes rag2out{from{opacity:1;transform:none}to{opacity:0;transform:translateY(16px) scale(.97)}}",
      "@keyframes rag2msg{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}",
      "@keyframes rag2sheet{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}",
      "@keyframes rag2pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.15)}}",
      "@keyframes rag2chip{from{opacity:0;transform:translateY(4px) scale(.96)}to{opacity:1;transform:none}}",
      ".rag2-chip:nth-child(2){animation-delay:.05s}.rag2-chip:nth-child(3){animation-delay:.1s}.rag2-chip:nth-child(4){animation-delay:.15s}",
      "@keyframes rag2menu{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}",
      ".rag2-launch{transition:transform .18s ease,box-shadow .18s ease}.rag2-launch:hover{transform:translateY(-2px);box-shadow:0 18px 44px rgba(0,0,0,.35)}.rag2-launch:active{transform:scale(.97)}",
      ".rag2-launch{position:relative}",
      ".rag2-unread{position:absolute;top:-6px;right:-6px;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#E8490F;color:#fff;font-size:11px;font-weight:800;display:none;place-items:center;border:2px solid #fff;animation:rag2pulse 1.6s ease infinite}",
      ".rag2-typing i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#6f6f6a;margin-right:3px;animation:rag2typing 1s infinite}",
      ".rag2-typing i:nth-child(2){animation-delay:.15s}.rag2-typing i:nth-child(3){animation-delay:.3s}",
      "@keyframes rag2typing{0%,100%{opacity:.3}50%{opacity:1}}",
      ".rag2-handle{display:none}",
      ".rag2-panel:not(.dark) .rag2-msg{box-shadow:none}",
      ".rag2-chip:focus-visible,.rag2-input:focus-visible,.rag2-send:focus-visible,.rag2-stop:focus-visible,.rag2-launch:focus-visible{outline:2px solid var(--rag2-accent);outline-offset:2px}",
      "@media (prefers-reduced-motion:reduce){.rag2-panel{transition:none}.rag2-panel.open{animation:none}.rag2-panel.closing{animation:none}.rag2-cursor{animation:none}.rag2-typing i{animation:none}.rag2-launch:hover{transform:none}.rag2-msg{animation:none}.rag2-chip{animation:none}.rag2-menu.open{animation:none}.rag2-agent,.rag2-privacy{animation:none}.rag2-unread{animation:none}}",
      ".rag2-panel.dark{background:#0C0E11;color:#F2EFE7}",
      ".rag2-controls{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 0;flex-shrink:0}",
      ".rag2-ctl-group{display:flex;gap:6px}",
      ".rag2-ctl{width:32px;height:32px;border:0;border-radius:50%;background:#ececea;color:#3a3a37;display:grid;place-items:center;cursor:pointer;flex-shrink:0}",
      ".rag2-ctl:hover{background:#e6e6e3}",
      ".rag2-menu{position:absolute;top:50px;right:12px;background:#fff;border:1px solid #e6e6e3;border-radius:16px;box-shadow:0 12px 32px rgba(0,0,0,.18);padding:6px;display:none;flex-direction:column;min-width:170px;z-index:5}",
      ".rag2-menu.open{display:flex;animation:rag2menu .18s ease}",
      ".rag2-menu button{border:0;background:none;color:#111110;font-size:13px;text-align:left;padding:9px 10px;border-radius:8px;cursor:pointer;font-family:inherit}",
      ".rag2-menu button:hover{background:#f4f4f2}",
      ".rag2-agent{margin:8px 14px 0;background:#fff;border:1px solid #e6e6e3;border-radius:16px;padding:14px 12px 12px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:1px;flex-shrink:0;animation:rag2msg .35s ease .04s both}",
      ".rag2-agent-ava{position:relative;margin-bottom:6px}",
      ".rag2-agent .rag2-avatar{width:46px;height:46px;border-radius:50%;font-size:15px;margin-top:0}",
      ".rag2-online{position:absolute;top:0;right:0;width:12px;height:12px;border-radius:50%;background:#137333;border:2px solid #fff}",
      ".rag2-agent-name{font-size:15px;font-weight:700;line-height:1.3}",
      ".rag2-agent-sub{font-size:12px;color:#6f6f6a;line-height:1.3}",
      ".rag2-privacy{margin:0 14px 10px;background:#f4f4f2;border-radius:12px;padding:9px 11px;font-size:12px;line-height:1.45;display:flex;gap:8px;align-items:flex-start;flex-shrink:0;color:inherit;animation:rag2msg .35s ease .09s both}",
      ".rag2-privacy span{flex:1}",
      ".rag2-privacy-x{border:0;background:none;color:#6f6f6a;font-size:15px;line-height:1;padding:0;cursor:pointer;flex-shrink:0}",
      ".rag2-dock{display:flex;align-items:center;gap:10px}",
      ".rag2-ready .rag2-dock{animation:rag2pop .28s ease}",
      ".rag2-dock-input{flex:1;min-width:0;max-width:225px;height:60px;background:#fff;border:1px solid #e6e6e3;border-radius:999px;box-shadow:0 14px 40px rgba(0,0,0,.25);display:flex;align-items:center;gap:6px;padding:0 8px 0 6px}",
      ".rag2-dock-x{border:0;background:none;color:#6f6f6a;font-size:18px;line-height:1;padding:0 2px;cursor:pointer;flex-shrink:0}",
      ".rag2-dock-text{flex:1;min-width:0;border:0;outline:0;background:transparent;font-size:14px;color:#111110;font-family:inherit;padding:0}",
      ".rag2-dock-text::placeholder{color:#6f6f6a}",
      ".rag2-dock-send{width:36px;height:36px;border:0;border-radius:50%;background:#ececea;color:#232823;font-size:17px;font-weight:700;padding:0;cursor:pointer;flex-shrink:0;display:grid;place-items:center}",
      ".rag2-dock-send.on{background:var(--rag2-accent);color:var(--rag2-accent-text)}",
      ".rag2-panel.dark .rag2-agent{background:#17191D;border-color:rgba(255,255,255,.08)}",
      ".rag2-panel.dark .rag2-agent-sub{color:#9aa0a6}",
      ".rag2-panel.dark .rag2-ctl{background:rgba(255,255,255,.1);color:#c7cdd6}",
      ".rag2-panel.dark .rag2-menu{background:#17191D;border-color:rgba(255,255,255,.12)}",
      ".rag2-panel.dark .rag2-menu button{color:#F2EFE7}",
      ".rag2-panel.dark .rag2-menu button:hover{background:rgba(255,255,255,.08)}",
      ".rag2-panel.dark .rag2-privacy{background:rgba(255,255,255,.07)}",
      ".rag2-panel.dark .rag2-dock-input{background:#17191D;border-color:rgba(255,255,255,.12)}",
      ".rag2-panel.dark .rag2-dock-text{color:#F2EFE7}",
      ".rag2-panel.dark .rag2-dock-text::placeholder{color:#6b7280}",
      ".rag2-msgs{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:12px}",
      ".rag2-row{display:flex;gap:8px;align-items:flex-start;max-width:96%}",
      ".rag2-row .rag2-msg{flex:1;min-width:0}",
      ".rag2-avatar{width:28px;height:28px;flex-shrink:0;display:grid;place-items:center;background:var(--rag2-accent);color:var(--rag2-accent-text);font-weight:800;font-size:11px;border-radius:50%;overflow:hidden;margin-top:2px}",
      ".rag2-avatar img{width:100%;height:100%;object-fit:contain}",
      ".rag2-welcome{padding:2px 0}",
      ".rag2-welcome p{margin:0;font-size:14px;line-height:1.55}",
      ".rag2-more{border:0;background:none;color:var(--rag2-accent);font-size:12px;font-weight:700;padding:6px 0 0;cursor:pointer}",
      ".rag2-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}",
      ".rag2-chip{border:1px solid #ececea;background:#ececea;color:#111110;font-size:12.5px;padding:7px 12px;border-radius:999px;cursor:pointer;text-align:left;transition:border-color .15s,color .15s,background .15s;animation:rag2chip .3s ease both}",
      ".rag2-chip:hover{background:var(--rag2-accent);color:var(--rag2-accent-text);border-color:var(--rag2-accent)}",
      ".rag2-msg{max-width:88%;animation:rag2msg .3s ease;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.55;overflow-wrap:anywhere}",
      ".rag2-msg p{margin:0 0 8px}.rag2-msg p:last-child{margin-bottom:0}",
      ".rag2-msg h1,.rag2-msg h2,.rag2-msg h3{margin:10px 0 6px;line-height:1.3}",
      ".rag2-msg h1{font-size:17px}.rag2-msg h2{font-size:16px}.rag2-msg h3{font-size:15px}",
      ".rag2-msg ul,.rag2-msg ol{margin:4px 0 8px;padding-left:20px}",
      ".rag2-msg li{margin:3px 0}",
      ".rag2-msg blockquote{margin:8px 0;padding-left:10px;border-left:3px solid var(--rag2-accent);opacity:.9}",
      ".rag2-msg pre{background:rgba(0,0,0,.85);color:#e5e7eb;padding:10px;border-radius:8px;overflow:auto;font-size:12.5px;line-height:1.5}",
      ".rag2-msg code{font-family:ui-monospace,Menlo,monospace;font-size:.88em;background:rgba(120,130,150,.18);padding:1px 4px;border-radius:4px}",
      ".rag2-msg pre code{background:none;padding:0}",
      ".rag2-msg table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}",
      ".rag2-msg th,.rag2-msg td{border:1px solid rgba(120,130,150,.3);padding:5px 7px;text-align:left}",
      ".rag2-msg a{color:var(--rag2-accent);text-decoration:underline}",
      ".rag2-bot{align-self:flex-start;background:transparent;border:0;box-shadow:none;padding:2px 0}",
      ".rag2-user{align-self:flex-end;background:var(--rag2-accent);color:var(--rag2-accent-text);border:1px solid rgba(0,0,0,.08);border-radius:18px 18px 4px 18px}",
      ".rag2-read{align-self:flex-end;font-size:11px;color:#6f6f6a;margin-top:-8px}",
      ".rag2-src{margin-top:8px;border-top:1px solid #e6e6e3;padding-top:6px}",
      ".rag2-src summary{cursor:pointer;font-family:ui-monospace,Menlo,monospace;font-size:11px;opacity:.8}",
      ".rag2-src a{display:block;font-size:12px;margin-top:4px;color:var(--rag2-accent)}",
      ".rag2-actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}",
      ".rag2-actions button{border:1px solid #e6e6e3;background:transparent;color:inherit;font-size:11px;font-family:ui-monospace,Menlo,monospace;padding:3px 7px;border-radius:6px;cursor:pointer;opacity:.85;white-space:nowrap}",
      ".rag2-actions button.on{border-color:var(--rag2-accent);color:var(--rag2-accent)}",
      ".rag2-status{font-family:ui-monospace,Menlo,monospace;font-size:11px;opacity:.7;padding:0 14px 6px}",
      ".rag2-cursor{display:inline-block;width:8px;height:14px;background:var(--rag2-accent);margin-left:2px;vertical-align:-2px;animation:rag2blink 1s steps(1) infinite}",
      "@keyframes rag2blink{50%{opacity:0}}",
      ".rag2-err{border:1px solid #f59e0b;background:rgba(245,158,11,.12);border-radius:8px;padding:9px 11px;font-size:13px}",
      ".rag2-err button{margin-top:6px;border:1px solid #f59e0b;background:transparent;color:inherit;font-size:12px;padding:4px 9px;border-radius:6px;cursor:pointer}",
      ".rag2-lead{border:1px solid var(--rag2-accent);border-radius:16px;padding:12px;background:#f4f4f2}",
      ".rag2-lead h4{margin:0 0 4px;font-size:14px}.rag2-lead p{margin:0 0 8px;font-size:13px;opacity:.85}",
      ".rag2-lead input,.rag2-lead textarea{width:100%;border:1px solid #e6e6e3;border-radius:8px;background:#fff;color:inherit;padding:8px 10px;font-size:13px;margin-bottom:7px;outline:none;font-family:inherit}",
      ".rag2-lead button{border:0;background:var(--rag2-accent);color:var(--rag2-accent-text);font-weight:700;font-size:13px;padding:8px 14px;border-radius:8px;cursor:pointer}",
      ".rag2-lead button.ghost{background:transparent;color:inherit;border:1px solid #e6e6e3;margin-left:6px}",
      ".rag2-foot{border-top:0;padding:10px 12px 12px;display:flex;gap:8px;align-items:flex-end;flex-shrink:0}",
      ".rag2-input{flex:1;min-width:0;border:1px solid #e6e6e3;border-radius:999px;background:#fff;color:inherit;padding:10px 14px;font-size:14px;outline:none;resize:none;max-height:84px;font-family:inherit;line-height:1.45}",
      ".rag2-send{border:1px solid #e6e6e3;border-radius:50%;background:var(--rag2-accent);color:var(--rag2-accent-text);font-weight:700;font-size:18px;width:42px;height:42px;padding:0;cursor:pointer;flex-shrink:0}",
      ".rag2-send:disabled{background:#ececea;border-color:#ececea;color:#232823;opacity:1;cursor:not-allowed}",
      ".rag2-send{transition:transform .15s ease}.rag2-send:hover{transform:scale(1.06)}.rag2-send:active{transform:scale(.95)}",
      ".rag2-stop{border:1px solid #e6e6e3;background:transparent;color:inherit;border-radius:999px;height:42px;padding:0 11px;cursor:pointer;flex-shrink:0}",
      ".rag2-powered{text-align:center;padding:7px 10px 9px;border-top:1px solid #e6e6e3;font-size:11px;opacity:.7;text-decoration:none;color:inherit;flex-shrink:0}",
      ".rag2-panel.dark .rag2-input{background:#17191D;border-color:rgba(255,255,255,.15);color:#F2EFE7}",
      ".rag2-jump{align-self:center;border:1px solid #e6e6e3;background:var(--rag2-head);color:#fff;font-size:11px;font-family:ui-monospace,Menlo,monospace;padding:4px 9px;border-radius:999px;cursor:pointer;position:sticky;bottom:0}",
      ".rag2-launch{display:flex;align-items:center;gap:9px;border:0;border-radius:999px;cursor:pointer;box-shadow:0 14px 40px rgba(0,0,0,.30);font-weight:700;font-size:14px;background:var(--rag2-accent);color:var(--rag2-accent-text);padding:0 16px 0 6px}",
      ".rag2-ready .rag2-launch{animation:rag2pop .28s ease}",
      "@keyframes rag2pop{from{opacity:0;transform:scale(.92) translateY(6px)}to{opacity:1;transform:none}}",
      ".rag2-launch.circle{padding:0;width:60px;height:60px;justify-content:center}",
      ".rag2-launch-icon{width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,.28);display:grid;place-items:center;font-size:12px;font-weight:800;overflow:hidden;flex-shrink:0}",
      ".rag2-launch-icon img{width:100%;height:100%;object-fit:contain}",
      ".rag2-launch-dot{width:8px;height:8px;border-radius:50%;background:#34d399;flex-shrink:0}",
      "@media (max-width:520px){#" + root.id + "{left:12px;right:12px;bottom:12px}.rag2-panel{width:calc(100vw - 24px);height:calc(100dvh - 96px);margin-bottom:10px;border-radius:24px 24px 0 0}.rag2-dock{width:100%}.rag2-handle{display:block;width:36px;height:4px;border-radius:999px;background:#e6e6e3;margin:8px auto 0;flex-shrink:0}}"
    ].join("");
    document.head.appendChild(style);

    /* ---------- DOM: built once, toggled after that ---------- */
    function resolveTheme() {
      // The owner's builder choice (light/dark) always wins. The embed's
      // data-theme only applies when no owner theme is stored (theme "auto"
      // or missing), and "auto" follows the visitor's OS preference.
      var cfg = state.config.theme;
      if (cfg === "light" || cfg === "dark") return cfg;
      var t = requestedTheme || "auto";
      if (t === "auto") return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
      return t === "light" ? "light" : "dark";
    }
    function setLogo(target, kind) {
      target.innerHTML = "";
      target.style.padding = "0";
      if (state.config.logo_url) {
        var img = document.createElement("img"); img.alt = ""; img.referrerPolicy = "no-referrer"; img.src = state.config.logo_url;
        img.style.objectFit = "contain";
        img.onerror = function () {
          target.style.background = kind === "launch" ? "rgba(255,255,255,.28)" : "var(--rag2-accent)";
          target.style.borderRadius = kind === "launch" ? "50%" : "10px";
          target.style.padding = "0";
          target.textContent = state.config.icon_label || "AI";
        };
        target.style.background = "transparent";
        target.style.borderRadius = kind === "launch" ? "50%" : "10px";
        target.style.padding = "0";
        target.appendChild(img); return;
      }
      target.style.background = kind === "launch" ? "rgba(255,255,255,.28)" : "var(--rag2-accent)";
      target.style.borderRadius = kind === "launch" ? "50%" : "10px";
      target.textContent = state.config.icon_label || "AI";
    }
    function setAvatar(target) {
      target.innerHTML = "";
      if (state.config.logo_url) {
        var img = document.createElement("img"); img.alt = ""; img.referrerPolicy = "no-referrer"; img.src = state.config.logo_url;
        img.style.objectFit = "contain";
        img.onerror = function () {
          target.style.background = "var(--rag2-accent)";
          target.textContent = state.config.icon_label || "AI";
        };
        target.style.background = "transparent";
        target.appendChild(img); return;
      }
      target.style.background = "var(--rag2-accent)";
      target.textContent = state.config.icon_label || "AI";
    }
    function timeNow() { var d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); }
    function todayISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
    var unreadCount = 0;
    function setUnread(n) {
      unreadCount = n;
      var badge = launcher.querySelector(".rag2-unread");
      if (!badge) return;
      badge.textContent = n > 9 ? "9+" : String(n);
      badge.style.display = n > 0 ? "grid" : "none";
    }

    var panel = document.createElement("div");
    panel.className = "rag2-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Chat");
    panel.innerHTML =
      '<div class="rag2-handle"></div>' +
      '<div class="rag2-controls"><button type="button" class="rag2-ctl rag2-expand" aria-label="Expand chat" title="Expand"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></button>' +
      '<div class="rag2-ctl-group"><button type="button" class="rag2-ctl rag2-menu-btn" aria-label="More options" title="More options"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button><button type="button" class="rag2-ctl rag2-close" aria-label="Close chat" title="Close"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div></div>' +
      '<div class="rag2-menu"><button type="button" class="rag2-menu-sound">Sound: On</button><button type="button" class="rag2-menu-new">New chat</button></div>' +
      '<div class="rag2-agent"><div class="rag2-agent-ava"><div class="rag2-avatar"></div><span class="rag2-online"></span></div><div class="rag2-agent-name"></div><div class="rag2-agent-sub">AI assistant</div></div>' +
      '<div class="rag2-msgs" aria-live="polite"></div>' +
      '<div class="rag2-status" hidden></div>' +
      '<div class="rag2-privacy" hidden><span>Your privacy matters. The data you share is protected and secure.</span><button type="button" class="rag2-privacy-x" aria-label="Dismiss">\u00d7</button></div>' +
      '<form class="rag2-foot"><textarea class="rag2-input" rows="1" autocomplete="off" aria-label="Type your message"></textarea>' +
      '<button type="button" class="rag2-stop" hidden>Stop</button><button class="rag2-send" type="submit" aria-label="Send message">\u2191</button></form>' +
      '<a class="rag2-powered" href="https://ragora-ai.vercel.app" target="_blank" rel="noopener noreferrer">Powered by Ragora</a>';
    root.appendChild(panel);
    var msgsEl = panel.querySelector(".rag2-msgs");
    var statusEl = panel.querySelector(".rag2-status");
    var inputEl = panel.querySelector(".rag2-input");
    var sendBtn = panel.querySelector(".rag2-send");
    var stopBtn = panel.querySelector(".rag2-stop");
    var privacyEl = panel.querySelector(".rag2-privacy");
    var privacyKey = "ragora_v2_" + widgetId + "_privacy";
    var privacyDismissed = false;
    try { privacyDismissed = localStorage.getItem(privacyKey) === "1"; } catch (e) {}
    var launcher = document.createElement("button");
    launcher.className = "rag2-launch"; launcher.setAttribute("aria-expanded", "false");
    launcher.innerHTML = '<span class="rag2-unread"></span>';
    var dock = document.createElement("div");
    dock.className = "rag2-dock";
    var dockInput = document.createElement("input");
    dockInput.className = "rag2-dock-text"; dockInput.placeholder = "Write a message..."; dockInput.setAttribute("aria-label", "Write a message");
    var dockX = document.createElement("button");
    dockX.type = "button"; dockX.className = "rag2-dock-x"; dockX.setAttribute("aria-label", "Hide"); dockX.textContent = "\u00d7";
    var dockSend = document.createElement("button");
    dockSend.type = "button"; dockSend.className = "rag2-dock-send"; dockSend.setAttribute("aria-label", "Send message"); dockSend.textContent = "\u2191";
    var dockInputWrap = document.createElement("div");
    dockInputWrap.className = "rag2-dock-input";
    dockInputWrap.appendChild(dockX); dockInputWrap.appendChild(dockInput); dockInputWrap.appendChild(dockSend);
    dock.appendChild(dockInputWrap); dock.appendChild(launcher);
    root.appendChild(dock);

    function setStatus(text) {
      if (text) { statusEl.textContent = text; statusEl.hidden = false; }
      else statusEl.hidden = true;
    }
    function nearBottom() { return msgsEl.scrollHeight - msgsEl.scrollTop - msgsEl.clientHeight < 140; }
    function scrollToBottom(force) {
      if (force || nearBottom()) msgsEl.scrollTop = msgsEl.scrollHeight;
    }
    function saveMessages() {
      try { localStorage.setItem(storeKey, JSON.stringify(state.messages.slice(-40))); } catch (e) {}
    }
    function loadMessages() {
      try {
        var raw = localStorage.getItem(storeKey);
        if (!raw) return false;
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed) || !parsed.length) return false;
        state.messages = parsed; return true;
      } catch (e) { return false; }
    }
    var BUBBLE_SVG = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';
    var dockHidden = false;
    function updateSoundItem() { var b = panel.querySelector(".rag2-menu-sound"); if (b) b.textContent = "Sound: " + (soundOn ? "On" : "Off"); }
    function setLauncherContent(circle) {
      launcher.innerHTML = "";
      if (circle) {
        var span = document.createElement("span");
        span.innerHTML = BUBBLE_SVG;
        span.style.display = "grid"; span.style.placeItems = "center";
        launcher.appendChild(span);
      } else {
        var icon = document.createElement("span"); icon.className = "rag2-launch-icon";
        var label = document.createElement("span"); label.className = "rag2-launch-label";
        label.textContent = state.config.launcher_label || "Chat with AI";
        var dot = document.createElement("span"); dot.className = "rag2-launch-dot";
        launcher.appendChild(icon); launcher.appendChild(label); launcher.appendChild(dot);
        setLogo(icon, "launch");
      }
      var badge = document.createElement("span"); badge.className = "rag2-unread";
      launcher.appendChild(badge);
    }
    function setThemeAndBrand() {
      var dark = resolveTheme() === "dark";
      panel.classList.toggle("dark", dark);
      var accent = isHex(state.config.accent_color) ? state.config.accent_color : "#232823";
      var head = isHex(state.config.secondary_color) ? state.config.secondary_color : "#111110";
      root.style.setProperty("--rag2-accent", accent);
      root.style.setProperty("--rag2-head", head);
      root.style.setProperty("--rag2-accent-text", readableText(accent));
      root.style.setProperty("--rag2-radius", clamp(state.config.border_radius, 0, 28) + "px");
      root.classList.remove("rag2-left", "rag2-right");
      root.classList.add(state.config.position === "bottom-left" ? "rag2-left" : "rag2-right");
      root.classList.add("rag2-ready");
      root.style.visibility = "visible";
      panel.querySelector(".rag2-agent-name").textContent = state.config.title;
      panel.setAttribute("aria-label", state.config.title);
      inputEl.placeholder = state.config.input_placeholder || "Write a message...";
      dockInput.placeholder = state.config.input_placeholder || "Write a message...";
      setAvatar(panel.querySelector(".rag2-agent .rag2-avatar"));
      var circle = state.config.launcher_style !== "pill";
      launcher.classList.toggle("circle", circle);
      var size = circle ? clamp(state.config.launcher_circle_size, 44, 96) : clamp(state.config.launcher_pill_size, 44, 80);
      launcher.style.height = size + "px";
      if (circle) launcher.style.width = size + "px"; else launcher.style.width = "";
      setLauncherContent(circle);
      setUnread(unreadCount);
      dockInputWrap.style.display = (circle && !dockHidden) ? "" : "none";
      dock.style.display = state.open ? "none" : "";
      launcher.setAttribute("aria-label", state.open ? "Close chat" : "Open chat: " + state.config.title);
      updateSoundItem();
      privacyEl.hidden = privacyDismissed;
    }
    var closeTimer = null;
    function openChat() {
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
      state.open = true; setUnread(0);
      panel.classList.remove("closing");
      panel.classList.add("open");
      dock.style.display = "none"; launcher.setAttribute("aria-expanded", "true"); launcher.setAttribute("aria-label", "Close chat"); inputEl.focus();
    }
    function closeChat() {
      state.open = false;
      launcher.setAttribute("aria-expanded", "false");
      setThemeAndBrand();
      // Smooth close: play the exit animation, then hide the panel and show
      // the dock again. Reduced-motion users get the instant close instead.
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { panel.classList.remove("open"); return; }
      panel.classList.add("closing");
      panel.classList.remove("open");
      dock.style.display = "none";
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () { closeTimer = null; panel.classList.remove("closing"); dock.style.display = ""; }, 260);
    }
    function toggleChat() { state.open ? closeChat() : openChat(); }
    launcher.onclick = toggleChat;
    panel.querySelector(".rag2-menu-btn").onclick = function (e) { e.stopPropagation(); panel.querySelector(".rag2-menu").classList.toggle("open"); };
    document.addEventListener("click", function (e) {
      var menu = panel.querySelector(".rag2-menu");
      if (!menu || !menu.classList.contains("open")) return;
      if (e.target.closest && (e.target.closest(".rag2-menu") || e.target.closest(".rag2-menu-btn"))) return;
      menu.classList.remove("open");
    });
    panel.querySelector(".rag2-menu-sound").onclick = function () {
      soundOn = !soundOn;
      try { localStorage.setItem(soundKey, soundOn ? "1" : "0"); } catch (e) {}
      updateSoundItem();
      panel.querySelector(".rag2-menu").classList.remove("open");
      if (soundOn) playSound("receive");
    };
    panel.querySelector(".rag2-menu-new").onclick = function () {
      panel.querySelector(".rag2-menu").classList.remove("open");
      state.messages = []; try { localStorage.removeItem(storeKey); } catch (e) {}
      msgsEl.innerHTML = ""; showWelcome(); inputEl.focus();
    };
    panel.querySelector(".rag2-expand").onclick = function () { panel.classList.toggle("expanded"); };
    panel.querySelector(".rag2-close").onclick = closeChat;
    panel.querySelector(".rag2-privacy-x").onclick = function () {
      privacyDismissed = true;
      try { localStorage.setItem(privacyKey, "1"); } catch (e) {}
      privacyEl.hidden = true;
    };
    function dockSendNow() {
      var v = dockInput.value.trim(); if (!v) return;
      dockInput.value = ""; dockSend.classList.remove("on");
      openChat();
      sendText(v);
    }
    dockInput.addEventListener("input", function () { dockSend.classList.toggle("on", !!this.value.trim()); });
    dockInput.addEventListener("focus", function () {
      if (this.value.trim()) { inputEl.value = this.value; this.value = ""; dockSend.classList.remove("on"); updateSend(); }
      openChat();
    });
    dockInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); dockSendNow(); } });
    dockSend.onclick = dockSendNow;
    dockX.onclick = function () { dockHidden = true; dockInputWrap.style.display = "none"; };
    msgsEl.addEventListener("scroll", function () {
      var jump = msgsEl.querySelector(".rag2-jump");
      if (jump) jump.style.display = nearBottom() ? "none" : "block";
    });

    function chipRow(labels, onPick) {
      var row = document.createElement("div"); row.className = "rag2-chips";
      labels.forEach(function (label) {
        var b = document.createElement("button"); b.type = "button"; b.className = "rag2-chip"; b.textContent = label;
        b.onclick = function () { onPick(label); }; row.appendChild(b);
      });
      return row;
    }
    function showWelcome() {
      var w = document.createElement("div"); w.className = "rag2-welcome";
      var fullText = String(state.config.welcome_message || "");
      var lines = fullText.split(/\r?\n/).map(function (line) {
        return line.trim().replace(/^>\s?/, "");
      }).filter(Boolean);
      if (!lines.length) lines = [fullText];
      lines.forEach(function (line) {
        var p = document.createElement("p"); p.textContent = line; w.appendChild(p);
      });
      // Long welcomes push the suggestion chips below the fold, so collapse
      // them to the first ~200 chars with a Read more toggle.
      if (fullText.length > 220) {
        var paras = w.querySelectorAll("p");
        var first = paras[0];
        var firstFull = first.textContent;
        var cut = firstFull.length > 200;
        var expanded = false;
        var more = document.createElement("button"); more.type = "button"; more.className = "rag2-more"; more.textContent = "Read more";
        function applyWelcome() {
          first.textContent = (!expanded && cut) ? firstFull.slice(0, 200).trim() + "…" : firstFull;
          for (var i = 1; i < paras.length; i++) paras[i].style.display = expanded ? "" : "none";
          more.textContent = expanded ? "Show less" : "Read more";
        }
        more.onclick = function () { expanded = !expanded; applyWelcome(); scrollToBottom(false); };
        applyWelcome();
        w.appendChild(more);
      }
      var row = document.createElement("div"); row.className = "rag2-row";
      var av = document.createElement("div"); av.className = "rag2-avatar"; setAvatar(av);
      row.appendChild(av); row.appendChild(w); msgsEl.appendChild(row);
      var chips = Array.isArray(state.config.suggested_questions) && state.config.suggested_questions.length
        ? state.config.suggested_questions.slice(0, 4) : DEFAULT_CHIPS;
      msgsEl.appendChild(chipRow(chips, function (label) { sendText(label); }));
      scrollToBottom(true);
    }
    // Quick replies come from the server with each answer (the
    // quick_replies SSE event): the next steps the bot can actually
    // handle. "lead" replies open the lead card so a person follows up;
    // if the card cannot show (leads off, or already sent) the message
    // goes through as a normal chat turn instead.
    function showQuickReplies(replies) {
      replies = Array.isArray(replies) ? replies.slice(0, 3) : [];
      if (!replies.length) return;
      var row = document.createElement("div"); row.className = "rag2-chips";
      replies.forEach(function (r) {
        var label = String((r && r.label) || "");
        if (!label) return;
        var b = document.createElement("button"); b.type = "button"; b.className = "rag2-chip"; b.textContent = label;
        b.onclick = function () {
          var message = String((r && r.message) || label);
          if (r && r.action === "lead" && state.config.collect_leads && !leadDone) showLeadCard(message);
          else sendText(message);
        };
        row.appendChild(b);
      });
      if (!row.childNodes.length) return;
      msgsEl.appendChild(row); scrollToBottom(true);
    }
    function showJumpButton() {
      var old = msgsEl.querySelector(".rag2-jump"); if (old) old.remove();
      var b = document.createElement("button"); b.type = "button"; b.className = "rag2-jump"; b.textContent = "New messages - jump down";
      b.style.display = "none"; b.onclick = function () { scrollToBottom(true); b.style.display = "none"; };
      msgsEl.appendChild(b); return b;
    }
    // Sources arrive as "[S1] file.pdf" per chunk, so the same file appears
    // once per chunk. Collapse identical filenames into one entry with a count.
    function dedupSources(sources) {
      var out = [];
      (sources || []).forEach(function (s) {
        var name = String(s).replace(/^\[S\d+\]\s*/, "");
        var found = null;
        for (var i = 0; i < out.length; i++) if (out[i].name === name) { found = out[i]; break; }
        if (found) found.count++;
        else out.push({ name: name, count: 1 });
      });
      return out;
    }
    function renderMessageNode(node, msg) {
      var body = node.querySelector(".rag2-body");
      if (msg.role === "user") body.textContent = msg.text;
      else body.innerHTML = renderMarkdown(msg.text);
      var acts = node.querySelector(".rag2-actions");
      if (acts) acts.style.display = (msg.role === "bot" && msg.text) ? "" : "none";
      var src = node.querySelector(".rag2-src");
      if (src) src.remove();
      if (msg.role === "bot" && msg.sources && msg.sources.length) {
        var shown = dedupSources(msg.sources);
        var det = document.createElement("details"); det.className = "rag2-src";
        var sum = document.createElement("summary"); sum.textContent = "Sources (" + shown.length + ")";
        det.appendChild(sum);
        shown.forEach(function (entry) {
          var a = document.createElement("span"); a.textContent = entry.count > 1 ? entry.name + " ×" + entry.count : entry.name; a.style.display = "inline-block"; a.style.fontSize = "11px"; a.style.border = "1px solid #e6e6e3"; a.style.borderRadius = "999px"; a.style.padding = "3px 8px"; a.style.margin = "4px 4px 0 0";
          det.appendChild(a);
        });
        node.appendChild(det);
      }
    }
    // "Read" receipt under the latest user message once the bot answers.
    function markLastUserRead() {
      var users = msgsEl.querySelectorAll(".rag2-user");
      var last = users[users.length - 1];
      if (!last) return;
      var next = last.nextSibling;
      if (next && next.classList && next.classList.contains("rag2-read")) return;
      var r = document.createElement("div"); r.className = "rag2-read"; r.textContent = "Read";
      msgsEl.insertBefore(r, next);
    }
    function addMessage(msg, opts) {
      opts = opts || {};
      var node = document.createElement("div");
      node.className = "rag2-msg " + (msg.role === "user" ? "rag2-user" : "rag2-bot");
      var body = document.createElement("div"); body.className = "rag2-body"; node.appendChild(body);
      if (msg.role === "bot" && !opts.noActions) {
        var acts = document.createElement("div"); acts.className = "rag2-actions";
        var copy = document.createElement("button"); copy.type = "button"; copy.textContent = "Copy";
        copy.onclick = function () {
          if (navigator.clipboard) navigator.clipboard.writeText(msg.text).then(function () { copy.textContent = "Copied"; });
          else copy.textContent = "Copied";
        };
        var up = document.createElement("button"); up.type = "button"; up.textContent = "Helpful";
        var down = document.createElement("button"); down.type = "button"; down.textContent = "Not helpful";
        if (msg.feedback === "up") up.classList.add("on");
        if (msg.feedback === "down") down.classList.add("on");
        up.onclick = function () { msg.feedback = msg.feedback === "up" ? "" : "up"; up.classList.toggle("on", msg.feedback === "up"); down.classList.remove("on"); saveMessages(); if (msg.feedback === "up") sendFeedback("helpful", msg); };
        function sendFeedback(rating, m) {
          try {
            fetch(apiBase + "/widgets/" + encodeURIComponent(widgetId) + "/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor_id: visitorId, rating: rating, bot_message: (m.text || "").slice(0, 2000), question: (state.lastUserMessage || "").slice(0, 2000) }) }).catch(function () {});
          } catch (e) {}
        }
        down.onclick = function () { msg.feedback = msg.feedback === "down" ? "" : "down"; down.classList.toggle("on", msg.feedback === "down"); up.classList.remove("on"); saveMessages(); if (msg.feedback === "down") sendFeedback("not_helpful", msg); };
        var regen = document.createElement("button"); regen.type = "button"; regen.textContent = "Regenerate";
        regen.onclick = function () {
          var q = state.lastUserMessage || "";
          if (!q) return;
          setStatus("Regenerating...");
          fetch(apiBase + "/widgets/" + encodeURIComponent(widgetId) + "/regenerate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor_id: visitorId, question: q }) })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (data) { if (data && data.answer) addMessage({ role: "bot", text: data.answer, sources: data.sources || [], ts: timeNow() }); setStatus(""); })
            .catch(function () { setStatus(""); });
        };
        acts.appendChild(copy); acts.appendChild(up); acts.appendChild(down); acts.appendChild(regen); node.appendChild(acts);
      }
      renderMessageNode(node, msg);
      if (msg.role === "bot") {
        var brow = document.createElement("div"); brow.className = "rag2-row";
        var bav = document.createElement("div"); bav.className = "rag2-avatar"; setAvatar(bav);
        brow.appendChild(bav); brow.appendChild(node); msgsEl.appendChild(brow);
      } else {
        msgsEl.appendChild(node);
      }
      scrollToBottom(opts.forceScroll);
      return node;
    }
    function showError(text, retryFn) {
      var box = document.createElement("div"); box.className = "rag2-err";
      box.textContent = text + " ";
      var btn = document.createElement("button"); btn.type = "button"; btn.textContent = "Retry";
      btn.onclick = function () { box.remove(); retryFn(); };
      box.appendChild(btn); msgsEl.appendChild(box); scrollToBottom(true);
    }
    function showLeadCard(prefill) {
      if (leadDone || !state.config.collect_leads) return;
      // One card at a time: a lead quick reply tapped while the card is
      // already open (it auto-opens after a pricing question) just brings
      // the open card into view instead of stacking a second one.
      if (msgsEl.querySelector(".rag2-lead")) { scrollToBottom(true); return; }
      var card = document.createElement("div"); card.className = "rag2-lead";
      card.innerHTML = "<h4>Want a person to follow up?</h4><p>Share your details and the site owner will see them in their Leads inbox.</p>";
      var name = document.createElement("input"); name.placeholder = "Your name"; name.setAttribute("aria-label", "Your name");
      var email = document.createElement("input"); email.placeholder = "Your email"; email.type = "email"; email.setAttribute("aria-label", "Your email");
      var note = document.createElement("textarea"); note.rows = 2; note.placeholder = "What do you need?"; note.value = prefill || "";
      var err = document.createElement("p"); err.style.cssText = "color:#B3261E;font-size:12px;margin:0 0 8px;display:none"; err.textContent = "Could not send. Check your connection and try again.";
      var send = document.createElement("button"); send.type = "button"; send.textContent = "Send details";
      var skip = document.createElement("button"); skip.type = "button"; skip.className = "ghost"; skip.textContent = "Not now";
      send.onclick = function () {
        if (!name.value.trim() || email.value.indexOf("@") < 0) { name.style.borderColor = "#f59e0b"; email.style.borderColor = "#f59e0b"; return; }
        err.style.display = "none";
        send.disabled = true; send.textContent = "Sending...";
        // Dedicated lead endpoint, not the chat stream: the lead is only
        // marked done after the server confirms it, so it can never be
        // silently dropped while the bot is answering.
        fetch(apiBase + "/widgets/" + encodeURIComponent(widgetId) + "/leads", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ visitor_id: visitorId, name: name.value.trim(), email: email.value.trim(), message: note.value.trim() || prefill || "General enquiry" })
        }).then(function (response) {
          if (!response.ok) throw new Error("Lead request failed (" + response.status + ").");
          try { localStorage.setItem(leadKey, "1"); } catch (e) {}
          leadDone = true; card.remove();
          var thanks = { role: "bot", text: "Thanks - your details are with the site owner. They will follow up soon.", sources: [], ts: timeNow(), day: todayISO() };
          state.messages.push(thanks); saveMessages();
          addMessage(thanks, { forceScroll: true, noActions: true });
        }).catch(function () {
          err.style.display = "block";
          send.disabled = false; send.textContent = "Send details";
        });
      };
      skip.onclick = function () { card.remove(); };
      card.appendChild(name); card.appendChild(email); card.appendChild(note); card.appendChild(err); card.appendChild(send); card.appendChild(skip);
      msgsEl.appendChild(card); scrollToBottom(true);
    }

    /* ---------- send + streaming (matches the v1 backend SSE contract) ---------- */
    function setStreaming(on) {
      state.streaming = on;
      sendBtn.disabled = on; stopBtn.hidden = !on;
      inputEl.disabled = false;
    }
    function sendText(text) {
      if (!text || !text.trim() || state.streaming) return;
      sendTextInternal(text.trim());
    }
    function sendTextInternal(text) {
      state.lastUserMessage = text;
      var userMsg = { role: "user", text: text, ts: timeNow(), day: todayISO() };
      state.messages.push(userMsg); saveMessages();
      addMessage(userMsg, { forceScroll: true });
      playSound("send");
      var botMsg = { role: "bot", text: "", sources: [], ts: timeNow(), day: todayISO() };
      var botNode = addMessage(botMsg, { forceScroll: true });
      var bodyEl = botNode.querySelector(".rag2-body");
      bodyEl.innerHTML = '<span class="rag2-typing"><i></i><i></i><i></i></span>';
      setStatus("Searching your documents...");
      var controller = null;
      try { controller = new AbortController(); } catch (e) {}
      state.abort = controller;
      setStreaming(true);
      var stopped = false;
      stopBtn.onclick = function () { stopped = true; if (controller) controller.abort(); };

      var renderTimer = null, dirty = false;
      function renderStreaming() {
        bodyEl.innerHTML = esc(botMsg.text).replace(/\n/g, "<br>");
        var cur = document.createElement("span"); cur.className = "rag2-cursor"; bodyEl.appendChild(cur);
        var acts = botNode.querySelector(".rag2-actions"); if (acts) acts.style.display = "";
        ensureSources();
      }
      function ensureSources() {
        var old = botNode.querySelector(".rag2-src"); if (old) old.remove();
        if (!botMsg.sources || !botMsg.sources.length) return;
        var shown = dedupSources(botMsg.sources);
        var det = document.createElement("details"); det.className = "rag2-src";
        var sum = document.createElement("summary"); sum.textContent = "Sources (" + shown.length + ")";
        det.appendChild(sum);
        shown.forEach(function (entry) {
          var a = document.createElement("span"); a.textContent = entry.count > 1 ? entry.name + " ×" + entry.count : entry.name; a.style.display = "inline-block"; a.style.fontSize = "11px"; a.style.border = "1px solid #e6e6e3"; a.style.borderRadius = "999px"; a.style.padding = "3px 8px"; a.style.margin = "4px 4px 0 0";
          det.appendChild(a);
        });
        botNode.appendChild(det);
      }
      function flush() {
        if (!dirty) return; dirty = false;
        renderStreaming();
        scrollToBottom(false);
      }
      function queueRender() { dirty = true; if (!renderTimer) renderTimer = setTimeout(function () { renderTimer = null; flush(); }, 60); }

      fetch(apiBase + "/widgets/" + encodeURIComponent(widgetId) + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, visitor_id: visitorId, stream: true }),
        signal: controller ? controller.signal : undefined
      }).then(function (response) {
        if (!response.ok) throw new Error("Chat request failed (" + response.status + ").");
        var contentType = (response.headers.get("content-type") || "");
        if (contentType.indexOf("application/json") >= 0) {
          return response.json().then(function (data) {
            botMsg.text = data.answer || "";
            botMsg.sources = data.sources || [];
            botMsg.quickReplies = data.quick_replies || [];
            state.messages.push(botMsg); saveMessages();
            renderMessageNode(botNode, botMsg);
            finish(true);
          });
        }
        if (!response.body) throw new Error("Streaming is not supported in this browser.");
        var reader = response.body.getReader();
        var decoder = new TextDecoder();
        var buffer = "";
        var gotFirstToken = false;
        var streamDone = false, streamError = null;
        function dispatchEvent(eventText) {
          var lines = eventText.split("\n");
          var eventName = null, dataLines = [];
          lines.forEach(function (line) {
            if (line.indexOf("event:") === 0) eventName = line.slice(6).trim();
            else if (line.indexOf("data:") === 0) dataLines.push(line.slice(5).replace(/^ /, ""));
          });
          if (!dataLines.length) return;
          var data = dataLines.join("\n");
          if (data === "[DONE]" || eventName === "done") { streamDone = true; return; }
          if (eventName === "sources") {
            try { botMsg.sources = JSON.parse(data) || []; } catch (e) {}
            setStatus("Generating answer...");
            ensureSources();
            return;
          }
          if (eventName === "quick_replies") {
            try { botMsg.quickReplies = JSON.parse(data) || []; } catch (e) {}
            return;
          }
          if (eventName === "error") { streamError = data.replace(/^"|"$/g, ""); return; }
          var parsed;
          try { parsed = JSON.parse(data); } catch (e) { return; }
          var token = null;
          if (typeof parsed === "string") token = parsed;
          else if (parsed && typeof parsed === "object") token = parsed.content || parsed.answer || parsed.text || null;
          if (token) {
            if (!gotFirstToken) { gotFirstToken = true; setStatus("Generating answer..."); }
            botMsg.text += token; queueRender();
          }
        }
        function pump() {
          return reader.read().then(function (chunk) {
            if (streamDone) { try { reader.cancel(); } catch (e) {} finish(false); return; }
            if (streamError) throw new Error(streamError);
            if (chunk.done) {
              if (buffer.trim()) dispatchEvent(buffer);
              if (streamError) throw new Error(streamError);
              finish(false); return;
            }
            buffer += decoder.decode(chunk.value, { stream: true });
            buffer = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
            var events = buffer.split("\n\n");
            buffer = events.pop() || "";
            events.forEach(dispatchEvent);
            if (streamDone) { try { reader.cancel(); } catch (e) {} finish(false); return; }
            if (streamError) throw new Error(streamError);
            return pump();
          });
        }
        return pump();
      }).catch(function (err) {
        if (stopped || (err && err.name === "AbortError")) {
          botMsg.text = (botMsg.text || "") + (botMsg.text ? "\n\n(Stopped.)" : "Stopped.");
          finish(false); return;
        }
        setStatus(null);
        if (botMsg.text) {
          state.messages.push(botMsg); saveMessages();
          renderMessageNode(botNode, botMsg);
        } else if (botNode.parentNode && botNode.parentNode.classList && botNode.parentNode.classList.contains("rag2-row")) botNode.parentNode.remove(); else botNode.remove();
        showError(err && err.message ? err.message : "I could not answer right now.", function () { sendTextInternal(state.lastUserMessage); });
        setStreaming(false);
      });

      var finished = false;
      function finish(fromJson) {
        if (finished) return; finished = true;
        if (renderTimer) { clearTimeout(renderTimer); renderTimer = null; }
        if (!fromJson && botMsg.text) { state.messages.push(botMsg); saveMessages(); }
        if (!fromJson && !botMsg.text) { if (botNode.parentNode && botNode.parentNode.classList && botNode.parentNode.classList.contains("rag2-row")) botNode.parentNode.remove(); else botNode.remove(); }
        if (botMsg.text || fromJson) renderMessageNode(botNode, botMsg);
        setStatus(null); setStreaming(false); updateSend(); showJumpButton();
        if (botMsg.text && !state.open) setUnread(unreadCount + 1);
        if (botMsg.text) {
          if (!stopped) playSound("receive");
          markLastUserRead();
          showQuickReplies(botMsg.quickReplies);
          if (LEAD_RE.test(text)) showLeadCard(text);
        }
      }
    }

    panel.querySelector(".rag2-foot").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = inputEl.value.trim(); if (!v) return;
      inputEl.value = ""; inputEl.style.height = "auto"; updateSend();
      sendText(v);
    });
    function updateSend() { sendBtn.disabled = state.streaming || !inputEl.value.trim(); }
    inputEl.addEventListener("input", function () {
      this.style.height = "auto";
      this.style.height = Math.min(this.scrollHeight, 84) + "px";
      updateSend();
    });
    inputEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); panel.querySelector(".rag2-foot").dispatchEvent(new Event("submit", { cancelable: true })); }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.open) closeChat();
      if (shortcutEnabled) {
        var isMac = (navigator.platform || "").toUpperCase().indexOf("MAC") >= 0;
        var mod = isMac ? e.metaKey : e.ctrlKey;
        if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); toggleChat(); }
      }
    });
    if (triggerSelector) {
      document.addEventListener("click", function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (!t.closest(triggerSelector)) return;
        e.preventDefault(); openChat();
      });
    }

    /* ---------- boot: config, then restore or welcome ---------- */
    fetch(apiBase + "/widgets/" + encodeURIComponent(widgetId) + "/config")
      .then(function (r) { return r.ok ? r.json() : state.config; })
      .catch(function () { return state.config; })
      .then(function (config) {
        state.config = Object.assign(state.config, config || {});
        if (state.config.is_enabled === false) { root.style.display = "none"; return; }
        setThemeAndBrand();
        // Site-visit telemetry: one beacon per page load; the backend
        // dedupes it to one row per visitor per day. Fire and forget.
        fetch(apiBase + "/widgets/" + encodeURIComponent(widgetId) + "/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ visitor_id: visitorId }) }).catch(function () {});
        if (loadMessages()) {
          state.messages.forEach(function (m) { addMessage(m, { noActions: false }); });
          var lastStored = state.messages[state.messages.length - 1];
          if (lastStored && lastStored.role === "bot") markLastUserRead();
          scrollToBottom(true);
        } else {
          showWelcome();
        }
        updateSend();
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
