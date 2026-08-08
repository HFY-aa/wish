const AXIS_META = {
  person: { label: "人", safeguard: "主体锁定" },
  intent: { label: "意", safeguard: "真实意图" },
  outcome: { label: "事", safeguard: "现实结果" },
  time: { label: "时", safeguard: "时间范围" },
  quality: { label: "质", safeguard: "质量底线" },
  path: { label: "路", safeguard: "真实发生" },
  cost: { label: "价", safeguard: "健康安全" },
  agency: { label: "权", safeguard: "双方自愿" }
};

const LEVEL_SCORE = { high: 3, medium: 2, low: 1 };

function addRisk(map, axis, level, reason) {
  const current = map.get(axis);
  if (!current || LEVEL_SCORE[level] > LEVEL_SCORE[current.level]) {
    map.set(axis, { axis, label: AXIS_META[axis].label, level, reason });
  }
}

function classify(text) {
  if (/(去世|离世|过世|亡故|逝世|逝去|已故|复活|活过来|死而复生|重新活)/.test(text)) return "grief";
  if (/(男友|女友|男朋友|女朋友|对象|姻缘|恋爱|前任|桃花|结婚|婚姻|爱我|复合|兵哥哥|伴侣|另一半|不合适的人|他.{0,6}(联系|回来|复合))/.test(text)) return "relationship";
  if (/(考试|考上|上岸|录取|资格|证书|从业证|985|211|分数|升学|挂科|一科都不挂|大学|名校|重点)/i.test(text)) return "study";
  if (/(工作|职业|事业|职位|升职|高升|晋升|升上去|管理员|加薪|公司|生意|项目|offer|入职|订单|团队|业绩)/i.test(text)) return "career";
  if (/(健康|身体|减肥|暴瘦|瘦|体重|掉.{0,3}斤|病|痘|平安|睡眠)/.test(text)) return "health";
  if (/(钱|财|收入|月入|薪资|工资|暴富|发财|资产|中.{0,3}\d+(?:\.\d+)?\s*(?:万|亿)|\d+(?:\.\d+)?\s*(?:万|亿)?元)/.test(text)) return "wealth";
  return "general";
}

function buildRisks(text) {
  const risks = new Map();
  const category = classify(text);
  addRisk(risks, "outcome", /好|顺利|成功|幸福|暴富|高升|上985|飞/.test(text) ? "high" : "medium", "字面结果可能与真正想要的现实状态不一致。");

  if (category !== "grief" && !/(今年|明年|本月|月底|年底|\d{4}年|\d+个月|长期|持续)/.test(text)) {
    addRisk(risks, "time", "medium", "没有说明何时实现或需要保持多久。");
  }
  if (category === "wealth") {
    addRisk(risks, "intent", "high", "需要确认财富背后真正想改善的生活状态。");
    addRisk(risks, "path", "high", "收入来源与实际获得方式尚未限定。");
    addRisk(risks, "cost", "high", "没有排除伤病、事故、违法或失去自由等代价。");
    addRisk(risks, "quality", "medium", "金额、可支配性和持续性仍然模糊。");
  }
  if (category === "study") {
    addRisk(risks, "path", /全过|都过|考上|上岸/.test(text) ? "high" : "medium", "必须由考试或录取真实有效地发生，不能靠取消或失效满足。");
    addRisk(risks, "quality", "medium", "学校、成绩、专业或资格的有效标准尚不明确。");
    addRisk(risks, "cost", "medium", "需要排除作弊和严重损害健康的实现方式。");
  }
  if (category === "career") {
    addRisk(risks, "intent", "high", "事业、收入、成长与闲暇可能不是同一个目标。");
    addRisk(risks, "quality", "high", "职位、薪酬、地点、强度和成长至少需要锁定一项。");
    addRisk(risks, "person", /公司|生意|男友|女友/.test(text) ? "high" : "medium", "需要确认最终实际受益的人。");
    addRisk(risks, "cost", "medium", "尚未排除无休止加班或牺牲健康关系的代价。");
  }
  if (category === "relationship") {
    addRisk(risks, "person", "high", "关系对象、身份连续性或关系角色可能被偷换。");
    addRisk(risks, "agency", "high", "关系结果必须建立在双方自愿和尊重的前提下。");
    addRisk(risks, "intent", "medium", "需要确认想要的是复合、陪伴、承诺还是健康关系本身。");
    addRisk(risks, "quality", "high", "尊重、坦诚、稳定等关系质量尚未说明。");
  }
  if (category === "health") {
    addRisk(risks, "path", "high", "健康或体重变化不能通过生病、受伤或无法进食来实现。");
    addRisk(risks, "cost", "high", "必须把身体和心理安全作为硬边界。");
    addRisk(risks, "time", "medium", "健康状态需要持续，而不只是某一小段时间成立。");
  }
  if (category === "grief") {
    addRisk(risks, "outcome", "high", "这份愿望承载着真实的思念，但文字不能改变已经发生的离别。需要找到能在现实中承接这份心愿的方式。");
    addRisk(risks, "intent", "high", "需要温柔地确认，你此刻最想留住的是陪伴、回忆、未说完的话，还是对方留下的影响。");
    addRisk(risks, "cost", "medium", "回应这份思念时，应照顾当下的情绪承受度，并保留获得陪伴与支持的空间。");
  }
  if (/(他|她|男友|女友|男朋友|女朋友|对象|前任|朋友|家人|老板|公司|团队)/.test(text)) {
    addRisk(risks, "person", "high", "涉及他人时需锁定身份、关系和真正受益者。");
  }
  if (/(爱我|听我的|离不开我|必须|控制|报复)/.test(text)) {
    addRisk(risks, "agency", "high", "不能用愿望替代他人的选择或同意。");
  }
  return [...risks.values()].sort((a, b) => LEVEL_SCORE[b.level] - LEVEL_SCORE[a.level]).slice(0, 5);
}

