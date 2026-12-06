---
title: Mixed questions from both topics
short: Mixed questions
slug: mock
kind: extra
summary: Two short sets of exam-level questions from both topics, with a timer and a self-marking scorecard.
verified: true
---

## Before you start

Each set is a short closed-book paper. Pick a time on the timer, tick Exam mode so that hints and solutions
disappear, and answer every question. Afterwards untick Exam mode, compare your work with the solutions and type your
mark into the box beside each question; the scorecard below the set totals them.

## Set A

::: exercise exam MX-A1 A limit and a sum
(a) Prove from the definition that $\dfrac{3n - 1}{n} \to 3$. [3 marks]
(b) Find $\displaystyle\sum_{n=1}^{\infty} \frac{1}{2^n}$. [2 marks]
--- hint
(a) Simplify $|a_n - 3|$. (b) Take out the first term $\tfrac12$.
--- answer
(a) $|a_n - 3| = 1/n$; take $N > 1/\varepsilon$. (b) $1$.
--- solution
**(a)** $\left|\dfrac{3n-1}{n} - 3\right| = \dfrac1n$. Let $\varepsilon > 0$ and choose a natural number $N > 1/\varepsilon$.
For $n \ge N$, $|a_n - 3| = \frac1n \le \frac1N < \varepsilon$.

**(b)** $\displaystyle\sum_{n=1}^{\infty} \frac{1}{2^n} = \frac12 \cdot \frac{1}{1 - \frac12} = 1$.
:::

::: exercise exam MX-A2 Which converge?
For each series, say whether it converges, with a reason. [4 marks]
(a) $\sum_{n=1}^{\infty} \dfrac{n^2}{n^2 + 1}$
(b) $\sum_{n=1}^{\infty} \dfrac{1}{n^2 + n}$
--- answer
(a) Diverges. (b) Converges, with sum $1$.
--- solution
**(a)** The terms tend to $1 \neq 0$, so the series diverges by the term test.

**(b)** $\dfrac{1}{n^2 + n} = \dfrac{1}{n(n+1)}$, which is the telescoping series from the series page: it
converges with sum $1$.
:::

## Set B

::: exercise exam MX-B1 Sandwich
Find $\displaystyle\lim_{n\to\infty} \frac{\cos(n^2)}{\sqrt n}$, with a full reason. [3 marks]
--- answer
$0$.
--- solution
Since $-1 \le \cos(n^2) \le 1$, we have $-\dfrac{1}{\sqrt n} \le \dfrac{\cos(n^2)}{\sqrt n} \le \dfrac{1}{\sqrt n}$.
Given $\varepsilon > 0$, $\frac{1}{\sqrt n} < \varepsilon$ whenever $n > 1/\varepsilon^2$, so $\frac{1}{\sqrt n} \to 0$,
and so does $-\frac{1}{\sqrt n}$. By the sandwich rule the limit is $0$.
:::

::: exercise exam MX-B2 A recurring decimal
Write $0.121212\ldots$ as a fraction in lowest terms. [3 marks]
--- answer
$\tfrac{4}{33}$.
--- solution
$0.121212\ldots = \sum_{n=1}^{\infty} \dfrac{12}{100^n} = \dfrac{12}{100} \cdot \dfrac{1}{1 - \frac{1}{100}} = \dfrac{12}{99} = \dfrac{4}{33}$.
:::

## Topics behind each question

The questions draw on these pages: A1 on `a01-sequences` and `a02-series`; A2 and B2 on `a02-series`; B1 on
`a01-sequences`.
