export type Units = "mm" | "cm" | "m" | "in" | "ft";
export type DataTypes = "boolean" | "string" | "number" | "length" | "surface" | "volume" | "combobox" | "combobox_multiple";
export type ResourceCompareOperator = null | "=" | ">" | "<" | ">=" | "<=" | '!=' | 'in' | 'all' | 'like';

/*export const UNIT_TYPE = ["mm", "cm", "m", "in", "ft"];
export const DATA_TYPE = ["boolean", "string", "number", "length", "surface", "volume", "combobox", "combobox_multiple"];*/
export interface Data {
    type: DataTypes,
    formOperator?: ResourceCompareOperator,
    value: any
}
export interface BooleanData extends Data {
    type: "boolean",
    formOperator?: null | "=",
    value: true | false | null
}

export interface StringData extends Data {
    type: "string",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=' | 'like',
    value: string | null
}

export interface NumberData extends Data {
    type: "number",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: string | null
}

export interface LengthData extends Data {
    type: "length",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: string | null,
    unit: Units
}

export interface SurfaceData extends Data {
    type: "surface",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: {
        length: string | null,
        width: string | null,
    }
    unit: Units
}

export interface VolumeData extends Data {
    type: "volume",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: {
        length: string | null,
        width: string | null,
        height: string | null
    },
    unit: Units
}

export interface ComboBoxData extends Data {
    type: "combobox",
    formOperator?: null | "=" | ">" | "<" | ">=" | "<=" | '!=',
    value: string | null,
}

export interface ComboBoxMultipleData extends Data {
    type: "combobox_multiple",
    formOperator?: null | 'in' | 'all',
    value: string[] | null,
}

export interface Resource {
    id?: string,
    name: string,
    description: string,
    product_description?: string,
    resource_type_id: string,
    active: boolean,
    pricing_model_ids: string | string[],
    specs: { [x: string]: Data }
    creation_date?: Date,
    team_id?: string,
    allow_online_reservation?: boolean,
    note?: string,
    image_uids?: string[]
}

export interface DataModel {
    uuid: string,
    name: string,
    alias?: string,
    type: DataTypes,
    default_unit?: Units,
    values?: string[]
    defaultValue?: any
}

export interface ResourceType {
    id?: string,
    alias?: string,
    name: string,
    description: string,
    data_models: DataModel[]
    team_id?: string
}