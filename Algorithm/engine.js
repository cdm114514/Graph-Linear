"use strict";
function createGraphSolver() {
    const ids = (n) => Array.from({ length: n }, (_, i) => i);
    const rows = (n) => ids(n).map(() => []);
    const ordered = (a, b) => a < b ? [a, b] : [b, a];
    const byNum = (a, b) => a - b;
    function compare(a, b) {
        if (typeof a === "number" && typeof b === "number")
            return a - b;
        if (typeof a === "number" || typeof b === "number")
            throw Error("Key shape");
        for (let i = 0; i < Math.min(a.length, b.length); i++) {
            const d = compare(a[i], b[i]);
            if (d)
                return d;
        }
        return a.length - b.length;
    }
    function rank(keys) {
        const ix = ids(keys.length).sort((a, b) => compare(keys[a], keys[b]));
        const result = [];
        let r = 0;
        ix.forEach((v, i) => {
            if (!i || compare(keys[v], keys[ix[i - 1]]) !== 0)
                r++;
            result[v] = r;
        });
        return result;
    }
    function singles(list, keys) {
        const order = list.slice().sort((a, b) => compare(keys[a], keys[b]));
        return order.filter((v, i) => (!i || compare(keys[v], keys[order[i - 1]]) !== 0)
            && (i + 1 === order.length || compare(keys[v], keys[order[i + 1]]) !== 0));
    }
    function hist(a) {
        const sizes = Array(Math.max(0, ...a)).fill(0);
        for (const c of a)
            sizes[c - 1]++;
        return sizes;
    }
    function normalize(g) {
        if (!Number.isInteger(g.n) || g.n < 1 || g.n > 64)
            throw Error("Order out of range");
        const edges = g.edges.map(([x, y]) => {
            if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= g.n || y >= g.n || x === y)
                throw Error("Invalid edge");
            return ordered(x, y);
        }).sort(compare);
        if (edges.some((e, i) => i > 0 && compare(e, edges[i - 1]) === 0))
            throw Error("Duplicate edge");
        return { n: g.n, edges };
    }
    function adjacency(g) {
        const adj = rows(g.n);
        for (const [v, w] of g.edges) {
            adj[v].push(w);
            adj[w].push(v);
        }
        return adj;
    }
    function complement(g) {
        const adj = adjacency(g), edges = [];
        for (let u = 0; u < g.n; u++)
            for (let v = u + 1; v < g.n; v++)
                if (!adj[u].includes(v))
                    edges.push([u, v]);
        return { n: g.n, edges };
    }
    function relabel(g, label) {
        if (label.length !== g.n || compare([...label].sort(byNum), ids(g.n)) !== 0)
            throw Error("Not a permutation");
        return g.edges.map(([a, b]) => ordered(label[a], label[b])).sort(compare);
    }
    function inverse(order) {
        const result = [];
        order.forEach((v, i) => { result[v] = i; });
        return result;
    }
    function components(vertices, adjacent) {
        const seen = new Set(), parts = [];
        for (const first of vertices) {
            if (seen.has(first))
                continue;
            seen.add(first);
            const part = [first];
            for (const u of part)
                for (const v of vertices) {
                    if (!seen.has(v) && adjacent(u, v)) {
                        part.push(v);
                        seen.add(v);
                    }
                }
            parts.push(part);
        }
        return parts;
    }
    function peel(adj) {
        const vs = ids(adj.length), alive = vs.map(() => true), layers = [];
        const degree = adj.map(x => x.length);
        let next = vs.filter(v => degree[v] < 2);
        while (next.length) {
            layers.push(next);
            for (const v of next)
                alive[v] = false;
            const after = [];
            for (const v of next)
                for (const w of adj[v])
                    if (alive[w] && --degree[w] === 1)
                        after.push(w);
            next = after;
        }
        const core = vs.map(v => alive[v] ? adj[v].filter(w => alive[w]) : []);
        const branch = vs.filter(v => core[v].length >= 3);
        const paths = [], cycles = [], used = new Set();
        for (const u of branch)
            for (const w of core[u]) {
                if (core[w].length !== 2) {
                    if (u < w)
                        paths.push({ u, v: w, inside: [] });
                }
                else if (!used.has(w)) {
                    const inside = [];
                    let prev = u, v = w;
                    while (core[v].length === 2) {
                        inside.push(v);
                        used.add(v);
                        [prev, v] = [v, core[v][0] === prev ? core[v][1] : core[v][0]];
                    }
                    paths.push({ u, v, inside });
                }
            }
        for (const u of vs)
            if (core[u].length === 2 && !used.has(u)) {
                let prev = core[u][1], v = u;
                const cycle = [];
                while (!used.has(v)) {
                    used.add(v);
                    cycle.push(v);
                    [prev, v] = [v, core[v][0] === prev ? core[v][1] : core[v][0]];
                }
                cycles.push(cycle);
            }
        const arcs = vs.map(() => []);
        paths.forEach(({ u, v }, id) => {
            arcs[u].push({ from: u, to: v, id: 2 * id });
            arcs[v].push({ from: v, to: u, id: 2 * id + 1 });
        });
        return { alive, layers, core, branch, paths, cycles, arcs };
    }
    function treeCode(root, r, inspect, arcs, marked) {
        const seen = new Set([root]), q = [[root, -1, 0]], words = [], kids = [];
        for (const [v, back, depth] of q) {
            kids[v] = [];
            for (const a of arcs[v]) {
                if (a.id === back)
                    continue;
                if (seen.has(a.to))
                    return null;
                if (depth === inspect)
                    continue;
                seen.add(a.to);
                kids[v].push(a.to);
                q.push([a.to, a.id ^ 1, depth + 1]);
            }
        }
        for (const [v, , d] of q.reverse())
            if (d <= r)
                words[v] = [marked[v] ? 2 : 1, ...(d === r ? [] : kids[v].map(x => words[x]).sort(compare).flat()), 0];
        return words[root];
    }
    function messages(arcs, seeds, reach) {
        const chi = arcs.map(() => [1, 0, 0, 0, 0]), back = [];
        const queue = [];
        const waves = [];
        seeds.forEach((s, i) => {
            chi[s] = [0, i + 1, 0, 0, 0];
            for (const arc of arcs[s])
                queue.push({ arc, depth: 1, name: i + 1 });
        });
        for (const { arc, depth, name } of queue) {
            const v = arc.to, [tag, t1, a, t2] = chi[v];
            if (!tag || t2)
                continue;
            if (!t1) {
                chi[v] = [1, depth, name, 0, 0];
                back[v] = arc.id ^ 1;
            }
            else
                chi[v] = [1, t1, a, depth, name];
            if (!waves[depth - 1])
                waves[depth - 1] = { hits: [], colors: chi.slice() };
            waves[depth - 1].hits.push([arc.from, v, name, arc.id]);
            waves[depth - 1].colors[v] = chi[v];
            if (depth < reach)
                for (const b of arcs[v])
                    if ((b.id === back[v]) === !!t1)
                        queue.push({ arc: b, depth: depth + 1, name });
        }
        return { chi, waves };
    }
    function forest(adj, alive) {
        const n = alive.length, vs = ids(n), kids = rows(n);
        const roots = vs.filter(v => alive[v]), free = [];
        const seen = new Set(roots);
        function orient(v, parent) {
            seen.add(v);
            for (const w of adj[v])
                if (w !== parent && !seen.has(w)) {
                    kids[v].push(w);
                    orient(w, v);
                }
        }
        for (const v of roots)
            orient(v, -1);
        for (const a of vs)
            if (!seen.has(a)) {
                const part = [a], inside = new Set([a]);
                for (const v of part)
                    for (const w of adj[v])
                        if (!inside.has(w)) {
                            inside.add(w);
                            part.push(w);
                        }
                while (inside.size > 2) {
                    const leaves = Array.from(inside).filter(v => adj[v].filter(w => inside.has(w)).length < 2);
                    if (!leaves.length)
                        throw Error("Cycle outside the core");
                    leaves.forEach(v => inside.delete(v));
                }
                const mid = Array.from(inside);
                if (mid.length === 1) {
                    roots.push(mid[0]);
                    free.push(mid[0]);
                    orient(mid[0], -1);
                }
                else {
                    roots.push(kids.length);
                    free.push(kids.length);
                    kids.push(mid);
                    orient(mid[0], mid[1]);
                    orient(mid[1], mid[0]);
                }
            }
        const levels = [roots];
        while (levels[levels.length - 1].length)
            levels.push(levels[levels.length - 1].flatMap(v => kids[v]));
        const tree = [];
        for (const level of levels.reverse()) {
            const colors = rank(level.map(v => {
                kids[v].sort((u, w) => tree[u] - tree[w]);
                return [+(v >= n), kids[v].map(w => tree[w])];
            }));
            level.forEach((v, i) => { tree[v] = colors[i]; });
        }
        free.sort((a, b) => tree[a] - tree[b]);
        const walk = (v) => [...(v < n ? [v] : []), ...kids[v].flatMap(walk)];
        return { tree, free, walk };
    }
    function orientCycle(seq, tree) {
        const walks = [seq, [...seq].reverse()].flatMap(vs => vs.map((_, i) => vs.slice(i).concat(vs.slice(0, i))));
        const codes = walks.map(w => w.map(v => tree[v]));
        const pos = ids(codes.length).sort((a, b) => compare(codes[a], codes[b]))[0];
        return { code: codes[pos], walk: walks[pos] };
    }
    class Different extends Error {
    }
    function run(g, mode, panel, tests, replay, limit) {
        const n = g.n, vs = ids(n), frames = panel.frames;
        let checked = 0, visits = 0;
        function shot(kind, data = {}, test, i = 0) {
            frames.push({ kind, data, i, test });
            if (test !== undefined) {
                if (!replay)
                    tests.push({ kind, values: test });
                else {
                    const next = tests[checked++];
                    if (!next || next.kind !== kind)
                        throw Error("Inconsistent checkpoint order");
                    if (compare(next.values, test) !== 0)
                        throw new Different(kind);
                }
            }
        }
        shot("size", {}, [n, g.edges.length]);
        panel.comp = 2 * g.edges.length > n * (n - 1) / 2;
        const work = panel.comp ? complement(g) : g;
        const adj = adjacency(work), m = work.edges.length, degrees = adj.map(a => a.length);
        const b = Math.ceil(Math.log2(n + 2)), ell = Math.max(2, Math.ceil(Math.log2(b)));
        const paper = mode === "paper";
        panel.working = work.edges;
        if (panel.comp)
            shot("complement", { count: m });
        shot("degrees", { degrees }, hist(degrees.map(x => x + 1)));
        function complete(vertices, tags, matrix) {
            const colors = rank(tags), base = [];
            vertices.forEach((v, i) => { base[v] = colors[i]; });
            const parts = components(vertices, (x, y) => matrix[x][y] !== 0 || matrix[y][x] !== 0);
            const sizes = parts.map(p => p.length).sort(byNum);
            shot("parts", { vertices, parts, sizes, colors }, sizes);
            if (!vertices.length)
                return [];
            const stableCells = [], searchCells = [];
            let trial;
            function certificate(order) {
                return [order.map(v => base[v]), order.map(v => order.flatMap((u, i) => matrix[v][u] ? [[i + 1, matrix[v][u]]] : []))];
            }
            function solve(part) {
                function stable(initial) {
                    let color = initial;
                    let num = new Set(color).size;
                    while (num < part.length) {
                        const signatures = part.map((v, i) => {
                            const out = [], incoming = [];
                            part.forEach((u, j) => {
                                if (matrix[v][u])
                                    out.push([matrix[v][u], color[j]]);
                                if (matrix[u][v])
                                    incoming.push([matrix[u][v], color[j]]);
                            });
                            return [color[i], out.sort(compare), incoming.sort(compare)];
                        });
                        color = rank(signatures);
                        if (Math.max(...color) === num)
                            break;
                        num = Math.max(...color);
                    }
                    return color;
                }
                const twin = (u, v) => base[u] === base[v] &&
                    matrix[u][u] === matrix[v][v] && matrix[u][v] === matrix[v][u] &&
                    part.every(w => w === u || w === v ||
                        (matrix[u][w] === matrix[v][w] && matrix[w][u] === matrix[w][v]));
                const start = stable(part.map(v => base[v]));
                const classes = (col) => {
                    const cells = new Map();
                    for (const i of ids(part.length).sort((x, y) => col[x] - col[y])) {
                        if (!cells.has(col[i]))
                            cells.set(col[i], []);
                        cells.get(col[i]).push(i);
                    }
                    return Array.from(cells.values());
                };
                for (const cell of classes(start)) {
                    const block = cell.map(i => part[i]);
                    stableCells.push(block);
                    if (cell.length > 1)
                        searchCells.push(block);
                }
                if (new Set(part.map(v => base[v])).size === part.length)
                    return [...part].sort((a, b) => base[a] - base[b]);
                let best;
                function search(col, prefix) {
                    if (++visits > limit)
                        throw Error("LIMIT");
                    const cells = classes(col);
                    const path = prefix.concat([cells.map(a => a.length)]);
                    if (best && compare(path, best.path.slice(0, path.length)) > 0)
                        return;
                    const target = cells.filter(a => a.length > 1).sort((a, b) => a.length - b.length)[0];
                    if (!target) {
                        const order = cells.flat().map(i => part[i]);
                        const cert = certificate(order);
                        if (!best || compare([path, cert], [best.path, best.cert]) < 0)
                            best = { path, cert, order };
                        return;
                    }
                    const reps = [];
                    for (const x of target)
                        if (!reps.some(y => twin(part[x], part[y])))
                            reps.push(x);
                    for (const x of reps.reverse()) {
                        const next = stable(col.map((c, i) => 2 * c - (i === x ? 1 : 0)));
                        if (!trial)
                            trial = { part, target: target.map(i => part[i]), chosen: part[x],
                                cells: classes(next).map(cell => cell.map(i => part[i])) };
                        search(next, path);
                    }
                }
                search(start, []);
                if (!best)
                    throw Error("Missing certificate");
                return best.order;
            }
            const records = parts.map(part => {
                const order = solve(part);
                return { order, key: [part.length, certificate(order)] };
            }).sort((a, b) => compare(a.key, b.key));
            const result = records.flatMap(x => x.order);
            shot("search", { vertices, stableCells, searchCells, trial, visits, order: result });
            return result;
        }
        function kernel() {
            const { alive, layers, core, branch, paths, cycles, arcs } = peel(adj);
            const coreVs = vs.filter(v => alive[v]);
            const leaves = vs.map(v => adj[v].filter(w => adj[w].length === 1).length);
            const threshold = paper ? ell ** 5 : 1, radius = paper ? ell ** 2 : 2, reach = paper ? ell ** 8 : 12;
            const inspect = paper ? 3 * radius : radius;
            const candidates = branch.filter(v => leaves[v] >= threshold);
            const degree = Math.max(0, ...branch.map(v => core[v].length));
            const removed = [];
            layers.forEach((layer, i) => {
                removed.push(...layer);
                shot("peel", { layer, removed: removed.slice(), rounds: layers.length }, undefined, i + 1);
            });
            const info = { branch, paths, cycles, coreVs, candidates, leaves, degree, threshold, radius, inspect, reach };
            shot("kernel", info, [coreVs.length, branch.length, paths.length, cycles.length, candidates.length, degree]);
            const cost = candidates.length ? candidates.length * (degree + 1) ** (inspect + (paper ? 2 : 1)) : 0;
            const budget = paper ? n : 256 * (n + m);
            if (cost > budget && mode !== "kernel") {
                shot("decline", { reason: "budget", cost, budget });
                return null;
            }
            const valid = [], codes = [], bits = leaves.map(x => x > 0);
            if (cost <= budget)
                for (const v of candidates) {
                    const code = treeCode(v, radius, inspect, arcs, bits);
                    if (code !== null) {
                        valid.push(v);
                        codes[v] = code;
                    }
                }
            const seeds = singles(valid, codes);
            if (branch.length)
                shot("seeds", { ...info, valid, seeds, codes, skipped: cost > budget });
            const { chi, waves } = messages(arcs, seeds, reach);
            waves.forEach((wave, i) => shot("message", { ...info, seeds, ...wave }, undefined, i + 1));
            const named = singles(branch, chi), rest = branch.filter(v => !named.includes(v));
            shot("names", { ...info, named, rest, seeds, chi }, [seeds.length, rest.length]);
            const maxRest = paper ? 2 ** Math.min(ell ** 10, 100) : Math.max(64, Math.floor(n / 32));
            if (rest.length > maxRest && mode !== "kernel") {
                shot("decline", { reason: "rest" });
                return null;
            }
            panel.route = "kernel";
            const { tree, free, walk } = forest(adj, alive);
            const pos = vs.map(v => named.indexOf(v) + 1);
            const buckets = new Map();
            function add(x, y, word) {
                const index = x * n + y;
                if (!buckets.has(index))
                    buckets.set(index, { x, y, words: [] });
                buckets.get(index).words.push(word);
            }
            const decorated = paths.map(({ u, v, inside }) => {
                let seq = inside, word = inside.map(w => tree[w]);
                const rev = [...word].reverse();
                if (u === v && compare(rev, word) < 0) {
                    seq = [...seq].reverse();
                    word = rev;
                }
                if (!pos[u] || !pos[v]) {
                    add(u, v, word);
                    if (u !== v)
                        add(v, u, rev);
                }
                return { u, v, seq, word };
            });
            const pairs = Array.from(buckets.values());
            const codes2 = rank(pairs.map(p => p.words.sort(compare)));
            const external = vs.map(() => []);
            const relation = vs.map(() => vs.map(() => 0));
            pairs.forEach(({ x, y }, i) => {
                if (!pos[x]) {
                    if (pos[y])
                        external[x].push([pos[y], codes2[i]]);
                    else
                        relation[x][y] = codes2[i];
                }
            });
            const tags = rest.map(v => [chi[v], tree[v], external[v].sort(compare)]);
            const branchOrder = named.concat(complete(rest, tags, relation));
            const ix = inverse(branchOrder);
            const oriented = decorated.filter(p => p.seq.length).map(({ u, v, seq, word }) => {
                if (ix[u] > ix[v])
                    return { a: ix[v], b: ix[u], seq: [...seq].reverse(), word: [...word].reverse() };
                return { a: ix[u], b: ix[v], seq, word };
            }).sort((a, b) => compare([a.a, a.b, a.word], [b.a, b.b, b.word]));
            const necklaces = cycles.map(seq => orientCycle(seq, tree)).sort((a, b) => compare(a.code, b.code));
            const roots = [...branchOrder, ...oriented.flatMap(x => x.seq), ...necklaces.flatMap(x => x.walk), ...free];
            const order = roots.flatMap(walk);
            shot("restore", { coreVs, branch, paths, cycles, free: free.length, order, tree: tree.slice(0, n) });
            return order;
        }
        function refine() {
            panel.route = "refine";
            function split(old, selected) {
                const by = new Set(selected);
                const bags = adj.map(row => row.filter(w => by.has(w)).map(w => old[w]).sort(byNum));
                return { bags, color: rank(vs.map(v => [old[v], bags[v]])) };
            }
            let { color } = split(rank(degrees), vs);
            const degreeBags = adj.map(row => row.map(w => degrees[w]).sort(byNum));
            shot("two", { color, degreeBags }, hist(color));
            let z = Math.min(n, paper ? ell ** 6 : Math.max(2, ell)), round = 0;
            while (true) {
                const counts = hist(color);
                const big = counts.filter(a => a * z > n).reduce((a, b) => a + b, 0);
                if (big * (paper ? 1e10 : 4) > n) {
                    if (paper)
                        return full();
                    break;
                }
                if (z === n || counts.length === n)
                    break;
                const selected = [];
                for (let c = 1; c <= counts.length && selected.length * ell < n; c++) {
                    const cell = vs.filter(v => color[v] === c);
                    if (cell.length * z <= n && degrees[cell[0]] * n <= 4 * m)
                        selected.push(...cell);
                }
                if (selected.length * ell < n) {
                    if (paper)
                        return full();
                    break;
                }
                const before = color;
                const out = split(color, selected);
                color = out.color;
                shot("select", { selected, before, color, bags: out.bags, z, ell }, hist(color), ++round);
                z = Math.min(n, z * z);
            }
            const fixed = [];
            let active = vs;
            for (let i = 0; i <= b; i++) {
                const sizes = hist(active.map(v => color[v]));
                const batch = active.filter(v => sizes[color[v] - 1] === 1).sort((a, b) => color[a] - color[b]);
                shot("batch", { batch, color, active, fixed: fixed.slice() }, sizes, i + 1);
                if (!batch.length)
                    break;
                fixed.push(...batch);
                active = active.filter(v => !batch.includes(v));
                if (i === b || !active.length)
                    break;
                const index = vs.map(v => batch.indexOf(v) + 1);
                const ranks = rank(active.map(v => [color[v], adj[v].map(w => index[w]).filter(Boolean).sort(byNum)]));
                const next = color.slice();
                active.forEach((v, j) => { next[v] = ranks[j]; });
                color = next;
            }
            const index = vs.map(v => fixed.indexOf(v) + 1);
            const tags = active.map(v => [color[v], adj[v].map(w => index[w]).filter(Boolean).sort(byNum)]);
            const matrix = vs.map(v => vs.map(w => Number(adj[v].includes(w))));
            return fixed.concat(complete(active, tags, matrix));
        }
        function full() {
            panel.route = "full";
            shot("full", {});
            return complete(vs, vs.map(() => 1), vs.map(v => vs.map(w => Number(adj[v].includes(w)))));
        }
        const order = (mode === "refine" || (mode === "auto" && m > 6 * n) ? null : kernel()) ?? refine();
        if (replay && checked !== tests.length)
            throw Error("Incomplete trace");
        const label = inverse(order), edges = relabel(g, label);
        shot("canonical", { label, edges });
        return { n, label, edges };
    }
    function solve(left, right, mode = "auto", limit = 60000) {
        if (!["auto", "kernel", "refine", "paper"].includes(mode))
            throw Error("Unknown mode");
        const g = normalize(left), h = normalize(right);
        const fresh = () => ({ frames: [], working: [], route: "", comp: false });
        const a = fresh(), b = fresh(), checks = [];
        const canonical = run(g, mode, a, checks, false, limit);
        let other = null, rejection = null, mapping = null;
        try {
            other = run(h, mode, b, checks, true, limit);
        }
        catch (ex) {
            if (ex instanceof Different)
                rejection = ex.message;
            else
                throw ex;
        }
        if (other) {
            if (compare(canonical.edges, other.edges) !== 0)
                rejection = "canonical";
            else {
                const back = inverse(other.label);
                mapping = canonical.label.map(i => back[i]);
                if (g.n !== h.n || compare(relabel(g, mapping), h.edges) !== 0)
                    throw Error("Mapping verification");
            }
        }
        return { left: a, right: b, canonical, other, mapping, isomorphic: mapping !== null, rejection };
    }
    return { solve, normalize, adjacency, complement, relabel, compare };
}
const GL = createGraphSolver();
function createSamples() {
    const array = (n) => Array.from({ length: n }, (_, i) => i);
    function seeded(seed) {
        return () => {
            seed = (seed + 0x6D2B79F5) | 0;
            let v = seed;
            v = Math.imul(v ^ (v >>> 15), v | 1);
            v ^= v + Math.imul(v ^ (v >>> 7), v | 61);
            return ((v ^ (v >>> 14)) >>> 0) / 4294967296;
        };
    }
    function shuffle(xs, draw) {
        const a = xs.slice();
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(draw() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }
    function random(n, p, draw = Math.random, F) {
        if (!(p >= 0 && p <= 1))
            throw Error("p");
        if (F && F.n !== n)
            throw Error("n");
        const adjacent = F && GL.adjacency(GL.normalize(F)).map(row => new Set(row));
        const edges = [];
        for (let u = 0; u < n; u++)
            for (let v = u + 1; v < n; v++) {
                const probability = !adjacent || adjacent[u].has(v) ? p : 1 - p;
                if (draw() < probability)
                    edges.push([u, v]);
            }
        return GL.normalize({ n, edges });
    }
    function cycle(n) {
        if (n < 3)
            throw Error("cycle");
        return GL.normalize({ n, edges: array(n).map(v => [v, (v + 1) % n]) });
    }
    function swap(g, draw) {
        const { n, edges } = g;
        if (n < 4 || edges.length < 2 || n * (n - 1) / 2 - edges.length < 2)
            throw Error("noSwitch");
        const adj = array(n).map(() => new Set());
        for (const [u, v] of edges) {
            adj[u].add(v);
            adj[v].add(u);
        }
        const list = shuffle(edges, draw);
        for (let i = 0; i < list.length; i++) {
            const [a, b] = list[i];
            for (let j = i + 1; j < list.length; j++) {
                const [x, y] = list[j];
                if (a === x || a === y || b === x || b === y)
                    continue;
                const ways = draw() < .5 ? [[x, y], [y, x]] : [[y, x], [x, y]];
                for (const [c, d] of ways)
                    if (!adj[a].has(c) && !adj[b].has(d)) {
                        list[i] = [a, c];
                        list[j] = [b, d];
                        return GL.normalize({ n, edges: list });
                    }
            }
        }
        throw Error("noSwitch");
    }
    function generate(g, kind, p, draw = Math.random) {
        const n = g.n;
        switch (kind) {
            case "shuffle": return { n, edges: GL.relabel(g, shuffle(array(n), draw)) };
            case "random": return random(n, p, draw);
            case "count": {
                const all = GL.complement({ n, edges: [] }).edges;
                return GL.normalize({ n, edges: shuffle(all, draw).slice(0, g.edges.length) });
            }
            case "switch": return swap(g, draw);
            case "flip": {
                if (n < 2)
                    throw Error("noPair");
                const a = Math.floor(draw() * n);
                let b = Math.floor(draw() * (n - 1));
                if (b >= a)
                    b++;
                const x = Math.min(a, b), y = Math.max(a, b);
                const edges = g.edges.filter(([u, v]) => x !== u || y !== v);
                if (edges.length === g.edges.length)
                    edges.push([x, y]);
                return GL.normalize({ n, edges });
            }
            case "complement": return GL.complement(g);
            default: throw Error("manual");
        }
    }
    function preset(id) {
        let g, h, F, mode = "auto", kind = "shuffle", p = .21;
        switch (id) {
            case "intro":
                g = random(14, p, seeded(287));
                break;
            case "template":
                F = cycle(10);
                p = .85;
                g = random(F.n, p, seeded(27), F);
                break;
            case "seeds":
            case "refinement": {
                const edges = [[0, 14], [1, 15], [7, 16]];
                for (let i = 0; i < 7; i++)
                    for (const j of [0, 1, 3])
                        edges.push([i, 7 + (i + j) % 7]);
                g = GL.normalize({ n: 17, edges });
                p = .18;
                if (id === "refinement")
                    mode = "refine";
                break;
            }
            case "switched":
                g = GL.normalize({ n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] });
                h = GL.normalize({ n: 6, edges: [[0, 4], [1, 2], [2, 3], [1, 3], [4, 5]] });
                kind = "switch";
                p = .33;
                break;
            case "regular": {
                const cycle = array(8).map(v => [v, (v + 1) % 8]);
                g = GL.normalize({ n: 8, edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4],
                        [0, 4], [1, 5], [2, 6], [3, 7]] });
                h = GL.normalize({ n: 8, edges: cycle.concat([[0, 4], [1, 5], [2, 6], [3, 7]]) });
                mode = "refine";
                kind = "manual";
                p = .43;
                break;
            }
            case "dense":
                p = .8;
                g = random(11, p, seeded(56));
                break;
            case "pentagon":
                g = cycle(5);
                h = GL.complement(g);
                kind = "complement";
                p = .5;
                break;
            case "trees":
                g = GL.normalize({ n: 14, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [1, 5], [5, 6], [3, 7],
                        [8, 9], [9, 10], [9, 11], [11, 12]] });
                p = .13;
                break;
            default: throw Error("preset");
        }
        return { g, h: h ?? generate(g, "shuffle", p, seeded(134)), p, kind, mode, F };
    }
    const format = (g) => [g.n + " " + g.edges.length, ...g.edges.map(e => e.join(" "))].join("\n");
    function parse(text) {
        const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean).map(s => s.split(/\s+/));
        if (!lines.length || lines[0].length > 2 || !lines[0].every(v => /^\d+$/.test(v)))
            throw Error("header");
        const [n, m] = lines[0].map(Number);
        if (!Number.isInteger(n) || n < 1 || n > 64)
            throw Error("n");
        const edges = [], seen = new Set();
        for (const [i, tokens] of lines.slice(1).entries()) {
            if (tokens.length !== 2 || !tokens.every(v => /^\d+$/.test(v)))
                throw Error("edge:" + String(i + 2));
            const [a, b] = tokens.map(Number).sort((u, v) => u - v);
            if (a === b || a < 0 || b >= n)
                throw Error("edge:" + String(i + 2));
            if (seen.has(a + "-" + b))
                throw Error("duplicate:" + String(i + 2));
            seen.add(a + "-" + b);
            edges.push([a, b]);
        }
        if (m !== undefined && m !== edges.length)
            throw Error("count");
        return GL.normalize({ n, edges });
    }
    return { seeded, random, generate, preset, format, parse, cycle };
}
const Samples = createSamples();
if (typeof module !== "undefined" && module.exports)
    module.exports = { GL, Samples };
