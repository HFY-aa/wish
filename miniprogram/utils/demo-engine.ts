import type { ConfirmedWish, RiskItem, WishAnswer, WishAudit, WishQuestion, WishResult } from "../types/wish";

const STORAGE_KEY = "wishlint_confirmed_wishes";
const SHARE_KEY = "wishlint_demo_shares";
const levelScore = { high: 3, medium: 2, low: 1 };

const axisMeta: Record<string, { label: string; safeguard: string; prompt: string; options: string[] }> = {
  person: { label: "人", safeguard: "主体锁定", prompt: "当这个愿望实现时，你最希望谁的生活因此变得更好？", options: ["我本人", "我与指定的人", "我的家人", "一个明确群体"] },
  intent: { label: "意", safeguard: "真实意图", prompt: "如果愿望成真，你最希望自己感受到什么？", options: ["经济安心", "成长与成就", "稳定关系", "健康与自由"] },
  outcome: { label: "事", safeguard: "现实结果", prompt: "怎样的现实结果才算真的实现？", options: ["达到明确结果", "生活状态实质改善", "指定事件真实发生"] },
  time: { label: "时", safeguard: "时间范围", prompt: "如果事情朝理想方向发展，你希望何时看见变化，并持续多久？", options: ["今年内并长期稳定", "三个月内并稳定一年", "时间可以弹性，结果需要持续"] },
  quality: { label: "质", safeguard: "质量底线", prompt: "在你看重的条件里，哪一项对你最重要？", options: ["收入或数量", "质量与稳定", "地点与强度", "成长与长期价值"] },
  path: { label: "路", safeguard: "真实发生", prompt: "哪一种实现方式会让你感到安心，也愿意接受？", options: ["合法正当的现实途径", "凭真实能力与行动", "机会真实存在并有效"] },
  cost: { label: "价", safeguard: "健康安全", prompt: "为了实现这个愿望，你希望守住哪些不被牺牲的边界？", options: ["健康与安全", "合法与正当", "自由与重要关系", "以上都要守住"] },
  agency: { label: "权", safeguard: "双方自愿", prompt: "如果愿望涉及他人，怎样的状态会让双方都感到被尊重？", options: ["双方自愿", "坦诚与尊重", "任何一方都可退出", "以上都重要"] }
};

function categoryOf(text: string): string {
  if (/(男友|女友|男朋友|女朋友|对象|姻缘|恋爱|前任|桃花|结婚|婚姻|爱我|复合|兵哥哥|伴侣|另一半|不合适的人|他.{0,6}(联系|回来|复合))/.test(text)) return "relationship";
  if (/(考试|考上|上岸|录取|资格|证书|从业证|985|211|分数|升学|挂科|一科都不挂|大学|名校|重点)/i.test(text)) return "study";
  if (/(工作|职业|事业|职位|升职|高升|晋升|升上去|管理员|加薪|公司|生意|项目|offer|入职|订单|团队|业绩)/i.test(text)) return "career";
  if (/(健康|身体|减肥|暴瘦|瘦|体重|掉.{0,3}斤|病|痘|平安|睡眠)/.test(text)) return "health";
  if (/(钱|财|收入|月入|薪资|工资|暴富|发财|资产)/.test(text)) return "wealth";
  return "general";
}

function addRisk(risks: Map<string, RiskItem>, axis: any, level: any, reason: string) {
  const current = risks.get(axis);
  if (!current || levelScore[level as keyof typeof levelScore] > levelScore[current.level]) {
    risks.set(axis, { axis, label: axisMeta[axis].label, level, reason });
  }
}

