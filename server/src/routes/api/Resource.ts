import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { ObjectId } from 'mongodb';
import { IResource } from '../../data/IResource';
import * as ScheduleManager from '../../service/ScheduleManager'
import { objectIdAndDateReviver } from '../../tools/mongoTool';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        if (req.params.id) {
            const _id = new ObjectId(req.params.id);
            db.resources().findOne({ _id }, (err, resource) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(resource);
            });
        }
        else {
            objectIdAndDateReviver(req.query);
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
    objectIdAndDateReviver(resource);

    try {
        if (resource._id) {
            db.resources().updateOne({ _id: resource._id }, { $set: resource }, { upsert: true }, async (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                await ScheduleManager.createOrUpdateSchedules(resource._id);

                res.json(resource);
            });
        }
        else {
            if (resource._id !== undefined)
                delete resource._id;
            db.resources().insertOne(resource, async (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                resource._id = sqlRes.insertedId;

                await ScheduleManager.createOrUpdateSchedules(resource._id);

                res.json(resource);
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
            db.resources().deleteOne({ _id }, {}, (err, sqlRes) => {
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
