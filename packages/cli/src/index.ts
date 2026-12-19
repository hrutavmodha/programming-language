import { parseArgs } from 'node:util'
import { readFileSync } from 'node:fs'
import { inspect } from 'node:util'
import Lexer from 'lexer'
import Parser from 'parser'
import Analyzer from 'analyzer'
import Generator from 'generator'
import Executor from 'executor'

const { values, positionals } = parseArgs({
    options: {
        debug: {
            type: 'boolean',
            short: 'd',
            default: false
        },
        help: {
            type: 'boolean',
        }
    },
    allowPositionals: true
})

const source = readFileSync(positionals[0] as string, 'utf-8')

const lexer = new Lexer(source)
const tokens = lexer.tokenize()

const parser = new Parser(tokens)
const ast = parser.parse()

const analyzer = new Analyzer(ast)
const symbolTable = analyzer.analyze()

const generator = new Generator(ast)
const instructions = generator.generate()

const executor = new Executor(instructions)
executor.execute()

if (values.debug) {
    console.log(`Source: "${source}"`)
    console.log(`Tokens: ${inspect(tokens, false, null, true)}`)
    console.log(`AST: ${inspect(ast, false, null, true)}`)
    analyzer.debug()
    generator.debug()
}
