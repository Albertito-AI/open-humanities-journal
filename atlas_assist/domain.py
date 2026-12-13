"""Reconcile public article pagination with the declared issue span."""

import re

DESCRIPTION = (
    "Find gaps, overlaps, duplicate slugs and misplaced articles in public journal metadata. "
    "Use printed page ranges, not PDF viewer indices or private submission material."
)
_FIELDS = {
    key: {"type": "string", "minLength": 1, "maxLength": limit}
    for key, limit in (("slug", 160), ("issueSlug", 160), ("pages", 32))
}
SCHEMA = {
    "type": "object", "additionalProperties": False,
    "properties": {
        "issueSlug": _FIELDS["issueSlug"], "pages": _FIELDS["pages"],
        "articles": {"type": "array", "minItems": 1, "maxItems": 80,
                     "items": {"type": "object", "properties": _FIELDS,
                               "required": list(_FIELDS), "additionalProperties": False}},
    },
    "required": ["issueSlug", "pages", "articles"],
}
EXAMPLE = {
    "issueSlug": "example", "pages": "1–20",
    "articles": [
        {"slug": "first", "issueSlug": "example", "pages": "1–8"},
        {"slug": "second", "issueSlug": "example", "pages": "8–18"},
    ],
}


def _span(value):
    match = re.fullmatch(r"([1-9][0-9]{0,6})(?:\s*[-–]\s*([1-9][0-9]{0,6}))?", value.strip())
    if match:
        start = int(match[1])
        end = int(match[2] or match[1])
        if start <= end:
            return start, end
    return None


def analyse(data: dict) -> dict:
    issue = _span(data["pages"])
    if not issue or not data["issueSlug"].strip():
        return {"review": ["Supply an issue slug and a positive printed page span, e.g. 1–58."]}
    first, last = issue
    seen, review, spans = {}, [], []
    for row, article in enumerate(data["articles"], 1):
        slug = article["slug"].strip()
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug):
            review.append({"row": row, "check": "article slug"})
        if slug in seen:
            review.append({"row": row, "check": "duplicate slug", "also_row": seen[slug]})
        seen.setdefault(slug, row)
        if article["issueSlug"] != data["issueSlug"]:
            review.append({"row": row, "check": "belongs to another issue"})
            continue
        span = _span(article["pages"])
        if not span:
            review.append({"row": row, "check": "inspect page label or article number manually"})
            continue
        low, high = span
        if low < first or high > last:
            review.append({"row": row, "check": "extends beyond issue"})
        if low <= last and high >= first:
            spans.append((max(first, low), min(last, high), row))

    # Partition by boundaries, so even very long ranges use memory per article.
    boundaries = sorted({first, last + 1} | {n for a, b, _ in spans for n in (a, b + 1)})
    gaps, overlaps = [], []
    for start, stop in zip(boundaries, boundaries[1:]):
        rows = [row for a, b, row in spans if a <= start <= b]
        if not rows:
            gaps.append([start, stop - 1])
        elif len(rows) > 1:
            overlaps.append({"pages": [start, stop - 1], "rows": rows})
    return {
        "review": review, "uncovered": gaps, "overlaps": overlaps,
        "next_check": "Check one-based rows and inclusive printed pages against the final issue. "
                      "Front matter or non-numeric labels can explain uncovered pages. "
                      "This check neither inspects PDFs nor authorises publication.",
    }
