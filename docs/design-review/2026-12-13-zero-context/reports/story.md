---
type: Review Report
title: "Zero-context review, 2026-12-13: the words and the story"
description: The the words and the story reviewer's own report, word for word, as model output; the review weighs it and says what was done.
tags: [review, design]
status: draft
generated: { by: claude-code/2.1.340, at: 2026-12-13T09:05:21Z }
---

# The the words and the story, as the reviewer wrote it

This is the reviewer's report as it came back, not checked line by line; [the review](../../2026-12-13-zero-context.md) says which findings were verified and what became of each. Paths under `scratch/` were the reviewer's working folder, which was not kept.


Lens: the words a person reads, and the story the product tells. I came to it cold. I checked each claim against the code (`src/manifest.json`, `src/settings.ts`, `src/sale-framing-rules.ts`, `src/content-script.ts`, `src/search-counts.ts`) and against the before-and-after screenshots.

## 1. Verdict

1. The story lands: you see the price and decide whether it is worth it to you. The tone respects the shopper. Nothing preaches, nothing says "you saved", and nothing pops up on its own.
2. The popup says things the code does not do. "Every shop" is selected by default, but there is only one shop, and the choice changes nothing. "On" next to "on" gives the state twice and never says what is switched. The maker's own research counts are shown to every shopper.
3. Fix those three, and say plainly where it reaches: Amazon.com (US), product pages and search results, coupons stay. Then lead the README and the store listing with the before-and-after, and the copy is ready to publish.

## 2. Findings, by severity

