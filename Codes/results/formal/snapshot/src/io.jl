# The optional match shortcut is only for a promised valid second input.
function read_graph(io::IO; match=nothing)
    head = split(readline(io))
    while isempty(head) && !eof(io)
        head = split(readline(io))
    end
    length(head) in (1,2) || throw(ArgumentError("expected graph header: n or n m"))
    n = parse(Int,head[1])
    n >= 0 || throw(ArgumentError("negative vertex count"))
    declared = length(head) == 2 ? parse(Int,head[2]) : nothing
    if declared !== nothing && !(0 <= declared <= widen(n)*(n-1)÷2)
        throw(ArgumentError("invalid edge count"))
    end
    if match !== nothing && (n != match.n || (declared !== nothing && declared != match.m))
        throw(Different("order or declared size"))
    end
    adj = empty_rows(n)
    m = 0
    for line in eachline(io)
        row = split(line)
        isempty(row) && continue
        length(row) == 2 || throw(ArgumentError("each edge must occupy one line"))
        add_edge!(adj, parse(Int,row[1]), parse(Int,row[2]))
        m += 1
        match !== nothing && m > match.m && throw(Different("excess edge"))
    end
    declared !== nothing && declared != m && throw(ArgumentError("edge count mismatch"))
    check_rows!(adj)
    return Graph(n,m,adj)
end

function read_rows(io::IO; match=nothing)
    head = split(readline(io))
    length(head) == 1 || throw(ArgumentError("expected the order alone before rows"))
    n = parse(Int,head[1])
    n >= 0 || throw(ArgumentError("negative vertex count"))
    match !== nothing && n != match.n && throw(Different("order"))
    adj = empty_rows(n)
    count = 0
    for i in 1:n
        row = split(readline(io))
        !isempty(row) && parse(Int,row[1]) == length(row)-1 ||
            throw(ArgumentError("wrong degree or missing row $(i-1)"))
        count += length(row)-1
        match !== nothing && count > 2*match.m && throw(Different("excess neighbor entries"))
        for j in 2:length(row)
            w = parse(Int,row[j])
            0 <= w < n && w != i-1 || throw(ArgumentError("invalid neighbor"))
            push!(adj[i],w+1)
        end
    end
    all(line -> isempty(strip(line)), eachline(io)) || throw(ArgumentError("extra input"))
    check_rows!(adj)
    # Each row of the transpose arrives already in sorted order.
    cursor = ones(Int,n)
    for i in 1:n, j in adj[i]
        cursor[j] <= length(adj[j]) && adj[j][cursor[j]] == i ||
            throw(ArgumentError("asymmetric adjacency"))
        cursor[j] += 1
    end
    return Graph(n,count÷2,adj)
end

function solve(first::IO, second::IO; mode=:auto, fmt=:edges,
               early_stop=false, stats=PairStats())
    fmt in (:edges,:rows) || throw(ArgumentError("unknown graph format"))
    reader = fmt === :edges ? read_graph : read_rows
    g = reader(first)
    h = try
        reader(second; match=early_stop ? g : nothing)
    catch e
        e isa Different || rethrow()
        return reject!(stats,canonicalize(g;mode,stats=stats.G),e.reason)
    end
    return compare(g,h;mode,stats)
end

# Small JSON writer for the numeric result schema and internal diagnostic names.
write_json(io::IO, ::Nothing) = print(io,"null")
write_json(io::IO, x::Real) = print(io,x)
write_json(io::IO, x::Symbol) = write_json(io,String(x))
function write_json(io::IO, s::AbstractString)
    print(io,'"')
    for c in s
        if c == '"' || c == '\\'
            print(io,'\\',c)
        elseif c < ' '
            print(io,"\\u",string(Int(c);base=16,pad=4))
        else
            print(io,c)
        end
    end
    print(io,'"')
end
function write_json(io::IO, xs::Union{Tuple,AbstractVector})
    print(io,'[')
    for (j,x) in enumerate(xs)
        j == 1 || print(io,',')
        write_json(io,x)
    end
    print(io,']')
end
function write_json(io::IO, data::Union{NamedTuple,AbstractDict,RunStats,PairStats})
    print(io,'{')
    fields = data isa Union{RunStats,PairStats} ?
        (k=>getfield(data,k) for k in fieldnames(typeof(data))) : pairs(data)
    first = true
    for (k,v) in fields
        data isa RunStats && v === -1 && continue
        first || print(io,',')
        first = false
        write_json(io,k)
        print(io,':')
        write_json(io,v)
    end
    print(io,'}')
end
function json_bytes(x)
    io = IOBuffer()
    write_json(io,x)
    return take!(io)
end
