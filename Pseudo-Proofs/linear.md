---
namespace: linear
imports:
  - model.md
  - kernel.md
  - seeds.md
  - anchors.md
  - components.md
  - refinement.md
---

# One algorithm for independent edge sampling

---

<a id="linear::def::algorithm"></a>`def::algorithm` << [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical), [kernel::def::trial](kernel.md#kernel::def::trial), [anchors::def::sides](anchors.md#anchors::def::sides), [components::def::phases](components.md#components::def::phases)

**Definition (A single ordering and comparison procedure).**

Read $G$, count its edges and build incidence lists. Write $m=|E(G)|$. Record the invariant checks in the following ordering procedure.

1. Run two counting rounds from one color on the original graph. If the colors are distinct, order by color and go to the output step. Otherwise work with the complement if $2m>\binom n2$ and with the original graph otherwise.
2. Try the kernel procedure. If it accepts, use its numbering. On decline start afresh on the same working graph.
3. In the latter case try naming by [sides](anchors.md#anchors::def::sides). On failure use exact canonization of the working graph. On success order the named points and then the remainder by [phases](components.md#components::def::phases).
4. Return the numbering and sort the edges of the original graph in this numbering.

Output the canonical copy of $G$ and its numbering. Read $H$ with the cutoffs of [exact_comparison](model.md#model::lem::exact_comparison). With matching counts run the same procedure on $H$, rejecting on the first discrepant invariant.
Compare the two-round success flag, the orientation, both kernel test results as reached and the residual order before any kernel call on the remaining relation. Compare the naming result flag before a whole-graph exact call. Use all the tests in [phases](components.md#components::def::phases).
Finally compare the canonical edge lists and give the induced isomorphism on equality.

---

<a id="linear::lem::exact"></a>`lem::exact` << [def::algorithm](#linear::def::algorithm), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Lemma (Deterministic guarantees).**

The algorithm is exact for all graphs. It uses neither $p$ nor $F$ nor any promise or information about the distribution. Its worst-case time satisfies $T(G)\le\exp(O(b^j))$.

**Proof.**
The initial shortcut is invariant and costs $O(n+m)$ by [monotone](refinement.md#refinement::lem::monotone). For probabilities uniformly separated from zero and one, [two_rounds](refinement.md#refinement::prop::two_rounds) already bounds the chance of continuing by $\exp(-\Omega(\sqrt n\,(\ln n)^{3/2}))$.
If complementation is chosen, scanning and constructing adjacency tables costs $O(n^2)=O(n+m)$. Isomorphisms are unaffected and the final permutation can be applied directly to the stored original edge list. Every branch and every check is invariant.
Apply [completion](kernel.md#kernel::prop::completion), [independent](components.md#components::thm::independent) for its deterministic guarantees, and [exact_comparison](model.md#model::lem::exact_comparison). The target has the same working edge count if comparison continues past the initial test. All these bounds concern arbitrary presentations.
$\blacksquare$

---

<a id="linear::prop::excess"></a>`prop::excess` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Proposition (Time in terms of the observed edge count).**

There are absolute constants $D,K$ for which the following estimates are uniform over both of these classes of laws on $G$.

- The homogeneous law $\mathcal G(n,p)$ for all $p\in[0,1]$.
- Arbitrary independent edges with $D/n\le p_e\le1-D/n$.

For each fixed $a>0$, with $m=|E(G)|$ and $x_+=\max(x,0)$,

$$
 \begin{aligned}
 \Pr\bigl[T(G)>K(n+m)\bigr]&\le \exp(-\Omega(b^{j+2})),\\
 \mathbb E\bigl[(T(G)-K(n+m))_+^a\bigr]&=o(1).
 \end{aligned}
$$

**Proof.**

1. **Independent edges.** Fix $D$ large enough in [independent](components.md#components::thm::independent). The kernel attempt always has linear cost by [completion](kernel.md#kernel::prop::completion). Analyze the second procedure unconditionally, in both orientations. The complement has independent probabilities $1-p_e$ in the same interval.
   A union bound covers the actual choice even though it depends on $m$, and the chosen working graph has at most $m$ edges. There is no conditioning on a kernel decline.

2. **Homogeneous endpoints.** It remains to handle $p<D/n$ or $1-p<D/n$ for large $n$. In the sparser orientation the homogeneous parameter is $\min(p,1-p)$. By [sparse](seeds.md#seeds::thm::sparse) the kernel accepts outside a negligible event.
   The chance that at least half the possible pairs occur in that orientation is $\exp(-\Omega(n^2))$ or smaller by [tails](model.md#model::lem::tails), since its mean edge count is $O(n)$. Thus the algorithm uses that orientation except with negligible probability.

3. **All presentations and targets.** Each cost bound holds before taking the supremum, simultaneously for all targets passing the size checks and also for earlier rejections. This proves the tail. For each fixed $a$ the $a$-th power of the bound from [exact](#linear::lem::exact) is at most $\exp(O_a(b^j))$. Multiply by the tail and use [budget](model.md#model::lem::budget). $\blacksquare$

---

<a id="linear::lem::mean"></a>`lem::mean` << [def::algorithm](#linear::def::algorithm), [model::def::cost](model.md#model::def::cost), [model::def::laws](model.md#model::def::laws), [model::def::scales](model.md#model::def::scales)

**Lemma (A deterministic time budget).**

In both ranges of [excess](#linear::prop::excess) write $\mu=\mathbb E\bigl[m\bigr]$. There is an absolute $K$ such that for all $n\ge1$,

$$
 \mathbb E\bigl[T(G)\bigr]\le K(n+\mu),\qquad
 \Pr\bigl[T(G)>K(n+\mu)\bigr]\le \exp(-(\log n)^4).
$$

The displayed probability bound also holds with $m$ in place of $\mu$.

**Proof.**
Use the first excess moment for expectation. Independence gives $\mathbb E\bigl[2^m\bigr]=\prod_e(1+p_e)\le e^\mu\le 2^{2\mu}$. Thus $\Pr(m>n+2\mu)\le 2^{-n}$. Otherwise $n+m\le 2(n+\mu)$. Add the exceptional probability of [excess](#linear::prop::excess). Since $b\ge\log n$ and $j\ge3$, the sum is at most $\exp(-(\log n)^4)$ for all sufficiently large $n$.
Increase the common constant to cover the finitely many remaining positive orders by [exact](#linear::lem::exact). $\blacksquare$

---

<a id="linear::thm::uniform"></a>`thm::uniform` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost), [model::def::input](model.md#model::def::input)

**Theorem (A binomial random graph at every density).**

A deterministic word RAM algorithm on raw lists of $G,H$ always gives a canonical copy and full numbering of $G$, decides isomorphism, and gives a witness if one exists. For all $p\in[0,1]$ and $n\ge1$,

$$
 \begin{aligned}
 \mathbb E_{G\sim\mathcal G(n,p)}\biggl[\sup_H T(G,H)\biggr]
   &\le K(n+pn^2),\\
 \Pr\nolimits_{G\sim\mathcal G(n,p)}
   \biggl[\sup_H T(G,H)>K(n+pn^2)\biggr]
   &\le \exp(-(\log n)^4).
 \end{aligned}
$$

**Proof.**
Use [exact](#linear::lem::exact) and [mean](#linear::lem::mean) with $\mu=p\binom n2$. Thus the expectation is also bounded by $K(n+p\binom n2)$. $\blacksquare$

---

<a id="linear::thm::template"></a>`thm::template` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost), [model::def::input](model.md#model::def::input)

**Theorem (Two edge probabilities on a fixed graph).**

For every fixed graph $F$ on $[n]$ and every $D/n\le p\le1-D/n$, put

$$
 \mu=p|E(F)|+(1-p)|E(\overline F)|.
$$

The same algorithm with the same outputs satisfies

$$
 \begin{aligned}
 \mathbb E_{G\sim\mathcal G_F(p)}\biggl[\sup_H T(G,H)\biggr]
   &\le K(n+\mu),\\
 \Pr\nolimits_{G\sim\mathcal G_F(p)}
    \biggl[\sup_H T(G,H)>K(n+\mu)\biggr]
   &\le \exp(-(\log n)^4).
 \end{aligned}
$$

More generally these two inequalities hold for independent edge probabilities $p_e\in[D/n,1-D/n]$, with $\mu=\sum_e p_e$ and the corresponding law. Both constants are absolute.

**Proof.**
The edge probabilities are $p$ on the edges of $F$ and $1-p$ on its nonedges. They are independent, giving the stated mean and verifying the hypotheses of [mean](#linear::lem::mean). The same lemma gives the general case directly. $\blacksquare$

---

<a id="linear::cor::sparse"></a>`cor::sparse` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost)

**Corollary (Bounded mean degree and the case of small $p$).**

For fixed $C>0$ under $\mathcal G(n,p)$ with $0\le np\le C$, there is $K_C$ such that for each fixed $a>0$,

$$
   \mathbb E\bigl[(T(G)-K_C n)_+^a\bigr]=o(1)
$$

uniformly. In particular the expected time is $O_c(n)$ for $p\sim c/n$ with any fixed $c>0$, including $c=1$. Under $\mathcal G_F(c/n)$ with fixed $c\ge D$ the expectation is $O_c(n+|E(\overline F)|)$ uniformly in $F$.

**Proof.**
For the first claim use $\mathbb E\bigl[2^m\bigr]\le e^{Cn/2}$, giving $\Pr(m>(C+1)n)\le 2^{-n}$. Take $K_C=K(C+2)$ with $K$ from [excess](#linear::prop::excess). On this exception use [exact](#linear::lem::exact) and otherwise use [excess](#linear::prop::excess). For the second law use $\mu\le |E(\overline F)|+cn/2$ and [template](#linear::thm::template) for large $n$. $\blacksquare$

---

<a id="linear::cor::snapshots"></a>`cor::snapshots` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Corollary (Uniformly chosen sets of pairs).**

Take $n\ge2$ and order all pairs uniformly at random. Include in $G_k$ the edges of $F$ among the first $k$ pairs and the nonedges of $F$ among the remaining pairs. Allow all $k$ if $F=K_n$, and otherwise take $D/n\le k/\binom n2\le 1-D/n$. With $K$ from [excess](#linear::prop::excess) and every fixed $a>0$,

$$
    \mathbb E\left[\max_k
       (T(G_k)-K(n+|E(G_k)|))_+^a\right]=o(1),
$$

with an empty maximum taken as zero. For each allowed $k$ the expectation is $O(n+\mathbb E\bigl[|E(G_k)|\bigr])$ and the explicit tail of [mean](#linear::lem::mean) holds with either observed or mean size, increasing the constant if necessary.

**Proof.**
Take $p=k/\binom n2$. Choose each pair independently with probability $p$ and include the chosen edges of $F$ and the unchosen nonedges of $F$. The number of chosen pairs is binomial and has a mode at $k$ by the ratio of consecutive masses, including the degenerate endpoints by inspection. Its mass there is at least $1/(\binom n2+1)$. Conditioning gives the desired snapshot.
Apply this polynomial factor to the tail of [excess](#linear::prop::excess) and to the bound $\Pr(m>n+2\mu)\le 2^{-n}$ in [mean](#linear::lem::mean). Each pair still has selection probability $p$ after conditioning, so the mean is unchanged. A union bound over $k$ costs another polynomial factor.
Use [exact](#linear::lem::exact) and [budget](model.md#model::lem::budget) as before. The bound concerns separate runs and gives no update time for a changing graph. $\blacksquare$
