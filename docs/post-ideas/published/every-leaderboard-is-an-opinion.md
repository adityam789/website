# Every Leaderboard Is an Opinion (handoff)

Status: WRITTEN 2026-12-29; REFRAMED 2026-12-30 around Aditya's work task (pick a model for a cross-domain summarisation agent behind a dynamic context builder; best quality for the cost; shortlist GPT Luna, Gemini Flash, Sonnet, a few open-source; A/B, cost and latency tests, LLM-as-judge plus human review; proposal: OpenAI family). Main path 7 min (about 1,450 words); board pros/cons and ML research moved into deep cards. PUBLISHED 2026-12-30.

Post: `src/content/blog/every-leaderboard-is-an-opinion.md` → `/blog/every-leaderboard-is-an-opinion` (AI/ML + SWE, 7 min read, +3 deeper).

## Files that belong to this post
- `src/content/blog/every-leaderboard-is-an-opinion.md`
- `src/data/benchmark-landscape.json` (numbers behind the figures, with sources)
- `src/components/blog/animations/{FourBoards,Reweight,RerunLuck,WhoGrades,FairBaseline}.tsx`
- `src/components/blog/PostBody.tsx` (five `motion-*` fences, `landscape-map.png` in `IMAGE_SIZES`)
- `public/blog/every-leaderboard-is-an-opinion/` (cover, landscape map, two `share-*.gif` for social; the post does not embed the GIFs)
- `docs/FEATURE_RECIPES.md` (fence list), this file and its row in `README.md`

## Already checked (2026-12-29, in a partial copy of the repo)
- `next build` passed, and eslint passed on `src/components/blog` and `src/lib`. The copy had no /dmp, /rq, home, work, about or contact pages, and fonts were loaded locally.
- Figures looked at in light, dark and 390px mobile widths, with reduced motion on.

## To do
1. DONE 2026-12-30: full build passes; lint fails only on older `/dmp` files.
2. DONE 2026-12-30: previewed at 1280/390, light/dark, reduced motion; no errors or overflow.
3. Answered 2026-12-30: map positions, "no evidence" line and third-party sourcing are fine; no "written with Claude" framing; opening replaced with the work story. Original questions, for the record:
   - Opening: "I had four benchmark sites open... I wanted to know which model is best." Written from his photo of the tabs.
   - Landscape map positions are a judgement, not data.
   - "I found no evidence that any of them bends a score."
   - Artificial Analysis decimals and low/max effort scores come from third-party trackers; the revenue claims for Artificial Analysis and Vals rest partly on secondary sources.
   - Written with Claude, and Claude models rank high on several boards: second look at the framing.
4. If it ships much after 2026-12-29, recheck the scores. Update the JSON, the prose, the figure captions, the data note and the share GIFs together.
5. When Aditya says to ship: branch `post-every-leaderboard`, commit `post: Every Leaderboard Is an Opinion (AI/ML, SWE)`, open a PR. Set `date` to the publish day. Then move this file to `published/` and its row in `README.md`.
