---
title: Checklists for limits and series
short: Checklists
slug: checklists
kind: extra
summary: Points to run through before you call a limit proof or a series calculation finished. Handy when you mark your own work.
---

## Proving a limit from the definition

::: checklist Before you write
- Have you simplified $|a_n - L|$ as far as it will go?
- Have you found a simple bound, such as $\frac1n$, that is easy to make small?
:::

::: checklist The written proof
- It starts with "Let $\varepsilon > 0$."
- $N$ is chosen in terms of $\varepsilon$ only, never $n$.
- Every inequality in the chain is justified.
- It ends by saying which limit has been proved.
:::

## Series

::: checklist
- Where does the sum start: $n = 0$ or $n = 1$?
- Have you tried the term test first? It is the quickest way to rule a series out.
- For a geometric series, have you checked $|r| < 1$ before using $\frac{1}{1-r}$?
- Have you checked your answer against the first two partial sums?
:::
