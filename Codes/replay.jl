#!/usr/bin/env julia
# Replay a saved instance without using the random number generator. Optional
# last argument exports the actual ordered text inputs and saved JSON answers.
include("src/GraphLinear.jl")
include("src/samples.jl")
include("src/records.jl")
using .GraphLinear, .Samples, .Records

function sample_at(dir,index)
    function load_at(f,part,offset)
        open(joinpath(dir,part,index.file*".bin")) do io
            seek(io,parse(Int,offset))
            return f(io)
        end
    end
    return load_at(read_sample,"inputs",index.input_offset),
           load_at(read_answers,"answers",index.answer_offset)
end

function replay(dir,n,c,id,exportdir=nothing)
    chosen = only(filter(r -> parse(Int,r.n)==n && parse(Float64,r.c)==c &&
                              parse(Int,r.id)==id,read_table(joinpath(dir,"samples.csv"))))
    data,answers = sample_at(dir,chosen)
    @assert data.G.n==n
    if exportdir !== nothing
        ispath(exportdir) && error("export directory already exists")
        mkpath(exportdir)
        write(joinpath(exportdir,"G.txt"),text_input(data.G))
    end
    for group in GROUPS
        h = data.H[group]
        if h === nothing
            @assert group === :B && !haskey(answers,group)
            println("B no_switch")
            continue
        end
        expected = answers[group]
        check_result(data.G,h,expected,group)
        stats = GraphLinear.PairStats()
        result = compare(Graph(data.G),Graph(h);stats)
        check_result(data.G,h,result,group)
        @assert expected.isomorphic == result.isomorphic && expected.canonical.edges == result.canonical.edges
        println("$(group)  n=$n  c=$c  id=$id  isomorphic=$(result.isomorphic)  ",
                "route=$(stats.G.route)  saved certificate valid  identical output=$(result==expected)")
        if exportdir !== nothing
            write(joinpath(exportdir,"H_$group.txt"),text_input(h))
            write(joinpath(exportdir,"answer_$group.json"),json_bytes(expected),"\n")
        end
    end
end

if abspath(PROGRAM_FILE)==@__FILE__
    length(ARGS) in (4,5) || error("usage: julia replay.jl STAGE_DIR N C ID [NEW_EXPORT_DIR]")
    replay(ARGS[1],parse(Int,ARGS[2]),parse(Float64,ARGS[3]),parse(Int,ARGS[4]),
           length(ARGS)==5 ? ARGS[5] : nothing)
end
