import { ObjectId } from "mongodb"

export const stringIdToObjectId = (obj: any) => {

    if (obj && typeof obj === 'object') {
        if (Array.isArray(obj)) {
            for (let item of obj) {
                stringIdToObjectId(item);
            }
        }
        else {
            for (let key of Object.keys(obj)) {
                if (obj[key]) {
                    if (key.endsWith('_ids') && obj[key] && Array.isArray(obj[key]))
                        obj[key] = obj[key].map((id: string) => new ObjectId(id));
                    else if (key.endsWith('_id'))
                        obj[key] = new ObjectId(obj[key]);
                    else if (typeof obj[key] === 'object')
                        stringIdToObjectId(obj[key])
                }
            }
        }
    }
}