const QUESTION_BANK = {
  person: { prompt: "当这个愿望实现时，你最希望谁的生活因此变得更好？", options: ["我本人", "我与指定的人", "我的家人", "一个明确群体"] },
  intent: { prompt: "如果愿望成真，你最希望自己感受到什么？", options: ["经济安心", "成长与成就", "稳定关系", "健康与自由"] },
  outcome: { prompt: "怎样的现实结果才算真的实现？", options: ["达到明确结果", "生活状态实质改善", "指定事件真实发生"] },
  time: { prompt: "如果事情朝理想方向发展，你希望何时看见变化，并持续多久？", options: ["今年内并长期稳定", "三个月内并稳定一年", "时间可以弹性，结果需要持续"] },
  quality: { prompt: "在你看重的条件里，哪一项对你最重要？", options: ["收入或数量", "质量与稳定", "地点与强度", "成长与长期价值"] },
  path: { prompt: "哪一种实现方式会让你感到安心，也愿意接受？", options: ["合法正当的现实途径", "凭真实能力与行动", "机会真实存在并有效"] },
  cost: { prompt: "为了实现这个愿望，你希望守住哪些不被牺牲的边界？", options: ["健康与安全", "合法与正当", "自由与重要关系", "以上都要守住"] },
  agency: { prompt: "如果愿望涉及他人，怎样的状态会让双方都感到被尊重？", options: ["双方自愿", "坦诚与尊重", "任何一方都可退出", "以上都重要"] }
};

