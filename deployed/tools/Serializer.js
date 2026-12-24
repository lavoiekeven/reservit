"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bigIntToNumber = bigIntToNumber;
function bigIntToNumber(input) {
    if (typeof input === "bigint")
        return Number(input);
    if (Array.isArray(input))
        return input.map(bigIntToNumber);
    if (input !== null && typeof input === "object") {
        const result = {};
        for (const key in input) {
            result[key] = bigIntToNumber(input[key]);
        }
        return result;
    }
    return input;
}
//# sourceMappingURL=Serializer.js.map