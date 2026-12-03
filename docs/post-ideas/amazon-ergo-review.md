# Post idea: Reviewing Amazon's Ergo, the first open-weight model from a US hyperscaler

Status: BACKLOG (added 2026-12-02). Ergo was announced 2026-12-01 at AWS re:Invent, so most coverage is launch-day and vendor-sourced. Do the hands-on part before writing anything evaluative.

Tags: [A] Aditya's idea or claim. [R] researched, source linked. [+] angle I'm suggesting, not yet Aditya's. [?] verify before publishing. [!] correction.

## Title and thesis

Working title: Open weights, Amazon's terms: a first look at Ergo
Alternates:
- Linux, or another Sun? Reading Amazon's Ergo against my own predictions
- I ran Amazon's 1.1T open model so you don't have to (only if the hands-on happens)

Thesis [+]: Ergo is a direct test of two claims from `llms-take-the-checkable-work`: (1) open platforms win like Linux did, and (2) LLMs take the checkable work first. Ergo is open-weight (not open source) and aimed squarely at coding and agents, the most checkable work there is. Review it as evidence for or against those claims, not as a spec sheet.

## The facts so far [R]

- Announced 2026-12-01 at re:Invent by Peter DeSantis; Amazon's first internally developed open-weight model. https://techcrunch.com/2026/12/01/amazon-releases-its-first-open-weight-model-ergo-to-protect-enterprise-exhaust/
- 1.1T-parameter mixture-of-experts, 55B active per token. https://qz.com/aws-ergo-first-open-weight-ai-model-reinvent-120126
- 1M-token context; built for coding, enterprise agents, long multi-step tasks. https://interestingengineering.com/ai-robotics/amazon-ergo-1-1-trillion-parameter-open-model [?] confirm context length in the model card; TechCrunch doesn't mention it.
- Weights on Hugging Face under the "Amazon Ergo Open-Weights License"; self-host or fine-tune. https://tech.yahoo.com/ai/gemini/articles/amazon-unveils-ergo-massive-open-214603515.html
- Runs on SGLang and vLLM; optimized for Amazon chips. TechCrunch notes it's "a little unclear" how easy it is to run outside Amazon's ecosystem at first. (TechCrunch link above)
- Bedrock price: $1 / M input tokens, $3 / M output tokens; 400+ output tokens/s on Trainium3. (qz.com link above) Turbo mode ~2,200 tokens/s per AWS. (TechCrunch)
- New Trainium3SR system, about 5x faster than Trainium3 for this model per Amazon. https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/
- Pitch: keep enterprise "context exhaust" (prompts and data) away from proprietary model makers. (TechCrunch)
- Context: positioned as a US alternative to Chinese open models amid a possible US licensing requirement for them. https://www.cnbc.com/2026/12/01/aws-ergo-open-weight-ai-model.html [?] couldn't load CNBC; confirm what the proposed rule actually is.
- Chip and model teams forced to co-design (one day a week at each other's offices); ~6 months of development. https://qz.com/timeline-amazon-path-from-an-alexa-llm-and-nova-models-to-its-open-weight-ergo

## Red flags to check [R] + [?]

- [!] "Open-weight" ≠ "open source". OSI: open weights don't include training code, data and documentation. https://opensource.org/ai/open-weights → Read the Ergo license: commercial limits? user-count caps? acceptable-use policy? derivative naming? Compare with Apache 2.0 / MIT releases (Mistral 3, Qwen3, GLM) and Llama's license.
- Benchmarks are vendor-reported. "65.4 on its internal software engineering benchmark" is internal, not SWE-bench. (interestingengineering link) The "beats GPT-5.5 by 18%" headline needs a primary source. TechCrunch found no independent evaluation.
- Training data not disclosed. (TechCrunch) Amazon's Nova scored low on data-acquisition transparency in Stanford's FMTI. https://crfm.stanford.edu/fmti/December-2025/company-reports/Amazon_FinalReport_FMTI2025.html
- Hardware lock-in: the headline speed depends on Trainium. What does it cost to serve 1.1T params (55B active) on GPUs you own?
- Possible tension: Anthropic models are on Bedrock too. Is Ergo a hedge for AWS? Keep it factual; say only what's sourced.

## Outline (talking points, add your voice)

### 1. Hook [A]
- Last week I predicted open platforms win like Linux. This week Amazon shipped an open-weight frontier coding model. Did my prediction just get evidence, or a costume?

### 2. What Ergo is, in one table [R]
- Params, active params, context, license, price, hardware, target tasks. Use pill cells (Solid / Early / Low) for "verified independently?".

### 3. Open weights vs. open source [R] + [+]
- What you actually get: weights + inference recipes. What you don't: data, training code. Linux was open source; this is closer to a free-to-run binary. Ties to the Sun/HP-UX → Linux section.

### 4. The "exhaust" argument [R] + [+]
- Ergo's pitch is about data control, not just price. That's the sovereignty point from the checkable-work post, sold by a hyperscaler. Is your data safer self-hosting Amazon's model than calling Amazon's API? Depends where you run it.

### 5. Hands-on [+] (do this before writing sections 6–7)
- Run it two ways: Bedrock API and vLLM on rented GPUs (or a quantized build if one exists). [?] check hardware needs first.
- Small, honest eval on checkable tasks: a handful of repo bug-fix tasks with tests, plus 2–3 non-checkable tasks (design doc critique) to test the thesis. Reuse the harness approach from the `decision-models-experiment` repo.
- Track: pass rate, tokens/s, cost per solved task.

### 6. Does it support "LLMs take the checkable work"? [A]
- Coding-first + agentic + RL-heavy is exactly the checkable lane. Note what Amazon *didn't* target.

### 7. Where I land [A]
- Score it against the Linux analogy: open enough? cheap enough? portable enough?

## Visuals plan
- Spec table with pills.
- Reuse `motion-checkability`: drop Ergo's target tasks onto the axis.
- [+] New: "what's in the box" animation: weights / inference code / license / data / training code, with the missing pieces greyed out (open-weight vs. open-source).
- Bar chart: cost per solved task (Bedrock vs. self-host vs. a closed model), only from your own runs.

## Reading list
Ergo model card + license on Hugging Face [?] link once found; AWS re:Invent keynote (DeSantis); OSI on open weights; Stanford FMTI; TechCrunch, GeekWire, CNBC launch coverage.
