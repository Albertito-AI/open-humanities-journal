'use strict';
const cases=[
  {
    "area": "Source verification",
    "title": "Who walked through the door?",
    "brief": "An editor has room for one sentence about the library’s longer opening hours. The arithmetic in the draft is impeccable. Read the nouns.",
    "question": "Which check would you make before clearing the headline?",
    "records": [
      [
        "Draft headline",
        "“Later opening brought 25% more students to the library.”"
      ],
      [
        "Gate report",
        "October  •  120 entries over 10 evenings\nNovember  •  150 entries over 15 evenings"
      ],
      [
        "Library manager",
        "“Both totals agree with our monthly returns. Longer opening began on 1 November.”"
      ]
    ],
    "options": [
      "Confirm the percentage with the manager and keep the headline.",
      "Find out what counts as an entry and compare evenings on the same basis.",
      "Replace the headline with a claim that longer hours reduced demand."
    ],
    "best": 1,
    "feedback": [
      "The manager has already checked the totals. The headline makes a claim about people and a cause. Neither follows from that check.",
      "Good. A reader may enter twice and the months contain different numbers of evenings. Both details matter before you interpret the change.",
      "Entries per evening fell. Demand might have shifted across more evenings. You would still be claiming to know what caused the change."
    ],
    "late": "The counter registers every entry, including a return after a break. There is no record of distinct visitors. November also included examinations. The desk will give you a second sentence if you need it.",
    "tasks": [
      [
        "Copy for publication",
        "In 40 words or fewer, report both the change in total entries and the change per evening.",
        40
      ],
      [
        "Note to the writer",
        "Name one missing record and one question it still could not settle.",
        45
      ]
    ],
    "model": [
      "Library entries rose by 25%, from 120 over ten evenings in October to 150 over fifteen in November. Average entries per evening fell from twelve to ten.",
      "An aggregate count of distinct student visitors for each month would tell us how many students came. It would still leave open whether longer hours or the examination timetable accounted for a change."
    ],
    "tests": [
      "I counted entries and distinguished them from individual students.",
      "I reported the 25% rise in totals and the fall from 12 to 10 per evening.",
      "I identified a missing comparison and stopped short of claiming a cause."
    ],
    "lesson": "Divide 30 by 120 to test the percentage. Divide each total by its own number of evenings to test the comparison. Underline the word that names the unit. A correct calculation can be attached to the wrong noun.",
    "challenge": "Suppose the library supplies a count of individual visitors. Would you put “brought” back?",
    "guide": "Ask someone to defend the original arithmetic. Then invite a second reader to explain how every number could be right while the headline misleads. A count of individuals alone still leaves the cause open. Reward requests for aggregates that avoid collecting personal logs.",
    "refs": [
      0
    ],
    "duration": 12,
    "number": 1,
    "tip": "Ask the writer what was counted, over what interval and against which comparison. Then look for the first verb that goes beyond the figures."
  },
  {
    "area": "Editorial ethics",
    "title": "Who holds the decision?",
    "brief": "The editor of a student journal has submitted a research article. Your committee has adopted the handling rules below. The submissions officer asks what to do before sending it out.",
    "question": "Which first step would you authorise?",
    "records": [
      [
        "Email from the author",
        "“My deputy can collect the reports. I have two names in mind and will sign the decision as usual.”"
      ],
      [
        "Committee record",
        "The deputy is qualified in the field. You have no declaration of interests from the deputy yet."
      ],
      [
        "Rule for this case",
        "A qualified, independent editor must choose the reviewers, control correspondence and decide. The author must have no access to confidential deliberations. Acceptance requires two independent external reports."
      ]
    ],
    "options": [
      "Check the deputy’s interests before any appointment and separate the author from the file.",
      "Let the deputy select the reviewers and ask the author to ratify the recommendation.",
      "Ask two external readers to decide between themselves, with the author as their contact."
    ],
    "best": 0,
    "feedback": [
      "That is the right first check. A job title tells you little about a working relationship. Someone must also control the mailbox and the decision.",
      "The author still has a veto. The signing power matters even if the expectation is that the signature will be routine.",
      "Readers advise. The author would control correspondence, and nobody independent would be responsible for weighing the reports."
    ],
    "late": "The deputy and the author are writing a book together. Both can read the submissions inbox. No report or invitation has been sent. A visiting scholar has relevant expertise and offers to help. Their interests and availability have yet to be checked.",
    "tasks": [
      [
        "Confidential instruction",
        "State who steps aside, who may act, the access changes and what to record and disclose if published. Allow 75 words.",
        75
      ],
      [
        "Reply to the author",
        "In 40 words, explain what happens if the journal cannot secure independent handling.",
        40
      ]
    ],
    "model": [
      "Exclude the author and deputy from handling. Log the collaboration and restrict access before inviting anyone. Check the visitor’s expertise, independence and availability. If suitable, appoint them with sole control of reviewer choice, private correspondence and decision. Require two independent external reports before acceptance. Record the appointment and disclose it on the published article.",
      "We will keep your submission on hold while we seek a qualified independent editor. If we cannot arrange independent handling, we cannot accept the paper. You may withdraw it."
    ],
    "tests": [
      "I removed both conflicted people from decisions and private correspondence.",
      "I checked the proposed editor and specified their powers and the two reports.",
      "I recorded the arrangement and explained what happens if it fails."
    ],
    "lesson": "Trace four acts. Who chooses the readers, who sees their reports, who writes the decision and who can reverse it? A change of signature solves little if the author still controls the file.",
    "challenge": "What if the visiting scholar has no conflict but can only recommend a decision to the author?",
    "guide": "Draw the path of a report from inbox to archive. Move the file into a restricted channel before review. With no reports sent, do not invent a breach. A visitor who can only advise the author lacks authority. A fresh qualified handler and secure channel are needed.",
    "refs": [
      1
    ],
    "duration": 12,
    "number": 2,
    "tip": "An editor can influence a paper well before signing the letter. Follow the file from reviewer selection to the final decision."
  },
  {
    "area": "Peer review",
    "title": "Whose rhyme is it?",
    "brief": "A student argues that a poet used rhyme to soften an accusation. Two independent reports have arrived on this research article. The decision letter is yours to write.",
    "question": "How would you deal with the disagreement?",
    "records": [
      [
        "Manuscript, paragraph 8",
        "“In all three poems, the poet softens the final accusation by making the last two lines rhyme.” The essay prints only the English translations."
      ],
      [
        "Reader A  •  Private recommendation to accept",
        "“The final couplets rhyme in every example. The reading of the last stanza is particularly persuasive.”"
      ],
      [
        "Reader B  •  Private recommendation to reject",
        "“A schoolchild could see the problem. Show us the endings in the original language. I would also like a history of the publishing house.”"
      ]
    ],
    "options": [
      "Send both reports unedited and ask the author to satisfy every request.",
      "Seek a third recommendation solely to break the tie.",
      "Separate the evidential objection from the insult and the optional suggestion."
    ],
    "best": 2,
    "feedback": [
      "The author needs a reasoned decision. Passing on a personal slight and an unexplained new project would obscure the precise revision needed.",
      "Additional language expertise may be vital. A third vote, by itself, cannot tell us who introduced the rhyme.",
      "Keep the genuine challenge. Address the tone with the reader and decide which changes are necessary to support the claim."
    ],
    "late": "The translator’s signed introduction says, “I supplied the rhyming endings in all three poems.” No one on the current team reads the original language. The translations are accurately quoted. The journal permits editors to summarise a report fairly while retaining the original privately.",
    "tasks": [
      [
        "Decision to the author",
        "Write 70 words or fewer. Acknowledge a strength, require a defensible revision and distinguish the optional suggestion.",
        70
      ],
      [
        "Private handling note",
        "Explain what to do with the report and whether further expertise is needed. Use up to 55 words.",
        55
      ]
    ],
    "model": [
      "Please revise paragraph 8 within four weeks. Let me know if you need more time. Your close reading of the English endings is persuasive. The translator says they supplied the rhymes. You could recast the argument around the translation or substantiate the claim about the poet with the original lines and an analysis of their sound. A history of the publisher is optional.",
      "Keep both reports confidential. Ask B to rephrase the personal remark. If needed, record a fair summary of the substantive objection and tell B what changed. If the claim about the originals remains, obtain a qualified independent language assessment before acceptance."
    ],
    "tests": [
      "I preserved the defensible insight while identifying the disputed attribution.",
      "I offered a route to revision and separated essential and optional work.",
      "I handled the insult privately, kept the objection and specified when expertise is needed."
    ],
    "lesson": "Ask which words each reader examined. A claim about the effect of an English couplet may survive even when the attribution to the poet fails. The translator’s account does not by itself establish every sound pattern in the originals.",
    "challenge": "What exactly would a new reader be asked to check if the author kept the claim about the poet?",
    "guide": "Ask for a commission in one sentence. A qualified reader should compare the original line endings and assess the proposed interpretation. Do not reward a deciding vote. The permission to summarise belongs to this fictional journal. Preserve the reader’s meaning and the original record.",
    "refs": [
      1,
      2
    ],
    "duration": 12,
    "number": 3,
    "tip": "Read each report as an argument. Separate the recommendation, the evidence offered for it and the change the reader wants."
  },
  {
    "area": "Corrections",
    "title": "Two years that change a claim",
    "brief": "A reader spots a discrepancy in a published essay about a reading room. The author agrees that the dates differ and asks you to put the right one in the PDF.",
    "question": "What do you do first?",
    "records": [
      [
        "Published essay",
        "‘The room and the vote’, p. 6. “After the council’s vote in 1907, the reading room admitted women for the first time in 1908.”"
      ],
      [
        "Reader’s enclosure",
        "A scan of a register headed “Women admitted, March 1906”. The scan is cropped above the name of the room."
      ],
      [
        "Author’s message",
        "“I can send a fresh file tonight. Could we quietly replace the old one so nobody has to cite a correction?”"
      ]
    ],
    "options": [
      "Change 1908 to 1906 as soon as the author sends a replacement.",
      "Retain the published file, verify the register’s identity and trace every claim that depends on the date.",
      "Retract the essay immediately because the author has admitted an error."
    ],
    "best": 1,
    "feedback": [
      "The cropped register might describe another room. Changing only the date could leave a sentence that puts 1906 after 1907.",
      "Yes. Check the source, then map the argument. Identifying the size of a correction requires following the error beyond its first appearance.",
      "The author agrees that two dates differ. You have yet to establish the error or how far its consequences extend."
    ],
    "late": "On 8 May 2026 the archivist supplies the full register. It confirms women were admitted to this room by March 1906. Nothing establishes the first admission date. The author agrees. Only the sentence on p. 6 and a sentence in the abstract credit the 1907 vote with opening access. The rest of the essay stands. You will publish the correction on 9 May 2026.",
    "tasks": [
      [
        "Public correction",
        "Date and identify the correction in at most 65 words. Explain what changes and what remains unknown.",
        65
      ],
      [
        "Production instruction",
        "In 50 words, say what readers of the article PDF, issue PDF and web page should see and what to preserve.",
        50
      ]
    ],
    "model": [
      "9 May 2026. Correction to ‘The room and the vote’, abstract and p. 6. The register shows that women had been admitted by March 1906. We withdraw the claim that the 1907 vote first opened the room to women. The date of first admission remains unknown. The remaining argument is unchanged.",
      "Retain the original files. Publish a dated notice linked both ways to the article. Flag the change on the landing page, identify the corrected article and issue versions, amend the abstract wherever supplied and verify what each route shows."
    ],
    "tests": [
      "I dated and located the correction in the article and abstract.",
      "I withdrew the causal claim and used “by March 1906” without inferring a first date.",
      "I kept the original and linked a visible notice to the affected versions."
    ],
    "lesson": "“By” does a great deal of work. The register sets an outer limit on when admission began. It cannot establish that nobody entered earlier. The effect on the argument makes this more than a typographical change.",
    "challenge": "What if the whole essay, including its comparative tables, depended on the vote being the cause?",
    "guide": "Pause the claim that the rest stands. Independently assess whether a correction can preserve reliable findings. Consider a visible interim warning if the uncertainty is serious. Retraction requires an assessment of reliability and the applicable policy. The example uses a fictional journal and calendar.",
    "refs": [
      3,
      4
    ],
    "duration": 12,
    "number": 4,
    "tip": "Preserve the published record first. Work out what a reader would understand differently if the correction were made."
  },
  {
    "area": "Digital preservation",
    "title": "Can you put the issue back?",
    "brief": "The student webmaster leaves on Friday. The live journal opens, every article has a DOI and a folder called Backup contains two PDFs. You have one hour to test the handover.",
    "question": "Which test would you run?",
    "records": [
      [
        "Release list, signed 1 June",
        "A  •  Article PDF, 14 pages\nB  •  Issue PDF, 64 pages\nC  •  Correction notice, 1 page\nThe list records a separate checksum for each file."
      ],
      [
        "Storage note",
        "The live site and Backup folder synchronise deletions. The campus library also holds a separately managed deposit."
      ],
      [
        "Reader’s check",
        "The article identifier resolves to the article page. A checksum is a value calculated from a file to help check whether its contents have changed."
      ]
    ],
    "options": [
      "Restore into a separate test folder, compare all three files with the release list and open them.",
      "Follow the DOI on a second computer and check that the page looks right.",
      "Count the pages in the two PDFs and keep a screenshot of the landing page."
    ],
    "best": 0,
    "feedback": [
      "A separate recovery exercise can reveal missing files without damaging the live collection. Look for both a match to the release list and a usable result.",
      "This tests a route to a live page. It gives no assurance that you could restore the collection after a loss.",
      "Page counts can match across different releases. The correction notice is a separate item and needs its own check."
    ],
    "late": "On 4 June, the web team rebuilds the test site from a separate web archive. The library restores A and B there. Both checksums match and both PDFs open. C is missing. An authorised production officer supplies C from a separate retained release package. Its checksum matches. C opens. Its link from the article page still points to the old server.",
    "tasks": [
      [
        "Recovery order",
        "Explain the next actions for the three items and the link. Keep the live site safe. Use at most 65 words.",
        65
      ],
      [
        "Dated handover entry",
        "In 50 words, separate the result demonstrated today from what still needs testing. Assign the next check.",
        50
      ]
    ],
    "model": [
      "Keep the live files untouched. Stage the verified notice with A and B. Repair the link in the test site and check the route from article to notice and back. Record the new page version. Replenish the independent deposit with the complete package and updated inventory, preserving earlier versions.",
      "4 June, duty editor. A and B restored from the library and C from production. All three match the list and open. The library deposit alone was incomplete. The incoming editor and librarian should repeat a clean restore from the refreshed deposit and test the links before sign-off."
    ],
    "tests": [
      "I protected the live site and accounted for the notice as a separate record.",
      "I distinguished a matching file from a working link and tested both directions.",
      "I named the two recovery sources, the remaining gap and the person responsible for retesting."
    ],
    "lesson": "A DOI can take you to a page. A checksum comparison tests a file against a reference. A recovery exercise asks whether the next editor can restore the whole publication in a usable form. Keep the evidence for each answer separate.",
    "challenge": "Would two synchronised folders protect the journal if a colleague deleted the entire issue?",
    "guide": "Ask students to cross item C off the inventory only when they can say which copy supplied it. Synchronous deletion can remove both copies. Keep a separately controlled, versioned copy and rehearse an independent recovery. Do not award a full pass merely because the live site loads.",
    "refs": [
      5,
      6
    ],
    "duration": 12,
    "number": 5,
    "tip": "An inventory says what should exist. A recovery test shows what somebody else can actually retrieve and use."
  },
  {
    "area": "Final case",
    "title": "Who wrote the ballad?",
    "brief": "The library exhibition opens tomorrow. You have authority to change its caption and advise the journal about a published essay. Separate what visitors need to know from what the journal must investigate.",
    "question": "Which evidence would you seek before the labels go to print?",
    "records": [
      [
        "Essay and proposed caption",
        "‘The singer’s childhood’, p. 4. “In 1934 Ada Reed wrote The Ferryman’s Daughter.” The essay reads the ballad as autobiography. The display repeats the claim."
      ],
      [
        "Exhibition file",
        "The online catalogue now lists Reed as author. The curator believes this independently confirms the essay. No dated catalogue snapshot is in the file."
      ],
      [
        "Restricted editorial note",
        "The sole referee endorsed the attribution. They now disclose that, during review, they were co-editing a collection with the essay’s author. This fictional journal requires one independent report. THQ requires two for research articles."
      ]
    ],
    "options": [
      "Ask the original referee to certify the authorship in writing.",
      "Save a screenshot of today’s catalogue and count it as independent corroboration.",
      "Request the original accession record and the history of the catalogue’s author field."
    ],
    "best": 2,
    "feedback": [
      "The referee can clarify how they reasoned. Their endorsement is not independent evidence of composition, and the collaboration requires separate handling.",
      "Saving a snapshot is useful. Its existence tells you nothing yet about where the attribution came from.",
      "Good. Ask who entered the name, when and on what evidence. Two records may lead back to a single claim."
    ],
    "late": "The archivist replies on 6 June. “Our accession card reads ‘Sung by Ada Reed, 1934. Words and music unrecorded.’ At publication our catalogue listed Reed only as performer. We added her as author last month on the strength of your essay. We retain the card and change log.”",
    "tasks": [
      [
        "Exhibition caption",
        "Write a caption of at most 25 words for tomorrow. Make a decision now.",
        25
      ],
      [
        "Confidential instruction",
        "In 90 words or fewer, advise the editor about the evidence, the report, what to tell readers now and what to retain.",
        90
      ]
    ],
    "model": [
      "Ada Reed performed The Ferryman’s Daughter in 1934. The surviving accession card does not identify who wrote it.",
      "Replace the caption today and notify the cataloguer. The catalogue copied the essay. It cannot independently verify authorship. Flag the disputed attribution in a dated notice linked to the essay now. Record the collaboration privately. An uninvolved editor should hear the referee and author, assess the original report and commission independent scrutiny of authorship and the autobiographical reading. Preserve the original essay, card, catalogue history and restricted review file. Link the eventual decision and any correction to the record."
    ],
    "tests": [
      "My caption credits performance without assigning or denying authorship.",
      "I traced the circular evidence and asked for an independent review of the interpretation.",
      "I acted on the caption now, protected the private report and preserved a visible record of the inquiry."
    ],
    "lesson": "A catalogue can be entirely accurate about what an essay says and offer no independent evidence that the essay is right. You can correct the caption now. The more difficult question is how much of the interpretation survives.",
    "challenge": "A manuscript in Reed’s handwriting appears tomorrow. What would still need to be proved?",
    "guide": "A copyist can write out someone else’s work. Ask about provenance, date, drafts and revisions. Even authorship would leave the autobiographical reading open to challenge. Accept a carefully qualified interim notice or a prompt limited correction with an open inquiry. Do not disclose the referral to exhibition visitors.",
    "refs": [
      1,
      3,
      5
    ],
    "duration": 20,
    "number": 6,
    "tip": "Decide what may be said in public now. Give the next editor instructions for handling the uncertainty that remains."
  }
],refs=[["THQ · Publication ethics", "§2, p. 1. Evidence and the limits of a claim.", "https://thehumanquestionjournal.com/resources/The_Human_Question_Publication_Ethics_Policy.pdf#page=1"], ["THQ · Editorial and peer-review policy", "§§1–5, pp. 1–2. Who handles an editor’s submission and weighs the reports.", "https://thehumanquestionjournal.com/resources/The_Human_Question_Editorial_and_Peer_Review_Policy.pdf"], ["THQ · Reviewer guide and report form", "§§1–2, p. 1. Independence, confidentiality and a reasoned assessment.", "https://thehumanquestionjournal.com/resources/The_Human_Question_Reviewer_Guide_and_Report_Form.pdf#page=1"], ["THQ · Publication ethics", "§§5–6, p. 2. Fair inquiry, material corrections, interim notices and retractions.", "https://thehumanquestionjournal.com/resources/The_Human_Question_Publication_Ethics_Policy.pdf#page=2"], ["Crossref · Version control, corrections, and retractions", "Significant updates. Separate the notice from the original and connect their records.", "https://www.crossref.org/documentation/principles-practices/best-practices/versioning/"], ["Digital Preservation Coalition · Getting started", "Create a verifiable file list, stabilise the collection and check file integrity.", "https://www.dpconline.org/handbook/getting-started"], ["UK National Cyber Security Centre · Data security", "See ‘Back up your data’ on separation, retention and testing a restore.", "https://www.ncsc.gov.uk/collection/10-steps/data-security"]];

