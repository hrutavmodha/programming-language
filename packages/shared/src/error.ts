
export default function error(
    row: number, column: number,
    errorType: string, message: string
): void {
    console.error(`[${row}:${column}] ${errorType}: ${message}`)

    // Hard exit on very first error until we don't establish [TODO] sync mechanism in Parser or decide of error flow 
    // in other phases of compiler as well
    process.exit(0)
}
