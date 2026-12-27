import { stripVTControlCharacters } from "node:util";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { at } from "@auaust/toolkit/array";
import { endsWith, split, trim } from "@auaust/toolkit/string";

import {
  createTimedReporter,
  type Printer,
  type Reporter,
  type Verbosity,
} from "#reports";
import { createRichPrinter } from "#reports/adapters/createRichPrinter.ts";
import { densePrinter } from "#reports/adapters/densePrinter.ts";
import { jsonPrinter } from "#reports/adapters/jsonPrinter.ts";
import { createStatusLine } from "#reports/factories/createStatusLine.ts";
import { captureStreams } from "#tests/helpers/captureStreams.ts";
import { stubTerminal } from "#tests/helpers/stubTerminal.ts";

const erased = "\r\u001B[J";

function report(printer: Printer, verbosity: Verbosity): Reporter {
  return createTimedReporter(printer, {
    verbosity: () => verbosity,
    readStart: () => 0,
  });
}

function reportUpload({ progress, info }: Reporter) {
  progress?.("Uploading", { settled: 0, total: 2 });
  info("a.png");
  progress?.("Uploading", { settled: 1, total: 2 });
  progress?.("Publishing");
}

beforeEach(() => {
  vi.stubEnv("NO_COLOR", "1");
  vi.stubEnv("FORCE_COLOR", undefined);
  vi.stubEnv("TERM", "xterm");
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("progress", () => {
  test.each([
    {
      name: "dense",
      printer: densePrinter,
      printed: "Uploading\na.png\nPublishing\n",
    },
    {
      name: "rich",
      printer: createRichPrinter(),
      printed: "\n Uploading\n a.png\n Publishing\n",
    },
    {
      name: "JSON",
      printer: jsonPrinter,
      printed: [
        '{"report":"progress","kind":"progress","text":"Uploading"}\n',
        '{"report":"info","kind":"line","text":"a.png"}\n',
        '{"report":"progress","kind":"progress","text":"Publishing"}\n',
      ].join(""),
    },
  ])(
    "prints each text once under verbose, on the $name printer",
    ({ printer, printed }) => {
      stubTerminal(40, process.stderr);

      const { stderr } = captureStreams();

      reportUpload(report(printer, "verbose"));

      expect(stripVTControlCharacters(stderr())).toBe(printed);
    },
  );

  test("prints a text again once ended", () => {
    const { stderr } = captureStreams();

    const { progress } = report(densePrinter, "verbose");

    progress?.("Building");
    progress?.(null);
    progress?.("Building");

    expect(stderr()).toBe("Building\nBuilding\n");
  });

  test.each([
    ["dense", densePrinter, "default"],
    ["JSON", jsonPrinter, "default"],
    ["rich", createRichPrinter(), "quiet"],
    ["rich", createRichPrinter(), "silent"],
  ] as const)(
    "prints nothing on the %s printer under %s",
    async (_name, printer, verbosity) => {
      stubTerminal(40, process.stderr);

      const { stderr } = captureStreams();

      reportUpload(report(printer, verbosity));

      await vi.dynamicImportSettled();

      expect(stderr()).toBe("");
    },
  );
});

describe("the rich printer's status", () => {
  test("shows the latest progress until a report, and none once finished", async () => {
    stubTerminal(40, process.stderr);

    const { stdout, stderr } = captureStreams();
    const printer = createRichPrinter();
    const { progress, log } = report(printer, "default");

    progress?.("Uploading", { settled: 0, total: 2 });
    progress?.("Uploading", { settled: 1, total: 2 });

    await vi.dynamicImportSettled();

    expect(stripVTControlCharacters(stderr())).toBe("\r Uploading  1/2  0s\r");

    log("done");

    expect(stdout()).toBe("\n done\n");
    expect(endsWith(stderr(), erased)).toBe(true);

    progress?.("Publishing");
    printer.finish();

    const ended = stderr();

    expect(ended).toContain("Publishing");
    expect(endsWith(ended, erased)).toBe(true);

    progress?.("Late");
    vi.advanceTimersByTime(5000);

    expect(stderr()).toBe(ended);
    expect(vi.getTimerCount()).toBe(0);
  });

  test("shows nothing for a progress ended before its line loads", async () => {
    stubTerminal(40, process.stderr);

    const { stderr } = captureStreams();
    const { progress } = report(createRichPrinter(), "default");

    progress?.("Uploading");
    progress?.(null);

    await vi.dynamicImportSettled();

    expect(stderr()).toBe("");
  });

  test.each([
    ["no terminal", undefined, "xterm"],
    ["a terminal unable to update a line", 40, "dumb"],
  ])("shows nothing on %s", async (_name, columns, term) => {
    vi.stubEnv("TERM", term);

    if (columns !== undefined) {
      stubTerminal(columns, process.stderr);
    }

    const { stderr } = captureStreams();

    report(createRichPrinter(), "default").progress?.("Uploading");

    await vi.dynamicImportSettled();

    expect(stderr()).toBe("");
  });
});

describe("createStatusLine", () => {
  function createLine(columns: number) {
    stubTerminal(columns, process.stderr);

    const { stderr } = captureStreams();
    const line = createStatusLine(process.stderr);

    function readShown() {
      return trim(at(split(stripVTControlCharacters(stderr()), "\r"), -2));
    }

    return { line, readShown };
  }

  test("times its text across counts and reports, starting over once cleared", () => {
    const { line, readShown } = createLine(40);

    line.show({
      kind: "progress",
      text: "Uploading",
      settled: 1,
    });

    vi.advanceTimersByTime(3000);

    expect(readShown()).toBe("Uploading  1  3s");

    line.show({
      kind: "progress",
      text: "Uploading",
      settled: 2,
    });

    line.hide();
    vi.advanceTimersByTime(62_000);

    line.show({
      kind: "progress",
      text: "Uploading",
      total: 9,
    });

    expect(readShown()).toBe("Uploading  0/9  1m05s");

    line.clear();
    line.show({ kind: "progress", text: "Uploading" });

    expect(readShown()).toBe("Uploading  0s");

    line.hide();
  });

  test.each([
    [20, "Uploading many photos", "Uploading man…  0s"],
    [
      40,
      "写真をアップロードする写真をアップロードする",
      "写真をアップロードする写真をアッ…  0s",
    ],
    [40, "Uploading\n\u001B[31mphotos\u001B[39m", "Uploading photos  0s"],
    [5, "Uploading", "0s"],
  ])("fits %i columns with %j", (columns, text, shown) => {
    const { line, readShown } = createLine(columns);

    line.show({ kind: "progress", text });

    expect(readShown()).toBe(shown);

    line.hide();
  });

  test("follows the terminal's width as it refreshes", () => {
    const { line, readShown } = createLine(40);

    line.show({ kind: "progress", text: "Uploading many photos" });
    Object.assign(process.stderr, { columns: 20 });
    vi.advanceTimersByTime(1000);

    expect(readShown()).toBe("Uploading man…  1s");

    line.hide();
  });
});
