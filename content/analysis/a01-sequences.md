---
title: Sequences and their limits
short: Sequences
slug: a01-sequences
week: 1
status: tutorial
lecture: "Lecture notes: Chapter 1"
prereqs: []
summary: What it means for a sequence to converge, how to prove a limit from the definition, and the rules that save you from doing that every time.
verified: true
---

## Overview

A sequence is an infinite list of real numbers $a_1, a_2, a_3, \dots$, usually given by a formula for the $n$-th term.
Many questions in analysis come down to one thing: do the terms settle down near a single number as $n$ grows, and
can you prove it? Below you will find the precise meaning of "settle down" and the tools for proving it.

After working through this page you should be able to:

- **I can** state the definition of $a_n \to L$ using $\varepsilon$ and $N$.
- **I can** prove a simple limit straight from the definition.
- **I can** find limits of quotients of polynomials with the algebra of limits.
- **I can** use the sandwich rule when a sequence is trapped between two others.

## Key ideas

::: definition Convergence of a sequence
A sequence $(a_n)$ of real numbers **converges** to $L \in \R$ if for every $\varepsilon > 0$ there is an
$N \in \N$ such that
$$
|a_n - L| < \varepsilon \qquad \text{for all } n \ge N.
$$
We then write $a_n \to L$, or $\lim_{n\to\infty} a_n = L$. A sequence that does not converge **diverges**.
:::

::: intuition
Think of $\varepsilon$ as a tolerance chosen by a sceptic. Whatever tolerance they pick, you have to name a point $N$
in the sequence after which every single term is within that tolerance of $L$. A smaller tolerance usually forces a
later $N$, and that is allowed: $N$ may depend on $\varepsilon$.
:::

::: theorem Algebra of limits
Suppose $a_n \to a$ and $b_n \to b$, and let $c \in \R$. Then

- $a_n + b_n \to a + b$, $\;c\,a_n \to c\,a$ and $a_n b_n \to ab$;
- if $b \neq 0$ and $b_n \neq 0$ for every $n$, then $a_n / b_n \to a / b$.
:::

::: theorem Sandwich rule
If $a_n \le b_n \le c_n$ for every $n$, and $a_n \to L$ and $c_n \to L$, then $b_n \to L$.
:::

::: note
A sequence can have at most one limit (challenge question SQ01-C1 asks you to prove this), so "the limit" makes
sense. Every convergent sequence is bounded, but a bounded sequence need not converge: $(-1)^n$ is bounded and
diverges.
:::

::: aside Why the definition looks like this
Without $\varepsilon$ and $N$ you are left with phrases such as "gets closer and closer". But $1 + \tfrac1n$ gets
closer and closer to $0$ as well as to $1$, and only $1$ is its limit. The definition turns "close" into an
inequality between real numbers that you can check line by line.
:::

## Worked examples

::: example Proving $1/n \to 0$ from the definition
Let $\varepsilon > 0$. Choose a natural number $N > 1/\varepsilon$; one exists because the natural numbers are not
bounded above. Then for every $n \ge N$,
$$
\left|\frac{1}{n} - 0\right| = \frac{1}{n} \le \frac{1}{N} < \varepsilon .
$$
So $1/n \to 0$.

**Check:** with $\varepsilon = 0.01$ the recipe gives any $N > 100$, say $N = 101$, and indeed $1/101 < 0.01$.
:::

::: example A limit by the algebra of limits
Find $\displaystyle\lim_{n\to\infty} \frac{3n^2 + n}{n^2 + 5}$.

Divide the top and bottom by the highest power of $n$, which is $n^2$:
$$
\frac{3n^2 + n}{n^2 + 5} = \frac{3 + \frac1n}{1 + \frac{5}{n^2}} .
$$
Since $1/n \to 0$, also $1/n^2 = \frac1n \cdot \frac1n \to 0$. So the top tends to $3$ and the bottom to
$1 \neq 0$, and the quotient tends to $3/1 = 3$.

**Check:** at $n = 100$ the fraction is $30100/10005 \approx 3.008$.
:::

## Common mistakes

::: mistake Letting $N$ depend on $n$
Writing "choose $N = n$" proves nothing. $N$ is chosen once $\varepsilon$ is known, and must then work for **every**
$n \ge N$. It may depend on $\varepsilon$, never on $n$.
:::

::: warning Dividing by something that tends to zero
The quotient rule needs the limit of the bottom line to be non-zero. With $a_n = 1/n$ and $b_n = 1/n^2$ both
sequences tend to $0$, yet $a_n / b_n = n$ diverges.
:::

## Practice

### Warm-up

::: exercise warmup SQ01-W1 First terms
Write down the first four terms of $a_n = \dfrac{n}{n+1}$ and guess its limit.
--- hint
Put $n = 1, 2, 3, 4$ into the formula.
--- answer
$\tfrac12, \tfrac23, \tfrac34, \tfrac45$; the limit is $1$.
--- solution
The terms are $a_1 = \tfrac12$, $a_2 = \tfrac23$, $a_3 = \tfrac34$, $a_4 = \tfrac45$. The gap to $1$ is
$1 - a_n = \dfrac{1}{n+1}$, which shrinks towards $0$, so the limit should be $1$.
:::

