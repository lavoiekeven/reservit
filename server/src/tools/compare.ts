type IStringArrayChanges = { changed: boolean, added: string[], removed: string[] };

export const compareStringArray = (oldArr: string[], newArr: string[]): IStringArrayChanges => {
    let result: IStringArrayChanges = { changed: false, added: [], removed: [] };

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
}