import { wishApi } from "../../utils/api";
import type { WishAnswer } from "../../types/wish";

Page({
  data: {
    audit: null as any,
    questions: [] as any[],
    highCount: 0,
    loading: false,
    canSubmit: false
  },
  onLoad() {
    const audit = getApp<IAppOption>().globalData.currentAudit;
    if (!audit) {
      void wx.redirectTo({ url: "/pages/index/index" });
      return;
    }
    const questions = audit.questions.map((item) => ({ ...item, selected: "", custom: "" }));
    this.setData({ audit, questions, highCount: audit.riskItems.filter((item) => item.level === "high").length, canSubmit: questions.length === 0 });
  },
  chooseOption(event: WechatMiniprogram.TouchEvent) {
    const index = Number(event.currentTarget.dataset.index);
    const option = String(event.currentTarget.dataset.option);
    const key = `questions[${index}].selected`;
    this.setData({ [key]: option }, () => this.refreshSubmit());
  },
  customInput(event: any) {
    const index = Number(event.currentTarget.dataset.index);
    const key = `questions[${index}].custom`;
    this.setData({ [key]: event.detail.value }, () => this.refreshSubmit());
  },
  refreshSubmit() {
    this.setData({ canSubmit: this.data.questions.every((item: any) => (item.custom || item.selected).trim()) });
  },
  async finalize() {
    if (!this.data.canSubmit || this.data.loading) return;
    const answers: WishAnswer[] = this.data.questions.map((item: any) => ({ questionId: item.id, value: (item.custom || item.selected).trim() }));
    this.setData({ loading: true });
    wx.showLoading({ title: "正在封愿", mask: true });
    try {
      const result = await wishApi.finalize(this.data.audit, answers);
      getApp<IAppOption>().globalData.currentResult = result;
      await wx.navigateTo({ url: "/pages/result/result" });
    } catch (error) {
      wx.showModal({ title: "封愿未完成", content: (error as Error).message, showCancel: false });
    } finally {
      wx.hideLoading();
      this.setData({ loading: false });
    }
  }
});