| id | severity | words as they stand | what is wrong | suggestion | kind |
|---|---|---|---|---|---|
| STORY-1 | blocker | "Where:" / "Every shop" (selected by default) / "Amazon alone" | **Untrue and does nothing.** No Sale runs on `https://www.amazon.com/*` only (manifest), so "Every shop" claims shops it never touches. Two lines down, the same popup says "No Sale works on amazon.com." The choice changes nothing: `isOnForShop` gives the same answer for both choices, because Amazon is the only shop. Changing it still shows "Reload the page to see the change.", but there is no change to see. "Where:" next to the On switch reads as "where it is on", yet in the code it means "where Off applies". | Take the choice out of the published popup until a second shop exists. If it comes back, show it only while off, and word it as "Turn off for: Amazon only / All shops". | defect |
| STORY-2 | major | "On" (label) + "on" (button); "Off" + "off" | The label gives the state, not the thing switched, and the same word appears twice in two cases. A pill that reads "off" is easy to take as an action ("press to turn off") when it means the state is off. The switch's accessible name is its label, so a screen reader says "On, switch, on", and its name changes each time it is pressed. | Give the switch one fixed label that names what it does ("Hide "was" prices"), and let the switch alone show on or off. Or use a sentence plus an action: "No Sale is on." [Turn off]. | defect |
| STORY-3 | major | "No Sale works on amazon.com." (popup); "Shows Amazon's price ..." (manifest description) | **It promises more than it covers.** It runs on www.amazon.com only, the US store. The rules cover product pages, search results and the carousels on a product page. They do not cover Today's Deals, the home page, or the cart and checkout. A shopper on amazon.co.uk, .ca or .de reads "Amazon's price" as their own Amazon, installs it, and sees nothing change. | Say "Amazon.com (US)" everywhere, and in the listing name the pages: "product pages and search results". | defect |
| STORY-4 | major | "Hides the "was" price and the savings." | **It says too much and too little.** "The savings" promises everything, but some framing stays with the extension on. On the coffee maker page there is a card offer with a struck-through price ("Pay $119.99 ~~$129.99~~"). On the earbuds page the Prime buy box keeps "Regular Price $199.99" beside "$19.97". Coupons stay too. The README says so, but the popup does not. The line also leaves out the deal badges and countdowns, which are the urgency half of the story. And while No Sale is off, the line still says "Hides", which is untrue at that moment. When Amazon changes its markup the rules fail open and the framing shows again, but nothing tells the shopper that this can happen. | Name what it hides: "Hides "was" prices, % off and deal badges." Name what stays: "Coupons stay." Make the line follow the state, for example "Off: Amazon's pages show as Amazon sends them." | defect |
| STORY-5 | major | "1 search, 0 product pages opened from one" | This is the maker's research signal for phase 4, shown to every shopper with no word of what it is or why it is there. "opened from one" can be read as "from one page". To a stranger, counting their searches and their clicks looks like being scored or watched, even though it is only a number kept on the device. The line also has no full stop, unlike the lines around it. | Leave it out of the store build. In the maker's own build, label it: "Your numbers, kept on this computer: 12 searches, 3 products opened from them." With one search, write "1 search, no products opened from it." | defect |
| STORY-6 | major | README: "A Chrome extension that shows a sale price as the regular price and hides the savings, so a shopper judges the price on its own." | "shows a sale price as the regular price" can be read backwards, as "shows the regular (higher) price". The extension relabels nothing: it hides. On some pages Amazon's own "Regular Price" label stays, which makes the sentence more confusing. The opening never says "Amazon". Right after it, "Start here" is about the kit, agents and HANDOFF. The best product copy in the project is the paragraph under "Use it in Chrome" ("you see one price, with no "List Price", "Typical price", percentage or deal badge ... Coupons stay as Amazon shows them."), and it is buried under build steps. | Open with the product: what it hides on Amazon.com, for whom, and one before-and-after pair (the earbuds shots: "-90%" and "Typical price: $199.99" next to "$19.97", then just "$19.97"). Then "Install", then "What stays", then "Privacy". Move the kit's material lower down. | defect |
| STORY-7 | minor | "Couldn't read No Sale's setting. Pages are changed as before. Close this and open it again." | "Pages are changed as before" is vague: changed how, and before what? For someone who had turned No Sale off, it is also untrue. A setting that cannot be read counts as On, so framing they had chosen to see is hidden again. | "Couldn't read your setting, so No Sale is on. Close this and open it again." | defect |
| STORY-8 | minor | README: "keeps three numbers and the switch in Chrome's own storage, and sends nothing anywhere." | "Sends nothing anywhere" is true: there is no network code and the only permission is `storage`. But "the switch" also holds when it was last turned off, how many times it has been turned off, and the longest time it stayed off. A privacy-minded reader would not guess that from "the switch". | List the stored values plainly in the README and in the listing (see the drafts). | defect |
| STORY-9 | minor | "Reload the page to see the change." | It also shows after a scope change, which changes nothing (STORY-1). "The page" is unclear when several Amazon tabs are open, and each tab needs a reload. | "Reload your Amazon tabs to see the change." | defect |
| STORY-10 | minor | "4 pages changed" / "No pages changed yet. No Sale works on amazon.com." | "Changed" is vague and a little alarming: changed Amazon's pages, or its prices? It counts only pages whose own product had framing. So after the carousels on a full-price product page have been cleaned, it can still say "No pages changed yet". | "Hidden on 4 pages so far." / "Nothing hidden yet. Open something on sale at Amazon.com." | creative call |
| STORY-11 | minor | "Off for 2 days, 3 hours." / "Off for less than a minute." | The purpose is good: it is not left off by accident. But a running timer reads as a meter on the shopper. "Less than a minute", right after they turn it off, is noise. | "Off since 3:14 pm." / "Off since Tue, Dec 8." gives the same fact without the ticking. | creative call |
| STORY-12 | minor | The name "No Sale" | It is memorable, and it has a good double meaning: the cash register's "No Sale" key, and "no sale!" as a refusal. Cold, it can also be read as "hides products on sale", "stops you getting the discount" or "stops you buying", which is a slightly preachy reading. In the store, the bare name says nothing about Amazon or prices. | Keep the name and add a plain subtitle in the store's name field (see the drafts). Check the store for an existing "No Sale" listing, and check its rules on naming another company's site. | creative call |
| STORY-13 | minor | Chrome's install prompt: "Read and change your data on www.amazon.com" (Chrome writes this, from the manifest's match) | This is the first thing a person reads before installing, and no copy answers it. To a shopper it can sound like reading their orders. | Answer it in the listing: "Chrome says No Sale can read and change your data on www.amazon.com. That is how it hides parts of the page. It only checks whether a page shows sale framing, to count it, and keeps nothing else." | creative call |
| STORY-14 | polish | "so you judge the price on its own" (manifest) | It reads like an instruction ("you judge"). "Savings" is Amazon's own word for the framing. The maker's brief has a warmer line: "evaluate if the price is worth it to you". | "...so you can decide if it's worth it to you." See the drafts. | creative call |
| STORY-15 | polish | "On" vs "on"; "4 pages changed" and the search line without full stops; "switch" vs "setting"; "Couldn't change the switch" after a failed scope change; "Where:" with a colon; straight quotes in "was"; "Amazon alone"; "Count not available." | One voice, but the mechanics vary. "Amazon alone" sounds lonely, not exclusive. The scope-change error names the wrong control. | Sentence case and full stops on every line. One noun ("setting"). Curly quotes. "Amazon only". "Couldn't read the count." | creative call |
| STORY-16 | polish | Toolbar tooltip: "No Sale"; no icon in the manifest | The tooltip is the one word on the toolbar. Without an icon, Chrome shows a grey letter, and the store needs icons. | Tooltip "No Sale: on" / "No Sale: off", or "No Sale: hides "was" prices". Icons are for the art review. | creative call |

