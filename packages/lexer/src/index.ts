import type { Token } from '../types/token.js'
import { error } from 'shared'

export * from '../types/token.js'

export default class Lexer {
    private source: string = ''
    private cursor: number = 0
    private row: number = 0
    private column: number = 0
    private tokens: Array<Token> = []

    constructor(source: string) {
        this.source = source
    }

    private increment(): void {
        if (this.peek() === '\n') {
            this.row++
            this.column = 0
        } else {
            this.column++
        }

        this.cursor++
    }

    private peek(offset: number = 0): string {
        return this.source[offset + this.cursor] ?? ''
    }

    private isAlphabet(): boolean {
        const current = this.peek()
        return (current >= 'a' && current <= 'z') || (current >= 'A' && current <= 'Z')
    }

    private isDigit(): boolean {
        const current = this.peek()
        return current >= '0' && current <= '9'
    }

    private isAlNum(): boolean {
        return this.isAlphabet() || this.isDigit()
    }

    private isIdentifier(): boolean {
        return this.isAlphabet() || this.peek() === '_'
    }

    private isAtEnd(): boolean {
        return this.source.length <= this.cursor
    }

    private isSpace(): boolean {
        const current = this.peek()
        return current === ' ' || current === '\n' || current === '\t' || current === '\r'
    }

    private isQuote(): boolean {
        const current = this.peek()
        return current === '"' || current === "'"
    }

    private push(type: string, literal: any, start: number, end: number) {
        const lexeme: string = this.source.slice(start, end)

        this.tokens.push({
            type, lexeme, literal, start, end,
            row: this.row, column: this.column, 
        })
    }

    private skipSpace() {
        while (!this.isAtEnd() && this.isSpace()) this.increment()
    }

    private checkKeyword(start: number, end: number) {
        const lexeme: string = this.source.slice(start, end)

        switch (lexeme) {
            case 'let': {
                this.push('KeywordLet', null, start, end)
                break
            } case 'const': {
                this.push('KeywordConst', null, start, end)
                break
            } case 'if': {
                this.push('KeywordIf', null, start, end)
                break
            } case 'else': {
                this.push('KeywordElse', null, start, end)
                break
            } case 'switch': {
                this.push('KeywordSwitch', null, start, end)
                break
            } case 'case': {
                this.push('KeywordCase', null, start, end)
                break
            } case 'default': {
                this.push('KeywordDefault', null, start, end)
                break
            } case 'while': {
                this.push('KeywordWhile', null, start, end)
                break
            } case 'break': {
                this.push('KeywordBreak', null, start, end)
                break
            } case 'continue': {
                this.push('KeywordContinue', null, start, end)
                break
            } case 'for': {
                this.push('KeywordFor', null, start, end)
                break
            } case 'function': {
                this.push('KeywordFunction', null, start, end)
                break
            } case 'return': {
                this.push('KeywordReturn', null, start, end)
                break
            } case 'true':
            case 'false': {
                this.push('LiteralBoolean', Boolean(lexeme), start, end)
                break
            } case 'null': {
                this.push('LiteralNull', undefined, start, end)
                break
            } default: {
                this.push('Identifier', null, start, end)
            }
        }
    }


    private scanIdentifier() {
        const start: number = this.cursor
        
        while (!this.isAtEnd() && (this.isAlNum() || this.isIdentifier()) && !this.isSpace()) this.increment()
        
        this.checkKeyword(start, this.cursor)
    }

    private scanNumber() {
        const start: number = this.cursor

        while (!this.isAtEnd() && this.isDigit()) this.increment()
        
        if (this.peek() === '.' && (this.peek(1) >= '0' && this.peek(1) <= '9')) {
            this.increment()
            while (!this.isAtEnd() && this.isDigit()) this.increment()
        }
        
        const end = this.cursor

        this.push(
            'LiteralNumber',
            Number(this.source.slice(start, end)),
            start, end
        )
    }

    private scanString() {
        let value: string = ''
        const delimiter = this.peek()
        
        this.increment()
        
        const start = this.cursor

        while (!this.isAtEnd() && this.peek() !== delimiter && this.peek() !== '\n') {
            if (this.peek() === '\\') {
                this.increment()
                if (this.isAtEnd() || this.peek() === '\n') break
                
                const current = this.peek()
                switch (current) {
                    case 'n': {
                        value += '\n'
                        break
                    } case 'r': {
                        value += '\r'
                        break
                    } case 't': {
                        value += '\t'
                        break
                    } case '\\': {
                        value += '\\'
                        break
                    } case '"': {
                        value += '"'
                        break
                    } case "'": {
                        value += "'"
                        break
                    } default: {
                        value += current
                    }
                }
            } else {
                value += this.peek()
            }

            this.increment()
        }

        if (this.isAtEnd() || this.peek() === '\n') {
            error(this.row + 1, this.column + 1, 'LexerError', `LexerError: Unterminated string literal "${value}"`)
            return
        }

        const end = this.cursor

        this.increment()
        
        this.push(
            'LiteralString',
            value, start, end
        )
    }