const main=document.getElementById('main'), key='thq.editorial.academy.students.1', alphabet='ABC';
const empty=()=>({pick:-1,why:'',final:'',opened:false,text:['',''],paper:false,seen:false,check:[false,false,false],done:false});
let rows=cases.map(empty),remember=false,issue='';
function restore(){try{let s=localStorage.getItem(key);if(!s)return;let a=JSON.parse(s);
if(Array.isArray(a)&&a.length===cases.length&&a.every(r=>typeof r.why==='string'&&typeof r.final==='string'&&Number.isInteger(r.pick)&&r.pick>=-1&&r.pick<3&&Array.isArray(r.text)&&r.text.length===2&&r.text.every(t=>typeof t==='string')&&Array.isArray(r.check)&&r.check.length===3&&r.check.every(t=>typeof t==='boolean')&&[r.paper,r.seen,r.opened,r.done].every(t=>typeof t==='boolean')&&(!r.opened||r.pick>=0))){rows=a;remember=true}}catch(e){}}
restore();
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),num=i=>String(i+1).padStart(2,'0'),letters=t=>t.trim()?t.trim().split(/\s+/u).length:0,
 done=()=>rows.filter(r=>r.done).length,stage=r=>r.done?'Reviewed':r.seen?'Compare':r.opened?'Writing':r.pick>=0||r.why?'Started':'Open';
