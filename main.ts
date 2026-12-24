// Whitespace Squeezer — one in-place byte pass, zero decode.
//
// The whole job is defined over three byte values: space (0x20),
// tab (0x09) and line feed (0x0a). Every other byte — including
// every byte of a multi-byte UTF-8 sequence, a byte-order mark,
// a vertical tab, a no-break space — is ordinary text that must
// pass through unchanged and in order. So the input is never
// decoded to a string: decoding would cost time, and it would
// also invite the classic bugs (trim() eating Unicode spaces,
// a decoder dropping a leading BOM, a character split across
// read chunks). Bytes in, bytes out.
//
// Normalization, restated as a state machine over one line:
//   - a run of blanks between two words becomes one space;
//   - blanks before the first word of a line vanish;
//   - blanks after the last word of a line vanish;
//   - the line feed itself is always kept, exactly where it was;
//   - a final line with no line feed gains none.
//
// The trick that makes one pass enough is to never write a
// blank when it is seen. A blank run inside a line only records
// that one space is owed ("pending"); the space is written when
// the next real byte of the same line proves the run was
// internal. If a line feed (or the end of the file) comes
// first, the owed space is simply forgotten, which is exactly
// the trailing-trim rule. Blanks seen before any word on the
// line owe nothing, which is the leading-trim rule. Empty and
// all-blank lines therefore collapse to nothing between their
// line feeds, with no special case.
//
// The pass is in place: the write cursor never passes the read
// cursor, because the output is never longer than the input
// (every run of blanks shrinks to at most one byte, and every
// other byte maps to itself). So one buffer serves as both
// input and output, and the answer is its prefix. No second
// allocation, no copying of unchanged stretches, no regex —
// and in particular nothing whose cost grows with the square
// of a blank run's length: a run of 200,000 blanks is just
// 200,000 iterations of a branch that sets a flag already set.

import { chmodSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// The grader mounts one test file in the input directory and
// expects the answer in the output directory under the same id.
// Outside a container the local grader hands the directories
// over through the environment instead.
const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The only file in the input directory is "<id>.in"; the answer
// is "<id>.out". The id changes from test to test, so it is
// read from the directory rather than assumed.
const name = readdirSync(inputDir)[0];
const buf = readFileSync(inputDir + "/" + name);

// Squeeze buf in place and return the length of the result.
//
// The loop body is deliberately plain: two boolean flags and
// three comparisons, blanks tested first. Variants were timed
// on the 2.8 MB practice file — a 256-entry class table, a
// single integer state, testing "ordinary byte" first, a while
// loop — and none beat this shape; the table and the reordered
// test were both a little slower, because the extra load or
// comparison is paid on every byte while the branch predictor
// already handles the blank/word alternation well. Copying
// unchanged stretches whole with a memmove loses too: most
// stretches between blank runs are short words, so the scan
// for the next blank costs as much as copying byte by byte,
// and then the copy is paid on top. One pass, one buffer, and
// the simplest test first is what the timings support.
function squeeze(b) {
  const n = b.length;
  let w = 0; // write cursor; invariant: w <= read cursor
  let pending = false; // one space owed to the next word byte
  let inLine = false; // a word byte has been written on this line
  for (let i = 0; i < n; i++) {
    const c = b[i];
    if (c === 0x20 || c === 0x09) {
      // A blank: owe a space only if the line already holds a
      // word. Repeated blanks keep owing the same one space.
      if (inLine) pending = true;
    } else if (c === 0x0a) {
      // End of line: any owed space was trailing blanks, so it
      // is dropped; the line feed itself is always kept.
      b[w++] = 0x0a;
      inLine = false;
      pending = false;
    } else {
      // A word byte: pay the owed space first, then the byte.
      if (pending) {
        b[w++] = 0x20;
        pending = false;
      }
      b[w++] = c;
      inLine = true;
    }
  }
  // End of file: an owed space was trailing blanks on a final
  // line with no line feed, so it is dropped too, and no line
  // feed is invented. w is the exact output length; for an
  // empty input it is 0 and an empty file is still written.
  return w;
}

const outLength = squeeze(buf);
const outName = name.slice(0, -3) + ".out";
const outPath = outputDir + "/" + outName;
writeFileSync(outPath, buf.subarray(0, outLength), { mode: 0o644 });
// The mode above is masked by the process umask; set the
// permissions outright so the grader can always read the file.
chmodSync(outPath, 0o644);
