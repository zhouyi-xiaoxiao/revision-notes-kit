---
title: Whole-course summary
short: Summary
slug: summary
kind: extra
summary: Both topics condensed onto one page, with quick questions to answer from memory.
verified: true
---

## Week 1 — Sequences and their limits

::: recall Answer without looking
1. State the definition of $a_n \to L$.
2. State the sandwich rule.
3. Give a bounded sequence that diverges.
--- answer
1. For every $\varepsilon > 0$ there is an $N$ with $|a_n - L| < \varepsilon$ for all $n \ge N$.
2. If $a_n \le b_n \le c_n$ for all $n$, and $a_n \to L$ and $c_n \to L$, then $b_n \to L$.
3. $(-1)^n$.
:::

- **Limit:** $a_n \to L$ means: for every $\varepsilon > 0$ there is $N$ with $|a_n - L| < \varepsilon$ for $n \ge N$.
- **Algebra of limits:** sums, constant multiples, products, and quotients when the bottom limit is non-zero.
- **Sandwich rule:** trap the sequence between two with the same limit.
- **Facts:** a limit is unique; a convergent sequence is bounded; $1/n \to 0$.

## Week 2 — Infinite series

::: recall Answer without looking
1. What does it mean for $\sum a_n$ to converge?
2. When does $\sum_{n=0}^\infty r^n$ converge, and to what?
3. What can the term test prove, and what can it not prove?
--- answer
1. Its partial sums $S_N = a_1 + \dots + a_N$ converge.
2. Exactly when $|r| < 1$; the sum is $\frac{1}{1-r}$.
3. It can prove that a series diverges (terms not tending to $0$); it can never prove convergence.
:::

- **Series:** the sum is the limit of the partial sums $S_N$.
- **Geometric series:** $\sum_{n=0}^\infty r^n = \frac{1}{1-r}$ for $|r| < 1$, divergent otherwise.
- **Term test:** $a_n \not\to 0 \Rightarrow$ divergence.
- **Comparison:** for $0 \le a_n \le b_n$, convergence of $\sum b_n$ gives convergence of $\sum a_n$.
- **Harmonic series:** $\sum 1/n$ diverges although $1/n \to 0$.
