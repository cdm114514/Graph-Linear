---
namespace: records
imports:
  - model.md
---

# Canonical records in linear overhead

Work in the word model<sup>[input](model.md#model::def::input)</sup>. All ranks are assigned by a prescribed total order to the values that occur, with equal values receiving the same rank. Ranks are used inside the current graph. We compare the final labeled graph across inputs.

---

<a id="records::lem::lists"></a>`lem::lists` << [model::def::input](model.md#model::def::input)

**Lemma (Variable length lists).**
A collection of $a$ lists of total length $P$ over $\{1,\ldots,M\}$ can be ranked in length order and then lexicographically in time $O(a+M+P)$. One may first sort the entries in each list if the list represents a multiset.

**Proof.**

1. **Positions.** For multisets, radix sort the entries by list index and then by value within each list, using stable counting passes in order of increasing key significance. Store a record for each entry with its list length, position, value and original address. Radix sort by length, position and value. The range for lengths and positions is at most $P+1$.

2. **Local alphabets.** For length $h$ let $a_h$ be the number of lists of that length. Within each pair of length and position assign the observed values ranks from $1$ up to at most $a_h$. Write the ranks back using the addresses. Only relative order within a position matters.

3. **Suffixes.** For each positive length $h$ with $a_h>0$, compute ranks of suffixes from right to left. Start with one rank for the empty suffix. At a position, sort the $a_h$ pairs consisting of the current symbol rank and the following suffix rank. Two counting passes cost $O(a_h)$, including initialization. By induction on suffix length these ranks encode exactly the order of the corresponding suffixes. Use a separate rank for lists of length zero.

The total of $(h+1)a_h$ is $P+a$. Shifting the within-length ranks by prefixes of the numbers of distinct lists gives consecutive global ranks. Temporary indices have no effect on these ranks. A bounded number of extra integer fields can be included by further counting passes. $\blacksquare$

---

<a id="records::lem::forest"></a>`lem::forest` << [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical)

**Lemma (Rooted and free trees).**
A forest of rooted trees can be ranked at its roots and canonically traversed in time linear in the forest size. This also applies to free trees.

**Proof.**
Process all trees to be compared in one forest. Group vertices by depth from their respective roots. Starting with the deepest level, identify a vertex by the sorted multiset of ranks of its children. At a fixed depth use one common set of ranks for all vertices there. By [lists](#records::lem::lists) the work at a level is linear in its size and the size of the next deeper level. An optional flag from a fixed finite alphabet, such as an artificial-root flag, adds linear work. Save the sorted child lists.

Induction from the leaves shows that equal ranks at the same depth identify isomorphic rooted subtrees. Roots are all at depth zero. Visiting children in rank order gives the same labeled rooted tree for every input of that type. Permuting tied children exchanges identical consecutive subtrees.

For a free tree, simultaneously peel leaves until one vertex or the two endpoints of one edge remain. This can be done using degree counters and a queue, processing each layer together. The rule is invariant under all isomorphisms. Use the last vertex as root or replace the last edge by two edges to a marked new root. Remove such a root from the final order and restore the edge. The one-vertex tree requires no peeling. $\blacksquare$

---

<a id="records::lem::necklaces"></a>`lem::necklaces` << [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical)

**Lemma (Cycles with attached trees).**
A collection of disjoint cycles, each with a rooted tree attached at every cycle vertex, can be ordered and labeled canonically in linear time.

**Proof.**
Give the attached roots their common ranks by [forest](#records::lem::forest). In each orientation take a least rotation of the cyclic list of ranks using [Shiloach_1981](references.md#references::ref::Shiloach_1981). Retain the smaller of the two words. Equal minima give the same sequence of rooted tree types. Order the cycles by [lists](#records::lem::lists) and traverse the trees in the chosen cyclic orders. The sum of the word lengths is the number of cycle vertices. $\blacksquare$

---

<a id="records::lem::local_ranks"></a>`lem::local_ranks` << [model::def::input](model.md#model::def::input), [model::def::scales](model.md#model::def::scales)

**Lemma (Separating local and global data).**
For an instance of $u$ vertices with vertex and ordered-pair colors already given by global integer ranks, the additional time needed to obtain an order from the small-instance algorithm is at most $f(u)$ after fixing the constants in that bound. This includes passage between the word RAM and the bit computation.

**Proof.**
Keep the original dictionaries and ranks on the RAM. Locally compress each kind of rank by integer comparisons on the $O((u+1)^2)$ slots. Even comparing every pair of slots costs only a polynomial in $u$. The local ranks use $O(\log(u+2))$ bits. The same applies to local vertex indices. Send only this local encoding to the subroutine from [relations](model.md#model::lem::relations).

Interpret its permutation on the original vertices using the RAM tables. Compression is injective on the colors that were used. Therefore equal labeled local arrays lift to equal original arrays for fixed dictionaries. A local record for later comparison includes the global colors, so two distinct dictionaries cannot cause a spurious equality. Increase the constants of $f$ once to cover the polynomial overhead. This avoids any initialization of size $n$ or bit transfer of long global names per small component. $\blacksquare$

---

<a id="records::prop::residual"></a>`prop::residual` << [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical), [model::def::scales](model.md#model::def::scales)

**Proposition (Completing the labeling from named vertices).**
Suppose an invariant rule orders a subset of the vertices and gives invariant integer colors in $[1,n]$ to the remaining set $S$. Let $\mathcal C$ be the connected components of $G[S]$. An exact canonical labeling can be completed in time

$$
 O(n+m)+\sum_{T\in\mathcal C} f(|T|).
$$

For two graphs one can check equality of the component order multisets before any call to the general algorithm.

**Proof.**

1. **External neighbors.** Give each point of $S$ its old color and the list of names of its neighbors among the ordered points. Rank the resulting signatures by [lists](#records::lem::lists), saving the dictionary. These lists have total length at most $m$. Find the components by graph search. Their orders lie between $1$ and $n$, so a histogram suffices for the two-input check.

2. **Interior.** In each component use the procedure of [local_ranks](#records::lem::local_ranks) with these global vertex colors and binary adjacency. Apply the resulting order to the global color list and to the edges. For all components together one may sort edges by component, then by both local endpoints, using radix passes. A component record consists of its order, edge count, ordered global vertex colors and its ordered pairs of local edge endpoints. The record contains only the actual edges.

3. **Concatenation.** Rank records by [lists](#records::lem::lists) using alphabet size $O(n+m+1)$, and concatenate after the ordered vertices. The total record length is $O(n+m)$. Equal records have identical labeled internal graphs and identical attachments to the named vertices. There are no edges across the interiors of different components. Thus ties do not change the restored labeled graph. Sorting the final edge list and writing the mapping are linear. $\blacksquare$
