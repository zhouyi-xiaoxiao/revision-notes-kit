---
title: Infinite series
short: Series
slug: a02-series
week: 2
status: tutorial+supplement
lecture: "Lecture notes: Chapter 2"
prereqs: [a01-sequences]
summary: An infinite sum as the limit of its partial sums, the geometric series, the test that rules series out, and comparison.
verified: true
---

## Overview

You cannot add infinitely many numbers one by one, but you can add the first $N$ of them and ask what happens as $N$
grows. That turns every question about an infinite sum into a question about a sequence, which you met in
`a01-sequences`.

After working through this page you should be able to:

- **I can** write down the partial sums of a series and decide whether they converge.
- **I can** sum any geometric series with ratio $|r| < 1$.
- **I can** use the term test to show that a series diverges.
- **I can** compare a series of non-negative terms with one I already understand.

## Key ideas

::: definition Series and partial sums
Given a sequence $(a_n)$, the **partial sums** are $S_N = a_1 + a_2 + \dots + a_N = \sum_{n=1}^{N} a_n$. The series
$\sum_{n=1}^\infty a_n$ **converges** with sum $S$ if $S_N \to S$; otherwise it **diverges**.
:::

::: intuition
A series is a running total. It converges when the running total settles down, which is a statement about the
sequence $S_1, S_2, S_3, \dots$, not about the terms $a_n$ on their own.
:::

::: theorem Geometric series
For a real number $r$, the series $\sum_{n=0}^{\infty} r^n$ converges exactly when $|r| < 1$, and then
$$
\sum_{n=0}^{\infty} r^n = 1 + r + r^2 + \dots = \frac{1}{1 - r}.
$$
:::

::: theorem Term test
If $\sum a_n$ converges, then $a_n \to 0$. Equivalently: if $a_n \not\to 0$, the series diverges.
:::

::: theorem Comparison test
Suppose $0 \le a_n \le b_n$ for every $n$. If $\sum b_n$ converges, so does $\sum a_n$. If $\sum a_n$ diverges, so
does $\sum b_n$.
:::

::: note
Some series to keep in mind:

| Series | Converges? | Reason |
|---|---|---|
| $\sum_{n=0}^\infty \frac{1}{2^n}$ | Yes, sum $2$ | geometric with $r = \frac12$ |
| $\sum_{n=1}^\infty \frac{1}{n}$ | No | challenge question SR02-C1 |
| $\sum_{n=1}^\infty \frac{1}{n^2}$ | Yes | comparison with $\frac{1}{n(n-1)}$ for $n \ge 2$ |
| $\sum_{n=1}^\infty (-1)^n$ | No | the terms do not tend to $0$ |
:::

## Worked examples

::: example Summing a geometric series
Find $\displaystyle\sum_{n=1}^{\infty} \frac{3}{4^n}$.

The sum starts at $n = 1$, so take out the first term:
$$
\sum_{n=1}^{\infty} \frac{3}{4^n} = \frac34 \sum_{n=0}^{\infty} \left(\frac14\right)^{n} = \frac34 \cdot \frac{1}{1 - \frac14} = \frac34 \cdot \frac43 = 1 .
$$

**Check:** the partial sums are $0.75$, $0.9375$, $0.984375, \dots$, which are closing in on $1$.
:::

::: example A telescoping series
Find $\displaystyle\sum_{n=1}^{\infty} \frac{1}{n(n+1)}$.

Partial fractions give $\dfrac{1}{n(n+1)} = \dfrac1n - \dfrac{1}{n+1}$, so almost everything cancels:
$$
S_N = \left(1 - \tfrac12\right) + \left(\tfrac12 - \tfrac13\right) + \dots + \left(\tfrac1N - \tfrac{1}{N+1}\right) = 1 - \frac{1}{N+1}.
$$
As $N \to \infty$, $S_N \to 1$, so the sum is $1$.

**Check:** $S_1 = \tfrac12$ and $S_2 = \tfrac12 + \tfrac16 = \tfrac23$, matching $1 - \tfrac12$ and $1 - \tfrac13$.
:::

## Common mistakes

::: mistake Running the term test backwards
"$a_n \to 0$, so $\sum a_n$ converges" is **false**. The terms $1/n$ tend to $0$, but $\sum 1/n$ diverges. The
term test can only ever show that a series diverges.
:::

::: warning Where does the sum start?
The formula $\dfrac{1}{1-r}$ is for a sum starting at $r^0 = 1$. If your sum starts at $n = 1$ or later, take out
the first term as a factor before you use it.
:::

## Practice

### Warm-up

::: exercise warmup SR02-W1 A first geometric sum
Find $\displaystyle\sum_{n=0}^{\infty} \left(\frac13\right)^n$.
--- hint
Here $r = \tfrac13$ and the sum starts at $n = 0$.
--- answer
$\tfrac32$.
--- solution
Since $|r| = \tfrac13 < 1$, the sum is $\dfrac{1}{1 - \frac13} = \dfrac{1}{\frac23} = \dfrac32$.
:::

