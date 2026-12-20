---
namespace: seeds
imports:
  - kernel.md
  - model.md
  - pairing.md
---

# Random pendant leaves and unique kernel names

We condition again from the original graph law. The pairing experiment in [balls](pairing.md#pairing::prop::balls) will enter only through its unconditional probability bound. This distinction leaves the random pendant edges available for assigning names.

---

<a id="seeds::def::exposure"></a>`def::exposure` << [pairing::def::range](pairing.md#pairing::def::range), [kernel::def::core](kernel.md#kernel::def::core)

**Definition (Revealed data).**
Work in the middle part of the sparse range. Let $I$ be the isolated vertices in the graph induced on $V\setminus C$. Reveal $C$, the graph on $C$, the graph on $V\setminus C$, and all incidences with $C$ from exterior vertices outside $I$. This reveals $I$ and the kernel, while retaining uncertainty about edges from $I$ to $C$.

---

<a id="seeds::lem::isolated"></a>`lem::isolated` << [def::exposure](#seeds::def::exposure), [model::def::scales](model.md#model::def::scales)

**Lemma (Many possible leaves).**
Except with negligible probability,
$|I|\ge \tfrac12 n e^{-2D\ell}$.

**Proof.**
Write $X_v$ for the indicator of being isolated in the whole graph and $X=\sum_v X_v$. Then $|I|\ge X$ and $\mathbb E X=n(1-p)^{n-1}\ge n e^{-2D\ell}$ for all sufficiently large $n$.

For nonnegative functions $g_v$ of just the edges incident to $v$,

$$
     \mathbb E\prod_v g_v\le \prod_v(\mathbb E g_v^2)^{1/2}.
$$

Indeed integrate over one independent edge at a time. Only two factors involve that edge. Cauchy–Schwarz replaces each by its root mean square in that coordinate. Iteration gives the stated bound. For $Y\in[0,1]$, the function $z\mapsto\ln\mathbb E e^{z(Y-\mathbb EY)}$ and its first derivative vanish at zero. Its second derivative is the variance under exponential tilting, at most $1/4$. Thus $\mathbb E e^{z(Y-\mathbb EY)}\le e^{z^2/8}$.

Taking $g_v=\exp(-t(X_v-\mathbb EX_v))$ for $t>0$ bounds the centered moment for $X$ by $e^{nt^2/4}$. Markov's inequality at $t=\mathbb EX/n$ gives

$$
 \Pr(X\le \mathbb E X/2)
 \le \exp(-(\mathbb E X)^2/(4n))
 \le \exp(-n e^{-4D\ell}/4).
$$

Since $D$ is fixed, the last quantity is negligible. $\blacksquare$

---

<a id="seeds::lem::occupancy"></a>`lem::occupancy` << [def::exposure](#seeds::def::exposure), [kernel::def::seeds](kernel.md#kernel::def::seeds), [model::def::scales](model.md#model::def::scales)

**Lemma (Independent experiment).**
For revealed data satisfying the size bound of [isolated](#seeds::lem::isolated), write $c=|C|$. To bound any failure probability depending on the pendant counts at branch vertices, one can use independent Poisson counts of common mean

$$
        \mu=\frac{|I|p}{1-p+cp}
$$

and multiply the failure bound by $O(\sqrt n)$. In this experiment the bit probability $\pi=\Pr(d_1(v)>0)$ and candidate probability $\rho=\Pr(d_1(v)\ge s)$ satisfy

$$
 \min(\pi,1-\pi)\ge e^{-O_D(\ell)},\qquad
 e^{-O_D(\ell^6)}\le \rho \le e^{-\Omega(\ell^5\log\ell)}.
$$

**Proof.**
By [decomposition](kernel.md#kernel::lem::decomposition), each vertex in $I$ has at most one neighbor in $C$, and any collection of such choices preserves the exact core and all revealed data. These are independent choices under the conditional law. The probabilities of no neighbor and of each specified neighbor are respectively

$$
 \frac{1-p}{1-p+cp},\qquad \frac{p}{1-p+cp}.
$$

Every leaf at a branch vertex is one of these attachments. The vector of counts including the no-neighbor box is multinomial. Take independent Poisson variables with means $|I|$ times the box probabilities. Conditioning their sum to equal $|I|$ gives precisely this multinomial law, by the product mass formula. The sum is Poisson of mean $|I|$, and Stirling's formula bounds the conditioning cost by $O(\sqrt n)$.

Here $e^{-O_D(\ell)}\le\mu\le2D\ell$, using $np\ge1/16$ and the lower bound on $|I|$. The bit probabilities are $1-e^{-\mu}$ and $e^{-\mu}$. For the lower bound on $\rho$ use $e^{-\mu}\mu^s/s!$ with $s=\ell^5$. The upper bound follows from [tails](model.md#model::lem::tails). The statements are vacuous for an empty kernel. $\blacksquare$

---

<a id="seeds::lem::first"></a>`lem::first` << [def::exposure](#seeds::def::exposure), [kernel::def::seeds](kernel.md#kernel::def::seeds), [model::def::scales](model.md#model::def::scales)

**Lemma (Work for inspecting candidates).**
In the middle part of the sparse range the first kernel test passes except with negligible probability.

**Proof.**
Use [isolated](#seeds::lem::isolated) and [occupancy](#seeds::lem::occupancy). In the independent experiment the candidate count is dominated by a binomial variable with $n$ trials of probability $\rho$. The probability of exceeding $n e^{-\ell^5}$ is negligible even after multiplication by $O(\sqrt n)$, since this threshold is $n^{1-o(1)}$ and the mean is smaller by a factor tending to zero, by [tails](model.md#model::lem::tails). Separately [small](pairing.md#pairing::lem::small) gives $\Delta\le L$ except with negligible probability. Since $(1+L)^{3r+2}=\exp(O(\ell^3))$, these two bounds imply the first test. No conditioning on the full maximum degree was used to generate the marks. $\blacksquare$

---

<a id="seeds::lem::type"></a>`lem::type` << [def::exposure](#seeds::def::exposure), [kernel::def::seeds](kernel.md#kernel::def::seeds), [model::def::scales](model.md#model::def::scales)

**Lemma (Small mass of a marked type).**
Give a fixed rooted tree independent bits of probability $\pi$ as in [occupancy](#seeds::lem::occupancy). Suppose every vertex at depth less than $h$ has at least two children, and the tree stops at height $h$. For $h\in\{r-1,r\}$ and $h_0=\lfloor r/2\rfloor$, the probability of any prescribed unordered rooted marked type is at most $\exp(-\Omega(2^{h-h_0}))$.

**Proof.**
Let $a_i$ be the supremum of such masses for trees of height $i$, with the same branching requirement. At depth $h_0$ at least $2^{h_0}$ independent bits are present. Their sum is determined by the type. The binomial mass bound of [tails](model.md#model::lem::tails) gives

$$
 a_{h_0}\le O\big((2^{h_0}\pi(1-\pi))^{-1/2}\big)\le 1/4
$$

for large $n$, since $h_0$ grows quadratically in $\ell$. At greater height expose everything except the subtrees at two predetermined children of the root. A prescribed multiset of child types leaves at most two assignments to these children. The two subtrees are independent. Hence $a_i\le 2a_{i-1}^2$. Iterating $2a_i\le(2a_{i-1})^2$ proves the claim. $\blacksquare$

---

<a id="seeds::lem::distinct"></a>`lem::distinct` << [def::exposure](#seeds::def::exposure), [kernel::def::seeds](kernel.md#kernel::def::seeds), [model::def::scales](model.md#model::def::scales)

**Lemma (All retained candidates are seeds).**
Except with negligible probability the marked radius-$r$ types of *all* branch vertices with tree balls of radius $3r$ are pairwise distinct.

**Proof.**
Under [occupancy](#seeds::lem::occupancy) consider two such distinct centers for a fixed kernel. If their radius-$r$ balls are disjoint, expose one and apply [type](#seeds::lem::type) to the other. If their distance is at most $2r$, both balls and the path between their centers lie in a single tree ball of radius $3r$. At either center only one incident branch points along that path. The degree is at least three, so any rooted isomorphism must match at least one branch pointing away from the path to another pointing away. Those two subtrees are disjoint, have height $r-1$ and branch at least twice at each interior vertex.

A union bound over at most $n^2$ center pairs and $n^2$ choices of matched branches thus gives

$$
 n^4\exp(-\Omega(2^{r-1-\lfloor r/2\rfloor})).
$$

This is negligible even after restoring the conditioning, since $b^{j+2}=\exp(O(\ell))$. Average over the revealed data and use [isolated](#seeds::lem::isolated). The statement holds before testing which centers are candidates. $\blacksquare$

---

<a id="seeds::lem::reach"></a>`lem::reach` << [def::exposure](#seeds::def::exposure), [kernel::def::messages](kernel.md#kernel::def::messages), [model::def::scales](model.md#model::def::scales)

**Lemma (Unique propagated colors).**
Except with negligible probability, every vertex of the kernel with a tree ball of radius $4R$ has a color $\chi$ unique in the entire kernel, whenever the first test passes.

**Proof.**

1. **Finding names.** In each incident branch of such a vertex $v$ there are at least $2^{R-1}$ vertices at distance $R$. In the experiment of [occupancy](#seeds::lem::occupancy), the probability that some such branch has no candidate at that distance is at most $n^2 e^{-\rho 2^{R-1}}$. This is negligible even after restoring the conditioning since $R=\ell^8$ and $\rho\ge e^{-O_D(\ell^6)}$. Use [isolated](#seeds::lem::isolated) to remove the exceptional revealed data. Every candidate so found has a tree ball of radius $3r$, because $R+3r\le4R$. By [distinct](#seeds::lem::distinct) these candidates are all seeds outside another negligible event.

2. **Locating the vertex.** Seeds have unique names by construction. At a nonseed $v$ the two incoming messages come from different branches. All walks of length at most $R$ ending at $v$ stay in its tree ball and a nonbacktracking walk in a tree is a simple path. The two seed names are therefore distinct. Concatenating the first walk with the reversal of the second gives their unique path inside this tree ball, through $v$. Suppose $w$ has the same color.

   It gives a nonbacktracking walk between those same seeds, with the same two lengths, because distinct incoming arcs prevent a reversal at $w$. Every point on that walk lies within distance $3R$ of $v$ by its total length bound $2R$. The walk must coincide with the unique path. The length from the first named seed fixes the position, so $w=v$. $\blacksquare$

---

<a id="seeds::thm::sparse"></a>`thm::sparse` << [pairing::def::range](pairing.md#pairing::def::range), [kernel::def::trial](kernel.md#kernel::def::trial), [model::def::scales](model.md#model::def::scales)

**Theorem (Success on the sparse range).**
Uniformly over $0\le np\le D\ell$ the kernel procedure accepts and returns an exact canonical labeling in $O(n+m)$ time except with negligible probability. On every input its acceptance or decline costs $O(n+m)$.

**Proof.**
Use [small](pairing.md#pairing::lem::small) at $np\le1/16$. For larger $np$ use [first](#seeds::lem::first) and combine the unconditional bounds of [balls](pairing.md#pairing::prop::balls) and [reach](#seeds::lem::reach). Outside their exceptional events $u\le\exp(O(\ell^9))\le 2^{\ell^{10}}$, giving the second test. The deterministic assertion and correctness follow from [completion](kernel.md#kernel::prop::completion). This covers $np=1+o(1)$ with no assumption about the emerging core's size. $\blacksquare$
