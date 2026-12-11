import type { TranBaoConfig } from "./types";

/**
 * Mặc định rỗng — khi upload BI, mã thỏa 24K Quà tặng ∩ Miếng vàng được auto-apply.
 * Classify vẫn nhận diện theo rule dù config chưa sync.
 */
export const DEFAULT_TRAN_BAO_CONFIG: TranBaoConfig = {
  productCodes: [],
};
