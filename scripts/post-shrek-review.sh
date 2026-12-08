#!/usr/bin/env bash
# Sticky PR comment; marker <!-- emerald-shrek-review -->. Args: VERDICT b1 [b2]
set -euo pipefail
MARKER='<!-- emerald-shrek-review -->'
VERDICT="${1:?}" B1="${2:?}" B2="${3:-}"
: "${GITHUB_TOKEN:?}" "${GITHUB_REPOSITORY:?}" "${PR_NUMBER:?}"
API="https://api.github.com/repos/${GITHUB_REPOSITORY}"
H=(-H "Authorization: Bearer ${GITHUB_TOKEN}" -H "Accept: application/vnd.github+json")
BODY="${MARKER}
**Verdict: ${VERDICT}**
- ${B1}"
[[ -n "$B2" ]] && BODY="${BODY}
- ${B2}"
EXISTING="$(curl -fsS "${H[@]}" "$API/issues/$PR_NUMBER/comments?per_page=100" | MARKER="$MARKER" node -e '
let d="";process.stdin.on("data",c=>d+=c);process.stdin.on("end",()=>{
  const h=JSON.parse(d).find(c=>String(c.body||"").includes(process.env.MARKER));
  process.stdout.write(h?String(h.id):"");
});')"
PAYLOAD="$(BODY="$BODY" node -e 'process.stdout.write(JSON.stringify({body:process.env.BODY}))')"
if [[ -n "$EXISTING" ]]; then
  curl -fsS "${H[@]}" -X PATCH -d "$PAYLOAD" "$API/issues/comments/$EXISTING" >/dev/null
else
  curl -fsS "${H[@]}" -X POST -d "$PAYLOAD" "$API/issues/$PR_NUMBER/comments" >/dev/null
fi
