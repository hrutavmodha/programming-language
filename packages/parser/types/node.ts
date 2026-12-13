export interface Node {
    type: string,
    row?: number,
    column?: number,
    start?: number,
    end?: number
}

export interface ArithmeticExpression extends Node {
    type: 'ArithmeticExpression',
    operands: {
        left: Node,
        right: Node
    },
    operator: '+' | '-' | '*' | '/' | '%'
}

export interface ComparisonExpression extends Node {
    type: 'ComparisonExpression',
    operands: {
        left: Node,
        right: Node
    },
    operator: '>' | '<' | '==' | '!=' | '>=' | '<='
}

export interface LogicalExpression extends Node {
    type: 'LogicalExpression',
    operands: {
        left: Node,
        right: Node
    },
    operator: '&&' | '||'
}

export interface UnaryExpression extends Node {
    type: 'UnaryExpression',
    operand: Node,
    operator: '!' | '-'
}

export interface Identifier extends Node {
    type: 'Identifier',
    name: string
}

export interface Literal extends Node {
    type: string,
    value: any
}

export interface StringLiteral extends Literal {
    type: 'StringLiteral',
    value: string
}

export interface NumberLiteral extends Literal {
    type: 'NumberLiteral',
    value: number
}

export interface BooleanLiteral extends Literal {
    type: 'BooleanLiteral',
    value: boolean
}

export interface Program {
    type: 'Program'
    body: Array<Statement>
}

export interface VariableDeclaration {
    type: 'VariableDeclaration'
    isConstant: boolean
    name: Identifier
    value: Expression | null
}

export interface IfStatement {
    type: 'IfStatement'
    condition: Expression
    consequent: Statement
    alternate: Statement | null
}

export interface BlockStatement {
    type: 'BlockStatement'
    body: Array<Statement>
}

export interface ExpressionStatement {
    type: 'ExpressionStatement'
    expression: Expression
}

export type Expression =
    | ArithmeticExpression 
    | LogicalExpression
    | UnaryExpression
    | ComparisonExpression
    | Identifier
    | Literal

export type Statement =
    | VariableDeclaration
    | IfStatement
    | BlockStatement
    | ExpressionStatement