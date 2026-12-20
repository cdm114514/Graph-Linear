---
namespace: refinement
imports:
  - model.md
  - records.md
---

# Selecting cells with controlled total degree

This is the first phase of a second deterministic procedure. It uses the same operations on every graph. For this phase only, the probability estimate permits different edge probabilities.

---

<a id="refinement::def::select"></a>`def::select` << [model::def::scales](model.md#model::def::scales), [model::def::canonical](model.md#model::def::canonical)

**Definition (Selection and size tests).**
A cell is a color class. Refinement by a union $A$ of whole cells gives $v$ a signature consisting of its old color and the multiset of colors of its neighbors in $A$. Replace signatures by consecutive ranks using a fixed order. A full round uses $A=V$.

Start from one color and perform two full rounds. Set $z=\min(n,\ell^6)$. The size test at $z$ requires at most $\delta n$ vertices in cells larger than $n/z$. Test immediately and then, while $z<n$, repeat the following operations.

1. Take whole cells of size at most $n/z$ and common degree at most $4m/n$, in increasing order of color. Stop as soon as their union $A$ has size at least $n/\ell$.
2. Refine by $A$, replace $z$ by $\min(n,z^2)$ and apply the new size test.

If any test fails or a selection cannot be completed, report failure. On success the union of nonsingleton cells has at most $\delta n$ vertices. The case $n\le1$ is handled directly.

---

<a id="refinement::lem::cost"></a>`lem::cost` << [def::select](#refinement::def::select), [model::def::input](model.md#model::def::input)

**Lemma (Deterministic cost).**
The phase is invariant and takes $O(n\ell+m)$ time, including on failure. For sufficiently large $n$, after a passed size test every required selection is possible and satisfies

$$
   n/\ell\le |A|\le 2n/\ell,\qquad
   \sum_{v\in A}\deg(v)\le 8m/\ell .
$$

**Proof.**
After the first round degree is a function of color. At least half the vertices have degree at most $4m/n$, by the degree sum. At most $\delta n$ vertices are excluded by the size restriction. Thus enough are eligible when $\ell$ is large. The last cell adds at most $n/z\le n/\ell$ vertices. The sum of degrees follows from the degree restriction. Every decision uses only invariant ranks, sizes and degrees.

For a full round use [lists](records.md#records::lem::lists) in $O(n+m)$ time. For a restricted round scan the lists of just the selected vertices, appending their colors at their neighbors. Rank these lists together with the previous colors in $O(n+m/\ell)$ time. The successive squarings give $O(\ell)$ rounds. This also bounds a partial run. $\blacksquare$

---

<a id="refinement::def::flips"></a>`def::flips` << [model::def::scales](model.md#model::def::scales)

**Definition (Independent flips).**
Put $\lambda=D\ell$ and $q=\lambda/n$. Consider sufficiently large $n$ that $0<q<1/2$. Take any fixed simple graph on $n$ vertices as a template and independently switch each adjacency bit with probability $q$. For independent edge probabilities $p_e\in[q,1-q]$ sample the template first, independently over the edges with probabilities $(p_e-q)/(1-2q)$. Flipping it gives the desired law. All estimates below are uniform over fixed templates.

---

<a id="refinement::lem::atom"></a>`lem::atom` << [def::flips](#refinement::def::flips)

**Lemma (Signed sums).**
An integer translate of a sum of $a\ge1$ independent Bernoulli variables of parameter $q$, each with a fixed sign in $\{-1,1\}$, has largest point mass at most

$$
        \min\left\{\exp(-c\min(aq,1)),\ \frac{C_1}{\sqrt{aq}}\right\}
$$

for some absolute $c,C_1>0$.

**Proof.**
Signs and translation preserve the factors' characteristic function moduli. As in [tails](model.md#model::lem::tails), integrate the bound $\exp(-2aq(1-q)\sin^2(t/2))$ with normalized measure on $[-\pi,\pi]$. The Gaussian estimate gives the second bound. The half of the interval with $|t|\ge\pi/2$ contributes at most $\frac12 e^{-aq/2}$. The other half contributes at most $1/2$. Their sum is at most $1-c\min(aq,1)$ for an absolute $c>0$. $\blacksquare$

---

<a id="refinement::lem::start"></a>`lem::start` << [def::select](#refinement::def::select), [def::flips](#refinement::def::flips)

**Lemma (The initial size test).**
With probability at least $1-\exp(-\Omega(n))$ the first two full rounds pass the size test at $z=\ell^6$.

**Proof.**
Here and below, a record specifies subsets of vertices by assigning each vertex a group index or a blank. Pair vertices in index order within a recorded cell. Indices serve only for this probability argument. The bounds sum over fixed records without conditioning on the partition produced by the algorithm.

1. **Degrees.** Set $w=\lfloor\lambda^{1/100}\rfloor$. If degree cells larger than $n/w$ contain at least half the vertices, record them in at most $(1+w)^n$ ways. They supply at least $\lfloor n/8\rfloor$ disjoint pairs after discarding one unpaired point per odd cell. Retain exactly that many by a fixed rule.

   Expose all edges except those from the retained endpoints to vertices outside the retained endpoints. Each required equality of degrees now specifies one value of a signed sum of at least $n$ independent flips. Different pairs use disjoint random edges. By [atom](#refinement::lem::atom) the probability for a record is at most $(C_1/\sqrt\lambda)^{\lfloor n/8\rfloor}$. Multiplication by $(1+w)^n$ gives $\exp(-\Omega(n))$, since $1/100<1/16$.

2. **Neighbor degree counts.** Group the remaining degree cells of size at most $n/w$ by accumulating whole cells until a column group reaches size $n/w$. Its size is at most $2n/w$. Continue until the total first reaches $\delta n/8$. For large $n$ it is at most $\delta n/4$ and there are at least $\delta w/16$ column groups.

   If the first size test fails, more than $3\delta n/4$ vertices are in large second-round cells outside these groups. Such cells are disjoint from every group, since the second round refines degree. Record these large outside cells and the column groups in at most $(1+w+\ell^6)^n$ ways. Pairing within the recorded cells gives at least $\delta n/4$ disjoint pairs for large $n$.

   Each pair must have equal neighbor counts into every column group, since that group is a union of whole degree cells. All the pair and column tests for a fixed record use disjoint edge sets. Each has probability at most $e^{-c}$ by [atom](#refinement::lem::atom) and $\lambda/w\ge1$. The bound $\exp(-\Omega(\delta^2 n w))$ suffices after summing over records since $w/\log\ell\to\infty$. $\blacksquare$

---

<a id="refinement::lem::rectangles"></a>`lem::rectangles` << [def::flips](#refinement::def::flips), [model::def::scales](model.md#model::def::scales)

**Lemma (Many flips together with equality of counts).**
Let $\ell^6\le z<n$ and $h=\ln z$. Take disjoint $P,W$ with $|P|\ge\gamma n$ and $|W|\ge n/(2\ell)$. Fix a partition of $P$ into pairs and of $W$ into column groups of sizes in $[n/z,2n/z]$. The probability that all pairs have equal counts into every group and there are at least $q|P||W|/2$ flips across $P,W$ is at most $\exp(-\gamma D n h/32)$.

**Proof.**
Take one pair and one column group of size $a$. On these $2a$ edges let $Z$ count flips and $E$ denote equality of the resulting counts. Set $\theta=h/4$ and $v=2aq e^\theta$. Uniformly in the allowed $z$,

$$
  v\le4\lambda z^{-3/4},\qquad
  \frac{2v^2}{aq}\le16\lambda z^{-1/2}\le16/\lambda
$$

for large $n$, because eventually $\ell^6\ge\lambda^4$. If the two template counts agree, a single flip prevents equality. Thus

$$
   \mathbb E[e^{\theta Z}\mathbf 1_E]
     \le 1+\sum_{i\ge2}v^i/i! \le e^{2v^2}.
$$

If the template counts differ, at least one flip is required, giving the bound $e^v-1\le 1$ for large $n$. These estimates use $\binom{2a}{i}q^i e^{i\theta}\le v^i/i!$.

The rectangles use disjoint edges. Their group sizes sum with multiplicity to $|P||W|/2$. Multiply the moment bounds and use exponential Markov on the total flip count under the equality indicators. The required joint probability is at most

$$
    \exp\big(-(h/8-8/\lambda)q|P||W|\big)
       \le \exp(-\gamma D n h/32).
$$

The inequality uses $h/8-8/\lambda\ge h/16$ for large $n$. $\blacksquare$

---

<a id="refinement::lem::square"></a>`lem::square` << [def::select](#refinement::def::select), [def::flips](#refinement::def::flips), [model::def::scales](model.md#model::def::scales)

**Lemma (Each squaring succeeds).**
Outside an event of probability $\exp(-\Omega(n))$, for every step with $\ell^6\le z<n$, every old partition and every union $A$ of its cells of size at most $n/z$ satisfying $n/\ell\le |A|\le2n/\ell$, refinement by $A$ passes the size test at $z'=\min(n,z^2)$. Here the cell size bound applies to each selected cell.

**Proof.**

1. **Simultaneous flip bound.** For all disjoint $P,W$ of the sizes in [rectangles](#refinement::lem::rectangles), require at least $q|P||W|/2$ flips across the two sets. Since $q|P||W|\ge\gamma Dn/2$, by [tails](model.md#model::lem::tails) the probability that any pair of sets violates this is at most $3^n\exp(-\gamma D n/16)$. This is exponentially small.

2. **Recording a failure.** For large $n$ we have $2/\ell<\delta/2$. A failed test therefore leaves more than $\delta n/2$ vertices in new cells larger than $n/z'$ outside $A$. Each such cell lies entirely outside $A$. Pair its vertices in index order, discarding at most one per cell. Every such cell has size at least two and retains at least half its vertices. The paired endpoints $P$ satisfy $|P|\ge\gamma n$.

   Accumulate whole selected cells into column groups of size between $n/z$ and $2n/z$. Discard a final portion smaller than $n/z$. Their union $W$ has at least $n/(2\ell)$ vertices. The large outside cells and column groups have at most

   $$
        (1+z+z')^n\le \exp(3n\ln z)
   $$

   records. Equal refined signatures force equal counts to every column group for the resulting pairs. Neither the old partition nor the entire selection needs to be recorded.

3. **Union bound.** For each fixed record intersect the count equalities with the flip lower bound on its own $P,W$. Apply [rectangles](#refinement::lem::rectangles) to this joint event. Since $\gamma D\ge10^4$, the sum over all records and all relevant integer $z$ is $\exp(-\Omega(n))$. Together with the first step this applies to the adaptively produced partition. $\blacksquare$

---

<a id="refinement::thm::selection"></a>`thm::selection` << [def::select](#refinement::def::select), [def::flips](#refinement::def::flips), [model::def::scales](model.md#model::def::scales)

**Theorem (Few nonsingletons after selection).**
For independent edges with individual probabilities in $[D\ell/n,1-D\ell/n]$, the selection phase succeeds except with probability $\exp(-\Omega(n))$ and leaves at most $\delta n$ vertices in nonsingleton cells. Its deterministic cost is $O(n\ell+m)$.

**Proof.**
Fix the template. Use [start](#refinement::lem::start) for the initial test and [cost](#refinement::lem::cost) for the selection bounds. Apply [square](#refinement::lem::square) at every subsequent step. At $z=n$ the test counts exactly the vertices in nonsingleton cells. Average the uniform estimate over the template. $\blacksquare$


---

<a id="refinement::prop::two_rounds"></a>`prop::two_rounds` << [def::select](#refinement::def::select), [model::def::laws](model.md#model::def::laws), [model::def::scales](model.md#model::def::scales)

**Proposition (A short argument for constant density).**
For a homogeneous graph with $np\ge1$ and $p\le3/4$, the probability that two full rounds leave any repeated color is at most $O(n^3)\exp(-\Omega(\sqrt{np}))$. In particular, for each fixed $p\in(0,1)$ there is an exact algorithm of expected time $O(n+p n^2)$ using just two rounds followed on a tie by general canonization. For fixed $3/4<p<1$ the same argument works directly with constants depending on $p$.

**Proof.**

1. **Class sizes after removing two points.** Fix distinct $x,y$ and expose only the graph on $V\setminus\{x,y\}$. Let $a_k$ count the vertices of degree $k$ in this revealed graph. To bound the largest $a_k$, split the $n-2$ vertices into two nearly equal parts and condition on both induced subgraphs. On either one side, the remaining degree increments are independent binomial variables from edges to the other side. By [tails](model.md#model::lem::tails) their point probabilities are at most $C_0/\sqrt{np}$, with an absolute constant when $p\le3/4$.

   For a fixed side and any $k$, the number reaching degree $k$ has conditional mean at most $C_0n/\sqrt{np}$. Apply the upper tail of [tails](model.md#model::lem::tails) at $4eC_0n/\sqrt{np}$ and take a union bound over both sides and all $k$. Except with probability $O(n)\exp(-\Omega(n/\sqrt{np}))$, every $a_k$ is at most $C_2n/\sqrt{np}$ for an absolute $C_2\ge1$. The two sides need no mutual independence.

2. **Exact cancellation.** Equal second-round colors force equal degrees of $x,y$. If $xy$ occurs, its two contributions to the neighbor degree lists then cancel. A common neighbor also cancels. A vertex $z$ of exposed degree $k$ adjacent to exactly one of $x,y$ contributes degree $k+1$ on precisely that side. Thus equality requires, for every $k$,

   $$
       \sum_{z:\,\deg_{G-\{x,y\}}(z)=k}
             \big(\mathbf 1_{\{xz\in E\}}-\mathbf 1_{\{yz\in E\}}\big)=0.
   $$

   Conditional on the exposed graph these sums are independent over $k$. By the characteristic function proof of [atom](#refinement::lem::atom) with $p$ in place of $q$, the probability for each nonempty bucket is at most $\exp(-c_0\min(a_k p,1))$. The same proof uses $1-p\ge1/4$ here. We never condition on the final degrees of $x,y$.

3. **Total separation.** On the class-size event from the first step, $a_k p\le C_2\sqrt{np}$. Hence

   $$
       \sum_k\min(a_k p,1)\ge
       \frac{(n-2)p}{C_2\sqrt{np}}=\Omega(\sqrt{np}).
   $$

   Multiply the bounds and sum over all pairs, using $n/\sqrt{np}\ge\sqrt{np}$. For any fixed $p$ strictly between zero and one, the argument applies with constants depending on $1-p$ and gives failure probability $\exp(-\Omega_p(\sqrt n))$. Distinct colors give a canonical order at once. If any color repeats, use [relations](model.md#model::lem::relations). For comparison check discreteness on both graphs before invoking that routine. The two rounds cost $O(n+m)$ by [lists](records.md#records::lem::lists), and the failure bound absorbs the entire worst-case cost. $\blacksquare$
