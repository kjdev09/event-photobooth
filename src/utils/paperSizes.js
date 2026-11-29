// Paper sizes in inches
export const PAPER_SIZES = {
  "4x6": { label: "4×6 in (standard photo paper)", width: 4, height: 6 },
  "2x6": { label: "2×6 in (single strip paper)", width: 2, height: 6 },
  "5x7": { label: "5×7 in", width: 5, height: 7 },
  letter: { label: "Letter (8.5×11 in)", width: 8.5, height: 11 },
  a4: { label: "A4", width: 8.27, height: 11.69 },
};

// How many copies of a design (size in inches) fit on one sheet
export function copiesFor(paper, size) {
  const cols = Math.max(1, Math.floor(paper.width / size.w + 1e-6));
  const rows = Math.max(1, Math.floor(paper.height / size.h + 1e-6));
  return cols * rows;
}