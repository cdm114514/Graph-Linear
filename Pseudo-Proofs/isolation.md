---
namespace: isolation
imports:
  - model.md
  - anchors.md
  - refinement.md
  - disparity.md
---

# Components and isolated sets under the last two samples

---

<a id="isolation::def::parts"></a>`def::parts` << [disparity::def::rows](disparity.md#disparity::def::rows), [disparity::def::weights](disparity.md#disparity::def::weights), [refinement::def::blocks](refinement.md#refinement::def::blocks), [anchors::def::marks](anchors.md#anchors::def::marks)

**Definition (Splitting according to the third sample).**

Fix $J,M_1,M_2$ and thus the reference matrix. Refine $Q_1^{++}$ on $J$ by giving the vertices of $M_3$ distinct singleton colors and recording adjacency to each of them in $B$. Call the result $Q_*$. Put

$$
 T=M_3\cup N_B(M_3),\qquad U=V(J)\setminus T,\qquad
 \mathcal C=\{C\in Q_*: C\subseteq T\}.
$$

Both $T,U$ are unions of cells. For $x\in U$ write $b_x$ for the order of its component in $B[U]$, taking $b_x=0$ elsewhere.

---

<a id="isolation::lem::third"></a>`lem::third` << [def::parts](#isolation::def::parts), [disparity::def::weights](disparity.md#disparity::def::weights)

**Lemma (Sizes on both sides).**

Fix $a>0$ and assume [up](disparity.md#disparity::lem::up) for a sufficiently large coefficient depending on $a$. Every realization gives $\max_{C\in\mathcal C}|C|\le 1+8L$ and

$$
           \sum_{C\in\mathcal C}|C| f_a(|C|)=O_a(w).
$$

Except with probability $e^{-\Omega(L)}$,

$$
              \max_x b_x\le L,\qquad
              \sum_x f_a(b_x)=O_a(n).
$$

**Proof.**
Each nonsingleton in $\mathcal C$ lies in the neighborhood of some one mark. Assign it to such a mark. The disjoint cells assigned to a mark $v$ cost at most $d_B(v)f_a(d_B(v))$ together. Apply [up](disparity.md#disparity::lem::up) with a larger coefficient.

For the other bound start at $x$ and query its mark. Queue each newly discovered miss once. At a queued vertex, skip it if it has a known marked neighbor. Otherwise query fresh neighbors in a fixed order until a mark is found or none remain. If $x\in U$, the search reaches every point of its component, even though it may also queue points outside $U$.

After a missed start, each new mark stops work at a different queued vertex. In any prefix at least half the queries are therefore misses. For $b_x\ge r\ge2$ the search must make at least $r$ queries. Each fresh choice has miss probability $\rho$ given its history, so

$$
                 \Pr(b_x\ge r)\le (2\sqrt{\rho})^r .
$$

This gives the maximum and the expected sum. Temporarily assign zero cost to components larger than $L$. Changing a mark affects membership in $U$ for at most $1+\Delta(B)$ points. Adding or deleting one vertex affects at most $1+\Delta(B)$ components before and after the change.
Thus the cost changes by $O((1+\Delta(B))^2 L f_a(L))=n^{o(1)}$, including the constant cost outside $U$. By [differences](model.md#model::lem::differences) an excess of $n$ costs at most $\exp(-n^{1-o(1)})$. Remove the truncation on the maximum event. $\blacksquare$

---

<a id="isolation::def::explore"></a>`def::explore` << [def::parts](#isolation::def::parts), [refinement::def::blocks](refinement.md#refinement::def::blocks)

**Definition (An exploration for a single cell).**

Fix $C\in\mathcal C$. Start with $W=C$ and partition $Q_*$. Use $B$ throughout. An exterior point splits an inside cell if it has a positive but nonfull number of neighbors in it. Always use a fixed order to choose among available queries.

1. If some unqueried exterior point splits an inside cell, query its membership in $M_4$. On a hit give it a singleton color and split all cells by adjacency to it. On a miss leave the colors unchanged. Restart at step 1.
2. If exterior splitters remain, add all of them to $W$, run a full counting round and restart at step 1.
3. Otherwise run a final counting round and stop.

Write $r_C$ for the number of queries, $W_C$ for the final set and $\lambda_C=|C|+2r_C+2$. The proof uses a separate exploration for each starting cell, all with the same fourth sample.

---

<a id="isolation::lem::boundary"></a>`lem::boundary` << [def::parts](#isolation::def::parts), [def::explore](#isolation::def::explore), [refinement::def::blocks](refinement.md#refinement::def::blocks)

**Lemma (Homogeneous boundary).**

Starting with $Q_*$ and all $M_4$ vertices individualized, after $\lambda_C$ rounds on $B$ the set $W_C\supseteq C$ is a union of cells, $|W_C|\le\lambda_C$, and every pair of cells across its boundary is full or empty. The same holds for any finer partition.

**Proof.**
The exploration always has $W$ a union of cells. In step 2 the new color identifies a partial count into an old inside cell, and hence the points added. A hit in step 1 cannot split any future inside cell. In fact it separates all vertices by adjacency to that point. All additions are therefore previously queried misses. In step 3 each exterior point is complete or anticomplete to every old inside cell and its new color determines which.

Each hit reduces $|W|$ minus the number of cells inside by at least one. Only the additions increase this nonnegative quantity, by at most one per added point. This proves termination and the size bound. Each step 2 consumes at least one new miss, so the number of rounds and hits combined is at most $\lambda_C$.
Starting with every fourth mark individualized, a counting round simulates a hit or a full round by [monotone](refinement.md#refinement::lem::monotone). This gives the assertion. $\blacksquare$

---

<a id="isolation::lem::fourth"></a>`lem::fourth` << [def::parts](#isolation::def::parts), [def::explore](#isolation::def::explore), [disparity::def::weights](disparity.md#disparity::def::weights)

**Lemma (Total cost of the explorations).**

Fix $a>0$. Condition on any first three samples in [parts](#isolation::def::parts) with $\Delta(B)\le8L$ and the cell bounds of [third](#isolation::lem::third) for a sufficiently large coefficient depending on $a$. Except with probability $e^{-\Omega(L)}$,

$$
       \max_{C\in\mathcal C}\lambda_C\le60L,\qquad
       \sum_{C\in\mathcal C}\lambda_C f_a(\lambda_C)=O_a(w).
$$

**Proof.**
For $r\ge2|C|$ the first $r$ queries, if made, contain at least $r/4$ misses by the nonnegative quantity in [boundary](#isolation::lem::boundary). Thus

$$
     \Pr(r_C\ge r)\le (2\rho^{1/4})^r .
$$

The base is below one. By [third](#isolation::lem::third) and a union bound, all $r_C\le20L$ except with the stated probability. This gives the maximum. For $r_C<2|C|$ use $\lambda_C\le 5|C|+2$ and for the rest sum the exponential tail. Thus the expected cost for $C$ is $O_a(1+|C|f_a(5|C|+2))$. Apply [third](#isolation::lem::third) with a larger coefficient.

For concentration let $R=\lceil\sqrt{\ln(n+2)}\rceil$ and $s=60L$. Charge $s f_a(s)$ if $|C|>R/2$ or $r_C\ge R$, and the actual cost otherwise. The expected extra charge for small cells is at most

$$
          n s f_a(s)(2\rho^{1/4})^R=o(n).
$$

For large cells use $s f_a(s)\le f_{a'}(R/2)$ for a sufficiently large fixed $a'$. Indeed $\log(s+2)/\log(R/2+2)$ stays bounded. Thus [third](#isolation::lem::third) bounds their charges by $O_a(w)$ as well.

Only the first $R$ queries matter. They lie within distance $R+1$ of $C$ since every queried point meets $W$ and all additions were queried earlier. All other data used in the choice are fixed. As the starting cells are disjoint, changing one mark affects charges of at most $(2+\Delta(B))^{R+2}=n^{o(1)}$ cells.
Each charge is at most $s f_a(s)=n^{o(1)}$ for large $n$. Apply [differences](model.md#model::lem::differences) at excess $n$. On the maximum event actual costs do not exceed the charges. $\blacksquare$
