export type IUnits = "mm" | "cm" | "m" | "in" | "ft";
export type IDataTypes = "boolean" | "string" | "number" | "length" | "surface" | "volume" | "combobox" | "combobox_multiple";
export type IResourceCompareOperator = null | "=" | ">" | "<" | ">=" | "<=" | '!=' | 'in' | 'all' | 'like';

export const IUNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
export const IDATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];
export interface IData {
    type: IDataTypes,
    formOperator?: IResourceCompareOperator
}
export interface IBooleanData extends IData {
    type: "boolean",
    formOperator?: null | "=",
    value: true | false | null
}

export interface IStringData extends IData {
    type: "string",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=' | 'like',
    value: string | null
}

export interface INumberData extends IData {
    type: "number",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: string | null
}

export interface ILengthData extends IData {
    type: "length",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: string | null,
    unit: IUnits
}

export interface ISurfaceData extends IData {
    type: "surface",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    length: string | null,
    width: string | null,
    unit: IUnits
}

export interface IVolumeData extends IData {
    type: "volume",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    length: string | null,
    width: string | null,
    height: string | null,
    unit: IUnits
}

export interface IComboBoxData extends IData {
    type: "combobox",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: string | null,
}

export interface IComboBoxMultipleData extends IData {
    type: "combobox_multiple",
    formOperator?: null | 'in' | 'all',
    value: string[] | null,
}

export interface IResource {
    _id?: any,
    name: string,
    description: string,
    resourceType_id: any,
    active: boolean,
    datas: { [x: string]: IData }
}

export interface IDataModel {
    uuid: string,
    order: number,
    name: string,
    type: IDataTypes,
    defaultUnit?: IUnits,
    values?: string[]
}

export interface IResourceType {
    _id?: any,
    name: string,
    description: string,
    dataModels: IDataModel[]
}