### Standard

::: exercise standard SR02-S1 Ruling a series out
Show that $\displaystyle\sum_{n=1}^{\infty} \frac{n}{n+1}$ diverges.
--- hint
What do the terms tend to?
--- answer
The terms tend to $1 \neq 0$, so the series diverges by the term test.
--- solution
$\dfrac{n}{n+1} = \dfrac{1}{1 + \frac1n} \to 1$. Since the terms do not tend to $0$, the term test shows that the
series diverges.
:::

::: exercise standard SR02-S2 Another telescoping sum
Find $\displaystyle\sum_{n=1}^{\infty} \frac{2}{n(n+2)}$.
--- hint
Check that $\dfrac{2}{n(n+2)} = \dfrac1n - \dfrac{1}{n+2}$.
--- answer
$\tfrac32$.
--- solution
Using $\dfrac{2}{n(n+2)} = \dfrac1n - \dfrac{1}{n+2}$, each term cancels with one two places later, and
$$
S_N = 1 + \frac12 - \frac{1}{N+1} - \frac{1}{N+2} \to \frac32 .
$$
**Check:** $S_1 = \tfrac23$, and the formula gives $1 + \tfrac12 - \tfrac12 - \tfrac13 = \tfrac23$.
:::

### Exam level

::: exercise exam SR02-E1 Geometric series
(a) State the term test for series. [1 mark]
(b) For which real $x$ does $\sum_{n=0}^{\infty} x^n$ converge, and what is its sum? [3 marks]
(c) Hence find $\displaystyle\sum_{n=0}^{\infty} \frac{(-1)^n}{2^n}$. [2 marks]
--- hint
For (c), write the term as a single power.
--- answer
(a) If $\sum a_n$ converges then $a_n \to 0$.
(b) Exactly when $|x| < 1$, with sum $\frac{1}{1-x}$.
(c) $\frac23$.
--- solution
**(a)** If $\sum a_n$ converges, then $a_n \to 0$.

**(b)** If $|x| \ge 1$ then $|x^n| \ge 1$ for every $n$, so $x^n \not\to 0$ and the series diverges by the term test.
If $|x| < 1$, the partial sums are
$$
S_N = \sum_{n=0}^{N} x^n = \frac{1 - x^{N+1}}{1 - x} \to \frac{1}{1 - x},
$$
because $x^{N+1} \to 0$. So the series converges exactly when $|x| < 1$, with sum $\frac{1}{1-x}$.

**(c)** $\dfrac{(-1)^n}{2^n} = \left(-\tfrac12\right)^n$ and $\left|-\tfrac12\right| < 1$, so the sum is
$\dfrac{1}{1 + \frac12} = \dfrac23$.
:::

### Challenge

::: exercise challenge SR02-C1 The harmonic series
Prove that $\displaystyle\sum_{n=1}^{\infty} \frac1n$ diverges.
--- hint
Group the terms in blocks: $\tfrac12$, then $\tfrac13 + \tfrac14$, then $\tfrac15 + \dots + \tfrac18$, and so on.
--- answer
Each block adds at least $\tfrac12$, so $S_{2^k} \ge 1 + \tfrac k2$, which is unbounded.
--- solution
For $j \ge 1$, the block of terms from $n = 2^{j-1} + 1$ to $n = 2^j$ has $2^{j-1}$ terms, each at least
$\dfrac{1}{2^j}$, so the block adds at least $2^{j-1} \cdot \dfrac{1}{2^j} = \dfrac12$. Adding the first term and
$k$ blocks,
$$
S_{2^k} \ge 1 + \frac{k}{2}.
$$
So the partial sums are not bounded. A convergent sequence is bounded, so $(S_N)$ diverges, and so does the series.
:::

## Quick self-test

::: exercise selftest SR02-T1
True or false? Explain: if $a_n \to 0$ then $\sum a_n$ converges.
--- answer
False.
--- solution
False: $1/n \to 0$ but $\sum 1/n$ diverges (SR02-C1).
:::

::: exercise selftest SR02-T2
Write the recurring decimal $0.777\ldots$ as a fraction.
--- answer
$\tfrac79$.
--- solution
$0.777\ldots = \sum_{n=1}^{\infty} \dfrac{7}{10^n} = \dfrac{7}{10} \cdot \dfrac{1}{1 - \frac{1}{10}} = \dfrac{7}{10} \cdot \dfrac{10}{9} = \dfrac79$.
:::

## Where this leads

- The whole page rests on limits of sequences from `a01-sequences`.
- The [summary](../summary/) collects both topics on one page, with flashcards.
