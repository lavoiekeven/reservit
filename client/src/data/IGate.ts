export type IGateStatus = 'OPENED' | 'CLOSED' | 'UNKNOWN';

export interface IGate {
    _id?: string,
    name: string,
    location: string,
    url?: string,
    status?: IGateStatus
}