::: exercise warmup SQ01-W2 An alternating sequence
Does $a_n = (-1)^n$ converge?
--- hint
Suppose it converges to some $L$ and try $\varepsilon = 1$.
--- answer
No, it diverges.
--- solution
Suppose $a_n \to L$. Take $\varepsilon = 1$: there is an $N$ with $|a_n - L| < 1$ for all $n \ge N$. Among those
$n$ are an even one and an odd one, so $|1 - L| < 1$ and $|-1 - L| < 1$. By the triangle inequality
$$
2 = |1 - (-1)| \le |1 - L| + |L - (-1)| < 1 + 1 = 2,
$$
which is impossible. So the sequence diverges.
:::

### Standard

::: exercise standard SQ01-S1 A limit from the definition
Prove from the definition that $\dfrac{2n + 1}{n} \to 2$.
--- hint
Simplify $\left|\dfrac{2n+1}{n} - 2\right|$ first.
--- answer
$|a_n - 2| = 1/n$; given $\varepsilon > 0$ take any natural number $N > 1/\varepsilon$.
--- solution
For every $n$,
$$
\left|\frac{2n+1}{n} - 2\right| = \left|\frac{1}{n}\right| = \frac1n .
$$
Let $\varepsilon > 0$ and choose a natural number $N > 1/\varepsilon$. For $n \ge N$ we get
$|a_n - 2| = \frac1n \le \frac1N < \varepsilon$, as required.
:::

::: exercise standard SQ01-S2 Trapped between two sequences
Find $\displaystyle\lim_{n\to\infty} \frac{\sin n}{n}$, with a reason.
--- hint
What do you know about the size of $\sin n$?
--- answer
$0$, by the sandwich rule.
--- solution
Since $-1 \le \sin n \le 1$, dividing by $n > 0$ gives
$$
-\frac1n \le \frac{\sin n}{n} \le \frac1n .
$$
Both outer sequences tend to $0$, so by the sandwich rule $\dfrac{\sin n}{n} \to 0$.
:::

### Exam level

::: exercise exam SQ01-E1 Definition and proof
(a) State what it means for a sequence $(a_n)$ of real numbers to converge to $L$. [2 marks]
(b) Prove from the definition that $\dfrac{n}{n^2 + 1} \to 0$. [4 marks]
--- hint
For (b), find a simple upper bound for $\dfrac{n}{n^2+1}$ that you already know tends to $0$.
--- answer
(a) For every $\varepsilon > 0$ there is $N$ with $|a_n - L| < \varepsilon$ for all $n \ge N$.
(b) $0 < \frac{n}{n^2+1} < \frac1n$; take $N > 1/\varepsilon$.
--- solution
**(a)** $(a_n)$ converges to $L$ if for every $\varepsilon > 0$ there is an $N \in \N$ such that
$|a_n - L| < \varepsilon$ for all $n \ge N$.

**(b)** For every $n \ge 1$ we have $n^2 + 1 > n^2 > 0$, so
$$
0 < \frac{n}{n^2+1} < \frac{n}{n^2} = \frac1n .
$$
Let $\varepsilon > 0$ and choose a natural number $N > 1/\varepsilon$. For $n \ge N$,
$$
\left|\frac{n}{n^2+1} - 0\right| < \frac1n \le \frac1N < \varepsilon .
$$
Hence $\dfrac{n}{n^2+1} \to 0$.
:::

### Challenge

::: exercise challenge SQ01-C1 Limits are unique
Prove that a sequence cannot converge to two different limits.
--- hint
Suppose $a_n \to L$ and $a_n \to M$ with $L \neq M$, and use $\varepsilon = \tfrac12 |L - M|$ in both definitions.
--- answer
Assume two limits and take $\varepsilon = \tfrac12|L-M|$; the triangle inequality gives $|L - M| < |L - M|$.
--- solution
Suppose $a_n \to L$ and $a_n \to M$ with $L \neq M$, and let $\varepsilon = \tfrac12 |L - M| > 0$. There are
$N_1$ and $N_2$ with $|a_n - L| < \varepsilon$ for $n \ge N_1$ and $|a_n - M| < \varepsilon$ for $n \ge N_2$.
Take $n = \max(N_1, N_2)$. Then
$$
|L - M| \le |L - a_n| + |a_n - M| < 2\varepsilon = |L - M|,
$$
a contradiction. So $L = M$.
:::

## Quick self-test

Close the notes and try these from memory first.

::: exercise selftest SQ01-T1
True or false? Explain: every bounded sequence converges.
--- answer
False.
--- solution
False. The sequence $(-1)^n$ is bounded (every term lies in $[-1, 1]$) but diverges, as shown in SQ01-W2.
:::

::: exercise selftest SQ01-T2
What is $\displaystyle\lim_{n\to\infty}\left(5 - \frac{2}{n}\right)$?
--- answer
$5$.
--- solution
$2/n = 2 \cdot \frac1n \to 0$, so by the algebra of limits $5 - \frac2n \to 5 - 0 = 5$.
:::

## Where this leads

- An infinite sum is defined as the limit of a sequence of partial sums, so the next topic, `a02-series`, uses
  everything on this page.
- A sequence of vectors converges when each component does; see
  [Vectors in the plane and in space](../../vectors/v01-vectors/) for the vectors themselves.
