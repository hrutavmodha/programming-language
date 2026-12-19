import type { Token } from 'lexer'
import type { Identifier, Program } from '../types/node.js'
import { error } from 'shared'

export * from '../types/node.js'

export default class Parser {
    private tokens: Array<Token> = []
    private cursor: number = 0
    private ast: Program = {
        type: 'Program',
        body: []
    }

    constructor(tokens: Array<Token>) {
        this.tokens = tokens
    }

    private increment() {
        this.cursor++
    }

    private peek(offset: number = 0): Token {
        return this.tokens[this.cursor + offset] as Token
    }

    private isAtEnd(): boolean {
        return this.peek()?.type === 'EndOfFile'
    }

    private expect(tokenType: string): any {
        if (this.peek().type !== tokenType)
            error(this.peek().row + 1, this.peek().column + 1, 'ParserError', `Unexpected "${this.peek().lexeme}"`)
        else {
            const returnValue = this.peek()

            this.increment()
            return returnValue
        }
    }

    parse(): Program {
        while (!this.isAtEnd()) this.ast.body.push(this.parseStatement() as any)
        return this.ast
    }

    private parseStatement(): any {
        const token = this.peek()

        switch (token.type) {
            case 'KeywordLet':
            case 'KeywordConst': {
                return this.parseVariableDeclaration()
            } case 'KeywordIf': {
                return this.parseIfStatement()
            } case 'KeywordWhile': {
                return this.parseWhileStatement()
            } case 'KeywordBreak': {
                this.increment()
                this.expect('PunctuationSemiColon')
                return { type: 'BreakStatement' }
            } case 'KeywordContinue': {
                this.increment()
                this.expect('PunctuationSemiColon')
                return { type: 'ContinueStatement' }
            } case 'KeywordFunction': {
                return this.parseFunctionDeclaration()
            } case 'KeywordReturn': {
                return this.parseReturnStatement()
            } case 'PunctuationOpeningCurlyBrace': {
                return this.parseBlockStatement()
            } default: {
                const expression = {
                    type: 'ExpressionStatement',
                    expression: this.parseExpression()
                }
                
                this.expect('PunctuationSemiColon')
                
                return expression
            }
        }
    }
private parseFunctionDeclaration() {
        this.expect('KeywordFunction')

        const nameToken = this.peek()
        if (nameToken.type !== 'Identifier') {
            error(
                nameToken.row + 1, nameToken.column + 1,
                'ParserError', `Expected function name, got "${nameToken.lexeme}"`
            )
        }
        this.increment()

        this.expect('PunctuationOpeningBracket')

        const parameters: Array<Identifier> = []

        if (this.peek().type !== 'PunctuationClosingBracket') {
            do {
                const paramToken = this.peek()
                if (paramToken.type !== 'Identifier') {
                    error(
                        paramToken.row + 1, paramToken.column + 1,
                        'ParserError', `Expected parameter name, got "${paramToken.lexeme}"`
                    )
                }
                this.increment()

                parameters.push({
                    type: 'Identifier',
                    name: paramToken.lexeme
                })

                if (this.peek().type !== 'PunctuationComma') break
                this.increment()
            } while (!this.isAtEnd())
        }

        this.expect('PunctuationClosingBracket')

        const body = this.parseBlockStatement()

        return {
            type: 'FunctionDeclaration',
            name: {
                type: 'Identifier',
                name: nameToken.lexeme
            },
            parameters,
            body
        }
    }

    private parseReturnStatement() {
        this.expect('KeywordReturn')

        const expression = this.parseExpression()

        this.expect('PunctuationSemiColon')

        return {
            type: 'ReturnStatement',
            expression
        }

    }

    private parseBlockStatement() {
        const node = {
            type: 'BlockStatement',
            body: []
        }

        this.expect('PunctuationOpeningCurlyBrace')

        while (!this.isAtEnd() && this.peek().type !== 'PunctuationClosingCurlyBrace') {
            node.body.push(this.parseStatement() as never)
        }

        this.expect('PunctuationClosingCurlyBrace')

        return node
    }

