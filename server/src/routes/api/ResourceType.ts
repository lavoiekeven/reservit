import { objectIdAndDateReviver } from './../../tools/mongoTool';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { ObjectId } from 'mongodb';
import { IResource } from '../../data/IResource';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            db.resourceTypes().findOne({ _id }, (err, resourceType) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(resourceType);
            });
        }
        else {

            let cursor = db.resourceTypes().find(req.query);
            let resourceTypes = [];

            while (await cursor.hasNext())
                resourceTypes.push(await cursor.next());

            res.json(resourceTypes);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let resourceType: IResource = req.body.resourceType;
    objectIdAndDateReviver(resourceType);
    try {
        if (resourceType._id) {
            db.resourceTypes().updateOne({ _id: resourceType._id }, { $set: resourceType }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(resourceType);
            });
        }
        else {
            if (resourceType._id !== undefined)
                delete resourceType._id;
            db.resourceTypes().insertOne(resourceType, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                resourceType._id = sqlRes.insertedId;
                res.json(resourceType);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            let resourceType = await db.resourceTypes().findOne({ _id });
            if (resourceType) {
                let resource = await db.resources().findOne({ resourceType })
                if (resource) {
                    res.status(StatusCodes.CONFLICT).send('Resource with this type existing');
                }
                else {

                    db.resourceTypes().deleteOne({ _id }, {}, (err, sqlRes) => {
                        if (err)
                            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                        res.status(StatusCodes.OK).send('Done');
                    });
                }
            }
            else
                res.status(StatusCodes.OK).send('Done');
        }
    }
    catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});


export default router;
