"""Small helpers shared by the simulator tests."""

import numpy as np

from tinygpu.assembler import assemble_file
from tinygpu.gpu import TinyGPU


def run_source(
    tmp_path,
    source,
    *,
    threads=1,
    grid=None,
    num_registers=8,
    mem_size=32,
    memory=None,
    shared_size=0,
    args=None,
    max_cycles=200,
):
    """Assemble `source`, run it, and return the simulator for inspection.

    `grid` is (num_blocks, threads_per_block) and defaults to one block.
    """
    path = tmp_path / "kernel.tgpu"
    path.write_text(source)
    program, labels = assemble_file(path)

    grid = grid or (1, threads)
    gpu = TinyGPU(
        num_threads=grid[0] * grid[1], num_registers=num_registers, mem_size=mem_size
    )
    if memory is not None:
        gpu.memory[: len(memory)] = np.asarray(memory, dtype=np.int32)
    gpu.load_kernel(program, labels, grid=grid, args=args, shared_size=shared_size)
    gpu.run_kernel(max_cycles=max_cycles)
    return gpu
