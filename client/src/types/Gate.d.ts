export type GateStatus = 'OPENED' | 'CLOSED' | 'UNKNOWN';

export interface Gate {
    id?: any,
    name: string,
    location: string,
    url?: string,
    status?: GateStatus
}