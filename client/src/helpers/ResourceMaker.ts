import { BooleanData, ComboBoxData, ComboBoxMultipleData, Data, LengthData, NumberData, ResourceType, StringData, SurfaceData, VolumeData } from './../types/Resource';

export const makeResourceDatas = (resourceType: ResourceType | null | undefined): any => {
    let specs: any = {};
    if (resourceType) {
        resourceType.data_models.forEach(item => {
            switch (item.type) {
                case "boolean":
                    const bdata: BooleanData = { type: item.type, value: false };
                    specs[item.uuid] = bdata as Data;
                    break;
                case "string":
                    const sdata: StringData = { type: item.type, value: "" };
                    specs[item.uuid] = sdata as Data;
                    break;
                case "number":
                    const ndata: NumberData = { type: item.type, value: "" };
                    specs[item.uuid] = ndata as Data;
                    break;
                case "length":
                    const ledata: LengthData = { type: item.type, value: "", unit: item.default_unit ? item.default_unit : 'm' };
                    specs[item.uuid] = ledata as Data;
                    break;
                case "surface":
                    const sudata: SurfaceData = { type: item.type, width: "", length: '', unit: item.default_unit ? item.default_unit : 'm', value: "" };
                    specs[item.uuid] = sudata as Data;
                    break;
                case "volume":
                    const vdata: VolumeData = { type: item.type, width: "", length: '', height: '', unit: item.default_unit ? item.default_unit : 'm', value: "" };
                    specs[item.uuid] = vdata as Data;
                    break;
                case "combobox":
                    const cdata: ComboBoxData = { type: item.type, value: "" };
                    specs[item.uuid] = cdata as Data;
                    break;
                case "combobox_multiple":
                    const cmdata: ComboBoxMultipleData = { type: item.type, value: [] };
                    specs[item.uuid] = cmdata as Data;
                    break;
            }
        });
    }

    return specs;
}