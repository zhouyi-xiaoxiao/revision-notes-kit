---
title: Vectors, length and the dot product
short: Vectors and the dot product
slug: v01-vectors
week: 1
status: self-study+supplement
lecture: "Lecture notes: Chapter 1"
prereqs: []
summary: Adding and scaling vectors, measuring their length, and using the dot product to find the angle between two of them.
verified: true
---

## Overview

A vector in $\R^n$ is a list of $n$ real numbers, written as a column. In $\R^2$ and $\R^3$ you can draw it as an
arrow; in higher dimensions the same rules still work even though you cannot draw them. The dot product turns two
vectors into a number, and that number tells you the angle between them.

After working through this page you should be able to:

- **I can** combine vectors by adding and scaling them.
- **I can** find the length of a vector, and scale it to length $1$.
- **I can** compute a dot product and use it to find an angle.
- **I can** decide whether two vectors are perpendicular.

## Key ideas

::: definition Vectors, addition and length
A vector in $\R^n$ is a column $\mathbf{v} = \begin{pmatrix} v_1 \\ \vdots \\ v_n \end{pmatrix}$ of real numbers.
Vectors are added, and multiplied by a scalar $\lambda \in \R$, one component at a time. The **length** of
$\mathbf{v}$ is
$$
\|\mathbf{v}\| = \sqrt{v_1^2 + v_2^2 + \dots + v_n^2}.
$$
A **unit vector** is a vector of length $1$.
:::

::: definition Dot product
For $\mathbf{u}, \mathbf{v} \in \R^n$, the **dot product** is the number
$$
\mathbf{u} \cdot \mathbf{v} = u_1 v_1 + u_2 v_2 + \dots + u_n v_n .
$$
Note that $\mathbf{v} \cdot \mathbf{v} = \|\mathbf{v}\|^2$.
:::

::: theorem Angle between two vectors
If $\mathbf{u}$ and $\mathbf{v}$ are non-zero and $\theta \in [0, \pi]$ is the angle between them, then
$$
\mathbf{u} \cdot \mathbf{v} = \|\mathbf{u}\|\,\|\mathbf{v}\| \cos\theta .
$$
In particular, $\mathbf{u}$ and $\mathbf{v}$ are perpendicular exactly when $\mathbf{u} \cdot \mathbf{v} = 0$.

![Two arrows u and v from the same point, with the angle $\theta$ between them](angle.svg)
:::

::: intuition
For non-zero vectors, the sign of the dot product tells you the size of the angle roughly at a glance: positive means
$\theta < \pi/2$, zero means a right angle, negative means $\theta > \pi/2$. You only need the lengths when you
want the exact angle.
:::

::: note
The three operations take different inputs and give different outputs. Keep track of which you have.

| Operation | Takes | Gives |
|---|---|---|
| $\mathbf{u} + \mathbf{v}$ | two vectors in $\R^n$ | a vector in $\R^n$ |
| $\lambda \mathbf{v}$ | a scalar and a vector | a vector |
| $\|\mathbf{v}\|$ | one vector | a number $\ge 0$ |
| $\mathbf{u} \cdot \mathbf{v}$ | two vectors in $\R^n$ | a number |
:::

::: aside Beyond three dimensions
In $\R^4$ or $\R^{100}$ you cannot picture an angle, so the theorem above is turned round and used as the
definition: the angle between non-zero vectors is the $\theta \in [0, \pi]$ with
$\cos\theta = \dfrac{\mathbf{u}\cdot\mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}$. The Cauchy–Schwarz
inequality $|\mathbf{u}\cdot\mathbf{v}| \le \|\mathbf{u}\|\,\|\mathbf{v}\|$ makes sure that this fraction lies
between $-1$ and $1$, so such a $\theta$ always exists.
:::

## Worked examples

::: example A unit vector
Scale $\mathbf{v} = \begin{pmatrix} 5 \\ 12 \end{pmatrix}$ to length $1$ without changing its direction.

