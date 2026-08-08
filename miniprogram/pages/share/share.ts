import { wishApi } from "../../utils/api";

Page({
  data: { share: null as any, loading: true, error: "" },
  async onLoad(options: Record<string, string>) {
    const token = decodeURIComponent(options.token || "");
    if (!token) return this.setData({ loading: false, error: "分享凭证不完整。" });
    try {
      const share = await wishApi.getShare(token);
      this.setData({ share: { ...share, displayDate: share.createdAt.slice(0, 10) } });
    } catch (error) {
      this.setData({ error: (error as Error).message });
    } finally {
      this.setData({ loading: false });
    }
  },
  startMine() { wx.switchTab({ url: "/pages/index/index" }); },
  onShareAppMessage() { return { title: "一份已经锁死调剂空间的愿望" }; }
});
