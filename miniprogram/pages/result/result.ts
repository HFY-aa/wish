import { wishApi } from "../../utils/api";

Page({
  data: {
    result: null as any,
    finalPrayer: "",
    length: 0,
    confirmedWish: null as any,
    readOnly: false,
    saving: false,
    shareToken: "",
    shareExpiresAt: "",
    shareExpiresDisplay: ""
  },
  onLoad(options: Record<string, string | undefined>) {
    const app = getApp<IAppOption>();
    if (options.mode === "history" && app.globalData.currentWish) {
      const wish = app.globalData.currentWish;
      this.setData({
        result: { lockedSafeguards: wish.lockedSafeguards, residualRisks: wish.residualRisks, verificationStatus: "passed", engineMode: "rules" },
        finalPrayer: wish.finalPrayer,
        length: wish.finalPrayer.length,
        confirmedWish: wish,
        readOnly: true
      });
      return;
    }
    const result = app.globalData.currentResult;
    if (!result) {
      void wx.redirectTo({ url: "/pages/index/index" });
      return;
    }
    this.setData({ result, finalPrayer: result.finalPrayer, length: result.finalPrayer.length });
  },
  onPrayerInput(event: any) {
    this.setData({ finalPrayer: event.detail.value, length: event.detail.value.length });
  },
  async confirmWish() {
    const result = this.data.result;
    const text = this.data.finalPrayer.trim();
    if (!text || text.length < 20) return wx.showToast({ title: "封愿稿还不够完整", icon: "none" });
    this.setData({ saving: true });
    wx.showLoading({ title: "正在盖章", mask: true });
    try {
      const wish = await wishApi.confirm(result, text);
      getApp<IAppOption>().globalData.currentWish = wish;
      this.setData({ confirmedWish: wish, readOnly: true });
      wx.vibrateShort({ type: "medium" });
      wx.hideLoading();
      wx.showToast({ title: "已收入私密档案", icon: "success" });
    } catch (error) {
      wx.showModal({ title: "保存失败", content: (error as Error).message, showCancel: false });
    } finally {
      wx.hideLoading();
      this.setData({ saving: false });
    }
  },
  async prepareShare() {
    if (!this.data.confirmedWish) return;
    wx.showLoading({ title: "生成分享凭证", mask: true });
    try {
      const share = await wishApi.createShare(this.data.confirmedWish.id);
      this.setData({ shareToken: share.token, shareExpiresAt: share.expiresAt, shareExpiresDisplay: share.expiresAt.slice(0, 10) });
      wx.hideLoading();
      wx.showToast({ title: "分享卡已就绪", icon: "success" });
    } catch (error) {
      wx.showModal({ title: "分享卡生成失败", content: (error as Error).message, showCancel: false });
    } finally {
      wx.hideLoading();
    }
  },
  copyPrayer() {
    wx.setClipboardData({ data: this.data.finalPrayer });
  },
  onShareAppMessage() {
    if (!this.data.shareToken) {
      return { title: "我刚做了一次防调剂扫描", path: "/pages/index/index" };
    }
    return {
      title: "一份已经锁死调剂空间的愿望",
      path: `/pages/share/share?token=${encodeURIComponent(this.data.shareToken)}`
    };
  }
});
