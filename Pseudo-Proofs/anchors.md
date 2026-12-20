---
namespace: anchors
imports:
  - model.md
  - propagation.md
  - records.md
---

# Degree parities and independent marks

All edge indicators are independent with parameters in $[D/n,1-D/n]$. The absolute constant $D$ may be increased finitely many times. A condition on all degrees modulo two couples the edges. We use uninspected positions to satisfy that condition.

---

<a id="anchors::def::sides"></a>`def::sides` << [model::def::input](model.md#model::def::input), [propagation::def::schedule](propagation.md#propagation::def::schedule)

**Definition (Two induced graphs).**
Split the input into the sets $V_0,V_1$ of even and odd degrees. Require $|V_i|\ge n/4$. Within each side $S=V_i$, of order $N$, use **only** the induced graph for the following operations.

- Partition $S$ into $A,B$ by even and odd internal degree. Require both sizes at least $N/10$.
- Order $B$ by degree in $G[B]$. Take the shortest prefix of whole degree cells of size at least $N/32$ in total, called $B_0$. Write $B_1=B\setminus B_0$.
- Order $A$ by degree into $B_0$. Take a prefix $R$ by the same size rule and put $W=A\setminus R$. Require every cell in both rankings to have size at most $2^{-r_0}N$, so $|W|,|B_1|\ge N/16$.
- Use the ranking on $W$ as initial colors for [schedule](propagation.md#propagation::def::schedule). Keep its names as $K_i$.

Decline on any failed requirement. Otherwise order $K=K_0\cup K_1$ by side and within-side name, put $J=G[V\setminus K]$ and color each remaining point by its side and the sorted names of its neighbors in $K$. Call these the initial colors on $J$. By [lists](records.md#records::lem::lists) and [names](propagation.md#propagation::prop::names) the rule is invariant and takes $O(n+m)$ time even if it declines.

---

<a id="anchors::lem::parities"></a>`lem::parities` << [def::sides](#anchors::def::sides), [model::def::laws](model.md#model::def::laws)

**Lemma (Balanced sides at both levels).**
Both outer and all four inner parity classes meet the size requirements except with probability $\exp(-\Omega(n))$.

**Proof.**
Consider either the pairs in a set of $s\ge n/4$ vertices, or the crossing pairs of a fixed split of all $s=n$ vertices with both parts of size at least $n/4$. Write $\delta U$ for the allowed pairs across the cut of $U$. With $k=\min(|U|,s-|U|)$ one has $|\delta U|\ge nk/8$. For crossing pairs use the proportions $x,y$ of the two parts lying in $U$ and $x+y-2xy\ge\min(x+y,2-x-y)/2$.

Expand the indicator of any prescribed parity vector as a product of $(1\pm(-1)^{\deg})/2$. The term for $U$ uses exactly its cut, with absolute factor $|1-2p_e|\le e^{-2D/n}$ per crossing pair. Sum by the smaller side. Each vector thus has probability at most

$$
   2^{-s}\sum_{U\subseteq[s]}\exp(-2D|\delta U|/n)
     \le 2^{1-s}\exp(s e^{-D/4}).
$$

For $0<\alpha<1/2$ there are at most $2\exp(sH(\alpha))$ vectors with smaller side at most $\alpha s$, where $H(\alpha)=-\alpha\ln\alpha-(1-\alpha)\ln(1-\alpha)<\ln 2$. This follows by summing the binomial masses at parameter $\alpha$. Taking $s=n$ proves the first split estimate.
For each fixed possible split the internal failure probability on a side is at most $e^{-cn}$ for a fixed $c>0$ and all large $D$. Given the two induced graphs, the probability of realizing that split is bounded by the bipartite estimate. Multiplying and summing over at most $2^n$ splits proves the second estimate. $\blacksquare$

---

<a id="anchors::lem::tree"></a>`lem::tree` << [model::def::laws](model.md#model::def::laws)

**Lemma (Parity completion on a tree).**
The following two devices apply to independent edges with sufficiently large $D$.

1. Fix $\epsilon>0$, $d'\ge0$ and $a\ge(10+4\ln 3)/\epsilon^2$. For $D>4(d'+a)$ and $n/4\le s\le n$ reserve two independent layers, auxiliary bits of mean $d'/s$ and a mask of rate $a/s$ with a fair bit on each masked pair. Except with probability at most $e^{-10s}$, every two disjoint sets of size at least $\epsilon s$ have a masked pair between them.
2. Suppose the prescribed degree parities at all vertices are the only constraints on the unrevealed entries. Using only exposed information, retain the fair bits of a tree of masked positions and, from vertices outside the tree, independent rows of random entries ending at tree vertices. After all other entries are fixed, these rows are independent, each conditioned on its prescribed parity, on every conditioning event of positive probability.

**Proof.**

1. **Reserving bits.** Add the auxiliary bit and the masked fair bit modulo two, taking the latter as zero off the mask. The probability $q$ of a one is at most $(d'+a)/s$. Thus $q\le D/n$. Take an independent underlying bit of probability $(p_e-q)/(1-2q)$ at each pair.
   The sum of all three bits modulo two is an edge indicator of the required probability. The mask property fails with probability at most $3^n e^{-a\epsilon^2 s}$ by a union bound, so take $a$ sufficiently large.
   In particular, between two disjoint sets each of size at least $4\epsilon s$, the bipartite mask has a tree spanning all but at most $\epsilon s$ vertices on each side. If no component meets the first side in at least $\epsilon s$ vertices, accumulate components until that threshold is first exceeded or met.
   Both the accumulated part and the remainder then have to meet all but fewer than $\epsilon s$ points on the other side, which is impossible. A component reaching the threshold on the first side must reach it on both sides and has the required coverage.

2. **Completing parities.** Once the external row requirements hold, the remaining parity requirements on the tree sum to zero modulo two, by even total parity. Eliminate leaves one at a time. Each assignment to the rows satisfying their respective constraints has exactly one completion, with the same probability $2^{-|E(\mathrm{tree})|}$. The conditional distribution therefore factors by rows. $\blacksquare$

---

<a id="anchors::lem::success"></a>`lem::success` << [def::sides](#anchors::def::sides), [propagation::def::reservoir](propagation.md#propagation::def::reservoir), [model::def::scales](model.md#model::def::scales)

**Lemma (Obtaining two ordered sets).**
The two induced naming attempts succeed except with negligible probability.

**Proof.**
Fix a candidate side $S$ of order $N\ge n/4$. Apply [tree](#anchors::lem::tree) with $s=N$, $\epsilon=1/512$, $d'=d$ of [reservoir](propagation.md#propagation::def::reservoir). The initial degree cell bounds in [sides](#anchors::def::sides) fail, on the required size ranges, with probability at most $e^{-10N}$ after increasing $D$.
Here we bound all potential choices of $A,B,B_0$ at once. If a cell is too large, choose $\lceil 2^{-r_0}N\rceil$ of its rows and specify the target degree. Calling the chosen rows $T$, reserve only $T\times(B\setminus T)$ for the internal ranking, or $T\times B_0$ for the ranking of $A$.
Fix even the edges within $T$, without conditioning on any of the candidate sets being selected. Each row has at least $N/32$ such positions. After fixing everything else these row sums are independent, each with largest atom at most $K/\sqrt D$.
This follows by integrating the product of the characteristic function moduli as in [tails](model.md#model::lem::tails), using $p_e(1-p_e)\ge D/(2n)$. Counting the two tests, choices of $A,B_0,T$ and the degree gives at most $2(N+1)8^N(K/\sqrt D)^{2^{-r_0}N}\le e^{-10N}$ for large $D$. Likewise an appropriate tree of masked edges across $R,B_1$ exists with that error.
These two exceptional estimates can be summed even over all $2^n$ candidate sides, since $N\ge n/4$.

For the adaptive sends a different conditioning is needed. Given the actual global parity vector and the internal parity vector of $S$, the edge distribution on $S$ is its original law conditioned just on the latter vector. Its contribution to the former vector is already fixed. The same holds for its auxiliary bits.
Fix the internal parities, $G[B]$, the entries from $A$ to $B_0$, and the mask on $R,B_1$. On good sizes choose a tree as above and write $L'$ for its vertices in $B_1$, so $|L'|\ge N/64$. Now fix all remaining elementary data except

- the auxiliary bits on pairs inside $W$,
- the fair bits on the tree,
- the auxiliary bits from $W$ to $L'$.

Do not condition on the simultaneous good events used to justify the sizes or the tree. Their local realizations alone suffice. Before parity conditioning, both parities of each of the reserved rows have probability between $1/3$ and $2/3$, since the auxiliary bits give bias at most $e^{-d/32}$.
Once the auxiliary bits inside $W$ are assigned, the tree calculation in [tree](#anchors::lem::tree) shows that the weight of this assignment is its product probability times the product of the row parity probabilities, up to a common factor. Changing one auxiliary bit affects two row requirements.
Its conditional odds are multiplied by a factor in $[1/4,4]$, so its conditional probability is in $[d/(4N),4d/N]$.

Apply [names](propagation.md#propagation::prop::names) at these fixed data and average over the actual history. There is no sum over candidate sides for this step. In the earlier union bound auxiliary data for each fixed side may be drawn from their conditional law given its induced graph.
The estimate from [parities](#anchors::lem::parities) covers the size failures. All errors are negligible by [budget](model.md#model::lem::budget). $\blacksquare$

---

<a id="anchors::def::marks"></a>`def::marks` << [model::def::scales](model.md#model::def::scales)

**Definition (A marked graph).**
On a fixed graph $J$ of at most $n$ vertices, take four sets $M_1,M_2,M_3,M_4$. All membership trials are independent with probability $0.99$. A coloring respects the marks if each point in their union has a singleton color. No colors need to identify which sets supplied the marks.

---

<a id="anchors::prop::transfer"></a>`prop::transfer` << [def::sides](#anchors::def::sides), [def::marks](#anchors::def::marks), [model::def::scales](model.md#model::def::scales)

**Proposition (From a marked graph back to the input).**
Fix a property of a graph $J$ and its coloring, allowed to depend on $n$.
Suppose there is a constant $c>0$ such that for all sufficiently large $n$ and every fixed $J$ of order at most $n$, except with probability at most $e^{-cL}$ in the experiment of [marks](#anchors::def::marks), the property holds simultaneously for every coloring respecting the marks.
Then except with negligible probability the attempt in [sides](#anchors::def::sides) succeeds and the property holds for its actual colored $J$.

**Proof.**
Use a fresh representation of the same distribution by [tree](#anchors::lem::tree) with $s=n$, $\epsilon=\eta/100$ and $d'=\lceil 4000/\eta\rceil$. The $\eta$ of [schedule](propagation.md#propagation::def::schedule) is fixed before choosing the edge probability constant. The two representations need never be coupled.
Expose the global parities and the induced graphs on the two sides. On success $|K_i|\ge\eta n/4$. Inspect the mask between $K_0,K_1$ and choose a tree meeting each in a set $L_i$ of size at least $\eta n/8$. Existence fails with probability at most $e^{-10n}$ by the simultaneous mask bound. The tree choice depends only on data already seen.

Fix $J$ and all remaining data except the fair tree bits and the auxiliary bits from each $x\in V_i\setminus K_i$ to $L_{1-i}$. These rows use disjoint positions. No internal computation used any of them. By [tree](#anchors::lem::tree) they are independent conditional on their own parity requirements.
Each prescribed parity has unconditional mass at least $1/3$. A row with at least twelve auxiliary ones is called good. Its conditional probability of failure is at most

$$
        3\Pr(\operatorname{Bin}(|L_{1-i}|,d'/n)<12)\le 3e^{-500/8}<10^{-8},
$$

by [tails](model.md#model::lem::tails) since the mean is at least $500$. Couple the union of the four independent marks into the good set. Indeed the union has probability $1-10^{-8}$ at each point. Independently augment it at each point to the correct probability, then sample the row given the resulting good or bad outcome.

If a good row has the same initial color as another row, they are on the same side and agree on that side's reserved columns. Given the other row, the auxiliary pattern is prescribed and has conditional probability at most $3(d'/n)^{12}$. Put $l=b^{j+1}$.
If more than $l$ good rows collide, pair in equal-color groups as in [names](propagation.md#propagation::prop::names). For $a=\lceil l/3\rceil$ disjoint ordered pairs the total probability, including their choice, is at most

$$
                n^{2a}(3(d'/n)^{12})^a=\exp(-\Omega(l\ln n)).
$$

For each possible exceptional set of at most $l$ vertices erase the marks there. Its marked distribution is that of the original experiment conditioned on all four misses on this set. The union bound therefore costs at most $n^{2l}100^{4l}$. Since $l\ln n=O(b^{j+2})=o(L)$, the assumed error remains negligible.
For the actual collision set all remaining marks have singleton colors. We used the asserted property for arbitrary respecting colors without conditioning the independent experiment on this collision set. Combine with [success](#anchors::lem::success). $\blacksquare$
