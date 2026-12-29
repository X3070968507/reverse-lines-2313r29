// Reverse the lines of a file, byte for byte.
//
// Only the LF byte (0x0a) separates lines. Every other byte -- CR, a UTF-8
// BOM, NUL, spaces, tabs -- is ordinary line content and is copied through
// unchanged, so the input is handled as raw bytes and never decoded as text.
// A trailing LF terminates the last line instead of starting a phantom empty
// one; the output writes each reversed line followed by a single LF, and an
// empty input produces empty output.
//
// Two ways to run it:
//   node main.ts <input-file>   writes the reversed lines to standard output
//                               ("-" reads standard input instead)
//   node main.ts                grader mode: every <id>.in under
//                               $MAKEFUN_INPUT_DIR (default /input) becomes
//                               <id>.out under $MAKEFUN_OUTPUT_DIR
//                               (default /output)

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LF = 0x0a;

function reverseLines(data: Buffer): Buffer {
  if (data.length === 0) {
    return Buffer.alloc(0);
  }

  // Record where each line starts: offset 0, and the offset just past
  // every LF byte.
  const starts: number[] = [0];
  for (let i = 0; i < data.length; i++) {
    if (data[i] === LF) {
      starts.push(i + 1);
    }
  }
  // When the file ends with LF, the offset past that final LF is the end of
  // the file, not the start of another (empty) line.
  if (starts[starts.length - 1] === data.length) {
    starts.pop();
  }

  const newline = Buffer.from([LF]);
  const pieces: Buffer[] = [];
  for (let k = starts.length - 1; k >= 0; k--) {
    const start = starts[k];
    let end: number;
    if (k + 1 < starts.length) {
      // The next line starts one byte past this line's LF terminator.
      end = starts[k + 1] - 1;
    } else if (data[data.length - 1] === LF) {
      end = data.length - 1;
    } else {
      end = data.length;
    }
    pieces.push(data.subarray(start, end));
    pieces.push(newline);
  }
  return Buffer.concat(pieces);
}

function main(): void {
  const arg = process.argv[2];
  if (arg !== undefined) {
    const data = arg === "-" ? readFileSync(0) : readFileSync(arg);
    process.stdout.write(reverseLines(data));
    return;
  }

  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  for (const name of readdirSync(inputDir)) {
    if (!name.endsWith(".in")) {
      continue;
    }
    const data = readFileSync(join(inputDir, name));
    const outName = name.slice(0, -".in".length) + ".out";
    writeFileSync(join(outputDir, outName), reverseLines(data));
  }
}

main();
