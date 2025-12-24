import { application, Request, Response, Router } from 'express';
import configs from '../../config';

const router = Router();



router.get('/public', (req: Request, res: Response) => {
    res.json({ applicationId: configs.fromDb.payment.square?.applicationId, locationId: configs.fromDb.payment.square?.locationId });
});



export default router;