Its length is $\|\mathbf{v}\| = \sqrt{5^2 + 12^2} = \sqrt{169} = 13$, so dividing by $13$ gives
$$
\frac{1}{13}\mathbf{v} = \begin{pmatrix} 5/13 \\ 12/13 \end{pmatrix}.
$$
**Check:** $\left(\tfrac{5}{13}\right)^2 + \left(\tfrac{12}{13}\right)^2 = \tfrac{25}{169} + \tfrac{144}{169} = 1$.
:::

::: example The angle between two vectors in $\R^3$
Find the angle between $\mathbf{u} = \begin{pmatrix} 1 \\ 1 \\ 0 \end{pmatrix}$ and
$\mathbf{v} = \begin{pmatrix} 1 \\ 0 \\ 1 \end{pmatrix}$. Try it yourself before opening the solution.
--- solution
$\mathbf{u} \cdot \mathbf{v} = 1 + 0 + 0 = 1$ and $\|\mathbf{u}\| = \|\mathbf{v}\| = \sqrt2$, so
$$
\cos\theta = \frac{1}{\sqrt2 \cdot \sqrt2} = \frac12, \qquad \theta = \frac{\pi}{3}.
$$
**Check:** the dot product is positive, so the angle should be acute, and $\pi/3$ is.
:::

## Common mistakes

::: mistake Treating the dot product as a vector
$\mathbf{u} \cdot \mathbf{v}$ is a number. Writing $\begin{pmatrix} 1 \\ 0 \\ 0 \end{pmatrix}$ for the dot product
of $\mathbf{u}$ and $\mathbf{v}$ in the example above mixes up componentwise multiplication with the dot product:
you multiply component by component **and then add**.
:::

::: warning Zero vectors have no angle
The angle formula divides by $\|\mathbf{u}\|\,\|\mathbf{v}\|$, so it needs both vectors to be non-zero. Check that
before you use it.
:::

## Practice

### Warm-up

::: exercise warmup VE01-W1 Adding and scaling
Let $\mathbf{u} = \begin{pmatrix} 2 \\ -1 \end{pmatrix}$ and $\mathbf{v} = \begin{pmatrix} 1 \\ 3 \end{pmatrix}$.
Find $\mathbf{u} + \mathbf{v}$ and $2\mathbf{u} - \mathbf{v}$.
--- answer
$\begin{pmatrix} 3 \\ 2 \end{pmatrix}$ and $\begin{pmatrix} 3 \\ -5 \end{pmatrix}$.
--- solution
$\mathbf{u} + \mathbf{v} = \begin{pmatrix} 2 + 1 \\ -1 + 3 \end{pmatrix} = \begin{pmatrix} 3 \\ 2 \end{pmatrix}$ and
$2\mathbf{u} - \mathbf{v} = \begin{pmatrix} 4 - 1 \\ -2 - 3 \end{pmatrix} = \begin{pmatrix} 3 \\ -5 \end{pmatrix}$.
:::

### Standard

::: exercise standard VE01-S1 Perpendicular or not?
For which real $k$ are $\begin{pmatrix} 2 \\ k \\ 1 \end{pmatrix}$ and $\begin{pmatrix} k \\ 3 \\ -10 \end{pmatrix}$ perpendicular?
--- hint
Perpendicular means the dot product is zero.
--- answer
$k = 2$.
--- solution
The dot product is $2k + 3k - 10 = 5k - 10$, which is $0$ exactly when $k = 2$.

**Check:** with $k = 2$, $2 \cdot 2 + 2 \cdot 3 + 1 \cdot (-10) = 4 + 6 - 10 = 0$.
:::

### Exam level

