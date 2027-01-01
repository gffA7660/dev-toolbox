/* ============================================================
   Dev Toolbox · 工具注册表（元数据）
   分类（6 类）：calc 数值概率 / text 文本配置 / art 美术音频 /
                map 关卡地图 / dev 程序调试 / proj 项目协作
   用途：use 字段（展示在卡片与筛选里，代替旧的常用度二分标签）
   角色：dev 程序 / art 美术 / design 策划（只用于岗位说明与筛选，不再给卡片着色）
   ============================================================ */
window.GK = window.GK || {};

GK.CATS = {
  calc:  { name: '数值概率', short: '数值概率', color: 'var(--cat-calc)' },
  text:  { name: '文本配置', short: '文本配置', color: 'var(--cat-text)' },
  art:   { name: '美术音频', short: '美术音频', color: 'var(--cat-art)' },
  map:   { name: '关卡地图', short: '关卡地图', color: 'var(--cat-map)' },
  dev:   { name: '程序调试', short: '程序调试', color: 'var(--cat-dev)' },
  proj:  { name: '项目协作', short: '项目协作', color: 'var(--cat-proj)' }
};
GK.USES = ['换算速查', '数值平衡', '概率模拟', '系统玩法', '文本处理', '内容生成', '配置校验', '美术出图', '界面适配', '音频处理', '关卡地图', '程序调试', '联机网络', 'AI 行为', '项目管理', '发布检查'];

