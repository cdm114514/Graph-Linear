---
namespace: references
imports: []
---

# External inputs and comparison results

The proof uses the result on canonizing a relation and a linear algorithm for circular strings. The remaining entries give context for the comparison of running times.

---

<a id="references::ref::Wiebking_2020"></a>`ref::Wiebking_2020`

Daniel Wiebking, [*Graph isomorphism in quasipolynomial time parameterized by treewidth*](https://arxiv.org/pdf/1911.11257v2#page=11), arXiv:1911.11257v2, 2020. See §4 on relations, Problem 12 and Thm. 13, pp. 10–11. The [ICALP 2020 version, Thm. 5, p. 103:9](https://drops.dagstuhl.de/storage/00lipics/lipics-vol168-icalp2020/LIPIcs.ICALP.2020.103/LIPIcs.ICALP.2020.103.pdf#page=9) gives the relation result. The algorithm computes a canonical labeling coset for a relation $R$ on $V$ in time $2^{\operatorname{polylog}|V|}|R|^{O(1)}$. We use the binary case without a treewidth restriction.

---

<a id="references::ref::Shiloach_1981"></a>`ref::Shiloach_1981`

Yossi Shiloach, [*Fast canonization of circular strings*](https://doi.org/10.1016/0196-6774(81)90013-4), Journal of Algorithms 2 (1981), 107–121. The [abstract and main result](https://research.ibm.com/publications/fast-canonization-of-circular-strings) give a linear algorithm to find minimal starting positions for a circular string over a totally ordered alphabet.

---

<a id="references::ref::Babai_Kucera_1979"></a>`ref::Babai_Kucera_1979`

László Babai and Luděk Kučera, [*Canonical labelling of graphs in linear average time*](https://doi.org/10.1109/SFCS.1979.8), FOCS 1979. The average is over the uniform distribution on labeled graphs. This is the case $p=1/2$ of the binomial random graph model.

---

<a id="references::ref::Anastos_Kwan_Moore_2025"></a>`ref::Anastos_Kwan_Moore_2025`

Michael Anastos, Matthew Kwan and Benjamin Moore, [*Smoothed analysis for graph isomorphism*](https://arxiv.org/pdf/2410.06095v3#page=4), arXiv:2410.06095v3, 2025. See Thm. 1.4 and Rem. 1.6 for every sequence of edge probabilities, Thms. 1.2–1.3 for arbitrary initial graphs, and §1.4 for questions about running times and failure probabilities.

---

<a id="references::ref::Verbitsky_Zhukovskii_2025"></a>`ref::Verbitsky_Zhukovskii_2025`

Oleg Verbitsky and Maksim Zhukovskii, [*Canonical Labeling of Sparse Random Graphs*](https://doi.org/10.4230/LIPIcs.STACS.2025.75), STACS 2025, article 75. See Thm. 1 and Cor. 2 in the conference version, pp. 75:2–75:3. The sparse result also appears as Thm. 1.1 in the [preprint](https://arxiv.org/pdf/2409.18109v2#page=2).
