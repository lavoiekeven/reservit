import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { ObjectId } from 'mongodb';
import { IResource } from '../../data/IResource';
import { compareStringArray } from '../../tools/compare';
import * as ScheduleManager from '../../service/ScheduleManager'

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;

        if (id) {
            db.resources().findOne({ _id: new ObjectId(id) }, (err, resource) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(resource);
            });
        }
        else {

            let cursor = db.resources().find(req.query);
            let resources = [];

            while (await cursor.hasNext())
                resources.push(await cursor.next());

            res.json(resources);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let resource: IResource = req.body.resource;

    try {
        if (resource._id) {
            resource._id = new ObjectId(resource._id);

            let oldResource: IResource = await db.resources().findOne({ _id: resource._id });
            let cmpArr = compareStringArray(resource.sellingModel_ids, oldResource.sellingModel_ids);
            if (cmpArr.changed) {


            }

            db.resources().updateOne({ _id: resource._id }, { $set: resource }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(resource);
            });
        }
        else {
            if (resource._id !== undefined)
                delete resource._id;
            db.resources().insertOne(resource, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                resource._id = sqlRes.insertedId;
                res.json(resource);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    const { id } = req.params;
    try {

        if (id) {
            db.resources().deleteOne({ _id: new ObjectId(id) }, {}, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.status(StatusCodes.OK).send('Done');
            });
        }
    }
    catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});


export default router;
