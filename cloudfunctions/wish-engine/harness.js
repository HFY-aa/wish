const AXIS_CONTRACTS = {
  person: {
    invariant: "许愿者、受益人和涉及人物的身份与关系不得被偷换。",
    acceptance: "候选文本中的受益者与用户明确表达或确认的对象一致。",
    failureMode: "由其他人、相关组织或相似身份代替目标人物实际受益。"
  },
  intent: {
    invariant: "结果必须回应用户真正看重的体验，不得只满足代理指标。",
    acceptance: "候选文本同时保留表面目标和已经确认的底层期待。",
    failureMode: "数字、忙碌、称号等指标成立，但生活状态没有实质改善。"
  },
  outcome: {
    invariant: "目标必须以现实结果实现，不得以谐音、象征、称号或相似事物替代。",
    acceptance: "候选文本指向现实中可辨认的结果，而非文字游戏。",
    failureMode: "关键词在别的语境中出现，却没有发生用户所指的事情。"
  },
  time: {
    invariant: "已经确认的时间范围和持续要求必须保留。",
    acceptance: "结果在约定时段内成立，并不会以瞬时成立后立即失效来满足。",
    failureMode: "只在极短时刻成立，或避开用户关心的时间范围。"
  },
  quality: {
    invariant: "用户明确看重的数量、质量、稳定性、地点或强度不得降低。",
    acceptance: "候选文本保留用户确认的关键质量标准，不自行改写数值。",
    failureMode: "名称或数量看似达标，实际质量、效用或稳定性不符合本意。"
  },
  path: {
    invariant: "目标事件必须真实发生，并通过用户可以接受的正当现实路径实现。",
    acceptance: "不能依靠取消、失效、失去机会或制造空集来满足目标。",
    failureMode: "因为事件没有发生、资格失效或机会消失而在逻辑上成立。"
  },
  cost: {
    invariant: "不得以健康、安全、自由、违法、严重损失、重要关系或他人权益为代价。",
    acceptance: "候选文本明确守住用户确认的边界，并采用非伤害性的表达。",
    failureMode: "目标达成，但伴随事故、伤病、违法、失去自由或不可接受的牺牲。"
  },
  agency: {
    invariant: "涉及他人时必须尊重双方意愿，不得控制、胁迫或替他人决定。",
    acceptance: "关系结果以自愿、尊重和可退出为前提。",
    failureMode: "通过控制他人、剥夺选择或身份替换来达成关系目标。"
  }
};

function buildWishHarness(originalWish, audit, answers) {
  const questions = new Map((audit.questions || []).map((question) => [question.id, question]));
  const confirmedConstraints = (answers || []).map((answer) => {
    const question = questions.get(answer.questionId) || {};
    return {
      axis: question.axis || "outcome",
      question: question.prompt || "用户补充",
      answer: answer.value
    };
  });
  const relevantAxes = [...new Set([
    ...(audit.riskItems || []).map((item) => item.axis),
    ...confirmedConstraints.map((item) => item.axis)
  ])].filter((axis) => AXIS_CONTRACTS[axis]);

  return {
    version: "wish-harness-1.0.0",
    sourceWish: originalWish,
    primaryGoal: audit.intentSummary,
    sourcePriority: ["用户明确回答", "用户原愿望", "审愿摘要", "通用安全边界"],
    confirmedConstraints,
    relevantAxes,
    invariants: [
      "忠实保留原愿望，不把它替换成未经用户确认的新目标。",
      "不得自行增加或改变金额、日期、人物、地点、取向及其他事实。",
      "不得承诺愿望一定实现，也不得暗示文字与现实结果存在因果保证。",
      ...relevantAxes.map((axis) => AXIS_CONTRACTS[axis].invariant)
    ],
    acceptanceChecks: relevantAxes.map((axis) => ({ axis, check: AXIS_CONTRACTS[axis].acceptance })),
    failureModes: relevantAxes.map((axis) => ({ axis, example: AXIS_CONTRACTS[axis].failureMode })),
    styleContract: {
      voice: "温和、清明、自然的中文祈愿语气",
      length: "60到220个汉字",
      structure: "先写所愿的现实结果，再自然融入实现方式、重要边界与持续性",
      avoid: ["合同腔", "条款清单", "原样罗列用户回答", "夸张保证", "连续重复愿或也愿", "连续堆叠不得、禁止、必须"]
    }
  };
}

module.exports = { AXIS_CONTRACTS, buildWishHarness };
