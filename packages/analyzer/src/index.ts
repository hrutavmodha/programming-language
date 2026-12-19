import { error, SymbolTable, type FunctionSymbol, type VariableSymbol } from 'shared'
import type { ArithmeticExpression, ComparisonExpression, Expression, ExpressionStatement, Identifier, LogicalExpression, Program, Statement, VariableDeclaration
} from 'parser'
import { inspect } from 'node:util'

export default class Analyzer {
    private symbolTable = new SymbolTable();
    private ast: Program = {
        type: 'Program',
        body: []
    }
    private loopScope: number = 0
    private insideFunction: boolean = false

    constructor(ast: Program) {
        this.ast = ast
    }

    analyze() {
        let cursor = 0

        while (this.ast.body[cursor]) {
            const node = this.ast.body[cursor]
            this.analyzeStatement(node as any)            
            cursor++
        }

        return this.symbolTable
    }

    private analyzeStatement(node: any) {
        switch (node?.type) {
            case 'VariableDeclaration': {
                this.analyzeVariableDeclaration(node)
                break
            } case 'BlockStatement': {
                this.symbolTable.enterScope()

                let i = 0

                while (node?.body?.[i]) {
                    this.analyzeStatement((node as any).body[i])
                    i++
                }

                this.symbolTable.exitScope()
                break
            } case 'IfStatement': {
                const conditionType = this.analyzeExpression(node.condition)
                
                this.analyzeStatement(node.consequent)
                
                if (node.alternate) {
                    this.analyzeStatement(node.alternate)
                }
                
                if (conditionType !== 'boolean') {
                    error(0, 0, 'AnalyzerError', `If conditions must be evaluatable to boooleans`)
                }
                break
            } case 'WhileStatement': {
                const conditionType = this.analyzeExpression(node.condition)

                this.loopScope++

                this.analyzeStatement(node.consequent)

                this.loopScope--

                if (conditionType !== 'boolean') {
                    error(0, 0, 'AnalyzerError', `If conditions must be evaluatable to boooleans`)
                }
                break
            } case 'BreakStatement': {
                if (this.loopScope <= 0) {
                    error(0, 0, 'AnalyzerError', `'break' outside loop is not allowed`)
                }
                break
            } case 'ContinueStatement': {
                if (this.loopScope <= 0) {
                    error(0, 0, 'AnalyzerError', `'continue' outside loop is not allowed`)
                }
                break
            } case 'FunctionDeclaration': {
                this.insideFunction = true
                this.symbolTable.store(node.name.name, {
                    type: 'function',
                    start: 0,
                    arguments: node.parameters.map((param: Identifier) => {
                        return {
                            [param.name]: {
                            type: 'variable',
                            isConstant: true,
                            dataType: 'unknown'
                        } as VariableSymbol
                    }})
                } as FunctionSymbol)
                break
            } case 'ReturnStatement': {
                if (!this.insideFunction) {
                    error(
                        0, 0, 'AnalyzerError',
                        `'return' outside function is not allowed`
                    )
                }
                break
            }
            default: {
                this.analyzeExpression((node as any).expression)
            }
        }

    }

    debug() {
        this.symbolTable.debug()
    }

    private analyzeExpression(node: Expression): any {
        switch ((node as any)?.type) {
            case 'LiteralNumber': {
                return 'number'
            } case 'LiteralString': {
                return 'string'
            } case 'LiteralBoolean': {
                return 'boolean'
            } case 'LiteralNull': {
                return 'null'
            } case 'Identifier': {
                const symbolEntry = this.symbolTable.get((node as Identifier).name)
                
                switch (symbolEntry?.type) {
                    case 'variable': {
                        return symbolEntry.dataType
                    } default: {
                        return 'unknown'
                    }
                }
            } case 'ArithmeticExpression': {
                const left: any = this.analyzeExpression((node as ArithmeticExpression).operands.left as any)
                const right = this.analyzeExpression((node as ArithmeticExpression).operands.right as any)

                if (left === 'boolean') {
                    error(0, 0, 'AnalyzerError', `Cannot add booleans`)
                }
                if (left !== right) {
                    error(0, 0, 'AnalyzerError', `Incompatible types for operator ${(node as ArithmeticExpression).operator}: ${left} and ${right}`)
                }

                return left
            } case 'LogicalExpression':    {
                const left = this.analyzeExpression((node as LogicalExpression).operands.left as any);
                const right = this.analyzeExpression((node as LogicalExpression).operands.right as any);
                
                if (left !== 'boolean' || right !== 'boolean') {
                    error(0, 0, 'AnalyzerError', `Cannot perform logical expression on 2 incompatible types: ${left} and ${right}`)
                }

                return 'boolean'    
            } case 'ComparisonExpression': {
                this.analyzeExpression((node as any).operands.left)
                this.analyzeExpression((node as any).operands.right)

                return 'boolean'
            } case 'AssignmentExpression': {
                const targetType = this.analyzeExpression((node as any).target)
                const valueType = this.analyzeExpression((node as any).value)
                let isConstant = false

                if (targetType !== 'unknown') {
                    switch ((node as any)?.target.type) {
                        case 'Identifier': {
                            const variable = this.symbolTable.get((node as any).target.name)
                            isConstant = (variable as VariableSymbol).isConstant
                            break
                        } default: {
                            error(0, 0, 'AnalyzerError', `Index and Member Expressions are yet not supported`)
                        }
                    }

                    if (isConstant) {
                        error(0, 0, 'AnalyzerError', `Cannot reassign a constant variable "${(node as any).target.name}"`)
                    }

                    if (targetType !== valueType) {
                        error(0, 0, 'AnalyzerError', `Cannot assign a ${valueType} to a ${targetType}`)
                    }
                }
                return valueType
            } case 'UnaryExpression': {
                return this.analyzeExpression((node as any).operand)
            } case 'CallExpression': {
                return this.analyzeExpression((node as any).callee)
            } default: {
                return 'unknown'
            }
        }
    } 

    private analyzeVariableDeclaration(node: VariableDeclaration) {
        let dataType: any = this.analyzeExpression(node.value as any);

        (node as any).dataType = dataType

        this.symbolTable.store(node.name.name, {
            type: 'variable',
            isConstant: node.isConstant,
            dataType
        } as VariableSymbol)
    }
}