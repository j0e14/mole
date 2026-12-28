# Strata 2.13 Visual — verification record

The preserved comparison input was the original 2.13 HTML. Both original and new versions have the method-specific sequences. The comparison is not against the earlier 2.12 reference model.

## Browser

Local static origin in cloud Chrome. Original screenshots and final screenshots are unedited 1363 × 936 captures. Initial RC at 1023.8 worked minutes, RC handover at 3940, Bridge at 807.31 and Road renewal at 168.9. The background canvas stayed 300 × 150 while the foreground was 797 × 603. This run exercised the Canvas software path. WebGL2 lighting on physical GPU hardware remains unverified for this exact artifact.

The rendering proxy uses a 1280 × 820 frame. Start is the change to the frame URL. Stop is two animation-frame callbacks after load with the visible construction overlay resized from its default width. This includes fetching and parsing the HTML. It does not measure screen scanout or continuous playback performance. Samples in run order, in milliseconds:

| Original | Visual |
| ---: | ---: |
|3426|2576|
|1586|2660|
|4066|1931|

Order A B B A A B. Medians 3426 and 2576 ms. Three samples per build on one machine cannot establish a general speed improvement. For a repeat test put the original 2.13 and Visual HTML next to timing.html as before.html and after.html and use a local HTTP server.

Opened AI review for all eight methods. Each showed 1 · Rejected and 2 · Conditional. At 35 m/s RC showed Wind hold and 強風停止 after switching languages. PCB at 160 °C showed Unmelted solder and 0%. The observed console error entries were browser extension metadata messages, with no application errors identified in the sampled log. No end-to-end 90-second guide or full unconditional acceptance was tested. This run did not repeat phone or tablet validation.

## Core

Node 24.24.0. 131 existing core tests plus 14 existing method tests. See TEST-RESULTS.txt. Source test files were not changed. The measure.mjs reports in v213.txt and visual.txt matched byte for byte. This checks the listed sample outputs and verdicts, not every possible user configuration. Inputs and limits are illustrative. No engineering or safety certification follows from these checks.
