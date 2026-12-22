// EXP-05: id ของรายการต้องเป็นจำนวนเต็มบวกในช่วง bigint ของ PostgreSQL
const MAX_BIGINT = 9223372036854775807n;
export const isItemId = (v) => typeof v === 'string' && /^[1-9]\d{0,18}$/.test(v) && BigInt(v) <= MAX_BIGINT;
