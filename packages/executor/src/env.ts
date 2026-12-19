import { error } from "shared";
import { inspect } from "node:util";
import type { Scope, VariableSymbol } from "../types/symbol.js";

export default class Environment {
    private scope: Scope
    private current: Scope | null = null

    constructor() {
        this.scope = {
            'type': 'global',
            'identifiers': new Map(),
            'parent': null
        }

        this.current = this.scope
    }

    debug() {
        console.log(`Scope: ${inspect(this.current, false, null, true)}`)
    }

    store(name: string, value: any) {
        if (this.current?.identifiers.has(name)) {
            error(0, 0, 'RuntimeError', `Identifier ${name} is already declared in this scope`)
        }

        this.current?.identifiers.set(name, value)
    }

    capture() {
        return this.current
    }

    restore(scope: Scope) {
        this.current = scope
    }

    get(name: string) {
        if (this.current?.identifiers.has(name)) {
            return (this.current.identifiers.get(name) as VariableSymbol)
        }
        
        let tmp = this.current

        while (tmp?.parent !== null) {
            tmp = tmp?.parent as Scope
            
            if (tmp?.identifiers.has(name)) {
                return (tmp?.identifiers.get(name) as VariableSymbol)
            }
        }

        error(0, 0, 'RuntimeError', `Identifier "${name}" is not defined in this scope`)
    }

    update(name: string, value: any) {
        const symbol = this.get(name);
        (symbol as VariableSymbol).value = value
    }

    enterScope() {
        const newScope: Scope = {
            'type': 'local',
            'identifiers': new Map(),
            'parent': this.current
        }

        this.current = newScope
    }

    exitScope() {
        // @ts-ignore
        this.current = this.current.parent
    }
}