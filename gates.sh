#!/usr/bin/env bash
# gates.sh — the runnable half of phase 7. Every check here is binary; no taste involved.
#
#   ./gates.sh                 run every gate against ./src
#   ./gates.sh app/            run against a subtree
#   SKIP_BUILD=1 ./gates.sh    skip build + typecheck (fast pass while iterating)
#   NO_COLOR=1 ./gates.sh      plain output for CI logs
#
# Exit 0 = no FAIL. Exit 1 = at least one FAIL. WARN needs a human and does not fail the run.
#
# Uses ripgrep when present, plain POSIX grep otherwise. No other dependencies.

set -uo pipefail
SRC="${1:-src}"
FAILED=0; WARNED=0; PASSED=0

if [ -n "${NO_COLOR:-}" ] || [ ! -t 1 ]; then
  bold=; red=; grn=; ylw=; dim=; off=
else
  bold=$'\033[1m'; red=$'\033[31m'; grn=$'\033[32m'; ylw=$'\033[33m'; dim=$'\033[2m'; off=$'\033[0m'
fi

have() { command -v "$1" >/dev/null 2>&1; }
if have rg; then ENGINE=rg; else ENGINE=grep; fi

CODE_EXT="ts tsx js jsx mjs cjs css scss vue svelte astro html"

# scan <pattern> [ci] [ext,ext] — prints file:line:text for every match under $SRC
scan() {
  local pat="$1" ci="${2:-}" exts="${3:-}"
  if [ "$ENGINE" = rg ]; then
    local a=(-n --no-heading); [ -n "$ci" ] && a+=(-i)
    if [ -n "$exts" ]; then a+=(-g "*.{${exts}}"); fi
    rg "${a[@]}" -e "$pat" "$SRC" 2>/dev/null
  else
    local inc=() e
    if [ -n "$exts" ]; then
      local IFS=','; for e in $exts; do inc+=(--include="*.$e"); done
    else
      for e in $CODE_EXT; do inc+=(--include="*.$e"); done
    fi
    local a=(-rEn); [ -n "$ci" ] && a+=(-i)
    grep "${a[@]}" "${inc[@]}" -e "$pat" "$SRC" 2>/dev/null
  fi
}

emit() { # emit <fail|warn> <name> <ref> <matches>
  local level="$1" name="$2" ref="$3" body="$4" n=0
  [ -n "$body" ] && n=$(printf '%s\n' "$body" | wc -l | tr -d ' ')
  if [ "$n" -eq 0 ]; then
    printf '%s  PASS%s  %-36s %s\n' "$grn" "$off" "$name" "$dim$ref$off"; PASSED=$((PASSED+1))
  elif [ "$level" = warn ]; then
    printf '%s  WARN%s  %-36s %s%s (%d)%s\n' "$ylw" "$off" "$name" "$dim" "$ref" "$n" "$off"
    printf '%s\n' "$body" | head -6 | cut -c1-140 | sed 's/^/        /'; WARNED=$((WARNED+1))
  else
    printf '%s  FAIL%s  %-36s %s%s (%d)%s\n' "$red" "$off" "$name" "$dim" "$ref" "$n" "$off"
    printf '%s\n' "$body" | head -6 | cut -c1-140 | sed 's/^/        /'; FAILED=$((FAILED+1))
  fi
}

# gate <fail|warn> <name> <ref> <pattern> [ci] [exts] [exclude-regex]
gate() {
  local level="$1" name="$2" ref="$3" pat="$4" ci="${5:-}" exts="${6:-}" excl="${7:-}"
  local out; out="$(scan "$pat" "$ci" "$exts" || true)"
  [ -n "$excl" ] && out="$(printf '%s\n' "$out" | grep -vE "$excl" || true)"
  out="$(printf '%s' "$out" | sed '/^$/d')"
  emit "$level" "$name" "$ref" "$out"
}

TESTS='\.(test|spec|stories)\.|__tests__|node_modules'

[ -d "$SRC" ] || { echo "${red}No such directory: $SRC${off}" >&2; exit 2; }
echo; echo "${bold}build-web-app gates${off}  ${dim}target: $SRC · engine: $ENGINE${off}"

