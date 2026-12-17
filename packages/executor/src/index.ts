import type { ConstantPool, InstructionStream, VariableSymbol } from "shared";
import { InstructionSetArchitecture } from 'shared'
import Environment from "./env.js";
export * from '../types/symbol.js'

export default class Executor {
    private instructions: Array<number>
    private isa = InstructionSetArchitecture
    private pc: number
    private constants: ConstantPool
    private scope = new Environment() 
    private stack: Array<any> = []
    
    constructor(instructionStream: InstructionStream) {
        this.instructions = instructionStream.bytecode
        this.constants = instructionStream.constantPool
        this.pc = 0
    }

    public execute() {
        while (this.instructions[this.pc]) {
            switch (this.instructions[this.pc]) {
                case this.isa.Push: {
                    this.pc++
                    const index = this.instructions[this.pc]
                    const value = this.constants.getByIndex(index as number)
                    this.stack.push(value)
                    break
                } case this.isa.Add: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a + b)
                    break
                } case this.isa.Subtract: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a - b)
                    break
                } case this.isa.Multiply: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a * b)
                    break
                } case this.isa.Divide: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a / b)
                    break
                } case this.isa.Modulo: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a % b)
                    break
                } case this.isa.GreaterThan: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a > b)
                    break
                } case this.isa.LessThan: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a < b)
                    break
                } case this.isa.GreaterThanOrEquals: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a >= b)
                    break
                } case this.isa.LessThanOrEquals: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a <= b)
                    break
                } case this.isa.IsEquals: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a === b)
                    break
                } case this.isa.IsNotEquals: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a !== b)
                    break
                } case this.isa.LogicalAnd: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a && b)
                    break
                } case this.isa.LogicalOr: {
                    const b = this.stack.pop()
                    const a = this.stack.pop()
                    this.stack.push(a || b)
                    break
                } case this.isa.LogicalNot: {
                    this.stack.push(!this.stack.pop())
                    break
                } case this.isa.Negate: {
                    this.stack.push(-this.stack.pop())
                    break
                } case this.isa.DeclareVariable: {
                    this.pc++
                    
                    const value = this.stack.pop()
                    const nameIndex = this.instructions[this.pc]
                    const name = this.constants.getByIndex(nameIndex as number)

                    this.scope.store(name, value)
                    break
                } case this.isa.EnterScope: {
                    this.scope.enterScope()
                    break
                } case this.isa.ExitScope: {
                    this.scope.exitScope()
                    break
                } case this.isa.GetVariable: {
                    this.pc++

                    const nameIndex = this.instructions[this.pc]
                    const name = this.constants.getByIndex(nameIndex as number)
                    const { value } = this.scope.get(name) as any

                    this.stack.push(value)
                    break
                } case this.isa.UpdateVariable: {
                    this.pc++

                    const value = this.stack.pop()
                    const nameIndex = this.instructions[this.pc]
                    const name = this.constants.getByIndex(nameIndex as number)

                    this.scope.update(name, value)
                    // this.stack.push(value) // Uncomment this out later on if needed when needed to support 
                    // chained assignment expressions
                    break
                } case this.isa.Jump: {
                    this.pc++
                    this.pc = this.instructions[this.pc] as number
                    continue
                } case this.isa.JumpIfFalse: {
                    this.pc++
                    const value = this.stack.pop()

                    if (value === false) {
                        this.pc = this.instructions[this.pc] as number
                        continue
                    }
                    break
                }
            }

            console.log('Stack:', this.stack)
            this.scope.debug()
            this.pc++
        }
    }
}