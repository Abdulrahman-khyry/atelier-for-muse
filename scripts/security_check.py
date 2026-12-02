#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
security_check.py — automated security + release gate for Atelier for Muse.

Exits non-zero when any file in extension/ breaks the isolation contract, leaks
private data, or ships a non-English user-facing string:

  * innerHTML / outerHTML / insertAdjacentHTML / document.write
  * eval( / new Function( / Function("...")
  * document.cookie / localStorage / sessionStorage
  * XMLHttpRequest / WebSocket / fetch monkey-patching
  * fetch( outside bg.js (content scripts must never talk to the network)
  * "world": "MAIN" / <all_urls> / credentials:'include' / image/svg+xml literal
  * manifest: permissions != ['storage'] · fixed host_permissions · missing CSP ·
    web_accessible_resources · background !== bg.js · MAIN world content script
  * non-English (Arabic/Hebrew/Cyrillic/CJK) text in code or markup
  * local paths / usernames / secrets / tokens
  * createObjectURL without a matching revokeObjectURL in the same file
  * options.html: inline <script> or remote asset

Usage: python scripts/security_check.py [--root extension]
"""
import argparse
import json
import os
import re
import sys

RULES = [
    (r"\binnerHTML\b", "innerHTML"),
    (r"\bouterHTML\b", "outerHTML"),
    (r"insertAdjacentHTML", "insertAdjacentHTML"),
    (r"document\.write\s*\(", "document.write"),
    (r"\beval\s*\(", "eval("),
    (r"new\s+Function\s*\(", "new Function("),
    (r"\bFunction\s*\(\s*['\"]", "Function('...')"),
    (r"document\.cookie", "document.cookie"),
    (r"\blocalStorage\b", "localStorage"),
    (r"\bsessionStorage\b", "sessionStorage"),
    (r"\bXMLHttpRequest\b", "XMLHttpRequest"),
    (r"\bWebSocket\b", "WebSocket"),
    (r"['\"]world['\"]\s*:\s*['\"]MAIN['\"]", "world: MAIN"),
    (r"<all_urls>", "<all_urls>"),
    (r"credentials\s*:\s*['\"]include['\"]", "credentials: include"),
    (r"image/svg\+xml", "image/svg+xml literal"),
    (r"monkey|patch\s*\(\s*window\.fetch", "fetch monkey-patching"),
    (r"\bnavigator\.clipboard\b", "clipboard read"),
    (r"\bchrome\.(tabs|cookies|webRequest|scripting|debugger)\b", "privileged chrome API"),
]

# Any of these ranges means a non-English UI string is shipping.
NON_LATIN = re.compile(r"[\u0590-\u05FF\u0600-\u06FF\u0400-\u04FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]")

PATH_LEAKS = [
    (r"[A-Za-z]:\\\\Users\\\\[^\\s'\"]+", "windows user path"),
    (r"[A-Za-z]:\\\\(?!Users)[A-Za-z0-9 _-]+\\\\", "absolute windows path"),
    (r"/c/Users/[^\\s'\"]+", "msys user path"),
    (r"\bW:\\\\Users\\", "local user path"),
]

SECRETS = [
    (r"\bsk-[A-Za-z0-9_-]{16,}", "openai-style key"),
    (r"\bgh[pousr]_[A-Za-z0-9]{20,}", "github token"),
    (r"\bAIza[0-9A-Za-z_-]{20,}", "google api key"),
    (r"\bxox[baprs]-[A-Za-z0-9-]{10,}", "slack token"),
    (r"-----BEGIN [A-Z ]*PRIVATE KEY-----", "private key"),
    (r"\bBearer\s+[A-Za-z0-9._-]{20,}", "bearer token"),
    (r"(?i)\b(api[_-]?key|secret|password|passwd|token)\b\s*[:=]\s*['\"][^'\"]{8,}['\"]", "hardcoded credential"),
]

ALLOWED_PERMISSIONS = ["storage"]
TEXT_EXT = (".js", ".json", ".html", ".css", ".md")


def strip_comments(lines):
    """Return [(lineno, code_without_comments)] — comments are not code."""
    out = []
    in_block = False
    for i, raw in enumerate(lines, 1):
        line = raw
        if in_block:
            end = line.find("*/")
            if end == -1:
                continue
            line = line[end + 2:]
            in_block = False
        while True:
            start = line.find("/*")
            if start == -1:
                break
            end = line.find("*/", start + 2)
            if end == -1:
                line = line[:start]
                in_block = True
                break
            line = line[:start] + line[end + 2:]
        m = re.search(r"(^|[^:'\"])//", line)
        if m:
            line = line[:m.start(1) + (1 if m.group(1) else 0)]
        if line.strip():
            out.append((i, line))
    return out


def scan_text_rules(path, rel, is_js):
    """Apply the shared rules to code (comments stripped for JS)."""
    hits = []
    raw = open(path, encoding="utf-8", errors="replace").read()
    lines = raw.splitlines()

    # non-English UI + leaks + secrets (raw text, comments included for HTML/JSON)
    scan_lines = strip_comments(lines) if is_js else list(enumerate(lines, 1))
    for i, line in scan_lines:
        if "security-check: allow-i18n" in (lines[i - 1] if i - 1 < len(lines) else ""):
            continue
        if NON_LATIN.search(line):
            hits.append((rel, i, "non-english UI text", line.strip()[:110]))
        for rx, name in PATH_LEAKS:
            if re.search(rx, line):
                hits.append((rel, i, name, line.strip()[:110]))
        for rx, name in SECRETS:
            if re.search(rx, line):
                hits.append((rel, i, name, line.strip()[:110]))

    # isolation rules
    for i, line in scan_lines:
        if "security-check: allow-migration" in (lines[i - 1] if i - 1 < len(lines) else ""):
            continue
        for rx, name in RULES:
            if re.search(rx, line):
                hits.append((rel, i, name, line.strip()[:110]))

    # object-URL hygiene
    created = len(re.findall(r"createObjectURL\s*\(", raw))
    revoked = len(re.findall(r"revokeObjectURL\s*\(", raw))
    if created and not revoked:
        hits.append((rel, 0, "blob url leak", f"{created} createObjectURL and no revokeObjectURL"))

    # fetch only inside the service worker
    if is_js and os.path.basename(path) != "bg.js":
        for i, line in strip_comments(lines):
            if re.search(r"\bfetch\s*\(", line):
                hits.append((rel, i, "fetch in content script", line.strip()[:110]))
    return hits


def scan_manifest(path, rel):
    out = []
    try:
        m = json.load(open(path, encoding="utf-8"))
    except Exception as e:
        return [(rel, 0, "manifest-unparsable", str(e)[:80])]

    perms = m.get("permissions") or []
    if sorted(perms) != sorted(ALLOWED_PERMISSIONS):
        out.append((rel, 0, "permissions", "permissions must be exactly ['storage'], got " + str(perms)))
    if m.get("host_permissions"):
        out.append((rel, 0, "host_permissions", "fixed host_permissions are forbidden (use optional_host_permissions)"))
    if not m.get("optional_host_permissions"):
        out.append((rel, 0, "optional_host_permissions", "missing optional_host_permissions"))
    csp = (m.get("content_security_policy") or {}).get("extension_pages", "")
    if "script-src 'self'" not in csp or "object-src 'none'" not in csp:
        out.append((rel, 0, "csp", "strict extension_pages CSP missing"))
    if m.get("web_accessible_resources"):
        out.append((rel, 0, "web_accessible_resources", "must be omitted"))
    for cs in m.get("content_scripts", []):
        if cs.get("world") == "MAIN":
            out.append((rel, 0, "content_scripts.world", "MAIN world is forbidden"))
    if (m.get("background") or {}).get("service_worker") != "bg.js":
        out.append((rel, 0, "background", "expected bg.js service worker"))
    for key, rel_path in (m.get("icons") or {}).items():
        if not os.path.isfile(os.path.join(os.path.dirname(path), rel_path)):
            out.append((rel, 0, "icon-missing", rel_path))
    if not m.get("icons"):
        out.append((rel, 0, "icons", "extension icons are required"))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "extension"))
    args = ap.parse_args()
    root = args.root
    if not os.path.isdir(root):
        print("no extension dir at", root)
        return 2

    findings = []
    for name in sorted(os.listdir(root)):
        p = os.path.join(root, name)
        if not os.path.isfile(p):
            continue
        if name.endswith(".js"):
            findings += scan_text_rules(p, name, True)
        elif name == "manifest.json":
            findings += scan_manifest(p, "manifest.json")
            findings += scan_text_rules(p, name, False)
        elif name.endswith(".html"):
            findings += scan_text_rules(p, name, False)
            html = open(p, encoding="utf-8", errors="replace").read()
            if re.search(r"<script(?![^>]*src=)", html, re.I):
                findings.append((name, 0, "inline script", "inline <script> block found"))
            for m in re.finditer(r'(src|href)\s*=\s*["\']https?://', html, re.I):
                findings.append((name, 0, "remote asset", m.group(0)))

    print("=" * 74)
    print("Atelier for Muse - security gate  |  root:", root)
    print("=" * 74)
    if not findings:
        print("PASS - 0 violations (isolation, English-only UI, no secrets or local paths, blob URLs revoked).")
        return 0

    for rel, line, rule, ctx in findings:
        loc = f"{rel}:{line}" if line else rel
        print(f"FAIL  {loc:28s} [{rule}]  {ctx}")
    print("-" * 74)
    print(f"{len(findings)} violation(s)")
    return 1


if __name__ == "__main__":
    sys.exit(main())
