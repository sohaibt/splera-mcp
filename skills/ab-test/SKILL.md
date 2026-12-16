---
name: ab-test
description: Set up, check and ship an A/B test on a page of the user's app with Splera. Use when the user asks to A/B test, split test or experiment on a page, headline, button, CTA, pricing or signup flow, asks whether a running test has a winner, or asks to ship a winning variant.
---

# A/B test a page with Splera

The Splera MCP server in this plugin gives you three tools: `create_experiment`, `get_results` and `ship_winner`. Follow the steps in order. Skip to step 5 when the user asks about a test that already exists.

## If the key is missing or rejected

When a tool returns `SPLERA_API_KEY_MISSING` or `SPLERA_INVALID_API_KEY`, stop and tell the user:

1. Get a key at https://splera.ai/mcp/setup (sign in with Google, then copy the `splera_live_...` key).
2. Run `/plugin configure splera@splera` in Claude Code and paste the key. If Splera came from another marketplace, use the id that `claude plugin list` shows, or open `/plugin` and choose Configure on Splera.
3. Restart Claude Code, then ask again.

Do not ask the user to paste the key into the chat.

## 1. Pick one change and one goal

Read the page or component the user means. Agree with them on:

- The one thing that changes (headline, button text, layout, price). The current version is the control and comes first.
- One or two challengers. Fewer variants reach a result sooner.
- The conversion event: one action on the page that the change should move, named in snake_case, such as `signup_completed` or `checkout_started`. Set `goal: "decrease"` only when lower is better, such as bounces.
- A one-sentence hypothesis: what you expect and why.

Show the plan and wait for the user to confirm before you create anything.

## 2. Create the experiment

Call `create_experiment` with the name, hypothesis, variants and metrics. Keep the returned experiment ID and the variant IDs (`control`, `variant_b`, ...). Later calls take these IDs, never the variant names.

## 3. Install the snippet

`create_experiment` returns an install snippet. Add it to the codebase:

- Put the `<script src="https://splera.app/sdk/splera.js" ...>` tag once in the page's HTML head or root layout, before any code that calls `Splera`. Keep its `data-experiment` and `data-api-url` attributes as returned.
- Wrap the UI that changes in the `Splera.getVariant(...)` branches, one branch per variant ID.
- Call `Splera.track("<event_name>")` exactly where the conversion happens, such as after a successful signup, not on page load.

Copy the IDs and URLs from the snippet. Do not edit them or point them at another domain.

## 4. Check that events arrive

Ask the user to open the page in a browser (or run the app and open it yourself if you can), then call `get_results`. Exposures above zero mean the install works. If they stay at zero after a visit, check that the script tag loads and that `getVariant` runs on that page.

## 5. Read the results

Call `get_results` with the experiment ID. Report the leading variant, its probability of being best, the sample per variant, and the ship-readiness state in plain words. Results need traffic: say how far each variant is from the sample the decision mode needs instead of guessing a winner. Call it at most once a minute. For a long-running view, send the user to `https://splera.ai/experiments/<id>`.

## 6. Ship the winner

Ship only when `get_results` says the experiment is ready and the user agrees. Call `ship_winner` with the experiment ID and the leading variant's ID (for example `variant_b`). Every visitor gets the winner within 30 seconds, with no redeploy. Splera then watches the winner during a guard window and alerts the user if the metric drops.

Removing the losing branches from the code is optional and can wait until the guard window ends.