GK.TOOLS = [
  /* ---------------- 数值计算 & 随机系统 ---------------- */
  {
    id: 'tile-unit', name: '像素-Tile-世界单位换算器', short: '像素 Tile 换算',
    cat: 'calc', role: 'dev', roles: '程序、美术', tag: 'common', icon: 'grid',
    desc: '贴图、地图、UI 坐标换算，自定义 tile 尺寸，像素 / Tile / 世界单位三向互转。',
    input: 'tile 尺寸、像素或世界坐标', output: 'Tile 坐标 · 世界坐标 · 余数',
    kw: '像素 tile 世界单位 坐标 换算 贴图',
    tips: ['先设定 tile 尺寸与每格世界单位，再输入任意一侧坐标。', '坐标以地图左上角为原点、Y 轴向下；负坐标同样可以换算。', '格内偏移始终在 0 ~ tile 尺寸之间，方便做网格吸附。']
  },
  {
    id: 'fps-time', name: '帧率 ↔ 时间（毫秒/秒）换算', short: '帧率时间换算',
    cat: 'calc', role: 'dev', roles: '程序、动画策划', tag: 'common', icon: 'clock',
    desc: '动画、技能冷却、判定帧的时间计算：帧数 ↔ 毫秒 ↔ 秒，附常用帧率速查表。',
    input: '帧率 + 帧数 / 时间', output: '换算结果 · 速查表',
    kw: 'fps 帧 帧率 毫秒 秒 时间 冷却 判定',
    tips: ['支持 24 / 30 / 60 / 120 等常用帧率，也可直接输入任意值。', '“时长 → 帧数”默认向上取整，避免少一帧。', '冷却时间换算成帧数时，可直接看速查表。']
  },
  {
    id: 'aspect-scale', name: '等比例缩放计算器', short: '等比例缩放',
    cat: 'calc', role: 'art', roles: '美术、UI', tag: 'common', icon: 'scale',
    desc: '贴图、UI 缩放时锁定宽高比，输入一边自动算出另一边，防止拉伸变形。',
    input: '原宽高 + 新宽 / 新高 / 缩放率', output: '新尺寸 · 比例 · 批量档位',
    kw: '等比例 缩放 宽高 比例 拉伸 UI 贴图',
    tips: ['原尺寸与新尺寸任意填三个值，第四个自动计算。', '点击 0.5× / 2× 等档位可一键套用。', '结果按像素取整，同时给出未取整的精确值。']
  },
  {
    id: 'random-gen', name: '普通随机数生成器', short: '随机数生成',
    cat: 'calc', role: 'design', roles: '策划、程序', tag: 'common', icon: 'dice',
    desc: '批量生成区间随机整数或浮点数，可去重、排序，并统计最小值、最大值与平均值。',
    input: '范围、数量、类型', output: '随机数列表 · 统计',
    kw: '随机 随机数 批量 区间 整数 浮点',
    tips: ['使用浏览器的加密级随机源，比 Math.random 更均匀。', '勾选“不重复”时数量不能超过区间容量。', '结果可一键复制，或导出为 TXT / CSV。']
  },
  {
    id: 'loot-sim', name: '权重随机掉落模拟器', short: '掉落模拟',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'gift',
    desc: '物品权重、分组、保底，分组名可随意改 / 新建，模拟次数自己填，输出每项实际掉率与偏差报表。',
    input: '物品权重表 · 模拟次数 · 保底', output: '掉率报表 · 分布柱状图',
    kw: '掉落 权重 概率 保底 抽奖 模拟 数值',
    tips: ['每个分组独立抽取：每次模拟各分组各抽 1 次，组内按权重选 1 件。', '分组名可在表格上方直接改、新建或删除，行内下拉也能给单个物品新建分组。', '模拟次数支持 100 ~ 200 万自定义输入，实际掉率越接近理论值越稳。']
  },
  {
    id: 'growth-curve', name: '经验/成长曲线可视化编辑器', short: '成长曲线',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'chart',
    desc: '拖动控制点编辑等级曲线，实时生成每级经验表，支持导出 CSV / JSON。',
    input: '控制点（等级、经验）', output: '曲线图 · 等级数值表 · CSV / JSON',
    kw: '经验 成长 曲线 等级 数值 控制点',
    tips: ['在曲线上拖动圆点调整关键等级，双击空白处新增控制点。', '总等级可填 2 ~ 999，最多 200 个控制点；选中后点“删除”，至少保留 2 个。', '可切换到“累计经验”查看整体成长速度。']
  },
  {
    id: 'battle-sim', name: '战斗公式 & 伤害模拟器', short: '战斗伤害模拟',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'sword',
    desc: '自定义伤害公式，批量模拟暴击与浮动伤害，输出期望、分位数与分布直方图。',
    input: '属性变量 + 伤害公式', output: '期望伤害 · 分位数 · 直方图',
    kw: '战斗 伤害 公式 暴击 模拟 数值 期望',
    tips: ['公式可使用 + - * / % ^、括号和 min / max / floor / ceil / round / clamp 等函数。', '内置变量：atk、def、critMult、dmgBonus、dmgReduce、const；还能在“自定义变量”里加任意变量（如 lvl、weaponK）。', '模拟次数 100 ~ 100 万、直方图分箱 8 ~ 120 都能自己填。']
  },
  {
    id: 'distribution-view', name: '概率分布查看器（连续 / 离散 / 自定义权重）', short: '概率分布',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'curve',
    desc: '查看属性浮动、伤害浮动与抽卡次数等分布：连续（均匀、正态、三角、指数）、离散（整数均匀、二项、几何、泊松）与自定义权重，支持概率密度曲线 / 概率柱、抽样直方图、分位数、CDF 查询与固定随机种子。',
    input: '分布类型与参数、样本数、分箱数、随机种子', output: '密度曲线 / 概率柱 · 直方图 · 分位数与统计量',
    kw: '概率 分布 均匀 正态 三角 指数 离散 二项 几何 泊松 自定义权重 抽样 浮动 分位数',
    tips: ['连续分布：均匀、正态、三角、指数；离散分布：整数均匀（骰子）、二项、几何、泊松；也可以粘贴「值,权重」使用自定义权重表。', '样本数（100 ~ 20 万）、分箱数和随机种子都能自己填，固定种子可复现同一批抽样。', '分位数 P5 ~ P95 与 CDF 查询可用于设定伤害浮动上下限和计算达标概率。']
  },
  {
    id: 'tilemap-grid', name: 'Tile 地图格子计算器', short: 'Tile 地图格子',
    cat: 'calc', role: 'design', roles: '地图策划、程序', tag: 'rare', icon: 'map',
    desc: '输入地图像素尺寸与 tile 尺寸，算出行列数、总格子、边界余数与每格像素边界。',
    input: '地图宽高（px）、tile 宽高（px）', output: '行列 · 总格子 · 边界表 · 预览',
    kw: 'tile 地图 格子 行列 像素 边界 尺寸',
    tips: ['行列数按向上取整计算，超出部分会提示剩余像素。', '“每格边界”可一键复制为数组，方便写地图导出脚本。', '预览图按比例缩放，仅用于确认格子密度。']
  },
  {
    id: 'grid-range', name: '2D 网格距离 & 范围可视化工具', short: '网格距离范围',
    cat: 'calc', role: 'dev', roles: '程序、策划', tag: 'rare', icon: 'compass',
    desc: '2D 网格距离与技能范围可视化：圆 / 菱形 / 方形 / 扇形 / 直线，支持障碍物遮挡、视线判定、自定义遮罩与 PNG / JSON 导出。',
    input: '网格尺寸、中心点、半径、度量方式', output: '范围高亮图 · 距离对比 · 坐标列表',
    kw: '网格 距离 曼哈顿 欧氏 切比雪夫 范围 技能 2D 视野 扇形 障碍',
    tips: ['点击或拖动网格可移动技能中心，悬停任意格子查看三种距离；方向与张角可按度数自定义。', '可设置角色占位与障碍物，勾选视线（LOS）后显示被遮挡的格子；也能粘贴自定义遮罩。', '右侧坐标列表可复制，范围图可导出 PNG 或 JSON。']
  },

  /* ---------------- 文本 & 配置处理 ---------------- */
  {
    id: 'json-tool', name: 'JSON 格式化、校验、压缩、转义', short: 'JSON 工具',
    cat: 'text', role: 'dev', roles: '程序、策划', tag: 'common', icon: 'braces',
    desc: '游戏配置文件调试：格式化、校验、压缩、键名排序、转义，附树形查看、路径查询、表格与 Diff 对比。',
    input: 'JSON 文本', output: '格式化 / 压缩结果 · 树形视图 · 错误定位',
    kw: 'json 格式化 校验 压缩 转义 配置 树形 diff 路径',
    tips: ['校验失败会给出出错行、列与附近内容，支持大整数不丢精度的安全解析。', '树形视图可折叠节点、复制路径，表格视图把对象数组转成表格查看。', 'Diff 面板可比较两段 JSON 的差异；所有处理都在浏览器本地完成。']
  },
  {
    id: 'base64', name: 'Base64 编解码', short: 'Base64',
    cat: 'text', role: 'dev', roles: '程序', tag: 'common', icon: 'lock',
    desc: '文本 Base64 编码与解码，支持 URL 安全模式、字符集、Hex 查看、图片预览与文件转 Data URL。',
    input: '文本 / 文件', output: 'Base64 文本 · 解码文本 · 大小',
    kw: 'base64 编码 解码 dataurl 文件 字符串 hex',
    tips: ['文本可选 UTF-8 / GBK / UTF-16 等字符集，中文不会乱码。', 'URL 安全模式会把 + / 换成 - _，并去掉末尾 =；可切换显示 Hex。', '上传文件仅在本地读取，大文件分块转换，不会发送到任何地方。']
  },
  {
    id: 'timestamp', name: '时间戳双向转换', short: '时间戳转换',
    cat: 'text', role: 'dev', roles: '程序', tag: 'common', icon: 'calendar',
    desc: 'Unix 时间戳（秒 / 毫秒）与日期互转，支持时区切换、日期差、加减偏移与批量转换导出。',
    input: '时间戳或日期时间', output: '多格式时间 · 批量转换表',
    kw: '时间戳 unix 时间 日期 转换 存档 日志 时区',
    tips: ['秒级与毫秒级时间戳会自动识别，可切换本地时间 / UTC 或指定时区。', '批量区每行一个时间戳，可导出 CSV / JSON。', '支持日期差计算与按天 / 小时 / 分钟加减。']
  },
  {
    id: 'text-clean', name: '文本清理（去空行、去重复、批量替换）', short: '文本清理',
    cat: 'text', role: 'design', roles: '策划、程序', tag: 'common', icon: 'broom',
    desc: '整理文案与配置表：去空行、去首尾空格、去重复行、排序、大小写、按列处理与可保存的替换规则组。',
    input: '多行文本 + 清理规则', output: '清理后的文本 · 变化统计',
    kw: '文本 清理 去空行 去重 替换 整理 文案 规则组',
    tips: ['勾选规则后点“执行清理”，可以连续多次叠加使用，也可把常用规则保存为规则组。', '支持保留词 / 排除词过滤与正则批量替换，替换内容可用 $1 引用分组。', '按列处理可只清理指定列，避免破坏配置表字段。']
  },
  {
    id: 'csv-json', name: '表格与代码互转（CSV / JSON / Lua / TS / XLSX）', short: '表格代码互转',
    cat: 'text', role: 'design', roles: '策划、程序', tag: 'rare', icon: 'table',
    desc: '策划表格与代码双向互转：CSV / JSON / Lua / TypeScript 互转，支持读取 XLSX（含日期与合并单元格）、分隔符自定义与类型推断。',
    input: 'CSV / JSON / XLSX（粘贴或上传）', output: 'JSON / CSV / Lua / TS · 表格预览 · 下载',
    kw: 'csv json lua typescript xlsx excel 转换 配置表 策划 表格',
    tips: ['自动识别逗号、分号、Tab、竖线分隔，带引号的字段和字段内换行。', '类型推断会把 123 转成数字、true/false 转成布尔，也可按列指定类型。', '支持直接读取 .xlsx 工作表，JSON 对象数组也能转回 CSV / Lua / TS。']
  },
  {
    id: 'prefix-suffix', name: '多行批量加前缀/后缀', short: '批量前后缀',
    cat: 'text', role: 'design', roles: '策划、程序', tag: 'rare', icon: 'tag',
    desc: '批量给 ID、配置项加/去前后缀与引号，支持逐行不同前后缀、按行/奇偶/列作用、正则替换与模板输出。',
    input: '多行文本 + 前后缀规则', output: '处理后的文本 · 单双引号 / SQL / JSON 模板',
    kw: '前缀 后缀 批量 引号 逗号 序号 配置项 正则 模板',
    tips: ['序号占位符 {n} 支持十进制 / 字母（A、B、C）/ 十六进制，{n:3} 表示补零到 3 位。', '可切换「添加 / 去除」前后缀，作用范围可选全部行、奇数行、偶数行或指定列。', '每行支持一次正则替换（查找 => 替换，$1 引用分组），结果可生成单引号、SQL、JSON 等模板。']
  },
  {
    id: 'lua-fmt', name: 'Lua 格式化/压缩', short: 'Lua 格式化',
    cat: 'text', role: 'dev', roles: '程序', tag: 'rare', icon: 'code',
    desc: 'Lua 格式化 / 压缩 / 语法检查：统一缩进、对齐、排序键、长行拆行，并支持 Lua 表与 JSON 互转。',
    input: 'Lua 源码 / Lua 表 / JSON', output: '格式化后的 Lua · 语法错误定位 · JSON',
    kw: 'lua 格式化 压缩 美化 脚本 缩进 校验 json 互转',
    tips: ['格式化前先做块配对检查（if/for/while/function 与 end、repeat/until），错误会定位到行。', '可选自动断句、长表拆行、对齐等号、键名排序、统一引号与换行符。', '表↔JSON 面板可把 Lua 配置表转成 JSON，或把 JSON 转成 local Config = {...}。']
  },
  {
    id: 'regex-tester', name: '正则测试器 + 游戏常用正则模板库', short: '正则测试器',
    cat: 'text', role: 'dev', roles: '程序', tag: 'rare', icon: 'regex',
    desc: '实时高亮匹配、替换预览、逐段解释正则，带超时保护、自定义模板、Lua 模式转换与结果导出。',
    input: '正则表达式 + 测试文本', output: '高亮结果 · 替换结果 · 匹配分组列表',
    kw: '正则 测试 模板 regex 校验 昵称 路径 替换 解释 lua',
    tips: ['匹配在 Worker 中运行并带超时保护，灾难性回溯会自动中止而不是卡死页面。', '支持内联标志、替换预览（$1 / $&）、逐段解释，并可把正则翻译成 Lua 模式串。', '左侧模板库可搜索并保存自定义模板，匹配结果可复制或导出 TXT / CSV / JSON。']
  },
  {
    id: 'hash-gen', name: '哈希计算（MD5 / SHA / CRC32 / xxHash / HMAC）', short: '哈希计算',
    cat: 'text', role: 'dev', roles: '程序', tag: 'common', icon: 'hash',
    desc: '计算文本或文件的 MD5、SHA-1/256/384/512、SHA3、CRC32、xxHash32 与 HMAC，支持加盐、编码切换与批量文件清单。',
    input: '文本 / 文件', output: '各算法哈希值（大小写可选）· 文件清单',
    kw: '哈希 md5 sha1 sha256 sha512 sha3 crc32 xxhash hmac 校验 资源',
    tips: ['MD5、CRC32、xxHash32、SHA3 为纯 JS 实现，SHA 系列与 HMAC 由浏览器 WebCrypto 计算。', '支持 UTF-8 / GBK / UTF-16 编码、换行符统一、加盐（前后缀）与期望值比对。', '文件模式可多选或拖拽批量生成清单（CSV / JSON）；超过 128MB 的文件跳过 WebCrypto 算法并标注。']
  },

  /* ---------------- 美术、动画、资源 ---------------- */
  {
    id: 'color-convert', name: '颜色格式互转（HEX/RGB/HSL+透明）', short: '颜色格式互转',
    cat: 'art', role: 'art', roles: '美术、UI', tag: 'common', icon: 'droplet',
    desc: 'HEX / RGB / HSL / HSV 与透明度实时互转，带取色器、棋盘格透明预览。',
    input: 'HEX / RGB / HSL / 取色器', output: '各格式色值',
    kw: '颜色 hex rgb hsl hsv 透明度 转换 调色',
    tips: ['任意修改一个格式，其余格式与预览会实时同步。', '点击色值右侧“复制”即可单独复制该格式。', '透明度支持 0 ~ 100%，HEX 会输出 8 位 #RRGGBBAA。']
  },
  {
    id: 'palette-gen', name: '调色板生成器', short: '调色板生成',
    cat: 'art', role: 'art', roles: '美术', tag: 'common', icon: 'palette',
    desc: '根据主色生成邻近色、互补色、分裂互补、三角色、四角色与明度阶梯。',
    input: '主色 + 配色模式', output: '色板色值 · CSS / JSON 导出',
    kw: '调色板 配色 邻近色 互补色 色板 主色',
    tips: ['点击任意色块即可复制其 HEX 值。', '“导出 CSS 变量”会按颜色角色命名，可直接贴进项目。', '调整主色后所有配色实时重算。']
  },
  {
    id: 'sprite-frame', name: '精灵图 Tile 帧坐标计算器', short: '精灵图帧坐标',
    cat: 'art', role: 'art', roles: '美术、动画程序', tag: 'rare', icon: 'film',
    desc: '帧序号 → 精灵图上 x、y 坐标，支持边距、间距、行数预览与批量导出 JSON。',
    input: '帧宽高、列数、帧数、边距间距', output: '帧坐标表 · 网格预览 · JSON',
    kw: '精灵图 序列帧 tile 坐标 动画 帧序号',
    tips: ['帧序号从 0 开始，按从左到右、从上到下排列。', '点击预览中的格子可查看该帧坐标，也可直接输入帧序号查询。', '参数与常见引擎（TexturePacker / Unity / Cocos）的网格切图一致。']
  },
  {
    id: 'anim-duration', name: '动画时长计算器（帧数+帧率）', short: '动画时长',
    cat: 'art', role: 'design', roles: '动画策划', tag: 'rare', icon: 'timer',
    desc: '帧数 + 帧率反推动画总时长、单帧间隔，也支持按目标时长反推所需帧数。',
    input: '帧数、帧率（或目标时长）', output: '总时长 · 单帧间隔 · 反推帧数',
    kw: '动画 时长 帧数 帧率 单帧 间隔',
    tips: ['“正向计算”由帧数求时长，“反向推算”由目标时长求帧数。', '帧数按向上取整，保证动画不短于目标时长。', '循环次数可用来估算整套动作的播放时长。']
  },
  {
    id: 'contrast-check', name: '颜色对比度校验器', short: '对比度校验',
    cat: 'art', role: 'art', roles: 'UI 美术', tag: 'rare', icon: 'contrast',
    desc: '检测文字与背景的对比度，判断 WCAG AA / AAA 是否达标，并给出可用替代色。',
    input: '文字色、背景色', output: '对比度 · 达标等级 · 替代色建议',
    kw: '对比度 可读性 wcag ui 文字 背景 颜色',
    tips: ['对比度按 WCAG 相对亮度公式计算，范围 1:1 ~ 21:1。', '正文达标要求 4.5:1，大号文字（18pt 或 14pt 粗体）要求 3:1。', '“替代色建议”会保持色相，自动调整文字色明度直到达标。']
  },
  {
    id: 'gradient-gen', name: '多色渐变代码生成器', short: '渐变代码生成',
    cat: 'art', role: 'art', roles: '美术、程序', tag: 'rare', icon: 'gradient',
    desc: '添加多个色标与位置，实时预览渐变，输出 CSS / GLSL / WGSL / Unity HLSL 着色器与 JSON。',
    input: '色标（颜色、位置、中点、透明度）、角度 / 类型 / 插值空间', output: 'CSS · GLSL / WGSL / HLSL · JSON',
    kw: '渐变 多色 css 着色器 shader glsl wgsl hlsl unity 色标 oklab',
    tips: ['位置按 0 ~ 100% 填写，拖动色标也可调整位置；每个色标支持透明度与中点权重。', '支持线性、径向（圆 / 椭圆）、锥形，以及 sRGB / Linear / OKLab 插值空间和重复渐变。', '着色器导出含顶点 / 片元接线、vec4 / float4 颜色与空间转换函数，按所选插值空间混色，和预览及 PNG 导出一致。']
  },

  /* ---------------- 策划辅助工具 ---------------- */
  {
    id: 'char-count', name: '字符统计（中文、英文）', short: '字符统计',
    cat: 'plan', role: 'design', roles: '文案策划', tag: 'common', icon: 'text',
    desc: '游戏文案字数统计：中英数字等权重可调，支持富文本标签剔除、行/页限制、敏感词检查与多语言膨胀对比。',
    input: '文案文本 + 字数上限', output: '分类统计 · 每行字数 · 字数上限预警',
    kw: '字符 统计 字数 中文 英文 对话框 文案 敏感词 每行 每页',
    tips: ['权重模式可选中文 1 字 / 按字符 / 按字节 / 自定义各类权重；可剔除标点、空格与 [color] 等富文本标签。', '可分别设置对话框上限、每行字数上限与每页行数，超限行会在表格中标出。', '敏感 / 禁用词逐行检查并定位，另附多语言预计字数对照与 CSV / TXT / JSON 导出。']
  },
  {
    id: 'random-draw', name: '随机抽签、不重复抽取', short: '随机抽签',
    cat: 'plan', role: 'design', roles: '策划', tag: 'common', icon: 'ticket',
    desc: '从名单中随机抽取，支持不重复、跨轮记忆已抽名单、重置与抽取记录。',
    input: '名单文本、抽取人数', output: '中签名单 · 已抽池',
    kw: '抽签 抽取 随机 不重复 名单 摇号',
    tips: ['每行一个名字，也支持用逗号、顿号分隔。', '开启“排除已抽”后，多轮抽签不会重复抽到同一个人。', '抽签使用加密级随机源，每次结果都不可预测。']
  },
  {
    id: 'batch-id', name: '批量 ID 生成器', short: '批量 ID',
    cat: 'plan', role: 'design', roles: '策划', tag: 'rare', icon: 'id',
    desc: '批量生成物品、任务、NPC 编号：连续 / 随机编号，日期占位、排除区间、续号查重与多列 TXT / CSV / JSON 导出。',
    input: '前缀、起始值、数量、位数', output: 'ID 列表 · TXT / CSV / JSON',
    kw: 'id 批量 生成 编号 前缀 补零 配置 随机 日期 续号',
    tips: ['支持连续（十进制 / 字母 / 十六进制）与随机编号，前缀 / 后缀可用 {date}{yyyy}{MM}{dd}{HH}{mm}{ss} 与 {n:4} 占位。', '可排除指定编号区间，粘贴已有列表或导入文件后能自动续号、跳过重复编号。', '导出列可以自定义（序号、编号、日期、前后缀等），支持 TXT / CSV / JSON。']
  },
  {
    id: 'dialog-wrap', name: '对话文本自动换行排版器', short: '对话自动换行',
    cat: 'plan', role: 'design', roles: '文案策划', tag: 'rare', icon: 'wrap',
    desc: '按对话框像素宽度自动折行：识别 [color] 等富文本标签、避头尾标点、行高 / 字距 / 内边距、分页与自定义字体上传。',
    input: '文案 + 字号 / 每行宽度', output: '折行结果 · 每行宽度 · 分页',
    kw: '对话 换行 排版 文案 折行 标点 宽度 富文本 分页 字体',
    tips: ['用 Canvas 按所选字号实际测宽；[color=..]、[b] 等标签不占宽度并在预览中生效。', '可调行高、字间距、段间距、首行缩进、四边内边距，支持避头尾（悬挂或推字）、英文整词换行与分页。', '支持多段对话（用 --- 分隔）、上传本地字体文件，结果可导出 TXT / 带行号 TXT / 分行 JSON。']
  },
  {
    id: 'timeline-debug', name: '时序动画帧调试器', short: '时序动画调试',
    cat: 'plan', role: 'design', roles: '动画策划、程序', tag: 'rare', icon: 'timeline',
    desc: '多轨道时间轴：拖拽移动 / 调起止、多选复制粘贴、缩放、循环播放、舞台判定框预览、自动保存与 CSV / JSON 导入导出。',
    input: '总帧数、帧率、事件轨道', output: '时间轴 · 逐帧事件 · 帧表 / 引擎 JSON',
    kw: '时序 动画 帧 时间轴 判定 音效 调试 轨道 舞台',
    tips: ['画布上拖动事件可平移，拖左右边缘调整起止；Ctrl / Shift 多选后可复制、粘贴、删除，方向键逐帧、空格播放。', '事件可设轨道与参数（如 box=10,20,60,40;damage=120），右侧舞台会画出当前帧判定框并支持洋葱皮；事件为空时点「载入示例」可看 30 帧挥砍动作。', '支持缩放、循环区间、按帧 / 秒 / 毫秒编辑；事件与设置完整接入自动保存、全局撤销、方案和配置分享，可导出事件 / 帧表 CSV、引擎 JSON，也可导入 CSV / JSON。']
  },
  {
    id: 'config-validate', name: '配置表校验工具（CSV/JSON）', short: '配置表校验',
    cat: 'plan', role: 'design', roles: '策划、程序', tag: 'rare', icon: 'shield',
    desc: '配置表校验：主键 / 联合主键重复、必填、数值越界、枚举、唯一列、正则、长度、条件必填、跨列表达式与外键引用，支持 CSV / TSV / JSON / XLSX。',
    input: 'CSV / TSV / JSON / XLSX + 校验规则', output: '通过 / 失败报告 · 问题行号 · issues.csv',
    kw: '配置表 校验 csv json xlsx 重复 id 字段 数值 枚举 正则 外键',
    tips: ['数据可直接粘贴或读取 .xlsx / .csv / .json，字典式 JSON 会自动拆成多张表并支持跨表外键检查。', '规则可保存为模板复用；点击问题行可定位到数据原文并复制问题清单或下载 CSV。', '跨列条件每行一条表达式（用列名当变量），例如 price >= 0 && (type != "consumable" || stock > 0)。']
  },

  /* ---------------- 地图 & 地形 ---------------- */
  {
    id: 'noise-terrain', name: '噪声种子地形预览器', short: '噪声地形预览',
    cat: 'map', role: 'design', roles: '沙盒游戏策划、程序', tag: 'rare', icon: 'mountain',
    desc: '输入种子与噪声参数，实时预览简易地形：高度分色、海平面、生物群系与直方图。',
    input: '种子、尺寸、倍频、频率、海平面', output: '地形像素图 · 高度直方图 · 统计',
    kw: '噪声 种子 地形 沙盒 perlin 地图 程序生成',
    tips: ['同一个种子 + 同一组参数会生成完全相同的地形。', '地图尺寸可填 16 ~ 256 任意整数；滑块旁的数字框能直接输入精确参数。', '点击地图任意格子可查看坐标、高度与地形类型；“显示模式”可切换高度分层、生物群系与灰度。']
  },

  /* ---------------- v3.0 新增：音频 / 关卡 / 项目 / 适配 ---------------- */
  {
    id: 'audio-toolbox', name: '音频工具箱（裁剪 / 静音 / 响度 / 循环点）', short: '音频工具箱',
    cat: 'art', role: 'art', roles: '美术、音效、程序', tag: 'rare', icon: 'audio',
    desc: '纯前端解码 MP3 / OGG / WAV：波形预览、起止裁剪、自动去静音、淡入淡出、响度统一、循环点估算、预览播放、导出 WAV 与批量重命名。',
    input: '音频文件 + 裁剪 / 淡入淡出 / 响度参数', output: '处理后的 WAV · 波形与时长 · 循环点',
    kw: '音频 wav mp3 ogg 裁剪 静音 响度 淡入淡出 循环点 批量重命名',
    tips: ['所有音频都在浏览器本地解码，不会上传；支持一次选择多个音频文件。', '“自动去头尾静音”按阈值找出有声区间；响度统一以峰值 / RMS 为目标增益。', '循环点估算会在后半段搜索波形最相似的位置；批量导出按重命名模板生成文件名。']
  },
  {
    id: 'atlas-pack', name: '精灵图集打包 + 序列帧合成', short: '图集打包合成',
    cat: 'art', role: 'art', roles: '美术、动画程序', tag: 'rare', icon: 'atlas',
    desc: '多张 PNG / 序列帧自动排版成图集（货架 / MaxRects），裁透明边，导出 TexturePacker / Phaser JSON；序列帧可动画预览并导出 GIF。',
    input: '多张 PNG 图片 + 间距 / 裁边 / 算法选项', output: '图集 PNG · TexturePacker / Phaser JSON · 预览 GIF',
    kw: '图集 打包 atlas 精灵 序列帧 gif texturepacker phaser maxrects 裁透明边',
    tips: ['把角色、怪物、特效的序列帧命名成 001.png、002.png 后一次选中，会自动按文件名排序。', '裁掉透明边时会记录 spriteSourceSize 与 sourceSize，引擎可还原原始锚点。', '序列帧预览区设置帧率后切换播放，还可直接导出循环 GIF。']
  },
  {
    id: 'level-editor', name: '关卡 / 地图编辑器（俯视 + 等距预览）', short: '关卡地图编辑',
    cat: 'map', role: 'design', roles: '关卡策划、程序', tag: 'rare', icon: 'brush',
    desc: '画布式 Tile 地图编辑：刷地面、矿石、水、树，放出生点、传送点、商店、房屋区域、触发区与刷怪点，支持撤销重做与 JSON / CSV / Tiled TMX 导出。',
    input: '地图尺寸 + 笔刷 / 对象工具', output: '地图 JSON · 图层 CSV · Tiled TMX · 等距预览',
    kw: '关卡 地图 编辑器 tile 画布 等距 tmx tiled 刷怪点 出生点 触发器 房子',
    tips: ['选择地形或对象后在地图上点击 / 拖动绘制；区域类对象按住拖出矩形。', '右键可删除对象；撤销 / 重做支持 Ctrl+Z / Ctrl+Y，也提供按钮。', '俯视视图用于编辑，切到等距视图可预览同一张地图的 2:1 斜视效果。']
  },
  {
    id: 'dialogue-editor', name: '对话 / 剧情脚本编辑器（分支节点图）', short: '对话剧情编辑',
    cat: 'plan', role: 'design', roles: '文案策划、程序', tag: 'rare', icon: 'chat',
    desc: '可视化维护分支对话节点：条件、选项跳转、变量、任务步骤，导出 JSON / Lua，并按对话框宽度一键检查每节点行长与分页。',
    input: '对话节点 + 选项 / 条件 / 效果', output: '节点图 · 校验报告 · JSON / Lua · 行长检查',
    kw: '对话 剧情 分支 节点 任务 lua 条件 flag 选项 脚本',
    tips: ['选择左侧节点后在右侧修改说话人、文本、条件、效果与后继节点；选项行可填写条件表达式。', '画布节点可拖动摆放；“自动布局”把节点按列排好。', '“一键检查行长”按字号与对话框宽度测宽并标出超出每页行数的节点，文本可复制到对话换行工具继续精排。']
  },
  {
    id: 'localization', name: '本地化多语言词条管理', short: '多语言词条',
    cat: 'text', role: 'design', roles: '文案策划、本地化', tag: 'rare', icon: 'globe',
    desc: '多语言 key 表（key / 中文 / 英文 / 日文…），CSV 导入导出、缺失与多余 key 检查、各语言实际像素宽度溢出检查、配置表 ID 对照。',
    input: '多语言 CSV / TSV + 预期 key 列表', output: '词条表 · 缺失 / 多余检查 · 宽度溢出报告',
    kw: '本地化 多语言 i18n 词条 key csv 翻译 缺失 溢出 宽度',
    tips: ['首列表头固定为 key，其余列都是语言列；可直接下载模板或载入示例。', '把配置表 ID 粘贴到“预期 key”区，立即找出缺少翻译和多余词条。', '宽度检查用 Canvas 按设定字号测每列文字宽度，并按语言给出相对中文的膨胀比例。']
  },
  {
    id: 'save-tool', name: '存档对比 / 合并 / 迁移 / 批量校验', short: '存档对比迁移',
    cat: 'text', role: 'dev', roles: '程序、策划', tag: 'rare', icon: 'save',
    desc: '两份存档 JSON 按字段 diff，支持按时间戳 / 等级 / 指定路径合并，多步版本迁移（v1→v2→v3）与批量存档校验。',
    input: '存档 A / B JSON、迁移脚本、字段结构', output: '字段差异表 · 合并结果 · 迁移日志 · 校验报告',
    kw: '存档 云存档 diff 合并 迁移 版本 json 校验 冲突 save',
    tips: ['对比表按路径列出新增、删除和修改，过滤框可按字段名快速定位。', '合并策略可选“以 B 为准 / 以 A 为准 / 时间戳较新 / 等级较高”，也能用路径规则逐字段覆盖。', '迁移脚本是依次执行的 JS 函数体（收到 save，返回新存档）；批量区每行一个 JSON 存档，或一边上传文件一边校验。']
  },
  {
    id: 'chat-filter', name: '敏感词 / 聊天过滤测试器', short: '敏感词过滤测试',
    cat: 'text', role: 'dev', roles: '程序、运营', tag: 'rare', icon: 'shield',
    desc: '可导入导出词库，识别繁简、全半角、空格符号、拼音首字母等变体，支持白名单误杀检查、高亮定位、导出程序词库 JSON 与耗时测试。',
    input: '词库 + 白名单 + 聊天文本', output: '命中列表与高亮 · 词库 JSON · 匹配耗时',
    kw: '敏感词 聊天 过滤 屏蔽 变体 拼音 繁简 全角 误杀 词库',
    tips: ['词库每行一个词，可用“词|别名1,别名2”补充自定义变体。', '白名单整词会被遮罩，避免“上班”被拼音首字母 sb 误伤；命中结果会标出变体类型。', '导出词库 JSON 包含原词、别名、归一化形式与拼音首字母，可直接给服务端做基础比对。']
  },
  {
    id: 'enhance-sim', name: '强化 / 合成 / 制作成功率模拟', short: '强化成功率模拟',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'anvil',
    desc: '逐级配置成功率、失败掉级 / 碎装 / 归零、材料消耗与祝福值保底，跑数万次回答平均与 P50 / P90 / P99 材料消耗及非酋上限。',
    input: '目标等级、各级概率 / 失败策略 / 消耗 / 祝福值、模拟次数', output: '成功次数 · 材料均值与分位数 · 最坏样本 · 逐级报表',
    kw: '强化 合成 制作 成功率 模拟 掉级 碎装 保底 祝福 材料 期望 分位',
    tips: ['等级表每行：等级,成功率%,失败策略(keep/drop1/reset/destroy),下降级数,消耗,祝福值；策略 drop1 表示掉 1 级。', '祝福值满时本次必定成功并清零；可设置失败保护（destroy 有概率不碎）。', 'P90 / P99 表示 90% / 99% 的样本在不超过该材料量时达成目标；超过尝试上限记为未完成。']
  },
  {
    id: 'economy-sim', name: '经济 / 资源产出-消耗模拟', short: '经济资源模拟',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'coins',
    desc: '按周期设置多种资源的人均产出与回收，叠加玩家人数增长，模拟存量曲线、通胀、耗尽时间与卡脖子材料。',
    input: '资源表（初始 / 产出 / 消耗 / 上限）、周期、步数、玩家增长', output: '存量曲线 · 净流量 · 耗尽与通胀预警 · CSV',
    kw: '经济 资源 产出 消耗 通胀 存量 星原币 木头 石头 暮铁 暗影水晶 瓶颈',
    tips: ['资源表每行：名称,人均初始,每周期产出,每周期消耗,人均上限（0 或留空 = 无上限）。', '可以选按天 / 小时 / 分钟模拟，步数就是模拟多少个周期单位。', '“耗尽周期”表示人均存量首次跌到 0 的步数；“净流量”为负的资源会被标为卡脖子。']
  },
  {
    id: 'stat-table', name: '属性 / 数值成长表生成器', short: '属性成长表',
    cat: 'calc', role: 'design', roles: '数值策划', tag: 'rare', icon: 'stats',
    desc: '用一个公式定义每个属性随等级的成长（线性、乘法、二次、分段都行），支持取整规则与品质浮动，直接导出 CSV / JSON 给玩家和怪物共用。',
    input: '等级范围 + 属性公式（变量 lv / 已算属性 / 取整 / 浮动%）', output: '等级 × 属性表 · 品质上下限 · CSV / JSON',
    kw: '属性 成长 数值 表 公式 等级 HP 攻击 防御 取整 品质浮动 怪物',
    tips: ['公式里可用 lv（从 1 开始）、base、以及排在前面的属性名；支持 + - * / ^、if(条件, 真, 假)、clamp 等函数。', '取整可选 round / floor / ceil / none；品质浮动按百分比给每级生成最低与最高值。', '分段成长直接写条件表达式，例如 if(lv>=50, 800+40*lv, 500+25*lv)。']
  },
  {
    id: 'jump-physics', name: '2D 跳跃 / 物理参数计算器', short: '跳跃物理计算',
    cat: 'calc', role: 'design', roles: '动作策划、程序', tag: 'rare', icon: 'jump',
    desc: '由重力、跳跃初速、移动速度、每格像素算出跳跃高度、滞空时间、最大跳距、终端速度与土狼时间 / 跳跃缓冲建议值。',
    input: '重力、跳跃初速、移动速度、TILE 像素、终端速度、平台高度', output: '高度 / 滞空 / 跳距 / 轨迹图 / 手感建议',
    kw: '跳跃 物理 重力 初速 滞空 跳距 coyote 土狼时间 跳跃缓冲 2D 动作',
    tips: ['高度、速度按同一像素单位计算；把每格像素设为 TILE 尺寸即可换算成格数。', '最大跳距 = 水平速度 × 滞空时间；从平台落到地面时用下落高度反推时间。', '土狼时间 / 跳跃缓冲建议按 60fps 给出 4~8 帧范围，可按帧率换算。']
  },
  {
    id: 'mobile-layout', name: '手机适配：安全区 + 触屏按键布局', short: '手机按键布局',
    cat: 'art', role: 'design', roles: 'UI、移动端策划', tag: 'rare', icon: 'phone',
    desc: '按 16:9 / 19.5:9 / 20:9 / 4:3 显示实际可视区、刘海与安全区，可拖拽摇杆 / 攻击 / 跳跃 / 背包等虚拟键，检查拇指热区与最小触控尺寸并导出多分辨率坐标。',
    input: '屏幕比例、安全区边距、虚拟按键位置与尺寸', output: '安全区预览 · 热区 / 尺寸检查 · 多分辨率坐标 CSV / JSON',
    kw: '手机 横屏 安全区 刘海 挖孔 虚拟按键 摇杆 触屏 拇指热区 适配 分辨率',
    tips: ['在画布上直接拖动虚拟键；选中后可用右侧数值精调位置与大小。', '点击“新增按键”可添加任意功能键；右键或“删除选中”可移除。', '最小触控尺寸按 44px（设计基准 720 高）判定；摇杆放在左半屏且按键不全挤在同一角更容易通过检查。']
  },
  {
    id: 'nine-slice', name: '九宫格（9-slice）切图辅助', short: '九宫格切图',
    cat: 'art', role: 'art', roles: 'UI 美术、程序', tag: 'rare', icon: 'slice',
    desc: '给图片四边边距，画切线预览并实时查看拉伸效果，导出 CSS border-image、Unity Sprite Border、9-patch 数值与导图。',
    input: '图片 + 左 / 上 / 右 / 下边距 + 预览尺寸', output: '切线预览 · 拉伸预览 · CSS / Unity / 9-patch 代码',
    kw: '九宫格 9slice nine-slice border-image unity sprite border 9-patch 切图 UI',
    tips: ['上传按钮 / 面板图后调整四边边距，切线叠在图上；没有图片时也可以点“载入示例图”。', '右侧拉伸预览使用真实的 CSS border-image，可切换 stretch / round / repeat。', '导出面板会同时给出 Unity spriteBorder 的 L,R,T,B 顺序（注意与图上左、上、右、下对应）。']
  },
  {
    id: 'dungeon-gen', name: '程序生成：地牢 / 迷宫房间 + 连通性检查', short: '地牢生成检查',
    cat: 'map', role: 'design', roles: '关卡策划、程序', tag: 'rare', icon: 'dungeon',
    desc: '按种子和参数生成随机房间 + 走廊地牢，BFS 检查起点到出口连通性、最远点、死路比例与孤立区域，可点击改墙并导出。',
    input: '种子、宽高、房间数、走廊宽度、最小间距', output: '地牢网格 · 连通性报告 · 最远 / 死路统计 · JSON / CSV',
    kw: '地牢 迷宫 房间 程序生成 连通性 BFS 种子 死路 roguelike 矿洞',
    tips: ['同一组参数 + 同一个种子会生成完全一致的地牢；“重新生成”会换一个随机种子。', '红色格为不连通地砖；点击任意格子可以挖开 / 封上墙，报告会实时更新。', '死路比例 = 只有一个可走邻居的地板格 / 全部地板格，适合评估迷宫感。']
  },
  {
    id: 'pathfind-view', name: '寻路（A* / BFS）可视化对比', short: '寻路可视化对比',
    cat: 'map', role: 'dev', roles: '程序、关卡策划', tag: 'rare', icon: 'route',
    desc: '在网格上画墙、点起点终点，同屏对比 4 / 8 方向、BFS / Dijkstra / A* 与不同启发函数的路径长度、访问格数和耗时。',
    input: '网格尺寸、障碍、起点终点、算法与邻接方向', output: '路径动画式预览 · 访问格数 / 路径长 / 耗时对比表',
    kw: '寻路 A* BFS dijkstra 网格 障碍 启发函数 曼哈顿 欧氏 切比雪夫 可视化',
    tips: ['模式选“墙”时点击 / 拖动刷障碍；“起点”“终点”点击放置；右键或擦除模式可清障碍。', '勾选“禁止斜穿墙角”后，8 方向寻路不会从两面墙的夹角中斜穿。', '对比表会依次运行 BFS、Dijkstra、A*（曼哈顿 / 欧氏 / 切比雪夫 / 八角距离），耗时取平均毫秒。']
  },
  {
    id: 'font-tool', name: '字体检查 + 位图字体导出', short: '字体检查位图字',
    cat: 'art', role: 'art', roles: 'UI、本地化、程序', tag: 'rare', icon: 'font',
    desc: '上传 TTF / OTF / WOFF 检查文本缺字并高亮 □，预览行高基线与多行排版，导出 BMFont .fnt + PNG 图集与字体子集字符清单。',
    input: '本地字体文件 + 检查文本 + 字号', output: '缺字列表 · 排版预览 · BMFont .fnt / PNG · 子集字符清单',
    kw: '字体 缺字 tofu 位图字体 bmfont fnt 图集 子集 pyftsubset 行高 基线',
    tips: ['字体只在本机加载，刷新页面后需要重新上传；浏览器会用该字体渲染每个字符并与缺字符号对比。', '位图字体导出按给定字号把去重后的字符排进 PNG 图集，并生成配套的 .fnt 文本。', '“复制子集命令”生成 pyftsubset 命令行，配合字清单 TTF/TXT 可在本地压缩中文字体体积。']
  },
  {
    id: 'prng-compare', name: '随机数对照 / 可复现性测试', short: '随机数对照',
    cat: 'calc', role: 'dev', roles: '程序、数值策划', tag: 'rare', icon: 'shuffle2',
    desc: '同一个种子下对照 mulberry32 / xorshift32 / LCG / Lua 5.4 xoshiro256** / C# Random 的浮点与区间整数输出，排查客户端与服务端随机不一致。',
    input: '种子（数字或字符串）、数量、输出范围', output: '并排对照表 · 区间整数 · CSV / JSON',
    kw: '随机数 seed 种子 可复现 mulberry32 xorshift lcg lua csharp prng 联机 一致性',
    tips: ['种子支持任意字符串，会先哈希成 32 位整数；相同种子每次输出完全一致。', 'Lua 列为 Lua 5.4 xoshiro256** 的 53 位浮点实现；C# 列为 .NET Framework 的 Random(seed) 兼容算法。', '导出 JSON 含每种算法前 N 个浮点值，可直接与线上服务端逐项比对。']
  },
  {
    id: 'packet-parser', name: '封包 / 二进制结构解析', short: '封包结构解析',
    cat: 'text', role: 'dev', roles: '程序、联机服主', tag: 'rare', icon: 'packet',
    desc: '粘贴 Hex 或 Base64，按模板（u8 / u16LE / u32 / f32 / 长度前缀字符串 / C 字符串等）拆字段、标偏移与原始字节，计算 CRC32 / Adler32 并保存模板。',
    input: 'Hex / Base64 数据 + 字段模板', output: '字段表 · 偏移与原始字节 · 校验和 · 剩余字节',
    kw: '封包 二进制 hex base64 解析 拆包 u32 f32 长度前缀 crc32 adler32 模板',
    tips: ['模板每行写“字段名:类型”，例如 op:u8、len:u16le、text:str8、payload:bytes:4。', '支持 u8 / i8 / u16le / u16be / i16le / i16be / u32le / u32be / i32le / i32be / f32le / f32be / f64le / f64be / str8 / str16le / str16be / cstr / bytes:N / skip:N。', '末尾未消费的字节会单独列出；模板可命名保存到本机，下次直接载入。']
  },
  {
    id: 'build-size', name: '出包体积清单', short: '出包体积清单',
    cat: 'art', role: 'design', roles: '程序、项目管理', tag: 'rare', icon: 'box',
    desc: '拖入整个资源文件夹，按类型统计体积、列出 Top 20 大文件，并对比目标包体给出超限提醒与清理建议。',
    input: '资源文件夹 / 多个文件 + 目标体积 MB', output: '类型占比 · Top 20 大文件 · 超限提醒 · CSV / JSON',
    kw: '包体 体积 清单 资源 文件夹 统计 top20 30MB 压缩 清理',
    tips: ['支持拖放文件夹、点击选择文件夹或选择多个文件，目录会递归读取，全部在本机完成。', '统计“展开大小”而不是磁盘占用，便于估算 APK / H5 包体。', '可按扩展名筛选表，也可导出清单给团队。']
  },
  {
    id: 'dps-sim', name: '多技能循环 DPS 模拟', short: '多技能循环 DPS',
    cat: 'calc', role: 'design', roles: '战斗策划', tag: 'rare', icon: 'dps',
    desc: '配置普攻、技能冷却、施放时间、持续伤害与 GCD，按优先级模拟一分钟战斗，输出总伤害、DPS、各技能占比与施放时间线。',
    input: '技能表（伤害 / CD / 施放 / 持续 / 消耗）+ 时长 + GCD', output: 'DPS · 技能占比 · 施放日志 · 时间线图',
    kw: '技能 循环 dps 模拟 冷却 持续伤害 dot gcd 战斗 数值 一分钟',
    tips: ['技能表每行：名称,直接伤害,冷却秒,施放秒,持续秒,持续每秒伤害,初始冷却秒；按从上到下的优先级施放。', '持续伤害会从命中后持续跳完整时长，再次施放会刷新该技能的 DOT。', '资源消耗可留 0；如果填写了法力上限与初始法力，法力不足时该技能会被跳过，并可配置回蓝速度。']
  },
  {
    id: 'keymap', name: '键位 / 手柄映射表', short: '键位手柄映射',
    cat: 'plan', role: 'design', roles: '策划、程序', tag: 'rare', icon: 'keyboard',
    desc: '键鼠、触屏、手柄三套操作对照表，自动检查各列按键冲突与空缺，支持导入导出 CSV / JSON 与生成默认映射对象。',
    input: '动作 + 键鼠 / 触屏 / 手柄映射', output: '对照表 · 冲突检查 · CSV / JSON',
    kw: '键位 手柄 映射 触屏 按键 冲突 操作 输入 对照表',
    tips: ['每行一个动作：动作,键鼠,触屏,手柄,备注；同一列里重复的按键会被标红。', '留空表示该平台未绑定，会在“空缺”里提醒。', '从 CSV 粘贴可批量导入，导出 JSON 直接是 { 动作: { keyboard, touch, gamepad, note } }。']
  },
  {
    id: 'frame-budget', name: '帧预算分配表', short: '帧预算分配',
    cat: 'calc', role: 'dev', roles: '程序、性能优化', tag: 'rare', icon: 'gauge',
    desc: '按目标帧率拆 16.67ms 帧预算，给渲染、物理、AI、网络、动画、UI 等模块分配耗时，实时显示剩余预算、超支与可支撑 FPS。',
    input: '目标 FPS + 各模块耗时（ms）', output: '预算占比条 · 剩余 / 超支 · 可支撑 FPS · CSV',
    kw: '帧预算 fps 16.67ms 性能 优化 渲染 物理 AI 网络 模块 耗时',
    tips: ['添加或删除模块行，填每项耗时（毫秒）；目标 FPS 可改 30 / 60 / 120 / 144。', '每项超过预算或总和超过帧时间会立即标红，并给出需要削减的毫秒数。', '“可支撑 FPS”= 1000 / 当前总耗时，用来粗估当前分配能跑到多少帧。']
  },
  {
    id: 'name-gen', name: '随机名字 / 词缀生成器', short: '随机名字词缀',
    cat: 'plan', role: 'design', roles: '文案策划、策划', tag: 'rare', icon: 'sparkle',
    desc: '按品质权重和模板组合装备名、NPC 名、地名，带种子可复现，支持多词缀池、复制与 TXT / CSV / JSON 导出。',
    input: '模板 + 各词池（词|权重）+ 种子 + 数量', output: '名字列表 · 组成拆解 · TXT / CSV / JSON',
    kw: '随机 名字 词缀 装备 品质 地名 NPC 生成 种子 可复现',
    tips: ['模板占位符 {A} {B} {C} {D} 对应四个词池；每行“词|权重”，权重省略按 1 计。', '“换一批”会换时间种子；直接改种子或保持种子不变，结果完全可复现。', '预设可选装备 / NPC / 地名，载入后仍可自由修改每个词池和模板。']
  },
  {
    id: 'project-workspace', name: '游戏项目工作区（汇总 / 校验 / 导出 / Diff）', short: '项目工作区',
    cat: 'plan', role: 'design', roles: '制作人、策划、程序', tag: 'rare', icon: 'project',
    desc: '把各工具数据挂进同一个项目：统一校验 ID 引用、导出整包 JSON / CSV / Lua / TS，保存快照对比改前改后差异。',
    input: '项目名 + 挂入工具数据 / 导入 JSON 资产', output: '数据资产清单 · 引用检查 · 整包导出 · 快照 Diff',
    kw: '项目 工作区 星原 汇总 导出 lua ts 校验 引用 快照 diff 整包',
    tips: ['“从已保存工具挂入”会读取各工具本机自动保存的参数快照；也可以导入 JSON 文件或粘贴 JSON。', '引用检查扫描资产里以 @ 开头的字符串（如 @item_wood）和 ref / itemId 字段，和资产里的 id / key 对照。', '“保存快照”记录当前所有资产；在快照区选改前与改后即可查看字段级差异；整包导出支持 JSON / CSV / Lua / TS。']
  },
  /* ---------------- v4.0 新增 10 个工具 ---------------- */
  {
    id: 'ai-state', name: '怪物 AI / BOSS 状态机编辑器', short: 'AI 状态机',
    cat: 'dev', role: 'design', roles: '战斗策划、程序', tag: 'rare', use: 'AI 行为', icon: 'robot',
    desc: '用节点图搭出 idle → 巡逻 → 追击 → 攻击 → 受击 → 死亡 的怪物行为，编辑转移条件与参数，导出 JSON / C# / GDScript。',
    input: '状态节点、转移条件、行为参数', output: '状态图 · 校验结果 · JSON / C# / GDScript',
    kw: 'AI 状态机 怪物 BOSS 行为 节点图 条件 C# GDScript 暗渊狼 巨像',
    tips: ['点击画布上的节点可拖动位置，选中节点后可在右侧改名称、类型、参数和转移条件。', '条件支持用 && / || / !、比较运算与括号，变量取“参数”里定义的名称；校验会指出悬空节点与不可达状态。', '导出的 C# 与 GDScript 都是纯逻辑状态机，可直接挂到怪物脚本上再对接动画与寻路。']
  },
  {
    id: 'recipe-tree', name: '配方 / 合成依赖图 + 材料汇总', short: '配方依赖材料',
    cat: 'calc', role: 'design', roles: '数值策划、系统策划', tag: 'rare', use: '系统玩法', icon: 'tree',
    desc: '输入多级合成配方，自动展开成基础材料总需求、做 N 份的总消耗、共享中间件汇总，并检测 A→B→A 循环配方。',
    input: '配方文本（产物 = 数量 材料…）+ 目标与份数', output: '依赖图 · 基础材料汇总 · 中间件 · 循环检测',
    kw: '配方 合成 依赖 材料 汇总 循环 制作 暗紫法杖 暗紫核心 暮铁',
    tips: ['配方格式：每行“产物 = 数量 材料 + 数量 材料”，材料名后面用 * 或 × 加自身数量，如“暗紫法杖 = 10 暗紫核心 + 5 暗紫石”；产物与材料名称自由填写。', '顶部选择目标产物与份数，右侧会列出展开后的基础材料、每一层中间件以及是否存在循环依赖。', '图表会画出多级依赖关系；点击“导出材料清单”可下载 CSV 给采购或仓库。']
  },
  {
    id: 'quest-table', name: '任务 / 成就 / 解锁条件表', short: '任务条件表',
    cat: 'proj', role: 'design', roles: '策划、任务策划', tag: 'rare', use: '系统玩法', icon: 'ticket',
    desc: '维护主线、支线、成就与解锁条件：检查前置任务成环、统计奖励对照、校验引用的对话 / 掉落 / 物品 ID 是否存在。',
    input: '任务表（前置、奖励、引用 ID）+ 外部 ID 清单', output: '前置链校验 · 奖励对照 · 引用检查 · JSON / CSV',
    kw: '任务 成就 解锁 条件 前置 成环 奖励 对照 引用 校验 对话 掉落 物品',
    tips: ['每行一个任务 / 成就：填写 ID、名称、类型、前置 ID（多个用逗号分隔）、奖励与引用的对话 / 掉落 / 物品 ID。', '“外部 ID 清单”里按类别填写游戏里已存在的对话、掉落表、物品 ID，表格会自动核对引用是否缺失。', '检测会标出前置成环的任务（如 Q1→Q2→Q1）和永远无法解锁的任务；可一键导出 JSON / CSV 与奖励汇总。']
  },
  {
    id: 'net-estimate', name: '联机带宽 / 延迟估算器', short: '联机带宽估算',
    cat: 'dev', role: 'dev', roles: '程序、联机服主', tag: 'rare', use: '联机网络', icon: 'network',
    desc: '按 tick 率、包大小与玩家数估算服务器上下行 Mbps 和月流量，再结合 RTT、丢包与预测缓冲估算操作延迟。',
    input: 'tick 率、每 tick 包大小、玩家数、RTT、丢包率、预测帧数', output: '上下行带宽 · 月流量 · 操作延迟 · 预测缓冲 · 选型建议',
    kw: '联机 带宽 延迟 网络 tick 包大小 玩家数 Mbps 月流量 RTT 丢包 预测 缓冲 云服务器',
    tips: ['服务器上行 = 每玩家每秒下行包量 × 玩家数；下行 = 玩家输入包量 × 玩家数，按 26 天 24 小时在线折算月流量。', '操作延迟估算 = RTT + 丢包重传带来的额外等待 + 预测缓冲帧时间，丢包率越高重传惩罚越明显。', '所有数值都可在左侧修改；右侧会直接给家用宽带 / 云服务器档位是否够用的判断。']
  },
  {
    id: 'log-analyzer', name: '服务器日志解析 / 统计', short: '服务器日志统计',
    cat: 'dev', role: 'dev', roles: '程序、联机服主、运营', tag: 'rare', use: '程序调试', icon: 'log',
    desc: '粘贴服务器日志，选正则模板统计 Top 错误、掉线原因分布、在线人数曲线和时段分布，一眼定位炸服原因。',
    input: '日志文本 + 解析模板 / 正则', output: 'Top 错误 · 掉线原因 · 在线曲线 · 时段分布 · CSV',
    kw: '服务器 日志 解析 统计 错误 掉线 在线人数 曲线 时段 正则 炸服',
    tips: ['支持通用 / 星原联机 / Nginx / 自定义正则四套模板；每行按“时间 [级别] 事件: 内容”解析，不匹配的行计入未识别。', '“在线人数曲线”按日志里的事件推算在线数；如果没有在线事件，会回退到按小时的日志量分布。', '顶部粘贴日志或选择本地 .log / .txt 文件即可开始统计；结果可导出 CSV。']
  },
  {
    id: 'image-batch', name: '批量图片 / 图标资源处理', short: '批量图片图标',
    cat: 'art', role: 'art', roles: '美术、UI、发布', tag: 'rare', use: '美术出图', icon: 'image',
    desc: '批量处理图片：app 图标多尺寸 16→512 与 .ico、Steam / itch / 手机商店规格裁剪、SVG→PNG 多倍图、批量转 WebP 体积对比。',
    input: '图片 / SVG 文件 + 目标规格', output: '多尺寸 PNG / ICO · 商店裁剪图 · WebP 体积对比',
    kw: '图片 图标 批量 图标导出 ico 多尺寸 Steam itch 商店 WebP SVG PNG 裁剪 缩放',
    tips: ['拖入或选择多张 PNG / JPG / SVG 后，勾选要生成的尺寸、商店规格或 WebP 对比，点击开始处理。', '商店规格按常见上架要求内置：Steam 胶囊图（616×353、460×215）、itch 封面（630×500）、手机商店截图（1080×1920 等），可改尺寸并按居中裁剪 / 完整适配。', '所有转换在浏览器本地用 Canvas 完成，不会上传图片；导出结果会逐个下载，也可以只导出体积对比 CSV。']
  },
  {
    id: 'spawn-sim', name: '刷怪 / 波次压力模拟', short: '刷怪压力模拟',
    cat: 'calc', role: 'design', roles: '数值策划、关卡策划', tag: 'rare', use: '概率模拟', icon: 'spawn',
    desc: '按刷怪间隔、同屏上限、视线外刷新与击杀耗时，模拟每分钟到达量、同屏稳态数量，以及 AOE 下的压力曲线。',
    input: '刷怪间隔、同屏上限、视野外刷新、击杀耗时、AOE 参数', output: '每分钟到达量 · 同屏稳态 · 压力曲线 · 溢出次数',
    kw: '刷怪 波次 压力 同屏 上限 视线外 刷新 间隔 击杀耗时 AOE 星原 暗影狼',
    tips: ['“视线外刷新”开启时，同屏上限只统计玩家视野内的怪；视野外用 AOE 或走位拉怪会改变曲线。', '玩家 DPS / 击杀耗时可按时间变化设置（例如第 30 秒后获得 AOE 技能），模拟会按 1 秒步长推进。', '右侧压力曲线可直接看出同屏数量何时顶到上限、累积了多少只被上限挡掉的刷怪。']
  },
  {
    id: 'stamina-calc', name: '体力 / 冷却恢复计算器', short: '体力恢复计算',
    cat: 'calc', role: 'design', roles: '数值策划、运营', tag: 'rare', use: '系统玩法', icon: 'battery',
    desc: '输入体力上限、回复速度与当前体力，算出回满时间、每档里程碑，支持跨天 5 点刷新与活动截止时多时区换算。',
    input: '上限、每 X 分钟回 1、当前值、当前时间、重置时刻、活动截止', output: '回满时刻 · 里程碑表 · 跨天刷新 · 多时区截止',
    kw: '体力 恢复 冷却 回满 跨天 5 点 刷新 活动 截止 时区 手游 日常',
    tips: ['当前时间可以手动填写，也可以点“使用当前时间”；跨天刷新时间默认 05:00，可改成任意整点。', '“回满时刻”是不考虑跨天溢出时的自然回满时间；跨天刷新会单独提示刷新时刻和剩余时间。', '活动截止时间选择某个时区后，会同时换算成北京时间、UTC、东京、洛杉矶等常见时区。']
  },
  {
    id: 'test-cases', name: '边界值 / 测试用例生成器', short: '测试用例生成',
    cat: 'dev', role: 'dev', roles: '测试、程序、策划', tag: 'rare', use: '配置校验', icon: 'checklist',
    desc: '按字段类型和取值范围自动生成等价类与边界值用例（0、1、min−1、min、max、max+1、负数、空、超长、特殊字符）和期望结果。',
    input: '字段名、类型、最小值 / 最大值、是否必填、长度限制', output: '边界用例表 · 等价类 · 期望结果 · CSV / JSON',
    kw: '边界值 测试用例 等价类 边界 min max 空 超长 特殊字符 期望结果 CSV 测试',
    tips: ['添加多个字段后点击生成，会分别生成“等价类”和“边界值”两部分；每个字段都可以改类型、范围与长度。', '数字类型生成 0 / 1 / min−1 / min / max / max+1 / 负数；字符串类型生成空、1 字、max−1 / max / max+1、超长 255、特殊字符与 emoji。', '可附加“组合测试”（所有字段的合法 / 非法组合）并导出 CSV，直接贴进测试用例表。']
  },
  {
    id: 'item-table', name: '物品 / 道具表编辑器', short: '物品道具表',
    cat: 'text', role: 'design', roles: '系统策划、数值策划、独立开发者', tag: 'rare', use: '配置校验', icon: 'table',
    desc: '表格化编辑物品 / 道具：增删行、类型与品质枚举提示、攻击 / 防御 / 回复 / 基础价值、掉落分组；带重复 ID 校验，导出 CSV / JSON 可直接给掉落模拟和数据包用。',
    input: '物品ID、名称、类型、品质、攻击、防御、回复、基础价值、掉落分组', output: '物品表 · 字段校验 · CSV / JSON',
    kw: '物品 道具 装备 物品表 道具表 编辑 CSV JSON 品质 类型 枚举 掉落分组 基础价值 物品ID',
    tips: ['点击「＋ 添加物品」新增一行，所有单元格都可直接修改；类型与品质有常用枚举提示，也可以手动输入自定义值。', '重复的物品ID、空 ID / 名称和负数会被标红；导出 CSV 的列名与 loot-sim、项目工作区数据包完全对齐。', '可以先载入示例物品表；loot-sim 的「导入物品表 → 读取物品表工具数据」会直接按物品ID带出名称、品质和基础价值。']
  },
  {
    id: 'release-check', name: '发布前检查清单', short: '发布前检查',
    cat: 'proj', role: 'design', roles: '制作人、QA、程序', tag: 'rare', use: '发布检查', icon: 'clipboard',
    desc: '出包前逐项勾选：多分辨率、缺字、音频缺失、配置校验、存档兼容、包体达标……自动计算进度并留档导出 Markdown 报告。',
    input: '检查项状态、负责人、备注、版本号', output: '完成进度 · 阻塞项清单 · 留档 JSON · Markdown 报告',
    kw: '发布 检查 清单 上线 出包 多分辨率 缺字 音频 配置 存档 包体 Markdown 报告',
    tips: ['默认带一套常见发布检查项，可自由增删、改分组和负责人；点击状态按钮在“未开始 / 通过 / 阻塞 / 不适用”间切换。', '报告会把阻塞项排在最前面，并记录每一项的负责人与备注，适合贴进群公告或策划案。', '勾选进度会自动保存在本机，可保存多个版本快照或导出 JSON / Markdown 留档。']
  }
];

