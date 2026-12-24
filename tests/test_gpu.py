import numpy as np
from tinygpu.gpu import TinyGPU


def test_tinygpu_init():
    gpu = TinyGPU(num_threads=4, num_registers=8, mem_size=16)
    assert gpu.num_threads == 4
    assert gpu.num_registers == 8
    assert gpu.mem_size == 16
    assert gpu.registers.shape == (4, 8)
    assert gpu.memory.shape == (16,)
    assert gpu.pc.shape == (4,)
    assert gpu.active.shape == (4,)


def test_straight_line_code_runs_in_one_step():
    gpu = TinyGPU(num_threads=2, num_registers=4, mem_size=8)
    gpu.load_program([("SET", [("R", 0), 1]), ("ADD", [("R", 0), ("R", 0), 1])])
    gpu.step()
    assert np.all(gpu.registers[:, 0] == 2)
    assert not gpu.active.any()
