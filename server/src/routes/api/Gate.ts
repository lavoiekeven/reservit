import { IGate } from './../../data/IGate';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from './jwtTool'
const router = Router();
import db from '../../service/db';

import axios from "axios"
import config from '../../config';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    try {
        const id = req.params.id;
        const token = req.query.token;

        if (id) {
            db.gates.findOne({ _id: id }, (err, gate) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                return res.json(gate);
            });
        }
        else {
            db.gates.find({}, {}, async (err, gates) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                for (let gate of gates) {
                    if (gate.url) {
                        try {
                            let res = await axios.post(gate.url + '/api/gate', { action: 'STATUS', password: config.devices.password });
                            gate.status = res.data.status;
                        } catch (err) {
                            gate.status = 'N/D';
                        }

                    }
                }

                res.json(gates);
            });
        }

    } catch (err: any) {
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    }
});

router.post('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    const { id } = req.params;
    let gate: IGate = req.body.gate;
    let action: String | null = req.body.action;

    try {
        if (id && (action === 'OPEN' || action === 'CLOSE')) {
            db.gates.findOne({ _id: id }, (err, gate: IGate) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                if (gate && gate.url) {
                    if (action === 'OPEN') {
                        axios.post(gate.url + '/api/gate', { action: 'OPEN', password: config.devices.password }).then((res1) => {
                            return res.sendStatus(StatusCodes.OK);
                        }).catch((err) => {
                            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                        })
                    }
                    else {
                        axios.post(gate.url + '/api/gate', { action: 'CLOSE', password: config.devices.password }).then((res1) => {
                            return res.sendStatus(StatusCodes.OK);
                        }).catch((err) => {
                            return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                        })
                    }

                }
                else
                    return res.sendStatus(StatusCodes.NOT_FOUND);

            });
        }
        else if (gate._id) {

            db.gates.update({ _id: gate._id }, gate, {}, (err: Error | null, numReplaced: number) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(gate);
            });
        }
        else {
            if (gate._id !== undefined)
                delete gate._id;
            db.gates.insert(gate, (err, doc) => {
                if (err)
                    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });

                res.json(doc);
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
            db.gates.remove({ _id: id }, {}, function (err, numRemoved) {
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