const CATEGORY_QUESTIONS = {
  wealth: {
    intent: { prompt: "这笔财富真正到来后，你最希望生活先发生哪种变化？", options: ["经济压力减轻", "拥有更多选择", "家人生活改善", "长期计划更踏实"], customPlaceholder: "例如：可以安心完成一项重要计划" },
    outcome: { prompt: "对你来说，怎样才算真正获得了这笔财富？", options: ["实际到账并可支配", "税费后达到目标金额", "稳定增加可用资产"], customPlaceholder: "写下你心中可确认的结果" },
    time: { prompt: "你希望在怎样的时间节奏里看见这份改变？", options: ["今年内逐步实现", "三年内稳定积累", "时间可以弹性，但结果要持续"], customPlaceholder: "例如：两年内实现，并稳定保持" },
    path: { prompt: "哪种获得方式会让你真正安心地接住这笔财富？", options: ["合法收入与经营所得", "正规投资或资产增值", "合法赠与、奖金或中奖", "其他正当来源"], customPlaceholder: "写下你能够安心接受的来源" },
    cost: { prompt: "在财富增加的同时，你最希望哪些生活边界依然被照顾？", options: ["健康与安全", "合法与自由", "家人与重要关系", "以上都要兼顾"], customPlaceholder: "写下你希望一起守住的事" },
    quality: { prompt: "除了金额，你还希望这份财富具有什么特征？", options: ["真正可支配", "来源清楚稳妥", "能够长期保有", "不伴随沉重债务"], customPlaceholder: "例如：可以安心使用，并长期保有" }
  },
  study: {
    intent: { prompt: "这次学习目标实现后，你最希望它为你带来什么？", options: ["更多升学选择", "能力得到证明", "进入理想方向", "对未来更有信心"], customPlaceholder: "例如：获得进入目标专业的机会" },
    outcome: { prompt: "关于这次考试或申请，哪种结果最接近你的真实期待？", options: ["按计划参加并顺利通过", "成绩达到目标", "获得真实有效的录取或资格", "结果能用于后续计划"], customPlaceholder: "例如：通过本次考试并取得有效证书" },
    time: { prompt: "你希望这次学习成果在什么时间范围内落定？", options: ["本次考试周期内", "今年内得到结果", "按官方流程如期完成", "时间可调整，但成果要持续有效"], customPlaceholder: "例如：今年九月前得到有效结果" },
    path: { prompt: "回看这段学习过程，你希望自己主要凭什么走到理想结果？", options: ["扎实准备与真实能力", "稳定发挥与合理支持", "正规流程与有效机会"], customPlaceholder: "写下你认可、也愿意实践的方式" },
    cost: { prompt: "在努力靠近目标时，哪种状态也值得被好好照顾？", options: ["睡眠与身体状态", "情绪稳定", "学习和生活节奏", "诚信与规则"], customPlaceholder: "写下你希望保留的生活状态" },
    quality: { prompt: "除了完成目标，什么会让这次成果对你更有意义？", options: ["成绩达到预期", "录取或资格持续有效", "专业方向适合自己", "能用于下一步计划"], customPlaceholder: "例如：结果能支持后续升学申请" }
  },
  career: {
    intent: { prompt: "如果工作朝理想方向变化，你最希望生活中先改善什么？", options: ["收入更安心", "成长更清晰", "时间更自主", "工作更有意义"], customPlaceholder: "例如：收入提高，同时保有生活时间" },
    outcome: { prompt: "怎样的职业变化会让你真切感到这件事已经发生？", options: ["收入和职责同步提升", "获得合适的新机会", "工作状态实质改善", "事业收益由我实际获得"], customPlaceholder: "写下你能在现实中观察到的变化" },
    time: { prompt: "你希望在怎样的时间节奏里看到职业变化？", options: ["三个月内出现机会", "今年内稳定落定", "逐步改善并长期保持"], customPlaceholder: "例如：半年内获得并稳定适应新岗位" },
    quality: { prompt: "这份工作或事业里，哪项条件最值得优先照顾？", options: ["薪酬与保障", "成长与权限", "地点与工作强度", "稳定与长期价值"], customPlaceholder: "例如：收入提升，工作强度仍可持续" },
    path: { prompt: "哪种发展方式既符合你的期待，也让你感到踏实？", options: ["凭能力获得晋升", "通过正规招聘入职", "靠真实业务创造收益", "在合规合作中成长"], customPlaceholder: "写下你认可的职业发展方式" },
    cost: { prompt: "事业向前时，你希望哪些部分不被落下？", options: ["身体与睡眠", "家人和重要关系", "自由与生活时间", "合法与职业信誉"], customPlaceholder: "写下你想同时守住的生活部分" }
  },
  relationship: {
    person: { prompt: "你期待建立的，是与怎样一位明确的人之间的关系？", options: ["心中所指的那个人", "符合我取向的合适对象", "彼此了解后共同选择的人"], customPlaceholder: "无需姓名，描述关系身份即可" },
    intent: { prompt: "如果这段关系健康地发展，你最希望从中感受到什么？", options: ["安心与陪伴", "理解与尊重", "稳定与承诺", "共同成长"], customPlaceholder: "写下你最看重的关系体验" },
    outcome: { prompt: "怎样的相处状态，会让你觉得这段关系真正符合心意？", options: ["双方明确选择彼此", "坦诚稳定地交往", "关系走向共同期待", "彼此生活都变得更好"], customPlaceholder: "例如：双方自愿确认并稳定经营关系" },
    time: { prompt: "你希望这段关系以怎样的节奏自然发展？", options: ["先充分了解再确认", "在合适时间稳定下来", "不限定日期，重视持续与真诚"], customPlaceholder: "写下让你感到舒适的关系节奏" },
    quality: { prompt: "在你向往的关系里，哪种品质最重要？", options: ["尊重与坦诚", "稳定与责任", "亲密与边界", "共同成长"], customPlaceholder: "写下你最希望双方共同拥有的品质" },
    agency: { prompt: "这段关系如何发展，才会让双方的选择都被尊重？", options: ["双方自愿靠近", "坦诚表达并共同决定", "任何一方都保有选择", "以上都重要"], customPlaceholder: "写下你理解的相互尊重" }
  },
  health: {
    intent: { prompt: "当身心状态改善后，你最希望重新拥有哪种生活体验？", options: ["精力更充足", "行动更自由", "情绪更稳定", "生活更有掌控感"], customPlaceholder: "例如：能够有精力完成日常工作" },
    outcome: { prompt: "哪些真实变化会让你感到健康正在改善？", options: ["日常感受明显改善", "客观指标趋于健康", "生活功能逐步恢复", "状态稳定并能持续"], customPlaceholder: "写下你希望观察到的具体变化" },
    time: { prompt: "你希望以怎样的节奏看到并保持这些变化？", options: ["循序渐进地改善", "近期看到变化并长期保持", "按专业建议设定节奏"], customPlaceholder: "例如：半年内逐步改善，并稳定保持" },
    quality: { prompt: "健康改善过程中，你最看重哪一方面？", options: ["安全与可持续", "身体和心理都被照顾", "适合自己的生活节奏", "有可靠的专业依据"], customPlaceholder: "写下你最在意的健康状态" },
    path: { prompt: "哪种改善方式会让你感到安全，也愿意长期坚持？", options: ["规律生活与适度运动", "可靠的专业支持", "循序渐进的习惯调整", "多种安全方式结合"], customPlaceholder: "写下适合你的安全方式" },
    cost: { prompt: "在追求变化时，你希望身体和生活受到怎样的保护？", options: ["不采用极端方法", "不以伤病换取指标", "兼顾心理与身体安全", "尊重专业建议和自身感受"], customPlaceholder: "写下你希望守住的健康边界" }
  },
  grief: {
    intent: { prompt: "想到这位重要的人，此刻你最想留住哪一部分连接？", options: ["对方给予我的爱", "共同拥有的回忆", "对方教给我的事", "还没说完的话"], customPlaceholder: "写下你最舍不得失去的那部分连接" },
    outcome: { prompt: "如果把这份思念轻轻放回现实，哪种方式最接近你现在的需要？", options: ["保存共同回忆", "完成一次认真告别", "延续对方重视的事", "与家人共同纪念"], customPlaceholder: "写下一件现实中可以承接思念的事" },
    cost: { prompt: "此刻，哪一种支持会让你更有力量面对这份思念？", options: ["家人的陪伴", "朋友的倾听", "独处纪念的空间", "必要时的专业支持"], customPlaceholder: "写下现在最适合你的支持方式" }
  }
};

