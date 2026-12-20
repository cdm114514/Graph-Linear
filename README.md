# Random Graph Isomorphism in Linear Expected Time at Every Edge Probability

**Xuda Ye** · Department of Mathematics, Purdue University

[Project page](https://xuda-ye-math.github.io/Graph-Linear/) · [中文主页](https://xuda-ye-math.github.io/Graph-Linear/index-zh.html) · [Interactive demo](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en) · [算法演示](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh)

[Paper (PDF)](Paper/main.pdf) · [LaTeX source](Paper/main.tex) · [Proof outline](Pseudo-Proofs/README.md) · [Julia code](Codes/README.md) · [Experiments](Codes/results/REPORT.md) · [BibTeX](citation.bib)

[English](#english) · [中文](#中文)

## English

How quickly can we decide whether a random graph $G$ is isomorphic to an arbitrary graph $H$? **Only $G$ needs to be random.** The second graph can even be chosen after seeing $G$.

[**Theorem 1**](Paper/main.pdf#page=2) gives one deterministic algorithm for all simple undirected graphs $G,H$ on $n$ vertices. It always returns a canonical copy of $G$ and the labeling that produces it. It also returns an isomorphism from $G$ to $H$ if one exists and reports when none exists. The algorithm takes only the two graphs as input and does not need $p$.

Let $T(G,H)$ count word operations in the worst case over vertex numberings and list orders of both inputs. The supremum ranges over all $H$ on $n$ vertices. For an absolute constant $C$, all $n\ge 1$ and all $p\in[0,1]$,

$$
\begin{aligned}
  \mathbb E_{G\sim G(n,p)}\biggl[\sup_H T(G,H)\biggr]
      &\le C(n+pn^2),\\
  \Pr_{G\sim G(n,p)}\biggl[\sup_H T(G,H)>C(n+pn^2)\biggr]
      &\le \exp\bigl(-(\log n)^4\bigr).
\end{aligned}
$$

The logarithm has base two. The tail bound concerns running time. The answer is correct on every valid input. The cost starts at the raw edge lists or neighbor lists and includes preprocessing and output. A mismatch can end the scan of $H$ early.

**What does linear mean?** The expected output size is proportional to $n+p\binom n2$, the number of vertices plus the expected number of edges of $G$. The expected time is therefore optimal for this output. When $p=O(1/n)$ it is $O(n)$. At $p=\Theta(1/n)$, [Section 2](Paper/main.pdf#page=5) proves a matching lower bound even for exact decision alone. For a uniform graph with exactly $m$ edges, [Corollary 8.2](Paper/main.pdf#page=30) gives expected time $O(n+m)$.

### Reading the paper

| Question | Where to start |
| --- | --- |
| How does the bound compare with earlier work? | [Table 1](Paper/main.pdf#page=3) and the [algorithm overview](Paper/main.pdf#page=4) |
| How can the algorithm check an arbitrary $H$? | [Algorithm 1](Paper/main.pdf#page=7) records invariant checks while labeling $G$ and repeats them on $H$. |
| What happens to leaves and paths in a sparse graph? | [Algorithm 2](Paper/main.pdf#page=12) compresses paths in the 2-core. [Algorithm 3](Paper/main.pdf#page=13) propagates names from distinctive vertices. |
| How does the second procedure limit the work of color refinement? | [Algorithm 4](Paper/main.pdf#page=20) selects whole color classes. [Algorithm 5](Paper/main.pdf#page=24) fixes singleton colors and orders the residual components. |
| How do these steps give the expected time and tail bounds? | [Section 8](Paper/main.pdf#page=28) bounds the cost above a linear budget. [Appendix B](Paper/main.pdf#page=33) treats two independent random inputs. |

### Try two six-vertex examples

Open the [interactive demo](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en) or run [Algorithm/index.html](Algorithm/index.html) locally. The default example relabels $G$ at random. Try [a degree-preserving switch](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=en&example=switched) to see how a six-vertex path can split into a triangle and a three-vertex path without changing any vertex degree. The [demo guide](Algorithm/README.md) covers custom inputs and step-by-step playback.

From the project root, run the same path against a relabeling and then against the switched graph. The [Julia prototype](Codes/README.md) uses only the standard library.

```sh
julia --startup-file=no Codes/gi.jl compare .work/examples/path.txt .work/examples/renamed.txt
julia --startup-file=no Codes/gi.jl compare .work/examples/path.txt .work/examples/switched.txt
```

Both commands return the same canonical graph for $G$. The first also returns a vertex mapping. The second returns `"isomorphic": false` and `"mapping": null`.

### Measurements

[Section 9](Paper/main.pdf#page=31) compares $G\sim G(n,c/n)$ with a uniformly relabeled copy on one Julia thread. Each point averages 30 graph pairs. At $n=262{,}144$ and $c=6$, the mean time was **545 ms**.

[<img src="Codes/results/formal/figures/runtime.png" alt="Mean single-threaded Julia time versus vertex count for four values of c, with a slope-one reference line." width="535">](Paper/figures/runtime.pdf)

The Julia and browser prototypes use finite cutoffs, comparison sorting for some records, and an exact search that can take exponential time. The expected time guarantee applies to the paper algorithm. The dashed line has slope one. The measured time per vertex still varies with $n$.

[Experimental report](Codes/results/REPORT.md) · [Summary CSV](Codes/results/formal/summary.csv) · [Raw timings](Codes/results/formal/raw.csv) · [Reproduction archive](Codes/results/Graph-Linear-measurements.zip)

## 中文

给定两张简单无向图 $G,H$，其中 $G\sim G(n,p)$，能多快判定它们是否同构？**只有 $G$ 需要随机抽取。** 即使看过 $G$ 后再选择最难比较的 $H$，下述时间界仍然成立。

[**定理 1**](Paper/main.pdf#page=2) 给出一个对所有输入都正确的确定性算法。它只读取两张图，无需知道 $p$。无论判定结果如何，算法都输出 $G$ 的规范图和相应标号。若两图同构，还会返回一个具体的同构映射。

令 $T(G,H)$ 表示对两图的顶点编号和输入次序取最坏情形后的字操作次数。上确界遍历所有 $n$ 个顶点的简单无向图 $H$。存在绝对常数 $C$，使得对一切 $n\ge 1$ 和 $p\in[0,1]$，

$$
\begin{aligned}
  \mathbb E_{G\sim G(n,p)}\biggl[\sup_H T(G,H)\biggr]
      &\le C(n+pn^2),\\
  \Pr_{G\sim G(n,p)}\biggl[\sup_H T(G,H)>C(n+pn^2)\biggr]
      &\le \exp\bigl(-(\log n)^4\bigr).
\end{aligned}
$$

这里的对数以 2 为底。尾界控制的是运行时间，算法对每一对合法输入都给出正确答案。计时从原始边表或邻接表开始，包含预处理和输出。检查 $H$ 时一旦发现差异，就可以提前停止读取。

**线性指什么？** 顶点数加上 $G$ 的期望边数为 $n+p\binom n2=\Theta(n+pn^2)$。仅写出完整标号和规范边表就需要同阶的期望时间。当 $p=O(1/n)$ 时，期望时间为 $O(n)$。当 $p=\Theta(1/n)$ 时，[第 2 节](Paper/main.pdf#page=5) 证明即使只需精确回答是否同构，也有匹配的线性下界。对于均匀抽取的 $m$ 边图，[推论 8.2](Paper/main.pdf#page=30) 给出 $O(n+m)$ 的期望时间。

### 从哪里开始

- **直观看算法**。打开[在线演示](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh)或本地的 [Algorithm/index.html](Algorithm/index.html)，点击“开始演示”。默认图对展示如何找回被打乱的编号。[保度换边](https://xuda-ye-math.github.io/Graph-Linear/Algorithm/?lang=zh&example=switched)展示一条六点路径如何在度数不变的情况下变成一个三角形和一条三点路径。可用[演示说明](Algorithm/README.md)中的边表格式输入自己的图。
- **阅读证明**。先看[已有结果对比](Paper/main.pdf#page=3)和[算法概览](Paper/main.pdf#page=4)，再看[核分解与种子传播](Paper/main.pdf#page=12)、[颜色细化](Paper/main.pdf#page=20)和[总时间分析](Paper/main.pdf#page=28)。[证明提纲](Pseudo-Proofs/README.md)列出各部分的依赖关系。
- **复现实验**。[Julia 程序](Codes/README.md)和[实验报告](Codes/results/REPORT.md)提供运行方法、[原始计时](Codes/results/formal/raw.csv)和[汇总数据](Codes/results/formal/summary.csv)。图中每个点取 30 对同构图的平均值。原型的精确搜索最坏可能耗时指数级，论文的期望时间保证针对论文算法。
