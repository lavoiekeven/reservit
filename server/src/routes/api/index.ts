import { Router } from 'express';
import Auth from './Auth';
import Object from './Card';
import User from './User';
import Gate from './Gate';
import Reservation from './Reservation'

const router = Router();

router.use('/auth', Auth);
router.use('/card', Object);
router.use('/user', User);
router.use('/Gate', Gate);
router.use('/Reservation', Reservation);


export default router;