---
namespace: pairing
imports:
  - kernel.md
  - model.md
---

# Short cycles in the suppressed core

We need a bound on how many kernel vertices see a cycle at short range. The bound has to hold uniformly as the core emerges and grows. We do not need to locate the transition or estimate the typical size of the core.

---

<a id="pairing::def::range"></a>`def::range` << [model::def::laws](model.md#model::def::laws), [model::def::scales](model.md#model::def::scales)

**Definition (Sparse range).**
Fix any constant $D\ge1$. The sparse range is $0\le np\le D$. Its middle part is $1/16\le np\le D$. All estimates below concern the homogeneous law in [laws](model.md#model::def::laws).

---

<a id="pairing::lem::small"></a>`lem::small` << [def::range](#pairing::def::range), [kernel::def::trial](kernel.md#kernel::def::trial), [model::def::scales](model.md#model::def::scales)

**Lemma (Small cores and degrees).**
The following conclusions hold outside negligible events, in their respective ranges.

1. For $0\le np\le 1/16$ the kernel procedure accepts.
2. Throughout the sparse range the maximum degree of the whole graph is at most $L$.

**Proof.**

1. **Few edges.** By [decomposition](kernel.md#kernel::lem::decomposition), a core of size $a$ spans at least $a$ edges. The probability of one with at least $L$ vertices is at most

   $$
     \sum_{a=L}^n \binom na \binom{\binom a2}a p^a
       \le \sum_{a=L}^{\infty}(e^2np/2)^a
       \le \exp(-\Omega(L))
   $$

   where the last expression is an upper bound, including when $p=0$. When the core has size at most $L$, the first test has left side at most $L(1+L)^{3r+2}=\exp(O(\ell^3))=n^{o(1)}$. Also $u\le L\le U_*$ for large $n$, by [seeds](kernel.md#kernel::def::seeds).

2. **Degree bound.** A union bound and [tails](model.md#model::lem::tails) give probability at most $n(eD/L)^L$ for a violation. This is negligible. $\blacksquare$

---

<a id="pairing::lem::uniform"></a>`lem::uniform` << [def::range](#pairing::def::range), [kernel::def::core](kernel.md#kernel::def::core)

**Lemma (Conditional law of the core).**
Conditional on the exact vertex set $C$ of the $2$-core and the degrees inside $C$, its internal simple graph is uniform over the realizations of that degree sequence.

**Proof.**
Every such realization gives internal minimum degree at least two when $C$ is nonempty. By [decomposition](kernel.md#kernel::lem::decomposition) the outside graph must be a forest with at most one attachment per component. Conversely any such exterior peels completely while the vertices of $C$ remain.
The conditions on the exterior are therefore identical for every realization. All realizations contain the same number of edges and have the same probability. $\blacksquare$

---

<a id="pairing::lem::simple"></a>`lem::simple` << [model::def::scales](model.md#model::def::scales)

**Lemma (Cost of requiring simplicity).**
Suppose a degree sequence on at most $n$ vertices has maximum degree at most $L$ and an even sum $M>3L^4$. At each vertex create as many distinct half-edges as its degree. In a uniform perfect matching of all half-edges, the probability of obtaining a simple graph is at least $\exp(-O(L^2\log n))$. Given simplicity the graph is uniform over simple realizations.

**Proof.**
Let $d_v$ be the degrees. Count each loop and each unordered pair of parallel nonloop edges as one defect. The respective expected counts are bounded by

$$
 \frac{\sum_v\binom{d_v}2}{M-1}=O(L),\qquad
 \frac{2\sum_{v<w}\binom{d_v}2\binom{d_w}2}{(M-1)(M-3)}
      = O(L^2).
$$

By Markov's inequality at least half of all pairings have at most $c_0L^2$ defects for some constant $c_0$. Fix one of them. While a defect remains, choose an offending edge $xy$, possibly with $x=y$. Choose a nonloop edge $ab$ with both endpoints outside the closed neighborhoods of $x$ and $y$. At most $O(L^2)$ edges meet these neighborhoods and there are at most $c_0L^2$ loops. The size assumption guarantees an available edge for large $n$.

Re-pair those four half-edges to make edges $xa,yb$. The new edges are distinct, neither creates a defect and at least one defect disappears. The process terminates after at most $c_0L^2$ steps. From a fixed simple pairing, an inverse step has at most $O(M^2)$ choices.
Recording the number of steps and the choices bounds the number of preimages by $M^{O(L^2)}$. This gives the asserted probability since $M\le nL$. Each simple realization is produced by exactly $\prod_v d_v!$ pairings, proving uniformity. $\blacksquare$

---

<a id="pairing::lem::cycles"></a>`lem::cycles` << [kernel::def::core](kernel.md#kernel::def::core), [model::def::scales](model.md#model::def::scales)

**Lemma (Disjoint cycles before conditioning).**
Start with a uniform pairing for the internal degrees of the core, all at most $L$. Let $h>0$ be the total number of half-edges at branch vertices. After suppressing degree-two chains, the probability of $t$ vertex-disjoint cycles of lengths at most $q$, for integers $q,t\ge1$, is at most

$$
    \frac{(q(3L)^q)^t}{t!}.
$$

A loop counts as a cycle of length one and a double edge as one of length two.

**Proof.**
Following each branch half-edge through any degree-two vertices induces a perfect matching of the branch half-edges. Pure degree-two cycles involve none of them. The law is invariant under every permutation of the $h$ branch half-edges, so the matching is uniform.

For a fixed ordered list of $t$ lengths of sum $w$, disjointness requires $w\le h/3$. To specify a possible cycle at each listed position, choose the ordered incoming and outgoing half-edges at each of its vertices. There are at most $(hL)^w$ choices, since the sum of $d_v(d_v-1)$ over branch vertices is at most $hL$. A compatible choice requires $w$ disjoint matched pairs. Its probability is

$$
 \prod_{i=0}^{w-1}\frac{1}{h-2i-1}\le (3/h)^w .
$$

There are at most $q^t$ length lists and $w\le qt$. Each family of $t$ disjoint cycles contributes at least $t!$ ordered descriptions. Dividing the expected number of descriptions by $t!$ proves the bound. $\blacksquare$

---

<a id="pairing::prop::balls"></a>`prop::balls` << [def::range](#pairing::def::range), [kernel::def::seeds](kernel.md#kernel::def::seeds), [model::def::scales](model.md#model::def::scales)

**Proposition (Few centers near cycles).**
In the middle part of the sparse range, except with negligible probability, at most $\exp(O(\ell^9))$ branch vertices have a radius-$4R$ ball in the kernel that is not a tree.

**Proof.**

1. **Uniform estimate.** By [small](#pairing::lem::small) we may discard the event that an internal degree exceeds $L$. Condition as in [uniform](#pairing::lem::uniform), with no further restrictions on external edges. At most $L^4$ branch vertices already give the claim. Otherwise $M>3L^4$. Apply [cycles](#pairing::lem::cycles) with

   $$
       q=8R+1,\qquad t=\lceil\exp(C_0\ell^9)\rceil .
   $$

   Since $\log(q(3L)^q)=O(\ell^9)$, choose $C_0$ large enough that $t!\ge(t/e)^t$ makes the bound at most $\exp(-\Omega(t\ell^9))$. By [simple](#pairing::lem::simple) conditioning the original core pairing on simplicity costs at most $\exp(O(L^2\log n))$. Here $L^2\log n$ and $b^{j+2}$ are $\exp(O(\ell))$, so the resulting bound is negligible uniformly over the sequences.

2. **Covering the bad centers.** A nontree ball of radius $4R$ has a breadth-first tree with an extra edge, giving a cycle of length at most $q$. A maximal disjoint family of such short cycles meets every short cycle in the kernel. Each bad center lies within distance $4R$ of some vertex of a selected cycle. Outside the exceptional event the union of these neighborhoods has at most

   $$
        tq(1+L)^{4R+1}=\exp(O(\ell^9))
   $$

   vertices. Averaging over the conditional laws proves the assertion. $\blacksquare$
