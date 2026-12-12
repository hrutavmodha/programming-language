
export interface Token {
    type: string,
    lexeme: string,
    literal: any,
    row: number,
    column: number,
    start: number, 
    end: number
}
