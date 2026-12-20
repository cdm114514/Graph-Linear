---
namespace: propagation
imports:
  - kernel.md
  - model.md
  - records.md
  - refinement.md
---

# Propagating singleton colors and bounding active lists

The algorithm repeatedly uses only the vertices that have just become singletons. To estimate the work we count all visits to vertices still waiting for a name.

---

<a id="propagation::def::steps"></a>`def::steps` << [refinement::def::select](refinement.md#refinement::def::select), [model::def::scales](model.md#model::def::scales)

**Definition (Active sets).**
If the selection phase fails, canonize the whole graph by [relations](model.md#model::lem::relations). On success let $S_{-1}=V$ and let $S_0$ be the vertices in nonsingleton cells. For $i=0,\ldots,b-1$ give permanent names to $A_i=S_{i-1}\setminus S_i$ in their current color order, after all older permanent names. Refine the cells on $S_i$ using neighbors in $A_i$, keeping the previous color as part of the signature. Set $S_{i+1}$ equal to the new nonsingleton union.

Name the final new singletons $S_{b-1}\setminus S_b$ in the same way. Put $S=S_b$ and use [residual](records.md#records::prop::residual) with the permanent names and the current colors on $S$. The selection phase followed by these instructions is the second procedure.

---

<a id="propagation::lem::active"></a>`lem::active` << [def::steps](#propagation::def::steps), [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical), [model::def::scales](model.md#model::def::scales)

**Lemma (Active work and row agreement).**
The second procedure is exact and invariant on all inputs. After successful selection its additional time is bounded by

$$
 O\left(n+m+\sum_{i=0}^{b-1}|S_{i-1}|\right)
       +\sum_{T\ \mathrm{component\ of}\ G[S]} f(|T|).
$$

If $x,y$ are in the same cell of $S_{i+1}$, their adjacency bits agree at every vertex outside $S_i$.

**Proof.**
Each permanent name is used separately in the first step after it becomes available. Old colors are preserved in the new signatures. Thus by step $i$ all individual adjacency bits to $A_0,\ldots,A_i$ have been tested within each surviving cell. These sets cover $V\setminus S_i$. This proves the row assertion. All names and colors are invariant. The completion by [residual](records.md#records::prop::residual) and the general call on failure both give canonical copies.

Use local ranks among the ordered cells on $S_{i-1}$, with values at most $|S_{i-1}|$. Keep a global array marking inactive vertices and storing the current local index of each active vertex. Scan the incidences of $A_i$, appending a local rank at each neighbor in $S_i$. Reindex just the current lists by [lists](records.md#records::lem::lists). This takes

$$
 O\left(1+|S_{i-1}|+\sum_{x\in A_i}\deg(x)\right)
$$

operations. Allocate the global array once and never clear $n$ positions per step. The batches are disjoint, the last naming takes at most $O(n)$ and $b=O(n)$. Summing gives the stated time.

For a comparison, test the ordered cell sizes after selection and after each step, before starting the next. On a mismatch reject by [exact_comparison](model.md#model::lem::exact_comparison). When sizes agree the other input has the same active lengths. Its incidence scans still sum to at most $2m$. Compare the component order histograms before any local completion calls. These checks use the same bounds. $\blacksquare$

---

<a id="propagation::def::range"></a>`def::range` << [model::def::laws](model.md#model::def::laws), [model::def::scales](model.md#model::def::scales)

**Definition (Range of the second estimate).**
For a homogeneous sample assume $p\le3/4$ and $np\ge D\ell$. Call $np\ge1000\log n$ the high range, and $D\ell\le np\le1000\log n$ the intermediate range. In either range selection succeeds and $m\ge n^2p/8$ except with negligible probability, by [selection](refinement.md#refinement::thm::selection) and [tails](model.md#model::lem::tails). Indeed $\mathbb E m=p\binom n2$, and $1-p\ge1/4$.

---

<a id="propagation::lem::high"></a>`lem::high` << [def::steps](#propagation::def::steps), [def::range](#propagation::def::range), [model::def::scales](model.md#model::def::scales)

**Lemma (Contraction at high degree).**
In the high range, outside a negligible event, on successful selection we have

$$
      |S_{i+1}|\le\max(L,|S_i|/2)\qquad(0\le i<b).
$$

Consequently $|S|\le L$ and $\sum_{i=0}^{b-1}|S_{i-1}|=O(n)$.

**Proof.**
In a violation put $a=|S_{i+1}|>L$. Then $|S_i|<2a$ and $|S_i|\le\delta n$. Pair within the next nonsingleton cells, obtaining at least $a/3$ disjoint pairs. By [active](#propagation::lem::active) their rows agree outside $S_i$. For fixed sets and pairs these tests use independent pairs of edges. Their probability is at most

$$
 (1-2p(1-p))^{(1-\delta)na/3}
        \le \exp(-anp/8)
$$

since $1-p\ge1/4$. Choosing a set of fewer than $2a$ vertices and listing at most $a/2$ pairs takes at most $n^{5a}$ records for large $n$. Sum over $a>L$ to obtain a negligible bound. These records cover every step. Iterating the inequality gives $|S_i|\le\max(L,n2^{-i})$. Now $2^b\ge n$ and $bL=o(n)$, as required. $\blacksquare$

---

<a id="propagation::def::exterior"></a>`def::exterior` << [def::range](#propagation::def::range), [kernel::def::core](kernel.md#kernel::def::core)

**Definition (Auxiliary core).**
In the intermediate range put $k=\lfloor np/4\rfloor$, let $B$ be the $k$-core and put $U=V\setminus B$. These sets occur only in the probability estimates. The algorithm has no access to $p$ or $k$.

---

<a id="propagation::lem::cut"></a>`lem::cut` << [def::exterior](#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (Small cut).**
For a fixed set of $u$ vertices with $1\le u\le\lceil n/b^4\rceil$, the probability that fewer than $ku$ edges leave it is at most $e^{-unp/8}$ for large $n$.

**Proof.**
Its cut size $Y$ is binomial with mean $\mu=up(n-u)\ge 0.9unp$. Using $\mathbb E[2^{-Y}]\le e^{-\mu/2}$ as in [tails](model.md#model::lem::tails),

$$
 \Pr(Y<ku)\le \exp((\ln 2)unp/4-\mu/2)\le e^{-unp/8}.
$$

The estimate does not condition on the auxiliary core. $\blacksquare$

---

<a id="propagation::lem::outside"></a>`lem::outside` << [def::exterior](#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (Small exterior and bounded maximum degree).**
In the intermediate range, except with negligible probability, $|U|\le n/b^4$ and $\Delta(G)\le L$, where $\Delta(G)$ is the maximum degree of the original graph.

**Proof.**
If the peeling removes at least $u=\lceil n/b^4\rceil$ points, take the first $u$. Fewer than $ku$ edges leave this set because each was present when its endpoint was removed. By [cut](#propagation::lem::cut) the probability is at most $\binom nu e^{-unp/8}\le\exp(u(1+4\ln b-np/8))$. This is negligible since $np\ge D\ell$. The maximum degree bound follows from $n(1000e\log n/L)^L$ by [tails](model.md#model::lem::tails). $\blacksquare$

---

<a id="propagation::lem::internal"></a>`lem::internal` << [def::exterior](#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (No dense small set).**
In the intermediate range, except with negligible probability, for each integer $L<a\le\delta n$ every set of at most $3a$ vertices spans fewer than $ka/24$ edges.

**Proof.**
Enlarge the set to $3a$ vertices. Its expected internal edge count is at most $9a^2p/2$. The upper tail in [tails](model.md#model::lem::tails) and a union bound give, for a fixed $a$,

$$
 \binom n{3a}\left(\frac{108 e a p}{k}\right)^{ka/24}
       \le \exp\big(-\Omega(ka\log(n/a))\big).
$$

Indeed $np/k\le5$ for large $n$ and $540e\,a/n\le(a/n)^{1/2}$ for $a/n\le10^{-10}$. The logarithm of the binomial factor is $O(a\log(n/a))$ and $k\to\infty$. Summation for $a>L$ proves the claim. $\blacksquare$

---

<a id="propagation::lem::half"></a>`lem::half` << [def::steps](#propagation::def::steps), [def::exterior](#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (Contraction in the auxiliary core).**
In the intermediate range, outside a negligible event, on successful selection we have

$$
     |B\cap S_{i+1}|\le\max(L,|B\cap S_i|/2)
             \qquad(0\le i<b).
$$

Consequently $|S\setminus U|\le L$ and $\sum_{i=0}^{b-1}|S_{i-1}|=O(n)$ outside a negligible event.

**Proof.**

1. **Disjoint pairs.** In a violation put $I=B\cap S_i$ and $a=|B\cap S_{i+1}|$. Then $L<a\le\delta n$ and $|I|<2a$. Within each new nonsingleton cell first pair its points in $B$ with each other. When the cell has just one such point pair it with another point there. For larger odd counts drop the last one. This yields between $a/3$ and $a$ disjoint ordered pairs $(x_j,y_j)$ with $x_j\in B\cap S_{i+1}$. Put $P=I\cup\bigcup_j\{x_j,y_j\}$. Then $|P|\le3a$.

2. **Many common neighbors.** By [internal](#propagation::lem::internal), except on a negligible event, the number of incidences from the $x_j$ to $B\setminus P$ is at least

   $$
        ka/3-2|E(G[P])|\ge ka/4
   $$

   since $B$ has minimum internal degree $k$. Every vertex in $B\setminus P$ lies outside $S_i$. By [active](#propagation::lem::active) each of these neighbors is shared with the corresponding $y_j$.

3. **A test free of the core.** For a fixed record of $I$ and the pairs count every pair and column $z\notin P$ for which both edges $x_jz,y_jz$ occur. This only enlarges the previous count. The indicators are independent because the pairs are disjoint and all columns are outside the endpoints. The total mean is at most $anp^2$. Hence by [tails](model.md#model::lem::tails) the probability of reaching $ka/4$ is at most

   $$
        \left(\frac{4e n p^2}{k}\right)^{ka/4}\le n^{-ka/8}.
   $$

   Indeed $np\le1000\log n$ and $np/k\le5$. There are at most $n^{6a}$ records, including the choices of sizes. Summing over $a>L$ gives a negligible bound since $k\to\infty$. This avoids conditioning on the output of any peeling or refinement.

Iterate the contraction and use [outside](#propagation::lem::outside). We get $|S\setminus U|\le L$ and the sum is $O(n+b(|U|+L))=O(n)$. $\blacksquare$
