import { error, SymbolTable, type VariableSymbol } from 'shared'
import type { ArithmeticExpression, ComparisonExpression, Expression, ExpressionStatement, Identifier, LogicalExpression, Program, VariableDeclaration
} from 'parser'
import { inspect } from 'node:util'

export default class Analyzer {
    private symbolTable = new SymbolTable();
    private ast: Program = {
        type: 'Program',
        body: []
    }

    constructor(ast: Program) {
        this.ast = ast
    }

    analyze() {
        let cursor = 0

        while (this.ast.body[cursor]) {
            const node = this.ast.body[cursor]

            switch (node?.type) {
                case 'VariableDeclaration': {
                    this.analyzeVariableDeclaration(node)
                    break
                } case 'BlockStatement': {
                    // TODO
                    break
                } default: {
                    this.analyzeExpression((node as any).expression)
                }
            }

            cursor++
        }

        return this.symbolTable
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
                this.analyzeExpression((node as any).callee)
                // TODO: Validate function arguments after functions are implemented
                break
            }
            default: {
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

        this.symbolTable.debug()
    }
}