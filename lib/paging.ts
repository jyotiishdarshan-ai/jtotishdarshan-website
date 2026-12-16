export const PAGE_SIZE = 25;

/** Reads ?page= safely. */
export const pageNumber = (value: unknown) => Math.min(Math.max(1, Math.trunc(Number(value)) || 1), 10_000);

/** A search word made safe for a MongoDB regular expression. */
export const searchRegex = (value: unknown) => {
  const word = typeof value === "string" ? value.trim().slice(0, 80) : "";
  return word ? new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") : null;
};
