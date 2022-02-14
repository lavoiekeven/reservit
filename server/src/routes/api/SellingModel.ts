import { ISellingModel } from '../../data/ISellingModel';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/jwtTool'
const router = Router();
import db from '../../service/db';
import { ObjectId } from 'mongodb';

router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;

        if (id) {
            let sellingModel: ISellingModel = await db.sellingModels().findOne({ _id: new ObjectId(id) });

            return res.json(sellingModel);
        }
        else {
            let cursor = db.sellingModels().find(req.query);
            let sellingModels = [];

            while (await cursor.hasNext()) {
                let sellingModel: ISellingModel = await cursor.next();

                sellingModels.push(sellingModel);
            }

            res.json(sellingModels);
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/', authenticateJWT, async (req: Request, res: Response) => {
    let sellingModel: ISellingModel = req.body.sellingModel;

    try {
        if (sellingModel._id) {
            sellingModel._id = new ObjectId(sellingModel._id);

            db.sellingModels().updateOne({ _id: sellingModel._id }, { $set: sellingModel }, { upsert: true }, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(sellingModel);
            });
        }
        else {
            if (sellingModel._id !== undefined)
                delete sellingModel._id;
            db.sellingModels().insertOne(sellingModel, (err, sqlRes) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                sellingModel._id = sqlRes.insertedId;
                res.json(sellingModel);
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
            db.sellingModels().deleteOne({ _id: new ObjectId(id) }, {}, (err, sqlRes) => {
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