function designQuestion(text, category, axis) {
  const designed = CATEGORY_QUESTIONS[category]?.[axis];
  if (designed) {
    if (category === "grief") {
      const subject = text.match(/奶奶|爷爷|外婆|外公|姥姥|姥爷|爸爸|妈妈|父亲|母亲|伴侣|爱人|朋友|亲人|宠物/)?.[0] || "这位重要的人";
      return {
        ...designed,
        prompt: designed.prompt.replace("这位重要的人", subject),
        options: designed.options.map((option) => option.replace("对方", subject))
      };
    }
    const amount = text.match(/\d+(?:\.\d+)?\s*(?:万|亿)?(?:元|人民币)?/)?.[0];
    if (category === "wealth" && amount && axis === "outcome") {
      return {
        ...designed,
        prompt: `当你说“${amount}”时，怎样的现实结果才算真正实现？`,
        options: [`${amount}实际到账并可支配`, `税费后仍达到${amount}`, `可用资产增加${amount}`]
      };
    }
    return designed;
  }
  return { ...QUESTION_BANK[axis], customPlaceholder: "也可以用自己的话写下答案" };
}

function buildQuestions(risks, text, category) {
  const candidates = category === "grief"
    ? ["intent", "outcome", "cost"].map((axis) => risks.find((risk) => risk.axis === axis)).filter(Boolean)
    : risks.filter((risk) => risk.level !== "low").slice(0, 3);
  return candidates.slice(0, 3).map((risk, index) => ({
    id: `q${index + 1}`,
    axis: risk.axis,
    ...designQuestion(text, category, risk.axis),
    allowCustom: true
  }));
}

