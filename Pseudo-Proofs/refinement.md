---
namespace: refinement
imports:
  - model.md
  - records.md
---

# Refinement and changes of dense blocks

---

<a id="refinement::def::blocks"></a>`def::blocks` << [model::def::canonical](model.md#model::def::canonical)

**Definition (Counting and block changes).**
For an ordered partition $Q$ write $Q(x)$ for the cell of $x$. Throughout, finer allows equality. For a symmetric zero-one matrix $J$ write $N_J(x)$ for the support of row $x$ and $d_J(x)$ for its size. Auxiliary matrices may have diagonal entries. A loop counts once and has no effect on connectivity.
A round of refinement ranks the old color together with the multiset of neighbor colors. Denote the resulting partition by $Q^+$ and the next one by $Q^{++}$ when the matrix is understood.

Two matrices differ by block changes on $Q$ if their entries differ by a fixed bit on each pair of cells, including each diagonal block. Including the entire diagonal makes this encoding uniform. The algorithm makes all such choices deterministically.

---

<a id="refinement::lem::monotone"></a>`lem::monotone` << [def::blocks](#refinement::def::blocks)

**Lemma (Simulation).**
Refinement preserves inclusion of partitions. When two matrices differ by block changes on $Q$, a refinement round from any partition finer than $Q$ gives identical equivalence relations in the two matrices. One round takes $O(u+h)$ time on $u$ vertices with $h$ nonzero entries and compact integer ranks.

**Proof.**
Counts into a union of cells are sums of the individual counts. Within a fixed old cell, changing a block replaces the count $d$ into a target cell $C$ by $|C|-d$ throughout. Both assertions follow. Compute the multisets by [lists](records.md#records::lem::lists) and rank with the old colors. $\blacksquare$

---

<a id="refinement::def::thin"></a>`def::thin` << [def::blocks](#refinement::def::blocks)

**Definition (Two changes of majority).**
Let $\operatorname{maj}$ take the value one at a tie. Form two directed matrices

$$
 \begin{aligned}
 R_{xy}&=J_{xy}\oplus \operatorname{maj}_{z\in Q(x)}J_{zy},\\
 U_{xy}&=R_{xy}\oplus \operatorname{maj}_{z\in Q^+(y)}R_{xz}.
 \end{aligned}
$$

Here $\oplus$ is addition modulo two. Use the direction from the smaller to the larger $Q^{++}$ color, copying that entry to both positions. Ties have the same entry in either direction. Denote the symmetric result by $\operatorname{Thin}(J,Q)$. Keep the colors $Q^{++}$.

---

<a id="refinement::lem::thin"></a>`lem::thin` << [def::blocks](#refinement::def::blocks), [def::thin](#refinement::def::thin)

**Lemma (Degree after the two changes).**
The output differs from $J$ only by block changes on $Q^{++}$. It has at most $2h$ nonzero entries if $J$ has $h$, and the operation takes $O(u+h)$ time. Its degree at $x$ is at most

$$
                   4\max_{y\in Q(x)}|N_J(x)\triangle N_J(y)|.
$$

**Proof.**
The bit used to obtain $R$ is determined by $Q(x),Q^+(y)$. The one used to obtain $U$ is determined by $Q^{++}(x),Q^+(y)$, since the first change is constant along that part of the row. This proves the block assertion, including the direction convention.

When $R_{xy}=1$, at least half of $Q(x)$ disagree with $x$ in column $y$. Averaging over the cell shows that the row weight is at most twice the maximum in the statement. The second change cannot increase it. Also two columns in the same $Q^+$ cell have the same distance in $R$ as in $J$.
Applying the averaging argument to columns bounds the column weight of $U$ by twice the same maximum. Symmetrizing costs at most the sum of the row and column weights.

Each change decreases or preserves total weight. Bucket nonzero entries first by column and row cell, then by row and column cell. When changing a block enumerate its positions, at most twice its current weight. Mark the existing entries in temporary arrays, clearing just touched positions. The same bounds include both rounds by [monotone](#refinement::lem::monotone), and choosing directions at most doubles the weight. $\blacksquare$

---

<a id="refinement::def::cut"></a>`def::cut` << [def::blocks](#refinement::def::blocks)

**Definition (Two snapshots).**

On an active matrix $A$ start with current colors and write $Q_i$ for the partition after $i$ counting rounds on $A$. For an integer $t\ge1$ take $5t+1$ rounds, keeping the snapshots at $t$ and $5t$.

1. In each row complement the entries in each $Q_t$ cell where at least half the entries are ones. Call the directed result $R$.
2. In each row of $R$ replace the entries of each completely filled $Q_{5t}$ cell by zeros.
3. Make the result symmetric as in [thin](#refinement::def::thin) using the order of $Q_{5t+1}$. Retain these last colors and call the output matrix $E$.

This is $\operatorname{Cut}(A,Q_0,t)$. Both snapshots come from $A$ before either change.

---

<a id="refinement::lem::cut"></a>`lem::cut` << [def::blocks](#refinement::def::blocks), [def::cut](#refinement::def::cut)

**Lemma (Cost and boundaries).**

On $u$ points with $h$ ones, the operation costs $O(t(u+h))$ and gives at most $2h$ ones. It changes only blocks of the last colors. Between any pair of cells at round $t$ with constant adjacency in $A$, the output is zero. For every union $Y$ of starting cells, the number of output edges across $Y$ is at most twice the input number.

**Proof.**
The early change is determined by the source color at $t+1$ and the target cell at $t$. The late count in $R$ is determined by the count in $A$ and that change. Hence the last colors determine both bits and the direction. Constant blocks between early cells vanish already at the first step, in both directions.

Bucket nonzero entries by row and target cell as in [thin](#refinement::lem::thin). The first step does not increase the number of ones in any such bucket. The second only removes entries. Use [monotone](#refinement::lem::monotone) for the rounds. The same monotonicity of the weight holds separately for each direction across $Y$.
Symmetrization at most doubles the total and uses at most both directed crossing lists to supply the undirected crossing edges. $\blacksquare$

---

<a id="refinement::lem::small"></a>`lem::small` << [def::blocks](#refinement::def::blocks), [def::cut](#refinement::def::cut)

**Lemma (Joining at most one other component).**

Suppose $A$ differs from a symmetric matrix $B$ by block changes on the starting cells. Let $U$ be any union of those cells. If $X$ is a component of $B[U]$ of order $s\le t$, all components of $E[U]$ meeting $X$ together lie inside $X$ and at most one other component of $B[U]$, of the same order.
The algorithm need not know $B$ or $U$.

**Proof.**
On $U$, equal colors at step $i+1$ imply equal $B$ counts into each $Q_i$ cell in $U$ by [monotone](#refinement::lem::monotone). In particular a function constant on these cells is taken by $P=I+B[U]$ to one constant on the next cells.

**Two halves.** Suppose an output edge joins $X$ to another component $Y$. Let $u\to v$ be its chosen direction, with either endpoint allowed to be in $X$. As $B_{uv}=0$, the early change at $u$ on $C=Q_t(v)$ differs from the bit relating $A$ to $B$ there.
Hence $u$ has at least $|C|/2$ neighbors in $C$ in $B$. This is necessary also at a tie. On $Q_{5t}(v)$ its row of $R$ equals the complement of its $B$ row. The entry survived the clearing step, so some $v'$ in this late cell is a $B$ neighbor of $u$.

By equality of the late colors of $v,v'$, the point $v$ has a $B$ neighbor $u'$ of the round $5t-1$ color of $u$. The points $u,u'$ lie in different components and have equal counts into $C$.
Thus $C$ is split exactly in half between $X,Y$ and each of $u,u'$ meets its entire half.

**A count of the two neighborhoods.** Form the following vectors for the proof only.

$$
  w=P^t\mathbf 1_C,\qquad
  q_z=\begin{cases}1/w_z&w_z>0,\\0&w_z=0,\end{cases}
  \qquad \varphi=P^t q.
$$

Then $w,\varphi$ are constant on $Q_{2t},Q_{3t}$ cells inside $U$, respectively. As $5t-1\ge 3t+1$, the points $u,u'$ have equal sums of $\varphi$ on their neighbors in $C$. These are precisely the sums over the two halves. In either component $Z=X,Y$, symmetry gives

$$
    \sum_{z\in C\cap Z}\varphi_z
    =\sum_{z\in Z}w_zq_z
    =|\{z\in Z:\operatorname{dist}_{B[U]}(z,C)\le t\}|.
$$

The identity in $P$ lets a walk wait. The right side is $s$ in $X$. In $Y$ it is at least $\min(|Y|,t+1)$, as the starting half is nonempty. It must equal $s\le t$, so $|Y|=s$.

**No third component.** Any further join from either $X$ or $Y$ to a third component would yield a pair of points of equal $Q_{5t}$ color on its two sides, as for $v,v'$ above. In the first two components all entries of $w$ are positive. On the third all are zero. This contradicts constancy at round $2t$. $\blacksquare$

---

<a id="refinement::prop::two_rounds"></a>`prop::two_rounds` << [def::blocks](#refinement::def::blocks), [model::def::laws](model.md#model::def::laws)

**Proposition (Two rounds under independent sampling).**

Suppose the edges are independent with $d/n\le p_e\le1-d/n$ for all $e$, where $d$ is at least a sufficiently large absolute constant. After two rounds from one cell, the probability of equal colors at any two distinct vertices is at most

$$
 n^2\exp\bigl(-c\sqrt d\,(\ln d)^{3/2}\bigr)
$$

for an absolute $c>0$. In particular the colors are distinct with high probability for $d\ge C\ln^2 n/(\ln\ln n)^3$ with $C$ large enough.

**Proof.**

1. **Exposed degrees.** Following [Czajka_Pandurangan_2008](references.md#references::ref::Czajka_Pandurangan_2008), remove two fixed points $x,y$. All degrees until step 4 are in the remaining graph. Split its vertices into nearly equal halves and condition on both induced graphs. In the first half the degrees are conditionally independent since the sets of crossing pairs are disjoint.

2. **Avoiding prescribed degrees.** Put $r=\lfloor\sqrt{d\ln d}/64\rfloor$. For any set of $r$ integers, each degree in the first half misses it with probability at least $d^{-1/8}$. Indeed on each crossing pair independently use a fair bit with probability $d/n$ and otherwise use a bit of mean $(p_e-d/(2n))/(1-d/n)$.
   For one vertex, with probability at least $1/2$ there are at least $k=\lfloor d/8\rfloor$ fair bits by [tails](model.md#model::lem::tails). Fix their positions and everything in this row except $k$ of those bits, selected by position. The degree is a translate of a binomial variable with $k$ trials and parameter $1/2$.
   The central mass is at least $1/(4\sqrt k)$ by Chebyshev's inequality and unimodality. For the first $r$ steps from $\lfloor k/2\rfloor$ in either direction the successive mass ratios are at least $1-4r/k$. At least $r$ of the $2r+1$ translated values avoid the set. Since $k\ge d/16$ and $4r/k\le1/2$ for large $d$, the probability of avoidance is at least
   $r\exp(-8r^2/k)/(8\sqrt k)\ge r d^{-1/32}/(8\sqrt k)\ge d^{-1/8}$.

3. **Groups of degree classes.** Put $h=n/(8d^{1/8})$. By [tails](model.md#model::lem::tails), except with probability $\exp(-\Omega(h))$, every set of at most $r$ possible degrees misses at least $h$ vertices. Indeed the conditional mean number missed in the first half is at least $n/(3d^{1/8})$, and $n^r=\exp(o(h))$ suffices to count the sets of size $r$. Here $r\ln n+\sqrt d\,(\ln d)^{3/2}=o(h)$ since $d\le n/2$.
   Accumulate whole degree classes in increasing order until a group has at least $h/r$ vertices, then start again. There are at least $r$ complete groups. Otherwise removing the last class of each complete group leaves fewer than $h$ vertices, including the incomplete group. This contradicts the bound on missed vertices.

4. **Independent equations.** Given the graph without $x,y$, equal second colors imply equal degrees and equal multisets of neighbor degrees. The mutual edge and common neighbors cancel. A vertex of exposed degree $i$ adjacent to exactly one of $x,y$ contributes degree $i+1$ on that side. Thus for each degree class and by summation for every complete group $B$ we need $\sum_{v\in B}(J_{xv}-J_{yv})=0$, where $J$ is the input adjacency matrix.
   These equations involve disjoint pairs. Replacing $-J_{yv}$ by $(1-J_{yv})-1$ gives a translated sum of independent bits of variance at least $d|B|/n\ge d^{7/8}/(8r)\ge d^{1/4}$ for large $d$. By [tails](model.md#model::lem::tails) each equation holds with probability $O(d^{-1/8})$. Multiply for $r$ groups, add the smaller error from step 3 and sum over pairs. $\blacksquare$

For $p\le1/2$ in the homogeneous law the sufficient scale follows already by combining the neighbor degree multisets in [Johnston_et_al_2026](references.md#references::ref::Johnston_et_al_2026) with [Czajka_Pandurangan_2008](references.md#references::ref::Czajka_Pandurangan_2008).
At $np=o(\ln^2 n/(\ln\ln n)^3)$, isomorphic rooted radius-two neighborhoods occur with high probability by [Gaudio_Racz_Sridhar_2025](references.md#references::ref::Gaudio_Racz_Sridhar_2025). They force equal second colors.
