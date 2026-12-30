import { join, map } from "@auaust/toolkit/array";
import { max } from "@auaust/toolkit/math";
import { toNumber } from "@auaust/toolkit/number";
import { trimEnd } from "@auaust/toolkit/string";

const step = /␛\[(?<count>\d*)(?<action>[A-Za-z])|␛\[\?\d+[hl]|(?<character>[\s\S])/gu;

/**
 * The lines a terminal of `columns` shows once `output` is written to it, reading
 * the cursor moves and erasures a prompt redraws with.
 */
export function drawScreen(output: string, columns: number): string[] {
  const lines: string[][] = [[]];

  let row = 0;
  let column = 0;

  function moveTo(nextRow: number, nextColumn: number) {
    row = max(nextRow, 0);
    column = max(nextColumn, 0);

    while (lines.length <= row) {
      lines.push([]);
    }
  }

  const actions: Partial<Record<string, (count: number) => void>> = {
    A: (count) => void moveTo(row - count, column),
    B: (count) => void moveTo(row + count, column),
    C: (count) => void moveTo(row, column + count),
    D: (count) => void moveTo(row, column - count),
    G: (count) => void moveTo(row, count - 1),
    K() {
      lines[row] = [];
    },
    J: () => {
      return lines.splice(
        row,
        lines.length,
        (lines[row] ?? []).slice(0, column),
      );
    },
  };

  for (const { groups = {} } of output
    .replaceAll("\u001B[", "␛[")
    .matchAll(step)) {
    const { count, action, character } = groups;

    if (action !== undefined) {
      actions[action]?.(toNumber(count || "1"));
    } else if (character === "\n") {
      moveTo(row + 1, 0);
    } else if (character !== undefined) {
      if (column >= columns) {
        moveTo(row + 1, 0);
      }

      const line = lines[row] ?? [];

      while (line.length < column) {
        line.push(" ");
      }

      line[column] = character;
      column += 1;
    }
  }

  return map(lines, (line) => trimEnd(join(line, "")));
}
