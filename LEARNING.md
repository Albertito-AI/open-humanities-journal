# Page eight appears twice. What happened to pages nineteen and twenty?

**A ten-minute technical exercise with fictional metadata**

The [pagination example](atlas_assist/README.md) describes a test issue called `example` with printed pages 1–20. It supplies two ranges, 1–8 and 8–18. Work with inclusive printed page numbers. The exercise uses no manuscript or live issue data.

## Count the pages

Calculate the length of each range. Add the lengths, then count the distinct pages covered. Explain why subtracting the sum of the lengths from twenty gives the wrong number of uncovered pages.

Now imagine this third row is appended to the test input. A *slug* is the short identifier used to distinguish records.

| Row | Article slug | Issue slug | Printed pages |
| ---: | --- | --- | --- |
| 1 | first | example | 1–8 |
| 2 | second | example | 8–18 |
| 3 | first | other | 19–20 |

Does row 3 close the gap? Predict which rows the checker will name and why.

<details>
<summary>Check the reconciliation</summary>

The two original ranges have lengths eight and eleven. Their sum is nineteen, but both include page eight. Together they cover eighteen distinct pages. Pages nineteen and twenty remain uncovered.

The [checker](atlas_assist/domain.py) flags row 3 twice. Its article slug repeats row 1 and its issue slug differs from the issue under review. It contributes no pages to this issue. The overlap on page eight still involves rows 1 and 2.

A repeated identifier warrants inspection. It leaves open whether two records describe the same work. An uncovered page might contain front matter or carry a different label.

</details>

## Try to break the check

Return to the two-row example. Change the second range to 9–20 and reverse the row order. Would the result change if a viewer counted an unnumbered cover as its first screen?

**Answer.** The revised printed ranges cover 1–20 once each, in either order. The viewer position never enters the calculation. The [regression tests](atlas_assist/check_domain.py) also show why an article number such as `e102` needs separate inspection.

Run `python3 -ISB atlas_assist/assist.py demo` from the repository root for the original two rows. The check reads supplied metadata. It cannot inspect the printed issue or approve publication.
