import { wishApi } from "../../utils/api";
import { APP_CONFIG } from "../../config";

const examples = ["希望我今年暴富", "希望所有考试都过", "希望找到一份好工作", "希望前任回来找我"];

Page({
  data: {
    wishText: "",
    examples,
    length: 0,
    maxLength: APP_CONFIG.maxWishLength,
    loading: false,
    demoMode: false
  },
  onLoad() {
    this.setData({ demoMode: getApp<IAppOption>().globalData.demoMode });
  },
  onInput(event: any) {
    const value = event.detail.value;
    this.setData({ wishText: value, length: value.length });
  },
  useExample(event: WechatMiniprogram.TouchEvent) {
    const value = event.currentTarget.dataset.value as string;
    this.setData({ wishText: value, length: value.length });
  },
  async submitWish() {
    const text = this.data.wishText.trim();
    if (text.length < 2) return wx.showToast({ title: "再多说一点", icon: "none" });
    const pii = [/(?<!\d)1[3-9]\d{9}(?!\d)/, /(?<!\d)\d{17}[\dXx](?!\d)/, /(?<!\d)\d{16,19}(?!\d)/];
    if (pii.some((rule) => rule.test(text))) {
      return wx.showModal({ title: "不需要身份信息", content: "请删除手机号、身份证号或银行卡号后再提交。WishLint 不靠这些信息锁定主体。", showCancel: false });
    }
    this.setData({ loading: true });
    wx.showLoading({ title: "调剂大师审稿中", mask: true });
    try {
      const audit = await wishApi.audit(text);
      getApp<IAppOption>().globalData.currentAudit = audit;
      await wx.navigateTo({ url: "/pages/audit/audit" });
    } catch (error) {
      wx.showModal({ title: "审愿未完成", content: (error as Error).message, showCancel: false });
    } finally {
      wx.hideLoading();
      this.setData({ loading: false });
    }
  }
});
