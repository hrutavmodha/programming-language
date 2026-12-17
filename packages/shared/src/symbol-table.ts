import { inspect } from 'node:util'
import type { Scope, SymbolType } from '../types/scope.js'
import error from './error.js'

export class SymbolTable {
    private scope: Scope = {
        type: 'global',
        identifiers: new Map(),
        parent: null
    }

    private current = this.scope

    public store(name: string, data: SymbolType) {
        if (this.current.identifiers.has(name)) {
            error(0, 0, 'AnalyzerError', `Identifier "${name}" is already declared in this scope`)
        } else {
            this.current.identifiers.set(name, data)
        }
    }

    public enterScope() {
        const scope: Scope = {
            type: 'local',
            identifiers: new Map(),
            parent: this.current
        }

        this.current = scope
    }

    public exitScope() {
        if (this.current.parent !== null) {
            this.current = this.current.parent
        }
    }

    public get(name: string) {
        if (this.current.identifiers.has(name)) {
            return this.current.identifiers.get(name)
        }

        let tmp = this.current

        while (tmp.parent !== null) {
            tmp = tmp.parent
            
            if (tmp.identifiers.has(name)) {
                return tmp.identifiers.get(name)
            }
        }
        
        error(0, 0, 'AnalyzerError', `Identifier "${name}" is not defined in this scope`)
    }

    public debug() {
        console.log(`Symbol Table: ${inspect(this.scope, false, null, true)}`)
    }
}