::: exercise exam VE01-E1 Length and angle
Let $\mathbf{a} = \begin{pmatrix} 1 \\ 2 \\ 2 \end{pmatrix}$ and $\mathbf{b} = \begin{pmatrix} 2 \\ 0 \\ -1 \end{pmatrix}$.
(a) Find $\|\mathbf{a}\|$ and a unit vector pointing the same way as $\mathbf{a}$. [2 marks]
(b) Work out $\cos\theta$, where $\theta$ is the angle between $\mathbf{a}$ and $\mathbf{b}$. Is $\theta$ acute, a right angle, or obtuse? [3 marks]
--- hint
For (b), you only need the sign of the dot product to classify the angle.
--- answer
(a) $\|\mathbf{a}\| = 3$, unit vector $\dfrac13 \begin{pmatrix} 1 \\ 2 \\ 2 \end{pmatrix}$.
(b) $\cos\theta = 0$; a right angle.
--- solution
**(a)** $\|\mathbf{a}\| = \sqrt{1 + 4 + 4} = 3$, so a unit vector is $\dfrac13 \begin{pmatrix} 1 \\ 2 \\ 2 \end{pmatrix}$.

**(b)** $\mathbf{a} \cdot \mathbf{b} = 2 + 0 - 2 = 0$. Both vectors are non-zero, so $\cos\theta = 0$ and
$\theta = \pi/2$: the vectors are perpendicular.
:::

### Challenge

::: exercise challenge VE01-C1 Pythagoras for vectors
Show that $\|\mathbf{u} + \mathbf{v}\|^2 = \|\mathbf{u}\|^2 + 2\,\mathbf{u}\cdot\mathbf{v} + \|\mathbf{v}\|^2$ for all
$\mathbf{u}, \mathbf{v} \in \R^n$, and deduce that $\|\mathbf{u} + \mathbf{v}\|^2 = \|\mathbf{u}\|^2 + \|\mathbf{v}\|^2$
when $\mathbf{u}$ and $\mathbf{v}$ are perpendicular.
--- hints
Write $\|\mathbf{w}\|^2 = \mathbf{w}\cdot\mathbf{w}$ and expand, using $\mathbf{u}\cdot\mathbf{v} = \mathbf{v}\cdot\mathbf{u}$.
--- answer
Expand $(\mathbf{u}+\mathbf{v})\cdot(\mathbf{u}+\mathbf{v})$; when $\mathbf{u}\cdot\mathbf{v} = 0$ the middle term vanishes.
--- solution
Componentwise, $(u_i + v_i)^2 = u_i^2 + 2u_iv_i + v_i^2$. Adding over $i = 1, \dots, n$,
$$
\|\mathbf{u} + \mathbf{v}\|^2 = \sum_{i=1}^{n} u_i^2 + 2\sum_{i=1}^{n} u_i v_i + \sum_{i=1}^{n} v_i^2 = \|\mathbf{u}\|^2 + 2\,\mathbf{u}\cdot\mathbf{v} + \|\mathbf{v}\|^2 .
$$
If $\mathbf{u}$ and $\mathbf{v}$ are perpendicular then $\mathbf{u} \cdot \mathbf{v} = 0$ and the middle term
disappears.
:::

## Quick self-test

::: exercise selftest VE01-T1
What is $\|\mathbf{v}\|$ for $\mathbf{v} = \begin{pmatrix} 1 \\ -2 \\ 2 \end{pmatrix}$?
--- answer
$3$.
--- solution
$\sqrt{1^2 + (-2)^2 + 2^2} = \sqrt{9} = 3$.
:::

::: exercise selftest VE01-T2
True or false: if $\mathbf{u} \cdot \mathbf{v} < 0$, the angle between $\mathbf{u}$ and $\mathbf{v}$ is greater than $\pi/2$.
--- answer
True.
--- solution
True. Both vectors must be non-zero (otherwise the dot product would be $0$), and
$\cos\theta = \dfrac{\mathbf{u}\cdot\mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|} < 0$ means $\theta \in (\pi/2, \pi]$.
:::

## Where this leads

- Limits of sequences of vectors are taken one component at a time, using the ideas of `a01-sequences`.
