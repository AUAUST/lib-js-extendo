import type { WriteStream } from "node:tty";

const noticeDelay = 200;

const eraseLine = "\r\u001B[K";

/**
 * Awaits `task`, showing `message` on a line of `output` while it lasts
 * long enough to notice.
 */
export async function awaitNoticed<Result>(
  message: string,
  task: Promise<Result>,
  output: WriteStream,
): Promise<Result> {
  let noticed = false;

  const notice = setTimeout(() => {
    noticed = true;

    output.write(`${message}…`);
  }, noticeDelay);

  try {
    return await task;
  } finally {
    clearTimeout(notice);

    if (noticed) {
      output.write(eraseLine);
    }
  }
}
