---
namespace: linear
imports:
  - components.md
  - kernel.md
  - model.md
  - propagation.md
  - seeds.md
---

# Uniform expected linear time for every edge probability

The algorithm is deterministic. Its use of probability is confined to the analysis. All times start at the original representation<sup>[input](model.md#model::def::input)</sup>.

---

<a id="linear::def::algorithm"></a>`def::algorithm` << [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical), [kernel::def::trial](kernel.md#kernel::def::trial), [propagation::def::steps](propagation.md#propagation::def::steps)

**Definition (Combined algorithm).**
Read $G$, count its edges and build incidence lists. Write $m=|E(G)|$. Use the following ordering procedure, recording the invariant checks on $G$.

1. If the graph has more edges than nonedges, work with the complement. Otherwise work with the input graph. Record this choice.
2. Try the kernel procedure. If it declines at either test, start the second procedure afresh on the same working graph.
3. Return the numbering and sort the original edge list in this numbering.

Output the canonical copy of $G$ and its numbering. Then read $H$ with the cutoffs in [exact_comparison](model.md#model::lem::exact_comparison). On matching counts, run the same procedure on $H$, checking each invariant against the record for $G$. Check the orientation and the outcome before each change of procedure, including the selection flag before a whole-graph fallback. Compare ordered active cell sizes and the component order histograms as in [active](propagation.md#propagation::lem::active). An invariant disagreement rejects immediately. Finally compare the canonical edge lists and return the induced bijection on equality.

---

<a id="linear::lem::exact"></a>`lem::exact` << [def::algorithm](#linear::def::algorithm), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Lemma (Deterministic guarantees).**
The algorithm is exact for all graphs. It requires neither $p$ nor a density promise. Its worst-case cost satisfies $T(G)\le\exp(O(b^j))$.

**Proof.**
If complementation is chosen, scanning and constructing adjacency tables for both directions of the conversion costs $O(n^2)=O(n+m)$ since $2m>\binom n2$. An isomorphism on the copies is an isomorphism on the original graphs. The choice depends only on $n,m$. The original sorted list can also be obtained directly by applying the final permutation to the stored original edge list.

By [completion](kernel.md#kernel::prop::completion) and [active](propagation.md#propagation::lem::active) both successful completions are canonical. A decline is invariant. Equality of the canonical copies gives the asserted witness by [exact_comparison](model.md#model::lem::exact_comparison). After the edge-count check the working edge count is the same on both sides. The preliminary work is linear and the worst-case bound follows from [dense](components.md#components::thm::dense). $\blacksquare$

---

<a id="linear::thm::uniform"></a>`thm::uniform` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Theorem (Uniform linear time with excess moments).**
There is an absolute constant $K$ such that for all sufficiently large $n$,

$$
 \sup_{0\le p\le1}\Pr_{G\sim G(n,p)}
       \{T(G)>K(n+m)\}\le \exp(-\Omega(b^{j+2})).
$$

For the same algorithm and $K$, for every fixed real $a>0$ and $x_+=\max(x,0)$,

$$
 \sup_{0\le p\le1}\mathbb E_{G\sim G(n,p)}
       \big[(T(G)-K(n+m))_+^a\big]=o(1).
$$

In particular, uniformly in $p$,

$$
 \mathbb E_{G\sim G(n,p)}\biggl[\sup_H T(G,H)\biggr]
    \le K\Bigl(n+p\binom n2\Bigr)+o(1).
$$

**Proof.**

1. **A fixed orientation.** For a homogeneous graph with probability $q\le3/4$ consider first the two procedures with no orientation choice. If $nq\le D\ell$, by [sparse](seeds.md#seeds::thm::sparse) the first one accepts outside a negligible event. For $nq\ge D\ell$, even a decline costs linear time, and [dense](components.md#components::thm::dense) bounds the second one outside a negligible event. The time bounds include every presentation. For comparison the tested invariants ensure that the second input either stops early or incurs the same bounds. In particular a full-graph call on the second input requires selection failure on the first as well.

2. **Choosing the orientation.** For $1/4\le p\le3/4$, apply the preceding estimates to $G$ and its complement separately. Both are homogeneous with parameters in this interval. A union bound covers the actual choice. For $p<1/4$ the chance of choosing the complement is $\exp(-\Omega(n^2))$ or smaller. Indeed $\mathbb E[2^m]\le\exp(\binom n2/4)$, so Markov's inequality at half the possible edge count gives the bound. For $p>3/4$ use the same calculation for missing edges, allowing equality.

   Thus outside a negligible event the work in the chosen orientation is at most $O(n+m)$. Reading and restoring the original graph costs $O(n+m)$. No law is assumed for a graph conditioned on having been selected. This gives the probability estimate with an absolute $K$.

3. **Paying on the exceptional event.** For each fixed $a$, the $a$-th power of the worst-case bound in [exact](#linear::lem::exact) is at most $\exp(O_a(b^j))$. Its product with the probability estimate tends to zero uniformly by [budget](model.md#model::lem::budget). This gives the excess bound. Taking $a=1$ and $\mathbb E m=p\binom n2$ gives the expectation. $\blacksquare$

---

<a id="linear::cor::joint"></a>`cor::joint` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::input](model.md#model::def::input), [model::def::cost](model.md#model::def::cost)

**Corollary (A single run producing both outputs).**
Given only the raw lists of $G,H$, a single deterministic algorithm always outputs a canonical copy of $G$ and its numbering, and either gives an isomorphism from $G$ to $H$ or reports that none exists. For an absolute constant $C$, all $n\ge1$ and all $p\in[0,1]$,

$$
 \begin{aligned}
   \mathbb E_{G\sim G(n,p)}\biggl[\sup_H T(G,H)\biggr]
       &\le C(n+pn^2),\\
   \Pr\nolimits_{G\sim G(n,p)}\biggl[\sup_H T(G,H)>C(n+pn^2)\biggr]
       &\le \exp\bigl(-(\log n)^4\bigr).
 \end{aligned}
$$

**Proof.**
By [exact](#linear::lem::exact) the algorithm is correct without knowing $p$. It outputs the canonical graph and numbering of $G$ before any possible rejection of $H$. By [uniform](#linear::thm::uniform) the expectation bound holds for $C=2K$ and all sufficiently large $n$. For the probability bound, independence gives

$$
 \mathbb E_{G\sim G(n,p)}\bigl[2^m\bigr]
       =(1+p)^{\binom n2}\le e^{pn^2/2}\le 2^{pn^2}.
$$

Thus $\Pr(m>n+pn^2)\le 2^{-n}$. Otherwise $n+m\le 2(n+pn^2)$, so [uniform](#linear::thm::uniform) gives

$$
 \Pr\nolimits_{G\sim G(n,p)}\biggl[\sup_H T(G,H)>2K(n+pn^2)\biggr]
       \le 2^{-n}+\exp(-\Omega(b^{j+2}))
       \le \exp\bigl(-(\log n)^4\bigr).
$$

By [scales](model.md#model::def::scales), $b\ge\log n$ and $j\ge3$. Thus each summand is at most $\tfrac12\exp(-(\log n)^4)$ for all sufficiently large $n$, uniformly in $p$. Increasing $C$ to cover the worst running time at the finitely many remaining positive orders gives both bounds with the same constant. $\blacksquare$

---

<a id="linear::cor::sparse"></a>`cor::sparse` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost)

**Corollary (Fixed upper bound on the mean degree).**
For every fixed $C>0$, with $K_C=K(C+2)$ from [uniform](#linear::thm::uniform), the same algorithm satisfies for each fixed $a>0$

$$
   \sup_{0\le p\le C/n}
   \mathbb E[(T(G)-K_C n)_+^a]=o(1).
$$

In particular $\mathbb E_{G\sim G(n,p)}\bigl[\sup_H T(G,H)\bigr]=O_c(n)$ whenever $p\sim c/n$ for fixed $c>0$, including $c=1$.

**Proof.**
Since $\mathbb E[2^{m}]\le e^{Cn/2}$, we have $\Pr(m>(C+1)n)\le\exp(-\Omega_C(n))$. When $m\le(C+1)n$, the excess above $K_C n$ is bounded by the excess in [uniform](#linear::thm::uniform). On the complement use the deterministic bound from [exact](#linear::lem::exact). If $p\sim c/n$ take $C=2c$ for all large $n$. $\blacksquare$

---

<a id="linear::cor::snapshots"></a>`cor::snapshots` << [def::algorithm](#linear::def::algorithm), [model::def::laws](model.md#model::def::laws), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Corollary (Every fixed edge count and all snapshots).**
Order the $\binom n2$ possible edges uniformly at random and let $G_m$ contain the first $m$ of them. With $K$ from [uniform](#linear::thm::uniform) and fixed $a>0$,

$$
    \mathbb E\left[\max_{0\le m\le\binom n2}
                 (T(G_m)-K(n+m))_+^a\right]=o(1).
$$

In particular the excess bound holds uniformly for $G(n,m)$ over all $0\le m\le\binom n2$.

**Proof.**
For $n\ge2$ put $p=m/\binom n2$. The binomial edge count has a mode at $m$, by the ratio of consecutive masses, including the degenerate endpoints by direct inspection. Hence its mass there is at least $1/(\binom n2+1)$. Conditioning on this count gives the law of $G_m$. Conditioning in [uniform](#linear::thm::uniform) thus costs at most a quadratic factor in $n$. A union bound over all counts costs another such factor. Multiply by the uniform worst-case bound raised to $a$ as in [exact](#linear::lem::exact) and use [budget](model.md#model::lem::budget). This asserts a bound for separate runs on snapshots. It gives no time bound for incremental updates. $\blacksquare$
