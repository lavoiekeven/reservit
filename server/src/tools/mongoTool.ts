import { ObjectId } from "mongodb"

const dateFormat = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}(?:\.\d*)?)((-(\d{2}):(\d{2})|Z)?)$/;

export const objectIdAndDateReviver = (obj: any) => {

    if (obj && typeof obj === 'object') {
        if (Array.isArray(obj)) {
            for (let item of obj) {
                objectIdAndDateReviver(item);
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
                        objectIdAndDateReviver(obj[key])
                    else if (typeof obj[key] === 'string' && dateFormat.test(obj[key]))
                        obj[key] = new Date(obj[key]);
                }
            }
        }
    }
}

