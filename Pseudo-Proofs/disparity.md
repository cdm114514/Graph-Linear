---
namespace: disparity
imports:
  - model.md
  - anchors.md
  - refinement.md
---

# Row differences within a color

---

<a id="disparity::def::weights"></a>`def::weights` << [model::def::scales](model.md#model::def::scales), [anchors::def::marks](anchors.md#anchors::def::marks)

**Definition (Uniform bounds on a fixed graph).**

Fix a simple graph $J$ of order at most $n$. Use the four independent sets of [marks](anchors.md#anchors::def::marks) and put $\rho=1/100$, the probability of a miss. Write

$$
 w=n+|E(J)|,\qquad f_a(u)=\exp(a\log^j(u+2))\quad(a>0).
$$

For each fixed $a$, $f_a(u)=\exp(o(u))$ as $u\to\infty$, and $f_a(L^c)=n^{o(1)}$ for every fixed $c>0$ by [budget](model.md#model::lem::budget). Increasing $a$ absorbs any fixed polynomial factor and a fixed linear rescaling of the argument. All probability bounds below are uniform over $J$.
Take maxima of nonnegative quantities over empty sets to be zero. Only finitely many choices of the constant $a$ will be required, fixed in reverse order of use.

---

<a id="disparity::def::rows"></a>`def::rows` << [def::weights](#disparity::def::weights), [refinement::def::blocks](refinement.md#refinement::def::blocks)

**Definition (Two auxiliary partitions).**

Write $d_x=d_J(x)$ and $S_x=\{z\in N_J(x):d_z\le d_x\}$. Define $Q_0$ by $d_x$, $|S_x|$, singleton colors for $M_1$ and adjacency to each point of $M_1$.
Define $Q_1$ by $Q_0^+$, singleton colors for $M_2$ and adjacency to each point of $M_2$. Order the cells by any fixed rule using just $J,M_1,M_2$. Set

$$
 z_x=\max_{y\in Q_1(x)} |N_J(x)\triangle N_J(y)|,
 \qquad B=\operatorname{Thin}(J,Q_1).
$$

The reference matrix $B$ is fixed before exposing $M_3,M_4$.

---

<a id="disparity::lem::pool"></a>`lem::pool` << [def::weights](#disparity::def::weights)

**Lemma (Comparing supports through a sample).**

Let $(S_x)$ be fixed subsets of a common set sampled with independent miss probability $\rho$. Compare only equal sizes, possibly restricting the candidate pairs in advance, always including $x$ itself. If $S_x$ has no sampled element put $Z_x=2|S_x|$. Otherwise maximize $|S_x\triangle S_y|$ over allowed candidates with the same sampled intersection. Let $k_x$ bound the number of allowed candidates meeting $S_x$. For $t>0$,

$$
 \Pr(Z_x\ge t)
 \le \mathbf 1_{\{2|S_x|\ge t\}}\rho^{|S_x|}+k_x\rho^t,
 \qquad \mathbb E\bigl[f_a(Z_x)\bigr]=O_a(1+\sqrt{k_x}).
$$

**Proof.**
In the second case only intersecting candidates qualify, and their entire symmetric difference must be missed. In the first case the assigned value bounds even disjoint equal sizes. The tail can be bounded by $\rho^{t/2}+\min(1,k_x\rho^t)\le(1+\sqrt{k_x})\rho^{t/2}$. Sum against $f_a(t)$ at positive integers, allowing also the cost at zero. $\blacksquare$

---

<a id="disparity::lem::down"></a>`lem::down` << [def::weights](#disparity::def::weights), [def::rows](#disparity::def::rows)

**Lemma (Neighbors of no larger degree).**

Apply [pool](#disparity::lem::pool) to $S_x$ with sample $M_1$, restricting to equal degrees as well as equal sizes. The resulting $Z_x$ bounds $|S_x\triangle S_y|$ for all $y\in Q_0(x)$. Except with probability $e^{-\Omega(L)}$, simultaneously

$$
           \max_x Z_x\le L,\qquad \sum_x f_a(Z_x)=O_a(w).
$$

**Proof.**
Equal colors give identical sampled intersections because the degree threshold agrees. Each common neighbor has degree at most $d_x$, so $k_x\le d_x^2$. The maximum and the expected sum follow from [pool](#disparity::lem::pool).

For the sum take $h=n^{1/20}$. On the maximum event each term with $d_x>h$ costs at most $f_a(L)\le d_x$ for large $n$. For $d_x\le h$ truncate the argument at $L$. The cost depends only on marks at distance at most three from $x$ inside the subgraph induced by degrees at most $h$.
These are the marks in $S_x$ and the sets of equal-degree candidates sharing a neighbor there. Changing one bit affects the truncated sum by at most $O((1+h)^3 f_a(L))$. By [differences](model.md#model::lem::differences) exceeding its expectation by $n$ costs at most $\exp(-n^{7/10-o(1)})$. $\blacksquare$

---

<a id="disparity::lem::up"></a>`lem::up` << [def::weights](#disparity::def::weights), [def::rows](#disparity::def::rows)

**Lemma (Higher-degree coordinates).**

For fixed $a>0$, except with probability $e^{-\Omega(L)}$,

$$
       \max_x z_x\le 2L,\qquad
       \sum_x f_a(z_x)=O_a(w).
$$

In particular $B$ has maximum degree at most $8L$. The sum bound also holds for the degrees of $B$ and simultaneously for the degrees produced by [thin](refinement.md#refinement::def::thin) at any refinement of $Q_1$.

**Proof.**
Condition on $M_1$ satisfying [down](#disparity::lem::down) with a sufficiently large coefficient, so in particular $\sum Z_x^2=O(w)$. For $d_y<d_x$ put

$$
  R_{xy}=J_{xy}\oplus\operatorname{maj}_{u\in Q_0(x)}J_{uy}
$$

and put $R_{xy}=0$ elsewhere. Its row lengths $a_x$ are at most $2Z_x$ by the averaging argument of [thin](refinement.md#refinement::lem::thin) on the lower-degree coordinates. Write $I_y=\{x:R_{xy}=1\}$ and $h_y=|I_y|$.

If $y,y'$ have the same $Q_1$ color, their counts into each higher-degree $Q_0$ cell agree. Hence the same majority changes apply, $h_y=h_{y'}$, and $I_y\triangle I_{y'}$ is precisely their discrepancy on higher-degree coordinates. Also $I_y\cap M_2=I_{y'}\cap M_2$ since the original adjacency to $M_2$ agrees.

Apply [pool](#disparity::lem::pool) to the columns $I_y$ sampled by $M_2$ with equal sizes. Call the resulting bounds $Y_y$. One can take $k_y=\sum_{x\in I_y}a_x$, so that

$$
           \sum_y k_y=\sum_x a_x^2=O(w).
$$

Thus $\max Y_y\le L$ with the stated error and $\mathbb E\sum_y f_a(Y_y)=O_a(w)$ conditionally. On the maximum event terms with $h_y>h=n^{1/20}$ cost at most $h_y$ each and $\sum h_y=\sum a_x=O(w)$.

For the rest truncate at $L$. One changed bit affects directly at most $2L$ columns, each able to share a row with at most $2Lh$ other columns when its length is at most $h$. Only equal lengths count. The truncated sum changes by at most $O(L^2(1+h)f_a(L))$. By [differences](model.md#model::lem::differences) an excess of $n$ has probability at most $\exp(-n^{9/10-o(1)})$.

Combine $z_x\le Z_x+Y_x$ with $f_a(u+v)\le f_a(2u)+f_a(2v)$ and take the earlier coefficients large enough. Apply [thin](refinement.md#refinement::lem::thin) with degree bound $4z_x$. The bound on the maximum row difference and the sum use only $J,M_1,M_2$. $\blacksquare$
