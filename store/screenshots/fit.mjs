// Decides whether a rendered headline is acceptable. frame.html reports
// { lines, overflow, size } after its shrink loop; anything wrapping past two
// lines or still wider than its box at the smallest size is a failure.
/** @param {{ lines: number, overflow: boolean, size: number }} fit */
export function headlineProblem(fit) {
  if (fit.overflow) return `headline too wide for the frame even at ${fit.size}px`;
  if (fit.lines > 2) return `headline needs ${fit.lines} lines`;
  return null;
}
