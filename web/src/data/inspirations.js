/**
 * 灵感库：融合自 Awesome-muse-video-prompts-and-skills
 * https://github.com/imagineVid/Awesome-muse-video-prompts-and-skills
 *
 * 提示词保留英文原文（Muse Video 是英文模型，原文效果最稳），标题与说明中文。
 * 每个案例都来自真实产出，不是臆造。
 *
 * 2026-12-06 扩充：新增 35 条，来源另外包括
 * - ZSKY《50 AI Video Ideas (2026)》https://zsky.ai/blog/50-ai-video-ideas-2026
 *   （该文给出的是单句英文提示词，本库按仓库 FORMULA 镜头简报格式扩展为完整提示词，
 *   创意本身来自该文，条目后标注原文编号，如 #1、#12）
 * - X 病毒视频合集 https://github.com/kkone1238899/x-viral-video-showcase
 *   （收录 X 上实战博主分享的玩法与提示词，条目后标注原作者 @账号）
 * - 用户已有作品（打工人 ladder 系列、高铁丁达尔系列、9 宫格表情联系表、
 *   一二布布猫版原片结构），按原作改写为可复用的镜头提示词。
 * 未采用的来源：VideoPrompt.org（videoprompt.org 本次无法打开，DNS/连接失败；
 * 检索到的同名 PromptFlow 站点只有占位符式通用模板，无可直接核实的单条提示词，
 * 故未收录）；Awesome-muse-video-prompts-and-skills 本身只有 9 个已核实案例，
 * 全部已在库中，无新增可用内容。
 */

/* ---------------- 场景卡片（空状态顶部） ---------------- */
export const SCENES = [
  {
    id: 'all',
    title: '全部灵感',
    desc: '按需挑选，直接套用',
    grad: 'from-emerald-500/25 to-teal-700/10',
  },
  {
    id: 'story',
    title: '剧情短片',
    desc: '分镜、运镜、成片一条龙',
    grad: 'from-sky-500/25 to-blue-700/10',
  },
  {
    id: 'commercial',
    title: '产品广告',
    desc: '商业节拍、产品运动',
    grad: 'from-violet-500/25 to-indigo-700/10',
  },
  {
    id: 'motion',
    title: '物理与动画',
    desc: '动作、重力、主体连续性',
    grad: 'from-amber-500/25 to-orange-700/10',
  },
  {
    id: 'pov',
    title: '沉浸视角',
    desc: '第一人称、镜头语言',
    grad: 'from-rose-500/25 to-pink-700/10',
  },
  {
    id: 'hook',
    title: '钩子开场',
    desc: '前 2 秒留住人、反转揭示',
    grad: 'from-red-500/25 to-orange-700/10',
  },
  {
    id: 'reveal',
    title: '变形揭示',
    desc: '从 A 态变到 B 态的视觉承诺',
    grad: 'from-fuchsia-500/25 to-purple-700/10',
  },
  {
    id: 'food',
    title: '美食特写',
    desc: '食物做法、蒸汽、质感',
    grad: 'from-yellow-500/25 to-amber-700/10',
  },
  {
    id: 'healing',
    title: '治愈风景',
    desc: '慢节奏、暖光、自然氛围',
    grad: 'from-lime-500/25 to-green-700/10',
  },
  {
    id: 'darkcomedy',
    title: '黑色幽默',
    desc: '无声漫画、反转、反思收尾',
    grad: 'from-slate-500/25 to-zinc-700/10',
  },
  {
    id: 'character',
    title: '角色一致性',
    desc: '同一张脸换镜头也不漂移',
    grad: 'from-cyan-500/25 to-sky-700/10',
  },
];

/* ---------------- 镜头简报公式 ---------------- */
export const FORMULA = {
  pattern: '[DURATION + ASPECT RATIO]. [SUBJECT] performs [VISIBLE ACTION] in [SETTING]. Camera: [FRAMING + MOVE]. Beats: [TIMED ACTIONS]. Audio: [DIALOGUE + FOLEY + AMBIENCE]. Preserve: [IDENTITY / PRODUCT / LAYOUT]. Avoid: [FAILURE MODES].',
  rules: [
    { k: '从文本或首帧开始', v: '用一句话描述场景，或让一张已有构图的图动起来' },
    { k: '写可见动作', v: '描述站位、惯性、物体交互和每个动作的物理后果' },
    { k: '写节拍，不写梗概', v: '用时间戳或短动作序列，让节奏和揭示有落点' },
    { k: '带上声音', v: '对白、环境音、音乐或拟音是镜头设计的一部分' },
    { k: '锁死数量与身份', v: '明确哪些主体、面孔、物体、空间关系必须稳定' },
    { k: '显式保护连续性', v: '写清楚哪些脸、产品几何、布局、服装、背景不能漂移' },
  ],
};

