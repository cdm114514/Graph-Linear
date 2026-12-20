# Linear Expected Time for Graph Isomorphism under Independent Edge Sampling

**Xuda Ye** · Department of Mathematics, Purdue University

[Project page](https://xuda-ye-math.github.io/Graph-Linear/) · [中文主页](https://xuda-ye-math.github.io/Graph-Linear/index-zh.html) · [Interactive demo](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en) · [算法演示](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh)

[Paper (44 pages)](Paper/main.pdf) · [LaTeX source](Paper/main.tex) · [Proof outline](Pseudo-Proofs/README.md) · [Julia code](Codes/README.md) · [Experiments](Codes/results/REPORT.md) · [BibTeX](citation.bib)

[English](#english) · [中文](#中文)

## English

How quickly can we compare a random graph $G$ with **any graph $H$**, even one chosen after seeing $G$? The same **deterministic word RAM algorithm** works for both sampling models below. Given only two simple undirected graphs, it always returns a canonical copy of $G$ and its labeling. It also returns an isomorphism from $G$ to $H$ or reports that none exists.

### Two theorems, one algorithm

Each unordered pair of distinct vertices is sampled independently. Write $\mu=\mathbb E\bigl[|E(G)|\bigr]$ for the expected number of edges. The algorithm needs neither the probabilities nor the graph $F$.

| Distribution of $G$ | Sampling rule | Range | Expected time (word RAM) |
| --- | --- | --- | --- |
| [Theorem 1](Paper/main.pdf#page=2) · $\mathcal G(n,p)$ | Probability $p$ for every pair | All $p\in[0,1]$ | $O(n+pn^2)$ |
| [Theorem 2](Paper/main.pdf#page=2) · $\mathcal G_F(p)$ | Probability $p$ on edges of any fixed graph $F$ and $1-p$ on nonedges | $D/n\le p\le 1-D/n$ | $O(n+\mu)$ |

For $\mathcal G_F(p)$, we have $\mu=p|E(F)|+(1-p)|E(\overline F)|$. In particular, $\mathcal G(n,p)=\mathcal G_{K_n}(p)$. Theorem 2 also allows arbitrary individual probabilities $p_e\in[D/n,1-D/n]$, with $\mu=\sum_e p_e$. The restriction on the probabilities is essential to the statement for general $F$. At $p=1$ the sample would always equal $F$.

Let $T(G,H)$ be the maximum running time over vertex numberings and list orders of both inputs. The supremum ranges over all simple graphs $H$ on the same $n\ge 1$ vertices. For absolute constants $C,D$, both results give

$$
\begin{aligned}
 \mathbb E\biggl[\sup_H T(G,H)\biggr]&\le C(n+\mu),\\
 \Pr\biggl[\sup_H T(G,H)>C(n+\mu)\biggr]&\le\exp\bigl(-(\log_2 n)^4\bigr).
\end{aligned}
$$

The tail bound concerns running time. The answer is correct on every valid input. [Proposition 11.1](Paper/main.pdf#page=38) also controls the time in terms of the observed edge count.

### What counts as one step?

On the [word RAM](Paper/main.pdf#page=2), a word holds $O(\log(n+2))$ bits, enough for a vertex label or an array index. Accessing one word, comparing indices or performing an elementary arithmetic operation on them takes one step. The general canonization routine may also use a sequential work tape at bit cost.

We count from the raw edge lists or neighbor lists, including all preprocessing and explicit output. [Algorithm 1](Paper/main.pdf#page=8) may stop reading $H$ on rejection. If $G$ has $m$ edges, seeing edge $m+1$ of $H$ suffices. Requiring a full scan of $H$ would cost $\Theta(n^2)$ words for a complete target even when $G$ is sparse.

**Why linear?** Writing a label per vertex and a sorted canonical edge list already costs $\Omega(n+|E(G)|)$ word operations. Both expected bounds are therefore optimal up to a constant factor. For $\mathcal G(n,p)$ we have $n+\mu=n+p\binom n2=\Theta(n+pn^2)$, which is linear in $n$ for $p=O(1/n)$. At $p=\Theta(1/n)$, [Proposition 2.1](Paper/main.pdf#page=6) proves a matching lower bound even for exact decision against an arbitrary target. For a uniform graph with exactly $k$ edges, [Corollary 11.2](Paper/main.pdf#page=39) gives expected time $O(n+k)$.

### How Graph-Linear differs from GI and GIE

| Work | Hypothesis for the bound | Running time |
| --- | --- | --- |
| **Graph-Linear** | Random $G$ in either range above, arbitrary $H$ | $O(n+\mu)$ in expectation on a **word RAM** |
| [GI](https://xuda-ye-math.github.io/Graph-Isomorphism/) | Both graphs have maximum degree at most $d$, with $d\ge 1$ | $d^{O(\log d)}n^{O(1)}$ worst-case [bit operations](https://github.com/xuda-ye-math/Graph-Isomorphism/blob/e7fc1aa5eb2e1f59f4165cc1ca47feee7c6e3ccc/Paper/chapters/02-computation.tex#L68-L74) |
| [GIE](https://xuda-ye-math.github.io/Graph-Isomorphism-Exclude/) | Both graphs exclude a subdivision of $K_h$, with $h\ge 3$ | $h^{O(\log h)}n^{O(1)}$ worst-case [bit operations](https://github.com/xuda-ye-math/Graph-Isomorphism-Exclude/blob/18caed81b9b55117cbd909f4a580c6c9190fa4ac/Paper/sections/03-transport.tex#L51-L56) |

GI and GIE count bit operations, including address bits. GI explicitly adds the full input and output lengths to the execution cost. For fixed $c>0$ and $p=c/n$, Graph-Linear takes $O(n)$ expected time on a word RAM. The $n$ labels alone occupy $n$ words, $\Theta(n\log n)$ bits in fixed-width binary, or $\Theta(n^2)$ bits in [GI's unary encoding of a permutation](https://github.com/xuda-ye-math/Graph-Isomorphism/blob/e7fc1aa5eb2e1f59f4165cc1ca47feee7c6e3ccc/Paper/chapters/02-computation.tex#L44-L56).

All three algorithms decide isomorphism and give a witness when one exists. Graph-Linear also canonically labels $G$. GI and GIE compute generators for both automorphism groups, even on rejection. The proof of Graph-Linear uses neither fixed-parameter result.

### Reading the paper

| Question | Where to start |
| --- | --- |
| How do the two results compare with earlier work? | [Table 1](Paper/main.pdf#page=3) covers the binomial model. [Table 2 and the overview](Paper/main.pdf#page=5) cover two probabilities and the common algorithm. |
| How can the algorithm check an arbitrary $H$? | [Algorithm 1](Paper/main.pdf#page=8) records invariant checks while labeling $G$ and repeats them on $H$. |
| How do leaves help in sparse binomial graphs? | [Algorithm 2](Paper/main.pdf#page=13) compresses paths in the 2-core. [Algorithm 3](Paper/main.pdf#page=14) propagates names from distinctive vertices. |
| How are vertices named for unequal probabilities? | [Algorithm 4](Paper/main.pdf#page=21) sends colors in disjoint batches. [Algorithm 5](Paper/main.pdf#page=24) uses degree parity to choose the two sides. |
| How are the remaining components ordered? | [Algorithm 6](Paper/main.pdf#page=29) changes dense blocks. [Algorithm 7](Paper/main.pdf#page=35) orders small components in phases. |
| How do the time bounds follow? | [Section 11](Paper/main.pdf#page=38) controls exceptional inputs and [proves both theorems](Paper/main.pdf#page=39). [Appendix A](Paper/main.pdf#page=42) treats two rounds of refinement. [Appendix B](Paper/main.pdf#page=43) treats two independent inputs. |

### Try the examples

The [interactive demo](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en) starts with a random relabeling. In the [two-probability example](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en&example=template), the fixed graph $F$ is a cycle. Vary $p$ or replace $F$ with your own edge list. The [degree-preserving switch](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en&example=switched) shows how a six-vertex path can split into a triangle and a three-vertex path without changing any vertex degree. The [demo guide](Algorithm/README.md) explains the controls. [Algorithm/index.html](Algorithm/index.html) also works offline.

From the project root, run the six-vertex path against a relabeling and then against the switched graph. The [Julia prototype](Codes/README.md) uses only the standard library.

```sh
julia --startup-file=no Codes/gi.jl compare .work/examples/path.txt .work/examples/renamed.txt
julia --startup-file=no Codes/gi.jl compare .work/examples/path.txt .work/examples/switched.txt
```

Both commands return the same canonical graph for $G$. The first also returns a vertex mapping. The second returns `"isomorphic": false` and `"mapping": null`.

### Measurements

[Section 12 and Figure 3](Paper/main.pdf#page=41) cover only $G\sim\mathcal G(n,c/n)$ compared with a uniformly relabeled copy. Each point averages 30 isomorphic pairs, with three measurements per pair on one Julia thread. At $n=262{,}144$ and $c=6$, the mean time was **545 ms**.

[<img src="Codes/results/formal/figures/runtime.png" alt="Single-threaded Julia time versus vertex count for four values of c. The dashed line has slope one." width="535">](Paper/figures/runtime.pdf)

The Julia and browser prototypes illustrate the comparison and sparse procedures. They use a different refinement routine, comparison sorting for some records and exact search that can take exponential time. The measurements do not test Algorithms 4–7 or the time guarantee of Theorem 2. The dashed line has slope one. The measured time per vertex still varies with $n$.

[Report](Codes/results/REPORT.md) · [Summary CSV](Codes/results/formal/summary.csv) · [Raw timings](Codes/results/formal/raw.csv) · [Reproduction archive](Codes/results/Graph-Linear-measurements.zip)

## 中文

**独立取边下图同构的线性期望时间**

随机抽取一张简单无向图 $G$，即使看过 $G$ 后再任选同一顶点集上的图 $H$，能多快判定两图是否同构？两种取边模型使用同一个**确定性 word RAM 算法**。算法只读取 $G,H$，无需知道取边概率或固定图 $F$。无论判定结果如何，它都输出 $G$ 的规范图和相应标号。若两图同构，还会给出一个具体的同构映射。

### 两条主定理

各无序点对独立取边。记 $\mu=\mathbb E\bigl[|E(G)|\bigr]$ 为期望边数。

| $G$ 的分布 | 取边规则 | 适用范围 | word RAM 期望时间 |
| --- | --- | --- | --- |
| [定理 1](Paper/main.pdf#page=2) · $\mathcal G(n,p)$ | 每个点对的取边概率都是 $p$ | 所有 $p\in[0,1]$ | $O(n+pn^2)$ |
| [定理 2](Paper/main.pdf#page=2) · $\mathcal G_F(p)$ | 任意固定图 $F$。在 $F$ 中相邻的点对以概率 $p$ 取为边，其余点对以概率 $1-p$ 取为边 | $D/n\le p\le 1-D/n$ | $O(n+\mu)$ |

对第二种分布，$\mu=p|E(F)|+(1-p)|E(\overline F)|$。特别地，$\mathcal G(n,p)=\mathcal G_{K_n}(p)$。定理 2 还允许各点对使用不同的取边概率 $p_e\in[D/n,1-D/n]$，此时 $\mu=\sum_e p_e$。全范围结论针对齐次模型。对任意 $F$，若取 $p=1$，抽到的图必为 $F$。

令 $T(G,H)$ 表示对两图的顶点编号和输入次序取最坏情形后的运行时间。上确界遍历同一顶点集上的所有简单无向图 $H$。存在绝对常数 $C,D$，使得对所有 $n\ge 1$，在上述各自的范围内都有

$$
\begin{aligned}
 \mathbb E\biggl[\sup_H T(G,H)\biggr]&\le C(n+\mu),\\
 \Pr\biggl[\sup_H T(G,H)>C(n+\mu)\biggr]&\le\exp\bigl(-(\log_2 n)^4\bigr).
\end{aligned}
$$

尾界只涉及运行时间，算法对每对合法输入都给出正确答案。[命题 11.1](Paper/main.pdf#page=38) 还给出了按实际边数计的尾界。

### 怎样算一步？

在 [word RAM 模型](Paper/main.pdf#page=2)中，一个机器字有 $O(\log(n+2))$ 比特，足以存放顶点编号或数组下标。读写一个字、比较两个下标或对下标做一次基本算术运算，各计一步。一般规范标号子程序还可使用按比特计费的顺序工作带。

计时从原始边表或邻接表开始，包含全部预处理和显式输出。[算法 1](Paper/main.pdf#page=8) 在判定不同构时可以提前停止读取 $H$。例如，若 $G$ 有 $m$ 条边，读到 $H$ 的第 $m+1$ 条边就可以拒绝。若要求读完 $H$，即使 $G$ 很稀疏，遇到完全图 $H$ 也要读取 $\Theta(n^2)$ 个字。

**线性指什么？** 写出完整标号和排好序的规范边表就需要 $\Omega(n+|E(G)|)$ 次字操作，所以两条期望时间界都已达到最优量级。在齐次模型下，$n+\mu=n+p\binom n2=\Theta(n+pn^2)$。当 $p=O(1/n)$ 时，它关于 $n$ 线性。当 $p=\Theta(1/n)$ 时，[命题 2.1](Paper/main.pdf#page=6) 证明即使只需精确判定是否同构，面对任意目标图也有匹配的线性下界。对均匀抽取的 $k$ 边图，[推论 11.2](Paper/main.pdf#page=39) 给出 $O(n+k)$ 的期望时间。

### 与 GI、GIE 的区别

| 工作 | 时间界的适用条件 | 运行时间 |
| --- | --- | --- |
| **Graph-Linear** | $G$ 在上述范围内随机取样，$H$ 任意 | **word RAM** 上的期望时间 $O(n+\mu)$ |
| [GI](https://xuda-ye-math.github.io/Graph-Isomorphism/index-zh.html) | 两图的最大度均不超过 $d$，其中 $d\ge 1$ | 最坏情形 $d^{O(\log d)}n^{O(1)}$ 次[比特操作](https://github.com/xuda-ye-math/Graph-Isomorphism/blob/e7fc1aa5eb2e1f59f4165cc1ca47feee7c6e3ccc/Paper/chapters/02-computation.tex#L68-L74) |
| [GIE](https://xuda-ye-math.github.io/Graph-Isomorphism-Exclude/index-zh.html) | 两图均不含 $K_h$ 的细分，其中 $h\ge 3$ | 最坏情形 $h^{O(\log h)}n^{O(1)}$ 次[比特操作](https://github.com/xuda-ye-math/Graph-Isomorphism-Exclude/blob/18caed81b9b55117cbd909f4a580c6c9190fa4ac/Paper/sections/03-transport.tex#L51-L56) |

GI 和 GIE 按比特计费，访存地址的长度也计入成本。GI 还明确把完整输入和输出的长度加到执行成本中。固定 $c>0$，取 $p=c/n$ 时，Graph-Linear 在 word RAM 上的期望时间为 $O(n)$。单看 $n$ 个顶点的标号，按每个编号一个字存放只占 $n$ 个字。用定长二进制编码需 $\Theta(n\log n)$ 比特，按 [GI 对置换规定的一元编码](https://github.com/xuda-ye-math/Graph-Isomorphism/blob/e7fc1aa5eb2e1f59f4165cc1ca47feee7c6e3ccc/Paper/chapters/02-computation.tex#L44-L56)则需 $\Theta(n^2)$ 比特。

三者都判定图同构，并在同构时给出一个具体映射。Graph-Linear 还输出 $G$ 的规范图和标号。GI 和 GIE 则给出两个自同构群的生成元，即使两图不同构也会输出。Graph-Linear 的证明不依赖 GI 或 GIE 的固定参数可解性结论。

### 从哪里开始

- [在线演示](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh)默认展示随机重标号。[按固定图取边](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=template)展示如何以一个环为 $F$ 抽取 $G$。可以改变 $p$，也可以输入自己的 $F$。[保度换边](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=switched)展示六点路径如何在所有点度数不变的情况下分成两个分量。详见[演示说明](Algorithm/README.md)。
- [表 1](Paper/main.pdf#page=3) 和[表 2](Paper/main.pdf#page=5) 分别比较两种模型的已有结果。[算法 1](Paper/main.pdf#page=8) 给出统一的规范标号和比较过程。[算法 2](Paper/main.pdf#page=13) 和[算法 3](Paper/main.pdf#page=14) 处理核分解与种子传播。
- 对各点对概率不同的情形，先看[分批发送颜色](Paper/main.pdf#page=21)和[度数奇偶划分](Paper/main.pdf#page=24)，再看[稠密块变换](Paper/main.pdf#page=29)和[分阶段处理剩余分量](Paper/main.pdf#page=35)。[第 11 节](Paper/main.pdf#page=38) 汇总两条定理的证明。[证明提纲](Pseudo-Proofs/README.md)列出了依赖关系。
- [第 12 节和图 3](Paper/main.pdf#page=41) 只测试 $G\sim\mathcal G(n,c/n)$ 与随机重标号副本。每点取 30 对图的单线程平均用时，每对计时 3 次。$n=262{,}144$、$c=6$ 时均值为 **545 毫秒**。图中虚线的斜率为一，实测每点耗时仍随规模变化。网页与 [Julia 原型](Codes/README.md)采用简化的细化流程和最坏可能耗时指数级的精确搜索。这组数据没有测试论文算法 4–7 或定理 2 的时间界。详见[实验报告](Codes/results/REPORT.md)和[原始计时](Codes/results/formal/raw.csv)。
