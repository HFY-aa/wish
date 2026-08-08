(() => {
  "use strict";

  const STORAGE_KEY = "wishlint_web_archive_v1";
  const levelRank = { high: 3, medium: 2, low: 1 };
  const axisMeta = {
    person: { label: "人", name: "主体锁定", prompt: "当这个愿望实现时，你最希望谁的生活因此变得更好？", options: ["我本人", "我与指定的人", "我的家人", "一个明确群体"] },
    intent: { label: "意", name: "真实意图", prompt: "如果愿望成真，你最希望自己感受到什么？", options: ["经济安心", "成长与成就", "稳定关系", "健康与自由"] },
    outcome: { label: "事", name: "现实结果", prompt: "怎样的现实结果才算真的实现？", options: ["达到明确结果", "生活状态实质改善", "指定事件真实发生"] },
    time: { label: "时", name: "持续有效", prompt: "如果事情朝理想方向发展，你希望何时看见变化，并持续多久？", options: ["今年内并长期稳定", "三个月内并稳定一年", "时间可以弹性，结果需要持续"] },
    quality: { label: "质", name: "质量底线", prompt: "在你看重的条件里，哪一项对你最重要？", options: ["收入或数量", "质量与稳定", "地点与强度", "成长与长期价值"] },
    path: { label: "路", name: "真实发生", prompt: "哪一种实现方式会让你感到安心，也愿意接受？", options: ["合法正当的现实途径", "凭真实能力与行动", "机会真实存在并有效"] },
    cost: { label: "价", name: "健康安全", prompt: "为了实现这个愿望，你希望守住哪些不被牺牲的边界？", options: ["健康与安全", "合法与正当", "自由与重要关系", "以上都要守住"] },
    agency: { label: "权", name: "双方自愿", prompt: "如果愿望涉及他人，怎样的状态会让双方都感到被尊重？", options: ["双方自愿", "坦诚与尊重", "任何一方都可退出", "以上都重要"] }
  };

  const categoryQuestionBank = {
    wealth: {
      intent: ["这笔财富真正到来后，你最希望生活先发生哪种变化？", ["经济压力减轻", "拥有更多选择", "家人生活改善", "长期计划更踏实"], "例如：可以安心完成一项重要计划"],
      outcome: ["对你来说，怎样才算真正获得了这笔财富？", ["实际到账并可支配", "税费后达到目标金额", "稳定增加可用资产"], "写下你心中可确认的结果"],
      time: ["你希望在怎样的时间节奏里看见这份改变？", ["今年内逐步实现", "三年内稳定积累", "时间可以弹性，但结果要持续"], "例如：两年内实现，并稳定保持"],
      path: ["哪种获得方式会让你真正安心地接住这笔财富？", ["合法收入与经营所得", "正规投资或资产增值", "合法赠与、奖金或中奖", "其他正当来源"], "写下你能够安心接受的来源"],
      cost: ["在财富增加的同时，你最希望哪些生活边界依然被照顾？", ["健康与安全", "合法与自由", "家人与重要关系", "以上都要兼顾"], "写下你希望一起守住的事"],
      quality: ["除了金额，你还希望这份财富具有什么特征？", ["真正可支配", "来源清楚稳妥", "能够长期保有", "不伴随沉重债务"], "例如：可以安心使用，并长期保有"]
    },
    study: {
      intent: ["这次学习目标实现后，你最希望它为你带来什么？", ["更多升学选择", "能力得到证明", "进入理想方向", "对未来更有信心"], "例如：获得进入目标专业的机会"],
      outcome: ["关于这次考试或申请，哪种结果最接近你的真实期待？", ["按计划参加并顺利通过", "成绩达到目标", "获得真实有效的录取或资格", "结果能用于后续计划"], "例如：通过本次考试并取得有效证书"],
      time: ["你希望这次学习成果在什么时间范围内落定？", ["本次考试周期内", "今年内得到结果", "按官方流程如期完成", "时间可调整，但成果要持续有效"], "例如：今年九月前得到有效结果"],
      path: ["回看这段学习过程，你希望自己主要凭什么走到理想结果？", ["扎实准备与真实能力", "稳定发挥与合理支持", "正规流程与有效机会"], "写下你认可、也愿意实践的方式"],
      cost: ["在努力靠近目标时，哪种状态也值得被好好照顾？", ["睡眠与身体状态", "情绪稳定", "学习和生活节奏", "诚信与规则"], "写下你希望保留的生活状态"],
      quality: ["除了完成目标，什么会让这次成果对你更有意义？", ["成绩达到预期", "录取或资格持续有效", "专业方向适合自己", "能用于下一步计划"], "例如：结果能支持后续升学申请"]
    },
    career: {
      intent: ["如果工作朝理想方向变化，你最希望生活中先改善什么？", ["收入更安心", "成长更清晰", "时间更自主", "工作更有意义"], "例如：收入提高，同时保有生活时间"],
      outcome: ["怎样的职业变化会让你真切感到这件事已经发生？", ["收入和职责同步提升", "获得合适的新机会", "工作状态实质改善", "事业收益由我实际获得"], "写下你能在现实中观察到的变化"],
      time: ["你希望在怎样的时间节奏里看到职业变化？", ["三个月内出现机会", "今年内稳定落定", "逐步改善并长期保持"], "例如：半年内获得并稳定适应新岗位"],
      quality: ["这份工作或事业里，哪项条件最值得优先照顾？", ["薪酬与保障", "成长与权限", "地点与工作强度", "稳定与长期价值"], "例如：收入提升，工作强度仍可持续"],
      path: ["哪种发展方式既符合你的期待，也让你感到踏实？", ["凭能力获得晋升", "通过正规招聘入职", "靠真实业务创造收益", "在合规合作中成长"], "写下你认可的职业发展方式"],
      cost: ["事业向前时，你希望哪些部分不被落下？", ["身体与睡眠", "家人和重要关系", "自由与生活时间", "合法与职业信誉"], "写下你想同时守住的生活部分"]
    },
    relationship: {
      person: ["你期待建立的，是与怎样一位明确的人之间的关系？", ["心中所指的那个人", "符合我取向的合适对象", "彼此了解后共同选择的人"], "无需姓名，描述关系身份即可"],
      intent: ["如果这段关系健康地发展，你最希望从中感受到什么？", ["安心与陪伴", "理解与尊重", "稳定与承诺", "共同成长"], "写下你最看重的关系体验"],
      outcome: ["怎样的相处状态，会让你觉得这段关系真正符合心意？", ["双方明确选择彼此", "坦诚稳定地交往", "关系走向共同期待", "彼此生活都变得更好"], "例如：双方自愿确认并稳定经营关系"],
      time: ["你希望这段关系以怎样的节奏自然发展？", ["先充分了解再确认", "在合适时间稳定下来", "不限定日期，重视持续与真诚"], "写下让你感到舒适的关系节奏"],
      quality: ["在你向往的关系里，哪种品质最重要？", ["尊重与坦诚", "稳定与责任", "亲密与边界", "共同成长"], "写下你最希望双方共同拥有的品质"],
      agency: ["这段关系如何发展，才会让双方的选择都被尊重？", ["双方自愿靠近", "坦诚表达并共同决定", "任何一方都保有选择", "以上都重要"], "写下你理解的相互尊重"]
    },
    health: {
      intent: ["当身心状态改善后，你最希望重新拥有哪种生活体验？", ["精力更充足", "行动更自由", "情绪更稳定", "生活更有掌控感"], "例如：能够有精力完成日常工作"],
      outcome: ["哪些真实变化会让你感到健康正在改善？", ["日常感受明显改善", "客观指标趋于健康", "生活功能逐步恢复", "状态稳定并能持续"], "写下你希望观察到的具体变化"],
      time: ["你希望以怎样的节奏看到并保持这些变化？", ["循序渐进地改善", "近期看到变化并长期保持", "按专业建议设定节奏"], "例如：半年内逐步改善，并稳定保持"],
      quality: ["健康改善过程中，你最看重哪一方面？", ["安全与可持续", "身体和心理都被照顾", "适合自己的生活节奏", "有可靠的专业依据"], "写下你最在意的健康状态"],
      path: ["哪种改善方式会让你感到安全，也愿意长期坚持？", ["规律生活与适度运动", "可靠的专业支持", "循序渐进的习惯调整", "多种安全方式结合"], "写下适合你的安全方式"],
      cost: ["在追求变化时，你希望身体和生活受到怎样的保护？", ["不采用极端方法", "不以伤病换取指标", "兼顾心理与身体安全", "尊重专业建议和自身感受"], "写下你希望守住的健康边界"]
    },
    grief: {
      intent: ["想到这位重要的人，此刻你最想留住哪一部分连接？", ["对方给予我的爱", "共同拥有的回忆", "对方教给我的事", "还没说完的话"], "写下你最舍不得失去的那部分连接"],
      outcome: ["如果把这份思念轻轻放回现实，哪种方式最接近你现在的需要？", ["保存共同回忆", "完成一次认真告别", "延续对方重视的事", "与家人共同纪念"], "写下一件现实中可以承接思念的事"],
      cost: ["此刻，哪一种支持会让你更有力量面对这份思念？", ["家人的陪伴", "朋友的倾听", "独处纪念的空间", "必要时的专业支持"], "写下现在最适合你的支持方式"]
    }
  };

  function designQuestion(text, category, axis) {
    const item = categoryQuestionBank[category]?.[axis];
    if (!item) return { prompt: axisMeta[axis].prompt, options: axisMeta[axis].options, customPlaceholder: "也可以用自己的话写下答案" };
    const [prompt, options, customPlaceholder] = item;
    if (category === "grief") {
      const subject = text.match(/奶奶|爷爷|外婆|外公|姥姥|姥爷|爸爸|妈妈|父亲|母亲|伴侣|爱人|朋友|亲人|宠物/)?.[0] || "这位重要的人";
      return { prompt: prompt.replace("这位重要的人", subject), options: options.map((option) => option.replace("对方", subject)), customPlaceholder };
    }
    const amount = text.match(/\d+(?:\.\d+)?\s*(?:万|亿)?(?:元|人民币)?/)?.[0];
    if (category === "wealth" && amount && axis === "outcome") {
      return {
        prompt: `当你说“${amount}”时，怎样的现实结果才算真正实现？`,
        options: [`${amount}实际到账并可支配`, `税费后仍达到${amount}`, `可用资产增加${amount}`],
        customPlaceholder
      };
    }
    return { prompt, options, customPlaceholder };
  }

  const api = window.WishLintAPI;
  const runtimeConfig = window.WISHLINT_CONFIG || {};
  const state = { wish: "", category: "general", audit: null, answers: {}, result: null, transport: "local" };
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const views = { input: $("#inputView"), audit: $("#auditView"), result: $("#resultView") };
  const wishInput = $("#wishInput");
  const finalPrayer = $("#finalPrayer");
  let toastTimer;

  function apiConfigured() {
    return Boolean(api && api.isConfigured());
  }

  function canFallback(error) {
    return runtimeConfig.fallbackToLocal !== false && (!error?.status || error.status >= 500);
  }

  function setBusy(button, busy, busyLabel, idleLabel) {
    button.classList.toggle("busy", busy);
    button.disabled = busy;
    button.setAttribute("aria-busy", String(busy));
    const label = button.querySelector("span:first-child");
    if (label) label.textContent = busy ? busyLabel : idleLabel;
  }

  function updateRuntimeInfo() {
    const connected = apiConfigured();
    const badge = $("#runtimeBadge");
    badge.textContent = connected ? "API 已配置" : "API 待配置 · 本地规则";
    badge.classList.toggle("connected", connected);
    $("#archiveMode").textContent = connected
      ? (runtimeConfig.remoteArchive === true ? "档案由已配置的 WishLint API 返回。" : "愿文只保存在当前浏览器中，不会上传到 Vercel。")
      : "只保存在当前浏览器的 localStorage 中，不会上传。";
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2400);
  }

  function showView(name) {
    Object.entries(views).forEach(([key, node]) => {
      node.hidden = key !== name;
      node.classList.toggle("active", key === name);
    });
    const order = ["input", "audit", "result"];
    const current = order.indexOf(name);
    $$('[data-progress]').forEach((item, index) => {
      item.classList.toggle("active", index === current);
      item.classList.toggle("done", index < current);
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function categoryOf(text) {
    if (/(去世|离世|过世|亡故|逝世|逝去|已故|复活|活过来|死而复生|重新活)/.test(text)) return "grief";
    if (/(男友|女友|对象|姻缘|恋爱|前任|桃花|结婚|婚姻|伴侣|另一半|复合)/.test(text)) return "relationship";
    if (/(考试|考上|上岸|录取|资格|证书|985|211|分数|升学|挂科|大学|名校)/i.test(text)) return "study";
    if (/(工作|职业|事业|职位|升职|晋升|加薪|公司|生意|项目|offer|入职|订单|业绩)/i.test(text)) return "career";
    if (/(健康|身体|减肥|暴瘦|体重|生病|平安|睡眠)/.test(text)) return "health";
    if (/(钱|财|收入|月入|薪资|工资|暴富|发财|资产|中.{0,3}\d+(?:\.\d+)?\s*(?:万|亿)|\d+(?:\.\d+)?\s*(?:万|亿)?元)/.test(text)) return "wealth";
    return "general";
  }

  function addRisk(map, axis, level, reason) {
    const current = map.get(axis);
    if (!current || levelRank[level] > levelRank[current.level]) map.set(axis, { axis, level, reason });
  }

  function buildAudit(text) {
    const category = categoryOf(text);
    const risks = new Map();
    addRisk(risks, "outcome", /好|顺利|成功|幸福|暴富|高升|上985/.test(text) ? "high" : "medium", "字面结果可能与真正想要的现实状态不一致。");
    if (category !== "grief" && !/(今年|明年|本月|月底|年底|\d{4}年|\d+个月|长期|持续)/.test(text)) addRisk(risks, "time", "medium", "没有说明何时实现，或需要保持多久。");
    if (category === "wealth") {
      addRisk(risks, "intent", "high", "财富背后真正想改善的生活状态还没有锁定。");
      addRisk(risks, "path", "high", "收入来源与实际获得方式尚未限定。");
      addRisk(risks, "cost", "high", "没有排除伤病、事故、违法或失去自由等代价。");
    } else if (category === "study") {
      addRisk(risks, "path", "high", "考试或录取必须真实有效地发生，不能靠取消或失效满足。");
      addRisk(risks, "quality", "medium", "成绩、学校、专业或资格标准仍然模糊。");
      addRisk(risks, "cost", "medium", "需要排除作弊和严重损害健康的实现方式。");
    } else if (category === "career") {
      addRisk(risks, "intent", "high", "事业、收入、成长和闲暇可能不是同一个目标。");
      addRisk(risks, "quality", "high", "职位、薪酬、地点、强度和成长尚未锁定。");
      addRisk(risks, "cost", "medium", "没有排除无休止加班或牺牲健康关系的代价。");
    } else if (category === "relationship") {
      addRisk(risks, "person", "high", "对象、身份连续性或关系角色可能被偷换。");
      addRisk(risks, "agency", "high", "关系结果必须建立在双方自愿和尊重上。");
      addRisk(risks, "quality", "high", "尊重、坦诚、稳定等关系质量尚未说明。");
    } else if (category === "health") {
      addRisk(risks, "path", "high", "健康变化不能通过生病、受伤或极端方法实现。");
      addRisk(risks, "cost", "high", "身体与心理安全必须成为硬边界。");
      addRisk(risks, "time", "medium", "健康状态需要持续，而不是短暂成立。");
    } else if (category === "grief") {
      addRisk(risks, "outcome", "high", "这份愿望承载着真实的思念，但文字不能改变已经发生的离别。需要找到能在现实中承接这份心愿的方式。");
      addRisk(risks, "intent", "high", "需要温柔地确认，你此刻最想留住的是陪伴、回忆、未说完的话，还是对方留下的影响。");
      addRisk(risks, "cost", "medium", "回应这份思念时，应照顾当下的情绪承受度，并保留获得陪伴与支持的空间。");
    } else {
      addRisk(risks, "path", "medium", "实现方式仍可能绕开真正想要的事件。");
      addRisk(risks, "cost", "medium", "尚未排除违背健康、安全或他人权益的代价。");
    }
    if (/(他|她|男友|女友|对象|前任|朋友|家人|老板|公司|团队)/.test(text)) addRisk(risks, "person", "high", "涉及他人时，需要锁定身份、关系和真正受益者。");
    const riskItems = [...risks.values()].sort((a, b) => levelRank[b.level] - levelRank[a.level]).slice(0, 5);
    const content = {
      wealth: { intent: "希望获得真正可支配、来源正当并能改善生活的财富与安全感。", scenarios: ["钱确实来了，却来自事故赔偿或一笔无法安心使用的钱。", "收入数字变大了，但全部靠透支健康和时间换来。", "财富落在相关的人或公司手里，你本人没有真正受益。"] },
      study: { intent: "希望目标考试或录取真实有效地发生，并凭自己的能力取得想要的结果。", scenarios: ["确实“上了985”，但只是遇到一个含985的编号。", "所有考试都没挂，因为原定考试被取消了。", "资格顺利通过，却很快失效或无法用于真正目标。"] },
      career: { intent: "希望事业带来实质的收入、成长与更可持续的生活。", scenarios: ["职位名称升级了，薪酬、权限和成长却没有变化。", "事业突然很忙，真正想要的收入和生活并未改善。", "公司生意兴隆，真正获益的只有老板。"] },
      relationship: { intent: "希望获得对象明确、双方自愿且健康稳定的关系。", scenarios: ["对方出现了，却不是你心中所指的那个人。", "关系建立了，但没有双方自愿、尊重和稳定。", "某项条件满足了，关系对象却被换掉。"] },
      health: { intent: "希望身心状态通过安全方式得到真实、持续的改善。", scenarios: ["体重下降了，却是因为生病、受伤或无法正常进食。", "某一小段时间没有不适，之后健康问题立刻回来。", "表面指标变好，却牺牲了身体或心理状态。"] },
      grief: { intent: "希望重要的人仍能陪伴自己，也希望这份爱、思念与未完成的连接被温柔承接。", scenarios: ["把不可逆的离别写成可以被文字保证改变，可能忽略了这份思念真正需要被承接的方式。", "只要求重要的人回来，可能让未说完的话和当下需要的支持继续无处安放。"] },
      general: { intent: `希望“${text.slice(0, 26)}${text.length > 26 ? "…" : ""}”按真实本意在现实中发生。`, scenarios: ["字面关键词出现了，现实生活却没有实质改善。", "愿望短暂成立，随后立刻失效。", "结果实现了，但受益人、路径或代价不是你的本意。"] }
    }[category];
    return {
      category,
      intentSummary: content.intent,
      riskItems: riskItems.map((item) => ({ ...item, label: axisMeta[item.axis].label })),
      adjustmentScenarios: content.scenarios,
      questions: (category === "grief"
        ? ["intent", "outcome", "cost"].map((axis) => riskItems.find((item) => item.axis === axis)).filter(Boolean)
        : riskItems.filter((item) => item.level !== "low").slice(0, 3)).map((item, index) => ({
        id: `q${index + 1}`,
        axis: item.axis,
        ...designQuestion(text, category, item.axis),
        allowCustom: true
      })),
      continuationToken: `local_${Date.now()}`,
      engineMode: "rules"
    };
  }

  function normalizeAudit(raw, text) {
    if (!raw || typeof raw.intentSummary !== "string") throw new Error("审愿 API 返回的数据格式不正确。");
    const supportedCategories = new Set(["wealth", "study", "career", "relationship", "health", "grief", "general"]);
    return {
      ...raw,
      category: supportedCategories.has(raw.category) ? raw.category : categoryOf(text),
      riskItems: Array.isArray(raw.riskItems) ? raw.riskItems.filter((item) => axisMeta[item.axis]).slice(0, 5) : [],
      adjustmentScenarios: Array.isArray(raw.adjustmentScenarios) ? raw.adjustmentScenarios.slice(0, 3) : [],
      questions: Array.isArray(raw.questions) ? raw.questions.filter((item) => axisMeta[item.axis]).slice(0, 3) : []
    };
  }

  function normalizeResult(raw) {
    if (!raw || typeof raw.finalPrayer !== "string" || raw.finalPrayer.trim().length < 20) throw new Error("封愿 API 返回的数据格式不正确。");
    return {
      ...raw,
      finalPrayer: raw.finalPrayer.trim(),
      lockedSafeguards: Array.isArray(raw.lockedSafeguards) ? raw.lockedSafeguards.slice(0, 6) : [],
      residualRisks: Array.isArray(raw.residualRisks) ? raw.residualRisks.slice(0, 3) : []
    };
  }

  function renderAudit() {
    $("#intentSummary").textContent = state.audit.intentSummary;
    const riskList = $("#riskList");
    riskList.replaceChildren();
    state.audit.riskItems.forEach((risk) => {
      const row = el("div", "risk-row");
      row.append(el("span", "axis-box", axisMeta[risk.axis].label));
      const copy = el("div");
      copy.append(el("b", "", axisMeta[risk.axis].name), el("p", "", risk.reason));
      row.append(copy, el("span", `risk-level ${risk.level}`, risk.level === "high" ? "高风险" : "中风险"));
      riskList.append(row);
    });
    const questionList = $("#questionList");
    questionList.replaceChildren();
    state.answers = {};
    state.audit.questions.forEach((question, index) => {
      const meta = axisMeta[question.axis] || axisMeta.outcome;
      const answerKey = question.id || `q${index + 1}`;
      const card = el("article", "question-card");
      card.append(el("div", "question-number", String(index + 1).padStart(2, "0")));
      const body = el("div");
      body.append(el("h4", "", question.prompt || meta.prompt));
      const options = el("div", "answer-options");
      (question.options?.length ? question.options : meta.options).forEach((option) => {
        const button = el("button", "answer-chip", option);
        button.type = "button";
        button.addEventListener("click", () => {
          options.querySelectorAll(".answer-chip").forEach((node) => node.classList.remove("selected"));
          button.classList.add("selected");
          custom.value = "";
          state.answers[answerKey] = option;
          updateQuestionProgress();
        });
        options.append(button);
      });
      const custom = el("input", "custom-answer");
      custom.type = "text";
      custom.maxLength = 100;
      custom.placeholder = question.customPlaceholder || "也可以用自己的话写下答案";
      custom.setAttribute("aria-label", `${question.prompt || meta.prompt}的自定义答案`);
      custom.addEventListener("input", () => {
        options.querySelectorAll(".answer-chip").forEach((node) => node.classList.remove("selected"));
        state.answers[answerKey] = custom.value.trim();
        updateQuestionProgress();
      });
      body.append(options, custom);
      card.append(body);
      questionList.append(card);
    });
    $("#questionCount").textContent = `${state.audit.questions.length} / 3`;
    updateQuestionProgress();
  }

  function updateQuestionProgress() {
    const answered = state.audit ? state.audit.questions.every((question, index) => String(state.answers[question.id || `q${index + 1}`] || "").trim()) : false;
    $("#compileButton").disabled = !answered;
  }

  function naturalAnswerClause(axis, value, category) {
    const exact = {
      "达到明确结果": "",
      "生活状态实质改善": "，并切实改善我的生活",
      "指定事件真实发生": "，让所指的事情真实发生",
      "今年内并长期稳定": "，在今年内发生并长期保持稳定",
      "三个月内并稳定一年": "，在三个月内发生并稳定维持一年",
      "时间可以弹性，结果需要持续": "，在合适的时间发生并持续有效",
      "合法正当的现实途径": category === "wealth" ? "" : "，通过合法正当的现实途径",
      "凭真实能力与行动": category === "study" ? "" : "，凭真实能力和行动",
      "机会真实存在并有效": "，并有切实可用的机会作为基础",
      "健康与安全": "，同时守住健康与安全",
      "合法与正当": "，同时守住合法与正当",
      "自由与重要关系": "，同时守住自由与重要关系",
      "以上都要守住": "，同时守住健康、安全、自由、合法与重要关系",
      "以上都要兼顾": "，同时兼顾健康、安全、合法、自由与重要关系",
      "双方自愿": "，以双方自愿为前提",
      "坦诚与尊重": "，以坦诚和尊重为前提",
      "任何一方都可退出": "，并尊重任何一方退出的选择",
      "以上都重要": "，以双方自愿、坦诚、尊重和可退出为前提"
    };
    if (Object.prototype.hasOwnProperty.call(exact, value)) return exact[value];
    const fallbacks = {
      person: category === "relationship" ? `，关系对象是${value}` : `，并使${value}真正受益`,
      intent: `，为我带来${value}`,
      outcome: `，最终${value}`,
      time: `，在${value}`,
      quality: `，同时兼顾${value}`,
      path: `，通过${value}`,
      cost: `，同时守住${value}`,
      agency: `，以${value}为前提`
    };
    return fallbacks[axis] || "";
  }

  function compileLocalResult() {
    const questionMap = new Map((state.audit.questions || []).map((question) => [question.id, question]));
    const answerClauses = Object.entries(state.answers).map(([questionId, value]) => {
      const axis = questionMap.get(questionId)?.axis;
      return naturalAnswerClause(axis, value, state.category);
    }).filter(Boolean);
    const detail = answerClauses.join("");
    const amount = state.wish.match(/\d+(?:\.\d+)?\s*(?:万|亿)?(?:元|人民币)?/)?.[0];
    const wealthGoal = amount ? `获得并安心拥有、支配${amount}` : "获得真正由我安心拥有和支配、足以改善生活的稳定财富";
    const studyGoal = /(资格|证书)/.test(state.wish)
      ? "我所期待的资格或证书"
      : /(录取|考上|上岸|升学|大学|学校|985|211)/i.test(state.wish)
        ? "我所期待的录取结果"
        : "我所期待的考试";
    const griefSubject = state.wish.match(/奶奶|爷爷|外婆|外公|姥姥|姥爷|爸爸|妈妈|父亲|母亲|伴侣|爱人|朋友|亲人|宠物/)?.[0] || "这位重要的人";
    const griefAnswers = new Map(Object.entries(state.answers).map(([questionId, value]) => [questionMap.get(questionId)?.axis, value]));
    const griefConnection = griefAnswers.get("intent") || `${griefSubject}留下的爱与记忆`;
    const griefAction = griefAnswers.get("outcome") || "适合自己的纪念方式";
    const griefSupport = griefAnswers.get("cost") || "可信任的陪伴与支持";
    const prayer = {
      wealth: `愿我在合适的时间里，通过合法、正当且不会伤害自己和他人的方式，${wealthGoal}${detail}。这份财富不以健康、安全、自由和重要关系为代价，并能持续为生活带来从容。`,
      study: `愿${studyGoal}按计划真实有效地发生，我凭真实能力和诚实行动取得理想结果${detail}。这份成果持续有效，真正服务于我的学习与成长，也不以透支身心为代价。`,
      career: `愿我在适合自己的职业方向上获得实质的成长与回报${detail}。职位、收入、职责和长期价值彼此匹配，机会通过正当途径来到我身边，让我在健康、安全和生活仍被照顾的前提下稳步前行。`,
      relationship: `愿我与心中明确所指的人，在双方自愿、坦诚、尊重并都愿意为关系负责的前提下，走向真正期待的健康关系${detail}。这份联结不靠控制、误认或牺牲任何一方，而能稳定地滋养彼此。`,
      health: `愿我的身心状态通过安全、科学且适合自己的方式得到真实而持续的改善${detail}。这份改变建立在正常生活、合理照顾和必要的专业帮助之上，不以伤病、极端方法或新的健康代价换取表面结果。`,
      grief: `愿我能温柔安放对${griefSubject}的思念，留住${griefConnection}，并通过${griefAction}延续这份连接。面对无法改变的离别，也愿我得到${griefSupport}，按自己的节奏慢慢走过。`,
      general: `愿“${state.wish.slice(0, 42)}${state.wish.length > 42 ? "…" : ""}”按我真正期待的含义在现实中清楚发生${detail}。它经由正当、平和且适合我的方式到来，不以健康、安全、自由、重要关系或他人权益为代价，也让我有能力从容承接。`
    }[state.category];
    const safeguards = [...new Set(["本人确认", "现实结果", ...state.audit.riskItems.map((risk) => axisMeta[risk.axis].name)])].slice(0, 6);
    return {
      finalPrayer: prayer,
      lockedSafeguards: safeguards,
      residualRisks: [state.category === "grief" ? "文字无法让逝去的人回来，但可以帮助承接思念、保存连接并寻找支持。" : "现实仍有不可控因素，文字只能帮助澄清意图，不能保证结果。"],
      verificationStatus: "needs_judgment",
      resultToken: `local_${Date.now()}`,
      engineMode: "rules"
    };
  }

  function renderResult(result) {
    state.result = result;
    finalPrayer.value = result.finalPrayer;
    $("#prayerLength").textContent = result.finalPrayer.length;
    const list = $("#safeguardList");
    list.replaceChildren(...(result.lockedSafeguards || []).map((item) => el("span", "safeguard-tag", item)));
    const residual = result.residualRisks?.[0] || "现实仍有不可控因素，文字只能帮助澄清意图，不能保证结果。";
    $(".residual p").textContent = residual;
    $(".verified-mark").textContent = result.verificationStatus === "repaired" ? "已修正" : "已观照";
  }

  function sensitiveInfo(text) {
    return /(?<!\d)1[3-9]\d{9}(?!\d)|(?<!\d)\d{17}[\dXx](?!\d)|(?<!\d)\d{16,19}(?!\d)|(住址|家庭地址|家住|门牌号).{0,40}(路|街|巷|弄|号|室)/.test(text);
  }

  function getArchive() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); } catch { return []; }
  }

  async function loadArchive() {
    if (!apiConfigured() || runtimeConfig.remoteArchive !== true) return getArchive();
    try {
      const result = await api.listWishes();
      return Array.isArray(result) ? result : [];
    } catch (error) {
      if (canFallback(error)) return getArchive();
      throw error;
    }
  }

  async function updateArchiveCount() {
    try { $("#archiveCount").textContent = (await loadArchive()).length; }
    catch { $("#archiveCount").textContent = "—"; }
  }

  async function renderArchive() {
    const list = $("#archiveList");
    list.replaceChildren(el("div", "archive-empty", "正在调取档案……"));
    let wishes;
    try { wishes = await loadArchive(); }
    catch (error) {
      list.replaceChildren(el("div", "archive-empty", error.message || "档案读取失败。"));
      return;
    }
    list.replaceChildren();
    if (!wishes.length) {
      list.append(el("div", "archive-empty", "还没有正式封存的愿望。"));
      return;
    }
    wishes.forEach((wish) => {
      const item = el("article", "archive-item");
      const actions = el("div");
      actions.append(el("time", "", new Date(wish.createdAt).toLocaleString("zh-CN")));
      const remove = el("button", "", "删除");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        remove.disabled = true;
        try {
          if (apiConfigured() && !String(wish.id).startsWith("web_")) await api.deleteWish(wish.id);
          else localStorage.setItem(STORAGE_KEY, JSON.stringify(getArchive().filter((entry) => entry.id !== wish.id)));
          await renderArchive();
          await updateArchiveCount();
        } catch (error) {
          remove.disabled = false;
          showToast(error.message || "删除失败");
        }
      });
      actions.append(remove);
      item.append(actions, el("p", "", wish.finalPrayer || wish.prayer));
      list.append(item);
    });
  }

  function updateBlessingPreview() {
    const prayer = finalPrayer.value.trim();
    const plaque = $("#wishPlaque");
    $("#plaqueWish").textContent = prayer;
    plaque.classList.toggle("compact", prayer.length > 105 && prayer.length <= 165);
    plaque.classList.toggle("dense", prayer.length > 165);
  }

  function roundedRectPath(context, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + width, y, x + width, y + height, r);
    context.arcTo(x + width, y + height, x, y + height, r);
    context.arcTo(x, y + height, x, y, r);
    context.arcTo(x, y, x + width, y, r);
    context.closePath();
  }

  function wrapCanvasText(context, text, maxWidth) {
    const lines = [];
    let line = "";
    const cannotStartLine = /[，。！？；：、）》】」』”’]/;
    for (const char of Array.from(text)) {
      const candidate = line + char;
      if (line && context.measureText(candidate).width > maxWidth) {
        if (cannotStartLine.test(char)) {
          lines.push(candidate);
          line = "";
        } else {
          lines.push(line);
          line = char;
        }
      } else {
        line = candidate;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitCanvasPrayer(context, text, maxWidth, maxHeight) {
    for (let size = 46; size >= 27; size -= 1) {
      context.font = `${size}px "STKaiti", "KaiTi", serif`;
      const lines = wrapCanvasText(context, text, maxWidth);
      const lineHeight = size * 1.65;
      if (lines.length * lineHeight <= maxHeight) return { size, lines, lineHeight };
    }
    context.font = `27px "STKaiti", "KaiTi", serif`;
    return { size: 27, lines: wrapCanvasText(context, text, maxWidth), lineHeight: 42 };
  }

  function drawBlessingCard(prayer) {
    const canvas = $("#blessingCanvas");
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);

    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#43523d");
    background.addColorStop(.55, "#273b30");
    background.addColorStop(1, "#172822");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    context.save();
    context.globalAlpha = .13;
    context.fillStyle = "#f2dfad";
    context.font = '34px "STKaiti", "KaiTi", serif';
    const sutra = ["心无挂碍", "愿有所指", "清明安定", "念念分明"];
    sutra.forEach((line, index) => {
      context.save();
      context.translate(70 + index * 300, 270 + (index % 2) * 150);
      context.rotate(-.08 + index * .025);
      Array.from(line).forEach((char, charIndex) => context.fillText(char, 0, charIndex * 48));
      context.restore();
    });
    context.restore();

    context.save();
    context.strokeStyle = "#17110d";
    context.lineWidth = 54;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-40, 116);
    context.bezierCurveTo(250, 45, 675, 170, 1120, 64);
    context.stroke();
    context.restore();

    const plaqueX = 145;
    const plaqueY = 210;
    const plaqueWidth = 790;
    const plaqueHeight = 1030;
    const holeX = width / 2;
    const holeY = plaqueY + 45;

    context.save();
    const cord = context.createLinearGradient(430, 0, 650, 0);
    cord.addColorStop(0, "#771714");
    cord.addColorStop(.5, "#d44a35");
    cord.addColorStop(1, "#6a1110");
    context.strokeStyle = cord;
    context.lineWidth = 13;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(455, 70);
    context.quadraticCurveTo(490, 150, holeX, holeY);
    context.moveTo(625, 70);
    context.quadraticCurveTo(590, 150, holeX, holeY);
    context.stroke();
    context.restore();

    context.save();
    context.shadowColor = "rgba(10,7,5,.48)";
    context.shadowBlur = 45;
    context.shadowOffsetY = 28;
    const plaqueFill = context.createLinearGradient(plaqueX, plaqueY, plaqueX + plaqueWidth, plaqueY + plaqueHeight);
    plaqueFill.addColorStop(0, "#a34a34");
    plaqueFill.addColorStop(.52, "#7c2c24");
    plaqueFill.addColorStop(1, "#5e201b");
    roundedRectPath(context, plaqueX, plaqueY, plaqueWidth, plaqueHeight, 72);
    context.fillStyle = plaqueFill;
    context.fill();
    context.shadowColor = "transparent";
    context.lineWidth = 5;
    context.strokeStyle = "#d19a59";
    context.stroke();
    roundedRectPath(context, plaqueX + 26, plaqueY + 26, plaqueWidth - 52, plaqueHeight - 52, 55);
    context.lineWidth = 2;
    context.strokeStyle = "rgba(243,199,121,.72)";
    context.stroke();
    context.restore();

    context.save();
    context.beginPath();
    context.arc(holeX, holeY, 19, 0, Math.PI * 2);
    context.fillStyle = "#27130f";
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = "#d5a05c";
    context.stroke();
    context.restore();

    context.fillStyle = "#e7bc76";
    context.textAlign = "center";
    context.font = '25px Georgia, "STKaiti", serif';
    context.fillText("一  念  清  愿", width / 2, plaqueY + 125);
    context.strokeStyle = "rgba(232,184,105,.48)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(plaqueX + 115, plaqueY + 160);
    context.lineTo(plaqueX + plaqueWidth - 115, plaqueY + 160);
    context.stroke();

    const fitted = fitCanvasPrayer(context, prayer, plaqueWidth - 170, 700);
    context.font = `${fitted.size}px "STKaiti", "KaiTi", serif`;
    context.fillStyle = "#f8e8bd";
    context.textAlign = "center";
    context.textBaseline = "middle";
    const textTop = plaqueY + 215;
    fitted.lines.forEach((line, index) => context.fillText(line, width / 2, textTop + index * fitted.lineHeight));

    context.textBaseline = "alphabetic";
    context.textAlign = "left";
    context.fillStyle = "#d8ad6d";
    context.font = "18px Georgia, serif";
    context.fillText("AI 辅助整理 · 由用户确认", plaqueX + 72, plaqueY + plaqueHeight - 68);
    context.strokeStyle = "#d6a45e";
    context.strokeRect(plaqueX + plaqueWidth - 122, plaqueY + plaqueHeight - 118, 58, 58);
    context.textAlign = "center";
    context.fillStyle = "#e0b36c";
    context.font = '36px "STKaiti", "KaiTi", serif';
    context.fillText("愿", plaqueX + plaqueWidth - 93, plaqueY + plaqueHeight - 77);

    context.textAlign = "center";
    context.fillStyle = "rgba(241,224,183,.72)";
    context.font = "18px Georgia, serif";
    context.fillText("WISHLINT · 清愿", width / 2, 1352);
    context.font = '17px "STKaiti", "KaiTi", serif';
    context.fillText("文字澄清愿心，不承诺现实结果", width / 2, 1390);
    return canvas;
  }

  function canvasBlob(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("图片生成失败")), "image/png"));
  }

  wishInput.addEventListener("input", () => {
    $("#wishLength").textContent = wishInput.value.length;
    $("#auditButton").disabled = wishInput.value.trim().length < 2;
  });

  $("#wishForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const wish = wishInput.value.trim();
    if (sensitiveInfo(wish)) { showToast("请先删除手机号、身份证、银行卡或详细住址"); return; }
    const button = $("#auditButton");
    setBusy(button, true, "正在静心观愿", "静心观愿");
    state.wish = wish;
    try {
      if (apiConfigured()) {
        try {
          state.audit = normalizeAudit(await api.auditWish(wish), wish);
          state.transport = "api";
        } catch (error) {
          if (!canFallback(error)) throw error;
          state.audit = buildAudit(wish);
          state.transport = "local";
          showToast("API 暂时不可用，已切换到本地规则");
        }
      } else {
        state.audit = buildAudit(wish);
        state.transport = "local";
      }
      state.category = state.audit.category;
      renderAudit();
      showView("audit");
    } catch (error) {
      showToast(error.message || "审愿没有完成，请稍后重试");
    } finally {
      setBusy(button, false, "正在静心观愿", "静心观愿");
      button.disabled = wishInput.value.trim().length < 2;
    }
  });

  $("#questionForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    if ($("#compileButton").disabled) return;
    const button = $("#compileButton");
    const answers = state.audit.questions.map((question, index) => ({
      questionId: question.id || `q${index + 1}`,
      value: state.answers[question.id || `q${index + 1}`]
    }));
    setBusy(button, true, "正在生成并观照", "愿心已明，生成愿文");
    try {
      let result;
      if (state.transport === "api") {
        try {
          result = normalizeResult(await api.finalizeWish(state.audit.continuationToken, answers));
        } catch (error) {
          if (!canFallback(error)) throw error;
          result = compileLocalResult();
          state.transport = "local";
          showToast("API 暂时不可用，已用本地规则生成");
        }
      } else {
        result = compileLocalResult();
      }
      renderResult(result);
      showView("result");
    } catch (error) {
      showToast(error.message || "封愿没有完成，请稍后重试");
    } finally {
      setBusy(button, false, "正在生成并观照", "愿心已明，生成愿文");
      updateQuestionProgress();
    }
  });

  $$(".example-chip").forEach((button) => button.addEventListener("click", () => {
    wishInput.value = button.textContent;
    wishInput.dispatchEvent(new Event("input"));
    wishInput.focus();
  }));

  finalPrayer.addEventListener("input", () => {
    $("#prayerLength").textContent = finalPrayer.value.length;
    if ($("#blessingDialog").open) updateBlessingPreview();
  });
  $("#backToInput").addEventListener("click", () => showView("input"));
  $("#brandHome").addEventListener("click", (event) => { event.preventDefault(); showView("input"); });
  $("#startOver").addEventListener("click", () => {
    wishInput.value = "";
    wishInput.dispatchEvent(new Event("input"));
    state.wish = ""; state.audit = null; state.answers = {}; state.result = null; state.transport = "local";
    showView("input");
    wishInput.focus();
  });
  $("#copyWish").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(finalPrayer.value); showToast("祈愿文已复制"); }
    catch { finalPrayer.select(); document.execCommand("copy"); showToast("祈愿文已复制"); }
  });
  $("#saveWish").addEventListener("click", async () => {
    const prayer = finalPrayer.value.trim();
    if (prayer.length < 20) { showToast("祈愿文还不够完整"); return; }
    const button = $("#saveWish");
    setBusy(button, true, "正在收藏", "确认并收藏");
    try {
      if (state.transport === "api" && runtimeConfig.remoteArchive === true) {
        await api.confirmWish(state.result.resultToken, prayer);
        showToast("已经收入 API 私密档案");
      } else {
        const wishes = getArchive();
        wishes.unshift({ id: `web_${Date.now()}`, prayer, safeguards: state.result.lockedSafeguards, createdAt: new Date().toISOString() });
        localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes.slice(0, 50)));
        showToast("已经收入当前浏览器的私密档案");
      }
      await updateArchiveCount();
    } catch (error) {
      showToast(error.message || "封存失败，请稍后重试");
    } finally {
      setBusy(button, false, "正在收藏", "确认并收藏");
    }
  });

  const blessingDialog = $("#blessingDialog");
  $("#makeBlessingCard").addEventListener("click", () => {
    if (finalPrayer.value.trim().length < 20) { showToast("祈愿文还不够完整"); return; }
    updateBlessingPreview();
    blessingDialog.showModal();
    const hanger = $("#plaqueHanger");
    const stage = blessingDialog.querySelector(".blessing-stage");
    hanger.classList.remove("is-hanging");
    stage.classList.remove("wind-active");
    void hanger.offsetWidth;
    hanger.classList.add("is-hanging");
    stage.classList.add("wind-active");
  });
  $("#closeBlessing").addEventListener("click", () => blessingDialog.close());
  $("#dismissBlessing").addEventListener("click", () => blessingDialog.close());
  blessingDialog.addEventListener("click", (event) => { if (event.target === blessingDialog) blessingDialog.close(); });
  $("#downloadBlessing").addEventListener("click", async () => {
    const button = $("#downloadBlessing");
    setBusy(button, true, "正在刻写祈福牌", "保存祈福牌");
    try {
      const canvas = drawBlessingCard(finalPrayer.value.trim());
      const blob = await canvasBlob(canvas);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `WishLint-祈福牌-${new Date().toISOString().slice(0, 10)}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast("祈福牌已经生成");
    } catch (error) {
      showToast(error.message || "祈福牌生成失败");
    } finally {
      setBusy(button, false, "正在刻写祈福牌", "保存祈福牌");
    }
  });

  const archiveDialog = $("#archiveDialog");
  $("#openArchive").addEventListener("click", () => { archiveDialog.showModal(); void renderArchive(); });
  $("#closeArchive").addEventListener("click", () => archiveDialog.close());
  archiveDialog.addEventListener("click", (event) => { if (event.target === archiveDialog) archiveDialog.close(); });

  updateRuntimeInfo();
  void updateArchiveCount();
})();