# ── 1. Build and types ────────────────────────────────────────────────────────
echo; echo "${bold}1. Build${off}"
if [ "${SKIP_BUILD:-}" = 1 ]; then
  printf '%s  SKIP%s  %-36s %sSKIP_BUILD=1%s\n' "$ylw" "$off" "build · lint · typecheck" "$dim" "$off"
elif [ -f package.json ]; then
  for step in build lint; do
    if grep -qE "\"$step\"[[:space:]]*:" package.json 2>/dev/null; then
      if npm run "$step" >"/tmp/gate-$step.log" 2>&1; then
        printf '%s  PASS%s  %-36s\n' "$grn" "$off" "npm run $step"; PASSED=$((PASSED+1))
      else
        printf '%s  FAIL%s  %-36s %s/tmp/gate-%s.log%s\n' "$red" "$off" "npm run $step" "$dim" "$step" "$off"
        tail -4 "/tmp/gate-$step.log" | sed 's/^/        /'; FAILED=$((FAILED+1))
      fi
    fi
  done
  if [ -f tsconfig.json ]; then
    if npx --no-install tsc --noEmit >/tmp/gate-tsc.log 2>&1; then
      printf '%s  PASS%s  %-36s\n' "$grn" "$off" "tsc --noEmit"; PASSED=$((PASSED+1))
    else
      printf '%s  FAIL%s  %-36s %s/tmp/gate-tsc.log%s\n' "$red" "$off" "tsc --noEmit" "$dim" "$off"
      tail -4 /tmp/gate-tsc.log | sed 's/^/        /'; FAILED=$((FAILED+1))
    fi
  fi
else
  printf '%s  SKIP%s  %-36s %sno package.json%s\n' "$ylw" "$off" "build · lint · typecheck" "$dim" "$off"
fi

# ── 2. Token discipline — empty by construction if phase 1 held ───────────────
echo; echo "${bold}2. Token discipline${off}"
gate fail "raw hex outside token file" "tokens.md" \
  '#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?\b' "" "" "tokens\.|theme\.|globals\.css|\.svg:|$TESTS"
gate fail "framework palette classes" "A109" \
  '\b(bg|text|border|ring|from|to|via)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}\b'
gate fail "arbitrary off-scale values" "tokens.md" '\[[0-9]+(px|rem)\]'
gate fail "z-index escape hatch"       "tokens.md" '(z-index:[[:space:]]*9{3,}|z-\[9{3,})'
gate warn "!important"                 "tokens.md" '!important'
gate fail "shadcn default radius"      "A109"     '\-\-radius:[[:space:]]*0\.(5|625)rem'

# ── 3. Placeholder and honesty ────────────────────────────────────────────────
echo; echo "${bold}3. Placeholder and honesty${off}"
gate fail "placeholder identities" "A101" 'lorem ipsum|john doe|jane doe|@example\.com|\bAcme\b' ci "" "$TESTS"
gate warn "fabricated metrics"     "A102" '99\.9+%|10,?000\+|Trusted by [0-9]' "" "" "$TESTS"
# comment lines excluded: the tell is an em dash the user reads, not one in a note to yourself
# Flanked by word characters = an em dash inside a sentence (A105). A bare glyph is the A32
# empty-cell mark and is exempt, so the two rules stop contradicting each other.
gate fail "em dashes in UI prose"  "A105" '[[:alnum:]][[:space:]]*—[[:space:]]*[[:alnum:]]' "" "ts,tsx,js,jsx,vue,svelte,astro" "$TESTS|:[0-9]+:[[:space:]]*(//|\*|/\*|#)"
gate warn "leftover TODO/FIXME"    "A101" '\b(TODO|FIXME|XXX|HACK)\b' "" "" "$TESTS"
gate warn "marketing register in-app" "copy.md"   '(empower|unlock|seamless|streamline|supercharge|effortless|world-class|game-chang)' ci "" "$TESTS"

# ── 4. Accessibility statics ──────────────────────────────────────────────────
echo; echo "${bold}4. Accessibility${off}"
gate fail "div with onClick"        "A90" '<div[^>]*onClick'
gate warn "outline removed"         "A88" '(outline:[[:space:]]*none|outline-none)'
gate warn "positive tabIndex"       "A89" 'tabIndex=\{?[1-9]'
# Only flag files using 100vh that never mention dvh/svh — the two-line fallback is legitimate,
# and a gate that fails the skill's own prescribed pattern is worse than no gate.
vhf="$(scan '100vh' "" "css,scss,tsx,jsx,ts,js" | cut -d: -f1 | sort -u || true)"
vhbad=""
for f in $vhf; do grep -q '100dvh' "$f" 2>/dev/null || grep -q '100svh' "$f" 2>/dev/null || vhbad="$vhbad$f"$'
'; done
emit warn "100vh with no dvh fallback" "A174" "$(printf '%s' "$vhbad" | sed '/^$/d')"
img="$(scan '<img' | grep -v 'alt=' || true)"; emit warn "images without alt" "harden.md" "$img"

