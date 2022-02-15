export type IUnits = "mm" | "cm" | "m" | "in" | "ft";
export type IDataTypes = "boolean" | "string" | "number" | "length" | "surface" | "volume" | "combobox" | "combobox_multiple";

export const IUNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
export const IDATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];
export interface IData {
    type: IDataTypes
}
export interface IBooleanData extends IData {
    type: "boolean",
    value: true | false | null
}

export interface IStringData extends IData {
    type: "string",
    value: string | null
}

export interface INumberData extends IData {
    type: "number",
    value: string | null
}

export interface ILengthData extends IData {
    type: "length",
    value: string | null,
    unit: IUnits
}

export interface ISurfaceData extends IData {
    type: "surface",
    length: string | null,
    width: string | null,
    unit: IUnits
}

export interface IVolumeData extends IData {
    type: "volume",
    length: string | null,
    width: string | null,
    height: string | null,
    unit: IUnits
}

export interface IComboBoxData extends IData {
    type: "combobox",
    value: string | null,
}

export interface IComboBoxMultipleData extends IData {
    type: "combobox_multiple",
    value: string[] | null,
}

export interface IResource {
    _id?: any,
    name: string,
    description: string,
    resourceType_id: string,
    active: boolean,
    datas: { [x: string]: IData }
    sellingModel_ids: string[]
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