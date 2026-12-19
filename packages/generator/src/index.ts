import type { ArithmeticExpression, ComparisonExpression, Expression, ExpressionStatement, LogicalExpression, Program, Statement, UnaryExpression } from "parser";
import { InstructionSetArchitecture, ConstantPool, InstructionStream } from "shared";
import { inspect } from 'node:util'

export default class Generator {
    private ast: Program = {
        type: 'Program',
        body: []
    }
    private bytecode: Array<number>;
    private cursor: number = 0
    private isa = InstructionSetArchitecture
    private constantPool = new ConstantPool()
    private loopStack: Array<{
        breakPatches: Array<number>,
        continuePathces: Array<number>,
        scopeDepth: number
    }> = []
    private scopeDepth: number = 0

    constructor(ast: Program) {
        this.ast = ast
        this.bytecode = new Array()
        this.cursor = 0
    }

    public generate() {

        while (this.ast.body[this.cursor]) {
            const node = this.ast.body[this.cursor]
            this.generateStatement(node as any)
            this.cursor++
        }

        return new InstructionStream({
            constantPool: this.constantPool,
            bytecode: this.bytecode
        })
    }

    public debug() {
        console.log(`ByteCode: ${inspect(this.bytecode, false, null, true)}`)
        console.log(`Constant Pool: ${inspect(this.constantPool.getPool(), false, null, true)}`)
    }

    private generateStatement(node: any) {
        switch (node?.type) {
            case 'VariableDeclaration': {
                this.generateExpression(node.value as any)
                const nameIndex = this.constantPool.set(node.name.name)

                this.bytecode.push(this.isa.DeclareVariable)
                this.bytecode.push(nameIndex)
                break
            } case 'BlockStatement': {
                this.bytecode.push(this.isa.EnterScope)
                this.scopeDepth++

                let i = 0

                while ((node as any)?.body?.[i]) {
                    this.generateStatement((node as any).body[i])
                    i++
                }

                this.scopeDepth--
                this.bytecode.push(this.isa.ExitScope)
                break
            } case "IfStatement": {
                this.generateExpression(node.condition)
                
                this.bytecode.push(this.isa.JumpIfFalse)
                const jumpIfFalseIndex = this.bytecode.length
                this.bytecode.push(0)

                this.generateStatement(node.consequent)
                
                this.bytecode.push(this.isa.Jump)
                const jumpIndex = this.bytecode.length
                this.bytecode.push(0)

                this.bytecode[jumpIfFalseIndex] = this.bytecode.length

                if (node.alternate) {
                    this.generateStatement(node.alternate)
                }

                this.bytecode[jumpIndex] = this.bytecode.length
                break
            } case 'WhileStatement': {
                const startIndex = this.bytecode.length
                this.generateExpression(node.condition)

                this.bytecode.push(this.isa.JumpIfFalse)
                const jumpIfFalseIndex = this.bytecode.length
                this.bytecode.push(0)

                this.loopStack.push({
                    breakPatches: [],
                    continuePathces: [],
                    scopeDepth: this.scopeDepth
                })
                this.generateStatement(node.consequent)
                const loopContext = this.loopStack.pop()!

                this.bytecode.push(this.isa.Jump)
                this.bytecode.push(startIndex)
                this.bytecode[jumpIfFalseIndex] = this.bytecode.length

                const endIndex = this.bytecode.length

                for (const index of loopContext.breakPatches) {
                    this.bytecode[index] = endIndex
                }

                for (const index of loopContext.continuePathces) {
                    this.bytecode[index] = startIndex
                }
                break
            } case 'BreakStatement': {
                const loopContext = this.loopStack[this.loopStack.length - 1]!

                for (let i = 0; i < this.scopeDepth - loopContext.scopeDepth; i++) {
                    this.bytecode.push(this.isa.ExitScope)
                }

                this.bytecode.push(this.isa.Jump)
                loopContext.breakPatches.push(this.bytecode.length)
                this.bytecode.push(0)
                break
            } case 'ContinueStatement': {
                const loopContext = this.loopStack[this.loopStack.length - 1]!

                for (let i = 0; i < this.scopeDepth - loopContext.scopeDepth; i++) {
                    this.bytecode.push(this.isa.ExitScope)
                }

                this.bytecode.push(this.isa.Jump)
                loopContext.continuePathces.push(this.bytecode.length)
                this.bytecode.push(0)
                break
            } case 'FunctionDeclaration': {
                this.bytecode.push(this.isa.DeclareFunction)

                const nameIndex = this.constantPool.set(node.name.name)
                this.bytecode.push(nameIndex)

                const endIndex = this.bytecode.length
                this.bytecode.push(0)
                
                this.bytecode.push(this.isa.EnterScope)

                let i = node.parameters.length - 1

                while (node.parameters[i]) {
                    // const defaultValueIndex = this.constantPool.set(null)
                    // this.bytecode.push(this.isa.Push)
                    // this.bytecode.push(defaultValueIndex)

                    this.bytecode.push(this.isa.DeclareVariable)
    
                    const nameIndex = this.constantPool.set(node.parameters[i].name)
                    this.bytecode.push(nameIndex)

                    i--
                }

                // Reusing same variable iterator; nothing wrong
                i = 0

                // Manually iterating each statement and generating code manually for each body statement because 
                // we emitted Enter and Exit scope instructions before emitting params as local function scope 
                // variables, so if we here only did generateStatement(node.body), then it will generate seperate 
                // scope instructions accounting for block statement in function body
                while (node.body.body[i]) {
                    this.generateStatement(node.body.body[i])
                    i++
                }
                
                this.bytecode.push(this.isa.ExitScope)
                this.bytecode[endIndex] = this.bytecode.length

                if (node.body.body[i - 1].type !== 'ReturnStatement') {
                    this.bytecode.push(this.isa.Push)
                    const nullIndex = this.constantPool.set(null)
                    this.bytecode.push(nullIndex)

                    this.bytecode.push(this.isa.Return)
                }

                break
            } case 'ReturnStatement': {
                this.generateExpression(node.expression)
                this.bytecode.push(this.isa.Return)
                break
            } default: {
                this.generateExpression((node as any).expression as Expression)
            }
        }
    }

