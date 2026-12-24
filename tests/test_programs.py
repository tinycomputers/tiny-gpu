"""Run the example kernels and check their results against plain Python."""

from pathlib import Path

import numpy as np

from .helpers import run_source

EXAMPLES = Path(__file__).resolve().parent.parent / "examples"


def run_example(tmp_path, name, **kwargs):
    return run_source(tmp_path, (EXAMPLES / name).read_text(), **kwargs)


def test_vector_add(tmp_path):
    rng = np.random.default_rng(42)
    a, b = rng.integers(-100, 100, (2, 8))
    gpu = run_example(
        tmp_path, "vector_add.tgpu", threads=8, memory=np.concatenate([a, b])
    )
    assert gpu.memory[16:24].tolist() == (a + b).tolist()


def test_odd_even_sort(tmp_path):
    values = np.random.default_rng(42).integers(0, 100, 8)
    # The kernel compares one element past the array, so a large guard follows it.
    gpu = run_example(tmp_path, "odd_even_sort.tgpu", threads=4, memory=[*values, 9999])
    assert gpu.memory[:8].tolist() == sorted(values.tolist())


def test_reduce_sum(tmp_path):
    values = np.random.default_rng(42).integers(0, 100, 8)
    gpu = run_example(
        tmp_path,
        "reduce_sum.tgpu",
        threads=4,
        num_registers=12,
        mem_size=64,
        memory=values,
    )
    assert gpu.memory[0] == values.sum()


def test_block_shared_sum(tmp_path):
    values = np.random.default_rng(42).integers(0, 100, 8)
    gpu = run_example(
        tmp_path,
        "block_shared_sum.tgpu",
        grid=(2, 4),
        shared_size=4,
        mem_size=128,
        memory=values,
    )
    assert gpu.memory[100:102].tolist() == [values[:4].sum(), values[4:].sum()]


def test_loop(tmp_path):
    gpu = run_example(tmp_path, "test_loop.tgpu", threads=2)
    assert gpu.registers[:, 0].tolist() == [10, 10]


def test_compare(tmp_path):
    gpu = run_example(tmp_path, "test_cmp.tgpu", threads=8)
    assert gpu.registers[:, 0].tolist() == [1, 1, 1, 1, 1, 2, 3, 3]


def test_sync(tmp_path):
    gpu = run_example(tmp_path, "sync_test.tgpu", threads=8)
    assert gpu.memory[16:24].tolist() == [1] * 8


def test_kernel_args(tmp_path):
    gpu = run_example(tmp_path, "test_kernel_args.tgpu", threads=8, args=[10, 5])
    assert gpu.memory[:8].tolist() == list(range(15, 23))