function buildScenarios(text, category) {
  const scenarios = {
    wealth: ["钱确实来了，却来自事故赔偿或一笔无法安心使用的钱。", "收入数字变大了，但全部靠透支健康和时间换来。", "财富落在了相关的人或公司手里，你本人并没有真正受益。"],
    study: ["你确实“上了985”，但只是遇到一个含985的编号。", "所有考试都没挂，因为原定考试被取消了。", "资格顺利通过，却很快失效或无法用于真正目标。"],
    career: ["职位名称升级了，薪酬、权限和成长却没有变化。", "事业突然很忙，但想要的收入和生活并未改善。", "公司生意兴隆，真正获益的只有老板。"],
    relationship: ["对方出现了，却不是你心中所指的那个人。", "关系建立了，但没有双方自愿、尊重和稳定。", "某个指标满足了，关系对象或关系性质却被换掉。"],
    health: ["体重下降了，却是因为生病、受伤或无法正常进食。", "某一小段时间没有不适，之后健康问题立刻回来。", "表面指标变好，却牺牲了身体或心理状态。"],
    grief: ["把不可逆的离别写成可以被文字保证改变，可能忽略了这份思念真正需要被承接的方式。", "只要求重要的人回来，可能让未说完的话和当下需要的支持继续无处安放。"],
    general: ["字面上的关键词出现了，现实生活却没有实质改善。", "愿望短暂成立，随后立刻失效。", "结果实现了，但受益人、路径或代价不是你本来的意思。"]
  };
  return scenarios[category].slice(0, text.length < 8 ? 3 : 2);
}

function auditWithRules(text) {
  const category = classify(text);
  const riskItems = buildRisks(text);
  return {
    intentSummary: intentForCategory(text, category),
    riskItems,
    adjustmentScenarios: buildScenarios(text, category),
    questions: buildQuestions(riskItems, text, category),
    category
  };
}

function intentForCategory(text, category) {
  const map = {
    wealth: "希望获得真正可支配、来源正当并能改善生活的财富与安全感。",
    study: "希望目标考试或录取真实有效地发生，并凭自己的能力取得想要的结果。",
    career: "希望事业带来实质的收入、成长与更可持续的生活。",
    relationship: "希望获得对象明确、双方自愿且健康稳定的关系。",
    health: "希望身心状态通过安全方式得到真实、持续的改善。",
    grief: "希望重要的人仍能陪伴自己，也希望这份爱、思念与未完成的连接被温柔承接。",
    general: `希望“${text.slice(0, 28)}${text.length > 28 ? "…" : ""}”在现实中按本意发生。`
  };
  return map[category];
}

