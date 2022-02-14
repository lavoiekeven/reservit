"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.compareStringArray = void 0;
const compareStringArray = (oldArr, newArr) => {
    let result = { changed: false, added: [], removed: [] };
    oldArr.sort();
    newArr.sort();
    oldArr.forEach(item => {
        if (!newArr.includes(item))
            result.removed.push(item);
    });
    newArr.forEach(item => {
        if (!oldArr.includes(item))
            result.added.push(item);
    });
    result.changed = (result.added.length || result.removed.length) ? true : false;
    return result;
};
exports.compareStringArray = compareStringArray;
