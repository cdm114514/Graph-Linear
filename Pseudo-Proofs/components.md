---
namespace: components
imports:
  - model.md
  - propagation.md
  - refinement.md
---

# Paying for the remaining connected components

An estimate on the order of the largest component alone would allow too much time for the many small components. Instead we bound the number at each size.

---

<a id="components::lem::witnesses"></a>`lem::witnesses` << [propagation::def::exterior](propagation.md#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (Many components of one size).**
In the intermediate range, let $a,t$ be positive integers with $ta\le n/b^4$. With $\alpha=1/16$, the probability that $G[U]$ has at least $t$ components of order $a$ is at most

$$
             \frac{(n e^{-\alpha a np})^t}{t!}.
$$

**Proof.**
For any such component all its edges to the rest of the graph go to $B$. Each such edge was present when the exterior endpoint was peeled. Thus fewer than $ka$ edges leave the component. In particular the union of the $t$ components has fewer than $kta$ outgoing edges.

For fixed disjoint candidate sets of size $a$, require a spanning tree in each and the preceding cut condition on their union. The cut edges and the prescribed tree edges are independent under the original graph law. By [cut](propagation.md#propagation::lem::cut) the cut event costs at most $e^{-ta np/8}$. A tree on each set can be specified by rooting it at the least vertex and giving a parent to every other vertex, at most $a^{a-1}$ choices including the empty tree for $a=1$. Counting unordered collections of the sets, the probability is at most

$$
 \frac{1}{t!}\left(\binom na a^{a-1}p^{a-1}e^{-a np/8}\right)^t .
$$

Using $\binom na\le(en/a)^a$ bounds the factor before the exponential within parentheses by $n(enp)^a$ for $np\ge1$. Since $\log(enp)=o(np)$ uniformly here, the result follows. Only the necessary conditions on fixed sets were used. $\blacksquare$

---

<a id="components::lem::aggregate"></a>`lem::aggregate` << [propagation::def::exterior](propagation.md#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (Sum of exterior costs).**
In the intermediate range, except with negligible probability, each component of $G[U]$ has order at most $L$ and

$$
 \sum_{T\ \mathrm{component\ of}\ G[U]} |T| f(|T|)=o(n).
$$

**Proof.**
Discard the exceptional event from [outside](propagation.md#propagation::lem::outside). In the remaining cases $|U|\le n/b^4$. Apply [witnesses](#components::lem::witnesses) with $t=1$ and sum over $a>L$ up to this bound. The result is negligible.

For $1\le a\le L$ put $t_a=\lceil n e^{-\alpha a np/2}\rceil+L$, with $\alpha=1/16$. If $a t_a>n/b^4$ the exterior size already rules out that many components. Otherwise [witnesses](#components::lem::witnesses) and $t!\ge(t/e)^t$ bound the probability of having at least $t_a$ components of order $a$ by

$$
   \left(\frac{e n e^{-\alpha a np}}{t_a}\right)^{t_a}
      \le \exp(-\alpha a np\, t_a/4).
$$

Here $np\to\infty$ and $t_a\ge L$, so the sum over $a$ is negligible. On the simultaneous good event the desired sum is at most

$$
      n\sum_{a=1}^{L} a f(a)e^{-\alpha a np/2}
                    +(L+1)L^2 f(L).
$$

The constant $F=\sup_{a\ge1}\ln f(a)/a$ is finite by the form of $f$. The series is bounded by $\sum_{a\ge1}a e^{-(\alpha np/2-F)a}=o(1)$. The remaining term is $n^{o(1)}$ by [budget](model.md#model::lem::budget). $\blacksquare$

---

<a id="components::lem::residual"></a>`lem::residual` << [propagation::def::steps](propagation.md#propagation::def::steps), [propagation::def::exterior](propagation.md#propagation::def::exterior), [model::def::scales](model.md#model::def::scales)

**Lemma (Cost of the actual residual components).**
In the intermediate range and on successful selection the following bound holds outside a negligible event.

$$
        \sum_{T\ \mathrm{component\ of}\ G[S]} f(|T|)=o(n).
$$

**Proof.**
Apply [half](propagation.md#propagation::lem::half), [outside](propagation.md#propagation::lem::outside) and [aggregate](#components::lem::aggregate). Components of $G[S]$ avoiding $S\setminus U$ lie inside components of $G[U]$. Within one exterior component of order $a$ there are at most $a$ of them, each costing at most $f(a)$. The sum is covered by [aggregate](#components::lem::aggregate).

Only $L$ exceptional vertices in $S\setminus U$ are possible. Each has degree at most $L$, and each component of $G[U]$ touched by such a vertex has order at most $L$. Thus the union of all remaining residual components has at most $L+L^3$ vertices. Their cost is at most $(L+L^3)f(L+L^3)=n^{o(1)}$ by [budget](model.md#model::lem::budget). $\blacksquare$

---

<a id="components::thm::dense"></a>`thm::dense` << [propagation::def::steps](propagation.md#propagation::def::steps), [propagation::def::range](propagation.md#propagation::def::range), [model::def::cost](model.md#model::def::cost), [model::def::scales](model.md#model::def::scales)

**Theorem (Linear cost in the second range).**
For $G\sim G(n,p)$ with $D\ell\le np$ and $p\le3/4$, the second procedure has cost $O(n+m)$ except with negligible probability. This includes comparison with any second graph, using the invariant checks. Its worst-case cost for every input of order $n$ is at most $\exp(O(b^j))$.

**Proof.**
By [selection](refinement.md#refinement::thm::selection) and the edge bound in [range](propagation.md#propagation::def::range), selection succeeds and the cost $O(n\ell+m)$ from [cost](refinement.md#refinement::lem::cost) is $O(n+m)$ outside a negligible event. In the high range [high](propagation.md#propagation::lem::high) bounds the active sum by $O(n)$ and the component costs by $L f(L)=n^{o(1)}$. In the intermediate range use [half](propagation.md#propagation::lem::half) and [residual](#components::lem::residual). Apply [active](propagation.md#propagation::lem::active) to both inputs, checking active sizes and the histogram of final component orders before paying the corresponding costs. A failure on the second graph alone gives immediate rejection.

On worst-case inputs there are at most $n$ component calls or one whole-graph call per input, each bounded by $f(n)$. All other work is polynomial. This proves the worst-case bound. $\blacksquare$