What already works, and should be kept: the plain, short, no-pitch voice; nothing ever shows a sum of money "not spent"; the empty state tells a new person where it works; the write error says what happened and what to do; and the README's "Coupons stay as Amazon shows them" is honest.

## 3. Drafts (options for the maker, not decisions)

### 3a. The popup's words

Every option fixes the defects. They differ only in voice.

| Element | A: Plain (closest to today) | B: The maker's voice | C: Dry, from the name |
|---|---|---|---|
| Line under the name, on | Hides "was" prices, % off and deal badges on Amazon.com. | Just the price. Is it worth it to you? | The price, without the pitch. |
| Line under the name, off | Off. Amazon's pages show as Amazon sends them. | Paused. The "was" prices are back. | Off. The pitch is back. |
| Switch label (fixed) | Hide "was" prices | Hide the sale talk | No Sale |
| Switch state | the switch alone shows on or off (no repeated word) | same | same |
| Time off (only while off) | Off since 3:14 pm. | Paused since 3:14 pm. | Off since 3:14 pm. |
| Where it applies | (removed until a second shop) | (removed) | (removed) |
| Count | Hidden on 37 pages so far. | 37 pages, price only. | 37 pages, no pitch. |
| Count, first run | Nothing hidden yet. Open something on sale at Amazon.com. | Nothing yet. Find something on sale at Amazon.com. | No pitches yet. Open something on sale at Amazon.com. |
| Search counts | (not in the store build) | (not in the store build) | (not in the store build) |
| After a change | Reload your Amazon tabs to see the change. | Reload the Amazon tab to see it. | Reload Amazon to see it. |
| Couldn't save | Couldn't save that. No Sale is still on. Try again. | That didn't save. Still on. Try again. | Couldn't save that. Still on. Try again. |
| Couldn't read the setting | Couldn't read your setting, so No Sale is on. Close this and open it again. | Couldn't read your setting, so it's on. Close this and reopen it. | same as A |
| Couldn't read the count | Couldn't read the count. | Can't read the count right now. | same as A |
| Foot line (optional) | Coupons stay. Nothing leaves this computer. | Coupons stay. Your data stays here. | Coupons aren't pitch: they stay. |
| Toolbar tooltip | No Sale: on / No Sale: off | No Sale | No Sale: on / No Sale: off |

