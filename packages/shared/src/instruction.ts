import type ConstantPool from "./constant-pool.js";
import type { InstructionObject } from '../types/instruction.js'

export class InstructionStream {
    constantPool: ConstantPool
    bytecode: Array<number>

    constructor({
        constantPool,
        bytecode
    }: InstructionObject) {
        this.bytecode = bytecode
        this.constantPool = constantPool
    }
}