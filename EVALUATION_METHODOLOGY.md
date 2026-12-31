# Evaluation methodology

The 100-line prompt set and expected fields in evaluation/holdout.txt were written and checksummed before implementing V2. The set is separate from the six simulation fixture families. Its author also implemented the generator, so independent external validation is still needed. The frozen digest is fb06972ed39ffaa275f2c13e4d3e7eb2208a36dbd4a264319d3b2a4cd23a3d57.

Run npm run evaluate to verify the checksum and produce evaluation/offline.json. evaluation/first-pass.json retains the pre-correction result. The corrected run is regression evidence because the failures were already visible.

- The first 80 cases specify ordered label fragments and sometimes require a choice or a concurrent group. A topic with no explicit steps can be an expected generation failure in practice and still count against the score.
- Ten cases apply two sequential edits each. Checks inspect required and forbidden text, durations or actions, and whether unaffected scene IDs survived.
- Ten cases require rejection. A thrown error counts as rejection. These checks do not classify the usefulness of the error.
- Generated projects are checked for geometric center clearance, nonempty narration, positive intervals and edge consistency on both primary and alternate routes. These are proxies. The harness cannot determine instructional correctness, typography or whether all extra nodes were justified. Browser inspections and explicit return-path assertions supplement these checks.
- Structural signatures encode ordered target counts and branch attachment indexes. Component diversity counts distinct sorted type sets. Branch diversity uses structural signatures of branched projects. Template matches compare ordered types plus branch structure against the ten supplied sample compositions. Matching an abstract linear topology alone does not count. Counts include generated cases with failed checks and edited projects, excluding unsupported cases.
- Latency includes local parsing and assertions in Node, excluding browser drawing. No live provider tokens or prices were measured.

The optional node evaluate-v2.mjs --live path requires RUN_LIVE=yes and a configured, authorized local provider server. It covers the 80 generation prompts, excluding the separate local edit and unsupported checks. Server rate limits, daily quota and provider charges apply. The default daily cap is below the size of this experiment. Plan and pace a funded evaluation separately. No external calls were authorized or executed here.