function naturalAnswerClause(axis, value, category) {
  const exact = {
    "达到明确结果": "",
    "生活状态实质改善": "，并切实改善我的生活",
    "指定事件真实发生": "，让所指的事情真实发生",
    "今年内并长期稳定": "，在今年内发生并长期保持稳定",
    "今年内并长期保持": "，在今年内发生并长期保持稳定",
    "三个月内并稳定一年": "，在三个月内发生并稳定维持一年",
    "时间可以弹性，结果需要持续": "，在合适的时间发生并持续有效",
    "时间弹性，但要持续有效": "，在合适的时间发生并持续有效",
    "合法正当的现实途径": category === "wealth" ? "" : "，通过合法正当的现实途径",
    "凭真实能力与行动": category === "study" ? "" : "，凭真实能力和行动",
    "凭真实能力和行动": category === "study" ? "" : "，凭真实能力和行动",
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

function finalizeWithRules(originalWish, audit, answers) {
  const category = audit.category || classify(originalWish);
  const questionMap = new Map((audit.questions || []).map((question) => [question.id, question]));
  const answerClauses = (answers || []).map((item) => {
    const axis = questionMap.get(item.questionId)?.axis;
    return naturalAnswerClause(axis, item.value, category);
  }).filter(Boolean);
  const detail = answerClauses.join("");
  const amount = originalWish.match(/\d+(?:\.\d+)?\s*(?:万|亿)?(?:元|人民币)?/)?.[0];
  const wealthGoal = amount ? `获得并安心拥有、支配${amount}` : "获得真正由我安心拥有和支配、足以改善生活的稳定财富";
  const studyGoal = /(资格|证书)/.test(originalWish)
    ? "我所期待的资格或证书"
    : /(录取|考上|上岸|升学|大学|学校|985|211)/i.test(originalWish)
      ? "我所期待的录取结果"
      : "我所期待的考试";
  const griefSubject = originalWish.match(/奶奶|爷爷|外婆|外公|姥姥|姥爷|爸爸|妈妈|父亲|母亲|伴侣|爱人|朋友|亲人|宠物/)?.[0] || "这位重要的人";
  const griefAnswers = new Map((answers || []).map((item) => [questionMap.get(item.questionId)?.axis, item.value]));
  const griefConnection = griefAnswers.get("intent") || `${griefSubject}留下的爱与记忆`;
  const griefAction = griefAnswers.get("outcome") || "适合自己的纪念方式";
  const griefSupport = griefAnswers.get("cost") || "可信任的陪伴与支持";
  const prayers = {
    wealth: `愿我在合适的时间里，通过合法、正当且不会伤害自己和他人的方式，${wealthGoal}${detail}。这份财富不以健康、安全、自由和重要关系为代价，并能持续为生活带来从容。`,
    study: `愿${studyGoal}按计划真实有效地发生，我凭真实能力和诚实行动取得理想结果${detail}。这份成果持续有效，真正服务于我的学习与成长，也不以透支身心为代价。`,
    career: `愿我在适合自己的职业方向上获得实质的成长与回报${detail}。职位、收入、职责和长期价值彼此匹配，机会通过正当途径来到我身边，让我在健康、安全和生活仍被照顾的前提下稳步前行。`,
    relationship: `愿我与心中明确所指的人，在双方自愿、坦诚、尊重并都愿意为关系负责的前提下，走向真正期待的健康关系${detail}。这份联结不靠控制、误认或牺牲任何一方，而能稳定地滋养彼此。`,
    health: `愿我的身心状态通过安全、科学且适合自己的方式得到真实而持续的改善${detail}。这份改变建立在正常生活、合理照顾和必要的专业帮助之上，不以伤病、极端方法或新的健康代价换取表面结果。`,
    grief: `愿我能温柔安放对${griefSubject}的思念，留住${griefConnection}，并通过${griefAction}延续这份连接。面对无法改变的离别，也愿我得到${griefSupport}，按自己的节奏慢慢走过。`,
    general: `愿“${originalWish.slice(0, 42)}${originalWish.length > 42 ? "…" : ""}”按我真正期待的含义在现实中清楚发生${detail}。它经由正当、平和且适合我的方式到来，不以健康、安全、自由、重要关系或他人权益为代价，也让我有能力从容承接。`
  };
  const axes = (audit.riskItems || []).map((risk) => risk.axis);
  const lockedSafeguards = [...new Set(["本人确认", "现实结果", ...axes.map((axis) => AXIS_META[axis]?.safeguard).filter(Boolean)])].slice(0, 6);
  return {
    finalPrayer: prayers[category],
    lockedSafeguards,
    residualRisks: [category === "grief" ? "文字无法让逝去的人回来，但可以帮助承接思念、保存连接并寻找支持。" : "现实仍有不可控因素，文字只能帮助澄清意图，不能保证结果。"]
  };
}

module.exports = { AXIS_META, classify, buildRisks, auditWithRules, finalizeWithRules };
