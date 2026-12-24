"""One or more tests per opcode, run through the real assembler and core."""

import pytest

from tinygpu.gpu import TinyGPU

from .helpers import run_source


def reg(gpu, index, tid=0):
    return int(gpu.registers[tid, index])


# --- data movement and arithmetic ---


def test_set_immediate_negative_and_register(tmp_path):
    gpu = run_source(tmp_path, "SET R0, 7\nSET R1, -3\nSET R2, R0\n")
    assert [reg(gpu, r) for r in (0, 1, 2)] == [7, -3, 7]


def test_add_register_and_immediate(tmp_path):
    gpu = run_source(tmp_path, "SET R0, 7\nSET R1, -9\nADD R2, R0, R1\nADD R3, R0, 5\n")
    assert (reg(gpu, 2), reg(gpu, 3)) == (-2, 12)


def test_mul_register_and_immediate(tmp_path):
    gpu = run_source(tmp_path, "SET R0, 7\nSET R1, -9\nMUL R2, R0, R1\nMUL R3, R0, 5\n")
    assert (reg(gpu, 2), reg(gpu, 3)) == (-63, 35)


def test_ld_immediate_and_register_address(tmp_path):
    gpu = run_source(
        tmp_path, "LD R0, 2\nSET R1, 3\nLD R2, R1\n", memory=[10, 11, 12, 13]
    )
    assert (reg(gpu, 0), reg(gpu, 2)) == (12, 13)


def test_st_immediate_and_register_address(tmp_path):
    gpu = run_source(tmp_path, "SET R0, 42\nSET R1, 5\nST 4, R0\nST R1, 43\n")
    assert gpu.memory[4:6].tolist() == [42, 43]


@pytest.mark.parametrize("op", ["SET 0, 1", "ADD 0, 1, 2", "MUL 0, 1, 2", "LD 0, 1"])
def test_destination_must_be_a_register(tmp_path, op):
    with pytest.raises(TypeError):
        run_source(tmp_path, op + "\n")


# --- control flow ---


def test_jmp_skips_code(tmp_path):
    gpu = run_source(tmp_path, "SET R0, 1\nJMP end\nSET R0, 2\nend:\nSET R1, 3\n")
    assert (reg(gpu, 0), reg(gpu, 1)) == (1, 3)


@pytest.mark.parametrize(
    "op, a, b, taken",
    [("BEQ", 4, 4, True), ("BEQ", 4, 5, False)]
    + [("BNE", 4, 5, True), ("BNE", 4, 4, False)],
)
def test_compare_and_branch(tmp_path, op, a, b, taken):
    source = f"SET R0, {a}\nSET R1, {b}\n{op} R0, R1, end\nSET R2, 1\nend:\nSET R3, 1\n"
    gpu = run_source(tmp_path, source)
    assert (reg(gpu, 2), reg(gpu, 3)) == (0 if taken else 1, 1)


@pytest.mark.parametrize("a, b, flags", [(5, 5, 0b001), (4, 5, 0b010), (6, 5, 0b100)])
def test_cmp_sets_exactly_one_flag(tmp_path, a, b, flags):
    gpu = run_source(tmp_path, f"SET R0, {a}\nCMP R0, {b}\n")
    assert int(gpu.flags[0]) == flags


@pytest.mark.parametrize("op, taken_for", [("BRLT", -1), ("BRZ", 0), ("BRGT", 1)])
@pytest.mark.parametrize("value", [-1, 0, 1])
def test_flag_branches(tmp_path, op, taken_for, value):
    source = f"SET R0, {value}\nCMP R0, 0\n{op} end\nSET R1, 1\nend:\nSET R2, 1\n"
    gpu = run_source(tmp_path, source)
    assert (reg(gpu, 1), reg(gpu, 2)) == (0 if value == taken_for else 1, 1)


def test_threads_branch_independently(tmp_path):
    source = "CMP R7, 2\nBRLT low\nSET R0, 20\nJMP end\nlow:\nSET R0, 10\nend:\n"
    gpu = run_source(tmp_path, source, threads=4)
    assert gpu.registers[:, 0].tolist() == [10, 10, 20, 20]


