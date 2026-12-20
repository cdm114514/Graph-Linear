---
namespace: optimality
imports:
  - linear.md
  - model.md
---

# What linear optimality means for raw inputs

The lower bounds here are independent of the upper-bound construction. We distinguish a single random input tested against any graph from a pair of independent random inputs. In particular, a lower bound on output length is unnecessary for the sparse decision result.

---

<a id="optimality::def::probes"></a>`def::probes` << [model::def::input](model.md#model::def::input), [model::def::laws](model.md#model::def::laws)

**Definition (Raw access and exact decision).**
Give the algorithm the orders and permit random access to the raw unsorted edge records, or to vertex-indexed adjacency lists. A probe reads one edge or one neighbor entry. An ordinary word operation reads at most a constant number of these entries. Computation and preparation are charged from the beginning.
No precomputed invariants, maps or auxiliary indices specific to a graph are assumed. Inputs are valid and the answer must be correct on every pair. The algorithm may stop before scanning the entire input.

For the lower bound against arbitrary targets we even allow the two edge counts, the degree of every labeled vertex and all offsets to be known for free. A list can be presented sorted within each vertex in the adjacency representation. There is no global sorted-order promise on the edge table.
For an exact decision algorithm $\mathcal A$ write $T_{\mathcal A}(G)$ for its maximum time against any $H$ of order $n$ over all allowed presentations of both inputs. Only one output bit is required.

---

<a id="optimality::lem::paths"></a>`lem::paths` << [model::def::laws](model.md#model::def::laws)

**Lemma (Many isolated six-vertex paths).**
Fix $0<\varepsilon\le C<\infty$. Uniformly for $\varepsilon\le np\le C$, with probability $1-O_{\varepsilon,C}(1/n)$ a graph drawn from $\mathcal G(n,p)$ has at least $\eta n$ connected components isomorphic to the six-vertex path, for a constant $\eta=\eta(\varepsilon,C)>0$.

**Proof.**
For each six-element subset $S$ let $X_S$ indicate that $S$ is the vertex set of such a component. There are $6!/2$ undirected labeled paths on $S$. With $X=\sum_S X_S$ we obtain

$$
 \mathbb E\bigl[X\bigr]
  = \binom n6 \frac{6!}{2}p^5 (1-p)^{10+6(n-6)}
  = \left(\frac{(np)^5}{2}e^{-6np}+o(1)\right)n .
$$

The error is uniform on the indicated interval. The coefficient is bounded away from zero. Distinct overlapping sets cannot both be components. For disjoint sets the two events each exclude the same $36$ cross edges. Hence

$$
 \mathbb E\bigl[X_S X_{S'}\bigr]=(1-p)^{-36}\mathbb E\bigl[X_S\bigr]\,\mathbb E\bigl[X_{S'}\bigr] .
$$

It follows that $\operatorname{Var}X\le\mathbb E\bigl[X\bigr]+((1-p)^{-36}-1)(\mathbb E\bigl[X\bigr])^2=O_{\varepsilon,C}(n)$. Take $\eta$ less than half the minimum limiting coefficient and apply Chebyshev's inequality. $\blacksquare$

---

<a id="optimality::lem::switch"></a>`lem::switch` << [def::probes](#optimality::def::probes)

**Lemma (Indistinguishable degree-preserving change).**
If $G$ has $t$ components isomorphic to a six-vertex path, any exact decision algorithm on the positive pair $G,H=G$ in separate storage must probe at least $t$ records of the second graph, even when it has the free information allowed in [probes](#optimality::def::probes). All the inputs are supplied in separate arrays.

**Proof.**
If fewer than $t$ records are probed, some path component of the second graph has no probed edge or neighbor entry. Write its path in order as $a,b,c,d,e,f$. Delete $ab$ and $de$, and insert $ae$ and $bd$. The component becomes the triangle on $b,c,d$ and the path $a,e,f$. Every vertex retains its degree. The graph remains simple, the edge count is unchanged and the number of connected components increases by one.

In the edge table use the two unexamined slots. In adjacency lists rewrite only the lists on these six vertices, maintaining all lengths, offsets and any within-list order requirement. All probed records and free data agree. A deterministic adaptive algorithm has the identical transcript and would still accept. The new graph cannot be isomorphic to $G$ because the component count changed. This contradiction proves the bound. $\blacksquare$

---

<a id="optimality::thm::optimal"></a>`thm::optimal` << [def::probes](#optimality::def::probes), [model::def::canonical](model.md#model::def::canonical), [model::def::cost](model.md#model::def::cost), [linear::def::algorithm](linear.md#linear::def::algorithm)

**Theorem (Optimality including input preparation).**

1. For every $p\in[0,1]$ the optimal expected time for an explicit canonical edge list and full numbering on $\mathcal G(n,p)$ is $\Theta(n+p\binom n2)$, uniformly in $p$. For every law of [template](linear.md#linear::thm::template) the optimal expectation for the same output is $\Theta(n+\mathbb E\bigl[m\bigr])$.
2. For every $0<\varepsilon\le C<\infty$ and $\varepsilon\le np\le C$, the optimal expected time for exact decision against an arbitrary target is $\Theta_{\varepsilon,C}(n)$. In fact every exact algorithm $\mathcal A$ has $T_{\mathcal A}(G)=\Omega_{\varepsilon,C}(n)$ with probability $1-O_{\varepsilon,C}(1/n)$. In particular the bound applies at $p\sim c/n$ for every fixed $c>0$.

**Proof.**

1. **Output.** The specified explicit output has $n$ vertex numbers and $m$ edge records. Each word operation writes at most a constant number of these. Taking expectations gives the lower bound. The matching upper bounds are [uniform](linear.md#linear::thm::uniform) and [template](linear.md#linear::thm::template).
2. **One bit.** Combine [paths](#optimality::lem::paths) and [switch](#optimality::lem::switch) on two separately presented copies of the same graph. The event and the probe lower bound hold for every choice of exact algorithm. The matching upper bound is [sparse](linear.md#linear::cor::sparse), including formation of all internal representations. For $p\sim c/n$ take $\varepsilon=c/2$ and $C=2c$. $\blacksquare$

---

<a id="optimality::def::full"></a>`def::full` << [def::probes](#optimality::def::probes)

**Definition (Mandatory complete ingestion).**
An alternative convention requires the algorithm to consume both inputs in full even on an edge-count mismatch. In this convention both graphs contribute to input length. A different alternative gives each graph as an unpacked matrix of adjacency bits, one entry per address and no aggregates. That input format has $\Theta(n^2)$ entries.

---

<a id="optimality::cor::ingest"></a>`cor::ingest` << [def::full](#optimality::def::full), [model::def::laws](model.md#model::def::laws)

**Corollary (The cost of the representation).**
For mandatory complete ingestion of lists the bound against an arbitrary $H$ has the additional term $O(n+|E(H)|)$, and reading $|E(H)|$ edges is necessary under that convention. When both graphs have $O(n)$ edges this keeps the linear budget. With an unpacked matrix and no aggregates even decision against any second graph can require $\Omega(n^2)$ entry probes on a positive pair.

**Proof.**
Read the remaining entries on a mismatch and charge them to the second input. Otherwise use [uniform](linear.md#linear::thm::uniform). In the matrix case if neither copy of an unordered pair in the second matrix is read, replacing both symmetric entries by their opposite values changes the edge count without changing the transcript on $H=G$. Thus every unordered pair needs a probe. $\blacksquare$

---

<a id="optimality::def::independent"></a>`def::independent` << [model::def::laws](model.md#model::def::laws), [model::def::input](model.md#model::def::input)

**Definition (Independent pair with a length header).**
Take two independent $G,H\sim \mathcal G(n,p)$. Each input consists of the header $(n,m)$ of its own graph followed by an arbitrarily ordered array of its edges, with no extra summaries or degree information. Allow random access and early stopping, charge header probes and all preparation, and require correct decision on every input. Take the worst allowed orders of the two arrays for each sampled pair.

---

<a id="optimality::thm::independent"></a>`thm::independent` << [def::independent](#optimality::def::independent)

**Theorem (Sublinear decision in a different sampling model).**
For $0<\varepsilon\le np\le C$ with $\varepsilon,C$ fixed, the optimal expected cost in the independent-pair model with a length header is $\Theta_{\varepsilon,C}(\sqrt n)$.

**Proof.**

1. **Collision probability.** Let $r_j=\Pr(m=j)$. The binomial point bound in [tails](model.md#model::lem::tails) gives $\max_j r_j=O_{\varepsilon,C}(n^{-1/2})$. The variance of the count is $O_C(n)$, so an interval of $O_C(\sqrt n)$ integers around the mean has probability at least $1/2$ by Chebyshev's inequality. By Cauchy–Schwarz on this interval and independence,

   $$
       \Pr(m=|E(H)|)=\sum_j r_j^2=\Theta_{\varepsilon,C}(n^{-1/2}).
   $$

2. **Upper bound.** Read both headers and reject on unequal counts. On equality run the comparison of [sparse](linear.md#linear::cor::sparse). By [cost](model.md#model::def::cost) its additional cost is at most $\sup_{H'}T(G,H')$. Conditional on $G$ alone, the probability of equality is $r_m$. Thus the expected time is at most

   $$
   O(1)+(\max_j r_j)\,\mathbb E_{G\sim \mathcal G(n,p)}
           \biggl[\sup_{H'}T(G,H')\biggr]=O_{\varepsilon,C}(\sqrt n).
   $$

3. **Lower bound.** By [paths](#optimality::lem::paths) and the collision estimate, equal counts together with at least $\eta n$ isolated six-vertex paths in $G$ have probability $\Omega_{\varepsilon,C}(n^{-1/2})$. On that event the common count $m$ is at least $5\eta n$.
   If fewer than $\eta n$ edge records in total have been inspected, the union of the two sets of seen edges has size at most $m$. It can be extended to a common set of $m$ edges, filling both arrays in the unprobed slots in any suitable order. This gives a positive completion of the transcript, so rejection is impossible.

   Acceptance is also impossible. If the true graphs are isomorphic, apply the untouched path change of [switch](#optimality::lem::switch) to the first input. This preserves the transcript and destroys isomorphism. If they are already nonisomorphic, acceptance would be incorrect directly. Hence at least $\eta n$ probes are needed throughout the event. Multiplication by its probability gives the lower bound. $\blacksquare$

---

<a id="optimality::cor::stream"></a>`cor::stream` << [def::independent](#optimality::def::independent)

**Corollary (Removing access to the lengths).**
For two independent graphs in the same sparse interval, suppose instead each input starts with $n$ followed by a sequential stream of unsorted edges and an end marker. No length, offset, seek or other way to locate the marker is available before reaching it. The optimal expected time of exact decision is then $\Theta_{\varepsilon,C}(n)$.

**Proof.**
By [paths](#optimality::lem::paths) applied to both graphs, both streams have at least $5\eta n$ edges with probability tending to one. Before reading $\eta n$ records on this event neither marker is known. Both observed prefixes can be extended to the same set of edges by taking their union.
They can also be extended to two graphs with different edge counts by adding a further unseen edge to one of these completions. Both continuations are valid. Thus neither answer is forced yet. The matching upper bound follows from reading both streams and using [sparse](linear.md#linear::cor::sparse). $\blacksquare$