    private parseVariableDeclaration() {
        let isConstant: boolean = false
        
        if (this.peek().type === 'KeywordConst') {
            isConstant = true
            this.increment()
        } else
            this.expect('KeywordLet')

        const name = this.parsePrimary()
        let value: any = null

        if (name.type !== 'Identifier') 
            error(
                this.peek().row + 1, this.peek().column + 1,
                'ParserError', `Expected valid variable name, got "${name.lexeme}"`
            )
        
        if (this.peek().type === 'OperatorEquals') {
            this.increment()
            value = this.parseExpression()
        }

        this.expect('PunctuationSemiColon')

        return {
            type: 'VariableDeclaration',
            isConstant, name, value
        }
    }

    private parseIfStatement() {
        this.expect('KeywordIf')

        const condition = this.parseExpression()
        const consequent = this.parseStatement()
        let alternate: any = null

        if (this.peek().type === 'KeywordElse') {
            this.increment()
            alternate = this.parseStatement()
        }

        return {
            type: 'IfStatement',
            condition,
            consequent,
            alternate
        }
    }

    private parseWhileStatement() {
        this.expect('KeywordWhile')

        const condition = this.parseExpression()
        const consequent = this.parseStatement()

        return {
            type: 'WhileStatement',
            condition,
            consequent
        }
    }

    private parseExpression() {
        return this.parseAssignment()
    }

    private parseAssignment(): any {
        let left = this.parseLogicalOr()

        if (this.peek()?.type === 'OperatorEquals') {
            const operator = this.peek()
            
            this.increment()
            
            const right = this.parseAssignment()

            return {
                type: 'AssignmentExpression',
                operator: operator.lexeme,
                target: left,
                value: right
            }
        }

        return left
    }

    private parseLogicalOr() {
        let left = this.parseLogicalAnd()

        while (this.peek()?.type === 'OperatorLogicalOr') {
            let operator = this.peek()
            this.increment()

            left = {
                type: 'LogicalExpression',
                operator: operator.lexeme,
                operands: {
                    left, right: this.parseLogicalAnd()
                }
            }
        }

        return left
    }

    private parseLogicalAnd() {
        let left = this.parseEquality()

        while (this.peek()?.type === 'OperatorLogicalAnd') {
            let operator = this.peek()
            this.increment()

            left = {
                type: 'LogicalExpression',
                operator: operator.lexeme,
                operands: {
                    left, right: this.parseEquality()
                }
            }
        }

        return left
    }

    private parseEquality() {
        let left = this.parseComparison()

        while (
            this.peek()?.type === 'OperatorDoubleEquals' ||
            this.peek()?.type === 'OperatorNotEquals'
        ) {
            let operator = this.peek()
            this.increment()

            left = {
                type: 'ComparisonExpression',
                operator: operator.lexeme,
                operands: {
                    left, right: this.parseComparison()
                }
            }
        }

        return left
    }

    private parseComparison() {
        let left = this.parseAdditive()

        while (
            this.peek()?.type === 'OperatorGreaterThan' ||
            this.peek()?.type === 'OperatorLessThan' ||
            this.peek()?.type === 'OperatorGreaterThanOrEquals' ||
            this.peek()?.type === 'OperatorLessThanOrEquals'
        ) {
            let operator = this.peek()
            this.increment()

            left = {
                type: 'ComparisonExpression',
                operator: operator.lexeme,
                operands: {
                    left, right: this.parseAdditive()
                }
            }
        }

        return left
    }

    private parseAdditive() {
        let left = this.parseMultiplicative()
        
        while (
            this.peek()?.type === 'OperatorPlus' ||
            this.peek()?.type === 'OperatorMinus'
        ) {
            let operator = this.peek()
            this.increment()

            left = {
                type: 'ArithmeticExpression',
                operator: operator.lexeme,
                operands: {
                    left, right: this.parseMultiplicative()
                }
            }
        }

        return left
    }

