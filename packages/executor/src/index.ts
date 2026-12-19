import type { ConstantPool, InstructionStream } from "shared";
import { InstructionSetArchitecture } from 'shared'
import Environment from "./env.js";
import type { FunctionSymbol, Scope, VariableSymbol } from "../types/symbol.js";
import { inspect } from "node:util";

export * from '../types/symbol.js'


export default class Executor {
    private instructions: Array<number>
    private isa = InstructionSetArchitecture
    private pc: number
    private constants: ConstantPool
    private scope = new Environment() 
    private stack: Array<any> = []
    private callStack: Array<{
        returnIp: number,
        returnScopeDepth: number,
        returnScope: Scope | null
    }> = []
    private scopeDepth: number = 0
    
    constructor(instructionStream: InstructionStream) {
        this.instructions = instructionStream.bytecode
        this.constants = instructionStream.constantPool
        this.pc = 0
    }

    public execute() {
        while (this.pc < this.instructions.length) {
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

                    this.scope.store(name, {
                        type: 'variable',
                        value
                    } as VariableSymbol)
                    break
                } case this.isa.EnterScope: {
                    this.scopeDepth++
                    this.scope.enterScope()
                    break
                } case this.isa.ExitScope: {
                    this.scopeDepth--
                    this.scope.exitScope()
                    break
                } case this.isa.GetVariable: {
                    this.pc++

                    const nameIndex = this.instructions[this.pc]
                    const name = this.constants.getByIndex(nameIndex as number)
                    const symbol = this.scope.get(name) as any

                    // console.log('Name:', name)
                    // console.log('Symbol:', symbol)

                    if (symbol.type === 'variable') {
                        this.stack.push(symbol.value)
                    } else if (symbol.type === 'function') {
                        this.stack.push(symbol)
                    }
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
                } case this.isa.DeclareFunction: {
                    this.pc++
                    const nameIndex = this.instructions[this.pc] as number
                    const name = this.constants.getByIndex(nameIndex)

                    this.pc++
                    const endPc = this.instructions[this.pc] as number
                    const start = this.pc + 1

                    this.scope.store(name, {
                        type: 'function',
                        start,
                        scope: this.scope.capture()
                    } as FunctionSymbol)

                    this.pc = endPc
                    continue
                } case this.isa.Call: {
                    this.pc++

                    const argLen = this.instructions[this.pc] as number
                    const fnIndex = this.stack.length - argLen - 1
                    const fnSymbol = this.stack.splice(fnIndex, 1)[0]
                    const scope = this.scope.capture()

                    this.callStack.push({
                        returnIp: this.pc + 1,
                        returnScopeDepth: this.scopeDepth,
                        returnScope: scope
                    })
                    
                    this.scope.restore(fnSymbol.scope)

                    this.pc = fnSymbol?.start
                    
                    continue
                } case this.isa.Return: {
                    const fnSymbol = this.callStack.pop()

                    if (fnSymbol) {
                        this.scope.restore(fnSymbol.returnScope as Scope)
                        this.pc = fnSymbol.returnIp as number
                    } else
                        break
                    continue
                }
            }

            console.log('Stack:', this.stack)
            console.log('Call Stack:', inspect(this.callStack, false, null, true))
            this.scope.debug()
            this.pc++
        }
    }
}