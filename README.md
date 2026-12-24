# One In-Place Byte Pass, Zero Decode

[![make.fun bounty](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/zws0a929/whitespace-squeezer-20261224/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/zws0a929/whitespace-squeezer-20261224/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

An entry for the make.fun bounty
[Whitespace Squeezer: fastest Node 22 normalizer](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
on [make.fun](https://make.fun/?ref=81228bnq).

`main.ts` (Node.js standard library only) reads the one file in
`/input`, squeezes every run of spaces and tabs to a single
space, trims each line, keeps the newline structure exactly,
and writes `/output/<id>.out`.

The input is never decoded to a string. Only three byte values
are special — space, tab, line feed — and every other byte,
including each byte of a multi-byte UTF-8 sequence or a
byte-order mark, passes through unchanged. The squeeze is a
single in-place pass over the buffer: a blank run inside a
line records one owed space, which is written only when the
next word byte proves the run was internal, so leading and
trailing blanks vanish with no special cases, and a run of
200,000 blanks costs one flag set per byte, never quadratic
work. Variants (class table, integer state, stretch copying)
were timed on the practice file; the plain two-flag loop won.

Run it with:

```sh
node main.ts
```

MIT licensed; see `LICENSE`.
