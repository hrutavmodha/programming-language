export default class ConstantPool {
    private constants: Array<any> = []
    private map: Map<any, number> = new Map()

    set(value: any): number {
        if (this.map.has(value)) {
            return this.map.get(value) as number
        }

        const index = this.constants.push(value) - 1
        this.map.set(value, index)
        return index
    }

    getPool() {
        return this.constants
    }

    getByIndex(index: number) {
        return this.constants[index]
    }
}