---
namespace: components
imports:
  - model.md
  - records.md
  - anchors.md
  - refinement.md
  - disparity.md
  - isolation.md
---

# Removing small components in successive phases

---

<a id="components::def::phases"></a>`def::phases` << [model::def::canonical](model.md#model::def::canonical), [refinement::def::thin](refinement.md#refinement::def::thin), [refinement::def::cut](refinement.md#refinement::def::cut)

**Definition (Ordering a colored graph).**

Start with the colored graph $J$ returned by [sides](anchors.md#anchors::def::sides), or any vertex-colored simple graph with compact ordered colors. Keep all vertices active initially. Carry out the following operations.

1. Run three counting rounds in $J$, obtaining a partition $P$. Compute $A=\operatorname{Thin}(J,P)$ and keep $P^{++}$. From now on $A$ is fixed.
2. With $t=1,2,4,\ldots$ apply $\operatorname{Cut}$ on the active restriction of $A$ using current colors. Call the result $E$ and keep its last colors. Append a canonical order of all components of $E$ of order at most $2t$, using [pieces](records.md#records::lem::pieces). Remove their vertices.
3. Restrict $A$ and the colors to the survivors, compressing colors in their previous order. End when no vertices remain.

The cut matrix is temporary. Test the active order and number of ones in the restricted $A$ before each phase. Compare the entire component order histogram in $E$ before any component calls. Also compare the initial order of $J$ and edge count before starting.

---

<a id="components::lem::order"></a>`lem::order` << [def::phases](#components::def::phases), [model::def::scales](model.md#model::def::scales), [model::def::cost](model.md#model::def::cost)

**Lemma (Canonical order and comparison cost).**

The ordering is canonical. If a phase starts with $u$ active points and $h$ entries equal to one in the restriction of $A$, its cost on either input subject to the tests is bounded by

$$
       O(t(u+h))+\sum_{X\text{ removed}}f(|X|),
$$

with sizes taken from the first input. The cost before the phases is $O(n+|E(J)|)$. The worst-case total cost is $\exp(O(b^j))$.

**Proof.**
In each phase the removed set is invariant. Its canonical record preserves the matrix $E$ on the removed set and the last colors there, by [pieces](records.md#records::lem::pieces). Every later color determines each of its earlier colors within this computation.
Thus on isomorphic inputs, after recursively ordering the survivors, the combined orders agree on all the last colors and the whole of $E$, since no ones cross the boundary. The change between $E$ and the input restriction of $A$ is constant on every pair of last colors by [cut](refinement.md#refinement::lem::cut) and is preserved by isomorphisms.
This gives the same labeled $A$ and the initial colors of the phase. The recursion ends for $2t\ge u$. Undo the initial block changes of [thin](refinement.md#refinement::lem::thin) by the same argument.

Use [monotone](refinement.md#refinement::lem::monotone), [thin](refinement.md#refinement::lem::thin) and [cut](refinement.md#refinement::lem::cut). The number of ones in $E$ is $O(u+h)$ by the construction. Rebuild the restricted lists, compress the ranks and test by counting passes on the current domain.
Checking the next active counts uses values stored during the preceding restriction. Histograms agree before general calls can be made on the second input. A test failure ends the comparison, so the bound uses the first input throughout. There are $O(1+\log n)$ phases with $O(n)$ maximum parameter, and at most $n$ component calls.
Apply [relations](model.md#model::lem::relations). $\blacksquare$

---

<a id="components::lem::simulate"></a>`lem::simulate` << [def::phases](#components::def::phases), [refinement::def::blocks](refinement.md#refinement::def::blocks)

**Lemma (Rounds on the remaining vertices).**

At every point during the phases, the active colors refine the restriction of the colors from the same cumulative number of counting rounds on all of $A$ from $P^{++}$.

**Proof.**
Just after a removal, every active color has constant adjacency in $A$ to each removed point. Indeed $E$ is zero across the boundary, and the change is constant on last colors. Restricting and splitting the active cells preserves this assertion for all previously removed points.
By induction, for any full color class the active part is a union of current cells and the omitted contribution is fixed within each current cell. The next counts thus simulate the full round by [monotone](refinement.md#refinement::lem::monotone). $\blacksquare$

---

<a id="components::lem::active"></a>`lem::active` << [def::phases](#components::def::phases), [disparity::def::weights](disparity.md#disparity::def::weights), [disparity::def::rows](disparity.md#disparity::def::rows), [isolation::def::parts](isolation.md#isolation::def::parts), [isolation::def::explore](isolation.md#isolation::def::explore), [anchors::def::marks](anchors.md#anchors::def::marks)

**Lemma (Weight remaining after each phase).**

Fix $a>0$. With probability at least $1-e^{-\Omega(L)}$ over the four samples, simultaneously for all initial colorings of $J$ respecting them and all phases, the set $V_t$ remaining after parameter $t$ satisfies

$$
            \sum_{x\in V_t}(1+d_A(x)) \le K_a w/f_a(t).
$$

Here degrees are measured in the fixed $A$ on all of $J$.

**Proof.**

1. **Comparison with the reference matrix.** After two rounds in $J$, actual colors refine $Q_0$, since degrees are known after one round and all marked points are already singletons. After three rounds $P$ refines $Q_1$. The two further rounds of [thin](refinement.md#refinement::lem::thin) give $P^{++}$ refining $Q_1^{++}$.
   Adjacency in $J$ to each point of $M_3$ is already recorded by the first round. The block changes between $J$ and $B$ on $Q_1^{++}$ now determine the same adjacency in $B$. Thus $P^{++}$ refines $Q_*$ and individualizes $M_4$.

   In particular $A$ and $B$ differ by block changes on $P^{++}$. By [up](disparity.md#disparity::lem::up) and [thin](refinement.md#refinement::lem::thin),

   $$
             \sum_x(1+d_A(x))^2=O(w).
   $$

   These conclusions hold for every respecting coloring, although $B$ and its defining colors are chosen without the last two samples.

2. **Exceptional vertices.** Set $g=f_{8(a+1)}$ and $T_t=\bigcup_{C\in\mathcal C:\lambda_C>t}C$. Take the coefficients in [third](isolation.md#isolation::lem::third), [fourth](isolation.md#isolation::lem::fourth) and [up](disparity.md#disparity::lem::up) large enough. Outside the stated error,

   $$
       |\{x:b_x>t\}|+|T_t|=O(w/g(t))
   $$

   for every $t$, since $|C|\le\lambda_C$. Both $T_t$ and $U$ restrict to unions of active cells.

3. **What can remain.** For $C\in\mathcal C$ with $\lambda_C\le t$, use [boundary](isolation.md#isolation::lem::boundary) on $B$ and simulate by [simulate](#components::lem::simulate) and [monotone](refinement.md#refinement::lem::monotone). At the first snapshot the active part of $W_C$ has a homogeneous boundary in $A$ on current cells.
   All those crossing blocks are zero in $E$ by [cut](refinement.md#refinement::lem::cut). Its size is at most $t$, so all its remaining points leave in this phase.

   For an active point of $U$ with $b_x\le t$, restriction can only shrink its component of $B[U]$. By [small](refinement.md#refinement::lem::small) its component of $E$ induced on active points of $U$ has order at most $2t$.
   For any of its vertices to survive, this entire induced component must have an edge to $T_t$ in $E$, since a component meeting $T\setminus T_t$ leaves. Use the crossing bound of [cut](refinement.md#refinement::lem::cut) at the union $T_t$ of starting cells, intersected with the active domain. Hence

   $$
    \begin{aligned}
    |V_t|&\le|\{x:b_x>t\}|+|T_t|+4t\sum_{x\in T_t}d_A(x)\\
         &=O\bigl(w(1+t)g(t)^{-1/2}\bigr)
    \end{aligned}
   $$

   by Cauchy–Schwarz and the square sum. A second application bounds the remaining weight by $O(\sqrt{|V_t|w})\le K_a w/f_a(t)$. The same events give all phases, without further sampling. $\blacksquare$

---

<a id="components::prop::marked"></a>`prop::marked` << [def::phases](#components::def::phases), [disparity::def::weights](disparity.md#disparity::def::weights), [anchors::def::marks](anchors.md#anchors::def::marks), [model::def::scales](model.md#model::def::scales)

**Proposition (Linear work under the four samples).**

For every fixed $J$ on at most $n$ points, except with probability $e^{-\Omega(L)}$, the deterministic cost bound of [order](#components::lem::order) summed over all phases is $O(w)$ simultaneously for all respecting colorings.

**Proof.**
The first phase has linear weight and constant size limit. At $t\ge2$, the starting $u+h$ is bounded by the weight left at $t/2$. The general calls together cost at most $u f(2t)$. Use [active](#components::lem::active) for a fixed $a$ large enough that

$$
                 \sum_{t=2,4,8,\ldots}\frac{t+f(2t)}{f_a(t/2)}<\infty.
$$

This is possible by the common exponent $j$. The constants depend only on the fixed exact algorithm. $\blacksquare$

---

<a id="components::thm::independent"></a>`thm::independent` << [def::phases](#components::def::phases), [anchors::def::sides](anchors.md#anchors::def::sides), [model::def::laws](model.md#model::def::laws), [model::def::scales](model.md#model::def::scales)

**Theorem (Independent edges with a lower bound on both outcomes).**

Suppose all edge indicators are independent and $D/n\le p_e\le 1-D/n$ with the sufficiently large absolute constant $D$ of [sides](anchors.md#anchors::def::sides). Try that naming procedure. If it declines, canonize the entire input exactly. Otherwise order first the named points $K$ in their name order and then $J$ by [phases](#components::def::phases).
The result is always canonical. The time, including comparison subject to the same tests, is $O(n+m)$ except with negligible probability. The deterministic worst-case time is $\exp(O(b^j))$.

**Proof.**
First check orders and edge counts as in [exact_comparison](model.md#model::lem::exact_comparison), after completing the first input. The names and the decline flag are invariant. Adjacency to the ordered $K$ is part of the initial colors of $J$.
Thus [order](#components::lem::order) gives a canonical output on success and [relations](model.md#model::lem::relations) covers decline. Compare the decline flag before any whole-input exact call on the second input. On success the tests in [phases](#components::def::phases) transfer the deterministic cost bound of the first input to the second.
Use [transfer](anchors.md#anchors::prop::transfer) with the property in [marked](#components::prop::marked), since $w\le n+m$. Each orientation of a fixed graph is considered separately when this result is used. $\blacksquare$
