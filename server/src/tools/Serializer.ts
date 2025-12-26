export function bigIntToNumber<T>(input: T): T {
    if (typeof input === "bigint")
        return Number(input) as T;

    if (Array.isArray(input))
        return input.map(bigIntToNumber) as T;

    if (input !== null && typeof input === "object") {
        const result: any = {};
        for (const key in input) {
            result[key] = bigIntToNumber((input as any)[key]);
        }
        return result;
    }

    return input;
}