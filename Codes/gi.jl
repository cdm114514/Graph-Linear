#!/usr/bin/env julia
include("src/GraphLinear.jl")
using .GraphLinear

const USAGE = """
julia gi.jl canon G [options]
julia gi.jl compare G H [options]
  --format edges|rows     vertex ids start at 0, '-' reads stdin
  --mode auto|kernel|refine|paper
  --stats                 write counters to stderr
  --early-stop            allow an unread suffix of a valid H (compare only)"""

with_input(f,path) = path == "-" ? f(stdin) : open(f,path,"r")

function main(args)
    if "--help" in args || "-h" in args
        println(USAGE)
        return
    end
    fmt, mode = :edges, :auto
    early, counters = false,false
    files = String[]
    i = 1
    while i <= length(args)
        x = args[i]
        if x in ("--format","--mode")
            i += 1
            i <= length(args) || throw(ArgumentError("missing argument for $x"))
            x == "--mode" ? (mode=Symbol(args[i])) : (fmt=Symbol(args[i]))
        elseif x == "--early-stop"
            early = true
        elseif x == "--stats"
            counters = true
        elseif startswith(x,"--")
            throw(ArgumentError("unknown option $x"))
        else
            push!(files,x)
        end
        i += 1
    end
    mode in MODES && fmt in (:edges,:rows) || throw(ArgumentError("bad mode or format"))
    ((length(files)==2 && files[1]=="canon" && !early) ||
     (length(files)==3 && files[1]=="compare")) || throw(ArgumentError(USAGE))
    count(==("-"),files) <= 1 || throw(ArgumentError("stdin may only be read once"))
    stats = files[1]=="canon" ? RunStats() : GraphLinear.PairStats()
    start = time_ns()
    result = with_input(files[2]) do first
        if files[1]=="canon"
            g = fmt === :edges ? read_graph(first) : read_rows(first)
            canonicalize(g;mode,stats)
        else
            with_input(files[3]) do second
                solve(first,second;mode,fmt,early_stop=early,stats)
            end
        end
    end
    write_json(stdout,result)
    println()
    flush(stdout)
    if counters
        wall = (time_ns()-start)/1e9
        fields = Dict{Symbol,Any}(k=>getfield(stats,k) for k in fieldnames(typeof(stats)))
        fields[:seconds_including_io] = wall
        write_json(stderr,fields)
        println(stderr)
    end
end

if abspath(PROGRAM_FILE) == @__FILE__
    try
        main(ARGS)
    catch err
        (err isa ArgumentError || err isa SystemError || err isa Base.IOError) || rethrow()
        showerror(stderr,err)
        println(stderr)
        exit(2)
    end
end
