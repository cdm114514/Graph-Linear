---
namespace: propagation
imports:
  - model.md
  - records.md
---

# Disjoint batches of senders

We first give a naming procedure on a set of vertices with ordered initial colors. Its probabilistic input is a bound on conditional probabilities. In particular, conditioning on the colors need not preserve a product distribution.

---

<a id="propagation::def::reservoir"></a>`def::reservoir` << [model::def::input](model.md#model::def::input), [model::def::canonical](model.md#model::def::canonical)

**Definition (Available rows).**
Work at order $N$ and put $d=2^{20}$, $h_0=40$ and $r_0=2^{14}$. A set $W$ of at least $N/16$ vertices comes with initial ordered cells of size at most $N2^{-r_0}$. Each edge indicator on $W$ is the sum modulo two of a fixed matrix entry and one auxiliary bit per unordered pair.
In the analysis expose $W$, the initial ordered partition, the fixed matrix and any other initial information, leaving the actual entries of the induced graph unexposed. In each such conditional law of positive probability, for every bit given all the other bits require that its conditional probability of being one lie in

$$
                         [d/(4N),4d/N].
$$

The requirement applies to all data of positive probability. The graph on $W$ is visible to the algorithm, the fixed matrix and bits are used only in the proof.

---

<a id="propagation::def::batch"></a>`def::batch` << [def::reservoir](#propagation::def::reservoir)

**Definition (Sending a batch).**
A batch consists of a set $S$ of previously unused senders partitioned into ordered cells. Write $s=2^{-h}$ and $\beta=2^{-r}$. We require

$$
 sN\le |S|\le 2sN,\qquad |C|\le \beta N\quad\text{for every sender cell }C.
$$

The unused vertices outside $S$ receive the multiset of colors of their neighbors in $S$ as a sorted word. The eligible cells for the next batch are the classes of identical nonempty words of size at most a specified cutoff. Rank them first by length and then lexicographically.
Take a prefix of whole eligible cells, stopping as soon as a specified target size is reached. For the first batch do this in the given initial order. A batch retires all its senders. Earlier receiver colors need not be retained.

---

<a id="propagation::lem::renew"></a>`lem::renew` << [def::reservoir](#propagation::def::reservoir), [def::batch](#propagation::def::batch)

**Lemma (A supply of small cells).**
Suppose $h_0\le h=O(1+\log\log N)$, $r\ge h+1$ and there are at least $N/32$ receivers. For $k\in\{1,2\}$ put $r'=k(r-h)-20$ and assume $1\le r'\le(\log N)/8$. With cutoff $N2^{-r'}$ at least $2s^k N$ vertices are eligible, except with probability at most $\exp(-\Omega(N^{2/3}))$. This holds given any history of the earlier sends in which only incidences at retired vertices have been inspected.

**Proof.**
At the start of each batch no edge between two unretired points has been inspected in this procedure. We can reveal each old sender's entire row. No pair between the current senders and the current receivers has been examined. By averaging, the conditional bounds in [reservoir](#propagation::def::reservoir) hold given any subset of the other bits or functions of those bits.

Call a row good when it has exactly $k$ ones among the auxiliary bits into $S$ and these are in distinct cells. Even given every other receiver row into $S$, its probability of being good is at least

$$
 \frac{(sN/2)^k}{k!}\left(\frac{d}{4N}\right)^k(1-4d/N)^{2sN}
                         \ge (ds)^k/512.
$$

Indeed after choosing one position there are at least $sN/2$ choices outside its cell. Each prescribed pattern can be estimated one bit at a time. The last factor is at least $1/2$ for large $N$. For any prescribed word, the probability of a good row giving it is at most $(4d\beta)^k$. The counts changed from their fixed values specify the $k$ affected cells, each with at most $\beta N$ possible positions.

Fix at most $2^{r'}$ representative receivers and expose their words. Each remaining row, even after earlier rows have been exposed, has probability at least

$$
 (ds)^k/512-(2^{r'}+1)(4d\beta)^k\ge (ds)^k/1024
$$

to be good and avoid both those words and the empty word. At least $N/40$ rows remain. Revealing them in sequence, their success count dominates a binomial variable of mean at least $4s^kN$. For example use an independent uniform variable at each step, declaring success when it is below the conditional success probability.
By [tails](model.md#model::lem::tails) the lower tail costs $\exp(-\Omega(Ns^k))$. There are at most $N^{2^{r'}+1}$ possible sets of representatives. Since $2^{r'}\le N^{1/8}$ and $s$ is inverse polylogarithmic or larger, a union bound gives the claim. In particular one may take a representative for every word whose multiplicity exceeds the cutoff.
$\blacksquare$

---

<a id="propagation::def::schedule"></a>`def::schedule` << [def::reservoir](#propagation::def::reservoir), [def::batch](#propagation::def::batch)

**Definition (The naming procedure).**
Start at $(h_0,r_0)$ by taking the shortest prefix of all initial cells reaching $2^{-h_0}N$. Then apply the following rules, always using the new $h$ to specify the target $2^{-h}N$ and the new $r$ to specify the cutoff $2^{-r}N$.

- A stage starting with $h=h_0+i$, $i=0,1,\ldots$, first uses the update $(h,r)\gets(2h,2(r-h)-20)$.
- Follow this with $(h,r)\gets(h-1,r-h-20)$ until $h=h_0+i+1$.
- The first time the doubling update reaches $r\ge\lfloor(\log N)/16\rfloor$, use the decreasing updates down to $h=h_0$ instead and end the stages.

Use the resulting batch once more. Name the receivers with unique nonempty words in word order. The procedure declines on insufficient supply, failure of a size requirement, or if the return value has fewer than $\eta N$ names. Here $\eta=(2^{-h_0}d/8)^{128}/(2000\cdot128!)$.
It can decline immediately when $\lfloor(\log N)/16\rfloor\le r_0$ or if a batch has fewer than $N/32$ receivers, $r<h+1$, or an update has $r'$ outside $[1,\lfloor(\log N)/8\rfloor]$. These constants serve an existence proof.

---

<a id="propagation::prop::names"></a>`prop::names` << [def::schedule](#propagation::def::schedule), [def::reservoir](#propagation::def::reservoir), [def::batch](#propagation::def::batch), [model::def::input](model.md#model::def::input)

**Proposition (Linear work and a positive fraction of names).**
The procedure is invariant and costs $O(N+m)$ on every input of order $N$ and size $m$. Under the conditional bounds in [reservoir](#propagation::def::reservoir) its probability of declining is at most $\exp(-\Omega(N^{2/3}))$ for sufficiently large $N$.

**Proof.**
In a doubling update the target is $s^2N$, and in a decreasing update it is $2sN$. Thus [renew](#propagation::lem::renew) provides enough receivers. A last cell no larger than the target gives the required factor of two for the batch size.

For a complete stage put $h_i=40+i$ and let $r_i$ be its starting exponent. The doubling and the following $h_i-1$ updates give

$$
 r_{i+1}\ge 2r_i-4h_i^2,\qquad
 r_i\ge 2^i\left(r_0-\sum_{l\ge0}4(40+l)^2\,2^{-l-1}\right)>9000\cdot2^i .
$$

Indeed the loss after doubling is at most $2h_i+20+(h_i-1)(2h_i+20)$. Thus only $O(1+\log\log N)$ stages are needed. The exponents never exceed $(\log N)/8$, and the lower bound at the end of a complete stage ensures $r\ge h+1$ also during that stage. In the last stage the return to $40$ costs $O((1+\log\log N)^2)$ in the exponent. Consequently the last batch has size at least $2^{-40}N$, and each of its cells has at most $N^{1-1/32}$ vertices.

The total batch size per complete stage is at most $8\cdot2^{-h_i}N$ by a geometric sum. The last return adds at most $8\cdot2^{-40}N$. Fewer than $N/64$ senders are used, so the receiver requirement holds throughout. A union bound over the conditional failures is sufficient.

For the last send let $k=128$ and $s=2^{-40}$. The same counting gives conditional probability at least $1000\eta$ of a good row, since even excluding $127$ cells leaves at least $sN/2$ positions. The probability of a good row giving any specified word is at most

$$
                    (4dN^{-1/32})^{128}=O(N^{-4}).
$$

Thus at least $5\eta N$ good rows have nonempty words except with probability $\exp(-\Omega(N))$, by the same binomial comparison. If fewer than $\eta N$ words are unique, at least $4\eta N$ good rows collide.
Within each repeated word one may pair at least a third of its good rows with other rows disjointly, using an arbitrary partner if there is just one good row. This gives $a=\lceil\eta N\rceil$ disjoint ordered pairs with the first row good. Given all second rows, expose first rows successively.
Agreement in the fixed pairs costs at most $(O(N^{-4}))^a$, paying for the $N^{2a}$ choices. The exposed history never includes a pair between two unused vertices.

All choices use ordered cells and integer tests. Floors of logarithms can be computed from bit lengths, and products can be capped at the comparisons required. The fixed threshold involving $\eta$ uses only a constant number of words. For each send, number the sender cells locally. Only receivers of nonempty words need entries in the temporary array.
Provide local row indices by a single array of size $N$ with batch stamps. By [lists](records.md#records::lem::lists) the work is $O(1+|S|+\sum_{x\in S}\deg(x))$ including the scan for the next batch. Empty words are never selected. Disjointness pays for all scans, including on a declined attempt. $\blacksquare$
