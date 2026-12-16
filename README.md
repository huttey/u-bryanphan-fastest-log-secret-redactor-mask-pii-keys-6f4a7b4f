# Fastest Log Secret Redactor: Mask PII & Keys

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/huttey/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/huttey/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Entry for the make.fun bounty `u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f`
(repo `huttey/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f`).
Join make.fun with my referral: https://make.fun/r/rsq9xkyh

## Approach

`main.ts` (Node 22, standard library only) reads the only file in `/input`,
applies the three replacements in order — keys, then emails, then cards —
and writes `/output/<id>.out`, leaving every other byte untouched.

The reference implementation (UTF-8 decode, three regex replaces, UTF-8
encode) spends most of its time in the email pattern, which backtracks over
every long word run that is not followed by `@`. This entry keeps the exact
same semantics with three changes:

- **Latin-1 instead of UTF-8.** Latin-1 is a byte-for-byte bijection; bytes
  >= 128 become code units in U+0080..U+00FF, which are in none of the
  patterns' ASCII classes and are not `\b` word characters, exactly like the
  non-ASCII characters they came from.
- **Hand-scanned email pass.** A match's local part is the maximal
  local-class run ending at its `@` (truncated only where the previous match
  ended, where the regex search resumes), and its domain part is the longest
  prefix of the domain-class run after `@` of the form
  `<class chars> '.' <2+ letters>` — the last usable dot. Candidates are
  taken in `@` order (leftmost-match order) and the search resumes at each
  match end. This is the same set of matches as the email regex on every
  input, without the backtracking.
- **Cheaper equivalent regexes** for keys (non-capturing group, `[-\w]` for
  `[A-Za-z0-9_-]`) and cards (repeat and digit groups unrolled, `[0-9]` for
  `\d`).

Verified byte-for-byte against all kit examples and fuzzed against the
reference implementation on tricky inputs (keys inside emails, email/card
adjacency, TLD backtracking, near-misses, non-ASCII, CRLF).
