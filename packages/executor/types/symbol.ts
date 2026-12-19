export interface Scope {
    type: 'global' | 'local'
    identifiers: Map<string, Symbol>,
    parent: Scope | null
}

export interface VariableSymbol {
    type: 'variable'
    value: any
}

export interface FunctionSymbol {
    type: 'function'
    start: number,
    parameters: Array<VariableSymbol>,
    scope: Scope | null
}

export interface PropertySymbol {
    type: 'property'
    isStatic: number
    visibility: 'public' | 'private'
    value: any
}

export interface MethodSymbol {
    type: 'method'
    isStatic: number
    visibility: 'public' | 'private'
    start: number
}

export interface ClassSymbol {
    type: 'class'
    constructorStart: number
    properties: Array<PropertySymbol>
    methods: Array<MethodSymbol>
}

export type Symbol = VariableSymbol | FunctionSymbol | ClassSymbol