/* 旧工具的分类迁移与用途标签（替代原来的 common / rare 展示） */
(function () {
  var CAT = {
    'tilemap-grid': 'map', 'save-tool': 'dev', 'packet-parser': 'dev', 'frame-budget': 'dev', 'prng-compare': 'dev',
    'timeline-debug': 'dev', 'audio-toolbox': 'art', 'project-workspace': 'proj', 'build-size': 'proj',
    'dialogue-editor': 'text', 'name-gen': 'text', 'random-draw': 'calc', 'batch-id': 'text',
    'char-count': 'text', 'dialog-wrap': 'text', 'config-validate': 'text', 'mobile-layout': 'art', 'keymap': 'art'
  };
  var USE = {
    'tile-unit': '换算速查', 'fps-time': '换算速查', 'aspect-scale': '界面适配', 'random-gen': '概率模拟',
    'loot-sim': '概率模拟', 'growth-curve': '数值平衡', 'battle-sim': '数值平衡', 'distribution-view': '概率模拟',
    'tilemap-grid': '关卡地图', 'grid-range': '换算速查', 'json-tool': '文本处理', 'base64': '文本处理',
    'timestamp': '文本处理', 'text-clean': '文本处理', 'csv-json': '配置校验', 'prefix-suffix': '文本处理',
    'lua-fmt': '程序调试', 'regex-tester': '文本处理', 'hash-gen': '程序调试', 'color-convert': '美术出图',
    'palette-gen': '美术出图', 'sprite-frame': '美术出图', 'anim-duration': '美术出图', 'contrast-check': '界面适配',
    'gradient-gen': '美术出图', 'char-count': '文本处理', 'random-draw': '系统玩法', 'batch-id': '配置校验',
    'dialog-wrap': '文本处理', 'timeline-debug': '程序调试', 'config-validate': '配置校验', 'noise-terrain': '关卡地图',
    'audio-toolbox': '音频处理', 'atlas-pack': '美术出图', 'level-editor': '关卡地图', 'dialogue-editor': '文本处理',
    'localization': '文本处理', 'save-tool': '程序调试', 'chat-filter': '文本处理', 'enhance-sim': '数值平衡',
    'economy-sim': '数值平衡', 'stat-table': '数值平衡', 'jump-physics': '数值平衡', 'mobile-layout': '界面适配',
    'nine-slice': '界面适配', 'dungeon-gen': '关卡地图', 'pathfind-view': '关卡地图', 'font-tool': '美术出图',
    'prng-compare': '程序调试', 'packet-parser': '联机网络', 'build-size': '发布检查', 'dps-sim': '数值平衡',
    'keymap': '界面适配', 'frame-budget': '程序调试', 'name-gen': '内容生成', 'project-workspace': '项目管理'
  };
  GK.TOOLS.forEach(function (t) {
    if (CAT[t.id]) t.cat = CAT[t.id];
    if (USE[t.id]) t.use = USE[t.id];
    if (!t.use) t.use = GK.USES[0];
  });
})();

GK.byId = function (id) { return GK.TOOLS.find(t => t.id === id) || null; };
GK.TOOLS.forEach(function (t, i) { t.no = i + 1; t.noStr = '#' + String(i + 1).padStart(2, '0'); });