let view='home',ix=0;
function tell(){const n=document.getElementById('saveStatus');if(n)n.textContent=issue||(remember?'Stored in this browser. Export before changing devices.':'Session only. Export your notes before closing or refreshing.')}
function save(){if(remember){try{localStorage.setItem(key,JSON.stringify(rows));issue=''}catch(e){issue='Storage unavailable. Export your notes before closing.';remember=false;const cb=document.getElementById('remember');if(cb)cb.checked=false}}tell();document.querySelector('#progress').textContent=done()+'/6'}
function refList(indices){return '<ol class="reading">'+indices.map(i=>'<li><a href="'+refs[i][2]+'" target="_blank" rel="noopener noreferrer">'+esc(refs[i][0])+'</a><span class="minor">'+esc(refs[i][1])+'</span></li>').join('')+'</ol>'}
function go(v,i=ix){
 view=v;ix=i;
 const hash=v==='case'?'#case-'+num(ix):v==='home'?'':'#'+v;
 if(location.hash!==hash)history.pushState(null,'',location.pathname+location.search+hash);
 draw()
}
function visit(){
 const hash=location.hash.slice(1);
 view=['guide','book','read'].includes(hash)?hash:'home';
 if(/^case-0[1-6]$/.test(hash)){view='case';ix=Number(hash.slice(-1))-1}
 draw(null);
}
window.addEventListener('hashchange',visit);
function setFocus(id){let n=document.getElementById(id);if(n){n.focus({preventScroll:true});n.scrollIntoView({block:'start'})}}
function home(){const idx=rows.findIndex(r=>!r.done);return `
<section class="hero">
<div><div class="eyebrow">Free course &nbsp; / &nbsp; 90 minutes</div>
<h1>The editor’s desk</h1><p>A number can be right and the sentence wrong. A referee can be rude and have a point. What would you let a reader believe?</p>
<div class="actions"><button class="primary" ${idx<0?'data-route="book"':'data-case="'+idx+'"'}>${idx<0?'Review notebook':(idx||rows[0].pick>=0?'Continue':'Start')+' case '+num(idx)}</button><button class="textbtn" data-route="guide">How it works</button></div>
<div class="minor">Five 12-minute cases · One 20-minute final case · Discussion</div><div class="entrylinks"><a href="/resources/THQ_Academy_Student_Workbook.pdf" download>Student workbook (PDF)</a><a href="https://doi.org/10.5281/zenodo.25708525" target="_blank" rel="noopener noreferrer">Offline edition</a><a href="/#training">More free training</a></div></div>
<figure class="art"><div class="meta"><span>Case 01 &nbsp; / &nbsp; Proof</span><span>Library desk</span></div>
<div class="proof">“Later opening brought 25% more <span class="ring">students<svg viewBox="0 0 130 48" preserveAspectRatio="none" aria-hidden="true"><path d="M111 4 Q56 -2 9 14 C-18 38 34 49 94 40 C142 34 139 2 79 3" stroke="#f24a21" stroke-width="3" fill="none" stroke-linecap="round"/></svg></span> to the library.”</div>
<footer><strong>In the margin</strong> &nbsp; Did anyone count the students?</footer></figure>
</section>
<section aria-labelledby="cases"><div class="bar"><h2 id="cases">Choose a case</h2><div class="stats"><span class="ticks" aria-hidden="true">${rows.map(r=>'<i class="'+(r.done?'done':'')+'"></i>').join('')}</span><span class="meta">${done()} of 6 reviewed</span></div></div>
<div class="index">${cases.map((c,i)=>`<button data-case="${i}"><span class="num">${num(i)}</span><span class="smallcap">${esc(c.area)}</span><b>${esc(c.title)}</b><span class="state ${rows[i].done?'done':''}">${stage(rows[i])}</span><span class="minor">${c.duration} min</span></button>`).join('')}</div></section>
<div class="note"><p class="minor">All six cases are fictional. Use the supplied records only. No accounts or uploads. For offline practice, download the workbook. Reading links open external sites.</p>${prefs()}</div>`}
function prefs(){return `<label class="pref noprint"><input type="checkbox" id="remember" ${remember?'checked':''}><span class="minor">Remember my answers on this device. Use only on a private computer.</span></label><div class="saved" role="status" id="saveStatus"></div>`}
function start(){return `<section class="flow"><div class="eyebrow">Field notes &nbsp; / &nbsp; Albert Tan Sin Hon</div><h1>How it works</h1>
<p class="quote">Before you change somebody else’s sentence, write down what would make you change your mind.</p>
<p>Choose a case. Read the three records and make a provisional choice. Record the detail that persuaded you. The desk will show you one more piece of evidence. Write two short texts and compare them with mine. A defensible answer can differ from mine.</p>
<h2>At an editorial meeting</h2><p>Give a pair of students twelve minutes. Allow three to read and choose, five to write and four to challenge one sentence. In the final case allow twenty minutes and work independently. Set aside another five minutes each for an opening discussion and a closing question to make a 90-minute session.</p>
<h2>What gets recorded</h2><p>Only your choice, notes, drafts and the checks you mark. The program counts words separated by spaces. It provides feedback on the choice and a model for comparison. You judge the writing. A reviewed case records practice, with no grade or credential.</p>
<p>Do not enter a manuscript, personal details or confidential correspondence. Answers stay in this session unless you choose local storage or export a copy. The notebook can include private practice notes. Read it before sharing.</p>
${prefs()}<div class="actions"><button class="primary" data-route="home">Choose a case</button><button class="textbtn" data-route="read">Reading and sources</button></div></section>`}
function folder(c,r){return `<div><div class="sheet"><div class="group"><span class="tag">Case file / ${num(ix)}</span><span class="meta">Fictional records</span></div>
${c.records.map((pair,j)=>`<div class="evid"><div class="smallcap">${alphabet[j]} &nbsp; ${esc(pair[0])}</div><p>${esc(pair[1])}</p></div>`).join('')}</div>
<details class="tip"><summary>What to look for</summary><p>${esc(c.tip)}</p></details></div>`}
function extra(k,r){let why=k==='why';return '<label class="field" for="'+k+'"><strong>'+(why?'What tipped the balance?':'Your last word')+'</strong><span>'+(why?'Optional. Name one detail that supports your choice.':'Optional. Defend one word you would keep or explain which record made you change it.')+'</span></label><textarea rows="2" class="shortnote" maxlength="480" id="'+k+'" data-extra="'+k+'">'+esc(r[k])+'</textarea>'}
function first(c,r){return `<span class="step">01 / 03 &nbsp; First decision</span><fieldset><legend>${esc(c.question)}</legend>${c.options.map((o,k)=>`<label class="opt"><input type="radio" name="option" value="${k}" ${r.pick===k?'checked':''}><span><strong>${alphabet[k]}.</strong> ${esc(o)}</span></label>`).join('')}</fieldset>${extra("why",r)}<div id="warn" role="alert" class="error"></div>
<div class="actions"><button class="primary" data-do="open">Open the next record</button></div><p class="minor">Your first choice stays in the notebook so you can see how your thinking changes. Do not enter real names or private material.</p>`}
function late(c,r){return `<div class="late"><div class="smallcap">Record D &nbsp; / &nbsp; Just in</div><p>${esc(c.late)}</p></div>`}
function writing(c,r){return `<span class="step">02 / 03 &nbsp; Write your decision</span><h2>What changes now?</h2>
<div class="advice"><b>Your first choice · ${alphabet[r.pick]}</b><p>${esc(c.options[r.pick])}</p>${r.why?'<p class="answer"><b>My reason</b> · '+esc(r.why)+'</p>':''}<p>${esc(c.feedback[r.pick])}</p></div>${late(c,r)}
<p class="minor">Use the fictional records only. Keep private information out of this exercise.</p>
${c.tasks.map(([title,task,cap],i)=>`<label class="field" for="f${i}"><strong>${esc(title)}</strong><span>${esc(task)}</span></label><textarea id="f${i}" aria-describedby="wc${i}" data-field="${i}" rows="${cap>68?6:4}">${esc(r.text[i])}</textarea><span id="wc${i}" class="counter ${letters(r.text[i])>cap?'over':''}">${letters(r.text[i])} / ${cap} words</span>`).join('')}
<label class="pref"><input type="checkbox" id="paper" ${r.paper?'checked':''}><span class="minor">I wrote both answers on paper. Keep any text here as notes.</span></label><p class="error" id="warn" role="alert"></p>
<div class="actions"><button class="primary" data-do="compare">Compare decisions</button></div><p class="minor">Session only unless you enable saving in the notebook.</p>`}
function compare(c,r){return `<span class="step">03 / 03 &nbsp; Compare your reasoning</span><h2>Would you sign it?</h2><p class="smalltext">Read your work beside one possible response. Identify any claim you would now narrow or defend more precisely.</p>
${late(c,r)}${c.tasks.map(([t],k)=>`<div class="entry"><h3>${esc(t)}</h3><div class="tag">Your ${r.paper?'notes':'draft'}</div><div class="answer">${esc(r.text[k]||(r.paper?'On paper.':'No entry.'))}</div><div class="paper"><div class="tag">One possible response</div><p class="answer">${esc(c.model[k])}</p></div></div>`).join('')}
<fieldset><legend>Check your work</legend><p class="minor">Tick only what your own writing demonstrates. You can leave a point open and return to it later.</p>${c.tests.map((s,k)=>`<label class="check crit"><input type="checkbox" data-check="${k}" ${r.check[k]?'checked':''}><span>${esc(s)}</span></label>`).join('')}</fieldset>
<div class="advice"><b>From the editor</b><p>${esc(c.lesson)}</p></div><p class="quote">${esc(c.challenge)}</p>
${extra("final",r)}<details><summary>Further reading</summary>${refList(c.refs)}</details><div class="actions"><button class="primary" data-do="finish">${ix<5?'Finish and continue':'Finish and see notebook'}</button><button class="textbtn" data-do="edit">Revise my drafts</button></div>`}
function desk(){const c=cases[ix],r=rows[ix];return `<section class="caseHead"><div class="group"><span class="eyebrow">${num(ix)} / ${esc(c.area)} &nbsp; · &nbsp; ${c.duration} min</span><button class="back" data-route="home">← All cases</button></div><h1>${esc(c.title)}</h1><p>${esc(c.brief)}</p></section>
<div class="layout">${folder(c,r)}<section id="panel" tabindex="-1" class="right">${r.seen?compare(c,r):r.opened?writing(c,r):first(c,r)}</section></div>
<div class="group"><button class="textbtn" data-route="book">View notebook</button><button class="textbtn" data-do="again">Reset this case</button></div>`}

