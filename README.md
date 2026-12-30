# Open Humanities Journal

The open-source website for **The Human Question: A Journal of Humanistic Inquiry**.

[Read the journal](https://thehumanquestionjournal.com/) · [Author guidance](https://thehumanquestionjournal.com/#authors) · [Approved publication standard](https://thehumanquestionjournal.com/#style) · [Policies](https://thehumanquestionjournal.com/#policies)

**Albert Tan Sin Hon, President and Editor-in-Chief.**

[Source on GitHub](https://github.com/Albertito-AI/open-humanities-journal) · [Albert Tan's website](https://alberttansinhon.com)

**Professional enquiries to Albert:** [info@alberttansinhon.com](mailto:info@alberttansinhon.com). Journal submissions and editorial enquiries: [editor@thehumanquestionjournal.com](mailto:editor@thehumanquestionjournal.com).

This is a small, portable static website: journal information, submission instructions, house style, an article archive and links to final open-access PDFs. It is an independent website, not an OJS installation.

The journal's process takes place by email: **submission → desk decision → peer review → revision → final house-style PDF → publication**. Authors and reviewers do not need website accounts or ChatGPT accounts. Human editors arrange review and make decisions.

## Invest in human judgement

[Read the 2027–2031 white paper (PDF, version 1.1)](https://thehumanquestionjournal.com/resources/THQ_Vision_and_Funding_White_Paper.pdf) · [Zenodo DOI 10.5281/zenodo.25646708](https://doi.org/10.5281/zenodo.25646708) · [Discuss a partnership](https://thehumanquestionjournal.com/partnerships/#contact)

THQ seeks S$60,000 for the first year, including a S$15,000 pilot. The plan covers two issues, 12 paid student placements and four studies. Each funded study includes a written report, a discussion of the evidence with the partner and a bilingual teaching case. The proposal is a journal resource, separate from the article catalogue and the website software archive.

Keep the PDF at its existing address when revising the paper. Check the partnership page, the resource links and the published file together before announcing a revision.

## The founding issue is available

**[Read 2026, Number 1 on the journal website](https://thehumanquestionjournal.com/issues/2026-number-1/)** · [Complete issue PDF](https://thehumanquestionjournal.com/issues/2026-number-1/THQ_2026_Number_1_Final_ISSN_3100-3141.pdf)

Published **9 November 2026** in Singapore by **Tan Sin Hon Albert** under the imprint **The Human Question Project**, the first issue contains five articles:

| Author | Article | Pages |
| --- | --- | --- |
| Ong Shuyin | When an Estimate Becomes a Warranty: Climate Data and Revision Risk under the CISG | 1–14 |
| Izhar Ahmed | Equal Standing and the Justification of Social Power | 15–24 |
| Albert Tan Sin Hon | Authority to Settle: Public Law and the Enforceability of Investor-State Mediated Settlements | 25–36 |
| Terence Chia Qi Han | Insurance Underwriting and Social Protection in ASEAN | 37–47 |
| Panupong Chalermsin | Teaching and Assessing Legal Reasoning with Generative AI in Thai Universities | 48–58 |

The journal website is the canonical reading and sharing destination. Each article has an abstract, PDF, verified author ORCID where available, and citation downloads. Articles are free to read and shared under **CC BY-NC-ND 4.0**. [Contribute to forthcoming issues](https://thehumanquestionjournal.com/call-for-papers/).

## Current status

The website is live at [thehumanquestionjournal.com](https://thehumanquestionjournal.com), deployed through Cloudflare Pages from this repository’s `main` branch.

The editorial address is [editor@thehumanquestionjournal.com](mailto:editor@thehumanquestionjournal.com). Albert confirmed a successful delivery test on 8 November 2026 and authorised publication of the address. Cloudflare Email Routing forwards incoming messages to the editor’s existing inbox; outgoing mail from this address has not been verified.

The editor supplied and authorised release of the complete first issue on 12 November 2026. The issue carries its stated publication date of 9 November 2026. The 8 December 2026 edition carries online ISSN **3100-3141**. Both earlier issue download addresses point to this edition. On 20 December 2026, the five articles received individual Crossref DOIs. The complete issue has no separate DOI. The article pages, archive, issue contents, PDF files and citation exports now carry the article identifiers.

## Build and preview

Use Node.js 24. The build uses Node's standard library and needs no database, paid application server or dependency installation.

```sh
git clone https://github.com/Albertito-AI/open-humanities-journal.git
cd open-humanities-journal
npm test
npm run build
```

The generated website is in `dist/`. Preview or deploy that folder with an ordinary static web server. The build does not send emails or upload files to a host.

Sites can host the generated files through its normal deployment workflow. Other static hosts can serve the same output. Account limits, domain charges and any hosting charges depend on the chosen provider; the source licence does not guarantee free hosting.

## Maintaining the journal

- Edit the journal's public settings in `content/journal.json`. Add only the verified submission email when the editor is ready to receive manuscripts.
- Maintain articles in `content/articles.json`, issues in `content/issues.json`, and approved final PDFs in `public/articles/`. Follow [adding articles](docs/ADDING_ARTICLES.md).
- Follow the [approved production operating standard](docs/publication/OPERATING_STANDARD.md). Keep author instructions and house-style resources current: [PDF house-style specimen](public/resources/The_Human_Question_House_Style_Template.pdf).
- Build and check the resulting pages, links and downloads before deploying.

GitHub is the website's content-management workflow. There is no author portal, mailbox integration, manuscript tracking service or online peer-review system. Confidential manuscripts, reports, editorial correspondence and account credentials must never enter the public repository.

The editorial office keeps its email review record privately. Once the editor approves publication and the author confirms the final text and licence, the final PDF and its accurate metadata can be added to the website.

See [operations](docs/OPERATIONS.md), [the remaining launch work](docs/ROADMAP.md), [contributing](CONTRIBUTING.md) and [security](SECURITY.md).

## Reuse and licensing

The original website code is offered under the [MIT licence](LICENSE), including permission for commercial reuse subject to its conditions. Other journals can adapt the content and serve the built files on their own domain and host. Give each installation its own hosting identity; never reuse another operator's deployment project ID.

The software licence does not grant rights to articles, reviewer reports, personal information, journal names or branding. Each published article requires its own agreed licence. Keep applicable third-party notices with any reused code or assets.

Development is directed by Albert Tan with assistance from coding agents. Human editors remain responsible for peer review, publication decisions and truthful journal information.

## Publication discovery

The [article RSS feed](https://thehumanquestionjournal.com/rss.xml) is generated from the approved article catalogue on each build. It carries the actual authors, full abstracts, original publication dates, canonical article links and article licences. Readers and applications can subscribe without an account. The HTML pages advertise the feed for automatic discovery.

Each article landing page also provides a byte-identical copy of its approved PDF within the same URL directory for Google Scholar metadata. Existing PDF URLs and the canonical article pages remain available; no publication identifiers are assigned by this build.

## Connected research and learning

[Albert’s resource guide](https://alberttansinhon.com/explore/) connects the journal with his open-access book, teaching companion, research catalogue and creative work. [GitHub profile](https://github.com/Albertito-AI) · [Open learning](https://alberttansinhon.com/ibol/) · [Listen and learn](https://alberttansinhon.com/listen-and-learn/). Journal submissions go to the editorial address; professional enquiries to Albert go to [info@alberttansinhon.com](mailto:info@alberttansinhon.com) or through his personal website. Commercial engagements do not confer publication preference.

[Atlas Open Mathematics](https://github.com/Albertito-AI/atlas-open-mathematics) is an experimental public research and teaching project. Selected work may be submitted through the journal’s ordinary review process. The [research-to-publication guide](docs/ATLAS_RESEARCH_BRIDGE.md) explains evidence versions, human responsibility, independent review and teaching rights. Repository activity does not create a submission, acceptance or published journal article.

## Security checks

The PDF audit is temporarily restricted under [the upstream advisory](https://github.com/py-pdf/pypdf/security/advisories/GHSA-rvrg-hgq3-7xhv).
It recognises the exact bytes of the 20 PDF paths at
`484c57906b29217745c6c19a23c1c5d23c71813b` and still runs all content checks.
A new or modified PDF stops the audit. For local testing only, supply the
independently approved lowercase digest of one trusted fixture in
`THQ_TRUSTED_PDF_SHA256`. Never approve a file solely because someone supplied
it. Do not compute approvals from a pull request. Reassess the restriction
after a verified patched release and regression testing.

See [SECURITY.md](SECURITY.md) and the [maintenance runbook](docs/SECURITY_RUNBOOK.md). Public journal documents are PDF-only. CI inspects PDFs and SVGs for active content, tests hostile inputs, and builds the site with strict Cloudflare response headers. Dependency proposals require review. Incoming manuscripts and review records remain private and are never uploaded to this public repository.

## THQ Editorial Academy

[The editor’s desk](https://thehumanquestionjournal.com/academy/) is a free course for student journals, library groups and literary societies by Albert Tan Sin Hon. Choose one twelve-minute exercise or allow ninety minutes for the full session. The [nine-page workbook](https://thehumanquestionjournal.com/resources/THQ_Academy_Student_Workbook.pdf) can be used offline. [Course metadata](https://thehumanquestionjournal.com/academy/course.jsonld) is separate from the journal’s article feed. The [offline student edition on Zenodo](https://doi.org/10.5281/zenodo.25708525) includes the interactive HTML and workbook. © 2026 Albert Tan Sin Hon. All rights reserved in the original teaching materials. The bundled typefaces retain their own licences.
