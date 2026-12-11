export interface Symbol {
    type: 'variable' | 'function' | 'class'
}

export interface VariableSymbol extends Symbol {
    type: 'variable',
    isConstant: boolean
    dataType: 'number' | 'string' | 'boolean' | 'unknown'
}

export interface FunctionSymbol extends Symbol {
    type: 'function',
    arguments: Array<VariableSymbol>,
    start: number
}

export interface PropertySymbol extends VariableSymbol {
    isStatic: boolean,
    visibility: 'private' | 'public'
}

export interface MethodSymbol extends FunctionSymbol {
    isStatic: boolean,
    visibility: 'private' | 'public'
}
 
export interface ClassSymbol extends Symbol {
    type: 'class',
    name: string,
    properties: Array<PropertySymbol>,
    'constructor': FunctionSymbol,
    methods: Array<MethodSymbol>
}

export type SymbolType = VariableSymbol | FunctionSymbol | ClassSymbol

export interface Scope {
    type: 'global' | 'local' | 'function' | 'loop',
    identifiers: Map<string, SymbolType>,
    parent: Scope | null
}
