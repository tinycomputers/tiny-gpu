"""Run the REAL TinyGPU simulator and dump execution history for the video."""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(ROOT, "src"))
from tinygpu.gpu import TinyGPU
from tinygpu.assembler import assemble_file

def run(kernel, threads, regs, mem, init, cycles, patch=None, window=16):
    path = os.path.join(ROOT, "examples", kernel)
    if patch:
        txt = open(path).read()
        for a, b in patch.items(): txt = txt.replace(a, b)
        path = os.path.join(os.path.dirname(__file__), "_tmp.tgpu")
        open(path, "w").write(txt)
    prog, labels = assemble_file(path)
    g = TinyGPU(num_threads=threads, num_registers=regs, mem_size=mem)
    for i, v in init.items(): g.memory[i] = v
    g.load_program(prog, labels)
    g.run(max_cycles=cycles)
    n = len(g.history_memory)
    return {
        "threads": threads, "regs": regs, "cycles": n, "window": window,
        "memory": [[int(x) for x in row[:window]] for row in g.history_memory],
        "pc": [[int(x) for x in row] for row in g.history_pc],
        "registers": [[[int(x) for x in t[:8]] for t in row] for row in g.history_registers],
        "program": [[ins, [str(a) for a in args]] for ins, args in prog],
    }

arr = [42, 7, 93, 18, 66, 3, 81, 25, 54, 12, 99, 36, 71, 60, 29, 8]
init = {i: v for i, v in enumerate(arr)}; init[16] = 9999
out = {
  "sort": run("odd_even_sort.tgpu", 8, 12, 256, init, 400, {"SET R1, 8": "SET R1, 16"}),
  "vecadd": run("vector_add.tgpu", 8, 8, 64, {**{i: i for i in range(8)}, **{8+i: i*2 for i in range(8)}}, 20, window=24),
  "reduce": run("reduce_sum.tgpu", 4, 12, 64, {i: i+1 for i in range(8)}, 60, window=8),
}
os.makedirs(os.path.join(os.path.dirname(__file__), "..", "public", "data"), exist_ok=True)
json.dump(out, open(os.path.join(os.path.dirname(__file__), "..", "public", "data", "sim.json"), "w"))
for k, v in out.items(): print(k, v["cycles"], v["memory"][-1])
