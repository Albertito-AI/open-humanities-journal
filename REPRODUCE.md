# The Humanities Quarterly · Reproducibility exercise

**An article appears in the contents but has a different page span in the PDF. Which record should change?**

Use the [2 January 2027 source snapshot](https://github.com/Albertito-AI/open-humanities-journal/tree/074c3a0a8776345cfb65ee7b68f3d8f0069dbf32). Write down your decision and the passage or value on which it depends before opening the guide.

<details>
<summary>Review the reasoning</summary>

Compare the article, issue pagination, DOI record and cover. Record the discrepancy and retain the earlier issue as published.

**Boundary of the conclusion**
A valid identifier alone does not guarantee a correct link or page range.

</details>

## Find the evidence

- [README.md](https://github.com/Albertito-AI/open-humanities-journal/blob/074c3a0a8776345cfb65ee7b68f3d8f0069dbf32/README.md)
- [docs/AGENTS_API.md](https://github.com/Albertito-AI/open-humanities-journal/blob/074c3a0a8776345cfb65ee7b68f3d8f0069dbf32/docs/AGENTS_API.md)
- [docs/ADDING_ARTICLES.md](https://github.com/Albertito-AI/open-humanities-journal/blob/074c3a0a8776345cfb65ee7b68f3d8f0069dbf32/docs/ADDING_ARTICLES.md)
- [docs/EDITORIAL_MODEL.md](https://github.com/Albertito-AI/open-humanities-journal/blob/074c3a0a8776345cfb65ee7b68f3d8f0069dbf32/docs/EDITORIAL_MODEL.md)

## Compare the workflow

Give readers the same article metadata and ask them to locate the issue, licence, DOI and full text.

Use [Open Journal Systems](https://github.com/pkp/ojs) as the reference point. Keep inputs and scoring criteria fixed. Record errors before comparing elapsed times.

- **Measure** Correct answers and unaided time per task.
- **Scope** Compare reader navigation only. Exclude editorial workflow and hosting.

This is a comparison design. It makes no claim of superiority.

## Check a local copy

The following command checks the selected bytes at the linked revision from the repository root using GNU coreutils. It reads local files only. If a file differs, check the revision and line endings before relying on it. A later revision may legitimately differ.

```sh
sha256sum --check <<'DIGESTS'
c1c86dda6b7eb55d0c12ac91d742929937769d2249b08803cd6500a09e4b9880  README.md
8bc004bb704016329f62652d089d301d06b9b30a0069bb89528f3bd5ea868960  docs/AGENTS_API.md
7fff0ac79bf8a9eee97e92666f7a6174a815737de69f0258f79c28869355cc93  docs/ADDING_ARTICLES.md
7dff7d2a706280f42eb69be69251108d521c510a4c87cd8c6f44484f2abedbb7  docs/EDITORIAL_MODEL.md
DIGESTS
```

These digests check the selected files. They cannot establish the correctness of a decision. Keep your source revision, evidence, decision and any unresolved issue together.
