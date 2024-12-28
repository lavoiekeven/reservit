import { Gate } from '../../types/Gate';
import { Request, Response, Router } from 'express';
import { StatusCodes } from 'http-status-codes';
import { authenticateJWT } from '../../tools/JwtTool'
const router = Router();
import db from '../../db';

import axios from "axios"
import config from '../../config';
import { PoolClient } from 'pg';


router.get('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (req.params.id) {
            let gate = await db.gates.findOne({ id: req.params.id }, client);
            res.status(StatusCodes.OK).json(gate);
        }
        else {
            let gates: Gate[] = await db.gates.find({}, null, client);
            for (let gate of gates) {
                if (gate && gate.url) {
                    try {
                        let res = await axios.post(gate.url + '/api/gate', { action: 'STATUS', password: config.devices.password });
                        gate.status = res.data.status;
                    } catch (err) {
                        gate.status = 'UNKNOWN';
                    }
                }
            }

            res.status(StatusCodes.OK).json(gates);
        }

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.post('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    const { id } = req.params;
    let gate: Gate = req.body.gate;
    let action: String | null = req.body.action;
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (id && (action === 'OPEN' || action === 'CLOSE')) {
            let gate = await db.gates.findOne({ id }, client);
            if (gate != null && gate.url) {
                if (action === 'OPEN') {
                    await axios.post(gate.url + '/api/gate', { action: 'OPEN', password: config.devices.password }).then((res1) => {
                        res.sendStatus(StatusCodes.OK);
                    }).catch((err) => {
                        res.status(StatusCodes.OK).json({ error: err.message });
                    })
                }
                else {
                    await axios.post(gate.url + '/api/gate', { action: 'CLOSE', password: config.devices.password }).then((res1) => {
                        res.sendStatus(StatusCodes.OK);
                    }).catch((err) => {
                        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
                    })
                }
            }
            else
                res.sendStatus(StatusCodes.NOT_FOUND);
        }
        else if (gate.id) {
            let sqlRes = await db.gates.update(gate, { id: gate.id }, client);
            res.json(gate);
        }
        else {
            if (gate.id !== undefined)
                delete gate.id;
            let newGate = await db.gates.insert(gate, client);
            res.json(newGate);
        }

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});

router.delete('/:id(*)', authenticateJWT, async (req: Request, res: Response) => {
    let client: null | PoolClient = null;
    try {
        client = await db.getConnection();
        await client.query('BEGIN');

        if (req.params.id) {
            let sqlRes = await db.gates.delete({ id: req.params.id }, client);
            res.status(StatusCodes.OK).send('Done');
        }
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: err.message });
    } finally {
        if (client)
            client.release();
    }
});


export default router;