function book(){return `<section class="flow"><span class="eyebrow">Your own work &nbsp; / &nbsp; ${done()} of 6 reviewed</span><h1>Editorial notebook</h1>
<p>${done()===6?'You have reviewed all six cases. Pick the one sentence you most want the next editor to challenge.':'Keep the decisions you made and the checks you still want to revisit.'} This is a record of practice. No mark is awarded.</p>
<div class="noprint">${prefs()}<div class="actions"><button class="primary" data-do="export">Download notes ↓</button><button class="secondary" data-do="print">Print notebook</button></div>
<div class="minor">Both copies include private practice notes. The download is a plain text file. No information is sent to the journal.</div></div>
${cases.map((c,i)=>{let r=rows[i];return `<div class="entry"><h3>${num(i)} &nbsp; ${esc(c.title)}</h3><div class="tag">${r.done?'Reviewed':r.pick<0&&!r.why?'Unstarted':'In progress'}</div>
${r.pick<0?(r.why?'<p class="answer">'+esc(r.why)+'</p>':''):`<p><strong>First choice ${alphabet[r.pick]}.</strong> ${esc(c.options[r.pick])}</p>${r.why?'<p class="answer"><strong>My reason</strong> · '+esc(r.why)+'</p>':''}${r.paper?'<p>Written on paper.</p>':''}${c.tasks.map(([t],k)=>r.text[k]?`<strong>${esc(t)}</strong><p class="answer">${esc(r.text[k])}</p>`:'').join('')}${r.final?'<p class="answer"><strong>My last word</strong> · '+esc(r.final)+'</p>':''}${r.seen?'<ul>'+c.tests.map((t,k)=>'<li>'+ (r.check[k]?'Self-checked':'Revisit')+' · '+esc(t)+'</li>').join('')+'</ul>':''}`}
<button class="textbtn" data-case="${i}">${r.pick<0?'Start':'Reopen'} case ${num(i)}</button></div>`}).join('')}
<div class="actions"><button class="secondary" data-route="home">All cases</button><button class="textbtn" data-do="erase">Clear all answers</button></div></section>`}
function reading(){return `<section class="flow"><div class="eyebrow">Reading / optional</div><h1>Where the rules come from</h1><p>All the people, records and decisions in the six cases are invented. For each exercise use the stated assumptions. The final case deliberately gives its fictional journal a different review rule from THQ’s.</p>
<p>The academy draws on the journal’s guidance and the practice notes below. Open these links when online. All six cases work without them.</p>
<h2>Editorial practice</h2>${refList([0,1,2,3])}<h2>Publication and preservation</h2>${refList([4,5,6])}
<h2>Cite this course</h2><p>Albert Tan Sin Hon (2026). <em>The editor’s desk | THQ Editorial Academy, student edition</em> (version 1.0). Zenodo. <a href="https://doi.org/10.5281/zenodo.25708525" target="_blank" rel="noopener noreferrer">https://doi.org/10.5281/zenodo.25708525</a></p><p>© 2026 Albert Tan Sin Hon. All rights reserved in the original teaching materials. The bundled typefaces retain their own licences.</p>
<h2>Try a published footnote</h2><p>In <a href="/source-checked/#classroom" target="_blank" rel="noopener noreferrer">THQ Source Checked</a>, you can read the article and the authority for yourself. Which word would you ask the author to defend?</p><h2>Try the journal’s first workshop</h2><p><a href="https://thehumanquestionjournal.com/resources/THQ_Student_Editor_Workshop.pdf" target="_blank" rel="noopener noreferrer">Which copy do you have?</a> uses actual release records from the journal’s first issue. This separate 25-minute workshop is optional.</p>
<div class="actions"><button class="primary" data-route="home">Back to cases</button></div>
<details class="tip"><summary>Credits and type licences</summary><p>Teaching text by Albert Tan Sin Hon · The Human Question · Student edition 1.0. No institutional endorsement is implied.</p><p>Type licences for <a href="/print/Anton-OFL.txt">Anton</a> and <a href="/print/Fraunces-OFL.txt">Fraunces</a>.</p></details></section>`}
function draw(target='main'){
 main.innerHTML=({home,guide:start,read:reading,book,case:desk})[view]();document.title=(view==='case'?cases[ix].title:view==='book'?'Editorial notebook':view==='read'?'Reading':'The editor’s desk')+' | THQ Editorial Academy';
 document.querySelectorAll('.nav button').forEach(el=>{el.removeAttribute('aria-current');if(el.dataset.route===(view==='case'||view==='guide'?'home':view))el.setAttribute('aria-current','page')});
 save();if(target==='main'){main.focus({preventScroll:true});window.scrollTo(0,0)}else if(target)setFocus(target)
}
function warn(t){document.getElementById('warn').textContent=t}
function download(){
 let lines=['THQ EDITORIAL ACADEMY   /   THE EDITOR’S DESK','Private practice notes   /   '+new Date().toISOString().slice(0,10),'Reviewed '+done()+' of 6   /   Self-assessment only','Fictional records. Includes confidential practice instructions.'];
 cases.forEach((c,i)=>{let r=rows[i];lines.push('','-------------------',num(i)+'   '+c.title,r.done?'Reviewed':r.pick<0&&!r.why?'Unstarted':'In progress');if(r.pick<0&&r.why)lines.push('Provisional note   '+r.why);if(r.pick>=0){lines.push(c.question,'My first choice   '+alphabet[r.pick]+'. '+c.options[r.pick]);if(r.why)lines.push('My reason   '+r.why);if(r.paper)lines.push('Paper exercise');c.tasks.forEach(([t],k)=>{if(r.text[k])lines.push('',t,r.text[k])});if(r.final)lines.push('','My last word   '+r.final);if(r.seen)lines.push('',...c.tests.map((t,j)=>(r.check[j]?'[self-checked] ':'[revisit] ')+t))}});
 let url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.download='THQ_Editorial_Notebook.txt';a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
main.addEventListener('input',ev=>{let el=ev.target;if(el.dataset.extra){rows[ix][el.dataset.extra]=el.value;save();return}if(el.dataset.field===undefined)return;
 let j=Number(el.dataset.field),r=rows[ix];r.text[j]=el.value;r.done=false;let n=letters(el.value),cap=cases[ix].tasks[j][2],cou=document.getElementById('wc'+j);cou.textContent=n+' / '+cap+' words';cou.classList.toggle('over',n>cap);warn('');save()
});
main.addEventListener('change',ev=>{let el=ev.target,r=rows[ix];if(el.name==='option'){r.pick=Number(el.value);warn('')}if(el.dataset.check!==undefined)r.check[Number(el.dataset.check)]=el.checked;
 if(el.id==='paper'){r.paper=el.checked;warn('')}
 if(el.id==='remember'){remember=el.checked;issue='';if(!remember){try{localStorage.removeItem(key)}catch(e){issue='Unable to verify removal. Clear browser storage on this device.'}}}
 save()
});
document.addEventListener('click',ev=>{let b=ev.target.closest('button');if(!b)return;
 if(b.dataset.route)return go(b.dataset.route);if(b.dataset.case!==undefined)return go('case',Number(b.dataset.case));
 let r=rows[ix],c=cases[ix];
 switch(b.dataset.do){
 case 'open':if(r.pick<0){warn('Choose a first step to open the next record.');main.querySelector('input[type=radio]').focus();return}r.opened=true;draw('panel');break;
 case 'compare':if(!r.paper){for(let k=0;k<2;k++){let count=letters(r.text[k]),limit=c.tasks[k][2];if(!count||count>limit){warn((count?'Shorten your answer to '+limit+' words or fewer for “':'Complete “')+c.tasks[k][0]+'” or choose the paper option.');document.getElementById('f'+k).focus();return}}}r.seen=true;draw('panel');break;
 case 'edit':r.seen=false;r.done=false;r.check=[false,false,false];draw('panel');break;
 case 'finish':r.done=true;save();if(ix<5&&done()<6)go('case',ix+1);else go('book');break;
 case 'again':if(confirm('Remove your first choice, drafts and checks for this case only?')){rows[ix]=empty();draw()}break;
 case 'erase':if(confirm('Clear all six cases and remove any saved answers from this browser? Downloaded copies will remain.')){rows=cases.map(empty);remember=false;try{localStorage.removeItem(key);issue=''}catch(e){issue='Please clear saved data in your browser if needed.'}draw()}break;
 case 'export':download();break;
 case 'print':window.print();break;
 }
});
visit();
document.documentElement.classList.add('ready');
