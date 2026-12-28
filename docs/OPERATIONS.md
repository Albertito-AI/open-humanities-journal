# Operating the journal website

The website is a static publication site. The editorial office manages submissions and peer review by email. There are no author accounts, database services or online manuscript-tracking requirements.

## Editorial mailbox

The public submission address is `editor@thehumanquestionjournal.com`. Albert confirmed incoming delivery on 8 November 2026. Verify outgoing replies from that address, agree who may access the mailbox and document its recovery arrangements.

Publish the journal's agreed scope, author instructions, house style, review procedure, responsible editors and contact details. Confirm any statements about charges, author rights and licences. The editor decides when the office is ready to receive papers.

## Editorial process

1. Receive the manuscript by email and give it a stable reference.
2. Make a desk decision on scope and basic suitability.
3. Arrange human peer review, recording reviewer expertise, conflicts and reports privately.
4. Communicate the decision and handle revisions by email.
5. Prepare the accepted text as a final PDF in the journal's house style. Obtain author approval and confirm publication rights and licence.
6. Add the approved PDF and accurate article metadata to the website source, check the build and publish it.

An editor's own manuscript requires independent handling. The website does not assess scholarly quality, verify peer review or grant publication permission. Keep the actual editorial evidence in the office's private records.

## Website updates

Edit public settings in `content/journal.json`, articles in `content/articles.json` and issues in `content/issues.json`. Follow [adding articles](ADDING_ARTICLES.md). Only final files approved for public release belong in `public/articles/`. Keep house-style downloads under `public/resources/`. Check author names, title, abstract, publication date, licence and PDF link against the final approved version. Leave unassigned identifiers absent.

Run `npm test` and `npm run build`, then inspect the generated `dist/` pages and downloads. Check a narrow screen, keyboard navigation and the final PDF. Deploy the checked output using the host's supported workflow. Record the source revision and confirm the deployed result.

GitHub changes and a successful local build do not themselves prove that the live website has been updated. Domain connection also requires the host's actual DNS records and successful validation. Keep this journal separate from Albert Tan's personal website.

## Records and recovery

Keep confidential submissions, review reports, correspondence and credentials out of GitHub. Back up the editorial mailbox and its attachments through the chosen email service, with access limited to authorised staff.

Git retains the public website's source history, but keep an independent copy of the source and final published PDFs as well. Verify that these copies can rebuild the site. The static site does not automatically back up the mailbox or provide a preservation service.

For a website mistake, restore or correct the relevant source and rebuild. Scholarly corrections require an editor's decision and a visible, dated notice where appropriate; do not silently replace an article in a way that obscures a substantive change.

## Maintenance

Check the domain renewal, hosting account and published links periodically. Keep contact information and instructions accurate. The operator remains responsible for the domain, repository, mailbox and host account. Another maintainer should be able to rebuild the website using the README without access to this conversation.

## Source Checked and evidence labels

Open the article PDF and the primary source separately. Compare the exact claim with the relevant passage, exceptions, version and jurisdiction. Check the printed page and viewer page. Record a narrow conclusion and a concrete limitation. If evidence is insufficient, escalate it to the handling editor. A link that loads is insufficient.

Each entry in `content/source-checks.json` binds one DOI and note to a PDF digest. The current template is for AI-assisted comparisons without a claim of human verification. For each new item, complete the public worksheet, test the permalink, and calculate the SHA-256 after checking the actual final PDF. Keep private particulars out of all public files. The build rejects mismatched PDF bytes, locators, dates, duplicate note keys, non-HTTPS links and extra fields. It cannot evaluate the truth of a finding or detect changes at a third-party URL. Re-read the passage on a reported discrepancy or version change. Do not update a digest merely to pass a build.

Record material amendments or withdrawal with a date and reason on the updates page and link back to the check. Keep the old version identifiable. A material error in the underlying article goes through section 6 of the publication ethics policy. Never infer independent handling, peer review or a student’s participation from these checks.

## Contributor disclosures

Offer the optional contributions and open practices template with submissions. Obtain consent and agreed CRediT roles before publishing a statement. For a [Center for Open Science badge](https://www.cos.io/initiatives/badges), open the versioned files without a login, check the disclosure against the current badge criteria and record the editor’s dated decision. Use the official artwork with attribution and a link to the public disclosure on the contents and article pages only after a positive decision. For a plain materials link, test access and identify scope, version and licence. Preserve restrictions and participant privacy.

A teaching companion should point to an actual exercise. A student practicum record needs a completed exercise, dated supervisor confirmation and permission before naming participants. Independent editorial review requires contemporaneous documentation of the independent decision, including conflict handling. Keep private evidence separate. Neither the corrections page nor the citation count is a Crossmark registration or a claim of participation in Similarity Check.