    private generateExpression(node: Expression) {
        switch (node?.type) {
            case 'LiteralNull':
            case 'LiteralBoolean':
            case 'LiteralString':
            case 'LiteralNumber': {
                const index = this.constantPool.set(node.value)
                this.bytecode.push(this.isa.Push)
                this.bytecode.push(index)
                break
            } case 'Identifier': {
                const nameIndex = this.constantPool.set((node as any).name)
                this.bytecode.push(this.isa.GetVariable)
                this.bytecode.push(nameIndex)
                break
            }
            case 'ArithmeticExpression': {
                this.generateArithmeticExpression(node as ArithmeticExpression)
                break
            } case 'ComparisonExpression': {
                this.generateComparisonExpression(node as ComparisonExpression)
                break
            } case 'LogicalExpression': {
                this.generateLogicalExpression(node as LogicalExpression)
                break
            } case 'UnaryExpression': {
                this.generateUnaryExpression(node as UnaryExpression)
                break
            } case 'AssignmentExpression': {
                this.generateAssignmentExpression(node)
                break
            } case 'CallExpression': {
                this.generateCallExpression(node)
                break
            }
        }
    }

    private generateCallExpression(node: any) {
        this.generateExpression(node.callee)

        let i = 0
        while (node.arguments[i]) {
            this.generateExpression(node.arguments[i])
            i++
        }

        this.bytecode.push(this.isa.Call)
        this.bytecode.push(node.arguments.length)
    }

    private generateAssignmentExpression(node: any) {
        this.generateExpression((node as any).value)
        this.bytecode.push(this.isa.UpdateVariable)

        switch (node.target.type) {
            case 'Identifier': {
                const nameIndex = this.constantPool.set((node as any).target.name)
                this.bytecode.push(nameIndex)
                break
            } case 'MemberExpression': 
            case 'IndexExpression': {
                // TODO
            }
        }
    }

    private generateUnaryExpression(node: UnaryExpression) {
        this.generateExpression(node.operand as any)

        switch (node.operator) {
            case "!": {
                this.bytecode.push(this.isa.LogicalNot)
                break
            } case "-": {
                this.bytecode.push(this.isa.Negate)
                break
            }
        }
    }

    private generateLogicalExpression(node: LogicalExpression) {
        this.generateExpression(node.operands.left as any)
        this.generateExpression(node.operands.right as any)

        switch (node.operator) {
            case "&&": {
                this.bytecode.push(this.isa.LogicalAnd)
                break
            } case "||": {
                this.bytecode.push(this.isa.LogicalOr)
                break
            }
        }
    }

    private generateComparisonExpression(node: ComparisonExpression) {
        this.generateExpression(node.operands.left as any)
        this.generateExpression(node.operands.right as any)

        switch (node.operator) {
            case ">": {
                this.bytecode.push(this.isa.GreaterThan)
                break
            } case "<": {
                this.bytecode.push(this.isa.LessThan)
                break
            } case "==": {
                this.bytecode.push(this.isa.IsEquals)
                break
            } case "!=": {
                this.bytecode.push(this.isa.IsNotEquals)
                break
            } case ">=": {
                this.bytecode.push(this.isa.GreaterThanOrEquals)
                break
            } case "<=": {
                this.bytecode.push(this.isa.LessThanOrEquals)
                break
            }
        }
    }

    private generateArithmeticExpression(node: ArithmeticExpression) {
        this.generateExpression(node.operands.left as any)
        this.generateExpression(node.operands.right as any)
        
        switch (node.operator) {
            case "+": {
                this.bytecode.push(this.isa.Add)
                break
            } case "-": {
                this.bytecode.push(this.isa.Subtract)
                break
            } case "*": {
                this.bytecode.push(this.isa.Multiply)
                break
            } case "/": {
                this.bytecode.push(this.isa.Divide)
                break
            } case "%": {
                this.bytecode.push(this.isa.Modulo)
                break
            }
        }
    }
}