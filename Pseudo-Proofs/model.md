---
namespace: model
imports: []
---

# Inputs, exact labeling and probability estimates

All graphs supplied as inputs are finite, simple and undirected. Write $\log$ for logarithms to base two and $\ln$ for natural logarithms. Absolute constants may be enlarged to handle finitely many small orders.

---

<a id="model::def::input"></a>`def::input`

**Definition (Input and cost).**
Write $[n]=\{0,\ldots,n-1\}$. We are given two graphs $G,H$ on $[n]$. Row $r_i$ lists the neighbors of $i$ in $G$ exactly once in arbitrary order. Row $s_i$ does the same for $H$. Equivalently we may start with an unordered list of the edges of each graph. Write $m=|E(G)|$.

An isomorphism from $G$ to $H$ is a permutation $\sigma$ of $[n]$ such that

$$
    \{i,j\}\in E(G)\quad\Longleftrightarrow\quad
    \{\sigma(i),\sigma(j)\}\in E(H)\qquad (i,j\in[n]).
$$

In a product of maps we apply the left factor first. The algorithms use deterministic operations on a word RAM with words of $O(\log(n+2))$ bits, long enough for all polynomially bounded indices. Access, comparison and elementary arithmetic on these indices cost one operation. A general canonization subroutine may also use a sequential work tape at bit cost.

Only the input grammar and the computational model are fixed in advance. Time starts at the raw input. Its header gives the order, so isolated vertices are represented. Each edge or neighbor entry occupies a constant number of words. The input may be an unsorted stream of edges ending with a marker, or lists in vertex order with lengths or delimiters.
The algorithms also work if the edge count is included. Reading headers, scanning entries, constructing incidence lists, computing degrees, allocating and initializing working arrays, and all preprocessing are charged. No graph-dependent index or summary is supplied for free.

For canonization output the sorted edge list of the canonical copy and the list of images giving its numbering. For comparison output the decision bit and, in the positive case, the list of images of one $\sigma$. The explicit output is written record by record and charged even if some lists already occur in memory. We consider valid inputs.
Different orders end the comparison immediately after the output for $G$. The cases $n\le 1$ take constant time.

---

<a id="model::def::laws"></a>`def::laws`

**Definition (Two laws).**
Under $\mathcal G(n,p)$ each of the $\binom n2$ possible edges is included independently with probability $p\in[0,1]$. Given a fixed graph $F$ on $[n]$, under $\mathcal G_F(p)$ each pair $e$ is included independently with probability

$$
 p_e=\begin{cases}p & e\in E(F),\\1-p &e\notin E(F).\end{cases}
$$

In particular $\mathcal G(n,p)=\mathcal G_{K_n}(p)$ and $\mathcal G_F(p)=\mathcal G_{\overline F}(1-p)$. In both models $G$ is the sampled graph. For the second law the mean edge count is

$$
 \mu=p|E(F)|+(1-p)|E(\overline F)|.
$$

For $F=K_n$ this reduces to $p\binom n2$. We also allow an independent indicator for each unordered pair with an individual probability $p_e$. The algorithm sees only the input graphs.

---

