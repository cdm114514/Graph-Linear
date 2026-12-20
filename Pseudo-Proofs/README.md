# Graph isomorphism in linear expected time

A single deterministic [algorithm](linear.md#linear::def::algorithm) reads raw lists, writes a full canonical numbering and sorted canonical edge list for $G$, and compares $G$ with any $H$ of the same order. It returns an isomorphism on agreement.

Both theorems use the [word RAM model](model.md#model::def::input) with $O(\log(n+2))$ bits per word. The cost includes all preprocessing and explicit output. General canonization may also use a sequential work tape at bit cost. The algorithm may stop reading $H$ on rejection. The bound takes the supremum over $H$ inside the expectation, with worst input orders for both graphs.

## Two main results

Write $\mathcal G(n,p)$ for the independent homogeneous edge law. Under $\mathcal G_F(p)$ include every pair independently with probability $p$ on the edges of the fixed graph $F$ and $1-p$ elsewhere. In particular $\mathcal G(n,p)=\mathcal G_{K_n}(p)$. The algorithm sees only $G,H$. The two theorems give the following budgets for $T(G)=\sup_H T(G,H)$.

| Law of $G$ | Range | Budget up to an absolute factor |
|---|---|---|
| [Binomial random graph](linear.md#linear::thm::uniform) | All $p\in[0,1]$ | $n+pn^2$ |
| [Two probabilities on a fixed graph](linear.md#linear::thm::template) | $D/n\le p\le1-D/n$ | $n+\mu$ |

Here $\mu=p|E(F)|+(1-p)|E(\overline F)|$ for $\mathcal G_F(p)$ and $D$ is a sufficiently large absolute constant. The second result holds more generally for independent edge probabilities in the same interval. Using $\mu=\mathbb E\bigl[|E(G)|\bigr]$ for the relevant law, both results give

$$
 \mathbb E\biggl[\sup_H T(G,H)\biggr]\le K(n+\mu),\qquad
 \Pr\biggl[\sup_H T(G,H)>K(n+\mu)\biggr]\le e^{-(\log n)^4}.
$$

The probability bounds concern running time. The algorithm is correct on every input. The [observed-size bound](linear.md#linear::prop::excess) also controls all fixed positive moments of excess time, and [snapshots](linear.md#linear::cor::snapshots) treats sampling a prescribed number of pairs. The explicit outputs give [matching lower bounds](optimality.md#optimality::thm::optimal). When $p\sim c/n$ with fixed $c>0$ in the first law, even the decision bit against an arbitrary target costs order $n$ in expectation.

The [two-round shortcut](refinement.md#refinement::prop::two_rounds) gives distinct colors with high probability once every $p_e$ and $1-p_e$ is at least $C\ln^2 n/(n(\ln\ln n)^3)$, for an absolute $C$. The proof for $\mathcal G_F(p)$ uses large absolute constants. In particular it gives no threshold of $100/n$ for linear time. The numerical experiment in the paper covers only the homogeneous law. The proof uses a quasipolynomial canonization theorem for relations and a linear algorithm for circular strings. It does not assume a fixed-parameter algorithm for graph isomorphism.

## Dependency graph

Arrows run from prerequisites to users. Dashed arrows indicate references to published methods.

```mermaid
flowchart TD
    lit["references.md"]
    md["model.md"]
    rec["records.md"]
    ker["kernel.md"]
    pair["pairing.md"]
    seed["seeds.md"]
    prop["propagation.md"]
    anc["anchors.md"]
    col["refinement.md"]
    row["disparity.md"]
    iso["isolation.md"]
    cmp["components.md"]
    lin["linear.md"]
    opt["optimality.md"]
    lit -.-> md
    lit -.-> rec
    lit -.-> col
    md --> rec
    md & rec --> ker
    md & ker --> pair
    md & ker & pair --> seed
    md & rec --> prop
    md & rec & prop --> anc
    md & rec --> col
    md & anc & col --> row
    md & anc & col & row --> iso
    md & rec & anc & col & row & iso --> cmp
    md & ker & seed & anc & col & cmp --> lin
    md & lin --> opt
```

## File overview

| Module | Role | Main items |
|---|---|---|
| [references](references.md) | External inputs and prior work | [Wiebking_2020](references.md#references::ref::Wiebking_2020), [Shiloach_1981](references.md#references::ref::Shiloach_1981) |
| [model](model.md) | Presentation, probability laws and exact routine | [laws](model.md#model::def::laws), [cost](model.md#model::def::cost), [relations](model.md#model::lem::relations) |
| [records](records.md) | Linear ranking and assembly | [lists](records.md#records::lem::lists), [pieces](records.md#records::lem::pieces) |
| [kernel](kernel.md) | A bounded trial on the suppressed core | [completion](kernel.md#kernel::prop::completion) |
| [pairing](pairing.md) | Short cycles throughout the sparse range | [balls](pairing.md#pairing::prop::balls) |
| [seeds](seeds.md) | Pendant counts and nonbacktracking messages | [sparse](seeds.md#seeds::thm::sparse) |
| [propagation](propagation.md) | Naming with disjoint batches | [names](propagation.md#propagation::prop::names) |
| [anchors](anchors.md) | Degree parities and four independent samples | [success](anchors.md#anchors::lem::success), [transfer](anchors.md#anchors::prop::transfer) |
| [refinement](refinement.md) | Two block operations and the dense shortcut | [thin](refinement.md#refinement::lem::thin), [small](refinement.md#refinement::lem::small) |
| [disparity](disparity.md) | Row differences within a cell | [down](disparity.md#disparity::lem::down), [up](disparity.md#disparity::lem::up) |
| [isolation](isolation.md) | Components and homogeneous boundaries | [third](isolation.md#isolation::lem::third), [fourth](isolation.md#isolation::lem::fourth) |
| [components](components.md) | Removing small components and counting work | [active](components.md#components::lem::active), [independent](components.md#components::thm::independent) |
| [linear](linear.md) | Both main theorems and tails | [uniform](linear.md#linear::thm::uniform), [template](linear.md#linear::thm::template) |
| [optimality](optimality.md) | Output size and decision probes | [optimal](optimality.md#optimality::thm::optimal), [independent](optimality.md#optimality::thm::independent) |

## Reading order

1. Read references, model and records for the common conventions.
2. Read kernel, pairing and seeds for the sparse homogeneous range.
3. Read propagation and anchors, then refinement, disparity, isolation and components for the independent-edge range.
4. Read linear and optimality for the joint algorithm, the probability estimates and the lower bounds.