/* ---------------- 灵感案例 ---------------- */
export const INSPIRATIONS = [
  {
    id: 'elephant',
    scene: 'story',
    title: '大象闯进晚宴',
    tags: ['复杂场景', '喜剧', '尺度'],
    duration: 10,
    size: '16:9',
    source: 'Alexandr Wang · Meta 官方预览',
    prompt:
      'A photorealistic elephant stands improbably inside a small, warmly lit dining room during a formal dinner party. Six adults sit around a table with roast dinner, candles, flowers, and wine glasses. The elephant fills the back of the room without breaking the walls or furniture; its trunk reaches forward as the guests notice it and react with restrained surprise, then laughter. One continuous eye-level shot with subtle handheld drift, natural eyelines, believable contact shadows, consistent elephant scale, warm practical lamps, room tone, quiet cutlery, chair movement, and a soft elephant breath. No cuts, no duplicated guests, no changing table layout.',
  },
  {
    id: 'juggle',
    scene: 'story',
    title: '四个橙子的杂耍翻车',
    tags: ['计数', '失败喜剧', '拟音'],
    duration: 10,
    size: '16:9',
    source: 'Meta AI · 官方预览',
    prompt:
      'A man juggles three oranges, adds a fourth, drops them all, and takes a bow anyway. Warm natural morning light, gentle slow motion. A single continuous approximately 10-second moment with a clear beginning, turn, and payoff. AUDIO: quiet room tone with crisp foley. Photorealistic, natural lighting and physics, believable real-world footage. Not a cartoon, not stylized.',
  },
  {
    id: 'ducklings',
    scene: 'story',
    title: '五只小鸭上台阶',
    tags: ['严格计数', '连续性', '障碍'],
    duration: 10,
    size: '16:9',
    source: 'Meta AI · 官方预览',
    prompt:
      'A mother duck leads a line of exactly FIVE ducklings toward a curb; the fifth and smallest duckling struggles at the step, then hops up to rejoin the others. There are exactly five ducklings in total — the same five throughout the entire video. Never add, remove, duplicate, or change the number of ducklings; keep all five visible and consistent from start to finish. Cozy indoor lamplight, authentic home-video look, slightly imperfect handheld framing with natural shake. One continuous approximately 10-second moment with a clear beginning, obstacle, and payoff. Audio: soft webbed footsteps, tiny chirps, room tone, a small scrape at the curb, then a bright chirp when the last duckling succeeds.',
  },
  {
    id: 'courier',
    scene: 'story',
    title: '快递员冲刺（能力探针）',
    tags: ['动作', '音画同步', '物理'],
    duration: 8,
    size: '16:9',
    source: 'AI at Meta · 官方',
    prompt:
      'Create an 8-second photorealistic video that tests prompt adherence, visual fidelity, temporal consistency, audio-video synchronization, and physically accurate fast motion. A courier sprints through a rain-slick urban plaza, vaults a low barrier, and slides to a stop beside a ringing bicycle bell. Keep the same subject, clothing, architecture, lighting, and wet-ground geometry throughout one continuous shot. Sync footsteps, fabric movement, water splashes, and the bell with visible actions. Use a stabilized handheld camera move with believable inertia, contact, and motion blur. No cuts, duplicated limbs, geometry drift, invented captions, or watermarks.',
  },
  {
    id: 'blushfizz',
    scene: 'commercial',
    title: '气泡柠檬水产品片',
    tags: ['产品', '标签稳定', '液体'],
    duration: 10,
    size: '16:9',
    source: 'Ishan Misra · Meta 官方',
    prompt:
      'Create a bright ten-second tabletop commercial for a fictional sparkling pink lemonade named "BLUSH FIZZ". Open on a cold glass bottle lying diagonally in crushed ice with lemon halves, raspberries, mint leaves, pale rose petals, and condensation beads. Keep the cream label and the exact words "BLUSH FIZZ" and "SPARKLING LEMONADE" readable and unchanged. Cut to a side macro shot as the bottle tilts and pours translucent blush-pink lemonade into a clear highball glass filled with ice, lemon slices, raspberries, and mint. Show a continuous liquid stream, rising bubbles, realistic refraction, wet glass, and small splashes without changing the bottle or garnish count. Finish on a close hero shot of the full sparkling glass with a lemon wheel, raspberry, mint sprig, and the same fictional logo in the lower right. Soft pink and mint studio set, high-key diffused light, shallow depth of field, smooth product-camera motion, crisp pour and fizz sounds, no hands or people, no warped label, no extra text, no duplicate fruit.',
  },
  {
    id: 'panda',
    scene: 'motion',
    title: '小熊猫滚下草坡',
    tags: ['动物', '惯性', '面部连续'],
    duration: 8,
    size: '16:9',
    source: 'Chris · Meta 官方预览',
    prompt:
      'Create an 8-second photorealistic nature video of a baby panda tumbling gently down a soft grassy slope in a bright meadow. Keep the panda\u2019s facial features, fur pattern, body proportions, and eye line consistent through every movement. Start with a medium close-up as it loses balance and rolls naturally, then follow with a low, slightly wider camera move as it settles on the grass and looks toward the lens. Preserve one continuous meadow geography, stable daylight, believable contact with the ground, soft fur motion, and realistic inertia. Use clean natural ambience: light wind, grass rustle, small impacts, and a quiet panda vocalization. No cuts, morphing, duplicated animals, floating limbs, text, subtitles, or watermarks.',
  },
  {
    id: 'bernoulli',
    scene: 'motion',
    title: '伯努利原理（停格动画）',
    tags: ['教育', '停格', '道具一致'],
    duration: 10,
    size: '16:9',
    source: 'Ishan Misra · Meta 官方',
    prompt:
      'Create a 12-second stop-motion educational video explaining the Bernoulli principle on a handcrafted classroom table. Use paper arrows, labeled pressure cards, a narrow paper channel, a lightweight ball, and two suspended paper strips. Begin with a top-down view of slow airflow and wide-spaced arrows marked "LOW SPEED / HIGH PRESSURE." Compress the channel so the arrows move faster and replace the cards with "HIGH SPEED / LOW PRESSURE." Cut to the two paper strips lifting toward each other as air passes between them, then show the lightweight ball hovering in a rising stream. Keep every prop materially consistent and move it in small tactile increments. Warm desk lamp, paper texture, clean English labels, locked overhead and close side angles, gentle tick-and-whoosh Foley, no hands, no extra equations, no warped text.',
  },
  {
    id: 'pond',
    scene: 'pov',
    title: '半冻湖边的夜间漫步',
    tags: ['第一人称', '氛围', '雪夜'],
    duration: 10,
    size: '16:9',
    source: 'Meta AI · 官方预览',
    prompt:
      'First-person point of view strolling along the edge of a small half-frozen pond in a snowy suburban park at night. Snow-dusted reeds and cattails line the bank; fresh snow falls gently. Warm orange lamplight reflects softly on the dark open water. Serene and peaceful, with quiet nature sounds: the faint trickle of unfrozen water, a soft breeze through the reeds, distant snow-muffled stillness, and gentle footsteps in the snow. Natural handheld walking camera, cinematic, meditative.',
  },
  {
    id: 'panda2',
    scene: 'motion',
    title: '熊猫翻滚（官方简短版）',
    tags: ['极简提示词', '物理'],
    duration: 5,
    size: '16:9',
    source: 'Meta Superintelligence Labs',
    prompt: 'A baby panda tumbling head over heels down a small grassy slope.',
  },

  /* ---------------- 2026-12-06 扩充：钩子开场 ---------------- */
  {
    id: 'hook-zoomout-coffee',
    scene: 'hook',
    title: '咖啡杯拉出云端',
    tags: ['钩子', '拉出揭示', '反差'],
    duration: 8,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #12',
    prompt:
      'Vertical 9:16, 8 seconds. Open on an extreme close-up of a single coffee cup steaming on a wooden table, warm morning light, shallow depth of field. At 2 seconds the camera pulls back smoothly and continuously to reveal the cafe sits on a cliff edge above a sea of clouds, the cup still centered in frame. Keep the cup, steam, table and hand position identical through the zoom-out; only the revealed background changes. Gentle ambient cafe sounds giving way to soft wind above the clouds. Photorealistic, cinematic, no cuts, no text, no watermark.',
  },
  {
    id: 'hook-keyhole',
    scene: 'hook',
    title: '钥匙孔里的发条世界',
    tags: ['钩子', '穿过揭示', '奇幻'],
    duration: 8,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #14',
    prompt:
      'Vertical 9:16, 8 seconds. The camera dives into the keyhole of an old wooden door in one continuous move and emerges inside a glowing clockwork world of brass gears, tiny lanterns and turning cogs. Keep the dive smooth with no cut at the transition; the keyhole rim and the clockwork interior share the same warm golden light so the passage reads as one shot. Magical lighting, soft mechanical ticking and a low warm hum. Photorealistic with a touch of wonder, no text, no watermark.',
  },
  {
    id: 'hook-orbit-strawberry',
    scene: 'hook',
    title: '时间冻结的草莓水花',
    tags: ['钩子', '时间冻结', '环绕运镜'],
    duration: 8,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #18',
    prompt:
      '16:9, 8 seconds. A splash of water around a falling strawberry is frozen in mid-air; the camera orbits slowly around the suspended droplets in a clean studio setting. Every droplet stays exactly where it is while the camera moves — nothing drips, nothing falls. Crisp studio lighting, glassy highlights on the water, a faint soft splash sound held under the shot. Photorealistic macro, no cuts, no text, no watermark.',
  },
  {
    id: 'hook-orbit-door',
    scene: 'hook',
    title: '从太空坠落到一扇红门',
    tags: ['钩子', '连续下坠', '揭示'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #20',
    prompt:
      'Vertical 9:16, 10 seconds. One continuous dive: the camera falls from Earth orbit through clouds, over a city, down a street, and stops at a single red front door. No cuts at any altitude change; keep the descent speed smooth and the final door centered and sharp. Wind rush fading into quiet street ambience as the camera settles. Photorealistic, cinematic, no text, no watermark.',
  },
  {
    id: 'hook-ladybug',
    scene: 'hook',
    title: '瓢虫背上的世界',
    tags: ['钩子', '微观视角', '第一人称'],
    duration: 8,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #11',
    prompt:
      'Vertical 9:16, 8 seconds. Ground-level view of a ladybug walking across a garden leaf, dew drops looming like giant glass spheres around it. The camera follows close behind at insect height with shallow depth of field, gentle bobbing motion as if carried by the same tiny scale. Soft morning light, faint leaf rustle and distant birdsong. Photorealistic macro, no cuts, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 扩充：变形揭示 ---------------- */
  {
    id: 'reveal-decades',
    scene: 'reveal',
    title: '同一条街的一百年',
    tags: ['变形', '时间流逝', '历史'],
    duration: 10,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #1',
    prompt:
      '16:9, 10 seconds. The same city street corner morphs through the 1920s, 1960s, 1990s and today in one continuous shot: cars, clothing, shop signs and street lamps change with each era while the camera pushes in slowly and the corner geometry stays fixed. Keep the viewpoint locked so the transformation, not the camera, carries the change. Street ambience shifting subtly per era, warm period light giving way to modern neon. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'reveal-seasons-oak',
    scene: 'reveal',
    title: '一棵橡树的四季',
    tags: ['变形', '四季', '治愈'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #2',
    prompt:
      'Vertical 9:16, 10 seconds. A single oak tree on a hill cycles from spring blossoms to summer green, autumn gold and winter snow in one locked-off shot; the hill, horizon and framing never move, only the tree and the light change. Smooth seasonal transitions, soft wind and birdsong in spring, quiet snow hush at the end. Photorealistic, cinematic, no cuts, no text, no watermark.',
  },
  {
    id: 'reveal-day-night',
    scene: 'reveal',
    title: '小镇从白天到星夜',
    tags: ['变形', '延时', '灯光'],
    duration: 10,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #3',
    prompt:
      '16:9, 10 seconds. A coastal town seen from a hilltop transitions from bright day to starlit night in a smooth timelapse feel: the sun sets, windows and street lights switch on one by one, stars appear overhead. Static wide shot, identical framing throughout; only light and sky change. Daytime breeze fading into night crickets and a distant harbor bell. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'reveal-aging',
    scene: 'reveal',
    title: '一张脸的五十年',
    tags: ['变形', '人物', '时间'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #4',
    prompt:
      'Vertical 9:16, 10 seconds. Portrait of one kind adult woman gently aging from her twenties to her seventies in one continuous shot: same face, same soft studio light, same calm expression, only age, hair and skin change seamlessly. Keep the framing, eye line and lighting identical so the morph reads as time passing, not a face swap. Quiet room tone, no music, no cuts, no text, no watermark.',
  },
  {
    id: 'reveal-ruins-skyscraper',
    scene: 'reveal',
    title: '废墟长成摩天楼',
    tags: ['变形', '建筑', '历史'],
    duration: 10,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #5',
    prompt:
      '16:9, 10 seconds. An ancient stone ruin rebuilds itself into a classical temple, then into a modern glass skyscraper, in one slow orbiting camera move at golden hour. Keep the plot of land and the camera orbit fixed; only the building grows and changes. Warm golden light throughout, faint construction ambience giving way to city hum. Photorealistic, no cuts, no duplicated buildings, no text, no watermark.',
  },
  {
    id: 'reveal-sketch-lighthouse',
    scene: 'reveal',
    title: '铅笔稿变成真的灯塔',
    tags: ['变形', '手绘转实拍', '海边'],
    duration: 8,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #8',
    prompt:
      '16:9, 8 seconds. A pencil sketch of a lighthouse on paper comes to life as a fully colored, detailed scene: the drawn waves start moving, the sketched sky fills with real clouds, and the camera slowly pushes in as the paper texture dissolves into a real coastline. Keep the lighthouse shape and position identical from sketch to reality. Soft pencil-scratch sound giving way to real waves and gulls. Photorealistic finish, no cuts, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 扩充：美食特写 ---------------- */
  {
    id: 'food-pasta',
    scene: 'food',
    title: '面团变成蝴蝶结意面',
    tags: ['美食', '做法', '俯拍'],
    duration: 8,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #36',
    prompt:
      'Vertical 9:16, 8 seconds. Overhead shot of pasta dough being folded, rolled and cut into ribbons on a wooden board, flour dust floating in warm kitchen light. Hands move with practiced rhythm; the dough, flour and board stay in the same place while the ribbons pile up neatly. Soft dough sounds, faint kitchen ambience, warm and appetizing. Photorealistic food cinematography, no cuts, no text, no watermark.',
  },
  {
    id: 'food-espresso',
    scene: 'food',
    title: '一颗咖啡豆的旅程',
    tags: ['美食', '过程', '信息可视化'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #31',
    prompt:
      'Vertical 9:16, 10 seconds. Animated cutaway of a single coffee bean becoming an espresso shot: roast, grind, tamp, then a slow golden extraction into a small cup, each step flowing into the next with clean smooth transitions. Keep the bean, the cup and the warm cafe palette consistent across every step. Soft grind and pour sounds, gentle cafe ambience. Clean infographic style with photorealistic food close-ups, no text overlays, no watermark.',
  },
  {
    id: 'food-bakery-dawn',
    scene: 'food',
    title: '面包房开门的第一炉',
    tags: ['美食', '清晨', '氛围'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #48',
    prompt:
      'Vertical 9:16, 10 seconds. A small bakery storefront at dawn: warm lights switch on, flour-dusted hands place fresh bread in the window, steam curls from the loaves. One slow push-in, cozy and calm, the storefront and window display staying exactly as framed. Soft morning street sounds, faint oven warmth in the image. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'food-mug',
    scene: 'food',
    title: '手工陶杯旋转展示',
    tags: ['产品', '美食器物', '转盘'],
    duration: 8,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #42',
    prompt:
      'Vertical 9:16, 8 seconds. A handmade ceramic mug rotates slowly on a turntable, steam rising, soft studio light, clean beige background. Keep the mug shape, glaze and handle identical through the full rotation; the steam drifts naturally and the light stays soft and even. Quiet studio ambience with a faint ceramic tick. Commercial look, photorealistic, no hands, no text, no watermark.',
  },
  {
    id: 'food-dumpling-steam',
    scene: 'food',
    title: '蒸笼开盖的瞬间',
    tags: ['美食', '蒸汽', '特写'],
    duration: 8,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #36 做法改编',
    prompt:
      'Vertical 9:16, 8 seconds. Locked overhead camera, close-up of a bamboo steamer: the lid lifts slowly, a cloud of steam billows up and clears to reveal glossy dumplings inside, chopsticks reaching in to lift one. Keep the steamer, the dumpling count and the wooden table fixed; only the steam moves and clears. Soft steam hiss and faint kitchen sounds, warm appetizing light. Photorealistic food cinematography, no cuts, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 扩充：治愈风景 ---------------- */
  {
    id: 'heal-rain-window',
    scene: 'healing',
    title: '雨夜窗边的阅读角',
    tags: ['治愈', '雨天', '氛围循环'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #22',
    prompt:
      'Vertical 9:16, 10 seconds. Rain on a window beside a warm reading nook, a candle flickering, steam rising from a cup of tea. Slow gentle camera drift, cozy amber light against cool blue rain. Keep the window, candle and tea in the same place; only rain, flame and steam move. Soft rain on glass, faint page-turn sound, warm and calm. Photorealistic, seamless loop feel, no cuts, no text, no watermark.',
  },
  {
    id: 'heal-cottage-morning',
    scene: 'healing',
    title: '农舍清晨的面包香',
    tags: ['治愈', '乡村', '晨光'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #23',
    prompt:
      'Vertical 9:16, 10 seconds. Sunlight through a farmhouse kitchen window, fresh bread on a wooden table, curtains moving gently in the breeze. Warm pastel tones, slow drifting camera, everything soft and unhurried. Keep the table, bread and window fixed; only light and curtains move. Faint birdsong and a soft breeze. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'heal-golden-wheat',
    scene: 'healing',
    title: '麦田里的黄金时刻',
    tags: ['治愈', '田野', '黄金时刻'],
    duration: 10,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #28',
    prompt:
      '16:9, 10 seconds. A wheat field at golden hour, wind moving through the grain in slow waves, sun flare low at the horizon. Slow sideways camera slide, warm cinematic grade, the field and horizon staying continuous. Soft wind and faint grain rustle, no music needed. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'heal-snow-cabin',
    scene: 'healing',
    title: '雪夜小木屋的暖光',
    tags: ['治愈', '雪夜', '节日氛围'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #49',
    prompt:
      'Vertical 9:16, 10 seconds. A snowy cabin at night with warm windows glowing, smoke curling from the chimney, snow falling gently. Slow push-in, festive calm, the cabin and tree line staying fixed while snow drifts. Soft snowfall hush and a faint chimney crackle. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'heal-seaside-village',
    scene: 'healing',
    title: '海边白房子明信片',
    tags: ['治愈', '旅行', '海边'],
    duration: 10,
    size: '9:16',
    source: 'ZSKY · 50 AI Video Ideas (2026) #47',
    prompt:
      'Vertical 9:16, 10 seconds. A whitewashed hillside village above a blue sea, boats drifting slowly in the harbor below. Slow pan across the village, bright summer light, white walls and blue water in calm contrast. Keep the village layout fixed; only boats and light shimmer move. Gentle waves and distant gulls. Photorealistic, no cuts, no text, no watermark.',
  },
  {
    id: 'heal-tunnel-light',
    scene: 'healing',
    title: '穿过隧道撞上满山的光',
    tags: ['治愈', '丁达尔', '高铁', '明暗对比'],
    duration: 10,
    size: '9:16',
    source: '用户已有作品 · 高铁丁达尔系列（v2：前 1 秒全黑）',
    prompt:
      'Vertical 9:16, 10 seconds. Interior train point of view, camera locked to the seat the whole time: the viewer sits in a seat facing forward, only the back of the front seat visible. Beats: 0-1s the screen is fully black, no light at all; 1-3s the train runs through a dark tunnel, rock walls and a warm orange lamp sliding past; 3-4s the tunnel exit blows out to overexposed white; 4-10s a bright valley opens up with Tyndall light beams falling through the trees. Keep the seat, window frame and travel direction identical throughout; the light change is the story. Quiet train hum, then bright open-air ambience. Photorealistic, no cuts, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 扩充：黑色幽默 ---------------- */
  {
    id: 'dark-ladder',
    scene: 'darkcomedy',
    title: '爬梯子的打工人',
    tags: ['黑色幽默', '无声漫画', '反思收尾'],
    duration: 10,
    size: '9:16',
    source: '用户已有作品 · 打工人 ladder 系列（v3：别拿身体换金钱，老了一场空）',
    prompt:
      'Vertical 9:16, 10 seconds. Flat 2D silent cartoon, no dialogue, no text on screen. A chibi office worker in a white shirt and black tie, dark circles under his eyes, briefcase in hand, climbs a tall ladder step by step. Beats: he climbs with growing confidence as the background glows warm gold; halfway up the light turns cold blue-grey and his steps slow; at the top the ladder ends at a hospital bed, and the ladder collapses behind him. Keep the worker design, shirt, tie and briefcase identical in every shot; the background color is the emotion — warm gold for glory, cold blue-grey for fatigue, cold hospital white at the end. Sad gentle piano underneath, no speech, no sound effects beyond soft footsteps. No rain, just darker light.',
  },
  {
    id: 'dark-boss-reject',
    scene: 'darkcomedy',
    title: '老板不批：反转喜剧',
    tags: ['黑色幽默', '反转', '职场'],
    duration: 10,
    size: '9:16',
    source: 'X 病毒视频合集 · Seedance 2.0 反转式喜剧《老板不批》(@Soranlan)',
    prompt:
      'Vertical 9:16, 10 seconds. A short reverse-comedy office scene in one continuous shot: an employee pitches an idea with total confidence while the boss nods along, then the boss rejects it with one deadpan line and the whole room deflates — the employee keeps smiling anyway. Beats: confident pitch, approving nods, flat rejection, frozen smiles. Keep the same two people, same office, same desk layout throughout; the comedy comes from the timing of the reversal, not from a cut. Dry office ambience, a single chair creak on the rejection beat, no music, no text, no watermark.',
  },
  {
    id: 'dark-fridge-theatre',
    scene: 'darkcomedy',
    title: '冰箱小剧场：火柴人',
    tags: ['黑色幽默', '火柴人', '零成本动画'],
    duration: 10,
    size: '9:16',
    source: 'X 病毒视频合集 · 0 元火柴人动画「冰箱小剧场」(@AI_DVD6)',
    prompt:
      'Vertical 9:16, 10 seconds. Zero-budget stick-figure animation set inside a fridge: a tiny stick figure wakes up among the shelves, climbs over a milk carton, and gets chased by a rolling egg. Simple black lines on white, hand-drawn wobble kept consistent, one continuous shot with no camera cuts. Beats: waking up, the climb, the egg chase, a freeze-frame ending. Silence except for soft cartoon boings and a fridge hum. Flat 2D, no shading, no text, no watermark.',
  },
  {
    id: 'dark-cat-30kittens',
    scene: 'darkcomedy',
    title: '他忘了自己有多少孩子',
    tags: ['黑色幽默', '反转揭示', '30 只'],
    duration: 10,
    size: '9:16',
    source: 'Instagram @indra_indra.ai 原片结构复刻（143,956,400 播放）',
    prompt:
      'Vertical 9:16, 10 seconds. A white Scottish Fold-type cat with brown patches and short red pigtails holds a positive pregnancy test, distressed; an orange Scottish Fold enters, shocked, then hugs her; the two walk together to a bedroom door; the door opens to reveal a bedroom overflowing with dozens of kittens — exactly thirty. Keep both cats identical in every shot: same fur pattern, same pigtails, same expressions; the kitten count in the reveal must read as a crowd, not three or four. Warm home light, soft and cozy, quiet room tone with a tiny gasp on the reveal. Photorealistic 3D, no cuts within a beat, no text, no watermark.',
  },
  {
    id: 'dark-cat-coder',
    scene: 'darkcomedy',
    title: '小猫程序员的加班夜',
    tags: ['黑色幽默', '萌宠', '打工人共鸣'],
    duration: 10,
    size: '9:16',
    source: 'X 病毒视频合集 · AI 萌宠矩阵玩法（@munaguovuo：小猫程序员加班）',
    prompt:
      'Vertical 9:16, 10 seconds. One static medium shot of a cute 3D kitten programmer in a tiny office at 2 a.m., typing at a glowing keyboard, coffee cups piling up beside the monitor, dark circles under its eyes. The camera never moves; only the kitten, the screen and the steam move. Beats: typing furiously, the screen shows an error, the kitten sighs and keeps typing anyway. Keep the kitten, the desk, the monitor and the coffee cup count identical throughout; the joke is the contrast between the cute character and the bleak overtime mood. Quiet keyboard clicks, a soft sigh, late-night office hum. No dialogue, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 扩充：角色一致性 ---------------- */
  {
    id: 'char-three-shots',
    scene: 'character',
    title: '同一个人换三个镜头',
    tags: ['角色一致性', '多镜头', '锁脸'],
    duration: 10,
    size: '9:16',
    source: 'X 病毒视频合集 · 三家拼一条 15 秒小短剧：同一个人换 3 个镜头（@AzrianoY1）',
    prompt:
      'Vertical 9:16, 10 seconds, three shots of the same woman in one continuous scene: a wide shot of her entering a cafe, a medium shot of her ordering at the counter, a close-up of her smiling as she picks up the cup. The test is recognition: keep her face, hairstyle, outfit and the cafe layout identical across all three shots — same woman, same clothes, same place, only the framing changes. Warm cafe light, soft chatter and cup sounds. Photorealistic, no morphing between shots, no text, no watermark.',
  },
  {
    id: 'char-flying-sword',
    scene: 'character',
    title: '御剑飞行的人物一致性',
    tags: ['角色一致性', '动作', '仙侠'],
    duration: 10,
    size: '9:16',
    source: 'X 病毒视频合集 · 御剑飞行人物一致性：姿势图 + 脸部虚化 + 角色卡（@TanLuAI）',
    prompt:
      'Vertical 9:16, 10 seconds. A young swordsman flies on a sword above a sea of clouds at dawn, robes flowing, hair tied back. Keep his face, robe, sword and the cloud sea identical through the whole flight; use a fixed pose reference for the body and let only the clouds and light move. Beats: take-off, steady flight, a slow turn toward camera. Wind rush and a soft sword hum, no dialogue. Photorealistic wuxia style, no face drift, no costume change, no text, no watermark.',
  },
  {
    id: 'char-face-9grid',
    scene: 'character',
    title: '九宫格表情联系表',
    tags: ['角色一致性', '表情', '九宫格'],
    duration: 10,
    size: '9:16',
    source: '用户已有作品 · 9 宫格表情联系表（同一人、同一发型、9 种表情）',
    prompt:
      'Vertical 9:16, 10 seconds. A contact-sheet style video of the same young woman in nine panels: same outfit, same hairstyle, same light grey studio background in every panel, but nine different facial expressions — winking, tongue out, surprised, laughing, serious, pouting, side glance, smiling, and a soft gaze — with varied camera angles per panel (high angle, low angle, straight on). The camera drifts slowly across the grid so each expression gets its moment. Keep her identity locked: same eyes, same mole, same hair in all nine panels. Quiet studio ambience, no music, no text, no watermark.',
  },
  {
    id: 'char-whatif-life',
    scene: 'character',
    title: '游戏角色的一生',
    tags: ['角色一致性', 'What If', '不露脸叙事'],
    duration: 10,
    size: '16:9',
    source: 'X 病毒视频合集 · 不露脸动画讲游戏角色的一生：热门 IP + What If 脑洞（@daodao166888）',
    prompt:
      '16:9, 10 seconds. A faceless animated retelling of a game character’s whole life in one continuous second-person tracking shot: a young adventurer picks up a wooden sword, grows into a knight, then an old mentor handing the same sword to a child. The camera tracks forward without a single cut through all three life stages. Keep the sword, the character silhouette and the color palette identical across the three life stages; the story is told by the object, not by a face. Warm adventure light, soft footsteps and a single sword chime. Stylized animation, no dialogue, no text, no watermark.',
  },
  {
    id: 'char-drama-hook',
    scene: 'character',
    title: '短剧最后一镜留钩子',
    tags: ['角色一致性', '短剧', '悬念收尾'],
    duration: 8,
    size: '9:16',
    source: 'X 病毒视频合集 · AI 短剧一集最后一镜留钩子（@FootballAnt247）',
    prompt:
      'Vertical 9:16, 8 seconds. The last shot of a short-drama episode: the heroine stops mid-sentence, the screen darkens suddenly, and her expression freezes on an unfinished question. Keep her face, costume and the room identical to the earlier shots of the same episode; the hook is the cut-off line and the sudden darkness, not a new location. One line of dialogue left unfinished, then silence and a low drone. Photorealistic, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 扩充：剧情短片 / 沉浸视角 ---------------- */
  {
    id: 'story-robot-flower',
    scene: 'story',
    title: '废品站里的机器人与花',
    tags: ['微故事', '温情', '一镜'],
    duration: 10,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #41',
    prompt:
      '16:9, 10 seconds. A lonely robot in a junkyard finds a small flower growing between scrap metal and gently shields it from the rain with its own body. One continuous shot, soft cinematic light, the robot, the flower and the junkyard layout staying fixed while rain falls around them. Beats: discovery, a pause, the shielding gesture. Soft rain, faint metal creaks, quiet and tender. Photorealistic, no cuts, no dialogue, no text, no watermark.',
  },
  {
    id: 'story-paper-boat',
    scene: 'story',
    title: '雨中纸船',
    tags: ['治愈', '微距', '雨夜'],
    duration: 5,
    size: '16:9',
    source: 'X 病毒视频合集 · Google Colab 保姆级教程：雨中纸船（@0xlangeai，英文提示词原文）',
    prompt:
      'A tiny bright red origami paper boat drifts across a rain puddle at dusk. One low tracking shot follows the boat and the concentric ripples around it. Wet pavement reflects warm streetlights. Gentle, realistic motion. Soft synchronized rain and water sounds. No speech or music.',
  },
  {
    id: 'pov-bird-city',
    scene: 'pov',
    title: '像鸟一样飞过清晨的城市',
    tags: ['第一人称', '航拍', '清晨'],
    duration: 10,
    size: '16:9',
    source: 'ZSKY · 50 AI Video Ideas (2026) #13',
    prompt:
      '16:9, 10 seconds. Smooth drone-style flight over a sunrise city, rooftops and gardens below, birds flying alongside the camera. Keep the flight path steady and the city geography continuous; the camera never cuts, it simply glides. Warm morning haze, faint city wake-up sounds and soft wind. Photorealistic, cinematic, no text, no watermark.',
  },

  /* ---------------- 2026-12-06 追加：用户点名的 3 条热门灵感 ---------------- */
  {
    id: 'heal-train-tunnel',
    scene: 'healing',
    title: '火车过山洞',
    tags: ['治愈', '火车', '山洞', '风景'],
    duration: 10,
    size: '16:9',
    source: '治愈风景热门题材 · 用户点名要加（与已有 heal-tunnel-light 的车内 POV 丁达尔版不同，本条是车外全景）',
    prompt:
      '16:9, 10 seconds. A train crosses a green mountain valley and dives into a tunnel, then emerges on the other side. Exterior wide shot the whole time: the train enters from the left on a curved viaduct, disappears into the dark tunnel mouth, and reappears a moment later with sunlight on its carriages. One slow tracking shot following the train, mountains and forest staying continuous. Keep the train shape, carriage count and track layout identical throughout; the tunnel mouth is the only hard cut in the landscape. Low train rumble, wind through the valley, birdsong after the exit. Photorealistic, cinematic, no cuts, no text, no watermark.',
  },
  {
    id: 'heal-grassland-horses',
    scene: 'healing',
    title: '草原放马',
    tags: ['治愈', '草原', '马群', '辽阔'],
    duration: 10,
    size: '16:9',
    source: '治愈风景热门题材 · 用户点名要加',
    prompt:
      '16:9, 10 seconds. A herdsman on horseback drives a herd of horses across an endless green grassland at golden hour, manes and tails streaming in the wind. Wide shot with a slow sideways camera slide, the herd moving left to right in a loose flowing line, distant hills and a huge sky behind them. Keep the herd size, horse positions and horizon continuous; hooves kick up only light dust, no sudden direction changes. Wind, soft hoofbeats and faint grass rustle, no music needed. Photorealistic, warm cinematic grade, no cuts, no text, no watermark.',
  },
  {
    id: 'dark-pelican-bicycle',
    scene: 'darkcomedy',
    title: '鹈鹕骑自行车',
    tags: ['黑色幽默', '荒诞', '动物', '反差'],
    duration: 10,
    size: '9:16',
    source: '网上走红的 AI 视频梗 · 鹈鹕骑自行车（用户点名要加）',
    prompt:
      'Vertical 9:16, 10 seconds. A large white pelican rides a small red bicycle down a quiet country road, pedalling with its webbed feet, wings held out for balance, beak held high like it owns the road. One continuous low tracking shot from the side, the pelican staying deadpan the whole time, never looking at the camera. Keep the pelican, the bicycle and the road identical throughout; the wheels spin steadily and the pedalling matches the forward motion. Gentle bicycle chain clicks, wind and distant birdsong, no music, no speech. Photorealistic, deadpan absurd comedy, no cuts, no text, no watermark.',
  },
];

/** 按场景筛选 */
export function inspirationsByScene(sceneId) {
  if (!sceneId || sceneId === 'all') return INSPIRATIONS;
  return INSPIRATIONS.filter((i) => i.scene === sceneId);
}
