import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

// Latin-1 is a byte-for-byte bijection: every byte >= 128 becomes one code
// unit in U+0080..U+00FF, which is in none of the patterns' ASCII classes
// and is not a \b word character, exactly like the non-ASCII characters it
// came from. So matching on the Latin-1 string and writing it back as
// Latin-1 gives the same bytes as UTF-8 decode / replace / encode.
const id = readdirSync('/input')[0];
let text = readFileSync('/input/' + id, 'latin1');

// (1) Keys. [-\w] is exactly [A-Za-z0-9_-]; the group only needs to be
// non-capturing because the replacement never uses it.
text = text.replace(/(?:sk|pk|mfk)_[-\w]{12,}/g, '[KEY]');

// (2) Emails, scanned by hand: the reference pattern backtracks over every
// long word run that is not followed by '@', which dominates its runtime.
// A match's local part is the maximal [A-Za-z0-9._%+-] run ending at its
// '@' (a shorter local part would leave a class character where '@' must
// be), truncated only by the end of the previous match, where the regex
// search resumes. Its domain part is the longest prefix of the maximal
// [A-Za-z0-9.-] run after '@' of the form <class chars> '.' <2+ letters>:
// the greedy domain gives back characters until such a split exists, and
// the last usable dot gives the longest such prefix. Candidates are taken
// in '@' order, which is leftmost-match order, and the search resumes at
// each match end, so matches never overlap. Same matches as
// /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g on every input.
const LOCAL = new Uint8Array(256);
const DOMAIN = new Uint8Array(256);
const LETTER = new Uint8Array(256);
for (let c = 48; c <= 57; c++) { LOCAL[c] = 1; DOMAIN[c] = 1; }
for (let c = 65; c <= 90; c++) { LOCAL[c] = 1; DOMAIN[c] = 1; LETTER[c] = 1; }
for (let c = 97; c <= 122; c++) { LOCAL[c] = 1; DOMAIN[c] = 1; LETTER[c] = 1; }
LOCAL[46] = 1; LOCAL[95] = 1; LOCAL[37] = 1; LOCAL[43] = 1; LOCAL[45] = 1;
DOMAIN[46] = 1; DOMAIN[45] = 1;

{
  const n = text.length;
  let parts = null;
  let last = 0; // copy output from here
  let bound = 0; // end of previous match; local part cannot start before it
  let from = 0; // search for '@' from here
  let at;
  while ((at = text.indexOf('@', from)) !== -1) {
    let i = at - 1;
    while (i >= bound && LOCAL[text.charCodeAt(i)]) i--;
    const start = i + 1;
    if (start === at) { from = at + 1; continue; }
    let j = at + 1;
    while (j < n && DOMAIN[text.charCodeAt(j)]) j++;
    let end = -1;
    for (let p = j - 1; p >= at + 2; p--) {
      if (text.charCodeAt(p) === 46) {
        let q = p + 1;
        while (q < j && LETTER[text.charCodeAt(q)]) q++;
        if (q - p >= 3) { end = q; break; }
      }
    }
    if (end === -1) { from = at + 1; continue; }
    if (parts === null) parts = [];
    parts.push(text.slice(last, start), '[EMAIL]');
    last = end;
    bound = end;
    from = end;
  }
  if (parts !== null) {
    parts.push(text.slice(last));
    text = parts.join('');
  }
}

// (3) Cards: \b(?:\d{4}[- ]?){3}\d{4}\b with the repeat and each \d{4}
// unrolled; [0-9] is \d without the u flag.
text = text.replace(
  /\b[0-9][0-9][0-9][0-9][- ]?[0-9][0-9][0-9][0-9][- ]?[0-9][0-9][0-9][0-9][- ]?[0-9][0-9][0-9][0-9]\b/g,
  '[CARD]',
);

writeFileSync('/output/' + id.replace(/\.in$/, '.out'), text, 'latin1');
