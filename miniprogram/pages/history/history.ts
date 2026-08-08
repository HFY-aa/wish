import { wishApi } from "../../utils/api";
import type { ConfirmedWish } from "../../types/wish";

Page({
  data: { wishes: [] as Array<ConfirmedWish & { displayDate?: string }>, loading: true },
  async onShow() { await this.loadWishes(); },
  async loadWishes() {
    this.setData({ loading: true });
    try {
      const wishes = (await wishApi.list()).map((item) => ({ ...item, displayDate: item.createdAt.slice(0, 10) }));
      this.setData({ wishes });
    } catch (error) {
      wx.showToast({ title: (error as Error).message, icon: "none" });
    } finally {
      this.setData({ loading: false });
    }
  },
  goHome() { wx.switchTab({ url: "/pages/index/index" }); },
  openWish(event: WechatMiniprogram.TouchEvent) {
    const id = String(event.currentTarget.dataset.id);
    const wish = this.data.wishes.find((item) => item.id === id);
    if (!wish) return;
    getApp<IAppOption>().globalData.currentWish = wish;
    wx.navigateTo({ url: "/pages/result/result?mode=history" });
  },
  deleteWish(event: WechatMiniprogram.TouchEvent) {
    const id = String(event.currentTarget.dataset.id);
    wx.showModal({
      title: "销毁这份封愿档案？",
      content: "删除后，关联的分享卡也会失效，且无法恢复。",
      confirmColor: "#b9382f",
      success: async (res) => {
        if (!res.confirm) return;
        try {
          await wishApi.delete(id);
          await this.loadWishes();
          wx.showToast({ title: "已删除", icon: "success" });
        } catch (error) {
          wx.showToast({ title: (error as Error).message, icon: "none" });
        }
      }
    });
  }
});
