import pytest

from tinygpu.assembler import assemble_file
from tinygpu.gpu import TinyGPU


def test_assembler_reports_file_and_line_of_an_unknown_opcode(tmp_path):
    path = tmp_path / "typo.tgpu"
    path.write_text("; comment\nstart:\nSET R0, 1\n\nSUB R0, R0, 1\n")
    with pytest.raises(ValueError, match=r"typo\.tgpu:5: unknown opcode 'SUB'"):
        assemble_file(path)


def test_core_rejects_an_unknown_opcode_in_a_hand_built_program():
    gpu = TinyGPU(num_threads=1)
    gpu.load_program([("SET", [("R", 0), 1]), ("SUB", [("R", 0), ("R", 0), 1])])
    with pytest.raises(ValueError, match="unknown opcode 'SUB' at pc 1"):
        gpu.run()


def test_nop_changes_nothing_but_the_pc(tmp_path):
    path = tmp_path / "nop.tgpu"
    path.write_text("nop\nSET R0, 1\nNOP\n")
    program, labels = assemble_file(path)
    gpu = TinyGPU(num_threads=2)
    before = gpu.registers.copy()
    before[:, 0] = 1
    gpu.load_program(program, labels)
    gpu.run()
    assert gpu.registers.tolist() == before.tolist()
    assert not gpu.memory.any()
    assert not gpu.active.any()
