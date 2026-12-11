import type ConstantPool from "../src/constant-pool.js";

export interface InstructionObject {
    constantPool: ConstantPool,
    bytecode: Array<number>
}
