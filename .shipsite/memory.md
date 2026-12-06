# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-06 · Footer Contact group is one link only: hello@classroomtimertool.com → mailto:hello@classroomtimertool.com (owner request). /contact/ must still be an href in the footer — QA's chrome:footer:missing-legal-link requires ev — why: The 2026-12 footer repair hit both guards: a footer without href="/contact/" fails chrome:footer:missing-legal-link on every page, and a published page reachable from neither nav nor footer fails the build check's unlinked_pages. (from run_f7b55ab9-d28)
- 2026-12-06 · Footer Contact group is one link only: hello@classroomtimertool.com → mailto:hello@classroomtimertool.com (owner request). /contact/ is reached from the header nav and /refund-policy/ from the footer Legal group — do not — why: The owner's footer-contact repair replaced the old Support group with the bare mailto link; the blocking unlinked_pages check requires published pages to be linked from config.nav or config.footerGroups (content-body links don't count), so they moved to nav an (from run_f7b55ab9-d28)
- 2026-12-06 · Maker chose build: Route 1 (/) passes the unlabeled-controls check and the tool's promise holds as worded: the alarm-volume slider carries a programmatic accessible name tied to i — why: QA blocked on one accessibility defect (unlabeled alarm-volume control) on the home page, and the value-promise check marks the fullscreen promise partial because the copy says "one click" while Fullscreen sits inside "More options". Both a (from run_15f61d9b-bbc-infra-qa)
- 2026-12-06 · 首页工具主控件布局规则：Fullscreen 必须是主控件区的顶层按钮（Start/Pause/Reset 旁），不得折叠进 "More options"——文案冻结为 "Run it fullscreen: One click fills the screen"，控件必须兑现一次点击；报警音量滑块必须带与可见文字 "Alarm volume" 绑定的程序化标签（<label for> 或 aria-label），仅显示数值（如 "65 — why: QA run_15f61d9b-bbc-infra-qa 因音量控件无 accessible name 阻断；同时价值承诺检查把 "一键全屏" 记为 partial，因为 Fullscreen 曾藏在 More options 里需两次点击。修复走 build（控件补标签+上移 Fullscreen），不改文案。 (from run_15f61d9b-bbc-infra-qa)

## Open issues
- 2026-12-05 · check_design 对「首屏对比前三」每个逗号分句都要求紧跟（依据：…），逗号并列的两个分句必须各带依据；以及 sites 已带 noto serif sc / #14332e 深绿系，本项目改用 Schibsted Grotesk / Public Sans + #0e1526/#ffc94d 避免同族。 — why: turn 4 两次 prose 修订因此被拒且检查额度耗尽；下一轮写中文对比章节时一次写对，避免浪费检查轮次。 (from run_b260672a-126-design)

## Lessons
- 2026-12-06 · Countdown acceptance samples read the rendered output moments after Start, so the dial digits (already 04:59) cannot prove the preset total; the running status line must state the run's full length ("Counting down 05:00  — why: run of 2026-12-07: B1 preset-start kept failing "expected 05:00, saw 04:59" because the status line only said "Ends at HH:MM"; a later cleanup that drops this caption or the total state will reintroduce the blocking failure. (from run_51717dc1-e12)
- 2026-12-06 · A failed automated config hand-off can corrupt sibling files, not just its target: the failed footer patch left a trailing comma at line 82 of content/pricing.json too. After any automated patch fails, JSON.parse every J — why: The build check flagged content-word-count + content-section-anchor + content-faq-schema together on /pricing/ — that combination is the tell-tale of an unparseable content file. (from run_f7b55ab9-d28)
- 2026-12-06 · A content/*.json syntax error (a trailing comma) made loadPageContent silently fall back to the route stub, so /pricing/ rendered 29 of 411 frozen words with no section anchors or FAQPage; the loader now throws when a co — why: The build check flagged content-word-count + content-section-anchor + content-faq-schema together on /pricing/ — that combination is the tell-tale of an unparseable content file; JSON.parse the file first. Found and fixed in this repair (trailing comma after t (from run_055862cb-ea4)
- 2026-12-06 · On the native pages the component styles in components/native/recipe-styles.ts win over app/globals.css: fix page/control styling there, not in globals.css (a globals edit for these pages is dead weight). — why: Proven by measurement during the B1 repair: card text and table widths matched recipe-styles.ts values, not globals.css ones; recipe styles are injected later in the cascade on native pages. (from run_7c1f3722-f8b)
- 2026-12-05 · 首页 h1 不能用品牌语声行单独充当：render 前置检查要求 h1 携带主关键词（"free online classroom timer"），品牌语声行下移进 lede；契约里 brand_voice.headline 也要改写为含关键词的句子才能与出图一致。 — why: 本阶段 render_draft 以 h1 缺关键词为由拒稿一次；browser 通道仍不可用（同 2026-12-05 记录），出图前先按此修正可省一轮。 (from run_d7cc08ea-d91-design)
- 2026-12-05 · 本站设计阶段站点浏览器通道未连接（owner_browser_unavailable:not_connected），render_draft 无法出图；首页首屏草稿已存且 self_check_draft 源级自查无阻塞项。设计方向已冻结：深蓝黑 #0e1526 场、琥珀收缩环 #ffc94d 为唯一饱和色、Schibsted Grotesk/Public Sans、签名母题=300° 派收缩环。 — why: 跨 3 回合 10 次 render 全部因浏览器通道失败，非草稿问题；下游构建阶段应直接按已通过 check_design 的契约（passes:true）建页并出图复核，不要重试本阶段的 render 或重学设计方向。 (from run_b260672a-126-design)