    private parseMultiplicative() {
        let left = this.parseUnary()
        
        while (
            this.peek()?.type === 'OperatorStar' ||
            this.peek()?.type === 'OperatorSlash' ||
            this.peek()?.type === 'OperatorPercent'
        ) {
            let operator = this.peek()
            this.increment()

            left = {
                type: 'ArithmeticExpression',
                operator: operator.lexeme,
                operands: {
                    left, right: this.parseUnary()
                }
            }
        }

        return left
    }

    private parseUnary() {
        const token = this.peek()

        if (
            this.peek()?.type === 'OperatorMinus' ||
            this.peek()?.type === 'OperatorNot'
        ) {
            this.increment()
            const operand: any = this.parseUnary()

            return {
                type: 'UnaryExpression',
                operator: token.lexeme,
                operand
            }
        }

        return this.parseMember()
    }

    private parseMember() {
        let left = this.parsePrimary()

        while (
            this.peek()?.type === 'PunctuationDot' ||
            this.peek()?.type === 'PunctuationOpeningBracket' ||
            this.peek()?.type === 'PunctuationOpeningSquareBrace'
        ) {
            if (this.peek()?.type === 'PunctuationDot') {
                this.increment()
                const name = this.parsePrimary()

                if (name.type !== 'Identifier') 
                    error(
                        this.peek().row + 1, this.peek().column + 1,
                        'ParserError', `Expected identifier, got "${name.lexeme}"`
                    )
                
                left = {
                    type: 'MemberExpression',
                    object: left,
                    property: name
                }
            } else if (this.peek()?.type === 'PunctuationOpeningSquareBrace') {
                this.increment()
                const index = this.parseExpression()

                this.expect('PunctuationClosingSquareBrace')

                left = {
                    type: 'IndexExpression',
                    array: left,
                    index
                }
            } else if (this.peek()?.type === 'PunctuationOpeningBracket') {
                this.increment()

                if (this.peek().type === 'PunctuationClosingBracket') {
                    this.expect('PunctuationClosingBracket')
                    left = {
                        type: 'CallExpression',
                        callee: left,
                        'arguments': []
                    }
                } else {
                    const arg = [this.parseExpression()]

                    while (!this.isAtEnd() && this.peek().type === 'PunctuationComma') {
                        this.increment()
                        arg.push(this.parseExpression())

                        if (this.peek().type === 'PunctuationClosingBracket') break
                    }

                    this.expect('PunctuationClosingBracket')

                    left = {
                        type: 'CallExpression',
                        callee: left,
                        arguments: arg
                    }
                }
            }
        }

        return left
    }

    private parsePrimary() {
        const token = this.peek()

        if (token.type === 'PunctuationOpeningBracket') {
            this.increment()
            const expression: any = this.parseExpression()

            if (this.peek()?.type !== 'PunctuationClosingBracket')
                error(this.peek()?.row + 1, this.peek()?.column + 1, 'ParserError', 'Expected ")" after expression')
            else 
                this.increment()

            return expression
        }

        this.increment()

        if (token.type === 'Identifier') {
            return {
                type: 'Identifier',
                name: token.lexeme
            } as Identifier
        } else if (token.type === 'LiteralNumber') {
            return {
                type: 'LiteralNumber',
                value: token.literal
            }
        } else if (token.type === 'LiteralString') {
            return {
                type: 'LiteralString',
                value: token.literal
            }
        } else if (token.type === 'LiteralBoolean') {
            return {
                type: 'LiteralBoolean',
                value: token.literal
            }
        } else if (token.type === 'LiteralNull') {
            return {
                type: 'LiteralNull',
                value: token.literal
            }
        }
        else
            error(token.row + 1, token.column + 1, 'ParserError', `Unexpected token "${token.lexeme}"`)
    }
}