    private scanOperatorsAndPunctuations() {
        const current = this.peek()

        switch (current) {
            case '+': {
                this.push('OperatorPlus', null, this.cursor, this.cursor + 1)
                break
            } case '-': {
                this.push('OperatorMinus', null, this.cursor, this.cursor + 1)
                break
            } case '*': {
                this.push('OperatorStar', null, this.cursor, this.cursor + 1)
                break
            } case '/': {
                this.push('OperatorSlash', null, this.cursor, this.cursor + 1)
                break
            } case '%': {
                this.push('OperatorPercent', null, this.cursor, this.cursor + 1)
                break
            } case '>': {
                const start = this.cursor

                if (this.peek(1) === '=') {
                    this.push('OperatorGreaterThanOrEquals', null, start, this.cursor + 2)
                    this.increment()
                } else
                    this.push('OperatorGreaterThan', null, start, start + 1)
                break
            } case '<': {
                const start = this.cursor

                if (this.peek(1) === '=') {
                    this.push('OperatorLessThanOrEquals', null, start, this.cursor + 2)
                    this.increment()
                } else 
                    this.push('OperatorLessThan', null, start, start + 1)
                break
            } case '=': {
                const start = this.cursor

                if (this.peek(1) === '=') {
                    this.push('OperatorDoubleEquals', null, start, this.cursor + 2)
                    this.increment()
                } else 
                    this.push('OperatorEquals', null, start, start + 1)
                break
            } case '&': {
                const start = this.cursor

                if (this.peek(1) === '&') {
                    this.push('OperatorLogicalAnd', null, start, this.cursor + 2)
                    this.increment()
                } else 
                    this.push('OperatorBitwiseAnd', null, start, start + 1)
                break
            } case '|': {
                const start = this.cursor

                if (this.peek(1) === '|') {
                    this.push('OperatorLogicalOr', null, start, this.cursor + 2)
                    this.increment()
                } else 
                    this.push('OperatorBitwiseOr', null, start, start + 1)
                break
            } case '!': {
                const start = this.cursor

                if (this.peek(1) === '=') {
                    this.push('OperatorNotEquals', null, start, this.cursor + 2)
                    this.increment()
                } else 
                    this.push('OperatorNot', null, start, start + 1)
                break
            } case '.': {
                this.push('PunctuationDot', null, this.cursor, this.cursor + 1)
                break
            } case ',': {
                this.push('PunctuationComma', null, this.cursor, this.cursor + 1)
                break
            } case ';': {
                this.push('PunctuationSemiColon', null, this.cursor, this.cursor + 1)
                break
            } case ':': {
                this.push('PunctuationColon', null, this.cursor, this.cursor + 1)
                break
            } case '(': {
                this.push('PunctuationOpeningBracket', null, this.cursor, this.cursor + 1)
                break
            } case ')': {
                this.push('PunctuationClosingBracket', null, this.cursor, this.cursor + 1)
                break
            } case '{': {
                this.push('PunctuationOpeningCurlyBrace', null, this.cursor, this.cursor + 1)
                break
            } case '}': {
                this.push('PunctuationClosingCurlyBrace', null, this.cursor, this.cursor + 1)
                break
            } case '[': {
                this.push('PunctuationOpeningSquareBrace', null, this.cursor, this.cursor + 1)
                break
            } case ']': {
                this.push('PunctuationClosingSquareBrace', null, this.cursor, this.cursor + 1)
                break
            } default: {
                console.error(`[${this.row + 1}:${this.column + 1}] Unexpected token "${current}"`)
            }
        }

        this.increment()
    }

    tokenize() {
        this.tokens = []

        while (!this.isAtEnd()) {
            if (this.isSpace()) this.skipSpace()
            else if (this.isAlphabet() || this.peek() === '_') this.scanIdentifier()
            else if (this.isDigit()) this.scanNumber()
            else if (this.isQuote()) this.scanString()
            else this.scanOperatorsAndPunctuations()
        }

        this.push('EndOfFile', null, this.cursor, this.cursor)
        
        return this.tokens
    }
}
