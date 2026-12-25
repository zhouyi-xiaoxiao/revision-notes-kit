---
title: 导数的定义
short: 导数
slug: c01-derivative
week: 1
status: tutorial
lecture: "讲义：第 1 章"
prereqs: []
summary: 用极限定义导数，按定义求几个简单函数的导数，并弄清可导与连续的关系。
verified: true
---

## 概述

汽车两小时开了 150 千米，平均速度是每小时 75 千米；可是仪表盘上的速度每一刻都在变。要说清“这一刻的速度”，
就得把时间间隔越取越短，看平均速度趋于哪个数。这个数就是导数。

学完这一页，你应该能够：

- 写出函数在一点处可导的定义。
- 按定义求简单函数的导数。
- 求曲线在一点处的切线方程。
- 举例说明连续的函数不一定可导。

## 核心概念

::: definition 导数
设函数 $f$ 在点 $a$ 的附近有定义。如果极限
$$
f'(a) = \lim_{h \to 0} \frac{f(a+h) - f(a)}{h}
$$
存在，就说 $f$ 在点 $a$ 处**可导**，并把这个极限叫做 $f$ 在点 $a$ 处的**导数**。
:::

::: intuition
分式 $\dfrac{f(a+h) - f(a)}{h}$ 是过 $(a, f(a))$ 和 $(a+h, f(a+h))$ 两点的割线的斜率。$h$ 越来越接近 $0$，
割线就越来越接近切线，所以导数就是切线的斜率。
:::

::: theorem 可导必连续
如果 $f$ 在点 $a$ 处可导，那么 $f$ 在点 $a$ 处连续。
:::

::: note
**证明思路：**当 $h \neq 0$ 时，$f(a+h) - f(a) = \dfrac{f(a+h) - f(a)}{h} \cdot h$。令 $h \to 0$，
右边趋于 $f'(a) \cdot 0 = 0$，所以 $f(a+h) \to f(a)$。
:::

## 例题

::: example 求 $x^2$ 的导数
设 $f(x) = x^2$，按定义求 $f'(a)$。

先化简，再取极限。当 $h \neq 0$ 时，
$$
\frac{(a+h)^2 - a^2}{h} = \frac{2ah + h^2}{h} = 2a + h .
$$
令 $h \to 0$，得 $f'(a) = 2a$。

**检验：**取 $a = 3$，$h = 0.01$，割线的斜率是 $6.01$，确实接近 $2a = 6$。
:::

::: example 求切线方程
求曲线 $y = x^2$ 在点 $(1, 1)$ 处的切线方程。

由上一题，切线的斜率是 $f'(1) = 2$，所以切线方程是 $y - 1 = 2(x - 1)$，即 $y = 2x - 1$。

**检验：**联立 $y = x^2$ 和 $y = 2x - 1$，得 $(x-1)^2 = 0$，只有一个交点 $x = 1$。
:::

## 常见错误

::: mistake 还没化简就代入 $h = 0$
直接把 $h = 0$ 代进去，得到的是 $\dfrac{0}{0}$，没有意义。要先把分子里的 $h$ 约掉，再取极限。
:::

::: warning 连续不等于可导
定理不能反过来用。$f(x) = |x|$ 在 $0$ 处连续，但在 $0$ 处不可导，见第 `CD01-E1` 题。
:::

## 习题

### 热身

::: exercise warmup CD01-W1 平均变化率
设 $f(x) = x^2$。求 $f$ 从 $x = 1$ 到 $x = 3$ 的平均变化率。
--- hint
用函数值的差除以自变量的差。
--- answer
$4$。
--- solution
$\dfrac{f(3) - f(1)}{3 - 1} = \dfrac{9 - 1}{2} = 4$。
:::

### 常规

::: exercise standard CD01-S1 按定义求导
设 $f(x) = 3x + 5$，按定义求 $f'(a)$。
--- hint
先算 $f(a+h) - f(a)$，看常数项去了哪里。
--- answer
$f'(a) = 3$。
--- solution
当 $h \neq 0$ 时，$\dfrac{f(a+h) - f(a)}{h} = \dfrac{3h}{h} = 3$。令 $h \to 0$，极限仍是 $3$，所以 $f'(a) = 3$。
:::

::: exercise standard CD01-S2 倒数函数
设 $f(x) = \dfrac1x$，$a \neq 0$，按定义求 $f'(a)$。
--- hint
先把 $\dfrac{1}{a+h} - \dfrac1a$ 通分。
--- answer
$f'(a) = -\dfrac{1}{a^2}$。
--- solution
当 $h \neq 0$ 且 $a + h \neq 0$ 时，
$$
\frac1h \left( \frac{1}{a+h} - \frac1a \right) = \frac1h \cdot \frac{-h}{a(a+h)} = -\frac{1}{a(a+h)} .
$$
令 $h \to 0$，得 $f'(a) = -\dfrac{1}{a^2}$。
:::

### 考试难度

::: exercise exam CD01-E1 绝对值函数
设 $f(x) = |x|$。
（1）证明 $f$ 在 $0$ 处连续。[2 分]
（2）证明 $f$ 在 $0$ 处不可导。[4 分]
--- hint
第（2）问分别让 $h$ 从右边和左边趋于 $0$。
--- answer
（1）$|f(h) - f(0)| = |h| \to 0$。
（2）右边的极限是 $1$，左边的极限是 $-1$，两者不相等。
--- solution
（1）当 $h \to 0$ 时，$|f(h) - f(0)| = |h| \to 0$，所以 $f(h) \to f(0)$，即 $f$ 在 $0$ 处连续。

（2）当 $h > 0$ 时，$\dfrac{f(h) - f(0)}{h} = \dfrac{h}{h} = 1$；当 $h < 0$ 时，$\dfrac{f(h) - f(0)}{h} = \dfrac{-h}{h} = -1$。
左、右极限不相等，所以 $h \to 0$ 时极限不存在，$f$ 在 $0$ 处不可导。
:::

### 挑战

::: exercise challenge CD01-C1 一个会振荡的函数
设 $f(0) = 0$，当 $x \neq 0$ 时 $f(x) = x^2 \sin\dfrac1x$。证明 $f$ 在 $0$ 处可导，并求 $f'(0)$。
--- hint
把 $\dfrac{f(h) - f(0)}{h}$ 化简，再用 $|\sin t| \le 1$。
--- answer
$f'(0) = 0$。
--- solution
当 $h \neq 0$ 时，$\dfrac{f(h) - f(0)}{h} = h \sin\dfrac1h$。因为 $\left|\sin\dfrac1h\right| \le 1$，所以
$$
-|h| \le h \sin\frac1h \le |h| .
$$
令 $h \to 0$，由夹逼定理，中间的式子趋于 $0$，所以 $f$ 在 $0$ 处可导，且 $f'(0) = 0$。
:::

## 快速自测

先合上笔记，凭记忆回答。

::: exercise selftest CD01-T1
判断对错并说明理由：如果 $f$ 在点 $a$ 处连续，那么 $f$ 在点 $a$ 处可导。
--- answer
错。
--- solution
错。$f(x) = |x|$ 在 $0$ 处连续但不可导，见 CD01-E1。
:::

::: exercise selftest CD01-T2
曲线 $y = x^2$ 在哪一点处的切线是水平的？
--- answer
在点 $(0, 0)$ 处。
--- solution
切线水平就是斜率为 $0$。由 $2a = 0$ 得 $a = 0$，所以是点 $(0, 0)$。
:::
