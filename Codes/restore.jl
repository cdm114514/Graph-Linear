#!/usr/bin/env julia
# Restore any one parameter cell from the compact archive. No timing. Keep
# the source archive read-only, including on a checksum failure.
include("src/GraphLinear.jl")
include("src/samples.jl")
include("src/records.jl")
using .GraphLinear, .Samples, .Records, SHA

function restore(source,destination,n,c)
    index = read_table(joinpath(source,"samples.csv"))
    rows = filter(r->parse(Int,r.n)==n && parse(Float64,r.c)==c,index)
    isempty(rows) && error("no such cell")
    filename = only(unique(r.file for r in rows))*".bin"
    inputs,answers = joinpath("inputs",filename),joinpath("answers",filename)
    hashes = Dict{String,String}()
    for line in eachline(joinpath(source,"binaries.sha256"))
        digest,name = split(line,"  ";limit=2)
        hashes[name] = digest
    end
    @assert haskey(hashes,inputs) && haskey(hashes,answers)
    root = parse(Int,first(read_table(joinpath(source,"raw.csv"))).root_seed)
    l = round(Int,2*c)
    @assert stem(n,l)*".bin"==filename
    ispath(destination) && error("destination already exists")
    mkpath(destination)
    mkdir(joinpath(destination,"inputs"))
    mkdir(joinpath(destination,"answers"))
    open(joinpath(destination,inputs),"w") do inp
        open(joinpath(destination,answers),"w") do ans
            for (id,r) in enumerate(rows)
                @assert id==parse(Int,r.id)
                @assert parse(Int,r.input_offset)==position(inp) && parse(Int,r.answer_offset)==position(ans)
                data = sample_graphs(root,n,l,id)
                @assert Tuple(parse(Int,r[k]) for k in seedfields)==values(data.seeds)
                check_input(data)
                write_sample(inp,data)
                outputs = Dict{Symbol,Any}()
                g = Graph(data.G)
                for group in GROUPS
                    h = data.H[group]
                    h===nothing && continue
                    result = compare(g,Graph(h))
                    check_result(data.G,h,result,group)
                    outputs[group] = result
                end
                write_answers(ans,outputs)
            end
        end
    end
    for name in (inputs,answers)
        path = joinpath(destination,name)
        bytes2hex(open(sha256,path))==hashes[name] ||
            error("checksum mismatch in $path. Check the archived Julia version and source.")
    end
    open(joinpath(destination,"samples.csv"),"w") do idx
        csvrow(idx,keys(rows[1])...)
        for r in rows
            csvrow(idx,values(r)...)
        end
    end
    println("PASS n=$n c=$c sources=$(length(rows)), identical SHA-256 for the inputs and answers")
end

if abspath(PROGRAM_FILE)==@__FILE__
    length(ARGS)==4 || error("usage: julia restore.jl STAGE_DIR NEW_DIR N C")
    restore(ARGS[1],ARGS[2],parse(Int,ARGS[3]),parse(Float64,ARGS[4]))
end
