/**
 * Finds a saved phone number however it was typed: "98765 43210", "098765-43210" and "+91 9876543210" are the same.
 * Ten digits is an Indian number without its country code.
 */
export function samePhone(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  const countryCode = local.length === 10 ? "(?:9\\D*1\\D*)?" : "";
  return new RegExp(`^\\D*(?:0\\D*)*${countryCode}${[...local].join("\\D*")}\\D*$`);
}