<a id="model::def::canonical"></a>`def::canonical` << [def::input](#model::def::input)

**Definition (Canonization and invariant data).**
A canonical labeling algorithm produces a bijection $\pi_G:[n]\to[n]$ for which the labeled edge set $\pi_G(E(G))$ depends only on the isomorphism class. A graph with colors must also retain its ordered list of vertex colors and any prescribed relation colors. A returned vertex order $(v_0,\ldots,v_{n-1})$ represents $\pi_G(v_i)=i$.
Build this inverse index in linear time. Tied choices of the bijection are allowed whenever the labeled data are unchanged.
A color assignment is invariant if every isomorphism carries each color to the identical color on the other graph. A vertex in a color class of size one is a singleton.

---

<a id="model::def::cost"></a>`def::cost` << [def::input](#model::def::input), [def::canonical](#model::def::canonical)

**Definition (Time against an arbitrary target).**
For a deterministic algorithm and fixed $G,H$, let $T(G,H)$ be its maximum running time over all numberings and list orders of both inputs. The time includes the canonical copy and numbering of $G$ even on rejection, the decision and, on acceptance, an isomorphism. Write

$$
                      T(G)=\sup_H T(G,H),
$$

where $H$ ranges over all simple graphs on $[n]$. The algorithm receives neither an edge probability nor a promise about its input.

---

<a id="model::lem::exact_comparison"></a>`lem::exact_comparison` << [def::input](#model::def::input), [def::canonical](#model::def::canonical)

**Lemma (Comparing canonical copies).**
Suppose two inputs are processed by the same canonical algorithm. One may reject as soon as any tested invariant differs. If no rejection occurs, equality of the final labeled graphs decides isomorphism, with a witness when they agree. Counting edges on the second graph costs $O(n+m)$ even when it has more than $m$ edges.

**Proof.**
Count the edges of the first graph first. On the second one stop after the first excess edge, or the first excess over $2m$ adjacency entries. To use an edge stream store the entries while counting incidences. Prefix sums of the counts give offsets for a second pass over the stored entries to build both directions of the adjacency lists. This uses $O(n+m)$ work. No precomputed degrees are required.

For equal counts, compare the invariant tests before continuing. Isomorphic inputs give equal tests and equal labeled graphs. Equal labeled graphs give the bijection $\sigma=\pi_G\pi_H^{-1}$, so $\sigma(i)=\pi_H^{-1}(\pi_G(i))$. Its edge preservation can also be checked by sorting the two edge lists by endpoints with counting sort. $\blacksquare$

---

<a id="model::lem::relations"></a>`lem::relations` << [def::input](#model::def::input), [def::canonical](#model::def::canonical)

**Lemma (Small relations with colors).**
There are constants $A>0$ and an integer $j\ge 3$ such that on $u$ vertices a graph, or a vertex-colored set with an arbitrary color for each ordered pair, admits deterministic exact canonical labeling in time

$$
f(u)=\exp\!\big(A\log^j(u+2)\big).
$$

Here each alphabet has already been compressed to ranks among the values used on this instance. The same bound can absorb polynomial preprocessing in $u$ and polynomial overhead for bit computations on the compressed instance.

**Proof.**
By [Wiebking_2020](references.md#references::ref::Wiebking_2020) a binary relation on a finite set has a canonical labeling coset computable in quasipolynomial time. Its representatives differ by automorphisms of the relation and therefore give the same labeled result. Taken in the algorithm's output representation, one representative gives the bijection. An empty relation can also be handled directly.

For the colored instance, introduce a point for each ordered pair and two fresh intermediate points joining it to its first and second endpoints. Give the intermediates distinct role colors. Keep the original vertices and pair points in disjoint types, including the appropriate rank in each type. The construction also records diagonal pairs.
A color-preserving isomorphism recovers the two ordered endpoints of each pair point, and conversely a bijection preserving the original data lifts to the construction.

Encode these types and colors by positive integers $i$. Give every constructed point $i+2$ private leaves. The nonleaves are now exactly the constructed points, and their colors are recoverable from their leaf counts. There are $O((u+1)^2)$ constructed points and possible colors, hence $O((u+1)^4)$ points including leaves.
Apply the binary relation algorithm to adjacency. Reading just the original vertices in order of their new labels gives the required canonical copy. The case $u=0$ is immediate.

All local ranks and indices in the input to the bit computation have $O(\log(u+2))$ bits. A polynomial simulation overhead, including for a sequential tape, preserves the asserted form of the bound with enlarged fixed constants. $\blacksquare$

---

<a id="model::def::scales"></a>`def::scales`

**Definition (Parameters).**
Fix $A,j,f$ from the preceding lemma<sup>[relations](#model::lem::relations)</sup>. We may take $j\ge 3$ since increasing the exponent in the time bound leaves the algorithm unchanged. Set

$$
 b=\lceil \log(n+2)\rceil,\qquad
 \ell=\max(2,\lceil\log b\rceil),\qquad L=b^{j+3}.
$$

The parameter $L$ appears only in estimates. We call an event *negligible* if its probability is at most $\exp(-c b^{j+2})$ for some fixed $c>0$ and all sufficiently large $n$, uniformly in the stated probability range. In the analysis on a graph of at most $n$ vertices, these scales still use the ambient $n$.

---

<a id="model::lem::budget"></a>`lem::budget` << [def::scales](#model::def::scales)

**Lemma (Size comparisons).**
Polynomially many uniform negligible bounds can be added. Multiplying such a bound by $\exp(O(b^j))$ still gives $o(1)$. For fixed $c>0$ and $u\le\exp(O(\ell^c))$ we have $f(u)=n^{o(1)}$.

**Proof.**
The logarithm of a polynomial is $O(b)$, and $b^j=o(b^{j+2})$. In the last assertion $\log f(u)=O(1+\ell^{cj})=o(\log n)$. In particular powers of $L$ and the product of any fixed number of the stated subpolynomial costs remain $n^{o(1)}$. $\blacksquare$

---

<a id="model::lem::tails"></a>`lem::tails`

**Lemma (Elementary probability bounds).**
For a sum $X$ of independent indicators of mean $\mu$, and also for a Poisson variable of that mean,

$$
 \Pr(X\le\mu/2)\le e^{-\mu/8},\qquad
 \Pr(X\ge t)\le (e\mu/t)^t\quad(t\ge\mu,\ t>0).
$$

For a sum of independent indicators of variance $v>0$ the largest point mass is $O(v^{-1/2})$.

**Proof.**
For real $z$ one has $\mathbb E\bigl[e^{zX}\bigr]\le\exp(\mu(e^z-1))$. Use Markov's inequality with $z=-\ln 2$ for the lower tail and $z=\ln(t/\mu)$ for the upper tail when $t>\mu>0$. The degenerate cases follow directly.

For an integer variable the mass at $k$ equals the integral of its characteristic function times $e^{-ikt}$ over $[-\pi,\pi]$, divided by $2\pi$. This follows by integration of integer frequencies. For indicators with probabilities $\theta_i$ the modulus of the characteristic function of the sum is bounded by

$$
 \prod_i(1-4\theta_i(1-\theta_i)\sin^2(t/2))^{1/2}
 \le \exp(-2v t^2/\pi^2).
$$

Integrating the Gaussian bound gives the claim. $\blacksquare$

---

<a id="model::lem::differences"></a>`lem::differences`

**Lemma (Bounded differences).**
If $Z$ is a function of at most $n$ independent variables and changing a single variable can affect it by at most $h>0$, then $\Pr(Z>\mathbb E\bigl[Z\bigr]+t)\le\exp(-2t^2/(nh^2))$ for $t>0$.

**Proof.**
Reveal the variables one by one and track the conditional expectation. Given the earlier variables, the next increment has mean zero and lies in an interval of length at most $h$. The log moment generating function of a centered variable in such an interval vanishes at zero with its first derivative.
Its second derivative is a variance after exponential tilting, hence at most $h^2/4$ by comparison with the squared distance from the midpoint. Each conditional exponential moment at $z>0$ is at most $\exp(z^2h^2/8)$. Iterate, apply Markov's inequality and take $z=4t/(nh^2)$. $\blacksquare$
