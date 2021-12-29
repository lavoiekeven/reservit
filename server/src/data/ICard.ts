import { IUser } from './IUser';

export interface ICard {
    _id?: string,
    user: IUser,
    uid: string
}