function risksFor(text: string, category: string): RiskItem[] {
  const risks = new Map<string, RiskItem>();
  addRisk(risks, "outcome", /好|顺利|成功|幸福|暴富|高升|上985|飞/.test(text) ? "high" : "medium", "字面结果可能与真正想要的现实状态不一致。");
  if (!/(今年|明年|本月|月底|年底|\d{4}年|\d+个月|长期|持续)/.test(text)) addRisk(risks, "time", "medium", "没有说明何时实现或需要保持多久。");
  if (category === "wealth") {
    addRisk(risks, "intent", "high", "财富背后真正想改善的生活状态还没锁定。");
    addRisk(risks, "path", "high", "收入来源与实际获得方式尚未限定。");
    addRisk(risks, "cost", "high", "没有排除伤病、事故、违法或失去自由等代价。");
  } else if (category === "study") {
    addRisk(risks, "path", "high", "考试必须真实有效地发生，不能靠取消或失效满足。");
    addRisk(risks, "quality", "medium", "成绩、学校、专业或资格标准仍然模糊。");
    addRisk(risks, "cost", "medium", "需要排除作弊和严重损害健康的实现方式。");
  } else if (category === "career") {
    addRisk(risks, "intent", "high", "事业、收入、成长和闲暇可能不是同一个目标。");
    addRisk(risks, "quality", "high", "职位、薪酬、地点、强度和成长尚未锁定。");
    addRisk(risks, "cost", "medium", "没有排除无休止加班或牺牲健康关系的代价。");
  } else if (category === "relationship") {
    addRisk(risks, "person", "high", "对象、身份连续性或关系角色可能被偷换。");
    addRisk(risks, "agency", "high", "关系结果必须建立在双方自愿和尊重上。");
    addRisk(risks, "intent", "medium", "想要的是复合、陪伴、承诺还是健康关系仍不清楚。");
    addRisk(risks, "quality", "high", "尊重、坦诚、稳定等关系质量尚未说明。");
  } else if (category === "health") {
    addRisk(risks, "path", "high", "健康变化不能通过生病、受伤或无法进食实现。");
    addRisk(risks, "cost", "high", "身体与心理安全必须成为硬边界。");
    addRisk(risks, "time", "medium", "健康状态需要持续，而非短暂成立。");
  }
  if (/(他|她|男友|女友|男朋友|女朋友|对象|前任|朋友|家人|老板|公司|团队)/.test(text)) addRisk(risks, "person", "high", "涉及他人时需要锁定身份、关系和受益者。");
  return Array.from(risks.values()).sort((a, b) => levelScore[b.level] - levelScore[a.level]).slice(0, 5);
}

function questionsFor(risks: RiskItem[]): WishQuestion[] {
  return risks.filter((item) => item.level !== "low").slice(0, 3).map((item, index) => ({
    id: `q${index + 1}`,
    axis: item.axis,
    prompt: axisMeta[item.axis].prompt,
    options: axisMeta[item.axis].options,
    allowCustom: true
  }));
}

function scenariosFor(category: string): string[] {
  const all: Record<string, string[]> = {
    wealth: ["钱确实来了，却来自事故赔偿或一笔无法安心使用的钱。", "收入数字变大了，但全部靠透支健康和时间换来。", "财富落在相关的人或公司手里，你本人没有真正受益。"],
    study: ["你确实“上了985”，但只是遇到一个含985的编号。", "所有考试都没挂，因为原定考试被取消了。", "资格顺利通过，却很快失效或无法用于真正目标。"],
    career: ["职位名称升级了，薪酬、权限和成长却没有变化。", "事业突然很忙，真正想要的收入和生活并未改善。", "公司生意兴隆，真正获益的只有老板。"],
    relationship: ["对方出现了，却不是你心中所指的那个人。", "关系建立了，但没有双方自愿、尊重和稳定。", "某项条件满足了，关系对象却被换掉。"],
    health: ["体重下降了，却是因为生病、受伤或无法正常进食。", "某一小段时间没有不适，之后健康问题立刻回来。", "表面指标变好，却牺牲了身体或心理状态。"],
    general: ["字面关键词出现了，现实生活却没有实质改善。", "愿望短暂成立，随后立刻失效。", "结果实现了，但受益人、路径或代价不是你的本意。"]
  };
  return all[category];
}

function intentFor(text: string, category: string): string {
  const map: Record<string, string> = {
    wealth: "希望获得真正可支配、来源正当并能改善生活的财富与安全感。",
    study: "希望目标考试或录取真实有效地发生，并凭自己的能力取得想要的结果。",
    career: "希望事业带来实质的收入、成长与更可持续的生活。",
    relationship: "希望获得对象明确、双方自愿且健康稳定的关系。",
    health: "希望身心状态通过安全方式得到真实、持续的改善。",
    general: `希望“${text.slice(0, 28)}${text.length > 28 ? "…" : ""}”在现实中按本意发生。`
  };
  return map[category];
}

