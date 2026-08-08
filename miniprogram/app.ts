import { APP_CONFIG } from "./config";
import type { WishAudit, WishResult, ConfirmedWish } from "./types/wish";

App<IAppOption>({
  globalData: {
    demoMode: APP_CONFIG.cloudEnv.startsWith("replace-"),
    currentAudit: null,
    currentResult: null,
    currentWish: null
  },
  onLaunch() {
    if (!this.globalData.demoMode && wx.cloud) {
      wx.cloud.init({ env: APP_CONFIG.cloudEnv, traceUser: true });
    }
  }
});

declare global {
  interface IAppOption {
    globalData: {
      demoMode: boolean;
      currentAudit: WishAudit | null;
      currentResult: WishResult | null;
      currentWish: ConfirmedWish | null;
    };
  }
}
