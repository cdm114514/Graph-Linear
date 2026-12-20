# Graph isomorphism in linear expected time at every edge probability

Let $G,H$ be simple undirected graphs on $[n]=\{0,\ldots,n-1\}$. Given only these graphs, a [single deterministic algorithm](linear.md#linear::cor::joint) always outputs a canonical copy of $G$ and its labeling, decides whether $G$ and $H$ are isomorphic, and returns an isomorphism $\sigma$ when one exists.

Let $T(G,H)$ count [word operations](model.md#model::def::cost) in the worst case over numberings and list orders of both inputs. The supremum ranges over all $H$ on $[n]$. For an absolute constant $C$, all $n\ge1$ and all $p\in[0,1]$,

$$
 \begin{aligned}
   \mathbb E_{G\sim G(n,p)}\biggl[\sup_H T(G,H)\biggr]
       &\le C(n+pn^2),\\
   \Pr\nolimits_{G\sim G(n,p)}\biggl[\sup_H T(G,H)>C(n+pn^2)\biggr]
       &\le \exp\bigl(-(\log n)^4\bigr).
 \end{aligned}
$$

The algorithm does not use $p$. The time includes forming the working representation from raw lists. The expected time is optimal for the explicit output. Even when the running time exceeds the stated bound, the answer is correct.

At $p\sim c/n$ for each fixed $c>0$, the [upper bound](linear.md#linear::cor::sparse) and [decision lower bound](optimality.md#optimality::thm::optimal) match at $\Theta_c(n)$ even if only a decision bit is required. For [two independent samples](optimality.md#optimality::thm::independent), knowing the edge counts can change the optimal decision time. The [full theorem](linear.md#linear::thm::uniform) controls every fixed positive moment of the time in excess of a linear budget. A [short separate proof](refinement.md#refinement::prop::two_rounds) explains fixed probabilities such as $1/3$ and $1/2$.

The paper counts word operations. An encoding that writes each label in unary would already take quadratic bit cost for one permutation. No automorphism generators are required. The proof uses a published quasipolynomial algorithm for relations and a linear circular-string algorithm. It uses no fixed-parameter tractability assumption.

The probability estimates are asymptotic. For instance one estimate uses $\ell\ge D^2$ with $D=10^{15}$ and $\ell$ of order $\log\log n$. The [prototype](../.work/ALGORITHM.md) uses finite cutoffs and a different, exponential exact search. Its measurements do not establish the theorem.

## Dependency Graph

Arrows go from prerequisites to users. Dashed arrows denote external inputs.

```mermaid
flowchart TD
    ref["references.md"]
    md["model.md"]
    rec["records.md"]
    ker["kernel.md"]
    pair["pairing.md"]
    seed["seeds.md"]
    col["refinement.md"]
    prop["propagation.md"]
    cmp["components.md"]
    lin["linear.md"]
    opt["optimality.md"]
    ref -.-> md
    ref -.-> rec
    md --> rec
    md --> ker
    rec --> ker
    md --> pair
    ker --> pair
    md --> seed
    ker --> seed
    pair --> seed
    md --> col
    rec --> col
    md --> prop
    rec --> prop
    ker --> prop
    col --> prop
    md --> cmp
    col --> cmp
    prop --> cmp
    md --> lin
    ker --> lin
    seed --> lin
    prop --> lin
    cmp --> lin
    md --> opt
    lin --> opt
```

## File Overview

| Module | Role and key tags |
| --- | --- |
| [references.md](references.md) | Published inputs and context, `ref::Wiebking_2020`, `ref::Shiloach_1981`. |
| [model.md](model.md) | Cost including raw access, `def::input`, `def::cost`, `lem::relations`, `def::scales`. |
| [records.md](records.md) | Integer lists, trees, cycles and component orders, `lem::lists`, `prop::residual`. |
| [kernel.md](kernel.md) | Compression and restoration, `def::seeds`, `lem::queue`, `prop::completion`. |
| [pairing.md](pairing.md) | Local structure after suppression, `lem::simple`, `prop::balls`. |
| [seeds.md](seeds.md) | Fresh exposure of leaves and the sparse estimate, `lem::occupancy`, `lem::reach`, `thm::sparse`. |
| [refinement.md](refinement.md) | Selection of whole cells and simultaneous estimates, `lem::rectangles`, `thm::selection`, `prop::two_rounds`. |
| [propagation.md](propagation.md) | Local indexing and decay of active sets, `lem::active`, `lem::high`, `lem::half`. |
| [components.md](components.md) | Size and multiplicity bounds, `lem::aggregate`, `thm::dense`. |
| [linear.md](linear.md) | Combination, orientation and moments, `thm::uniform`, `cor::joint`, `cor::sparse`, `cor::snapshots`. |
| [optimality.md](optimality.md) | Lower bounds and input conventions, `thm::optimal`, `thm::independent`, `cor::stream`. |

## Reading Order

1. [External inputs](references.md), [model](model.md), [records](records.md).
2. [Kernel algorithm](kernel.md), [conditional pairing](pairing.md), [sparse success](seeds.md).
3. [Selection](refinement.md), [propagation](propagation.md), [component costs](components.md).
4. [Full-range theorem](linear.md), [optimality and contrasting input models](optimality.md).