# ── 5. State coverage ─────────────────────────────────────────────────────────
echo; echo "${bold}5. State coverage${off}"
gate warn "spinner as loading state" "A61"  'animate-spin'
gate fail "generic error string"     "A104" 'something went wrong|an error occurred' ci
gate fail "generic empty state"      "A63"  '>[[:space:]]*(No data|No results|Nothing here|No items)[[:space:]]*<' ci
gate warn "view state not in URL"    "A93"  '(const|let)[[:space:]]*\[[a-zA-Z]*(filter|sort|page|search|query|tab|status)[a-zA-Z]*,[^]]*\][[:space:]]*=[[:space:]]*useState'
# fetch inside an effect — file-level heuristic, portable
fe=""
for f in $(scan 'useEffect\(' "" "ts,tsx,js,jsx" | cut -d: -f1 | sort -u); do
  grep -q 'fetch(\|axios\.' "$f" 2>/dev/null && fe="$fe$f"$'\n'
done
emit warn "fetch inside useEffect" "A117" "$(printf '%s' "$fe" | sed '/^$/d')"

# ── 6. Security ───────────────────────────────────────────────────────────────
echo; echo "${bold}6. Security${off}"
gate warn "client-exposed env vars"   "A119"     '(NEXT_PUBLIC_|VITE_|REACT_APP_)'
# One reviewed use: JsonLd writes server-built JSON with `<` escaped, the pattern the Next JSON-LD guide gives.
gate fail "dangerouslySetInnerHTML"   "harden.md" 'dangerouslySetInnerHTML' "" "" '^src/lib/json-ld\.tsx:'
gate fail "any-typed request input"   "A121"     '(req|request|body|input|params)[[:space:]]*:[[:space:]]*any\b'
gate warn "unchecked process.env"     "wiring.md" 'process[.]env[.][A-Z_]+!'

sa="$(scan "'use server'" | cut -d: -f1 | sort -u || true)"
if [ -n "$sa" ]; then
  bad=""
  for f in $sa; do
    grep -qE 'requireSession|requireAuth|getSession|auth\(|getUser\(' "$f" 2>/dev/null || bad="$bad$f"$'\n'
  done
  emit fail "server actions without auth" "A118" "$(printf '%s' "$bad" | sed '/^$/d')"
fi

for d in .next/static dist build out public; do
  [ -d "$d" ] || continue
  h="$(grep -rEn 'sk_live|sk_test|BEGIN [A-Z ]*PRIVATE KEY|SERVICE_ROLE|SUPABASE_SERVICE' "$d" 2>/dev/null || true)"
  emit fail "secrets in bundle ($d)" "A119" "$(printf '%s' "$h" | sed '/^$/d')"
done

# ── 7. Bundle ─────────────────────────────────────────────────────────────────
echo; echo "${bold}7. Bundle${off}"
gate warn "barrel imports of big libs" "A122" \
  "from '(lucide-react|react-icons|@mui/material|@mui/icons-material|lodash|date-fns|@tabler/icons-react)'"

# ── Summary ───────────────────────────────────────────────────────────────────
echo
if [ "$FAILED" -eq 0 ] && [ "$WARNED" -eq 0 ]; then
  echo "${grn}${bold}All $PASSED gates green.${off}"
elif [ "$FAILED" -eq 0 ]; then
  echo "${ylw}${bold}$WARNED warning(s)${off}, $PASSED passed. Read each warning — it is a gate a machine cannot decide."
else
  echo "${red}${bold}$FAILED gate(s) failed${off}, $WARNED warning(s), $PASSED passed."
fi
echo "${dim}Mechanical half only. The exercise list and judge pass in references/verify.md"
echo "find more than every gate here combined — run those too.${off}"; echo

[ "$FAILED" -eq 0 ]