export function auditDemo(text: string): WishAudit {
  const category = categoryOf(text);
  const riskItems = risksFor(text, category);
  const state = encodeURIComponent(JSON.stringify({ originalWish: text, category, riskItems }));
  return {
    requestId: `demo_${Date.now()}`,
    intentSummary: intentFor(text, category),
    riskItems,
    adjustmentScenarios: scenariosFor(category),
    questions: questionsFor(riskItems),
    continuationToken: `demo:${state}`,
    engineMode: "rules"
  };
}

export function finalizeDemo(audit: WishAudit, answers: WishAnswer[]): WishResult {
  const payload = JSON.parse(decodeURIComponent(audit.continuationToken.replace("demo:", "")));
  const category = payload.category;
  const answerText = answers.map((item) => item.value).filter(Boolean).join("、");
  const detail = answerText ? `，并符合我确认的这些条件：${answerText}` : "";
  const prayers: Record<string, string> = {
    wealth: `愿我在合适的时间里，通过合法、正当且不会伤害自己和他人的方式，获得真正由我安心拥有和支配、足以改善生活的稳定收入${detail}；愿这份财富不以健康、安全、自由和重要关系为代价，并能持续为生活带来从容。`,
    study: `愿我所期待的考试、申请或录取按计划真实有效地发生，我凭真实能力和诚实行动取得理想结果${detail}；愿这份成果持续有效，真正服务于我的学习与成长，也不以透支身心为代价。`,
    career: `愿我在适合自己的职业方向上获得实质的成长与回报${detail}；愿职位、收入、职责和长期价值彼此匹配，机会通过正当途径来到我身边，并让我在健康、安全和生活仍被照顾的前提下稳步前行。`,
    relationship: `愿我与心中明确所指的人，在双方自愿、坦诚、尊重并都愿意为关系负责的前提下，走向我真正期待的健康关系${detail}；愿这份联结不靠控制、误认或牺牲任何一方，而能稳定地滋养彼此。`,
    health: `愿我的身心状态通过安全、科学且适合自己的方式得到真实而持续的改善${detail}；愿这份改变建立在正常生活、合理照顾和必要的专业帮助之上，不以伤病、极端方法或新的健康代价换取表面结果。`,
    general: `愿我心中所盼之事按真正的本意在现实中发生${detail}；愿受益的人、实现的方式和持续的结果都不被偷换，不以伤害健康、安全、自由、重要关系或他人权益为代价，并让我有能力承接这份实现。`
  };
  const safeguards = Array.from(new Set(["本人确认", "现实结果", ...audit.riskItems.map((item) => axisMeta[item.axis].safeguard)])).slice(0, 6);
  const result = {
    requestId: audit.requestId,
    finalPrayer: prayers[category],
    lockedSafeguards: safeguards,
    residualRisks: ["现实仍有不可控因素，文字只能帮助澄清意图，不能保证结果。"],
    verificationStatus: "needs_judgment" as const,
    resultToken: `demo-result:${Date.now()}`,
    engineMode: "rules" as const
  };
  return result;
}

export function confirmDemo(result: WishResult, finalPrayer: string): ConfirmedWish {
  const now = new Date().toISOString();
  const wish: ConfirmedWish = { id: `local_${Date.now()}`, finalPrayer, lockedSafeguards: result.lockedSafeguards, residualRisks: result.residualRisks, createdAt: now, updatedAt: now };
  const list = listDemo();
  wx.setStorageSync(STORAGE_KEY, [wish, ...list]);
  return wish;
}

export function listDemo(): ConfirmedWish[] {
  return (wx.getStorageSync(STORAGE_KEY) || []) as ConfirmedWish[];
}

export function deleteDemo(id: string) {
  wx.setStorageSync(STORAGE_KEY, listDemo().filter((item) => item.id !== id));
  return { deleted: true };
}

export function createShareDemo(wishId: string) {
  const wish = listDemo().find((item) => item.id === wishId);
  if (!wish) throw new Error("没有找到这条愿望。");
  const token = `local_${Date.now()}`;
  const shares = wx.getStorageSync(SHARE_KEY) || {};
  shares[token] = { finalPrayer: wish.finalPrayer, createdAt: wish.createdAt, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() };
  wx.setStorageSync(SHARE_KEY, shares);
  return { token, expiresAt: shares[token].expiresAt };
}

export function getShareDemo(token: string) {
  const shares = wx.getStorageSync(SHARE_KEY) || {};
  if (!shares[token]) throw new Error("这张愿望卡已过期或被撤销。");
  return shares[token];
}
