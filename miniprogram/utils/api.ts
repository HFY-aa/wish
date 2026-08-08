import type { ConfirmedWish, WishAnswer, WishAudit, WishResult } from "../types/wish";
import { auditDemo, confirmDemo, createShareDemo, deleteDemo, finalizeDemo, getShareDemo, listDemo } from "./demo-engine";
import { APP_CONFIG } from "../config";

async function cloudCall<T>(data: Record<string, unknown>): Promise<T> {
  const response = await wx.cloud.callFunction({ name: APP_CONFIG.functionName, data });
  const result = response.result as any;
  if (!result || !result.ok) throw new Error(result?.error?.message || "调剂大师暂时离席，请稍后重试。");
  return result.data as T;
}

function demoMode() { return getApp<IAppOption>().globalData.demoMode; }

export const wishApi = {
  async audit(text: string): Promise<WishAudit> {
    if (demoMode()) return auditDemo(text);
    return cloudCall<WishAudit>({ action: "audit", text });
  },
  async finalize(audit: WishAudit, answers: WishAnswer[]): Promise<WishResult> {
    if (demoMode()) return finalizeDemo(audit, answers);
    return cloudCall<WishResult>({ action: "finalize", continuationToken: audit.continuationToken, answers });
  },
  async confirm(result: WishResult, finalPrayer: string): Promise<ConfirmedWish> {
    if (demoMode()) return confirmDemo(result, finalPrayer);
    return cloudCall<ConfirmedWish>({ action: "confirm", resultToken: result.resultToken, finalPrayer });
  },
  async list(): Promise<ConfirmedWish[]> {
    if (demoMode()) return listDemo();
    return cloudCall<ConfirmedWish[]>({ action: "list" });
  },
  async delete(wishId: string): Promise<{ deleted: boolean }> {
    if (demoMode()) return deleteDemo(wishId);
    return cloudCall<{ deleted: boolean }>({ action: "delete", wishId });
  },
  async createShare(wishId: string): Promise<{ token: string; expiresAt: string }> {
    if (demoMode()) return createShareDemo(wishId);
    return cloudCall<{ token: string; expiresAt: string }>({ action: "createShare", wishId });
  },
  async getShare(token: string): Promise<{ finalPrayer: string; createdAt: string; expiresAt: string }> {
    if (demoMode() && token.startsWith("local_")) return getShareDemo(token);
    return cloudCall({ action: "getShare", token });
  }
};