Other choices that do not depend on the voice:
- If the shop choice comes back: show it only while off, as "Turn off for: ( ) Amazon only ( ) All shops", and only once there are two shops.
- If the search counts stay in the maker's own build: "Your numbers, kept on this computer: 12 searches, 3 products opened from them."
- A line for misses, in the foot or the listing: "See a "was" price anyway? Amazon changed its page. Tell me: [link]."

### 3b. Chrome Web Store listing

**Name field** (options):
- No Sale
- No Sale: hide "was" prices on Amazon.com
- No Sale: just the price on Amazon.com

**Short description, 132 characters at most** (options, with their counts):
1. (122) Hides Amazon.com's "was" prices, % off tags and deal badges, so you see just the price and decide if it's worth it to you.
2. (123) See the price, not the discount. Hides "List Price", "-30%" and deal countdowns on Amazon.com. You decide if it's worth it.
3. (126) Just the price. Hides the crossed-out "was" price, % off and deal timers on Amazon.com, so the saving stops doing the selling.
4. (123) Shop Amazon.com without the "was" price: no List Price, no % off, no deal countdown. Just the price. Is it worth it to you?

The counts are for the drafts with curly quotes. Today's manifest description is 95 characters.

**Long description** (draft; pick one opening):

> *Opening A, plain:* No Sale hides the sale framing on Amazon.com, so the price is the only number you see: no crossed-out "List Price" beside it, no "-30%", no "Limited time deal" countdown. Just the price, and the one question that matters: is it worth it to you?
>
> *Opening B, a story:* A pair of earbuds at $19.97, next to "Typical price: $199.99" and "-90%", doesn't feel like $19.97. It feels like saving $180. No Sale takes the crossed-out price, the percentage and the deal badge away, and leaves the price on its own. *(Use a page you saw yourself; this one is from the review's screenshots.)*
>
> **What it hides**, on product pages and in search results:
> - "List Price", "Typical price" and other crossed-out "was" prices
> - Percent-off tags like "-30%"
> - Deal badges and their countdowns ("Limited time deal", "Holiday deal")
> - The same on the cards of search results and of the carousels on a product page, sponsored or not
>
> **What it leaves alone:**
> - The price you pay, always
> - Coupons and card offers, because they change what you pay
> - Amazon's Choice, Overall Pick and best-seller badges, reviews and delivery dates
> - Your cart and checkout
>
> **When you want the "was" price:** click No Sale's icon, turn it off, and reload. The popup shows when you turned it off, so it isn't left off by accident.
>
> **Where it works:** Amazon.com, the US store, in Chrome on a computer. Other Amazon stores aren't covered yet. If Amazon changes a page and a "was" price slips through, No Sale leaves the page as Amazon sent it rather than guess. Let me know: [link].
>
> **Privacy:** no account, no server, no analytics. No Sale asks for one permission, storage, and runs only on www.amazon.com. Chrome will say it can "read and change your data on www.amazon.com": that is how it hides parts of the page. It only checks whether a page shows sale framing, to count it. On your computer it keeps whether it's on, when you last turned it off, how often you have, the longest it stayed off, and how many pages it has changed [and how many searches you made, and product pages you opened from them, if those counts ship]. It sends nothing anywhere.
>
> No Sale is not affiliated with or endorsed by Amazon.

### 3c. README opening (option)

> # No Sale
>
> A Chrome extension for Amazon.com that hides the "was" price, the % off and the deal badges, so you see the price on its own and decide if it's worth it to you.
>
> [before / after: the earbuds page, "-90%" and "Typical price: $199.99", then just "$19.97"]
>
> It works on product pages and search results at www.amazon.com. Coupons stay, and so does the price you pay. A switch in the toolbar turns it off when you want the "was" price back. It keeps a few numbers in Chrome's own storage and sends nothing anywhere.

Character counts were checked with `scratch/story/lengths.py`.
