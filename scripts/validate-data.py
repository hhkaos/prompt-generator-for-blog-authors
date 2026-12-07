#!/usr/bin/env python3
"""Validate data/**.json. No dependencies: runs before the app exists and in CI.

Superseded in part by the zod schemas at M1, but kept: this is the only check
that runs without a build, and the promise/placeholder checks below are the
ones that caught real bugs.
"""
import json, re, sys, glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
errors, warnings = [], []
def err(m): errors.append(m)
def warn(m): warnings.append(m)

def load(rel):
    with open(os.path.join(ROOT, rel)) as f:
        return json.load(f)

# ---------------------------------------------------------------- placeholders
PROFILE = {f["key"] for f in load("data/org-profile.json")["fields"]}
# Resolved from the blog itself or computed by the assembler, not from the profile.
INTRINSIC = {
    "topic", "blog_type", "tones", "styles", "reading_time",
    "journey_phase", "cta", "point_of_view", "related_content",
}
# Only meaningful inside a lineTemplate.
TEMPLATE_ONLY = {"values"}
# Gating keys for `requires` that are conditions, not substitutable values.
CONDITIONS = {"blog_type_preparation", "blog_type_checklist"}

KNOWN = PROFILE | INTRINSIC | TEMPLATE_ONLY
PH = re.compile(r"\{\{([a-z_]+)\}\}")

def walk(node, path, inside_template=False):
    if isinstance(node, dict):
        for k, v in node.items():
            walk(v, f"{path}.{k}", inside_template or k == "lineTemplate")
    elif isinstance(node, list):
        for n, v in enumerate(node):
            walk(v, f"{path}[{n}]", inside_template)
    elif isinstance(node, str):
        for key in PH.findall(node):
            if key not in KNOWN:
                err(f"{path}: unknown placeholder {{{{{key}}}}}")
            elif key in TEMPLATE_ONLY and not inside_template:
                err(f"{path}: {{{{{key}}}}} is only valid inside a lineTemplate")

for f in sorted(glob.glob(os.path.join(ROOT, "data/**/*.json"), recursive=True)):
    rel = os.path.relpath(f, ROOT)
    try:
        walk(json.load(open(f)), rel)
    except json.JSONDecodeError as e:
        err(f"{rel}: invalid JSON — {e}")

# --------------------------------------------------------------------- phases
blog_types = load("data/blog-types.json")["options"]
types_with = {
    "blog_type_preparation": {t["id"] for t in blog_types if t.get("preparation")},
    "blog_type_checklist":   {t["id"] for t in blog_types if t.get("checklist")},
}
seen_option_ids = set()

for f in sorted(glob.glob(os.path.join(ROOT, "data/phases/*.json"))):
    rel = os.path.relpath(f, ROOT)
    d = json.load(open(f))
    valid = {}
    for s in d["sections"]:
        ids = [o["id"] for o in s.get("options", [])]
        dupes = {i for i in ids if ids.count(i) > 1}
        if dupes:
            err(f"{rel}: duplicate option ids in '{s['key']}': {sorted(dupes)}")
        valid[s["key"]] = set(ids)
        for o in s.get("options", []):
            # An option may not promise content that no section injects.
            if o.get("pairsWith") and o["pairsWith"] not in {x["key"] for x in d["sections"]}:
                err(f"{rel}: option '{o['id']}' pairsWith '{o['pairsWith']}', which is not a section")
        # A fromConfig section gated on a blog-type capability needs types providing it.
        for key in s.get("requires", []):
            if key in types_with and not types_with[key]:
                err(f"{rel}: section '{s['key']}' requires '{key}', which no blog type provides")
    # Every section an option pairs with must be reachable.
    for p in d.get("presets", []):
        for k, ids in p["sections"].items():
            if k not in valid:
                err(f"{rel}: preset '{p['name']}' targets unknown section '{k}'")
                continue
            for i in ids:
                if i not in valid[k]:
                    err(f"{rel}: preset '{p['name']}' references unknown option '{i}' in '{k}'")
    shipped = [p for p in d.get("presets", []) if p.get("isShippedDefault")]
    if len(shipped) != 1:
        err(f"{rel}: expected exactly one preset with isShippedDefault, found {len(shipped)}")
    else:
        defaults = {s["key"]: sorted(o["id"] for o in s.get("options", []) if o.get("default"))
                    for s in d["sections"] if s.get("options")}
        if {k: sorted(v) for k, v in shipped[0]["sections"].items()} != defaults:
            err(f"{rel}: shipped-default preset does not match the `default: true` options")

# ----------------------------------------------------------------- blog types
for t in blog_types:
    if not t.get("structure"):
        err(f"blog-types: '{t['id']}' has no structure")
    for part in t.get("structure", []):
        if not part.get("guidance"):
            warn(f"blog-types: '{t['id']}' part '{part['part']}' has no guidance")

# --------------------------------------------------------------------- report
for w in warnings:
    print(f"warning: {w}")
for e in errors:
    print(f"error: {e}")
print(f"\n{len(errors)} error(s), {len(warnings)} warning(s)")
sys.exit(1 if errors else 0)
