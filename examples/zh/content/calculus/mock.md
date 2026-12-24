---
title: 综合练习
short: 综合练习
slug: mock
kind: extra
summary: 两份短卷，难度和考试相当，带计时器和自评成绩单。
verified: true
---

## 做题之前

每份卷子都按闭卷来做。先选好时长，打开考试模式，提示和解答就会隐藏。做完后关闭考试模式，对照解答，
把每道题的得分填进题目旁边的小框，成绩单会自动合计。

## A 卷

::: exercise exam CM-A1 按定义求导
设 $f(x) = x^2 + x$。
（1）写出 $f$ 在点 $a$ 处的导数的定义。[2 分]
（2）按定义求 $f'(a)$。[4 分]
--- hint
第（2）问先化简分子，约掉 $h$ 再取极限。
--- answer
（1）$f'(a) = \lim\limits_{h \to 0} \dfrac{f(a+h) - f(a)}{h}$。
（2）$f'(a) = 2a + 1$。
--- solution
（1）$f'(a) = \lim\limits_{h \to 0} \dfrac{f(a+h) - f(a)}{h}$，前提是这个极限存在。

（2）当 $h \neq 0$ 时，
$$
\frac{(a+h)^2 + (a+h) - a^2 - a}{h} = \frac{2ah + h^2 + h}{h} = 2a + 1 + h .
$$
令 $h \to 0$，得 $f'(a) = 2a + 1$。
:::

## B 卷

::: exercise exam CM-B1 切线与面积
设曲线 $y = \dfrac1x$ 在点 $(1, 1)$ 处的切线为 $l$。（本题满分 8 分）
（1）求 $l$ 的方程。
（2）求 $l$ 与两条坐标轴围成的三角形的面积。
--- hint
导数可以直接用 `c01-derivative` 里倒数函数那道题的结果。
--- answer
（1）$y = -x + 2$。
（2）$2$。
--- solution
（1）由 $y' = -\dfrac{1}{x^2}$，$l$ 的斜率是 $-1$，所以 $l$ 的方程是 $y - 1 = -(x - 1)$，即 $y = -x + 2$。

（2）$l$ 与坐标轴交于 $(2, 0)$ 和 $(0, 2)$，所以三角形的面积是 $\dfrac12 \times 2 \times 2 = 2$。
:::
