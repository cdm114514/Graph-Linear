---
namespace: kernel
imports:
  - model.md
  - records.md
---

# Compressing the graph and propagating seed names

The procedure in this module is deterministic. It can decline an input at two invariant tests. On every input that passes, it returns a complete canonical labeling. The graph in this module is the one actually supplied to the procedure, after any choice to take a complement.

---

<a id="kernel::def::core"></a>`def::core`

**Definition (Core and kernel).**
For an integer $k\ge 1$, the $k$-core is the vertex set remaining after repeatedly removing any vertex of current degree below $k$. Write $C$ for the $2$-core. The branch vertices are the vertices of degree at least three in $G[C]$.

Set aside every component of $G[C]$ all of whose degrees are two. Replace each maximal path with internal vertices of core degree two and endpoints at branch vertices by a single edge. Endpoints can coincide. A direct edge between branch vertices needs no internal vertices.
The resulting kernel $J$ is a multigraph of minimum degree at least three if nonempty. A loop contributes two to the degree. Let $\Delta$ be the maximum degree of $J$, or zero for an empty kernel.

---

<a id="kernel::lem::decomposition"></a>`lem::decomposition` << [def::core](#kernel::def::core), [model::def::input](model.md#model::def::input)

**Lemma (Invariant decomposition).**
The core is unique. Every component outside $C$ is a tree with at most one edge to $C$. The kernel, the suppressed paths with their internal order up to reversal, and all attached and free trees can be obtained in time $O(n+m)$.

**Proof.**
A vertex set inducing minimum degree at least $k$ survives every peeling step by induction. The final set induces such a graph when nonempty, so it contains every other one. A cycle outside $C$ would survive. Two edges from an exterior tree to the core would enlarge it by the path in the tree between the two attachment sites, including a single site if they coincide. Each new vertex then has degree at least two. This contradicts maximality.

Use counters and a queue for peeling. In the core, traverse each as yet unprocessed branch incidence, following the unique continuation at each degree-two vertex. It must terminate at a branch vertex, possibly the initial one. A closed component containing only degree-two vertices is one of the cycles set aside.
Each core edge is traversed a bounded number of times. A graph search in the exterior recovers the trees. The vertex sets and the unoriented path data are fixed by every isomorphism. $\blacksquare$

---

<a id="kernel::def::seeds"></a>`def::seeds` << [def::core](#kernel::def::core), [model::def::scales](model.md#model::def::scales)

**Definition (Candidates and seeds).**
The ball of radius $a$ at $v$ in $J$ is the multigraph induced by all vertices at distance at most $a$ from $v$, rooted at $v$. A tree ball contains neither a loop nor parallel edges. Set

$$
 r=\ell^2,\qquad s=\ell^5,\qquad R=\ell^8,\qquad U_*=2^{\ell^{10}}.
$$

For a branch vertex $v$, let $d_1(v)$ be the number of its neighbors of degree one in $G$. Attach the bit $\mathbf 1_{\{d_1(v)>0\}}$ to $v$. A candidate has $d_1(v)\ge s$. Write $N_*$ for the number of candidates. The first test is

$$
 N_*(1+\Delta)^{3r+2}\le n.
$$

On passing, discard candidates whose radius-$3r$ ball is not a tree. Compare the rooted trees of radius $r$ at the remaining candidates, using the bit as a vertex color. A seed is a candidate with a type occurring exactly once in this comparison. Assign consecutive names to the seeds by the order of their types.

---

<a id="kernel::def::messages"></a>`def::messages` << [def::seeds](#kernel::def::seeds)

**Definition (Directed messages).**
Each undirected kernel edge, including a loop, has two distinguished opposite directed incidences called arcs. A walk is nonbacktracking if no arc is immediately followed by its opposite. For each arc, the message is the least pair

$$
 (\text{length of the walk},\ \text{seed name})
$$

in lexicographic order over nonbacktracking walks from a seed that end with this arc and have length at most $R$. Use a missing symbol if there is none. Seeds keep their own names. At every nonseed take the two least finite messages arriving on distinct arcs in sorted order, or the shorter available list. Keep a separate flag for seed colors. Denote the resulting color of a vertex by $\chi$.

---

<a id="kernel::lem::queue"></a>`lem::queue` << [def::messages](#kernel::def::messages), [model::def::input](model.md#model::def::input)

**Lemma (One pass on directed incidences).**
The messages and the colors $\chi$ are invariant and can be computed in $O(n+m)$ time after the seeds have been named.

**Proof.**

1. **Initialization.** In increasing order of seed names enqueue a message of length one on every outgoing arc of each seed. A seed never needs another outgoing message because it already realizes the shortest possible length on every outgoing arc.

2. **Forwarding.** Use a first-in, first-out queue. The first incoming message at a nonseed is forwarded on all outgoing arcs except the opposite of its own arc. The next arriving message on a different incoming arc is forwarded only on the previously excluded arc. All forwarding adds one to the length and is suppressed beyond $R$. Later arrivals cannot improve any outgoing value.

3. **Justification.** At a fixed outgoing arc exactly one incoming arc is inadmissible. Thus the first admissible incoming pair supplies the best extension. The queue is ordered by length and then seed name, because extending the current distance layer preserves the order of names in the next layer.
   Inductively, the best prefix for a given last incoming arc suffices, since admissibility depends only on that arc. If two messages tie, choosing either first has the same effect on all outgoing values. This proves by distance that each reachable arc gets its true minimum.

Each arc is enqueued at most once. Only the first arrival at a vertex scans its adjacency list. The different second arrival takes constant time. Keeping the two incoming values gives the required color. Rank these bounded lists by [lists](records.md#records::lem::lists), using $R=O(n)$ and at most $n$ names. The construction includes both directions of a loop as separate arcs. $\blacksquare$

---

<a id="kernel::def::trial"></a>`def::trial` << [def::core](#kernel::def::core), [def::seeds](#kernel::def::seeds), [def::messages](#kernel::def::messages)

**Definition (Kernel procedure).**
Apply the first test, assign the seed names and compute $\chi$. Let $Q$ be the set of branch vertices whose $\chi$-class has more than one vertex, and let $u=|Q|$. The second test is $u\le U_*$. On failure of either test the procedure declines. On success order all branch vertices outside $Q$ by their distinct $\chi$-colors, then canonize the remaining decorated relation and restore the input.

---

<a id="kernel::prop::completion"></a>`prop::completion` << [def::trial](#kernel::def::trial), [model::def::canonical](model.md#model::def::canonical), [model::def::input](model.md#model::def::input), [model::def::scales](model.md#model::def::scales)

**Proposition (Cost and correctness of the kernel procedure).**
The procedure uses $O(n+m)$ operations on every presentation, including on decline. When it accepts, the restored labeled graph is canonical. Both tests are isomorphism invariants.

**Proof.**

1. **The tests.** Use [decomposition](#kernel::lem::decomposition) to form the kernel. Compute the first test by multiplication capped at $n+1$ and skip ball inspection on failure. For $N_*=0$ it passes immediately. A search of the radius-$3r$ ball, including scanning all boundary incidences to test for extra edges, costs $O((1+\Delta)^{3r+2})$.
   Use one visited array with timestamps, avoiding initialization per ball. Compare all retained trees together by the rooted forest algorithm<sup>[forest](records.md#records::lem::forest)</sup>. The first test bounds their total size and work.

   Apply [queue](#kernel::lem::queue). Check the second test by comparing bit lengths first, so no integer larger than $n+1$ need be formed for $U_*$. Both outcomes are invariant, and all such preliminary steps are linear.

2. **Decorations.** Use one rooted tree at each core vertex, including that vertex and all its attached trees. Rank all these trees together. Free trees and the pure cycles with their decorations use [forest](records.md#records::lem::forest) and [necklaces](records.md#records::lem::necklaces).
   A path between distinct branch vertices gives a string of the internal core vertices' rooted ranks in each orientation. For a returning path at a single branch vertex take the smaller direction and store one word per loop. A direct edge has an empty word.

   For each ordered pair of branch vertices collect the multiset of its oriented words. Use a separate symbol for no such edge, distinct from a multiset containing the empty word. Rank the strings and multisets with [lists](records.md#records::lem::lists). Only nonempty multisets need storage. Radix sorting by the two endpoint indices forms these groups. The total input length to these operations is $O(n+m)$.

3. **The small relation.** For each vertex of $Q$ include in its color the old $\chi$, its own rooted rank and its list of nonempty records to already named branch vertices, indexed by their names. Use the ordered-pair records on $Q$ including the diagonal as relation colors. On an edge to a named vertex the reverse word is determined by the forward one.

   Radix sort just the nonempty records by their endpoint in $Q$ and the permanent name of the other endpoint. Rank each tuple consisting of $\chi$, the rooted rank and the list of name and multiset-rank pairs by [lists](records.md#records::lem::lists). This costs $O(n+m)$ overall and produces one global integer color per vertex. No array indexed by every combination of a vertex of $Q$ and a named vertex is formed.

   Use [local_ranks](records.md#records::lem::local_ranks) to order $Q$. Explicitly materializing the $u^2$ slots on $Q$ and locally compressing the ranks is covered by $f(u)$. By [budget](model.md#model::lem::budget), $f(U_*)=n^{o(1)}$.

4. **Restoration.** First order the named vertices and then $Q$. Visit their attached trees canonically. Restore the suppressed paths in order of endpoint numbers and word ranks, reading nonloops from the smaller endpoint and visiting each internal vertex with its attached tree. Put pure cycles and free trees in separate sorted lists.
   Fixed conventions determine the order of the lists. Any tie exchanges pieces having identical records and identical outside attachments.

   Reversing a tied loop leaves its ordered tree ranks unchanged. Thus the labeled adjacency is determined. The traversal records the bijection and the final edge list is sorted by two counting passes. For an empty kernel only cycles and trees remain. For two inputs compare both test results and the value of $u$ before the local call. $\blacksquare$
