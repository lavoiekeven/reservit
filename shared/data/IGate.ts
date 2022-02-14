export type IGateStatus = 'OPENED' | 'CLOSED' | 'UNKNOWN';

export interface IGate {
    _id?: any,
    name: string,
    location: string,
    url?: string,
    status?: IGateStatus
}