def test_closing_jump_to_self_halts(tmp_path):
    # The examples end with `done: JMP done`. The core treats a jump to itself as
    # "PC unchanged" and moves on, so the program ends instead of spinning.
    gpu = run_source(tmp_path, "SET R0, 1\ndone:\nJMP done\n")
    assert not gpu.active.any()


# --- compare-and-swap ---


@pytest.mark.parametrize(
    "before, after", [([9, 4], [4, 9]), ([4, 9], [4, 9]), ([4, 4], [4, 4])]
)
def test_cswap_orders_a_pair(tmp_path, before, after):
    gpu = run_source(tmp_path, "CSWAP 0, 1\n", memory=before)
    assert gpu.memory[:2].tolist() == after


def test_cswap_out_of_bounds_is_ignored(tmp_path):
    gpu = run_source(tmp_path, "CSWAP 1, 2\nCSWAP -1, 0\n", mem_size=2, memory=[9, 4])
    assert gpu.memory.tolist() == [9, 4]


# --- shared memory ---


def test_shared_memory_and_block_barrier(tmp_path):
    # Each thread stores tid + 1, then reads its right-hand neighbour's slot. Threads
    # run in tid order, so without the barrier that slot would still be 0.
    source = "ADD R0, R7, 1\nSHST R6, R0\nSYNCB\nADD R1, R6, 1\nSHLD R2, R1\n"
    gpu = run_source(tmp_path, source, grid=(2, 3), shared_size=4)
    assert gpu.shared.tolist() == [[1, 2, 3, 0], [4, 5, 6, 0]]  # private per block
    assert gpu.registers[:, 2].tolist() == [2, 3, 0, 5, 6, 0]


def test_shared_memory_out_of_bounds(tmp_path):
    # Reads give 0 and writes are dropped.
    source = "SET R0, 5\nSHST 2, R0\nSHST -1, R0\nSHLD R0, 2\n"
    gpu = run_source(tmp_path, source, shared_size=2)
    assert reg(gpu, 0) == 0
    assert gpu.shared.tolist() == [[0, 0]]


# --- barriers ---


def test_sync_makes_every_write_visible(tmp_path):
    # Each thread reads its right-hand neighbour's write. Threads run in tid order,
    # so without the barrier every neighbour is read before it has written.
    source = "ADD R0, R7, 1\nST R7, R0\nSYNC\nADD R1, R7, 1\nLD R2, R1\n"
    gpu = run_source(tmp_path, source, threads=4)
    assert gpu.registers[:, 2].tolist() == [2, 3, 4, 0]

    without = run_source(tmp_path, source.replace("SYNC\n", ""), threads=4)
    assert without.registers[:, 2].tolist() == [0, 0, 0, 0]


@pytest.mark.parametrize("barrier, released", [("SYNC", False), ("SYNCB", True)])
def test_sync_waits_for_all_blocks_but_syncb_only_for_its_own(
    tmp_path, barrier, released
):
    # Block 1 never reaches the barrier because it spins forever.
    source = f"""
    BEQ R5, 1, spin
    {barrier}
    ST R7, 1
    JMP end
    spin:
    ADD R0, R0, 1
    JMP spin
    end:
    """
    gpu = run_source(tmp_path, source, grid=(2, 2), max_cycles=20)
    assert gpu.memory[:4].tolist() == ([1, 1, 0, 0] if released else [0, 0, 0, 0])


# --- register conventions ---


def test_reserved_registers_and_kernel_args(tmp_path):
    gpu = run_source(tmp_path, "ADD R2, R0, R1\n", grid=(2, 2), args=[10, 5])
    assert gpu.registers[:, 2].tolist() == [15] * 4
    assert gpu.registers[:, 5].tolist() == [0, 0, 1, 1]  # block id
    assert gpu.registers[:, 6].tolist() == [0, 1, 0, 1]  # thread in block
    assert gpu.registers[:, 7].tolist() == [0, 1, 2, 3]  # thread id


def test_register_overflow_raises():
    gpu = TinyGPU(num_threads=1)
    gpu.load_program([("SET", [("R", 0), 2**31])])
    with pytest.raises(OverflowError):
        gpu.run()
